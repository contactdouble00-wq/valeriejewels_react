<?php
/**
 * Shared Razorpay verification & order healing helper.
 * Prevents false "failed/unpaid" states or recovery emails when Razorpay has captured/authorized payment.
 */

require_once dirname(__DIR__) . '/config/database.php';

function razorpayCredentials(PDO $pdo): array
{
    $keyId = getenv('RAZORPAY_KEY_ID') ?: '';
    $secret = getenv('RAZORPAY_KEY_SECRET') ?: '';
    try {
        $stmt = $pdo->prepare("SELECT `value` FROM `site_settings` WHERE `key` = 'payment_settings' LIMIT 1");
        $stmt->execute();
        $raw = $stmt->fetchColumn();
        if ($raw) {
            $settings = json_decode($raw, true) ?: [];
            if (!empty($settings['razorpay_key_id'])) $keyId = trim((string)$settings['razorpay_key_id']);
            if (!empty($settings['razorpay_key_secret'])) $secret = trim((string)$settings['razorpay_key_secret']);
        }
    } catch (Throwable $e) {}
    return ['key_id' => $keyId, 'key_secret' => $secret];
}

function razorpayApiGet(string $path, string $keyId, string $secret): ?array
{
    $ch = curl_init('https://api.razorpay.com/v1/' . ltrim($path, '/'));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_USERPWD, $keyId . ':' . $secret);
    curl_setopt($ch, CURLOPT_TIMEOUT, 6);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
    $resp = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($code !== 200 || !$resp) return null;
    $decoded = json_decode($resp, true);
    return is_array($decoded) ? $decoded : null;
}

