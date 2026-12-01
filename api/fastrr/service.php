<?php
/** Shared, testable boundaries for hosted checkout. All money is calculated on the server. */
class FastrrCheckout {
    public static function settings(PDO $pdo): array {
        $raw = $pdo->query("SELECT `value` FROM site_settings WHERE `key` = 'payment_settings'")->fetchColumn();
        $settings = $raw ? (json_decode($raw, true) ?: []) : [];
        foreach (['fastrr_app_id' => 'FASTRR_APP_ID', 'fastrr_secret_key' => 'FASTRR_SECRET_KEY', 'fastrr_webhook_secret' => 'FASTRR_WEBHOOK_SECRET'] as $key => $env) {
            if (empty($settings[$key]) && getenv($env)) $settings[$key] = getenv($env);
        }
        return $settings;
    }

    public static function ensureTable(PDO $pdo): void {
        $pdo->exec('CREATE TABLE IF NOT EXISTS fastrr_checkout_sessions (
            id VARCHAR(64) PRIMARY KEY, quote_json LONGTEXT NOT NULL,
            provider_order_id VARCHAR(100) NULL UNIQUE,
            order_id BIGINT NULL, created_at BIGINT NOT NULL
        )');
    }

    public static function authenticated(string $body, string $signature, string $token, array $settings): bool {
        // Custom headers are configured in the Fastrr dashboard; either mechanism must match.
        $secret = trim($settings['fastrr_webhook_secret'] ?? '');
        if ($secret === '') return false;
        if ($signature !== '') return hash_equals(base64_encode(hash_hmac('sha256', $body, $secret, true)), $signature);
        return $token !== '' && hash_equals($secret, $token);
    }

    public static function money(mixed $value): int {
        if (!is_numeric($value) || !is_finite((float)$value) || (float)$value < 0) throw new InvalidArgumentException('Invalid monetary amount.');
        return (int)round((float)$value * 100);
    }

    private static function capturedAmount(array $payload): ?int {
        foreach (['amount_paid', 'partial_cod_amount'] as $key) {
            if (array_key_exists($key, $payload)) return self::money($payload[$key]);
        }
        if (!isset($payload['payments']) || !is_array($payload['payments'])) return null;
        $total = 0;
        $found = false;
        foreach ($payload['payments'] as $payment) {
            if (!is_array($payment)) continue;
            $status = strtoupper((string)($payment['status'] ?? $payment['payment_status'] ?? ''));
            if ($status !== '' && !in_array($status, ['SUCCESS', 'CAPTURED', 'PAID'], true)) continue;
            foreach (['amount_received', 'amount_paid', 'amount'] as $key) {
                if (!array_key_exists($key, $payment)) continue;
                $total += self::money($payment[$key]);
                $found = true;
                break;
            }
        }
        return $found ? $total : null;
    }

