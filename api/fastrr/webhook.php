<?php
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
    $settings = FastrrCheckout::settings($pdo);
    if (!FastrrCheckout::authenticated($raw, $_SERVER['HTTP_X_API_HMAC_SHA256'] ?? '', $_SERVER['HTTP_X_FASTRR_WEBHOOK_TOKEN'] ?? '', $settings)) {
        ApiResponse::error('Invalid webhook authentication.', 401);
    }
    $payload = json_decode($raw, true);
    if (!is_array($payload)) ApiResponse::error('Invalid webhook payload.', 400);
    // Abandon Cart / cancelled checkout events have no order yet; persist the
    // session state so the admin can distinguish an open checkout from a drop-off.
    $abandonment = FastrrCheckout::recordAbandonment($pdo, $payload);
    if (!empty($abandonment['status'])) {
        require_once __DIR__ . '/unified_orders.php';
        if (!empty($abandonment['session_id'])) UnifiedCheckoutOrders::sync($pdo, $abandonment['session_id']);
        if (!empty($abandonment['session_id']) && $abandonment['status'] !== 'completed') {
            try { FastrrRecovery::send($pdo, $abandonment['session_id']); } catch (Throwable $e) { error_log('[Fastrr] Recovery email skipped: ' . $e->getMessage()); }
        }
        ApiResponse::success($abandonment);
    }
    $result = FastrrCheckout::record($pdo, $payload);
    FastrrCheckout::afterRecorded($pdo, $result, $settings);
    ApiResponse::success($result);
} catch (InvalidArgumentException $e) {
    error_log('[Fastrr] Webhook rejected: ' . $e->getMessage());
    ApiResponse::error($e->getMessage(), 422);
} catch (Throwable $e) {
    error_log('[Fastrr] Webhook failed: ' . $e->getMessage());
    ApiResponse::error('Order synchronization failed. Retry required.', 500);
}
