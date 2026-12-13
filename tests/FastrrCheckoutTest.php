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
$settings = ['cod_available' => true, 'partial_cod_enabled' => true, 'partial_advance' => 49, 'prepaid_discount' => 50];
$items = [['productId' => 1, 'quantity' => 2, 'price' => 1]];
$q = FastrrCheckout::quote($pdo, $items, 'SAVE50', $settings);
check($q['subtotal'] === 199800 && $q['total'] === 194800 && $q['prepaid_discount'] === 5000 && $q['partial_advance'] === 9800 && $q['partial_unit_advance'] === 4900, 'Client price was trusted or coupon/prepaid/partial allowance is incorrect');
rejects(fn() => FastrrCheckout::quote($pdo, [['productId'=>3,'quantity'=>1]], '', $settings), 'Inactive product accepted');
rejects(fn() => FastrrCheckout::quote($pdo, [['productId'=>1,'variantId'=>1,'quantity'=>1]], '', $settings), 'Variant from another product accepted');
rejects(fn() => FastrrCheckout::quote($pdo, [['productId'=>1,'quantity'=>15],['productId'=>1,'quantity'=>15]], '', $settings), 'Aggregate stock limit bypassed');
rejects(fn() => FastrrCheckout::quote($pdo, $items, 'OLD', $settings), 'Expired coupon accepted');
rejects(fn() => FastrrCheckout::quote($pdo, [['productId'=>1,'quantity'=>-1]], '', $settings), 'Negative quantity accepted');
$variant = FastrrCheckout::quote($pdo, [['productId'=>2,'variantId'=>1,'quantity'=>1]], '', $settings);
check($variant['items'][0]['catalog_id'] === '4' && $q['items'][0]['catalog_id'] === '3', 'Catalog IDs collide');
$bundle = FastrrCheckout::quote($pdo, [['isBundle'=>true,'bundleId'=>1,'quantity'=>2]], '', $settings);
check($bundle['total'] === 240000 && array_sum(array_column($bundle['items'][0]['components'], 'total')) === 240000, 'Bundle amount mismatch');
$auth = ['fastrr_webhook_secret' => 'test-secret'];
$sig = base64_encode(hash_hmac('sha256', 'body', 'test-secret', true));
check(FastrrCheckout::authenticated('body', $sig, '', $auth), 'Valid signature rejected');
check(FastrrCheckout::authenticated('body', hash_hmac('sha256', 'body', 'test-secret'), '', $auth), 'Hex signature rejected');
check(!FastrrCheckout::authenticated('tampered', $sig, '', $auth), 'Tampered body accepted');
check(!FastrrCheckout::authenticated('body', '', '', $auth), 'Unsigned webhook accepted');
check(!FastrrCheckout::authenticated('body', '', '', []), 'Missing secret accepted');
check(FastrrCheckout::authenticated('body', '', 'test-secret', $auth), 'Configured webhook header rejected');
FastrrCheckout::ensureTable($pdo);
function storeQuote($pdo, $id, $q) { $pdo->prepare('INSERT INTO fastrr_checkout_sessions (id, quote_json, created_at) VALUES (?, ?, ?)')->execute([$id,json_encode($q),time()]); }
storeQuote($pdo, 'test-session', $q);
$payload = ['order_id'=>'provider-1','status'=>'SUCCESS','payment_type'=>'PREPAID','payment_status'=>'SUCCESS',
    'total_amount_payable'=>1948,'phone'=>'919876543210','email'=>'test@example.invalid',
    'shipping_address'=>['first_name'=>'Test','last_name'=>'Customer','line1'=>'Test address','city'=>'Rajkot','state'=>'Gujarat','pincode'=>'360001'],
    'cart_data'=>['custom_attributes'=>['checkout_session_id'=>'test-session'],'items'=>[['variant_id'=>'3','quantity'=>2]]]];
