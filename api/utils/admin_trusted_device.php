<?php
/** A successful admin OTP trusts this browser for seven days. Only a hash is stored server-side. */
final class AdminTrustedDevice {
    private const COOKIE = 'valerie_admin_trusted_device';
    private const LIFETIME = 7 * 86400;

    public static function ensureTable(PDO $pdo): void {
        if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite') {
            $pdo->exec('CREATE TABLE IF NOT EXISTS admin_trusted_devices (
                user_id INTEGER NOT NULL, token_hash TEXT NOT NULL PRIMARY KEY,
                expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL
            )');
        } else {
            $pdo->exec('CREATE TABLE IF NOT EXISTS admin_trusted_devices (
                user_id BIGINT(20) UNSIGNED NOT NULL,
                token_hash CHAR(64) NOT NULL PRIMARY KEY,
                expires_at BIGINT UNSIGNED NOT NULL,
                created_at BIGINT UNSIGNED NOT NULL,
                INDEX idx_user_id (user_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
        }
    }

    public static function isTrusted(PDO $pdo, int $userId): bool {
        $token = $_COOKIE[self::COOKIE] ?? '';
        if (!is_string($token) || !preg_match('/\A[a-f0-9]{64}\z/D', $token)) return false;
        $stmt = $pdo->prepare('SELECT 1 FROM admin_trusted_devices WHERE user_id = ? AND token_hash = ? AND expires_at > ? LIMIT 1');
        $stmt->execute([$userId, hash('sha256', $token), time()]);
        return (bool)$stmt->fetchColumn();
    }

    public static function remember(PDO $pdo, int $userId, bool $secure): void {
        $token = bin2hex(random_bytes(32));
        $expires = time() + self::LIFETIME;
        $pdo->prepare('DELETE FROM admin_trusted_devices WHERE expires_at <= ?')->execute([time()]);
        $pdo->prepare('INSERT INTO admin_trusted_devices (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)')
            ->execute([$userId, hash('sha256', $token), $expires, time()]);
        setcookie(self::COOKIE, $token, [
            'expires' => $expires,
            'path' => '/api/auth',
            'secure' => $secure,
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
    }
}
