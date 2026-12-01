<?php
require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/utils/rate_limiter.php';
require_once __DIR__ . '/service.php';
handleCors();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') ApiResponse::error('Method not allowed.', 405);
RateLimiter::check('fastrr_session', 20, 600);
$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input) || !is_array($input['items'] ?? null)) ApiResponse::error('Invalid cart.', 422);
try {
    $pdo = Database::getConnection();
    $settings = FastrrCheckout::settings($pdo);
    if (($settings['checkout_engine'] ?? '') !== 'shiprocket_fastrr') ApiResponse::error('Fastrr checkout is not enabled.', 409);
    $apiKey = trim($settings['fastrr_app_id'] ?? '');
    $secretKey = trim($settings['fastrr_secret_key'] ?? '');
    if ($apiKey === '' || $secretKey === '' || empty($settings['fastrr_webhook_secret'])) {
        ApiResponse::error('Fastrr checkout configuration is incomplete.', 503);
    }
    $quote = FastrrCheckout::quote($pdo, $input['items'], (string)($input['coupon_code'] ?? ''), $settings);
    FastrrCheckout::ensureTable($pdo);
    $reference = bin2hex(random_bytes(32));
    $pdo->prepare('INSERT INTO fastrr_checkout_sessions (id, quote_json, created_at) VALUES (?, ?, ?)')
        ->execute([$reference, json_encode($quote, JSON_THROW_ON_ERROR), time()]);
    $config = require dirname(__DIR__) . '/config/config.php';
    $baseUrl = rtrim($config['app']['url'] ?? '', '/');
    if (!str_starts_with($baseUrl, 'https://')) ApiResponse::error('A secure public store URL is required for Fastrr.', 503);
    $items = array_map(function ($line) use ($baseUrl) {
        $img = (string)($line['image_url'] ?? '');
        if ($img === '') {
            $img = $baseUrl . '/logo.png';
        } elseif (str_starts_with($img, '/')) {
            $img = $baseUrl . $img;
        }
        return [
            'variant_id' => $line['catalog_id'], 'quantity' => $line['quantity'],
            'catalog_data' => ['price' => $line['price'] / 100, 'name' => $line['name'], 'image_url' => $img]
        ];
    }, $quote['items']);
    $cart = ['items' => $items, 'mobile_app' => false,
        'custom_attributes' => [
            'checkout_session_id' => $reference,
            'prepaid_discount' => ($quote['prepaid_discount'] ?? 0) / 100,
        ],
        'partial_cod_enabled' => $quote['partial_enabled'], 'partial_advance' => $quote['partial_advance'] / 100,
        // Fastrr's Partial COD uses the COD payment rail. Keep that rail available
        // when partial payment is enabled; the dashboard rule hides full COD.
        'cod_available' => $quote['cod_enabled'] || $quote['partial_enabled']];
    if ($quote['discount'] > 0) $cart['cart_discount'] = ['coupon_code' => $quote['coupon_code'], 'amount' => $quote['discount'] / 100];
    $json = json_encode(['cart_data' => $cart, 'redirect_url' => $baseUrl . '/?fastrr_return=' . $reference,
        'timestamp' => gmdate('Y-m-d\TH:i:s\Z')], JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    $ch = curl_init('https://checkout-api.shiprocket.com/api/v1/access-token/checkout');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $json, CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 15, CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'X-Api-Key: ' . $apiKey,
            'X-Api-HMAC-SHA256: ' . base64_encode(hash_hmac('sha256', $json, $secretKey, true))]]);
    $response = curl_exec($ch); $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $decoded = is_string($response) ? json_decode($response, true) : null;
    if ($http !== 200 || empty($decoded['ok']) || empty($decoded['result']['token'])) {
        error_log('[Fastrr] Token request failed with HTTP ' . $http);
        ApiResponse::error('Hosted checkout is unavailable. Please try again.', 502);
    }
    $providerId = $decoded['result']['data']['order_id'] ?? null;
    if ($providerId) $pdo->prepare('UPDATE fastrr_checkout_sessions SET provider_order_id = ? WHERE id = ?')->execute([(string)$providerId, $reference]);
    ApiResponse::success(['token' => $decoded['result']['token'], 'session_id' => $reference, 'provider' => 'shiprocket_fastrr']);
} catch (InvalidArgumentException $e) {
    ApiResponse::error($e->getMessage(), 422);
} catch (Throwable $e) {
    error_log('[Fastrr] Session failed: ' . $e->getMessage());
    ApiResponse::error('Checkout is unavailable. Please try again.', 503);
}
