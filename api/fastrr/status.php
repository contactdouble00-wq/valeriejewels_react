<?php
require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once __DIR__ . '/service.php';
handleCors();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') ApiResponse::error('Method not allowed.', 405);
$id = (string)($_GET['session_id'] ?? '');
if (!preg_match('/^[a-f0-9]{64}$/', $id)) ApiResponse::error('Invalid session.', 422);
try {
    $pdo = Database::getConnection();
    FastrrCheckout::ensureTable($pdo);
    $stmt = $pdo->prepare('SELECT o.order_number, o.payment_status, o.order_status FROM fastrr_checkout_sessions s LEFT JOIN orders o ON o.id = s.order_id WHERE s.id = ?');
    $stmt->execute([$id]); $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$row) ApiResponse::error('Session not found.', 404);
    ApiResponse::success(['confirmed' => !empty($row['order_number']), 'order_number' => $row['order_number'], 'payment_status' => $row['payment_status']]);
} catch (Throwable $e) { ApiResponse::error('Order status is temporarily unavailable.', 503); }
