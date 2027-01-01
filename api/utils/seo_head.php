<?php
/**
 * Gives each URL its own title, description, canonical and share tags in the first HTML response,
 * so crawlers do not see every page as a copy of the homepage.
 */

const SEO_BASE_URL = 'https://valeriejewels.in';
// Real app screens that must work but should stay out of search results.
const SEO_PRIVATE_PATHS = '#^/(admin|vj-manage-x1126|order-confirmation|order-failed|track)(/|$)#';

/**
 * @return array{status:int, page:?array, noindex:bool} page is null when the HTML should go out unchanged.
 */
function seoResolvePath(string $path, callable $getPdo): array {
    $path = strtolower(rtrim(rawurldecode($path), '/')) ?: '/';
    $pages = json_decode(file_get_contents(dirname(__DIR__) . '/config/seo_pages.json'), true, 512, JSON_THROW_ON_ERROR);
    foreach ($pages as $canonical => $page) {
        if ($path === $canonical || in_array($path, $page['aliases'], true)) {
            return ['status' => 200, 'page' => $page + ['canonical' => SEO_BASE_URL . $canonical], 'noindex' => false];
        }
    }
    if (preg_match(SEO_PRIVATE_PATHS, $path)) {
        return ['status' => 200, 'page' => null, 'noindex' => true];
    }

    $slug = preg_replace('#^/(products/)?#', '', $path);
    $product = str_contains($slug, '.') || str_contains($slug, '/') ? null : seoFindProduct($getPdo(), $slug);
    if ($product) {
        return ['status' => 200, 'page' => seoProductPage($product), 'noindex' => false];
    }
    return [
        'status' => 404,
        'page' => ['title' => 'Page Not Found | Valerie Jewels', 'description' => 'This page is not available at Valerie Jewels.', 'canonical' => null],
        'noindex' => true,
    ];
}

/** Matches slugs the same way as api/products/detail.php, so the head describes the product the shopper sees. */
function seoFindProduct(PDO $pdo, string $slug): ?array {
    $select = "SELECT p.*, (SELECT image_url FROM product_images WHERE product_id = p.id
            AND image_url NOT LIKE '%.mp4%' AND image_url NOT LIKE '%.webm%'
            ORDER BY is_primary DESC, display_order ASC, id ASC LIMIT 1) AS primary_image
        FROM products p WHERE p.is_active = 1 AND ";
    $find = function (string $where, array $params) use ($pdo, $select): ?array {
        $stmt = $pdo->prepare($select . $where . ' LIMIT 1');
        $stmt->execute($params);
        return $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
    };

    if (str_contains($slug, 'mystery')) {
        return $find("(p.slug LIKE '%mystery%' OR p.name LIKE '%mystery%') ORDER BY (p.slug = 'mystery-jewellery-jar') DESC, p.id DESC", []);
    }
    $exact = $find('p.slug = ?', [$slug]);
    // A single word would match unrelated products, so only hyphenated old slugs get the loose match.
    if ($exact || !str_contains($slug, '-')) return $exact;
    $prefix = substr($slug, 0, 25) . '%';
    $keywords = '%' . str_replace('-', '%', substr($slug, 0, 30)) . '%';
    return $find('(p.slug LIKE ? OR p.slug LIKE ? OR p.name LIKE ?)', [$prefix, $keywords, $prefix]);
}

/** Keep the title and description rules in step with setProductSeo() in frontend/src/utils/seo.js. */
function seoProductPage(array $product): array {
    $isMystery = str_contains(strtolower($product['slug'] . $product['name']), 'mystery');
    $clean = fn(?string $value): string => ltrim(trim(preg_replace(['/<[^>]*>/', '/[#*`_~]/', '/\s+/'], [' ', '', ' '], $value ?? '')), '- ');
    $text = $clean($product['meta_description']) ?: $clean($product['short_description']);
    // A short tagline says too little in search results, so the full description is used instead.
    if (!trim($product['meta_description'] ?? '') && mb_strlen($text) < 80) {
        $text = $clean($product['description']) ?: $text;
    }
    if (mb_strlen($text) < 30) {
        $text = "Buy {$product['name']} online at Valerie Jewels. Free delivery across India, COD available.";
    }
    $image = preg_replace('#^(https?://[^/]+)?/uploads/#i', '$1/api/uploads/', $product['primary_image'] ?? '');
    if ($image !== '' && !preg_match('#^https?://#i', $image)) {
        $image = SEO_BASE_URL . '/' . ltrim($image, '/');
    }
    // Built from the product name on purpose: Meta ads are linked to these titles.
    $title = "{$product['name']} | Buy Online | Valerie Jewels";
    $shareTitle = "{$product['name']} | Valerie Jewels";
    if ($isMystery) {
        $title = $shareTitle = trim($product['meta_title'] ?? '') ?: 'Mystery Jewellery Jar | Valerie Jewels';
    }
    return [
        'title' => $title,
        'share_title' => $shareTitle,
        'description' => mb_strlen($text) > 155 ? mb_substr($text, 0, 152) . '...' : $text,
        'canonical' => SEO_BASE_URL . '/' . ($isMystery ? 'mystery-jewellery-jar' : rawurlencode($product['slug'])),
        'image' => $image ?: null,
        'type' => 'product',
    ];
}

function seoApplyHead(string $html, ?array $page, bool $noindex): string {
    $escape = fn(string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    if ($page) {
        $html = preg_replace_callback('#<title>.*?</title>#s', fn() => '<title>' . $escape($page['title']) . '</title>', $html, 1);
        $tags = [
            'name="description"' => $page['description'],
            'property="og:title"' => $page['share_title'] ?? $page['title'],
            'property="og:description"' => $page['description'],
            'property="og:url"' => $page['canonical'],
            'property="og:type"' => $page['type'] ?? null,
            'name="twitter:title"' => $page['share_title'] ?? $page['title'],
            'name="twitter:description"' => $page['description'],
        ];
        if (!empty($page['image'])) {
            $tags += [
                'property="og:image"' => $page['image'],
                'property="og:image:secure_url"' => $page['image'],
                'property="og:image:alt"' => $page['title'],
                'name="twitter:image"' => $page['image'],
                'name="twitter:card"' => 'summary_large_image',
            ];
            // These describe the logo, not the product photo.
            $html = preg_replace('#\s*<meta property="og:image:(type|width|height)"[^>]*>#', '', $html);
        }
        foreach ($tags as $attribute => $value) {
            if ($value === null) continue;
            $html = preg_replace_callback('#(<meta\s+' . preg_quote($attribute, '#') . '\s+content=")[^"]*#', fn($m) => $m[1] . $escape($value), $html, 1);
        }
        $html = $page['canonical'] === null
            ? preg_replace('#\s*<link rel="canonical"[^>]*>#', '', $html)
            : preg_replace_callback('#(<link rel="canonical" href=")[^"]*#', fn($m) => $m[1] . $escape($page['canonical']), $html, 1);
    }
    return $noindex ? str_replace('</title>', "</title>\n  <meta name=\"robots\" content=\"noindex\" />", $html) : $html;
}
