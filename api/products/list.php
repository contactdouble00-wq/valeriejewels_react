<?php
/**
 * VALERIE JEWELS — Product Listing Endpoint
 * Supports category filtering, price bounds, sorting, search, and pagination.
 */

require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/config/database.php';

handleCors();

try {
    $pdo = Database::getConnection();

    // Auto-heal: Ensure Mystery Jar product has canonical slug 'mystery-jewellery-jar'
    try {
        $pdo->exec("
            UPDATE products 
            SET slug = 'mystery-jewellery-jar' 
            WHERE slug IN ('t', 'mystery-jar') 
              AND (name LIKE '%mystery%' OR category_id IN (SELECT id FROM categories WHERE slug = 'mystery-jar'))
        ");
    } catch (Throwable $te) {}

    // Query parameters
    $category   = trim($_GET['category'] ?? '');
    $minPrice   = isset($_GET['min_price']) && is_numeric($_GET['min_price']) ? (float)$_GET['min_price'] : null;
    $maxPrice   = isset($_GET['max_price']) && is_numeric($_GET['max_price']) ? (float)$_GET['max_price'] : null;
    $bestseller = isset($_GET['bestseller']) ? (int)$_GET['bestseller'] : null;
    $search     = trim($_GET['search'] ?? '');
    $sort       = trim($_GET['sort'] ?? 'popular');
    $page       = max(1, (int)($_GET['page'] ?? 1));
    $limit      = min(50, max(1, (int)($_GET['limit'] ?? 12)));
    $offset     = ($page - 1) * $limit;

    // Base WHERE conditions
    $where = ['p.is_active = 1', 'c.is_active = 1'];
    $params = [];

    // Filter by Category (slug or id)
    if (!empty($category) && $category !== 'all') {
        if (is_numeric($category)) {
            $where[] = 'p.category_id = :category_id';
            $params[':category_id'] = (int)$category;
        } else {
            $normalizedCat = strtolower($category);
            if (in_array($normalizedCat, ['jhumka-boxes', 'jhumkha-box', 'jhumka-box'])) {
                $where[] = "c.slug IN ('jhumka-boxes', 'jhumkha-box', 'jhumka-box')";
            } elseif (in_array($normalizedCat, ['mystery-jar', 'mystery-jewellery-jar', 'mystery-box'])) {
                $where[] = "(c.slug IN ('mystery-jar', 'mystery-jewellery-jar') OR p.name LIKE '%mystery%' OR p.slug LIKE '%mystery%')";
            } else {
                $where[] = 'c.slug = :category_slug';
                $params[':category_slug'] = $category;
            }
        }
    }

    // Filter by Price range
    if ($minPrice !== null) {
        $where[] = 'p.price >= :min_price';
        $params[':min_price'] = $minPrice;
    }
    if ($maxPrice !== null) {
        $where[] = 'p.price <= :max_price';
        $params[':max_price'] = $maxPrice;
    }

    // Filter by Bestseller
    if ($bestseller !== null) {
        $where[] = 'p.is_bestseller = :bestseller';
        $params[':bestseller'] = $bestseller;
    }

    // Search query
    if (!empty($search)) {
        $where[] = '(p.name LIKE :search_term OR p.short_description LIKE :search_term OR p.description LIKE :search_term)';
        $params[':search_term'] = '%' . $search . '%';
    }

    $whereSql = implode(' AND ', $where);

    // Priority for Mystery Jar when viewing "all" pieces or default sorting
    $mysteryOrder = "(CASE WHEN (c.slug = 'mystery-jar' OR p.slug = 'mystery-jewellery-jar' OR p.name LIKE '%Mystery%') THEN 0 ELSE 1 END)";

    // Sorting options: in "All pieces" or default popular sort, Mystery Jar ranks first
    $orderBy = match ($sort) {
        'price_low'  => (empty($category) || $category === 'all') ? "{$mysteryOrder} ASC, p.price ASC, p.id DESC" : 'p.price ASC, p.id DESC',
        'price_high' => (empty($category) || $category === 'all') ? "{$mysteryOrder} ASC, p.price DESC, p.id DESC" : 'p.price DESC, p.id DESC',
        'newest'     => (empty($category) || $category === 'all') ? "{$mysteryOrder} ASC, p.id DESC" : 'p.id DESC',
        default      => "{$mysteryOrder} ASC, p.is_bestseller DESC, p.id DESC", // 'popular'
    };

    // 1. Get Total Count
    $countSql = "
        SELECT COUNT(*)
        FROM products p
        JOIN categories c ON p.category_id = c.id
        WHERE {$whereSql}
    ";
    $countStmt = $pdo->prepare($countSql);
    $countStmt->execute($params);
    $totalItems = (int)$countStmt->fetchColumn();
    $totalPages = (int)ceil($totalItems / $limit);

    // 2. Fetch Paginated Products
    $sql = "
        SELECT 
            p.id,
            p.category_id,
            c.name AS category_name,
            c.slug AS category_slug,
            p.name,
            p.slug,
            p.short_description,
            p.card_title,
            p.mrp,
            p.price,
            p.sku,
            p.stock_quantity,
            p.pairs_count,
            p.is_anti_tarnish,
            p.material,
            p.is_bestseller,
            COALESCE(
                p.video_url,
                (SELECT image_url FROM product_images WHERE product_id = p.id AND (image_url LIKE '%.mp4%' OR image_url LIKE '%.webm%' OR image_url LIKE '%.mov%' OR image_url LIKE '%video_%') LIMIT 1)
            ) AS video_url,
            p.created_at,
            p.rating_avg,
            p.review_count,
            c.rating_avg AS category_rating_avg,
            ROUND(((p.mrp - p.price) / p.mrp) * 100) AS discount_percentage,
            COALESCE(
                (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = 1 AND image_url NOT LIKE '%.mp4%' AND image_url NOT LIKE '%.webm%' LIMIT 1),
                (SELECT image_url FROM product_images WHERE product_id = p.id AND image_url NOT LIKE '%.mp4%' AND image_url NOT LIKE '%.webm%' ORDER BY display_order ASC, id ASC LIMIT 1),
                (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, display_order ASC, id ASC LIMIT 1)
            ) AS primary_image
        FROM products p
        JOIN categories c ON p.category_id = c.id
        WHERE {$whereSql}
        ORDER BY {$orderBy}
        LIMIT :limit OFFSET :offset
    ";

    $stmt = $pdo->prepare($sql);
    foreach ($params as $key => $val) {
        $stmt->bindValue($key, $val);
    }
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();
    $products = $stmt->fetchAll();

    foreach ($products as &$prod) {
        if (empty($prod['pairs_count'])) {
            if (preg_match('/(\d+)\s*Pair/i', $prod['name'] . ' ' . ($prod['short_description'] ?? ''), $m)) {
                $prod['pairs_count'] = (int)$m[1];
            } else if (in_array($prod['category_slug'] ?? '', ['jhumka-boxes', 'jhumkha-box', 'jhumka-box']) || str_contains(strtolower($prod['name']), 'jhumka')) {
                $prod['pairs_count'] = 6;
            } else {
                $prod['pairs_count'] = null;
            }
        } else {
            $prod['pairs_count'] = (int)$prod['pairs_count'];
        }

        // Compute dynamic rating based on product rating_avg, category rating_avg, or default 4.9
        $dynRating = (!empty($prod['rating_avg']) && (float)$prod['rating_avg'] > 0)
            ? (float)$prod['rating_avg']
            : ((!empty($prod['category_rating_avg']) && (float)$prod['category_rating_avg'] > 0)
                ? (float)$prod['category_rating_avg']
                : 4.9);
        $dynReviewsCount = (!empty($prod['review_count']) && (int)$prod['review_count'] > 0)
            ? (int)$prod['review_count']
            : 128;

        $prod['rating'] = $dynRating;
        $prod['rating_avg'] = $dynRating;
        $prod['review_count'] = $dynReviewsCount;

        if (!empty($prod['primary_image'])) {
            $prod['primary_image'] = preg_replace('#^(https?://[^/]+)?/uploads/#i', '$1/api/uploads/', $prod['primary_image']);
        }
        if (!empty($prod['video_url'])) {
            $prod['video_url'] = preg_replace('#^(https?://[^/]+)?/uploads/#i', '$1/api/uploads/', $prod['video_url']);
        }
    }
    unset($prod);

    // Batch fetch active variants for all retrieved products
    $productIds = array_column($products, 'id');
    if (!empty($productIds)) {
        $inPlaceholders = implode(',', array_fill(0, count($productIds), '?'));
        $varStmt = $pdo->prepare("
            SELECT id, product_id, sku, title, option1_name, option1_value, mrp, price, stock_quantity, is_active
            FROM product_variants
            WHERE product_id IN ({$inPlaceholders}) AND is_active = 1
            ORDER BY id ASC
        ");
        $varStmt->execute($productIds);
        $allVars = $varStmt->fetchAll(PDO::FETCH_ASSOC);

        $varsByProduct = [];
        foreach ($allVars as $v) {
            $varsByProduct[$v['product_id']][] = $v;
        }

        foreach ($products as &$p) {
            $p['variants'] = $varsByProduct[$p['id']] ?? [];
            if (!empty($p['variants'])) {
                $prices = array_filter(array_map(fn($v) => (float)$v['price'], $p['variants']), fn($pr) => $pr > 0);
                if (!empty($prices)) {
                    $p['min_variant_price'] = min($prices);
                    $p['max_variant_price'] = max($prices);
                }
            }
        }
        unset($p);
    }

    $meta = [
        'page'        => $page,
        'limit'       => $limit,
        'total_items' => $totalItems,
        'total_pages' => $totalPages,
    ];

    ApiResponse::success($products, 'Products retrieved successfully', 200, $meta);

} catch (Throwable $e) {
    ApiResponse::error('Failed to retrieve products: ' . $e->getMessage(), 500);
}
