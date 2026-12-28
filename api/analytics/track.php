<?php
/**
 * VALERIE JEWELS — Lightweight Storefront Event Telemetry Ingestion
 * Records real anonymous storefront funnel events for Admin Analytics.
 */

require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/config/database.php';

handleCors();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    ApiResponse::error('Method not allowed', 405);
}

try {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    if (!is_array($data) || empty($data['event_name'])) {
        ApiResponse::error('Invalid telemetry payload', 400);
    }

    $pdo = Database::getConnection();
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);

    if ($driver === 'sqlite') {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS storefront_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                event_name TEXT NOT NULL,
                description TEXT,
                value REAL DEFAULT 0,
                device TEXT,
                source TEXT,
                page_path TEXT,
                created_at DATETIME NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_storefront_events_created ON storefront_events(created_at);
            CREATE INDEX IF NOT EXISTS idx_storefront_events_session ON storefront_events(session_id);
        ");
    } else {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS `storefront_events` (
                `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                `session_id` VARCHAR(64) NOT NULL,
                `event_name` VARCHAR(64) NOT NULL,
                `description` VARCHAR(255) DEFAULT NULL,
                `value` DECIMAL(10,2) DEFAULT 0,
                `device` VARCHAR(64) DEFAULT NULL,
                `source` VARCHAR(64) DEFAULT NULL,
                `page_path` VARCHAR(255) DEFAULT NULL,
                `created_at` DATETIME NOT NULL,
                INDEX `idx_storefront_events_created` (`created_at`),
                INDEX `idx_storefront_events_session` (`session_id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        ");
    }

    $allowed = ['page_view', 'view_item', 'add_to_cart', 'begin_checkout', 'purchase', 'contact_concierge'];
    $eventName = substr(trim((string)$data['event_name']), 0, 64);
    if (!in_array($eventName, $allowed, true)) {
        $eventName = 'page_view';
    }

    $sessionId = substr(preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($data['session_id'] ?? '')), 0, 64);
    if ($sessionId === '') {
        $sessionId = 'anon_' . substr(md5($_SERVER['REMOTE_ADDR'] ?? '0'), 0, 12);
    }

    $stmt = $pdo->prepare("
        INSERT INTO storefront_events (session_id, event_name, description, value, device, source, page_path, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        $sessionId,
        $eventName,
        substr(trim((string)($data['description'] ?? $eventName)), 0, 255),
        is_numeric($data['value'] ?? null) ? (float)$data['value'] : 0,
        substr(trim((string)($data['device'] ?? 'Unknown')), 0, 64),
        substr(trim((string)($data['source'] ?? 'Direct Traffic')), 0, 64),
        substr(trim((string)($data['page_path'] ?? '/')), 0, 255),
        date('Y-m-d H:i:s'),
    ]);

    ApiResponse::success(['recorded' => true], 'Event recorded');
} catch (Throwable $e) {
    ApiResponse::error('Telemetry error: ' . $e->getMessage(), 500);
}
