"""Run the real checkout endpoints against isolated SQLite; never contacts a gateway."""
import base64
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
BOOT = r'''<?php
function handleCors() {}
class RateLimiter { static function check(...$args) {} }
class AuthMiddleware { static function getOptionalAuth() { return null; } }
class Database {
 static $pdo;
 static function getConnection() { return self::$pdo; }
 static function getDriver() { return 'sqlite'; }
}
class ApiResponse {
 static function success($data, ...$args) {
  $data['_saved_items'] = Database::$pdo->query('SELECT * FROM order_items')->fetchAll(PDO::FETCH_ASSOC);
  echo json_encode(['success'=>true,'data'=>$data]); exit;
 }
 static function error($message, ...$args) { echo json_encode(['success'=>false,'message'=>$message]); exit; }
}
Database::$pdo = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
Database::$pdo->exec("CREATE TABLE products (id INTEGER, name TEXT, slug TEXT, price REAL, mrp REAL, is_active INTEGER);
INSERT INTO products VALUES (1, 'Test jewellery', 'test', 899, 1900, 1);
CREATE TABLE product_variants (id INTEGER, product_id INTEGER, title TEXT, price REAL, mrp REAL, is_active INTEGER);
CREATE TABLE bundles (id INTEGER, title TEXT, slug TEXT, bundle_price REAL, compare_price REAL, is_active INTEGER);
CREATE TABLE coupons (id INTEGER, code TEXT, discount_type TEXT, discount_value REAL, min_order_amount REAL, max_discount_amount REAL, usage_limit INTEGER, used_count INTEGER, is_active INTEGER);
INSERT INTO coupons VALUES (1, 'TEN', 'percentage', 10, 0, NULL, NULL, 0, 1);
CREATE TABLE site_settings (key TEXT, value TEXT);
CREATE TABLE orders (id INTEGER PRIMARY KEY, order_number TEXT, user_id INTEGER, customer_name TEXT, customer_email TEXT, customer_phone TEXT, shipping_address_line1 TEXT, shipping_address_line2 TEXT, city TEXT, state TEXT, pincode TEXT, subtotal REAL, discount_amount REAL, shipping_fee REAL, total_amount REAL, payment_type TEXT, amount_paid_upfront REAL, amount_due_on_delivery REAL, payment_status TEXT, order_status TEXT, fastrr_risk_tier TEXT);
CREATE TABLE order_items (order_id INTEGER, product_id INTEGER, variant_id INTEGER, product_name TEXT, variant_title TEXT, quantity INTEGER, unit_price REAL, total_price REAL);");
$_SERVER['REQUEST_METHOD'] = 'POST';
'''

def run(endpoint, items, mode='partial', price=249, enabled=True, coupon=''):
    payload = dict(items=items, payment_type=mode, coupon_code=coupon, customer_name='Test', customer_email='test@example.test', customer_phone='9999999999', shipping_address_line1='Test', city='Test', state='Test', pincode='400001')
    settings = dict(gift_wrap_enabled=enabled, gift_wrap_price=price, gateway_mode='sandbox', razorpay_key_id='', razorpay_key_secret='')
    def encoded(value):
        return base64.b64encode(json.dumps(value).encode()).decode()
    setup = "$_POST = json_decode(base64_decode('%s'), true);\n" % encoded(payload)
    setup += "Database::$pdo->prepare('INSERT INTO site_settings VALUES (?, ?)')->execute(['payment_settings', base64_decode('%s')]);\n" % encoded(settings)
    source = (ROOT / 'api/payments' / (endpoint + '.php')).read_text(encoding='utf-8')
    source = '\n'.join(line for line in source.splitlines() if not line.lstrip().startswith('require_once'))
    result = subprocess.run(['php'], input=BOOT + setup + source.replace('<?php', '', 1), text=True, encoding="utf-8", capture_output=True, check=True)
    return json.loads(result.stdout)

for qty, wrapped, price, coupon in [(1, True, 249, ''), (2, True, 125.50, 'TEN'), (1, False, 249, ''), (1, True, 0, '')]:
    items = [dict(id=1, quantity=qty, gift_wrap=wrapped, gift_wrap_price=0)]
    merchandise = 899 * qty * (0.9 if coupon else 1)
    packaging = qty * price if wrapped else 0
    calc = run('calculate', items, price=price, coupon=coupon)['data']
    for mode in ['partial', 'full_prepaid']:
        result = run('initiate', items, mode, price, coupon=coupon)['data']
        expected_total = merchandise + packaging - (50 if mode == 'full_prepaid' else 0)
        expected_now = expected_total if mode == 'full_prepaid' else 49 * qty + packaging
        assert abs(result['total_amount'] - expected_total) < .001, result
        assert abs(result['amount_payable_now'] - expected_now) < .001, result
        assert abs(calc['payment_splits'][mode]['amount_due_now'] - expected_now) < .001, calc
        assert abs(result['amount_due_on_delivery'] + expected_now - expected_total) < .001
        saved = result['_saved_items'][0]
        assert abs(saved['total_price'] - (899 * qty + packaging)) < .001
        assert ('Gift packaging' in (saved['variant_title'] or '')) == wrapped
mixed = [dict(id=1, quantity=1, gift_wrap=True), dict(id=1, quantity=2, gift_wrap=False)]
result = run('initiate', mixed)['data']
assert result['amount_payable_now'] == 396
assert result['total_amount'] == 2946
assert len(result['_saved_items']) == 2
assert 'Gift packaging' not in (result['_saved_items'][1]['variant_title'] or '')
for endpoint in ['calculate', 'initiate']:
    assert not run(endpoint, [dict(id=1, quantity=1, gift_wrap=True)], enabled=False)['success']
print('PASS: prepaid, partial COD, quantity, coupons, custom/free pricing, tampered price, saved fulfilment details, disabled option')

