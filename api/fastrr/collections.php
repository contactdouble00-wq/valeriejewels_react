<?php
/**
 * VALERIE JEWELS — Shiprocket Fastrr Catalog API: Fetch Collections
 * Conforms to Shiprocket Checkout Custom Integration Specification
 */

require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once __DIR__ . '/service.php';

handleCors();

$page = max(1, (int)($_GET['page'] ?? 1));
$limit = min(250, max(1, (int)($_GET['limit'] ?? 100)));
$offset = ($page - 1) * $limit;
$config = require dirname(__DIR__) . '/config/config.php';
$baseUrl = rtrim(($config['app']['url'] ?? '') ?: 'https://valeriejewels.in', '/');

try {
    $pdo = Database::getConnection();
    $total = (int)$pdo->query('SELECT COUNT(*) FROM categories WHERE is_active = 1')->fetchColumn();

    $stmt = $pdo->prepare("
        SELECT * FROM categories
        WHERE is_active = 1
        ORDER BY display_order ASC, id ASC
        LIMIT :limit OFFSET :offset
    ");
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $collections = [];
    foreach ($rows as $r) {
        $cId = (int)$r['id'];
        $img = FastrrCheckout::catalogUrl($r['image_url'] ?? null, $baseUrl);
        $createdAt = date('c', strtotime($r['created_at'] ?? 'now'));

        $collections[] = [
            'id'         => $cId,
            'updated_at' => $createdAt,
            'body_html'  => '<p>' . htmlspecialchars(($r['description'] ?? '') ?: $r['name']) . '</p>',
            'handle'     => ($r['slug'] ?? '') ?: ('collection-' . $cId),
            'image'      => ['src' => $img],
            'title'      => $r['name'],
            'created_at' => $createdAt
        ];
    }

    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['data' => ['total' => $total, 'collections' => $collections]], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => $e->getMessage()]);
}
