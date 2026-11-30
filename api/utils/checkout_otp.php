<?php
// Challenges are single-use, expire after ten minutes, and never fall back to a test code.
class CheckoutOtp {
    public static function ensureTable(PDO $pdo): void {
        $pdo->exec('CREATE TABLE IF NOT EXISTS checkout_otp_challenges (
            id VARCHAR(64) PRIMARY KEY, phone VARCHAR(10) NOT NULL,
            code_hash VARCHAR(255) NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
            created_at BIGINT NOT NULL, expires_at BIGINT NOT NULL
        )');
    }

    public static function issue(PDO $pdo, string $phone, callable $send): string {
        self::ensureTable($pdo);
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM checkout_otp_challenges WHERE phone = ? AND created_at > ?');
        $stmt->execute([$phone, time() - 600]);
        if ((int)$stmt->fetchColumn() >= 3) throw new RuntimeException('Please wait before requesting another code.', 429);
        $code = (string)random_int(100000, 999999);
        $id = bin2hex(random_bytes(32));
        $pdo->prepare('INSERT INTO checkout_otp_challenges (id, phone, code_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
            ->execute([$id, $phone, password_hash($code, PASSWORD_DEFAULT), time(), time() + 600]);
        $result = $send($code);
        if (empty($result['success']) || empty($result['is_live'])) {
            $pdo->prepare('UPDATE checkout_otp_challenges SET expires_at = 0 WHERE id = ?')->execute([$id]);
            throw new RuntimeException('SMS could not be delivered. Please try again later.', 503);
        }
        return $id;
    }

    public static function verify(PDO $pdo, string $id, string $phone, string $code): bool {
        self::ensureTable($pdo);
        // Reserve an attempt atomically, including under concurrent requests.
        $stmt = $pdo->prepare('UPDATE checkout_otp_challenges SET attempts = attempts + 1 WHERE id = ? AND phone = ? AND expires_at > ? AND attempts < 5');
        $stmt->execute([$id, $phone, time()]);
        if ($stmt->rowCount() !== 1) return false;
        $stmt = $pdo->prepare('SELECT code_hash FROM checkout_otp_challenges WHERE id = ? AND phone = ? AND expires_at > ?');
        $stmt->execute([$id, $phone, time()]);
        $hash = $stmt->fetchColumn();
        if (!$hash || !password_verify($code, $hash)) return false;
        $stmt = $pdo->prepare('UPDATE checkout_otp_challenges SET expires_at = 0 WHERE id = ? AND expires_at > ?');
        $stmt->execute([$id, time()]);
        return $stmt->rowCount() === 1;
    }
}
