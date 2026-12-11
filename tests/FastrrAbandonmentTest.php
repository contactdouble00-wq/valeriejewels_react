<?php
require_once __DIR__ . '/../api/fastrr/service.php';
$pdo = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
FastrrCheckout::ensureTable($pdo);
$pdo->exec("INSERT INTO fastrr_checkout_sessions (id, quote_json, provider_order_id, created_at) VALUES ('test-session', '{}', 'provider-test', 1)");
$result = FastrrCheckout::recordAbandonment($pdo, ['event' => 'Abandon Cart', 'data' => ['order_id' => 'provider-test', 'reason' => 'Changed mind']]);
if (($result['status'] ?? '') !== 'cancelled') throw new RuntimeException('Abandon Cart event was not recorded');
if ($pdo->query('SELECT abandon_reason FROM fastrr_checkout_sessions')->fetchColumn() !== 'Changed mind') throw new RuntimeException('Reason missing');
$result = FastrrCheckout::recordAbandonment($pdo, ['event' => 'Abandon Cart', 'data' => ['cart_id' => 'provider-test', 'customer' => ['name' => 'Test Customer', 'phone' => '9023422392', 'email' => 'test@example.com']]]);
$contact = $pdo->query('SELECT customer_name, customer_phone, customer_email FROM fastrr_checkout_sessions')->fetch(PDO::FETCH_ASSOC);
if ($contact !== ['customer_name' => 'Test Customer', 'customer_phone' => '9023422392', 'customer_email' => 'test@example.com']) throw new RuntimeException('Customer details missing');
$result = FastrrCheckout::recordAbandonment($pdo, ['data' => ['cart_data' => ['cart_id' => 'provider-test', 'custom_attributes' => ['checkout_session_id' => 'test-session']], 'customer_data' => ['name' => 'Updated Customer']]], true);
if (($result['status'] ?? '') !== 'cancelled' || $pdo->query('SELECT customer_name FROM fastrr_checkout_sessions')->fetchColumn() !== 'Updated Customer') throw new RuntimeException('Abandon Cart webhook without an event was not recorded');
$pdo->exec("UPDATE fastrr_checkout_sessions SET order_id = 1, status = 'completed'");
FastrrCheckout::recordAbandonment($pdo, ['event' => 'CANCELLED', 'order_id' => 'provider-test']);
if ($pdo->query('SELECT status FROM fastrr_checkout_sessions')->fetchColumn() !== 'completed') throw new RuntimeException('Late exit downgraded completed checkout');
echo "FasTRR abandonment checks passed\n";
