<?php
require_once __DIR__ . '/../api/utils/razorpay_reconcile.php';

function assertSame($actual, $expected, string $label): void
{
    if ($actual !== $expected) {
        throw new RuntimeException("{$label}: expected " . json_encode($expected) . ', got ' . json_encode($actual));
    }
}

$pdo = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$pdo->exec("
    CREATE TABLE site_settings (`key` TEXT PRIMARY KEY, `value` TEXT);
    CREATE TABLE orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT,
        payment_type TEXT,
        payment_status TEXT,
        order_status TEXT,
        gateway TEXT DEFAULT 'razorpay',
        fastrr_order_id TEXT,
        total_amount REAL,
        amount_paid_upfront REAL,
        amount_due_on_delivery REAL,
        updated_at TEXT
    );
");
$pdo->prepare("INSERT INTO site_settings (`key`, `value`) VALUES ('payment_settings', ?)")
    ->execute([json_encode(['razorpay_key_id' => 'rzp_test_1', 'razorpay_key_secret' => 'sec_1'])]);

// 1. Order prematurely marked failed heals when Razorpay has captured payment under order_id
$pdo->exec("INSERT INTO orders (order_number, payment_type, payment_status, order_status, fastrr_order_id, total_amount, amount_paid_upfront, amount_due_on_delivery)
    VALUES ('VJ-TEST-1', 'full_prepaid', 'failed', 'failed', 'order_TEST1', 999, 0, 0)");
$ord1 = $pdo->query("SELECT * FROM orders WHERE order_number = 'VJ-TEST-1'")->fetch(PDO::FETCH_ASSOC);

$fetcher = static function (string $path): ?array {
    if ($path === 'orders/order_TEST1/payments') {
        return ['items' => [['id' => 'pay_UBxFqbVZcLb7EG', 'status' => 'captured', 'amount' => 99900]]];
    }
    return ['items' => []];
};
$res1 = reconcileOrderWithRazorpay($pdo, $ord1, [], $fetcher, false);
assertSame($res1['verified'], true, 'Failed order heals from Razorpay order lookup');
assertSame($res1['order']['payment_status'], 'paid', 'Payment status becomes paid');
assertSame($res1['order']['order_status'], 'confirmed', 'Order status becomes confirmed');
assertSame((float)$res1['order']['amount_paid_upfront'], 999.0, 'Upfront amount updated');
assertSame($res1['order']['fastrr_order_id'], 'pay_UBxFqbVZcLb7EG', 'Payment ID recorded');

// 2. Pending partial-COD order heals via recent payments notes.order_number fallback
$pdo->exec("INSERT INTO orders (order_number, payment_type, payment_status, order_status, fastrr_order_id, total_amount, amount_paid_upfront, amount_due_on_delivery)
    VALUES ('VJ-TEST-2', 'partial', 'pending', 'pending', NULL, 999, 49, 950)");
$ord2 = $pdo->query("SELECT * FROM orders WHERE order_number = 'VJ-TEST-2'")->fetch(PDO::FETCH_ASSOC);

$fetcher2 = static function (string $path): ?array {
    if ($path === 'payments?count=50') {
        return ['items' => [['id' => 'pay_PARTIAL1', 'status' => 'captured', 'amount' => 4900, 'notes' => ['order_number' => 'VJ-TEST-2']]]];
    }
    return ['items' => []];
};
$res2 = reconcileOrderWithRazorpay($pdo, $ord2, [], $fetcher2, false);
assertSame($res2['verified'], true, 'Partial order heals via notes.order_number');
assertSame($res2['order']['payment_status'], 'partial_paid', 'Partial payment status');
assertSame((float)$res2['order']['amount_due_on_delivery'], 950.0, 'Partial balance preserved');

// 3. Truly unpaid order stays unverified
$pdo->exec("INSERT INTO orders (order_number, payment_type, payment_status, order_status, fastrr_order_id, total_amount, amount_paid_upfront, amount_due_on_delivery)
    VALUES ('VJ-TEST-3', 'full_prepaid', 'pending', 'pending', 'order_UNPAID', 999, 0, 0)");
$ord3 = $pdo->query("SELECT * FROM orders WHERE order_number = 'VJ-TEST-3'")->fetch(PDO::FETCH_ASSOC);
$res3 = reconcileOrderWithRazorpay($pdo, $ord3, [], static fn(): array => ['items' => []], false);
assertSame($res3['verified'], false, 'Unpaid order stays unverified');

// 4. COD order never reconciled as Razorpay paid
$pdo->exec("INSERT INTO orders (order_number, payment_type, payment_status, order_status, fastrr_order_id, total_amount, amount_paid_upfront, amount_due_on_delivery)
    VALUES ('VJ-TEST-4', 'cod', 'pending', 'confirmed', NULL, 999, 0, 999)");
$ord4 = $pdo->query("SELECT * FROM orders WHERE order_number = 'VJ-TEST-4'")->fetch(PDO::FETCH_ASSOC);
$res4 = reconcileOrderWithRazorpay($pdo, $ord4, [], $fetcher, false);
assertSame($res4['verified'], false, 'COD order skipped');

echo "Razorpay reconciliation tests passed.\n";
