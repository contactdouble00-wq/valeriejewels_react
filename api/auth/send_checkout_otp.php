<?php
require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/utils/checkout_otp.php';
require_once dirname(__DIR__) . '/utils/rate_limiter.php';
handleCors();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') ApiResponse::error('Method not allowed.', 405);
$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) ApiResponse::error('Invalid request.', 422);
$phone = preg_replace('/\D/', '', (string)($input['phone'] ?? ''));
if (strlen($phone) === 12 && str_starts_with($phone, '91')) $phone = substr($phone, 2);
if (!preg_match('/^[6-9][0-9]{9}$/', $phone)) ApiResponse::error('Enter a valid Indian mobile number.', 422);

RateLimiter::check('checkout_otp_send', 10, 600);
try {
    $pdo = Database::getConnection();
    $raw = $pdo->query("SELECT `value` FROM site_settings WHERE `key` = 'payment_settings'")->fetchColumn();
    $settings = $raw ? (json_decode($raw, true) ?: []) : [];
    require_once dirname(__DIR__) . '/utils/sms_gateway.php';
    $id = CheckoutOtp::issue($pdo, $phone, fn($code) => SmsGateway::sendOtp($phone, $code, $settings));
    ApiResponse::success(['challenge_id' => $id, 'is_live_delivery' => true], 'Verification code sent.');
} catch (Throwable $e) {
    error_log('[Checkout OTP] Send failed: ' . $e->getMessage());
    $status = $e->getCode() === 429 ? 429 : 503;
    ApiResponse::error($status === 429 ? 'Please wait before requesting another code.' : 'SMS could not be delivered. Please try again later.', $status);
}
