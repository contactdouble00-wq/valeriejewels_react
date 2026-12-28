<?php
require_once __DIR__ . '/service.php';
require_once __DIR__ . '/unified_orders.php';
require_once dirname(__DIR__) . '/utils/mailer.php';
require_once dirname(__DIR__) . '/utils/recovery_settings.php';

class FastrrRecovery {
    public static function send(PDO $pdo, string $sessionId, string $type = 'order_failed', bool $force = false): array {
        if (!in_array($type, ['order_failed', 'payment_reminder'], true)) throw new InvalidArgumentException('Unsupported checkout email type.');
        FastrrCheckout::ensureTable($pdo);
        UnifiedCheckoutOrders::schema($pdo);
        $stmt = $pdo->prepare('SELECT * FROM fastrr_checkout_sessions WHERE id = ? LIMIT 1');
        $stmt->execute([$sessionId]);
        $session = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$session) throw new InvalidArgumentException('Checkout not found.');
        if (!empty($session['admin_deleted'])) throw new InvalidArgumentException('Checkout was deleted.');
        if ($session['order_id'] !== null || $session['status'] === 'completed') throw new InvalidArgumentException('This checkout is already an order.');
        if (!empty($session['unified_order_id'])) {
            $paid = $pdo->prepare("SELECT payment_status FROM orders WHERE id = ? AND gateway = 'fastrr'");
            $paid->execute([(int)$session['unified_order_id']]);
            if (in_array($paid->fetchColumn(), ['paid', 'partial_paid'], true)) throw new InvalidArgumentException('Payment was received for this checkout.');
        }
        $recoveryStart = max((int)$session['created_at'], (int)($session['abandoned_at'] ?? 0));
        $delaySeconds = RecoverySettings::get($pdo)['fastrr_delay_minutes'] * 60;
        if (!$force && time() < $recoveryStart + $delaySeconds) return ['success' => true, 'status' => 'scheduled', 'send_after' => gmdate('Y-m-d\TH:i:s\Z', $recoveryStart + $delaySeconds)];
        if ($session['status'] === 'open' && (int)$session['created_at'] > time() - 900) throw new InvalidArgumentException('Checkout is still active.');
        $email = trim((string)$session['customer_email']);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || str_ends_with(strtolower($email), '@valerieclient.in')) throw new InvalidArgumentException('A valid customer email is required.');
        $pdo->query('SELECT checkout_session_id FROM email_logs LIMIT 0');
        if (!$force) {
            $prior = $pdo->prepare("SELECT id FROM email_logs WHERE checkout_session_id = ? AND email_type IN ('order_failed', 'payment_reminder') AND status IN ('sent', 'simulated') LIMIT 1");
            $prior->execute([$sessionId]);
            if ($prior->fetchColumn()) return ['success' => true, 'status' => 'skipped'];
            $claim = $pdo->prepare('UPDATE fastrr_checkout_sessions SET recovery_claimed_at = ? WHERE id = ? AND order_id IS NULL AND (recovery_claimed_at IS NULL OR recovery_claimed_at < ?)');
            $claim->execute([time(), $sessionId, time() - 300]);
            if ($claim->rowCount() === 0) return ['success' => true, 'status' => 'skipped'];
        }

        $quote = json_decode($session['quote_json'], true) ?: [];
        $name = trim((string)$session['customer_name']) ?: 'Valerie customer';
        $subject = $type === 'payment_reminder' ? 'A reminder about your Valerie checkout' : 'Your Valerie checkout is incomplete';
        $rows = '';
        foreach ($quote['items'] ?? [] as $item) {
            $title = htmlspecialchars((string)($item['name'] ?? 'Jewellery'), ENT_QUOTES, 'UTF-8');
            $quantity = max(1, (int)($item['quantity'] ?? 1));
            $rows .= '<tr><td style="padding:10px 0;border-bottom:1px solid #eee8f2">' . $title . ' × ' . $quantity . '</td></tr>';
        }
        $safeName = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
        $message = $type === 'payment_reminder' ? 'Your checkout is still waiting to be completed.' : 'Your checkout ended before an order was confirmed.';
        $html = '<!doctype html><html><body style="margin:0;padding:28px 12px;background:#f8f6fa;color:#26153d;font:15px Arial,sans-serif"><table role="presentation" style="max-width:560px;width:100%;margin:auto;background:#fff;border:1px solid #e7dfed;border-radius:16px;padding:28px"><tr><td><h1 style="margin:0 0 24px;color:#8366b0;letter-spacing:5px;font:28px Georgia,serif">VALERIÉ</h1><h2 style="font-size:21px;margin:0 0 14px">' . htmlspecialchars($subject, ENT_QUOTES, 'UTF-8') . '</h2><p>Hello ' . $safeName . ',</p><p>' . $message . ' We have not confirmed an order for this checkout.</p><table role="presentation" style="width:100%;margin:20px 0">' . $rows . '</table><p>If you would still like these pieces, you can return to the store and start a new secure checkout.</p><p><a href="https://valeriejewels.in/" style="display:inline-block;padding:13px 22px;background:#352045;color:white;text-decoration:none;border-radius:9px">Return to Valerie</a></p><p style="font-size:12px;color:#736981">If a bank or UPI app shows a debit, please contact us with the transaction reference before trying again.</p></td></tr></table></body></html>';
        return MailerService::sendDirect($email, $name, $subject, $html, $type, !empty($session['unified_order_id']) ? (int)$session['unified_order_id'] : null, $sessionId);
    }

    public static function sweep(PDO $pdo, int $limit = 10): int {
        FastrrCheckout::ensureTable($pdo);
        UnifiedCheckoutOrders::schema($pdo);
        // shortcut: only recent abandoned carts are mailed automatically; older carts stay available for manual review.
        $stmt = $pdo->prepare("SELECT s.id FROM fastrr_checkout_sessions s LEFT JOIN orders o ON o.id = s.unified_order_id WHERE s.order_id IS NULL AND s.status <> 'completed' AND COALESCE(o.payment_status, 'pending') NOT IN ('paid', 'partial_paid') AND s.customer_email LIKE '%@%.%' AND s.customer_email NOT LIKE '%@valerieclient.in' AND s.created_at BETWEEN ? AND ? AND (s.recovery_claimed_at IS NULL OR s.recovery_claimed_at < ?) AND NOT EXISTS (SELECT 1 FROM email_logs el WHERE el.checkout_session_id = s.id AND el.email_type IN ('order_failed', 'payment_reminder') AND el.status IN ('sent', 'simulated')) ORDER BY s.created_at DESC LIMIT " . max(1, min(100, $limit)));
        $delaySeconds = RecoverySettings::get($pdo)['fastrr_delay_minutes'] * 60;
        $stmt->execute([time() - max(14 * 86400, $delaySeconds + 86400), time() - $delaySeconds, time() - 300]);
        $sent = 0;
        foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $id) {
            try {
                $result = self::send($pdo, $id);
                if (($result['status'] ?? '') === 'sent') $sent++;
            } catch (Throwable $e) { error_log('[Fastrr] Recovery skipped: ' . $e->getMessage()); }
        }
        return $sent;
    }
}
