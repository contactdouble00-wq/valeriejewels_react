<?php
/**
 * VALERIE JEWELS — Shiprocket Fastrr Catalog API: Fetch Products
 * Conforms to Shiprocket Checkout Custom Integration Specification
 */

require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/config/database.php';

handleCors();

$page = max(1, (int)($_GET['page'] ?? 1));
$limit = min(250, max(1, (int)($_GET['limit'] ?? 100)));
$offset = ($page - 1) * $limit;

try {
    $pdo = Database::getConnection();

    // Query active products
    $stmt = $pdo->prepare("
        SELECT p.*, c.name as category_name
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.is_active = 1
        ORDER BY p.id ASC
        LIMIT :limit OFFSET :offset
    ");
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $products = [];
    foreach ($rows as $r) {
        $pId = (int)$r['id'];

        // Get images
        $imgStmt = $pdo->prepare("SELECT image_url FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, display_order ASC");
        $imgStmt->execute([$pId]);
        $imgs = $imgStmt->fetchAll(PDO::FETCH_COLUMN);

        $primaryImg = !empty($imgs[0]) ? $imgs[0] : 'https://valeriejewels.in/hero-jewelry-model.jpg';
        if (str_starts_with($primaryImg, '/')) {
            $primaryImg = 'https://valeriejewels.in' . $primaryImg;
        }

        // Get variants
        $varStmt = $pdo->prepare("SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY id ASC");
        $varStmt->execute([$pId]);
        $variantsRaw = $varStmt->fetchAll(PDO::FETCH_ASSOC);

        $variants = [];
        if (!empty($variantsRaw)) {
            foreach ($variantsRaw as $v) {
                $vPrice = number_format((float)($v['price'] ?: $r['price']), 2, '.', '');
                $vMrp = number_format((float)($v['mrp'] ?: $r['mrp']), 2, '.', '');
                $variants[] = [
                    'id'               => (int)$v['id'] * 3 + 1,
                    'title'            => $v['title'] ?: 'Default',
                    'price'            => $vPrice,
                    'compare_at_price' => $vMrp,
                    'sku'              => $v['sku'] ?: ($r['sku'] . '-' . $v['id']),
                    'created_at'       => date('c', strtotime($v['created_at'] ?? 'now')),
                    'updated_at'       => date('c', strtotime($v['created_at'] ?? 'now')),
                    'quantity'         => (int)($v['stock_quantity'] ?? $r['stock_quantity'] ?? 50),
                    'taxable'          => true,
                    'grams'            => 50,
                    'image'            => ['src' => $primaryImg],
                    'weight'           => 0.05,
                    'weight_unit'      => 'kg',
                    'option_values'    => [
                        ($v['option1_name'] ?: 'Option') => ($v['option1_value'] ?: 'Standard')
                    ]
                ];
            }
        } else {
            // Default variant representing single product
            $price = number_format((float)$r['price'], 2, '.', '');
            $mrp = number_format((float)$r['mrp'], 2, '.', '');
            $variants[] = [
                'id'               => $pId * 3,
                'title'            => 'Standard Edition',
                'price'            => $price,
                'compare_at_price' => $mrp,
                'sku'              => $r['sku'] ?: ('VJ-PRD-' . $pId),
                'created_at'       => date('c', strtotime($r['created_at'] ?? 'now')),
                'updated_at'       => date('c', strtotime($r['created_at'] ?? 'now')),
                'quantity'         => (int)($r['stock_quantity'] ?? 50),
                'taxable'          => true,
                'grams'            => 50,
                'image'            => ['src' => $primaryImg],
                'weight'           => 0.05,
                'weight_unit'      => 'kg',
                'option_values'    => [
                    'Material' => ($r['material'] && stripos($r['material'], '18') === false) ? $r['material'] : 'Oxidized Jewellery'
                ]
            ];
        }

        $createdAt = date('c', strtotime($r['created_at'] ?? 'now'));

        $products[] = [
            'id'           => $pId,
            'title'        => $r['name'],
            'body_html'    => '<p>' . htmlspecialchars($r['description'] ?: $r['short_description'] ?: $r['name']) . '</p>',
            'vendor'       => 'VALERIÉ',
            'product_type' => $r['category_name'] ?: 'Jewelry',
            'created_at'   => $createdAt,
            'handle'       => $r['slug'] ?: ('product-' . $pId),
            'updated_at'   => $createdAt,
            'tags'         => 'Jewelry, Oxidized, Anti-Tarnish, Waterproof',
            'status'       => 'active',
            'variants'     => $variants,
            'image'        => ['src' => $primaryImg],
            'options'      => [
                [
                    'name'   => 'Material',
                    'values' => ['Oxidized Jewellery']
                ]
            ]
        ];
    }

    // Include active curated bundles using the reserved (id * 3 + 2) numeric ID space on page 1
    if ($page === 1) {
        try {
            $bRows = $pdo->query("SELECT * FROM bundles WHERE is_active = 1 ORDER BY id ASC")->fetchAll(PDO::FETCH_ASSOC);
            foreach ($bRows as $b) {
                $bId = (int)$b['id'];
                $bImg = 'https://valeriejewels.in/hero-jewelry-model.jpg';
                $imgQ = $pdo->prepare("SELECT pi.image_url FROM bundle_items bi JOIN product_images pi ON pi.product_id = bi.product_id WHERE bi.bundle_id = ? ORDER BY pi.is_primary DESC, pi.display_order ASC LIMIT 1");
                $imgQ->execute([$bId]);
                $foundImg = $imgQ->fetchColumn();
                if ($foundImg) {
                    $bImg = str_starts_with($foundImg, '/') ? ('https://valeriejewels.in' . $foundImg) : $foundImg;
                }
                $bCreatedAt = date('c', strtotime($b['created_at'] ?? 'now'));
                $products[] = [
                    'id'           => 100000 + $bId,
                    'title'        => $b['title'],
                    'body_html'    => '<p>' . htmlspecialchars($b['description'] ?: $b['title']) . '</p>',
                    'vendor'       => 'VALERIÉ',
                    'product_type' => $b['badge_text'] ?: 'Curated Combo Set',
                    'created_at'   => $bCreatedAt,
                    'handle'       => $b['slug'] ?: ('bundle-' . $bId),
                    'updated_at'   => $bCreatedAt,
                    'tags'         => 'Jewelry, Bundle, Combo, Gift Set',
                    'status'       => 'active',
                    'variants'     => [[
                        'id'               => $bId * 3 + 2,
                        'title'            => $b['badge_text'] ?: 'Combo Set',
                        'price'            => number_format((float)$b['bundle_price'], 2, '.', ''),
                        'compare_at_price' => number_format((float)$b['compare_price'], 2, '.', ''),
                        'sku'              => 'VJ-BND-' . $bId,
                        'created_at'       => $bCreatedAt,
                        'updated_at'       => $bCreatedAt,
                        'quantity'         => 50,
                        'taxable'          => true,
                        'grams'            => 100,
                        'image'            => ['src' => $bImg],
                        'weight'           => 0.1,
                        'weight_unit'      => 'kg',
                        'option_values'    => ['Set' => ($b['badge_text'] ?: 'Combo Set')],
                    ]],
                    'image'        => ['src' => $bImg],
                    'options'      => [['name' => 'Set', 'values' => [$b['badge_text'] ?: 'Combo Set']]],
                ];
            }
        } catch (Throwable $be) {}
    }

    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['products' => $products], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => $e->getMessage()]);
}
