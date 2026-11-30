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

RateLimiter::check('checkout_otp_verify', 30, 600);
$id = (string)($input['challenge_id'] ?? '');
$code = (string)($input['otp'] ?? '');
if (!preg_match('/^[a-f0-9]{64}$/', $id) || !preg_match('/^[0-9]{6}$/', $code)) ApiResponse::error('Request a verification code first.', 422);
try {
    if (!CheckoutOtp::verify(Database::getConnection(), $id, $phone, $code)) {
        ApiResponse::error('Incorrect, expired or already used code. Request a new code if needed.', 400);
    }
    ApiResponse::success(['verified' => true, 'phone' => $phone], 'Phone verified.');
} catch (Throwable $e) {
    error_log('[Checkout OTP] Verification unavailable: ' . $e->getMessage());
    ApiResponse::error('Verification is unavailable. Please try again later.', 503);
}
