<?php
/**
 * VALERIE JEWELS — Admin Real-Time Analytics & Funnel Telemetry Endpoint
 * Queries actual storefront_events and orders tables (no hardcoded/simulated numbers).
 */

require_once dirname(__DIR__) . '/utils/admin_auth.php';
require_once dirname(__DIR__) . '/utils/dashboard_metrics.php';

$adminUser = AdminAuth::authenticate(['admin', 'staff']);
$pdo = Database::getConnection();

try {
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
                `created_at` DATETIME NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        ");
    }

    $now = time();
    $fiveMinsAgo = date('Y-m-d H:i:s', $now - 300);
    $todayStart = date('Y-m-d 00:00:00', $now);
    $yesterdayStart = date('Y-m-d 00:00:00', $now - 86400);
    $yesterdaySameTime = date('Y-m-d H:i:s', $now - 86400);

    // 1. Active shoppers in the last 5 minutes
    $activeStmt = $pdo->prepare("SELECT COUNT(DISTINCT session_id) FROM storefront_events WHERE created_at >= ?");
    $activeStmt->execute([$fiveMinsAgo]);
    $activeShoppers = (int)$activeStmt->fetchColumn();

    // 2. Funnel activity today vs yesterday (same window)
    $todayTotalStmt = $pdo->prepare("SELECT COUNT(*) FROM storefront_events WHERE created_at >= ?");
    $todayTotalStmt->execute([$todayStart]);
    $todayEventsCount = (int)$todayTotalStmt->fetchColumn();

    $yestTotalStmt = $pdo->prepare("SELECT COUNT(*) FROM storefront_events WHERE created_at >= ? AND created_at < ?");
    $yestTotalStmt->execute([$yesterdayStart, $yesterdaySameTime]);
    $yesterdayEventsCount = (int)$yestTotalStmt->fetchColumn();

    $activityDeltaPct = $yesterdayEventsCount > 0
        ? round((($todayEventsCount - $yesterdayEventsCount) / $yesterdayEventsCount) * 100, 1)
        : null;

    // 3. Funnel breakdown today
    $funnelStmt = $pdo->prepare("
        SELECT event_name, COUNT(*) AS cnt
        FROM storefront_events
        WHERE created_at >= ?
        GROUP BY event_name
    ");
    $funnelStmt->execute([$todayStart]);
    $funnelMap = [];
    foreach ($funnelStmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $funnelMap[$row['event_name']] = (int)$row['cnt'];
    }

    // Cross-check real processed orders today from orders table
    $processed = dashboardConditions()['processed'];
    $ordTodayStmt = $pdo->prepare("SELECT COUNT(*) FROM orders o WHERE $processed AND o.created_at >= ?");
    $ordTodayStmt->execute([$todayStart]);
    $ordersToday = (int)$ordTodayStmt->fetchColumn();

    $visits = $funnelMap['page_view'] ?? 0;
    $views = $funnelMap['view_item'] ?? 0;
    $carts = $funnelMap['add_to_cart'] ?? 0;
    $checkouts = $funnelMap['begin_checkout'] ?? 0;
    $purchases = max($funnelMap['purchase'] ?? 0, $ordersToday);

    // 4. Acquisition channels today (by distinct sessions)
    $chanStmt = $pdo->prepare("
        SELECT COALESCE(NULLIF(source, ''), 'Direct Traffic') AS source, COUNT(DISTINCT session_id) AS sessions
        FROM storefront_events
        WHERE created_at >= ?
        GROUP BY COALESCE(NULLIF(source, ''), 'Direct Traffic')
        ORDER BY sessions DESC
    ");
    $chanStmt->execute([$todayStart]);
    $channelsRaw = $chanStmt->fetchAll(PDO::FETCH_ASSOC);
    $totalSessions = array_sum(array_map(fn($r) => (int)$r['sessions'], $channelsRaw));

    $channels = array_map(function ($r) use ($totalSessions) {
        $sessions = (int)$r['sessions'];
        $share = $totalSessions > 0 ? round(($sessions / $totalSessions) * 100, 1) : 0;
        return [
            'channel' => $r['source'],
            'sessions' => $sessions,
            'share' => $share,
        ];
    }, $channelsRaw);

    // 5. Recent live events (latest 40)
    $recentStmt = $pdo->query("
        SELECT id, session_id, event_name, description, value, device, source, page_path, created_at
        FROM storefront_events
        ORDER BY id DESC
        LIMIT 40
    ");
    $recentEvents = $recentStmt->fetchAll(PDO::FETCH_ASSOC);

    ApiResponse::success([
        'active_shoppers' => $activeShoppers,
        'today_events_count' => $todayEventsCount,
        'activity_delta_pct' => $activityDeltaPct,
        'total_sessions_today' => $totalSessions,
        'orders_today' => $ordersToday,
        'funnel' => [
            'page_view' => $visits,
            'view_item' => $views,
            'add_to_cart' => $carts,
            'begin_checkout' => $checkouts,
            'purchase' => $purchases,
        ],
        'channels' => $channels,
        'recent_events' => $recentEvents,
    ], 'Real-time analytics telemetry loaded');
} catch (Throwable $e) {
    ApiResponse::error('Failed to load analytics: ' . $e->getMessage(), 500);
}
