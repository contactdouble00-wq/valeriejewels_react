<?php
require_once __DIR__ . '/service.php';
require_once __DIR__ . '/unified_orders.php';

/** Records a captured FasTRR-initiated payment without claiming shipment is ready. */
class FastrrPaymentReview {
    private static function razorpayGet(string $path, string $key, string $secret): array {
        $ch = curl_init('https://api.razorpay.com/v1/' . $path);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_USERPWD => $key . ':' . $secret,
            CURLOPT_TIMEOUT => 10, CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2]);
        $body = curl_exec($ch);
        $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($status !== 200 || !is_string($body)) throw new RuntimeException('Razorpay verification is unavailable.');
        $data = json_decode($body, true);
        if (!is_array($data)) throw new RuntimeException('Invalid Razorpay verification response.');
        return $data;
    }

    public static function reconcile(PDO $pdo, string $platformId, string $paymentId, array $settings, ?callable $fetch = null): array {
        if (!preg_match('/^[a-zA-Z0-9_-]{12,100}$/', $platformId) || !preg_match('/^pay_[a-zA-Z0-9]{10,60}$/', $paymentId)) {
            throw new InvalidArgumentException('Valid FasTRR platform and Razorpay payment IDs are required.');
        }
        $key = trim((string)($settings['razorpay_key_id'] ?? ''));
        $secret = trim((string)($settings['razorpay_key_secret'] ?? ''));
        if ($key === '' || $secret === '') throw new RuntimeException('Razorpay verification credentials are unavailable.');
        $fetch ??= static fn(string $path) => self::razorpayGet($path, $key, $secret);
        $payment = $fetch('payments/' . rawurlencode($paymentId));
        if (($payment['id'] ?? '') !== $paymentId || ($payment['status'] ?? '') !== 'captured'
            || ($payment['currency'] ?? '') !== 'INR' || (int)($payment['amount_refunded'] ?? 0) !== 0) {
            throw new InvalidArgumentException('Payment is not captured in INR or has been refunded.');
        }
        $razorpayOrderId = (string)($payment['order_id'] ?? '');
        if (!preg_match('/^order_[a-zA-Z0-9]{10,60}$/', $razorpayOrderId)) throw new InvalidArgumentException('Payment has no Razorpay order.');
        $razorpayOrder = $fetch('orders/' . rawurlencode($razorpayOrderId));
        if (($razorpayOrder['id'] ?? '') !== $razorpayOrderId
            || ($razorpayOrder['notes']['platform_order_id'] ?? '') !== $platformId
            || ($razorpayOrder['currency'] ?? '') !== 'INR'
            || (int)($razorpayOrder['amount_paid'] ?? 0) < (int)($payment['amount'] ?? 0)
            || strtolower((string)($payment['notes']['referrer'] ?? '')) !== 'fastrr') {
            throw new InvalidArgumentException('Payment does not match this FasTRR platform order.');
        }
        FastrrCheckout::ensureTable($pdo);
        UnifiedCheckoutOrders::schema($pdo);
        $stmt = $pdo->prepare('SELECT id, quote_json, order_id FROM fastrr_checkout_sessions WHERE provider_order_id = ?');
        $stmt->execute([$platformId]);
        $sessions = $stmt->fetchAll(PDO::FETCH_ASSOC);
        if (count($sessions) !== 1) throw new InvalidArgumentException('No unique Valerie checkout matches this FasTRR order.');
        $session = $sessions[0];
        $quote = json_decode($session['quote_json'], true) ?: [];
        $amount = (int)($payment['amount'] ?? 0);
        $quoteTotal = (int)($quote['total'] ?? 0);
        $prepaidTotal = max(100, $quoteTotal - (int)($quote['prepaid_discount'] ?? 0));
        if ($amount < 100 || !in_array($amount, [$quoteTotal, $prepaidTotal], true)) {
            throw new InvalidArgumentException('Captured amount does not match the checkout total.');
        }
        UnifiedCheckoutOrders::sync($pdo, $session['id']);
        $pdo->beginTransaction();
        try {
            $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
            $stmt = $pdo->prepare('SELECT s.order_id, s.unified_order_id, o.order_number, o.gateway, o.payment_status, o.razorpay_payment_id FROM fastrr_checkout_sessions s JOIN orders o ON o.id = s.unified_order_id WHERE s.id = ?' . $lock);
            $stmt->execute([$session['id']]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$row || $row['gateway'] !== 'fastrr') throw new RuntimeException('Linked FasTRR order is unavailable.');
            if ($row['order_id']) {
                $pdo->commit();
                return ['order_id' => (int)$row['order_id'], 'order_number' => $row['order_number'], 'already_completed' => true];
            }
            $used = $pdo->prepare('SELECT id FROM orders WHERE razorpay_payment_id = ? AND id != ? LIMIT 1');
            $used->execute([$paymentId, $row['unified_order_id']]);
            if ($used->fetchColumn()) throw new InvalidArgumentException('Payment is already linked to another order.');
            if ($row['payment_status'] === 'paid') {
                if ($row['razorpay_payment_id'] !== $paymentId) throw new InvalidArgumentException('Checkout is already linked to another payment.');
            } else {
                $update = $pdo->prepare("UPDATE orders SET payment_status = 'paid', order_status = 'on_hold', checkout_state = 'payment_review', payment_type = 'full_prepaid', total_amount = ?, discount_amount = ?, amount_paid_upfront = ?, amount_due_on_delivery = 0, razorpay_payment_id = ?, customer_email = CASE WHEN COALESCE(customer_email, '') = '' THEN ? ELSE customer_email END, customer_phone = CASE WHEN COALESCE(customer_phone, '') = '' THEN ? ELSE customer_phone END WHERE id = ? AND gateway = 'fastrr' AND payment_status IN ('pending', 'failed', 'unpaid')");
                $update->execute([$amount / 100, ((int)($quote['discount'] ?? 0) + $quoteTotal - $amount) / 100, $amount / 100, $paymentId, (string)($payment['email'] ?? ''), (string)($payment['contact'] ?? ''), $row['unified_order_id']]);
                if ($update->rowCount() !== 1) throw new RuntimeException('Checkout changed while reconciling payment.');
            }
            $pdo->commit();
            return ['order_id' => (int)$row['unified_order_id'], 'order_number' => $row['order_number'], 'payment_status' => 'paid', 'order_status' => 'on_hold', 'checkout_state' => 'payment_review'];
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
    }
}
