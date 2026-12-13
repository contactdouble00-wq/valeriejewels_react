<?php
/** FasTRR's Abandon Cart webhook is selected in the dashboard, not in its body. */
require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once __DIR__ . '/service.php';
require_once __DIR__ . '/recovery.php';
handleCors();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') ApiResponse::error('Method not allowed.', 405);
$raw = file_get_contents('php://input');
try {
    $pdo = Database::getConnection();
    if (!FastrrCheckout::authenticated($raw, $_SERVER['HTTP_X_API_HMAC_SHA256'] ?? '', $_SERVER['HTTP_X_FASTRR_WEBHOOK_TOKEN'] ?? '', FastrrCheckout::settings($pdo))) {
        ApiResponse::error('Invalid webhook authentication.', 401);
    }
    $payload = json_decode($raw, true);
    if (!is_array($payload)) ApiResponse::error('Invalid webhook payload.', 400);
    $result = FastrrCheckout::recordAbandonment($pdo, $payload, true);
    if (!empty($result['ignored'])) ApiResponse::error('Missing checkout or cart ID.', 422);
    require_once __DIR__ . '/unified_orders.php';
    if (!empty($result['session_id'])) UnifiedCheckoutOrders::sync($pdo, $result['session_id']);
    if (!empty($result['session_id']) && ($result['status'] ?? '') !== 'completed') {
        try { FastrrRecovery::send($pdo, $result['session_id']); } catch (Throwable $e) { error_log('[Fastrr] Abandon email skipped: ' . $e->getMessage()); }
    }
    ApiResponse::success($result);
} catch (Throwable $e) {
    error_log('[Fastrr] Abandon Cart webhook failed: ' . $e->getMessage());
    ApiResponse::error('Checkout synchronization failed. Retry required.', 500);
}
