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
            order_id BIGINT NULL, status VARCHAR(24) NOT NULL DEFAULT \'open\',
            abandon_reason VARCHAR(255) NULL, abandoned_at BIGINT NULL,
            customer_name VARCHAR(255) NULL, customer_phone VARCHAR(32) NULL, customer_email VARCHAR(255) NULL,
            recovery_claimed_at BIGINT NULL,
            created_at BIGINT NOT NULL
        )');
        foreach ([
            "ALTER TABLE fastrr_checkout_sessions ADD COLUMN status VARCHAR(24) NOT NULL DEFAULT 'open'",
            'ALTER TABLE fastrr_checkout_sessions ADD COLUMN abandon_reason VARCHAR(255) NULL',
            'ALTER TABLE fastrr_checkout_sessions ADD COLUMN abandoned_at BIGINT NULL',
            'ALTER TABLE fastrr_checkout_sessions ADD COLUMN customer_name VARCHAR(255) NULL',
            'ALTER TABLE fastrr_checkout_sessions ADD COLUMN customer_phone VARCHAR(32) NULL',
            'ALTER TABLE fastrr_checkout_sessions ADD COLUMN customer_email VARCHAR(255) NULL',
            'ALTER TABLE fastrr_checkout_sessions ADD COLUMN recovery_claimed_at BIGINT NULL',
        ] as $alter) {
            try { $pdo->exec($alter); } catch (Throwable $e) { /* column already exists */ }
        }
    }

    /** Records a hosted checkout exit without manufacturing an order with a fake address. */
    public static function recordAbandonment(PDO $pdo, array $payload, bool $abandonCartWebhook = false): array {
        foreach (['data', 'result'] as $envelope) {
            if (is_array($payload[$envelope] ?? null)) {
                $nested = $payload[$envelope];
                if (isset($nested['data']) && is_array($nested['data'])) $nested = $nested['data'];
                $payload = array_replace($payload, $nested);
            }
        }
        $providerId = trim((string)($payload['order_id'] ?? $payload['fastrr_order_id'] ?? $payload['provider_order_id'] ?? $payload['cart_id'] ?? $payload['cartId'] ?? $payload['cart_data']['cart_id'] ?? $payload['id'] ?? ''));
        $reference = trim((string)($payload['cart_data']['custom_attributes']['checkout_session_id'] ?? $payload['custom_attributes']['checkout_session_id'] ?? ''));
        $event = $abandonCartWebhook ? 'ABANDON_CART' : strtoupper(trim((string)($payload['event'] ?? $payload['event_type'] ?? $payload['webhook_type'] ?? $payload['type'] ?? '')));
        $status = strtoupper(trim((string)($payload['status'] ?? $payload['checkout_status'] ?? $payload['order_status'] ?? $payload['event_status'] ?? '')));
        $event = preg_replace('/[ .-]+/', '_', $event);
        $isCancelled = in_array($event, ['ABANDON_CART', 'ABANDONED', 'ABANDONED_CART', 'CANCELLED', 'CANCELED', 'CHECKOUT_CANCELLED', 'CHECKOUT_CANCELED'], true)
            || in_array($status, ['ABANDONED', 'ABANDONED_CART', 'CANCELLED', 'CANCELED', 'CHECKOUT_CANCELLED', 'CHECKOUT_CANCELED'], true);
        $isPending = in_array($event, ['PENDING', 'INITIATED', 'PAYMENT_FAILED', 'FAILED'], true)
            || in_array($status, ['PENDING', 'INITIATED', 'PAYMENT_FAILED', 'FAILED'], true);
        if (!$isCancelled && !$isPending) return ['ignored' => true];
        if ($reference === '' && $providerId === '') return ['ignored' => true];
        self::ensureTable($pdo);
        $lookup = $pdo->prepare('SELECT * FROM fastrr_checkout_sessions WHERE id = ? OR provider_order_id = ? LIMIT 1');
        $lookup->execute([$reference, $providerId]);
        $session = $lookup->fetch(PDO::FETCH_ASSOC);
        $sources = [$payload, $payload['customer'] ?? [], $payload['customer_details'] ?? [],
            $payload['customer_data'] ?? [], $payload['cart_data']['customer'] ?? [],
            $payload['cart_data']['customer_data'] ?? [], $payload['cart_data']['customer_details'] ?? [],
            $payload['buyer'] ?? [], $payload['cart_data'] ?? []];
        $name = '';
        $email = '';
        $phone = '';
        foreach ($sources as $source) {
            if (!is_array($source)) continue;
            if ($name === '') {
                $firstName = trim((string)($source['firstName'] ?? $source['first_name'] ?? ''));
                $lastName = trim((string)($source['lastName'] ?? $source['last_name'] ?? ''));
                $name = trim((string)($source['customer_name'] ?? $source['name'] ?? $source['full_name'] ?? trim($firstName . ' ' . $lastName)));
            }
            if ($email === '') $email = trim((string)($source['customer_email'] ?? $source['email'] ?? ''));
            if ($phone !== '') continue;
            foreach (['customer_phone', 'phone', 'mobile', 'phone_number', 'mobile_number', 'contact_number', 'contact', 'phoneNo'] as $key) {
                if (empty($source[$key]) || !is_scalar($source[$key])) continue;
                $digits = preg_replace('/\D/', '', (string)$source[$key]);
                if (strlen($digits) === 12 && str_starts_with($digits, '91')) $digits = substr($digits, 2);
                if (preg_match('/^[6-9][0-9]{9}$/', $digits)) { $phone = $digits; break; }
            }
        }
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $email = '';
        if (!$session) {
            // Authenticated provider events can arrive without our checkout_session_id.
            if ($providerId === '' || (self::settings($pdo)['checkout_engine'] ?? '') !== 'shiprocket_fastrr') return ['ignored' => true];
            $pdo->prepare('INSERT INTO fastrr_checkout_sessions (id, quote_json, provider_order_id, created_at) VALUES (?, ?, ?, ?)')
                ->execute([bin2hex(random_bytes(32)), '{}', $providerId, time()]);
            $lookup->execute([$reference, $providerId]);
            $session = $lookup->fetch(PDO::FETCH_ASSOC);
        }
        if (!empty($session['order_id']) || $session['status'] === 'completed') {
            return ['session_id' => $session['id'], 'status' => 'completed'];
        }
        $nextStatus = $isCancelled ? 'cancelled' : 'pending';
        $reason = trim((string)($payload['reason'] ?? $payload['cancellation_reason'] ?? $payload['message'] ?? 'Checkout not completed'));
        $pdo->prepare("UPDATE fastrr_checkout_sessions SET status = ?, abandon_reason = ?, abandoned_at = ?, customer_name = COALESCE(NULLIF(?, ''), customer_name), customer_phone = COALESCE(NULLIF(?, ''), customer_phone), customer_email = COALESCE(NULLIF(?, ''), customer_email) WHERE id = ? AND order_id IS NULL AND status <> 'completed'")
            ->execute([$nextStatus, substr($reason, 0, 255), time(), substr($name, 0, 255), substr($phone, 0, 32), substr($email, 0, 255), $session['id']]);
        if (!empty($session['order_id']) && $isCancelled) {
            $stmt = $pdo->prepare("UPDATE orders SET order_status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP, cancellation_reason = ? WHERE id = ? AND payment_status IN ('pending', 'failed') AND order_status NOT IN ('delivered', 'shipped', 'cancelled')");
            $stmt->execute([$reason, (int)$session['order_id']]);
        }
        return ['session_id' => $session['id'], 'status' => $nextStatus, 'order_id' => $session['order_id'] ? (int)$session['order_id'] : null];
    }

    public static function storeContact(PDO $pdo, array $input, array $settings): bool {
        $id = trim((string)($input['session_id'] ?? ''));
        $token = trim((string)($input['contact_token'] ?? ''));
        $secret = trim((string)($settings['fastrr_secret_key'] ?? ''));
        if (!preg_match('/^[a-f0-9]{64}$/', $id) || $token === '' || $secret === '' || !hash_equals(hash_hmac('sha256', $id, $secret), $token)) {
            throw new InvalidArgumentException('Invalid checkout session.');
        }
        $digits = preg_replace('/\D/', '', (string)($input['phone'] ?? ''));
        if (strlen($digits) === 12 && str_starts_with($digits, '91')) $digits = substr($digits, 2);
        $phone = preg_match('/^[6-9][0-9]{9}$/', $digits) ? $digits : '';
        $name = trim((string)($input['name'] ?? ''));
        if (strlen($name) > 120) $name = '';
        if ($phone === '' && $name === '') return false;
        self::ensureTable($pdo);
        $stmt = $pdo->prepare("UPDATE fastrr_checkout_sessions SET customer_name = COALESCE(NULLIF(?, ''), customer_name), customer_phone = COALESCE(NULLIF(?, ''), customer_phone) WHERE id = ? AND order_id IS NULL AND status <> 'completed' AND created_at >= ?");
        $stmt->execute([$name, $phone, $id, time() - 86400]);
        return $stmt->rowCount() > 0;
    }

    public static function authenticated(string $body, string $signature, string $token, array $settings): bool {
        // Custom headers are configured in the Fastrr dashboard; either mechanism must match.
        $secret = trim($settings['fastrr_webhook_secret'] ?? '');
        if ($secret !== '' && $token !== '' && hash_equals($secret, $token)) return true;
        if ($signature !== '') {
            // Signed callbacks may use the checkout API secret or the separate
            // webhook secret; never accept an unsigned payload as a fallback.
            foreach (array_unique(array_filter([$secret, trim($settings['fastrr_secret_key'] ?? '')])) as $signingSecret) {
                $hex = hash_hmac('sha256', $body, $signingSecret);
                $base64 = base64_encode(hash_hmac('sha256', $body, $signingSecret, true));
                if (hash_equals($base64, trim($signature)) || hash_equals($hex, strtolower(trim($signature)))) return true;
            }
        }
        return false;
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

    public static function catalogUrl(?string $img, string $baseUrl): string {
        $img = trim((string)$img);
        if ($img === '') return $baseUrl . '/hero-jewelry-model.jpg';
        return str_starts_with($img, '/') ? ($baseUrl . $img) : $img;
    }

    /** Formats a DB product row + variants for Fastrr Catalog APIs using JSON integer (long) IDs. */
    public static function catalogProduct(PDO $pdo, array $r, string $baseUrl): array {
        $pId = (int)$r['id'];
        $primaryImg = self::catalogUrl(self::productImage($pdo, $pId), $baseUrl);
        $varStmt = $pdo->prepare('SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY id ASC');
        $varStmt->execute([$pId]);
        $variantsRaw = $varStmt->fetchAll(PDO::FETCH_ASSOC);

        $variants = [];
        $optionMap = [];
        $createdAt = date('c', strtotime($r['created_at'] ?? 'now'));
        $updatedAt = date('c', strtotime($r['updated_at'] ?? $r['created_at'] ?? 'now'));
        if (!empty($variantsRaw)) {
            foreach ($variantsRaw as $v) {
                $optName = trim((string)($v['option1_name'] ?? '')) ?: 'Option';
                $optVal = trim((string)($v['option1_value'] ?? '')) ?: 'Standard';
                $optionMap[$optName][$optVal] = true;
                $vCreated = date('c', strtotime($v['created_at'] ?? 'now'));
                $vUpdated = date('c', strtotime($v['updated_at'] ?? $v['created_at'] ?? 'now'));
                $variants[] = [
                    'id'               => (int)$v['id'] * 3 + 1,
                    'title'            => ($v['title'] ?? '') ?: 'Default',
                    'price'            => number_format((float)(($v['price'] ?? 0) ?: $r['price']), 2, '.', ''),
                    'compare_at_price' => number_format((float)(($v['mrp'] ?? 0) ?: ($r['mrp'] ?? $r['price'])), 2, '.', ''),
                    'sku'              => ($v['sku'] ?? '') ?: (($r['sku'] ?? ('VJ-PRD-' . $pId)) . '-' . $v['id']),
                    'created_at'       => $vCreated,
                    'updated_at'       => $vUpdated,
                    'quantity'         => max(0, (int)($v['stock_quantity'] ?? $r['stock_quantity'] ?? 50)),
                    'taxable'          => true,
                    'grams'            => 50,
                    'image'            => ['src' => $primaryImg],
                    'weight'           => 0.05,
                    'weight_unit'      => 'kg',
                    'option_values'    => [$optName => $optVal],
                ];
            }
        } else {
            $mat = trim((string)($r['material'] ?? ''));
            $matVal = ($mat !== '' && stripos($mat, '18') === false) ? $mat : 'Oxidized Jewellery';
            $optionMap['Material'][$matVal] = true;
            $variants[] = [
                'id'               => $pId * 3,
                'title'            => 'Standard Edition',
                'price'            => number_format((float)$r['price'], 2, '.', ''),
                'compare_at_price' => number_format((float)($r['mrp'] ?? $r['price']), 2, '.', ''),
                'sku'              => ($r['sku'] ?? '') ?: ('VJ-PRD-' . $pId),
                'created_at'       => $createdAt,
                'updated_at'       => $updatedAt,
                'quantity'         => max(0, (int)($r['stock_quantity'] ?? 50)),
                'taxable'          => true,
                'grams'            => 50,
                'image'            => ['src' => $primaryImg],
                'weight'           => 0.05,
                'weight_unit'      => 'kg',
                'option_values'    => ['Material' => $matVal],
            ];
        }
        $options = [];
        foreach ($optionMap as $name => $vals) {
            $options[] = ['name' => $name, 'values' => array_keys($vals)];
        }
        return [
            'id'           => $pId,
            'title'        => $r['name'],
            'body_html'    => '<p>' . htmlspecialchars(($r['description'] ?? '') ?: ($r['short_description'] ?? '') ?: $r['name']) . '</p>',
            'vendor'       => 'VALERIÉ',
            'product_type' => ($r['category_name'] ?? '') ?: 'Jewelry',
            'created_at'   => $createdAt,
            'handle'       => ($r['slug'] ?? '') ?: ('product-' . $pId),
            'updated_at'   => $updatedAt,
            'tags'         => 'Jewelry, Oxidized, Anti-Tarnish, Waterproof',
            'status'       => 'active',
            'variants'     => $variants,
            'image'        => ['src' => $primaryImg],
            'options'      => $options,
        ];
    }

    /** Formats a DB bundle row for Fastrr Catalog APIs using non-colliding integer (long) IDs. */
    public static function catalogBundle(PDO $pdo, array $b, string $baseUrl): array {
        $bId = (int)$b['id'];
        $imgQ = $pdo->prepare('SELECT pi.image_url FROM bundle_items bi JOIN product_images pi ON pi.product_id = bi.product_id WHERE bi.bundle_id = ? ORDER BY pi.is_primary DESC, pi.display_order ASC LIMIT 1');
        $imgQ->execute([$bId]);
        $bImg = self::catalogUrl($imgQ->fetchColumn() ?: null, $baseUrl);
        $bCreated = date('c', strtotime($b['created_at'] ?? 'now'));
        $badge = ($b['badge_text'] ?? '') ?: 'Combo Set';
        return [
            'id'           => 100000 + $bId,
            'title'        => $b['title'],
            'body_html'    => '<p>' . htmlspecialchars(($b['description'] ?? '') ?: $b['title']) . '</p>',
            'vendor'       => 'VALERIÉ',
            'product_type' => ($b['badge_text'] ?? '') ?: 'Curated Combo Set',
            'created_at'   => $bCreated,
            'handle'       => ($b['slug'] ?? '') ?: ('bundle-' . $bId),
            'updated_at'   => $bCreated,
            'tags'         => 'Jewelry, Bundle, Combo, Gift Set',
            'status'       => 'active',
            'variants'     => [[
                'id'               => $bId * 3 + 2,
                'title'            => $badge,
                'price'            => number_format((float)$b['bundle_price'], 2, '.', ''),
                'compare_at_price' => number_format((float)($b['compare_price'] ?? $b['bundle_price']), 2, '.', ''),
                'sku'              => 'VJ-BND-' . $bId,
                'created_at'       => $bCreated,
                'updated_at'       => $bCreated,
                'quantity'         => 50,
                'taxable'          => true,
                'grams'            => 100,
                'image'            => ['src' => $bImg],
                'weight'           => 0.1,
                'weight_unit'      => 'kg',
                'option_values'    => ['Set' => $badge],
            ]],
            'image'        => ['src' => $bImg],
            'options'      => [['name' => 'Set', 'values' => [$badge]]],
        ];
    }

    public static function postSignedJson(string $url, string $json, string $apiKey, string $secretKey): array {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true, CURLOPT_POSTFIELDS => $json, CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 15, CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'X-Api-Key: ' . $apiKey,
                'X-Api-HMAC-SHA256: ' . base64_encode(hash_hmac('sha256', $json, $secretKey, true)),
            ],
        ]);
        $response = curl_exec($ch);
        $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $decoded = is_string($response) ? json_decode($response, true) : null;
        return ['http' => $http, 'decoded' => is_array($decoded) ? $decoded : null];
    }

    /** Dispatches email, Meta CAPI, and JustShyp shipment sync once per newly recorded order. */
    public static function afterRecorded(PDO $pdo, array $result, array $settings): void {
        if (empty($result['order_id']) || !empty($result['duplicate'])) return;
        $orderId = (int)$result['order_id'];
        try {
            require_once dirname(__DIR__) . '/utils/mailer.php';
            MailerService::sendOrderConfirmation($orderId);
        } catch (Throwable $e) { error_log('[Fastrr] Confirmation email failed for order ' . $orderId); }
        try {
            require_once dirname(__DIR__) . '/utils/meta_capi.php';
            MetaCapiService::sendPurchaseEvent($orderId);
        } catch (Throwable $e) { error_log('[Fastrr] Purchase event failed for order ' . $orderId); }
        // Only auto-sync externally when JustShyp is the default courier; Shiprocket is already connected via Fastrr.
        try {
            require_once dirname(__DIR__) . '/shipping/DeliveryProviderFactory.php';
            $provider = DeliveryProviderFactory::getDefaultProvider();
            if ($provider->getName() === 'justshyp' && ($settings['justshyp_auto_sync'] ?? true)) {
                $provider->createShipment($orderId);
            }
        } catch (Throwable $e) { error_log('[Fastrr] Fulfillment sync failed for order ' . $orderId . ': ' . $e->getMessage()); }
    }

    /** Failsafe Order/Details poll per Shiprocket Custom Integration spec if webhook arrival lags. */
    public static function syncSession(PDO $pdo, string $providerOrderId, array $settings, ?callable $transport = null): ?array {
        $apiKey = trim($settings['fastrr_app_id'] ?? '');
        $secretKey = trim($settings['fastrr_secret_key'] ?? '');
        $providerOrderId = trim($providerOrderId);
        if ($apiKey === '' || $secretKey === '' || $providerOrderId === '') return null;
        $json = json_encode(['order_id' => $providerOrderId, 'timestamp' => gmdate('Y-m-d\TH:i:s\Z')], JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        $url = 'https://checkout-api.shiprocket.com/api/v1/custom-platform-order/details';
        $res = $transport ? $transport($url, $json, $apiKey, $secretKey) : self::postSignedJson($url, $json, $apiKey, $secretKey);
        if (($res['http'] ?? 0) !== 200 || empty($res['decoded']['ok']) || !is_array($res['decoded']['result'] ?? null)) return null;
        try {
            $recorded = self::record($pdo, $res['decoded']['result']);
            return !empty($recorded['ignored']) ? null : $recorded;
        } catch (InvalidArgumentException $e) {
            error_log('[Fastrr] Order details sync skipped: ' . $e->getMessage());
            return null;
        }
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
        // FasTRR has returned both flat webhooks and wrapped {data}/{result} payloads.
        // Normalize the envelope before validating anything; signature verification still
        // happens against the original raw body in webhook.php.
        foreach (['data', 'result'] as $envelope) {
            if (is_array($payload[$envelope] ?? null)) {
                $nested = $payload[$envelope];
                if (isset($nested['data']) && is_array($nested['data'])) $nested = $nested['data'];
                $payload = array_replace($payload, $nested);
            }
        }
        $providerId = trim((string)($payload['order_id'] ?? $payload['fastrr_order_id'] ?? $payload['provider_order_id'] ?? $payload['id'] ?? ''));
        if ($providerId === '' || strlen($providerId) > 100) throw new InvalidArgumentException('Missing order identifier.');
        $reference = (string)($payload['cart_data']['custom_attributes']['checkout_session_id'] ?? $payload['custom_attributes']['checkout_session_id'] ?? '');
        $status = strtoupper((string)($payload['status'] ?? $payload['order_status'] ?? $payload['event_status'] ?? ''));
        if (!in_array($status, ['SUCCESS', 'CONFIRMED', 'COMPLETED', 'PAID', 'ORDER_PLACED', 'ORDER_CONFIRMED'], true)) return ['ignored' => true];
        $rawType = strtoupper((string)($payload['payment_type'] ?? ''));
        $paymentStatus = strtoupper((string)($payload['payment_status'] ?? ''));
        $captured = self::capturedAmount($payload);
        $type = match ($rawType) {
            // Fastrr reports Partial COD as CASH_ON_DELIVERY with a successful advance payment.
            'COD', 'CASH_ON_DELIVERY' => in_array($paymentStatus, ['SUCCESS', 'CAPTURED', 'PAID'], true) && ($captured ?? 0) > 0 ? 'partial' : 'cod',
            'PARTIAL', 'PARTIAL_COD' => 'partial',
            'PREPAID', 'FULL_PREPAID', 'ONLINE' => 'full_prepaid',
            default => throw new InvalidArgumentException('Unknown payment type.')
        };
        if ($type !== 'cod' && !in_array($paymentStatus, ['SUCCESS', 'CAPTURED', 'PAID'], true)) return ['ignored' => true];
        self::ensureTable($pdo);
        require_once __DIR__ . '/unified_orders.php';
        UnifiedCheckoutOrders::schema($pdo);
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
            $reportedDiscount = self::money(
                (float)($payload['prepaid_discount'] ?? 0) > 0 ? $payload['prepaid_discount']
                : ((float)($payload['total_discount'] ?? 0) > 0 ? $payload['total_discount']
                : ($payload['coupon_discount'] ?? 0))
            );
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
            UnifiedCheckoutOrders::sync($pdo, $session['id']);
            $linked = $pdo->prepare('SELECT unified_order_id FROM fastrr_checkout_sessions WHERE id=?');
            $linked->execute([$session['id']]);
            $session['unified_order_id'] = $linked->fetchColumn();
            $number = 'VJ-' . strtoupper(bin2hex(random_bytes(6)));
            $existingOrderId = (int)($session['unified_order_id'] ?? 0);
            if ($existingOrderId) {
                $numberStmt = $pdo->prepare('SELECT order_number FROM orders WHERE id = ?');
                $numberStmt->execute([$existingOrderId]);
                $number = $numberStmt->fetchColumn();
                if (!$number) throw new RuntimeException('Checkout order no longer exists.');
            }
            $stmt = $pdo->prepare($existingOrderId ? "UPDATE orders SET order_number=?, customer_name=?, customer_email=?, customer_phone=?, shipping_address_line1=?, shipping_address_line2=?, city=?, state=?, pincode=?, payment_type=?, payment_status=?, order_status='confirmed', subtotal=?, discount_amount=?, shipping_fee=?, total_amount=?, amount_paid_upfront=?, amount_due_on_delivery=?, fastrr_order_id=?, checkout_state=NULL WHERE id=$existingOrderId AND gateway='fastrr'" : "INSERT INTO orders (order_number, customer_name, customer_email, customer_phone,
                shipping_address_line1, shipping_address_line2, city, state, pincode, payment_type, payment_status,
                order_status, subtotal, discount_amount, shipping_fee, total_amount, amount_paid_upfront,
                amount_due_on_delivery, fastrr_order_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$number, $name, (string)($payload['email'] ?? ''), $phone, $line1, $line2,
                $city, $state, $pincode, $type,
                $type === 'cod' ? 'pending' : ($type === 'partial' ? 'partial_paid' : 'paid'),
                $q['subtotal'] / 100, ($q['discount'] + $extraDiscount) / 100, $shippingFee / 100, $total / 100, $paid / 100, ($total - $paid) / 100, $providerId]);
            $orderId = $existingOrderId ?: (int)$pdo->lastInsertId();
            $pdo->prepare("UPDATE orders SET gateway='fastrr', checkout_session_id=? WHERE id=?")->execute([$session['id'], $orderId]);
            if ($existingOrderId) $pdo->prepare('DELETE FROM order_items WHERE order_id=?')->execute([$orderId]);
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
            $stmt = $pdo->prepare("UPDATE fastrr_checkout_sessions SET provider_order_id = ?, order_id = ?, status = 'completed', abandon_reason = NULL, abandoned_at = NULL WHERE id = ? AND order_id IS NULL");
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