function reconcileOrderWithRazorpay(
    PDO $pdo,
    array $order,
    array $clientProof = [],
    ?callable $fetcher = null,
    bool $runSideEffects = true
): array {
    $pStatus = strtolower((string)($order['payment_status'] ?? ''));
    $oStatus = strtolower((string)($order['order_status'] ?? ''));

    if (in_array($pStatus, ['paid', 'partial_paid'], true)) {
        return ['verified' => true, 'already_paid' => true, 'order' => $order];
    }

    if (($order['payment_type'] ?? '') === 'cod' || ($order['gateway'] ?? 'razorpay') !== 'razorpay') {
        return ['verified' => false, 'already_paid' => false, 'order' => $order];
    }

    $creds = razorpayCredentials($pdo);
    $rpKeyId = $creds['key_id'];
    $rpSecret = $creds['key_secret'];

    $razorpayPaymentId = trim((string)($clientProof['razorpay_payment_id'] ?? ''));
    $razorpayOrderId = trim((string)($clientProof['razorpay_order_id'] ?? ''));
    $razorpaySignature = trim((string)($clientProof['razorpay_signature'] ?? ''));

    $isVerified = false;
    $capturedPaymentId = null;
    $capturedAmount = null;

    // 1. Client-supplied HMAC signature proof
    if ($razorpayPaymentId !== '' && $razorpayOrderId !== '' && $razorpaySignature !== '' && $rpSecret !== '') {
        $expected = hash_hmac('sha256', $razorpayOrderId . '|' . $razorpayPaymentId, $rpSecret);
        if (hash_equals($expected, $razorpaySignature)) {
            $isVerified = true;
            $capturedPaymentId = $razorpayPaymentId;
        }
    }

    $fetch = $fetcher ?? static fn(string $path): ?array => ($rpKeyId !== '' && $rpSecret !== '')
        ? razorpayApiGet($path, $rpKeyId, $rpSecret)
        : null;

    // 2. Direct payment lookup by payment_id
    if (!$isVerified && $razorpayPaymentId !== '') {
        $pay = $fetch('payments/' . rawurlencode($razorpayPaymentId));
        if (is_array($pay) && ($pay['id'] ?? '') === $razorpayPaymentId && in_array($pay['status'] ?? '', ['captured', 'authorized'], true)) {
            $isVerified = true;
            $capturedPaymentId = $pay['id'];
            if (isset($pay['amount'])) $capturedAmount = (float)$pay['amount'] / 100;
        }
    }

    // 3. Authoritative Razorpay lookup for pending/unpaid/failed orders
    $needsLookup = in_array($pStatus, ['pending', 'unpaid', 'failed', ''], true)
        || in_array($oStatus, ['pending', 'failed', ''], true);

    if (!$isVerified && $needsLookup) {
        $lookupOrderId = (string)($order['fastrr_order_id'] ?? '');
        if ($lookupOrderId !== '' && str_starts_with($lookupOrderId, 'order_')) {
            $payList = $fetch('orders/' . rawurlencode($lookupOrderId) . '/payments');
            foreach (($payList['items'] ?? []) as $item) {
                if (in_array($item['status'] ?? '', ['captured', 'authorized'], true)) {
                    $isVerified = true;
                    $capturedPaymentId = $item['id'] ?? null;
                    if (isset($item['amount'])) $capturedAmount = (float)$item['amount'] / 100;
                    break;
                }
            }
        }

        if (!$isVerified && !empty($order['order_number'])) {
            $recent = $fetch('payments?count=50');
            foreach (($recent['items'] ?? []) as $item) {
                if (!in_array($item['status'] ?? '', ['captured', 'authorized'], true)) continue;
                $notes = is_array($item['notes'] ?? null) ? $item['notes'] : [];
                $match = (($notes['order_number'] ?? '') === $order['order_number'])
                    || ((string)($notes['valerie_order_id'] ?? '') === (string)$order['id'])
                    || (($item['receipt'] ?? '') === $order['order_number']);
                if ($match) {
                    $isVerified = true;
                    $capturedPaymentId = $item['id'] ?? null;
                    if (isset($item['amount'])) $capturedAmount = (float)$item['amount'] / 100;
                    break;
                }
            }
        }
    }

    if (!$isVerified) {
        return ['verified' => false, 'already_paid' => false, 'order' => $order];
    }

    $newPaymentStatus = 'paid';
    $paidUpfront = (float)($order['amount_paid_upfront'] ?? 0);
    $dueOnDelivery = (float)($order['amount_due_on_delivery'] ?? 0);

    if (($order['payment_type'] ?? '') === 'partial') {
        $newPaymentStatus = 'partial_paid';
        if ($capturedAmount !== null && $capturedAmount > 0) $paidUpfront = $capturedAmount;
        $dueOnDelivery = round(max(0, (float)$order['total_amount'] - $paidUpfront), 2);
    } elseif (($order['payment_type'] ?? '') === 'full_prepaid') {
        $newPaymentStatus = 'paid';
        $paidUpfront = ($capturedAmount !== null && $capturedAmount > 0) ? $capturedAmount : (float)$order['total_amount'];
        $dueOnDelivery = 0.0;
    }

    $nowSql = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite' ? "datetime('now')" : "NOW()";
    $upStmt = $pdo->prepare("
        UPDATE orders
        SET payment_status = :ps,
            order_status = 'confirmed',
            fastrr_order_id = COALESCE(:p_id, fastrr_order_id),
            amount_paid_upfront = :paid_upfront,
            amount_due_on_delivery = :due_on_deliv,
            updated_at = $nowSql
        WHERE id = :id
    ");
    $upStmt->execute([
        ':ps' => $newPaymentStatus,
        ':p_id' => $capturedPaymentId ?: ($order['fastrr_order_id'] ?? null),
        ':paid_upfront' => $paidUpfront,
        ':due_on_deliv' => $dueOnDelivery,
        ':id' => $order['id'],
    ]);

    $refStmt = $pdo->prepare("SELECT * FROM orders WHERE id = ? LIMIT 1");
    $refStmt->execute([$order['id']]);
    $refreshed = $refStmt->fetch(PDO::FETCH_ASSOC) ?: $order;

    if ($runSideEffects) {
        try {
            require_once __DIR__ . '/mailer.php';
            MailerService::sendOrderConfirmation((int)$refreshed['id']);
        } catch (Throwable $e) {
            error_log('[Razorpay Reconcile] Mailer error: ' . $e->getMessage());
        }
        try {
            require_once __DIR__ . '/meta_capi.php';
            MetaCapiService::sendPurchaseEvent((int)$refreshed['id']);
        } catch (Throwable $e) {
            error_log('[Razorpay Reconcile] Meta CAPI error: ' . $e->getMessage());
        }
        try {
            require_once dirname(__DIR__) . '/shipping/DeliveryProviderFactory.php';
            $provider = DeliveryProviderFactory::getDefaultProvider();
            $provider->createShipment((int)$refreshed['id']);
        } catch (Throwable $e) {
            error_log('[Razorpay Reconcile] Fulfillment error: ' . $e->getMessage());
        }
    }

    return [
        'verified' => true,
        'already_paid' => false,
        'order' => $refreshed,
        'payment_id' => $capturedPaymentId,
        'amount' => $capturedAmount,
    ];
}
