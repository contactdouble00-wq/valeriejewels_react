<?php
require_once __DIR__ . '/../api/utils/auto_recovery.php';

$pdo = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$pdo->exec('CREATE TABLE orders (id INTEGER PRIMARY KEY, created_at TEXT, updated_at TEXT, payment_status TEXT, order_status TEXT)');
(new ReflectionProperty(Database::class, 'instance'))->setValue(null, $pdo);

$insert = $pdo->prepare('INSERT INTO orders (id, created_at, updated_at, payment_status, order_status) VALUES (?, ?, ?, ?, ?)');
$insert->execute([1, date('Y-m-d H:i:s', time() - 3600), date('Y-m-d H:i:s', time() - 3600), 'pending', 'pending']);
$result = AutoRecoveryService::sendForOrder(1);
if (($result['status'] ?? '') !== 'scheduled' || abs(strtotime($result['send_after']) - (time() + 5 * 3600)) > 2) {
    throw new RuntimeException('Pending checkout recovery was not scheduled six hours after creation.');
}

$insert->execute([2, date('Y-m-d H:i:s', time() - 3600), date('Y-m-d H:i:s', time() - 3600), 'paid', 'confirmed']);
if ((AutoRecoveryService::sendForOrder(2)['status'] ?? '') !== 'already_completed') {
    throw new RuntimeException('Paid order recovery was not suppressed.');
}

$insert->execute([3, date('Y-m-d H:i:s', time() - 8 * 3600), date('Y-m-d H:i:s', time() - 3600), 'failed', 'failed']);
$result = AutoRecoveryService::sendForOrder(3);
if (($result['status'] ?? '') !== 'scheduled' || abs(strtotime($result['send_after']) - (time() + 5 * 3600)) > 2) {
    throw new RuntimeException('Failed checkout recovery was not scheduled six hours after failure.');
}

echo "Automatic recovery delay checks passed\n";
