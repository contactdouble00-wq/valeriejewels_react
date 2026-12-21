<?php
/**
 * VALERIE JEWELS — Payment & Order Verification Endpoint
 * Returns verified order details, payment splits, and itemized receipt.
 * Automatically syncs with Razorpay REST API if order is pending.
 */

require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/utils/mailer.php';
require_once dirname(__DIR__) . '/utils/razorpay_reconcile.php';
require_once dirname(__DIR__) . '/config/database.php';

handleCors();

$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET' && $method !== 'POST') {
    ApiResponse::error('Method not allowed. Use GET or POST.', 405);
}

$input = $method === 'POST' ? (json_decode(file_get_contents('php://input'), true) ?: $_POST) : $_GET;

$orderNumber = trim($input['order_number'] ?? '');
$orderId     = !empty($input['order_id']) ? (int)$input['order_id'] : null;
$simulate    = !empty($input['simulate_success']);

if (empty($orderNumber) && empty($orderId)) {
    ApiResponse::error('order_number or order_id is required', 422);
}

try {
    $pdo = Database::getConnection();

    if (!empty($orderNumber)) {
        $stmt = $pdo->prepare("SELECT * FROM orders WHERE order_number = ? LIMIT 1");
        $stmt->execute([$orderNumber]);
    } else {
        $stmt = $pdo->prepare("SELECT * FROM orders WHERE id = ? LIMIT 1");
        $stmt->execute([$orderId]);
    }

    $order = $stmt->fetch();

    if (!$order) {
        ApiResponse::error('Order not found', 404);
    }

    $reconciled = reconcileOrderWithRazorpay($pdo, $order, [
        'razorpay_payment_id' => trim($input['razorpay_payment_id'] ?? ''),
        'razorpay_order_id'   => trim($input['razorpay_order_id'] ?? ''),
        'razorpay_signature'  => trim($input['razorpay_signature'] ?? ''),
    ]);

    if (!empty($reconciled['verified'])) {
        $order = $reconciled['order'];
    }
    // Sandbox simulation for test/mock mode
    elseif ($simulate && $order['order_status'] === 'pending') {
        $newPaymentStatus = 'paid';
        if ($order['payment_type'] === 'partial') {
            $newPaymentStatus = 'partial_paid';
        } elseif ($order['payment_type'] === 'cod') {
            $newPaymentStatus = 'pending';
        }

        $nowSql = Database::getDriver() === 'sqlite' ? "datetime('now')" : "NOW()";
        $upStmt = $pdo->prepare("
            UPDATE orders 
            SET payment_status = :ps,
                order_status = 'confirmed',
                fastrr_order_id = COALESCE(fastrr_order_id, :fid),
                updated_at = $nowSql
            WHERE id = :id
        ");
        $upStmt->execute([
            ':ps'  => $newPaymentStatus,
            ':fid' => 'FST-SBX-' . strtoupper(substr(md5(uniqid()), 0, 8)),
            ':id'  => $order['id'],
        ]);

        $stmt->execute(!empty($orderNumber) ? [$orderNumber] : [$orderId]);
        $order = $stmt->fetch();

        try {
            MailerService::sendOrderConfirmation((int)$order['id']);
        } catch (Throwable $e) {}

        // Meta Conversions API (CAPI): Server-side verified Purchase event
        try {
            require_once dirname(__DIR__) . '/utils/meta_capi.php';
            MetaCapiService::sendPurchaseEvent((int)$order['id']);
        } catch (Throwable $metaErr) {
            error_log('[Meta CAPI] Purchase dispatch error on verify: ' . $metaErr->getMessage());
        }

        try {
            require_once dirname(__DIR__) . '/shipping/DeliveryProviderFactory.php';
            $provider = DeliveryProviderFactory::getDefaultProvider();
            $provider->createShipment((int)$order['id']);
        } catch (Throwable $e) {
            error_log('[Fulfillment] Auto-sync error on simulate verify: ' . $e->getMessage());
        }
    }

    // Fetch order items
    $itemStmt = $pdo->prepare("
        SELECT 
            oi.id, oi.product_id, oi.variant_id, oi.product_name, oi.variant_title, oi.quantity, oi.unit_price, oi.total_price,
            COALESCE(
                (SELECT image_url FROM product_images WHERE product_id = oi.product_id AND is_primary = 1 AND image_url NOT LIKE '%.mp4%' AND image_url NOT LIKE '%.webm%' AND image_url NOT LIKE '%.mov%' AND image_url NOT LIKE '%video_%' AND image_url NOT LIKE '%photo-1630019852942%' LIMIT 1),
                (SELECT image_url FROM product_images WHERE product_id = oi.product_id AND image_url NOT LIKE '%.mp4%' AND image_url NOT LIKE '%.webm%' AND image_url NOT LIKE '%.mov%' AND image_url NOT LIKE '%video_%' AND image_url NOT LIKE '%photo-1630019852942%' ORDER BY display_order ASC, id ASC LIMIT 1),
                (SELECT pi2.image_url FROM product_images pi2 JOIN products p2 ON pi2.product_id = p2.id WHERE p2.name = oi.product_name AND pi2.is_primary = 1 AND pi2.image_url NOT LIKE '%.mp4%' AND pi2.image_url NOT LIKE '%.webm%' AND pi2.image_url NOT LIKE '%photo-1630019852942%' LIMIT 1),
                (SELECT pi2.image_url FROM product_images pi2 JOIN products p2 ON pi2.product_id = p2.id WHERE p2.name = oi.product_name AND pi2.image_url NOT LIKE '%.mp4%' AND pi2.image_url NOT LIKE '%.webm%' AND pi2.image_url NOT LIKE '%photo-1630019852942%' ORDER BY pi2.display_order ASC, pi2.id ASC LIMIT 1),
                (SELECT pi3.image_url FROM product_images pi3 JOIN products p3 ON pi3.product_id = p3.id WHERE (p3.sku = 'VJ-OXD-016' OR p3.name LIKE '%16 Pairs%') AND (oi.product_name LIKE '%16 Pairs%' OR oi.product_name LIKE '%Oxidized%') AND pi3.image_url NOT LIKE '%.mp4%' AND pi3.image_url NOT LIKE '%photo-1630019852942%' ORDER BY pi3.is_primary DESC, pi3.id ASC LIMIT 1)
            ) AS image_url
        FROM order_items oi
        WHERE oi.order_id = ?
        ORDER BY oi.id ASC
    ");
    $itemStmt->execute([$order['id']]);
    $items = $itemStmt->fetchAll();

    $response = [
        'order' => [
            'id'                     => (int)$order['id'],
            'order_number'           => $order['order_number'],
            'customer_name'          => $order['customer_name'],
            'customer_email'         => $order['customer_email'],
            'customer_phone'         => $order['customer_phone'],
            'shipping_address_line1' => $order['shipping_address_line1'],
            'shipping_address_line2' => $order['shipping_address_line2'],
            'city'                   => $order['city'],
            'state'                  => $order['state'],
            'pincode'                => $order['pincode'],
            'subtotal'               => (float)$order['subtotal'],
            'discount_amount'        => (float)$order['discount_amount'],
            'shipping_fee'           => (float)$order['shipping_fee'],
            'total_amount'           => (float)$order['total_amount'],
            'payment_type'           => $order['payment_type'],
            'payment_status'         => $order['payment_status'],
            'amount_paid_upfront'    => (float)$order['amount_paid_upfront'],
            'amount_due_on_delivery' => (float)$order['amount_due_on_delivery'],
            'order_status'           => $order['order_status'],
            'fastrr_order_id'        => $order['fastrr_order_id'],
            'fastrr_risk_tier'       => $order['fastrr_risk_tier'],
            'created_at'             => $order['created_at'],
        ],
        'items' => array_map(function($item) {
            return [
                'id'            => (int)$item['id'],
                'product_id'    => (int)$item['product_id'],
                'variant_id'    => $item['variant_id'] ? (int)$item['variant_id'] : null,
                'product_name'  => $item['product_name'],
                'variant_title' => $item['variant_title'],
                'quantity'      => (int)$item['quantity'],
                'unit_price'    => (float)$item['unit_price'],
                'total_price'   => (float)$item['total_price'],
                'image_url'     => $item['image_url'] ?? null,
            ];
        }, $items),
    ];

    ApiResponse::success($response, 'Order status retrieved');

} catch (Throwable $e) {
    ApiResponse::error('Order verification failed: ' . $e->getMessage(), 500);
}
