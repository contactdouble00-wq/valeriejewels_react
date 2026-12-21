<?php
require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once __DIR__ . '/service.php';
require_once __DIR__ . '/unified_orders.php';
handleCors();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') ApiResponse::error('Method not allowed.', 405);
$id = (string)($_GET['session_id'] ?? '');
if (!preg_match('/^[a-f0-9]{64}$/', $id)) ApiResponse::error('Invalid session.', 422);
try {
    $pdo = Database::getConnection();
    FastrrCheckout::ensureTable($pdo);
    UnifiedCheckoutOrders::schema($pdo);
    $stmt = $pdo->prepare('SELECT s.provider_order_id, s.status AS session_status, s.abandon_reason, o.order_number, o.payment_status, o.checkout_state FROM fastrr_checkout_sessions s LEFT JOIN orders o ON o.id = COALESCE(s.order_id, s.unified_order_id) WHERE s.id = ?');
    $stmt->execute([$id]); $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$row) ApiResponse::error('Session not found.', 404);
    // A cancelled checkout can still have a captured payment if the provider's
    // exit event raced its paid event. Always verify the provider order.
    if (($row['checkout_state'] ?? null) !== null && !empty($row['provider_order_id'])) {
        $settings = FastrrCheckout::settings($pdo);
        $synced = FastrrCheckout::syncSession($pdo, (string)$row['provider_order_id'], $settings);
        if (!empty($synced['order_id'])) {
            FastrrCheckout::afterRecorded($pdo, $synced, $settings);
            $stmt->execute([$id]); $row = $stmt->fetch(PDO::FETCH_ASSOC) ?: $row;
        }
    }
    ApiResponse::success([
        'confirmed' => !empty($row['order_number']) && empty($row['checkout_state']),
        'payment_received' => in_array($row['payment_status'] ?? '', ['paid', 'partial_paid'], true),
        'order_number' => $row['order_number'],
        'payment_status' => $row['payment_status'],
        'session_status' => $row['session_status'] ?? 'open',
        'abandon_reason' => $row['abandon_reason'] ?? null,
    ]);
} catch (Throwable $e) { ApiResponse::error('Order status is temporarily unavailable.', 503); }
