<?php
/**
 * VALERIE JEWELS — Payment, Fastrr & SMS Settings Endpoint
 * Supports GET (public checkout settings / admin credentials) and POST (admin update)
 */

require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/config/database.php';

handleCors();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$defaultSettings = [
    'gateway_mode'          => 'live', // 'sandbox' | 'live'
    'checkout_engine'       => 'razorpay_direct', // 'razorpay_direct' (native Valerie checkout with direct Razorpay & Fast2SMS) | 'shiprocket_fastrr'
    'fastrr_app_id'         => getenv('FASTRR_APP_ID') ?: '',
    'fastrr_secret_key'     => getenv('FASTRR_SECRET_KEY') ?: '',
    'fastrr_webhook_secret' => getenv('FASTRR_WEBHOOK_SECRET') ?: '',
    'razorpay_key_id'       => getenv('RAZORPAY_KEY_ID') ?: '',
    'razorpay_key_secret'   => getenv('RAZORPAY_KEY_SECRET') ?: '',
    'sms_provider'          => 'fast2sms', // 'fast2sms' | 'fastrr' | 'twofactor' | 'twilio' | 'sandbox'
    'fast2sms_api_key'      => '',
    'fast2sms_otp_id'       => getenv('FAST2SMS_OTP_ID') ?: '',
    'twofactor_api_key'     => '',
    'gift_wrap_enabled' => true,
    'gift_wrap_price' => 249,
    'prepaid_discount'      => 50,
    'prepaid_gift_title'    => 'Assured Gift Worth ₹399',
    'prepaid_gift_subtitle' => 'Included complimentary with all prepaid orders',
    'online_payment_enabled'=> true,
    'partial_cod_enabled'   => true,
    'partial_advance'       => 49,
    'cod_fee'               => 0,
    'cod_available'         => false,
    'shiprocket_email'           => getenv('SHIPROCKET_EMAIL') ?: 'yashpatel6855+api@gmail.com',
    'shiprocket_password'        => getenv('SHIPROCKET_PASSWORD') ?: '',
    'shiprocket_pickup_location' => getenv('SHIPROCKET_PICKUP_LOCATION') ?: 'Primary',
    'shiprocket_auto_sync'       => true,
    'default_delivery_provider'  => getenv('DEFAULT_DELIVERY_PROVIDER') ?: 'shiprocket',
    'justshyp_base_url'          => getenv('JUSTSHYP_BASE_URL') ?: ($_ENV['JUSTSHYP_BASE_URL'] ?? 'https://backend.justshyp.com'),
    'justshyp_access_token'      => getenv('JUSTSHYP_ACCESS_TOKEN') ?: ($_ENV['JUSTSHYP_ACCESS_TOKEN'] ?? (getenv('JUSTSHYP_ACCESS_TOKEN') ?: '')),
    'justshyp_email'             => getenv('JUSTSHYP_EMAIL') ?: ($_ENV['JUSTSHYP_EMAIL'] ?? ''),
    'justshyp_password'          => getenv('JUSTSHYP_PASSWORD') ?: ($_ENV['JUSTSHYP_PASSWORD'] ?? ''),
    'justshyp_warehouse_id'      => getenv('JUSTSHYP_WAREHOUSE_ID') ?: ($_ENV['JUSTSHYP_WAREHOUSE_ID'] ?? '166'),
    'justshyp_auto_sync'         => true,
    'checkout_banner_text'  => '🎁 Prepaid Orders = ₹50 OFF + Free Luxury Gift + ⚡ Priority Shipping',
    'exit_intent_enabled'   => true,
    'exit_intent_title'     => 'Wait! Are you sure you want to exit?',
    'exit_intent_message'   => 'High-demand handcrafted pieces in your bag might sell out before your next visit.',
    'testimonial_quote'     => '',
    'testimonial_author'    => 'Ananya Sharma, Verified Buyer • New Delhi',
];

