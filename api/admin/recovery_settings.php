<?php
require_once dirname(__DIR__) . '/utils/admin_auth.php';
require_once dirname(__DIR__) . '/utils/recovery_settings.php';

$adminUser = AdminAuth::authenticate(['admin']);
$pdo = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') {
    ApiResponse::success(RecoverySettings::get($pdo));
} elseif ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) ApiResponse::error('Invalid recovery timing settings.', 400);
    try {
        $settings = RecoverySettings::save($pdo, $input);
        AdminAuth::logActivity($adminUser['id'], 'update_recovery_email_timing', 'settings', 0, $settings);
        ApiResponse::success($settings, 'Recovery email timing saved.');
    } catch (InvalidArgumentException $e) {
        ApiResponse::error($e->getMessage(), 422);
    } catch (Throwable $e) {
        error_log('[RecoverySettings] Save failed: ' . $e->getMessage());
        ApiResponse::error('Could not save recovery email timing.', 500);
    }
} else {
    ApiResponse::error('Method not allowed.', 405);
}
