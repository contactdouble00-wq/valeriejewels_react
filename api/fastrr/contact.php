<?php
/** Captures customer details sent by FasTRR's checkout iframe to its parent page. */
require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/utils/rate_limiter.php';
require_once __DIR__ . '/service.php';
handleCors();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') ApiResponse::error('Method not allowed.', 405);
RateLimiter::check('fastrr_contact', 30, 600);
$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) ApiResponse::error('Invalid contact data.', 422);
try {
    $pdo = Database::getConnection();
    $saved = FastrrCheckout::storeContact($pdo, $input, FastrrCheckout::settings($pdo));
    ApiResponse::success(['saved' => $saved]);
} catch (InvalidArgumentException $e) {
    ApiResponse::error($e->getMessage(), 422);
} catch (Throwable $e) {
    error_log('[Fastrr] Contact sync failed: ' . $e->getMessage());
    ApiResponse::error('Contact synchronization failed.', 500);
}
