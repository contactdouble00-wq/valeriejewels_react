<?php
require_once __DIR__ . '/../api/fastrr/recovery.php';
$pdo = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$pdo->exec('CREATE TABLE email_logs (id INTEGER PRIMARY KEY, checkout_session_id TEXT, email_type TEXT, status TEXT)');
FastrrCheckout::ensureTable($pdo);
$id = str_repeat('a', 64);
$pdo->prepare("INSERT INTO fastrr_checkout_sessions (id, quote_json, status, customer_email, created_at) VALUES (?, '{}', 'cancelled', 'buyer@example.com', ?)")->execute([$id, time() - 1800]);
$check = static function (callable $action): void { try { $action(); } catch (InvalidArgumentException $e) { return; } throw new RuntimeException('Invalid checkout email was allowed'); };
$check(fn() => FastrrRecovery::send($pdo, $id, 'order_confirmation'));
$pdo->exec("UPDATE fastrr_checkout_sessions SET status = 'completed' WHERE id = '$id'");
$check(fn() => FastrrRecovery::send($pdo, $id));
$pdo->exec("UPDATE fastrr_checkout_sessions SET status = 'cancelled' WHERE id = '$id'");
$pdo->exec("INSERT INTO email_logs (checkout_session_id, email_type, status) VALUES ('$id', 'order_failed', 'sent')");
$result = FastrrRecovery::send($pdo, $id);
if (($result['status'] ?? '') !== 'skipped' || FastrrRecovery::sweep($pdo) !== 0) throw new RuntimeException('Recovery email deduplication failed');
$pdo->exec('DELETE FROM email_logs');
$pdo->prepare('UPDATE fastrr_checkout_sessions SET recovery_claimed_at = ? WHERE id = ?')->execute([time(), $id]);
if ((FastrrRecovery::send($pdo, $id)['status'] ?? '') !== 'skipped') throw new RuntimeException('Concurrent recovery claim was ignored');
echo "FasTRR recovery checks passed\n";