$failed = $payload; $failed['payment_status']='FAILED';
check(FastrrCheckout::record($pdo,$failed)['ignored'], 'Failed payment confirmed');
$bad = $payload; unset($bad['payment_status']);
check(FastrrCheckout::record($pdo,$bad)['ignored'], 'Missing payment status confirmed');
$bad = $payload; $bad['total_amount_payable']=1;
rejects(fn()=>FastrrCheckout::record($pdo,$bad), 'Amount mismatch accepted');
$bad = $payload; $bad['cart_data']['items'][0]['quantity']=1;
rejects(fn()=>FastrrCheckout::record($pdo,$bad), 'Item mismatch accepted');
$bad = $payload; unset($bad['shipping_address']['city']);
rejects(fn()=>FastrrCheckout::record($pdo,$bad), 'Missing address accepted');
check((int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn()===0, 'Rejected webhook wrote an order');
$result=FastrrCheckout::record($pdo,$payload);
check($result['order_id']===1, 'Valid order not recorded');
check($pdo->query('SELECT payment_type FROM orders')->fetchColumn()==='full_prepaid', 'Schema payment type mismatch');
check((int)$pdo->query('SELECT stock_quantity FROM products WHERE id=1')->fetchColumn()===18, 'Stock not decremented');
$pdo->exec("UPDATE orders SET order_status='shipped' WHERE id=1");
check(FastrrCheckout::record($pdo,$payload)['duplicate'], 'Duplicate not detected');
check((int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn()===1 && (int)$pdo->query('SELECT used_count FROM coupons WHERE id=1')->fetchColumn()===1, 'Duplicate created side effects');
check($pdo->query('SELECT order_status FROM orders')->fetchColumn()==='shipped', 'Retry regressed order state');

// Wrapped provider responses are normalized without bypassing webhook authentication.
storeQuote($pdo, 'wrapped-session', $q);
$wrapped = ['data' => $payload];
$wrapped['data']['order_id'] = 'provider-wrapped';
$wrapped['data']['cart_data']['custom_attributes']['checkout_session_id'] = 'wrapped-session';
check(FastrrCheckout::record($pdo, $wrapped)['order_id'] > 0, 'Wrapped webhook payload was not recorded');
storeQuote($pdo,'partial-session',$variant);
$partial=$payload; $partial['order_id']='provider-2'; $partial['payment_type']='PARTIAL_COD'; $partial['total_amount_payable']=600;
$partial['cart_data']=['custom_attributes'=>['checkout_session_id'=>'partial-session'],'items'=>[['variant_id'=>'4','quantity'=>1]]];
rejects(fn()=>FastrrCheckout::record($pdo,$partial), 'Missing deposit proof accepted');
$partial['payment_type']='CASH_ON_DELIVERY';
$partial['payments']=[['status'=>'SUCCESS','amount_received'=>49]];
$partialResult = FastrrCheckout::record($pdo,$partial);
check((float)$pdo->query('SELECT amount_due_on_delivery FROM orders WHERE id=' . $partialResult['order_id'])->fetchColumn()===551.0, 'Partial balance incorrect');
check($pdo->query('SELECT payment_type FROM orders WHERE id=' . $partialResult['order_id'])->fetchColumn()==='partial', 'Fastrr COD-with-advance payload was not recognized as partial');
check((int)$pdo->query('SELECT stock_quantity FROM product_variants WHERE id=1')->fetchColumn()===7, 'Variant stock incorrect');
storeQuote($pdo,'stock-session',$q);
$pdo->exec('UPDATE products SET stock_quantity=0 WHERE id=1');
$stock=$payload; $stock['order_id']='provider-3'; $stock['cart_data']['custom_attributes']['checkout_session_id']='stock-session';
rejects(fn()=>FastrrCheckout::record($pdo,$stock), 'Out-of-stock order committed');
check((int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn()===3 && (int)$pdo->query('SELECT used_count FROM coupons WHERE id=1')->fetchColumn()===2, 'Transaction rollback failed');

// Test Fastrr prepaid discount deduction + alternate address field names
$pdo->exec('UPDATE products SET stock_quantity=10 WHERE id=1');
storeQuote($pdo, 'prepaid-disc-session', $q);
$prepaidWithDisc = [
    'order_id' => 'provider-4',
    'status' => 'SUCCESS',
    'payment_type' => 'PREPAID',
    'payment_status' => 'SUCCESS',
    'total_amount_payable' => 1898, // 1948 after 50 prepaid discount
    'phone' => '919876543210',
    'email' => 'buyer@example.invalid',
    'shipping_address' => ['name' => 'Buyer Two', 'address1' => 'Lane 4', 'city' => 'Rajkot', 'state' => 'Gujarat', 'zip' => '360001'],
    'cart_data' => ['custom_attributes' => ['checkout_session_id' => 'prepaid-disc-session'], 'items' => [['variant_id' => '3', 'quantity' => 2]]],
];
$resPrepaid = FastrrCheckout::record($pdo, $prepaidWithDisc);
check($resPrepaid['order_id'] === 4, 'Prepaid discount order not recorded');
check((float)$pdo->query('SELECT discount_amount FROM orders WHERE id=4')->fetchColumn() === 100.0, 'Prepaid discount not added to discount_amount');

// Arbitrary unverified discount (e.g. 500 instead of 50) must still be rejected
storeQuote($pdo, 'prepaid-bad-disc', $q);
$badDisc = $prepaidWithDisc;
$badDisc['order_id'] = 'provider-5';
$badDisc['total_amount_payable'] = 1448;
$badDisc['cart_data']['custom_attributes']['checkout_session_id'] = 'prepaid-bad-disc';
rejects(fn()=>FastrrCheckout::record($pdo, $badDisc), 'Arbitrary unverified prepaid discount accepted');

// Dynamic multi-item partial COD (2 items => ₹98) + per-order fallback (₹49) + below-minimum rejection
$multiQ = FastrrCheckout::quote($pdo, [['productId' => 1, 'quantity' => 2]], '', $settings);
check($multiQ['partial_advance'] === 9800, 'Multi-item dynamic partial advance expected 9800 paise');
storeQuote($pdo, 'multi-partial-dyn', $multiQ);
$multiDyn = $payload;
$multiDyn['order_id'] = 'provider-6';
$multiDyn['payment_type'] = 'CASH_ON_DELIVERY';
$multiDyn['total_amount_payable'] = 1998;
$multiDyn['payments'] = [['status' => 'SUCCESS', 'amount_received' => 98]];
$multiDyn['cart_data'] = ['custom_attributes' => ['checkout_session_id' => 'multi-partial-dyn'], 'items' => [['variant_id' => '3', 'quantity' => 2]]];
$resMultiDyn = FastrrCheckout::record($pdo, $multiDyn);
check((float)$pdo->query('SELECT amount_paid_upfront FROM orders WHERE id=' . $resMultiDyn['order_id'])->fetchColumn() === 98.0, 'Dynamic 2-item partial advance mismatch');
check((float)$pdo->query('SELECT amount_due_on_delivery FROM orders WHERE id=' . $resMultiDyn['order_id'])->fetchColumn() === 1900.0, 'Dynamic 2-item balance mismatch');

storeQuote($pdo, 'multi-partial-flat', $multiQ);
$multiFlat = $multiDyn;
$multiFlat['order_id'] = 'provider-7';
$multiFlat['payments'] = [['status' => 'SUCCESS', 'amount_received' => 49]];
$multiFlat['cart_data']['custom_attributes']['checkout_session_id'] = 'multi-partial-flat';
$resMultiFlat = FastrrCheckout::record($pdo, $multiFlat);
check((float)$pdo->query('SELECT amount_paid_upfront FROM orders WHERE id=' . $resMultiFlat['order_id'])->fetchColumn() === 49.0, 'Fallback per-order partial advance mismatch');
check((float)$pdo->query('SELECT amount_due_on_delivery FROM orders WHERE id=' . $resMultiFlat['order_id'])->fetchColumn() === 1949.0, 'Fallback per-order partial balance mismatch');

storeQuote($pdo, 'multi-partial-low', $multiQ);
$multiLow = $multiDyn;
$multiLow['order_id'] = 'provider-8';
$multiLow['payments'] = [['status' => 'SUCCESS', 'amount_received' => 1]];
$multiLow['cart_data']['custom_attributes']['checkout_session_id'] = 'multi-partial-low';
rejects(fn()=>FastrrCheckout::record($pdo, $multiLow), 'Below-minimum partial COD deposit accepted');

$deliveredCode=null;
$id=CheckoutOtp::issue($pdo,'9876543210',function($code)use(&$deliveredCode){$deliveredCode=$code;return ['success'=>true,'is_live'=>true];});
check(!CheckoutOtp::verify($pdo,$id,'9876543211',$deliveredCode), 'OTP used for another phone');
check(!CheckoutOtp::verify($pdo,'unknown','9876543210','123456'), 'Universal OTP bypass remains');
$wrong=$deliveredCode==='123456'?'654321':'123456';
check(!CheckoutOtp::verify($pdo,$id,'9876543210',$wrong),'Wrong OTP accepted');
check(CheckoutOtp::verify($pdo,$id,'9876543210',$deliveredCode),'Valid OTP rejected');
check(!CheckoutOtp::verify($pdo,$id,'9876543210',$deliveredCode),'OTP replay accepted');
$id=CheckoutOtp::issue($pdo,'9876543210',function($code)use(&$deliveredCode){$deliveredCode=$code;return ['success'=>true,'is_live'=>true];});
for($i=0;$i<5;$i++) CheckoutOtp::verify($pdo,$id,'9876543210','000000');
check(!CheckoutOtp::verify($pdo,$id,'9876543210',$deliveredCode),'OTP attempt limit bypassed');
try { CheckoutOtp::issue($pdo,'9876543222',fn($code)=>['success'=>false,'is_live'=>false]); throw new LogicException('SMS failure accepted'); }
catch(RuntimeException $e) { check($e->getCode()===503,'Unexpected SMS failure'); }

// Catalog serializer ("long" integer IDs) and Order/Details failsafe sync checks
$pdo->exec('CREATE TABLE product_images (id INTEGER PRIMARY KEY, product_id INTEGER, image_url TEXT, display_order INTEGER DEFAULT 0, is_primary INTEGER DEFAULT 0);');
$pdo->exec("INSERT INTO product_images VALUES (1, 1, '/uploads/earrings.jpg', 0, 1);");
$catProd = FastrrCheckout::catalogProduct($pdo, ['id' => '1', 'name' => 'Earrings', 'price' => 999, 'mrp' => 1299, 'stock_quantity' => 15, 'sku' => 'VJ-1', 'category_name' => 'Jhumkha'], 'https://valeriejewels.in');
check(is_int($catProd['id']) && $catProd['id'] === 1, 'Catalog product ID must be integer long');
check(is_int($catProd['variants'][0]['id']) && $catProd['variants'][0]['id'] === 3, 'Catalog variant ID must be integer long');
check($catProd['variants'][0]['image']['src'] === 'https://valeriejewels.in/uploads/earrings.jpg', 'Catalog image normalization failed');
$catBun = FastrrCheckout::catalogBundle($pdo, ['id' => '1', 'title' => 'Gift set', 'bundle_price' => 1200, 'compare_price' => 1500], 'https://valeriejewels.in');
check(is_int($catBun['id']) && $catBun['id'] === 100001 && is_int($catBun['variants'][0]['id']) && $catBun['variants'][0]['id'] === 5, 'Bundle catalog IDs must be integer long');

storeQuote($pdo, 'sync-session-1', $q);
$pdo->prepare("UPDATE fastrr_checkout_sessions SET provider_order_id = 'sr-sync-1' WHERE id = 'sync-session-1'")->execute();
$syncCreds = ['fastrr_app_id' => 'k1', 'fastrr_secret_key' => 'sec1'];
check(FastrrCheckout::syncSession($pdo, 'sr-sync-1', $syncCreds, fn() => ['http' => 200, 'decoded' => ['ok' => true, 'result' => ['order_id' => 'sr-sync-1', 'status' => 'INITIATED']]]) === null, 'INITIATED order sync should stay pending');
$syncSuccess = $payload; $syncSuccess['order_id'] = 'sr-sync-1'; $syncSuccess['cart_data']['custom_attributes']['checkout_session_id'] = 'sync-session-1';
$syncRes = FastrrCheckout::syncSession($pdo, 'sr-sync-1', $syncCreds, function ($url, $json, $key, $sec) use ($syncSuccess) {
    check(str_ends_with($url, '/api/v1/custom-platform-order/details'), 'Wrong Order/Details sync URL');
    check($key === 'k1' && $sec === 'sec1', 'Missing Fastrr API credentials');
    return ['http' => 200, 'decoded' => ['ok' => true, 'result' => $syncSuccess]];
});
check(!empty($syncRes['order_id']), 'SUCCESS Order/Details sync failed to record order');
$syncDup = FastrrCheckout::syncSession($pdo, 'sr-sync-1', $syncCreds, fn() => ['http' => 200, 'decoded' => ['ok' => true, 'result' => $syncSuccess]]);
check(!empty($syncDup['duplicate']), 'Duplicate Order/Details sync was not idempotent');

echo "Fastrr pricing, webhook, order, stock, replay, partial-payment, catalog and OTP checks passed.\n";