    private static function product(PDO $pdo, int $id, ?int $variantId): array {
        $stmt = $pdo->prepare('SELECT id, name, price, stock_quantity FROM products WHERE id = ? AND is_active = 1');
        $stmt->execute([$id]);
        $p = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$p) throw new InvalidArgumentException('A product is no longer available.');
        $p['variant_id'] = null;
        $p['variant_title'] = null;
        if ($variantId) {
            $stmt = $pdo->prepare('SELECT id, title, price, stock_quantity FROM product_variants WHERE id = ? AND product_id = ? AND is_active = 1');
            $stmt->execute([$variantId, $id]);
            $v = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$v) throw new InvalidArgumentException('Invalid product variant.');
            $p['variant_id'] = (int)$v['id'];
            $p['variant_title'] = $v['title'];
            if ($v['price'] !== null) $p['price'] = $v['price'];
            $p['stock_quantity'] = $v['stock_quantity'];
        }
        return $p;
    }

    public static function quote(PDO $pdo, array $items, string $couponCode, array $settings): array {
        if (!$items || count($items) > 100) throw new InvalidArgumentException('Invalid cart.');
        $lines = []; $stock = []; $subtotal = 0; $quantity = 0;
        foreach ($items as $item) {
            if (!is_array($item)) throw new InvalidArgumentException('Invalid cart item.');
            $qty = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_INT);
            if (!$qty || $qty < 1 || $qty > 100) throw new InvalidArgumentException('Invalid quantity.');
            $quantity += $qty;
            $id = (int)($item['productId'] ?? $item['id'] ?? 0);
            $components = [];
            if (!empty($item['isBundle'])) {
                $id = (int)($item['bundleId'] ?? $id);
                $stmt = $pdo->prepare('SELECT title, bundle_price FROM bundles WHERE id = ? AND is_active = 1');
                $stmt->execute([$id]); $b = $stmt->fetch(PDO::FETCH_ASSOC);
                if (!$b) throw new InvalidArgumentException('Bundle is unavailable.');
                $price = self::money($b['bundle_price']); $name = $b['title']; $catalogId = (string)($id * 3 + 2);
                $stmt = $pdo->prepare('SELECT product_id, quantity FROM bundle_items WHERE bundle_id = ? ORDER BY id');
                $stmt->execute([$id]); $parts = $stmt->fetchAll(PDO::FETCH_ASSOC);
                if (!$parts) throw new InvalidArgumentException('Bundle has no products.');
                $lineImage = self::productImage($pdo, (int)$parts[0]['product_id']);
                $remaining = $price * $qty;
                foreach ($parts as $i => $part) {
                    $p = self::product($pdo, (int)$part['product_id'], null);
                    $partQty = (int)$part['quantity'] * $qty;
                    if ($partQty < 1) throw new InvalidArgumentException('Invalid bundle quantity.');
                    $lineCents = $i === count($parts) - 1 ? $remaining : intdiv($price * $qty, count($parts));
                    $remaining -= $lineCents;
                    $components[] = self::component($p, $partQty, $lineCents);
                }
            } else {
                $variantId = !empty($item['variantId']) ? (int)$item['variantId'] : null;
                $p = self::product($pdo, $id, $variantId);
                $price = self::money($p['price']); $name = $p['name'];
                // Fastrr requires numeric IDs: reserve remainders 0/1/2 for products/variants/bundles.
                $catalogId = (string)($variantId ? $variantId * 3 + 1 : $id * 3);
                $lineImage = self::productImage($pdo, $id);
                $components[] = self::component($p, $qty, $price * $qty);
            }
            if ($price <= 0) throw new InvalidArgumentException('Product price is invalid.');
            foreach ($components as $c) {
                $key = $c['variant_id'] ? 'v-' . $c['variant_id'] : 'p-' . $c['product_id'];
                $stock[$key] = ($stock[$key] ?? 0) + $c['quantity'];
                if ($stock[$key] > $c['stock_quantity']) throw new InvalidArgumentException('Insufficient stock. Please update your bag.');
            }
            $subtotal += $price * $qty;
            $lines[] = ['catalog_id' => $catalogId, 'name' => $name, 'price' => $price, 'quantity' => $qty, 'image_url' => $lineImage, 'components' => $components];
        }
        $discount = 0; $couponId = null;
        $couponCode = strtoupper(trim($couponCode));
        if ($couponCode !== '') {
            $stmt = $pdo->prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1');
            $stmt->execute([$couponCode]); $c = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$c || (!empty($c['valid_from']) && strtotime($c['valid_from']) > time()) ||
                (!empty($c['valid_until']) && strtotime($c['valid_until']) < time()) ||
                (!empty($c['usage_limit']) && $c['used_count'] >= $c['usage_limit']) ||
                $subtotal < self::money($c['min_order_amount'])) throw new InvalidArgumentException('Coupon is not available for this cart.');
            $discount = $c['discount_type'] === 'percentage' ? (int)round($subtotal * (float)$c['discount_value'] / 100) : self::money($c['discount_value']);
            if (!empty($c['max_discount_amount'])) $discount = min($discount, self::money($c['max_discount_amount']));
            $discount = max(0, min($discount, $subtotal - 100));
            $couponId = (int)$c['id'];
        }
        $unitAdvance = self::money($settings['partial_advance'] ?? 49);
        return ['items' => $lines, 'subtotal' => $subtotal, 'discount' => $discount, 'total' => $subtotal - $discount,
            'prepaid_discount' => min(max(0, ($subtotal - $discount) - 100), self::money($settings['prepaid_discount'] ?? 0)),
            'coupon_code' => $couponCode, 'coupon_id' => $couponId,
            'quantity' => $quantity,
            'partial_enabled' => (bool)($settings['partial_cod_enabled'] ?? true),
            'cod_enabled' => (bool)($settings['cod_available'] ?? false),
            'partial_unit_advance' => $unitAdvance,
            'partial_advance' => min($subtotal - $discount, $unitAdvance * $quantity)];
    }

    private static function productImage(PDO $pdo, int $productId): ?string {
        try {
            $stmt = $pdo->prepare('SELECT image_url FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, display_order ASC LIMIT 1');
            $stmt->execute([$productId]);
            $img = $stmt->fetchColumn();
            return is_string($img) && trim($img) !== '' ? trim($img) : null;
        } catch (Throwable $e) {
            return null;
        }
    }

    private static function component(array $p, int $quantity, int $total): array {
        return ['product_id' => (int)$p['id'], 'variant_id' => $p['variant_id'], 'name' => $p['name'],
            'variant_title' => $p['variant_title'], 'quantity' => $quantity, 'total' => $total, 'stock_quantity' => (int)$p['stock_quantity']];
    }

    public static function record(PDO $pdo, array $payload): array {
        $providerId = trim((string)($payload['order_id'] ?? $payload['fastrr_order_id'] ?? ''));
        if ($providerId === '' || strlen($providerId) > 100) throw new InvalidArgumentException('Missing order identifier.');
        $reference = (string)($payload['cart_data']['custom_attributes']['checkout_session_id'] ?? $payload['custom_attributes']['checkout_session_id'] ?? '');
        $status = strtoupper((string)($payload['status'] ?? ''));
        if (!in_array($status, ['SUCCESS', 'CONFIRMED', 'COMPLETED'], true)) return ['ignored' => true];
        $rawType = strtoupper((string)($payload['payment_type'] ?? ''));
        $paymentStatus = strtoupper((string)($payload['payment_status'] ?? ''));
        $captured = self::capturedAmount($payload);
        $type = match ($rawType) {
            // Fastrr reports Partial COD as CASH_ON_DELIVERY with a successful advance payment.
            'COD', 'CASH_ON_DELIVERY' => $paymentStatus === 'SUCCESS' && ($captured ?? 0) > 0 ? 'partial' : 'cod',
            'PARTIAL', 'PARTIAL_COD' => 'partial',
            'PREPAID', 'FULL_PREPAID', 'ONLINE' => 'full_prepaid',
            default => throw new InvalidArgumentException('Unknown payment type.')
        };
        if ($type !== 'cod' && $paymentStatus !== 'SUCCESS') return ['ignored' => true];
        self::ensureTable($pdo);
        $pdo->beginTransaction();
        try {
            $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
            $stmt = $pdo->prepare('SELECT * FROM fastrr_checkout_sessions WHERE id = ? OR provider_order_id = ?' . $lock);
            $stmt->execute([$reference, $providerId]); $sessions = $stmt->fetchAll(PDO::FETCH_ASSOC);
            if (count($sessions) !== 1) throw new InvalidArgumentException('Unknown or conflicting checkout session.');
            $session = $sessions[0];
            if ($session['provider_order_id'] && $session['provider_order_id'] !== $providerId) throw new InvalidArgumentException('Order identifier mismatch.');
            if ($session['order_id']) { $pdo->commit(); return ['order_id' => (int)$session['order_id'], 'duplicate' => true]; }
            $q = json_decode($session['quote_json'], true, 512, JSON_THROW_ON_ERROR);
            if ($type === 'cod' && !$q['cod_enabled']) throw new InvalidArgumentException('COD is disabled.');
            if ($type === 'partial' && (!$q['partial_enabled'] || $q['partial_advance'] <= 0)) throw new InvalidArgumentException('Partial COD is disabled.');
            $total = self::money($payload['total_amount_payable'] ?? null);
            $shippingFee = self::money($payload['shipping_charges'] ?? 0) + self::money($payload['cod_charges'] ?? 0);
            $reportedDiscount = self::money($payload['prepaid_discount'] ?? $payload['coupon_discount'] ?? $payload['total_discount'] ?? 0);
            $extraDiscount = 0;
            if ($total === $q['total'] + $shippingFee) {
                $extraDiscount = 0;
            } elseif ($type === 'full_prepaid' && ($prepaidDisc = (int)($q['prepaid_discount'] ?? 0)) > 0 && $total === max(100, $q['total'] - $prepaidDisc + $shippingFee)) {
                $extraDiscount = $q['total'] + $shippingFee - $total;
            } elseif ($reportedDiscount > 0 && (int)($q['discount'] ?? 0) === 0 && $total === max(100, $q['total'] - $reportedDiscount + $shippingFee)) {
                $extraDiscount = $q['total'] + $shippingFee - $total;
            } else {
                throw new InvalidArgumentException('Order amount does not match checkout quote.');
            }
            $expected = [];
            foreach ($q['items'] as $line) $expected[$line['catalog_id']] = ($expected[$line['catalog_id']] ?? 0) + $line['quantity'];
            $received = [];
            foreach (($payload['cart_data']['items'] ?? []) as $item) {
                $key = (string)($item['variant_id'] ?? '');
                $qty = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_INT);
                if (!$qty || $qty < 1) throw new InvalidArgumentException('Invalid webhook quantity.');
                $received[$key] = ($received[$key] ?? 0) + $qty;
            }
            ksort($expected); ksort($received);
            if ($expected !== $received) throw new InvalidArgumentException('Order items do not match checkout quote.');
            if ($type === 'partial') {
                // Accept dynamic multi-item advance (advance * qty) or Fastrr per-order fallback, never below 1-item minimum.
                $minAdvance = min($total, (int)($q['partial_unit_advance'] ?? $q['partial_advance']), (int)$q['partial_advance']);
                if ($captured === null || $captured < $minAdvance || $captured > $total) {
                    throw new InvalidArgumentException('Partial payment amount mismatch.');
                }
                $paid = $captured;
            } else {
                $paid = $type === 'cod' ? 0 : $total;
            }
            $shipping = $payload['shipping_address'] ?? [];
            $name = trim(($shipping['first_name'] ?? '') . ' ' . ($shipping['last_name'] ?? ''));
            if ($name === '') $name = trim((string)($shipping['name'] ?? ($payload['customer_name'] ?? '')));
            $phone = preg_replace('/\D/', '', (string)($payload['phone'] ?? $shipping['phone'] ?? ''));
            if (strlen($phone) === 12 && str_starts_with($phone, '91')) $phone = substr($phone, 2);
            $line1 = trim((string)($shipping['line1'] ?? $shipping['address1'] ?? $shipping['address_line1'] ?? ''));
            $line2 = trim((string)($shipping['line2'] ?? $shipping['address2'] ?? $shipping['address_line2'] ?? ''));
            $city = trim((string)($shipping['city'] ?? ''));
            $state = trim((string)($shipping['state'] ?? ''));
            $pincode = trim((string)($shipping['pincode'] ?? $shipping['zip'] ?? $shipping['pin_code'] ?? ''));
            foreach ([$line1, $city, $state, $pincode] as $reqField) if ($reqField === '') throw new InvalidArgumentException('Incomplete shipping address.');
            if ($name === '' || !preg_match('/^[6-9][0-9]{9}$/', $phone) || !preg_match('/^[1-9][0-9]{5}$/', $pincode)) throw new InvalidArgumentException('Invalid contact or address.');
            if ($q['coupon_id']) {
                $stmt = $pdo->prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ? AND is_active = 1 AND (usage_limit IS NULL OR usage_limit <= 0 OR used_count < usage_limit)');
                $stmt->execute([$q['coupon_id']]);
                if ($stmt->rowCount() !== 1) throw new InvalidArgumentException('Coupon usage limit reached.');
            }
            $number = 'VJ-' . strtoupper(bin2hex(random_bytes(6)));
            $stmt = $pdo->prepare("INSERT INTO orders (order_number, customer_name, customer_email, customer_phone,
                shipping_address_line1, shipping_address_line2, city, state, pincode, payment_type, payment_status,
                order_status, subtotal, discount_amount, shipping_fee, total_amount, amount_paid_upfront,
                amount_due_on_delivery, fastrr_order_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$number, $name, (string)($payload['email'] ?? ''), $phone, $line1, $line2,
                $city, $state, $pincode, $type,
                $type === 'cod' ? 'pending' : ($type === 'partial' ? 'partial_paid' : 'paid'),
                $q['subtotal'] / 100, ($q['discount'] + $extraDiscount) / 100, $shippingFee / 100, $total / 100, $paid / 100, ($total - $paid) / 100, $providerId]);
            $orderId = (int)$pdo->lastInsertId();
            $insert = $pdo->prepare('INSERT INTO order_items (order_id, product_id, variant_id, product_name, variant_title, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($q['items'] as $line) foreach ($line['components'] as $c) {
                $table = $c['variant_id'] ? 'product_variants' : 'products';
                $id = $c['variant_id'] ?: $c['product_id'];
                $update = $pdo->prepare("UPDATE $table SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ? AND is_active = 1");
                $update->execute([$c['quantity'], $id, $c['quantity']]);
                if ($update->rowCount() !== 1) throw new InvalidArgumentException('Insufficient stock to confirm order.');
                $insert->execute([$orderId, $c['product_id'], $c['variant_id'], $c['name'], $c['variant_title'], $c['quantity'],
                    round($c['total'] / $c['quantity'] / 100, 2), $c['total'] / 100]);
            }
            $pdo->prepare("INSERT INTO order_tracking_events (order_id, status, title, description) VALUES (?, 'confirmed', 'Order confirmed', 'Verified hosted checkout order received.')")->execute([$orderId]);
            $stmt = $pdo->prepare('UPDATE fastrr_checkout_sessions SET provider_order_id = ?, order_id = ? WHERE id = ? AND order_id IS NULL');
            $stmt->execute([$providerId, $orderId, $session['id']]);
            if ($stmt->rowCount() !== 1) throw new RuntimeException('Concurrent order processing.');
            $pdo->commit();
            return ['order_id' => $orderId, 'order_number' => $number];
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
    }
}