try {
    $pdo = Database::getConnection();

    // Ensure site_settings and checkout_otps tables exist
    if (Database::getDriver() === 'sqlite') {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS site_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS checkout_otps (
                phone TEXT PRIMARY KEY,
                otp_code TEXT NOT NULL,
                attempts INTEGER DEFAULT 0,
                is_verified INTEGER DEFAULT 0,
                expires_at INTEGER NOT NULL,
                created_at INTEGER NOT NULL
            );
        ");
    } else {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS `site_settings` (
                `key` VARCHAR(100) NOT NULL PRIMARY KEY,
                `value` LONGTEXT NOT NULL,
                `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            CREATE TABLE IF NOT EXISTS `checkout_otps` (
                `phone` VARCHAR(20) NOT NULL PRIMARY KEY,
                `otp_code` VARCHAR(10) NOT NULL,
                `attempts` INT DEFAULT 0,
                `is_verified` TINYINT DEFAULT 0,
                `expires_at` BIGINT NOT NULL,
                `created_at` BIGINT NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        ");
    }

    if ($method === 'GET') {
        if (isset($_GET['action']) && $_GET['action'] === 'test_shiprocket') {
            require_once dirname(__DIR__) . '/utils/admin_auth.php';
            AdminAuth::authenticate(['admin', 'staff']);
            require_once dirname(__DIR__) . '/shipping/shiprocket.php';

            $email = isset($_GET['email']) && trim($_GET['email']) !== '' ? trim($_GET['email']) : null;
            $password = isset($_GET['password']) && trim($_GET['password']) !== '' ? trim($_GET['password']) : null;

            $result = ShiprocketService::testConnection($email, $password);
            ApiResponse::success($result);
            return;
        }

        if (isset($_GET['action']) && $_GET['action'] === 'test_justshyp') {
            require_once dirname(__DIR__) . '/utils/admin_auth.php';
            AdminAuth::authenticate(['admin', 'staff']);
            require_once dirname(__DIR__) . '/shipping/providers/JustShypProvider.php';

            $token = isset($_GET['access_token']) && trim($_GET['access_token']) !== '' ? trim($_GET['access_token']) : null;
            $email = isset($_GET['email']) && trim($_GET['email']) !== '' ? trim($_GET['email']) : null;
            $password = isset($_GET['password']) && trim($_GET['password']) !== '' ? trim($_GET['password']) : null;

            $provider = new JustShypProvider();
            $result = $provider->testConnection([
                'access_token' => $token,
                'email'        => $email,
                'password'     => $password,
            ]);
            ApiResponse::success($result);
            return;
        }

        if (isset($_GET['action']) && $_GET['action'] === 'test_fastrr') {
            require_once dirname(__DIR__) . '/utils/admin_auth.php';
            AdminAuth::authenticate(['admin', 'staff']);
            require_once dirname(__DIR__) . '/fastrr/service.php';
            $config = require dirname(__DIR__) . '/config/config.php';
            $saved = FastrrCheckout::settings($pdo);
            $appId = trim($_GET['app_id'] ?? '') ?: trim($saved['fastrr_app_id'] ?? '');
            $secretKey = trim($_GET['secret_key'] ?? '') ?: trim($saved['fastrr_secret_key'] ?? '');
            $webhookSecret = trim($_GET['webhook_secret'] ?? '') ?: trim($saved['fastrr_webhook_secret'] ?? '');

            if ($appId === '' || $secretKey === '') {
                ApiResponse::success(['success' => false, 'message' => 'Fastrr App ID or Secret Key is missing.']);
                return;
            }
            $baseUrl = rtrim($config['app']['url'] ?? 'https://valeriejewels.in', '/');
            $probe = [
                'cart_data' => [
                    'items' => [['variant_id' => '3', 'quantity' => 1, 'catalog_data' => ['price' => 999, 'name' => 'Valerie Diagnostic Probe', 'image_url' => $baseUrl . '/logo.png']]],
                    'mobile_app' => false,
                ],
                'redirect_url' => $baseUrl . '/',
                'timestamp' => gmdate('Y-m-d\TH:i:s\Z'),
            ];
            $json = json_encode($probe, JSON_UNESCAPED_SLASHES);
            $ch = curl_init('https://checkout-api.shiprocket.com/api/v1/access-token/checkout');
            curl_setopt_array($ch, [
                CURLOPT_POST => true, CURLOPT_POSTFIELDS => $json, CURLOPT_RETURNTRANSFER => true,
                CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 12,
                CURLOPT_SSL_VERIFYPEER => ($config['app']['env'] ?? 'production') === 'production',
                CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'X-Api-Key: ' . $appId, 'X-Api-HMAC-SHA256: ' . base64_encode(hash_hmac('sha256', $json, $secretKey, true))],
            ]);
            $resp = curl_exec($ch); $http = curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch);
            curl_close($ch);
            $dec = is_string($resp) ? json_decode($resp, true) : null;
            $ok = ($http === 200 && !empty($dec['ok']) && !empty($dec['result']['token']));
            ApiResponse::success([
                'success' => $ok,
                'has_webhook_secret' => $webhookSecret !== '',
                'webhook_url' => $baseUrl . '/api/fastrr/webhook.php',
                'message' => $ok
                    ? ($webhookSecret !== '' ? 'Fastrr API credentials verified (HTTP 200) and webhook secret is configured.' : 'Fastrr API credentials verified (HTTP 200), but Fastrr Webhook Secret is empty.')
                    : ($dec['error']['message'] ?? $dec['message'] ?? ($err ?: "Fastrr API returned HTTP {$http}.")),
            ]);
            return;
        }

        $stmt = $pdo->prepare("SELECT `value` FROM `site_settings` WHERE `key` = 'payment_settings' LIMIT 1");
        $stmt->execute();
        $raw = $stmt->fetchColumn();

        $settings = $defaultSettings;
        if ($raw) {
            $saved = json_decode($raw, true);
            if (is_array($saved)) {
                $settings = array_merge($defaultSettings, $saved);
            }
        }

        if (empty($settings['razorpay_key_id'])) {
            $settings['razorpay_key_id'] = (getenv('RAZORPAY_KEY_ID') ?: '');
        }
        if (empty($settings['razorpay_key_secret'])) {
            $settings['razorpay_key_secret'] = (getenv('RAZORPAY_KEY_SECRET') ?: '');
        }
        if (empty($settings['fastrr_app_id'])) {
            $settings['fastrr_app_id'] = getenv('FASTRR_APP_ID') ?: '';
        }
        if (empty($settings['fastrr_secret_key'])) {
            $settings['fastrr_secret_key'] = getenv('FASTRR_SECRET_KEY') ?: '';
        }
        if (empty($settings['fastrr_webhook_secret'])) {
            $settings['fastrr_webhook_secret'] = getenv('FASTRR_WEBHOOK_SECRET') ?: '';
        }
        if (empty($settings['justshyp_warehouse_id'])) {
            $settings['justshyp_warehouse_id'] = getenv('JUSTSHYP_WAREHOUSE_ID') ?: '166';
        }
        if (empty($settings['justshyp_access_token'])) {
            $settings['justshyp_access_token'] = getenv('JUSTSHYP_ACCESS_TOKEN') ?: '';
        }

        // Check if admin token is present in Authorization header, Apache headers, X-Admin-Token, or query param
        $isAdmin = false;
        $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if (empty($authHeader) && function_exists('apache_request_headers')) {
            $h = apache_request_headers();
            $authHeader = $h['Authorization'] ?? ($h['authorization'] ?? '');
        }
        if (empty($authHeader) && !empty($_SERVER['HTTP_X_ADMIN_TOKEN'])) {
            $authHeader = 'Bearer ' . trim($_SERVER['HTTP_X_ADMIN_TOKEN']);
        }
        if (empty($authHeader) && !empty($_GET['token'])) {
            $authHeader = 'Bearer ' . trim($_GET['token']);
        }

        if (preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
            require_once dirname(__DIR__) . '/utils/jwt.php';
            $configFile = dirname(__DIR__) . '/config/config.php';
            $config = file_exists($configFile) ? require $configFile : require dirname(__DIR__) . '/config/config.sample.php';
            $jwtSecret = $config['jwt']['secret'] ?? 'valerie_default_secret_key_2026';
            try {
                $payload = JWT::decode(trim($matches[1]), $jwtSecret);
                if ($payload && in_array($payload['role'] ?? '', ['admin', 'staff'])) {
                    $isAdmin = true;
                }
            } catch (Throwable $e) {}
        }

        // Public checkout receives presentation and payment controls only, never provider credentials.
        if (!$isAdmin) {
            $settings = array_intersect_key($settings, array_flip([
                'gift_wrap_enabled', 'gift_wrap_price', 'gateway_mode', 'checkout_engine', 'razorpay_key_id', 'prepaid_discount',
                'prepaid_gift_title', 'prepaid_gift_subtitle', 'online_payment_enabled',
                'partial_cod_enabled', 'partial_advance', 'cod_fee', 'cod_available',
                'checkout_banner_text', 'exit_intent_enabled', 'exit_intent_title',
                'exit_intent_message', 'testimonial_quote', 'testimonial_author'
            ]));
        }

        ApiResponse::success($settings);
    }

    if ($method === 'POST') {
        require_once dirname(__DIR__) . '/utils/admin_auth.php';
        $adminUser = AdminAuth::authenticate(['admin']);

        $rawInput = trim(file_get_contents('php://input'));
        $data = json_decode($rawInput, true) ?: $_POST;

        if (!is_array($data)) {
            ApiResponse::error('Invalid settings payload', 400);
        }

        // Fetch current settings to preserve secrets if left blank
        $stmt = $pdo->prepare("SELECT `value` FROM `site_settings` WHERE `key` = 'payment_settings' LIMIT 1");
        $stmt->execute();
        $raw = $stmt->fetchColumn();
        $current = $defaultSettings;
        if ($raw) {
            $saved = json_decode($raw, true);
            if (is_array($saved)) $current = array_merge($defaultSettings, $saved);
        }

        $merged = array_merge($current, [
            'gateway_mode'          => in_array($data['gateway_mode'] ?? '', ['sandbox', 'live']) ? $data['gateway_mode'] : $current['gateway_mode'],
            'checkout_engine'       => in_array($data['checkout_engine'] ?? '', ['shiprocket_fastrr', 'razorpay_direct']) ? $data['checkout_engine'] : ($current['checkout_engine'] ?? 'razorpay_direct'),
            'fastrr_app_id'         => isset($data['fastrr_app_id']) ? trim($data['fastrr_app_id']) : ($current['fastrr_app_id'] ?? ''),
            'fastrr_secret_key'     => !empty($data['fastrr_secret_key']) ? trim($data['fastrr_secret_key']) : ($current['fastrr_secret_key'] ?? ''),
            'fastrr_webhook_secret' => !empty($data['fastrr_webhook_secret']) ? trim($data['fastrr_webhook_secret']) : ($current['fastrr_webhook_secret'] ?? ''),
            'razorpay_key_id'       => isset($data['razorpay_key_id']) ? trim($data['razorpay_key_id']) : ($current['razorpay_key_id'] ?? ''),
            'razorpay_key_secret'   => !empty($data['razorpay_key_secret']) ? trim($data['razorpay_key_secret']) : ($current['razorpay_key_secret'] ?? ''),
            'sms_provider'          => in_array($data['sms_provider'] ?? '', ['fastrr', 'fast2sms', 'twofactor', 'twilio', 'sandbox']) ? $data['sms_provider'] : ($current['sms_provider'] ?? 'fast2sms'),
            'fast2sms_api_key'      => !empty($data['fast2sms_api_key']) ? trim($data['fast2sms_api_key']) : ($current['fast2sms_api_key'] ?? ''),
            'fast2sms_otp_id'       => isset($data['fast2sms_otp_id']) ? trim($data['fast2sms_otp_id']) : ($current['fast2sms_otp_id'] ?? ''),
            'twofactor_api_key'     => !empty($data['twofactor_api_key']) ? trim($data['twofactor_api_key']) : ($current['twofactor_api_key'] ?? ''),
            'gift_wrap_enabled' => (bool)($data['gift_wrap_enabled'] ?? $current['gift_wrap_enabled'] ?? true),
            'gift_wrap_price' => round(max(0, min(10000, (float)($data['gift_wrap_price'] ?? $current['gift_wrap_price'] ?? 249))), 2),
            'prepaid_discount'      => max(0, (float)($data['prepaid_discount'] ?? $current['prepaid_discount'])),
            'prepaid_gift_title'    => trim($data['prepaid_gift_title'] ?? $current['prepaid_gift_title']),
            'prepaid_gift_subtitle' => trim($data['prepaid_gift_subtitle'] ?? $current['prepaid_gift_subtitle']),
            'online_payment_enabled'=> isset($data['online_payment_enabled']) ? (bool)$data['online_payment_enabled'] : ($current['online_payment_enabled'] ?? true),
            'partial_cod_enabled'   => isset($data['partial_cod_enabled']) ? (bool)$data['partial_cod_enabled'] : $current['partial_cod_enabled'],
            'partial_advance'       => max(0, (float)($data['partial_advance'] ?? $current['partial_advance'])),
            'cod_fee'               => max(0, (float)($data['cod_fee'] ?? $current['cod_fee'])),
            'cod_available'         => isset($data['cod_available']) ? (bool)$data['cod_available'] : $current['cod_available'],
            'shiprocket_email'           => isset($data['shiprocket_email']) ? trim($data['shiprocket_email']) : ($current['shiprocket_email'] ?? ''),
            'shiprocket_password'        => !empty($data['shiprocket_password']) ? trim($data['shiprocket_password']) : ($current['shiprocket_password'] ?? ''),
            'shiprocket_pickup_location' => isset($data['shiprocket_pickup_location']) ? trim($data['shiprocket_pickup_location']) : ($current['shiprocket_pickup_location'] ?? 'Primary'),
            'shiprocket_auto_sync'       => isset($data['shiprocket_auto_sync']) ? (bool)$data['shiprocket_auto_sync'] : ($current['shiprocket_auto_sync'] ?? true),
            'default_delivery_provider'  => in_array($data['default_delivery_provider'] ?? '', ['shiprocket', 'justshyp']) ? $data['default_delivery_provider'] : ($current['default_delivery_provider'] ?? 'shiprocket'),
            'justshyp_base_url'          => !empty($data['justshyp_base_url']) ? trim($data['justshyp_base_url']) : ($current['justshyp_base_url'] ?? 'https://backend.justshyp.com'),
            'justshyp_access_token'      => !empty($data['justshyp_access_token']) ? trim($data['justshyp_access_token']) : (!empty($current['justshyp_access_token']) ? $current['justshyp_access_token'] : (getenv('JUSTSHYP_ACCESS_TOKEN') ?: '')),
            'justshyp_email'             => isset($data['justshyp_email']) ? trim($data['justshyp_email']) : ($current['justshyp_email'] ?? ''),
            'justshyp_password'          => !empty($data['justshyp_password']) ? trim($data['justshyp_password']) : ($current['justshyp_password'] ?? ''),
            'justshyp_warehouse_id'      => isset($data['justshyp_warehouse_id']) && trim($data['justshyp_warehouse_id']) !== '' ? trim($data['justshyp_warehouse_id']) : ($current['justshyp_warehouse_id'] ?? '166'),
            'justshyp_auto_sync'         => isset($data['justshyp_auto_sync']) ? (bool)$data['justshyp_auto_sync'] : ($current['justshyp_auto_sync'] ?? true),
            'checkout_banner_text'  => trim($data['checkout_banner_text'] ?? $current['checkout_banner_text']),
            'exit_intent_enabled'   => isset($data['exit_intent_enabled']) ? (bool)$data['exit_intent_enabled'] : $current['exit_intent_enabled'],
            'exit_intent_title'     => trim($data['exit_intent_title'] ?? $current['exit_intent_title']),
            'exit_intent_message'   => trim($data['exit_intent_message'] ?? $current['exit_intent_message']),
            'testimonial_quote'     => trim($data['testimonial_quote'] ?? $current['testimonial_quote']),
            'testimonial_author'    => trim($data['testimonial_author'] ?? $current['testimonial_author']),
        ]);

        if ($merged['checkout_engine'] === 'shiprocket_fastrr') {
            foreach (['fastrr_app_id' => 'FASTRR_APP_ID', 'fastrr_secret_key' => 'FASTRR_SECRET_KEY', 'fastrr_webhook_secret' => 'FASTRR_WEBHOOK_SECRET'] as $key => $env) {
                if (trim((string)(getenv($env) ?: ($merged[$key] ?? ''))) === '') {
                    ApiResponse::error('Configure Fastrr credentials and the webhook secret before enabling hosted checkout.', 422);
                }
            }
        }

        $saveStmt = $pdo->prepare("
            REPLACE INTO `site_settings` (`key`, `value`)
            VALUES ('payment_settings', :val)
        ");
        $saveStmt->execute([':val' => json_encode($merged, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]);

        if (!empty($data['shiprocket_password']) || isset($data['shiprocket_email'])) {
            try {
                $pdo->exec("DELETE FROM `site_settings` WHERE `key` = 'shiprocket_token_cache'");
            } catch (Throwable $e) {}
        }

        try {
            require_once dirname(__DIR__) . '/shipping/providers/JustShypProvider.php';
            JustShypProvider::clearSettingsCache();
        } catch (Throwable $e) {}

        // Log admin activity
        try {
            $logStmt = $pdo->prepare("
                INSERT INTO `admin_activity_log` (`admin_id`, `admin_name`, `action`, `entity_type`, `entity_id`, `details`, `ip_address`)
                VALUES (:aid, :aname, 'update', 'payment_settings', 'fastrr', :details, :ip)
            ");
            $logStmt->execute([
                ':aid'     => $adminUser['id'] ?? null,
                ':aname'   => $adminUser['name'] ?? 'Admin',
                ':details' => json_encode(['mode' => $merged['gateway_mode'], 'sms_provider' => $merged['sms_provider']]),
                ':ip'      => $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1',
            ]);
        } catch (Exception $e) {
            // Non-fatal
        }

        ApiResponse::success($merged, 'Payment, Fastrr & SMS settings updated successfully');
    }

    ApiResponse::error('Method not allowed', 405);

} catch (Exception $e) {
    ApiResponse::error('Database error: ' . $e->getMessage(), 500);
}
