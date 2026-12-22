<?php
/** Public Google Merchant Center RSS feed, generated from the active catalogue. */
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/utils/merchant_feed.php';

try {
    $pdo = Database::getConnection();
    $rows = $pdo->query("SELECT p.id, p.name, p.slug, p.description, p.short_description, p.price,
        p.stock_quantity, p.feed_color, p.feed_size, p.feed_gender, p.feed_age_group,
        (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id
         AND pi.image_url NOT LIKE '%.mp4%' AND pi.image_url NOT LIKE '%.webm%'
         AND pi.image_url NOT LIKE '%.mov%' AND pi.image_url NOT LIKE '%video_%'
         ORDER BY pi.is_primary DESC, pi.display_order ASC, pi.id ASC LIMIT 1) AS image_url
        FROM products p JOIN categories c ON c.id = p.category_id
        WHERE p.is_active = 1 AND c.is_active = 1 ORDER BY p.id")->fetchAll(PDO::FETCH_ASSOC);
    header('Content-Type: application/xml; charset=UTF-8');
    header('Cache-Control: public, max-age=900');
    echo merchantFeedXml($rows, 'https://valeriejewels.in');
} catch (Throwable $e) {
    error_log('[Merchant feed] ' . $e->getMessage());
    http_response_code(503);
    header('Content-Type: text/plain; charset=UTF-8');
    echo 'Product feed temporarily unavailable';
}
