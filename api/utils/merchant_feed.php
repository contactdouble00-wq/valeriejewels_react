<?php
function merchantFeedXml(array $products, string $baseUrl): string {
    $escape = static fn($value): string => htmlspecialchars((string)$value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
    $xml .= '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>' . "\n";
    $xml .= '<title>Valerie Jewels</title><link>' . $escape($baseUrl) . '</link><description>Valerie Jewels product catalogue</description>' . "\n";
    foreach ($products as $product) {
        $name = trim((string)($product['name'] ?? ''));
        $slug = trim((string)($product['slug'] ?? ''));
        $rawDescription = !empty($product['description']) ? $product['description'] : ($product['short_description'] ?? '');
        $description = trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags((string)$rawDescription), ENT_QUOTES | ENT_HTML5, 'UTF-8')));
        $image = trim((string)($product['image_url'] ?? ''));
        $price = (float)($product['price'] ?? 0);
        if (!$name || !$slug || !$description || !$image || $price <= 0) continue;
        $image = preg_replace('#^(https?://[^/]+)?/uploads/#i', '$1/api/uploads/', $image);
        if (str_starts_with($image, 'api/uploads/')) $image = '/' . $image;
        if (str_starts_with($image, '/')) $image = $baseUrl . $image;
        if (!filter_var($image, FILTER_VALIDATE_URL) || !preg_match('#^https://#i', $image)) continue;
        $fields = [
            'id' => 'vj-' . (int)$product['id'],
            'title' => $name,
            'description' => $description,
            'link' => $baseUrl . '/' . rawurlencode($slug),
            'image_link' => $image,
            'price' => number_format($price, 2, '.', '') . ' INR',
            'availability' => (int)($product['stock_quantity'] ?? 0) > 0 ? 'in_stock' : 'out_of_stock',
            'condition' => 'new',
            'brand' => 'Valerie Jewels',
        ];
        foreach (['color', 'size', 'gender', 'age_group'] as $attribute) {
            $value = trim((string)($product['feed_' . $attribute] ?? ''));
            if ($value !== '') $fields[$attribute] = $value;
        }
        $xml .= '<item>';
        foreach ($fields as $key => $value) $xml .= '<g:' . $key . '>' . $escape($value) . '</g:' . $key . '>';
        $xml .= "</item>\n";
    }
    return $xml . '</channel></rss>';
}
