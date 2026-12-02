<?php
/**
 * VALERIE JEWELS — Shiprocket Fastrr Catalog API: Fetch Products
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
    $productTotal = (int)$pdo->query('SELECT COUNT(*) FROM products WHERE is_active = 1')->fetchColumn();
    $bundleTotal = 0;
    try {
        $bundleTotal = (int)$pdo->query('SELECT COUNT(*) FROM bundles WHERE is_active = 1')->fetchColumn();
    } catch (Throwable $be) {}
    $total = $productTotal + $bundleTotal;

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

    $products = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $r) {
        $products[] = FastrrCheckout::catalogProduct($pdo, $r, $baseUrl);
    }

    // Append active bundles cleanly across any page size right after active products.
    $remaining = $limit - count($products);
    if ($remaining > 0 && $bundleTotal > 0) {
        $bundleOffset = max(0, $offset - $productTotal);
        $bStmt = $pdo->prepare('SELECT * FROM bundles WHERE is_active = 1 ORDER BY id ASC LIMIT :limit OFFSET :offset');
        $bStmt->bindValue(':limit', $remaining, PDO::PARAM_INT);
        $bStmt->bindValue(':offset', $bundleOffset, PDO::PARAM_INT);
        $bStmt->execute();
        foreach ($bStmt->fetchAll(PDO::FETCH_ASSOC) as $b) {
            $products[] = FastrrCheckout::catalogBundle($pdo, $b, $baseUrl);
        }
    }

    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['data' => ['total' => $total, 'products' => $products]], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => $e->getMessage()]);
}
