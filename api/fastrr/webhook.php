<?php
require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once __DIR__ . '/service.php';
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
    $result = FastrrCheckout::record($pdo, $payload);
    if (!empty($result['order_id']) && empty($result['duplicate'])) {
        try {
            require_once dirname(__DIR__) . '/utils/mailer.php';
            MailerService::sendOrderConfirmation($result['order_id']);
        } catch (Throwable $e) { error_log('[Fastrr] Confirmation email failed for order ' . $result['order_id']); }
        try {
            require_once dirname(__DIR__) . '/utils/meta_capi.php';
            MetaCapiService::sendPurchaseEvent($result['order_id']);
        } catch (Throwable $e) { error_log('[Fastrr] Purchase event failed for order ' . $result['order_id']); }
        // Only auto-sync externally when JustShyp is the default courier; Shiprocket is already connected via Fastrr.
        try {
            require_once dirname(__DIR__) . '/shipping/DeliveryProviderFactory.php';
            $provider = DeliveryProviderFactory::getDefaultProvider();
            $fastrrSettings = FastrrCheckout::settings($pdo);
            if ($provider->getName() === 'justshyp' && ($fastrrSettings['justshyp_auto_sync'] ?? true)) {
                $provider->createShipment((int)$result['order_id']);
            }
        } catch (Throwable $e) { error_log('[Fastrr] Fulfillment sync failed for order ' . $result['order_id'] . ': ' . $e->getMessage()); }
    }
    ApiResponse::success($result);
} catch (InvalidArgumentException $e) {
    error_log('[Fastrr] Webhook rejected: ' . $e->getMessage());
    ApiResponse::error($e->getMessage(), 422);
} catch (Throwable $e) {
    error_log('[Fastrr] Webhook failed: ' . $e->getMessage());
    ApiResponse::error('Order synchronization failed. Retry required.', 500);
}
