<?php
/**
 * VALERIE JEWELS — Shiprocket Fastrr Catalog API: Fetch Products by Collection
 * Conforms to Shiprocket Checkout Custom Integration Specification
 */

require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once __DIR__ . '/service.php';

handleCors();

$collectionId = (int)($_GET['collection_id'] ?? 0);
$page = max(1, (int)($_GET['page'] ?? 1));
$limit = min(250, max(1, (int)($_GET['limit'] ?? 100)));
$offset = ($page - 1) * $limit;
$config = require dirname(__DIR__) . '/config/config.php';
$baseUrl = rtrim(($config['app']['url'] ?? '') ?: 'https://valeriejewels.in', '/');

try {
    $pdo = Database::getConnection();

    $whereClause = 'p.is_active = 1';
    $params = [];
    if ($collectionId > 0) {
        $whereClause .= ' AND p.category_id = :cat_id';
        $params[':cat_id'] = $collectionId;
    }

    $countStmt = $pdo->prepare("SELECT COUNT(*) FROM products p WHERE {$whereClause}");
    foreach ($params as $k => $v) {
        $countStmt->bindValue($k, $v, PDO::PARAM_INT);
    }
    $countStmt->execute();
    $total = (int)$countStmt->fetchColumn();

    $stmt = $pdo->prepare("
        SELECT p.*, c.name as category_name
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE {$whereClause}
        ORDER BY p.id ASC
        LIMIT :limit OFFSET :offset
    ");
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v, PDO::PARAM_INT);
    }
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $products = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $r) {
        $products[] = FastrrCheckout::catalogProduct($pdo, $r, $baseUrl);
    }

    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['data' => ['total' => $total, 'products' => $products]], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => $e->getMessage()]);
}
