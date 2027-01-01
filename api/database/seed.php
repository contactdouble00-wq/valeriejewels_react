<?php
/**
 * VALERIE JEWELS — Database Seeder
 * Adds the starter admin, categories and coupons to a new database. Products are added in the admin.
 */

require_once dirname(__DIR__) . '/config/database.php';

try {
    $pdo = Database::getConnection();
    echo "Connected to MySQL successfully.\n";

    // 1. Seed Admin User
    echo "Seeding Admin user...\n";
    $adminEmail = trim((string)(getenv('VALERIE_ADMIN_EMAIL') ?: ''));
    $adminPassword = (string)(getenv('VALERIE_ADMIN_PASSWORD') ?: '');
    if (filter_var($adminEmail, FILTER_VALIDATE_EMAIL) && $adminPassword !== '') {
        $stmt = $pdo->prepare("
            INSERT INTO `users` (`name`, `email`, `phone`, `password_hash`, `role`, `is_blocked_rto`)
            VALUES (:name, :email, :phone, :hash, 'admin', 0)
            ON DUPLICATE KEY UPDATE `id` = `id`
        ");
        $stmt->execute([
            ':name' => 'Valerie Jewels Admin',
            ':email' => $adminEmail,
            ':phone' => '',
            ':hash' => password_hash($adminPassword, PASSWORD_BCRYPT),
        ]);
    } else {
        echo "Skipping admin seed: set VALERIE_ADMIN_EMAIL and VALERIE_ADMIN_PASSWORD for a new installation.\n";
    }

    // 2. Seed Customer Account
    $custPasswordHash = password_hash('Customer@123!', PASSWORD_BCRYPT);
    $stmt = $pdo->prepare("
        INSERT INTO `users` (`name`, `email`, `phone`, `password_hash`, `role`, `is_blocked_rto`)
        VALUES (:name, :email, :phone, :hash, 'customer', 0)
        ON DUPLICATE KEY UPDATE `name` = VALUES(`name`)
    ");
    $stmt->execute([
        ':name'  => 'Aanya Sharma',
        ':email' => 'aanya@example.com',
        ':phone' => '+91 98111 22233',
        ':hash'  => $custPasswordHash,
    ]);

    // 3. Seed Categories
    echo "Seeding Categories...\n";
    $categories = [
        ['name' => 'Jhumka Boxes', 'slug' => 'jhumka-boxes', 'desc' => 'Our viral 4 signature curated jhumka boxes designed for weddings, festivities, and daily wear.', 'order' => 1],
        ['name' => 'Necklaces', 'slug' => 'necklaces', 'desc' => 'Everyday statement pendants, chokers, and layered chains.', 'order' => 2],
        ['name' => 'Rings', 'slug' => 'rings', 'desc' => 'Stackable rings, solitaire bands, and statement signets.', 'order' => 3],
        ['name' => 'Earrings', 'slug' => 'earrings', 'desc' => 'Waterproof huggies, hoops, drops, and delicate studs.', 'order' => 4],
        ['name' => 'Bracelets', 'slug' => 'bracelets', 'desc' => 'Tennis bracelets, twisted bangles, and dainty link chains.', 'order' => 5],
        ['name' => 'Combos & Sets', 'slug' => 'combos', 'desc' => 'Curated jewelry bundles with exclusive savings up to 45%.', 'order' => 6],
    ];

    $catMap = [];
    $stmt = $pdo->prepare("
        INSERT INTO `categories` (`name`, `slug`, `description`, `display_order`, `is_active`)
        VALUES (:name, :slug, :desc, :order, 1)
        ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `description` = VALUES(`description`), `display_order` = VALUES(`display_order`)
    ");
    foreach ($categories as $cat) {
        $stmt->execute([
            ':name'  => $cat['name'],
            ':slug'  => $cat['slug'],
            ':desc'  => $cat['desc'],
            ':order' => $cat['order'],
        ]);
        $catMap[$cat['slug']] = $pdo->lastInsertId() ?: $pdo->query("SELECT id FROM categories WHERE slug = " . $pdo->quote($cat['slug']))->fetchColumn();
    }

    // 4. Seed Coupons
    echo "Seeding Coupons...\n";
    $coupons = [
        ['code' => 'VALERIE10', 'type' => 'percentage', 'val' => 10.00, 'min' => 499.00, 'max' => 300.00, 'limit' => 1000],
        ['code' => 'SPARKLE100', 'type' => 'fixed', 'val' => 100.00, 'min' => 999.00, 'max' => 100.00, 'limit' => 500],
        ['code' => 'FIRSTBUY', 'type' => 'percentage', 'val' => 15.00, 'min' => 599.00, 'max' => 250.00, 'limit' => 2000],
    ];
    $coupStmt = $pdo->prepare("
        INSERT INTO `coupons` (`code`, `discount_type`, `discount_value`, `min_order_amount`, `max_discount_amount`, `usage_limit`, `is_active`)
        VALUES (:code, :type, :val, :min, :max, :limit, 1)
        ON DUPLICATE KEY UPDATE `discount_value` = VALUES(`discount_value`), `min_order_amount` = VALUES(`min_order_amount`)
    ");
    foreach ($coupons as $c) {
        $coupStmt->execute([
            ':code'  => $c['code'],
            ':type'  => $c['type'],
            ':val'   => $c['val'],
            ':min'   => $c['min'],
            ':max'   => $c['max'],
            ':limit' => $c['limit'],
        ]);
    }

    // 5. Log Initial Activity
    $adminId = $pdo->query("SELECT id FROM users WHERE email = 'contact.valeriejewels@gmail.com'")->fetchColumn();
    $logStmt = $pdo->prepare("
        INSERT INTO `admin_activity_log` (`admin_id`, `action`, `target_entity`, `target_id`, `details`, `ip_address`)
        VALUES (?, 'system_seed', 'database', 'phase1', ?, '127.0.0.1')
    ");
    $logStmt->execute([
        $adminId ?: null,
        json_encode(['message' => 'Initial database seed completed for Phase 1']),
    ]);

    echo "Database seeding completed successfully!\n";

} catch (Throwable $e) {
    echo "Seeding Error: " . $e->getMessage() . "\n";
    exit(1);
}
