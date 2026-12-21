<?php
require_once __DIR__ . '/../api/fastrr/service.php';
require_once __DIR__ . '/../api/utils/checkout_otp.php';
function check($condition, $message) { if (!$condition) throw new RuntimeException($message); }
function rejects(callable $fn, string $message) {
    try { $fn(); } catch (InvalidArgumentException $e) { return; }
    throw new RuntimeException($message);
}
$pdo = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$pdo->exec('CREATE TABLE site_settings (`key` TEXT PRIMARY KEY, `value` TEXT)');
$pdo->prepare('INSERT INTO site_settings VALUES (?, ?)')->execute(['payment_settings', json_encode(['fastrr_app_id' => 'saved-account'])]);
putenv('FASTRR_APP_ID=outdated-environment');
putenv('FASTRR_WEBHOOK_SECRET=environment-fallback');
check(FastrrCheckout::settings($pdo)['fastrr_app_id'] === 'saved-account', 'Environment overrode saved Fastrr account');
check(FastrrCheckout::settings($pdo)['fastrr_webhook_secret'] === 'environment-fallback', 'Environment fallback missing');
putenv('FASTRR_APP_ID');
putenv('FASTRR_WEBHOOK_SECRET');
$pdo->exec("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price REAL, stock_quantity INTEGER, is_active INTEGER);
CREATE TABLE product_variants (id INTEGER PRIMARY KEY, product_id INTEGER, title TEXT, price REAL, stock_quantity INTEGER, is_active INTEGER);
CREATE TABLE bundles (id INTEGER PRIMARY KEY, title TEXT, bundle_price REAL, is_active INTEGER);
CREATE TABLE bundle_items (id INTEGER PRIMARY KEY, bundle_id INTEGER, product_id INTEGER, quantity INTEGER);
CREATE TABLE coupons (id INTEGER PRIMARY KEY, code TEXT, discount_type TEXT, discount_value REAL, min_order_amount REAL, max_discount_amount REAL, usage_limit INTEGER, used_count INTEGER, valid_from TEXT, valid_until TEXT, is_active INTEGER);
CREATE TABLE orders (id INTEGER PRIMARY KEY, order_number TEXT UNIQUE, customer_name TEXT, customer_email TEXT, customer_phone TEXT,
shipping_address_line1 TEXT, shipping_address_line2 TEXT, city TEXT, state TEXT, pincode TEXT,
payment_type TEXT CHECK(payment_type IN ('full_prepaid','partial','cod')), payment_status TEXT, order_status TEXT,
subtotal REAL, discount_amount REAL, shipping_fee REAL, total_amount REAL, amount_paid_upfront REAL, amount_due_on_delivery REAL, fastrr_order_id TEXT, created_at TEXT);
CREATE TABLE email_logs (id INTEGER PRIMARY KEY, order_id INTEGER, checkout_session_id TEXT);
CREATE TABLE order_tracking_events (id INTEGER PRIMARY KEY, order_id INTEGER, status TEXT, title TEXT, description TEXT);
CREATE TABLE order_items (id INTEGER PRIMARY KEY, order_id INTEGER, product_id INTEGER, variant_id INTEGER, product_name TEXT, variant_title TEXT, quantity INTEGER, unit_price REAL, total_price REAL);
INSERT INTO products VALUES (1,'Earrings',999,20,1),(2,'Necklace',500,20,1),(3,'Hidden',100,5,0);
INSERT INTO product_variants VALUES (1,2,'Silver',600,8,1);
INSERT INTO bundles VALUES (1,'Gift set',1200,1);
INSERT INTO bundle_items VALUES (1,1,1,1),(2,1,2,1);
INSERT INTO coupons VALUES (1,'SAVE50','fixed',50,500,NULL,100,0,NULL,NULL,1), (2,'OLD','fixed',50,0,NULL,NULL,0,NULL,'2020-01-01',1);");

require_once __DIR__ . '/../api/fastrr/unified_orders.php';
FastrrCheckout::ensureTable($pdo);
$q=FastrrCheckout::quote($pdo, [['productId'=>1,'quantity'=>1]], '', ['prepaid_discount'=>0]);
$id=str_repeat('a',64);
$pdo->prepare('INSERT INTO fastrr_checkout_sessions (id,quote_json,customer_name,customer_email,customer_phone,created_at) VALUES (?,?,?,?,?,?)')->execute([$id,json_encode($q),'Buyer','buyer@example.invalid','9876543210',1700000000]);
$pdo->prepare('INSERT INTO email_logs (checkout_session_id) VALUES (?)')->execute([$id]);
UnifiedCheckoutOrders::sync($pdo);
$o=$pdo->query('SELECT * FROM orders')->fetch(PDO::FETCH_ASSOC);
check($o['gateway']==='fastrr' && $o['checkout_state']==='abandoned','Source/state missing');
check($o['created_at']===date('Y-m-d H:i:s',1700000000),'Migration changed timestamp');
check((int)$pdo->query('SELECT order_id FROM email_logs')->fetchColumn()===(int)$o['id'],'Email history lost');
UnifiedCheckoutOrders::sync($pdo);
check((int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn()===1,'Migration duplicated order');
check((int)$pdo->query('SELECT COUNT(*) FROM order_items')->fetchColumn()===1,'Migration duplicated items');
$payload=['status'=>'SUCCESS','order_id'=>'provider-test','payment_type'=>'PREPAID','payment_status'=>'SUCCESS','total_amount_payable'=>999,'phone'=>'9876543210','email'=>'buyer@example.invalid','shipping_address'=>['name'=>'Buyer','line1'=>'Test address','city'=>'Rajkot','state'=>'Gujarat','pincode'=>'360001'],'cart_data'=>['custom_attributes'=>['checkout_session_id'=>$id],'items'=>[['variant_id'=>'3','quantity'=>1]]]];
$r=FastrrCheckout::record($pdo,$payload);
check($r['order_id']===(int)$o['id'],'Conversion changed order identity');
check((int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn()===1,'Conversion left duplicate');
check($pdo->query('SELECT checkout_state FROM orders')->fetchColumn()===null,'Paid record still abandoned');
check($pdo->query('SELECT payment_status FROM orders')->fetchColumn()==='paid','Payment not settled');
check((int)$pdo->query('SELECT COUNT(*) FROM order_items')->fetchColumn()===1,'Conversion duplicated items');
check(FastrrCheckout::record($pdo,$payload)['duplicate'],'Payment replay not idempotent');
$pdo->prepare('INSERT INTO fastrr_checkout_sessions (id,quote_json,created_at) VALUES (?,?,?)')->execute([str_repeat('b',64),json_encode($q),1700000000]);
UnifiedCheckoutOrders::sync($pdo);
check($pdo->query('SELECT checkout_state FROM orders WHERE id=2')->fetchColumn()==='unfinished','Anonymous checkout not retained');
$pdo->exec('UPDATE fastrr_checkout_sessions SET admin_deleted=1, unified_order_id=NULL WHERE unified_order_id=2');
$pdo->exec('DELETE FROM orders WHERE id=2');
UnifiedCheckoutOrders::sync($pdo);
check((int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn()===1,'Deleted checkout reappeared');
echo "Unified checkout migration and conversion checks passed\n";

$pdo->exec("UPDATE site_settings SET value='{}' WHERE `key`='payment_settings'");
$r=FastrrCheckout::recordAbandonment($pdo,['cart_id'=>'inactive-provider-cart'],true);
check(!empty($r['ignored']),'Inactive gateway created abandoned record');
$pdo->exec("UPDATE site_settings SET value='{\"checkout_engine\":\"shiprocket_fastrr\"}' WHERE `key`='payment_settings'");
$r=FastrrCheckout::recordAbandonment($pdo,['cart_id'=>'active-provider-cart'],true);
check(!empty($r['session_id']),'Active gateway did not capture abandonment');
echo "Gateway isolation checks passed\n";

require_once __DIR__ . '/../api/fastrr/payment_review.php';
$reviewSession = str_repeat('c', 64);
$platformId = 'platform-test-0001';
$paymentId = 'pay_testpayment0001';
$razorpayOrderId = 'order_testorder0001';
$pdo->prepare('INSERT INTO fastrr_checkout_sessions (id,quote_json,provider_order_id,created_at) VALUES (?,?,?,?)')->execute([$reviewSession, json_encode($q), $platformId, time()]);
$payment = ['id' => $paymentId, 'status' => 'captured', 'currency' => 'INR', 'amount' => $q['total'], 'amount_refunded' => 0, 'order_id' => $razorpayOrderId, 'notes' => ['referrer' => 'fastrr']];
$razorpayOrder = ['id' => $razorpayOrderId, 'currency' => 'INR', 'amount_paid' => $q['total'], 'notes' => ['platform_order_id' => $platformId]];
$fetch = static function (string $path) use (&$payment, &$razorpayOrder) { return str_starts_with($path, 'payments/') ? $payment : $razorpayOrder; };
$credentials = ['razorpay_key_id' => 'test-key', 'razorpay_key_secret' => 'test-secret'];
$wrong = $razorpayOrder;
$razorpayOrder['notes']['platform_order_id'] = 'another-platform';
rejects(fn() => FastrrPaymentReview::reconcile($pdo, $platformId, $paymentId, $credentials, $fetch), 'Mismatched platform order accepted');
$razorpayOrder = $wrong;
$review = FastrrPaymentReview::reconcile($pdo, $platformId, $paymentId, $credentials, $fetch);
check($review['payment_status'] === 'paid' && $review['order_status'] === 'on_hold', 'Captured payment stayed unpaid or became dispatchable');
check($pdo->query("SELECT checkout_state FROM orders WHERE id = {$review['order_id']}")->fetchColumn() === 'payment_review', 'Payment review state missing');
check((int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn() === 2, 'Payment review created duplicate order');
check(FastrrPaymentReview::reconcile($pdo, $platformId, $paymentId, $credentials, $fetch)['order_id'] === $review['order_id'], 'Payment review was not idempotent');
$completed = $payload;
$completed['order_id'] = $platformId;
$completed['cart_data']['custom_attributes']['checkout_session_id'] = $reviewSession;
check(FastrrCheckout::record($pdo, $completed)['order_id'] === $review['order_id'], 'Completed FasTRR order did not reuse paid review row');
check($pdo->query("SELECT checkout_state FROM orders WHERE id = {$review['order_id']}")->fetchColumn() === null, 'Completed order remained on hold');
echo "Captured FasTRR payment review checks passed\n";
