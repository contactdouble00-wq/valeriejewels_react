<?php
/** Keeps hosted checkout identity and email history when it becomes an order. */
class UnifiedCheckoutOrders {
    public static function schema(PDO $pdo): void {
        foreach (['orders' => ["gateway VARCHAR(16) NOT NULL DEFAULT 'razorpay'", 'checkout_session_id VARCHAR(64) NULL', 'checkout_state VARCHAR(24) NULL', 'checkout_snapshot LONGTEXT NULL', 'razorpay_payment_id VARCHAR(100) NULL'], 'fastrr_checkout_sessions' => ["gateway VARCHAR(16) NOT NULL DEFAULT 'fastrr'", 'unified_order_id BIGINT NULL', 'admin_deleted INTEGER NOT NULL DEFAULT 0']] as $table => $columns) {
            foreach ($columns as $definition) {
                $column = explode(' ', $definition)[0];
                try { $pdo->query("SELECT $column FROM $table LIMIT 0"); }
                catch (PDOException $e) {
                    try { $pdo->exec("ALTER TABLE $table ADD COLUMN $definition"); }
                    catch (PDOException $race) { $pdo->query("SELECT $column FROM $table LIMIT 0"); }
                }
            }
        }
    }
    public static function sync(PDO $pdo, ?string $id = null): void {
        self::schema($pdo);
        // Normal checkout events sync their own session. The list view only
        // needs to migrate sessions that have never been linked to an order.
        $stmt = $pdo->prepare('SELECT id FROM fastrr_checkout_sessions' . ($id ? ' WHERE id = ?' : ' WHERE unified_order_id IS NULL AND order_id IS NULL AND admin_deleted = 0'));
        $stmt->execute($id ? [$id] : []);
        foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $sessionId) {
            $own = !$pdo->inTransaction();
            if ($own) $pdo->beginTransaction();
            try {
                $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
                $find = $pdo->prepare('SELECT * FROM fastrr_checkout_sessions WHERE id = ?' . $lock);
                $find->execute([$sessionId]); $s = $find->fetch(PDO::FETCH_ASSOC);
                if (!$s || $s['admin_deleted']) { if ($own) $pdo->commit(); continue; }
                $orderId = $s['order_id'] ?: $s['unified_order_id'];
                $q = json_decode($s['quote_json'], true) ?: [];
                $state = ($s['customer_phone'] || $s['customer_email']) ? 'abandoned' : 'unfinished';
                if (!$orderId) {
                    $insert = $pdo->prepare("INSERT INTO orders (order_number, customer_name, customer_email, customer_phone, shipping_address_line1, city, state, pincode, subtotal, total_amount, payment_type, payment_status, order_status, gateway, checkout_session_id, checkout_state, checkout_snapshot, created_at) VALUES (?, ?, ?, ?, '', '', '', '', ?, ?, 'full_prepaid', 'pending', 'pending', 'fastrr', ?, ?, ?, ?)");
                    $insert->execute(['VJ-F-' . strtoupper(substr($s['id'], 0, 20)), $s['customer_name'] ?? '', $s['customer_email'] ?? '', $s['customer_phone'] ?? '', ($q['subtotal'] ?? 0) / 100, ($q['total'] ?? 0) / 100, $s['id'], $state, $s['quote_json'], date('Y-m-d H:i:s', (int)$s['created_at'])]);
                    $orderId = (int)$pdo->lastInsertId();
                    $pdo->prepare('UPDATE fastrr_checkout_sessions SET unified_order_id = ? WHERE id = ?')->execute([$orderId, $s['id']]);
                    $itemInsert = $pdo->prepare('INSERT INTO order_items (order_id, product_id, variant_id, product_name, variant_title, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
                    foreach ($q['items'] ?? [] as $line) foreach ($line['components'] ?? [] as $c) {
                        $exists = $pdo->prepare('SELECT id FROM products WHERE id = ?'); $exists->execute([$c['product_id']]);
                        if (!$exists->fetchColumn()) continue; // The immutable snapshot still preserves deleted catalogue items.
                        if (!empty($c['variant_id'])) {
                            $variant = $pdo->prepare('SELECT id FROM product_variants WHERE id = ? AND product_id = ?');
                            $variant->execute([$c['variant_id'], $c['product_id']]);
                            if (!$variant->fetchColumn()) $c['variant_id'] = null;
                        }
                        $qty = max(1, (int)$c['quantity']);
                        $itemInsert->execute([$orderId, $c['product_id'], $c['variant_id'], $c['name'], $c['variant_title'], $qty, $c['total'] / $qty / 100, $c['total'] / 100]);
                    }
                }
                if (!$s['order_id']) {
                    $pdo->prepare("UPDATE orders SET customer_name = ?, customer_phone = ?, customer_email = ?, checkout_state = ? WHERE id = ? AND gateway = 'fastrr' AND payment_status = 'pending'")->execute([$s['customer_name'] ?? '', $s['customer_phone'] ?? '', $s['customer_email'] ?? '', $state, $orderId]);
                }
                $pdo->prepare("UPDATE orders SET gateway = 'fastrr', checkout_session_id = ? WHERE id = ?")->execute([$s['id'], $orderId]);
                $pdo->prepare('UPDATE email_logs SET order_id = ? WHERE checkout_session_id = ? AND order_id IS NULL')->execute([$orderId, $s['id']]);
                if ($own) $pdo->commit();
            } catch (Throwable $e) { if ($own && $pdo->inTransaction()) $pdo->rollBack(); throw $e; }
        }
    }
}
