<?php
/** Timing for automatic recovery emails. Manual sends are deliberately unaffected. */
class RecoverySettings {
    public const DEFAULT_MINUTES = 360;
    public const MIN_MINUTES = 15;
    public const MAX_MINUTES = 10080;
    private const KEY = 'recovery_email_timing';

    public static function defaults(): array {
        return ['razorpay_delay_minutes' => self::DEFAULT_MINUTES, 'fastrr_delay_minutes' => self::DEFAULT_MINUTES];
    }

    public static function get(PDO $pdo): array {
        $stmt = $pdo->prepare('SELECT `value` FROM site_settings WHERE `key` = ? LIMIT 1');
        $stmt->execute([self::KEY]);
        $saved = json_decode((string)$stmt->fetchColumn(), true);
        if (!is_array($saved)) return self::defaults();
        $result = self::defaults();
        foreach ($result as $key => $default) {
            if (isset($saved[$key]) && filter_var($saved[$key], FILTER_VALIDATE_INT) !== false) {
                $result[$key] = max(self::MIN_MINUTES, min(self::MAX_MINUTES, (int)$saved[$key]));
            }
        }
        return $result;
    }

    public static function save(PDO $pdo, array $input): array {
        $settings = [];
        foreach (self::defaults() as $key => $default) {
            $minutes = filter_var($input[$key] ?? null, FILTER_VALIDATE_INT);
            if ($minutes === false || $minutes < self::MIN_MINUTES || $minutes > self::MAX_MINUTES) {
                throw new InvalidArgumentException("{$key} must be a whole number from 15 to 10080 minutes.");
            }
            $settings[$key] = (int)$minutes;
        }
        $encoded = json_encode($settings, JSON_THROW_ON_ERROR);
        if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite') {
            $stmt = $pdo->prepare('INSERT INTO site_settings (`key`, `value`) VALUES (?, ?) ON CONFLICT(`key`) DO UPDATE SET `value` = excluded.`value`');
        } else {
            $stmt = $pdo->prepare('INSERT INTO site_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)');
        }
        $stmt->execute([self::KEY, $encoded]);
        return $settings;
    }
}
