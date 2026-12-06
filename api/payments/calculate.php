<?php
/**
 * VALERIE JEWELS — Server-Side Price & Payment Split Recalculation
 * CRITICAL SECURITY: Never trusts client-submitted prices. 
 * Recomputes all totals directly from canonical MySQL database records.
 */

require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/config/database.php';

handleCors();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    ApiResponse::error('Method not allowed. Use POST.', 405);
}

$input = json_decode(file_get_contents('php://input'), true) ?: $_POST;

$items      = $input['items'] ?? [];
$couponCode = strtoupper(trim($input['coupon_code'] ?? ''));

if (empty($items) || !is_array($items)) {
    ApiResponse::error('Cart items are required for checkout calculation', 422);
}

try {
    $pdo = Database::getConnection();

    $recalculatedItems = [];
    $subtotal = 0.0;
    $totalMrp = 0.0;

    $prodStmt = $pdo->prepare("SELECT id, name, slug, price, mrp, is_active FROM products WHERE id = ? LIMIT 1");
    $varStmt  = $pdo->prepare("SELECT id, title, price, mrp, is_active FROM product_variants WHERE id = ? AND product_id = ? LIMIT 1");
    $bndlStmt = $pdo->prepare("SELECT id, title, slug, bundle_price, compare_price, is_active FROM bundles WHERE id = ? LIMIT 1");

    foreach ($items as $item) {
        $quantity = max(1, (int)($item['quantity'] ?? 1));

        if (!empty($item['isBundle'])) {
            // Bundle / Combo Item
            $bundleId = (int)($item['bundleId'] ?? $item['id'] ?? 0);
            $bndlStmt->execute([$bundleId]);
            $bndl = $bndlStmt->fetch();

            if (!$bndl || !$bndl['is_active']) {
                continue;
            }

            $price = (float)$bndl['bundle_price'];
            $mrp   = (float)$bndl['compare_price'];
            $lineTotal = $price * $quantity;
            $lineMrp   = $mrp * $quantity;

            $subtotal += $lineTotal;
            $totalMrp += $lineMrp;

            $recalculatedItems[] = [
                'type'       => 'bundle',
                'id'         => $bndl['id'],
                'name'       => $bndl['title'],
                'price'      => $price,
                'mrp'        => $mrp,
                'quantity'   => $quantity,
                'line_total' => $lineTotal,
            ];
        } else {
            // Regular Product Item
            $productId = (int)($item['productId'] ?? $item['id'] ?? 0);
            $variantId = !empty($item['variantId']) ? (int)$item['variantId'] : null;

            $prodStmt->execute([$productId]);
            $prod = $prodStmt->fetch();

            if (!$prod || !$prod['is_active']) {
                continue;
            }

            $price = (float)$prod['price'];
            $mrp   = (float)($prod['mrp'] ?: $prod['price']);
            $variantTitle = null;

            if ($variantId) {
                $varStmt->execute([$variantId, $productId]);
                $variant = $varStmt->fetch();
                if ($variant && $variant['is_active']) {
                    $variantTitle = $variant['title'];
                    if ($variant['price'] !== null) $price = (float)$variant['price'];
                    if ($variant['mrp'] !== null)   $mrp   = (float)$variant['mrp'];
                }
            }

            $lineTotal = $price * $quantity;
            $lineMrp   = $mrp * $quantity;

            $subtotal += $lineTotal;
            $totalMrp += $lineMrp;

            $recalculatedItems[] = [
                'gift_wrap' => !empty($item['gift_wrap']),
                'type'          => 'product',
                'id'            => $prod['id'],
                'variant_id'    => $variantId,
                'name'          => $prod['name'],
                'variant_title' => $variantTitle,
                'price'         => $price,
                'mrp'           => $mrp,
                'quantity'      => $quantity,
                'line_total'    => $lineTotal,
            ];
        }
    }

    if (empty($recalculatedItems)) {
        ApiResponse::error('No valid active products in cart', 400);
    }

    // Coupon discount logic
    $discountAmount = 0.0;
    $appliedCoupon  = null;
    $couponError    = null;

    if (!empty($couponCode)) {
        $coupStmt = $pdo->prepare("
            SELECT * FROM coupons 
            WHERE UPPER(code) = UPPER(:code)
            LIMIT 1
        ");
        $coupStmt->execute([':code' => $couponCode]);
        $coupon = $coupStmt->fetch(PDO::FETCH_ASSOC);

        if (!$coupon) {
            $couponError = "Coupon '{$couponCode}' is invalid.";
        } elseif (!(int)$coupon['is_active']) {
            $couponError = "Coupon '{$coupon['code']}' is no longer active.";
        } elseif ($coupon['usage_limit'] !== null && (int)$coupon['usage_limit'] > 0 && (int)$coupon['used_count'] >= (int)$coupon['usage_limit']) {
            $couponError = "Coupon '{$coupon['code']}' usage limit has been reached.";
        } elseif ($subtotal < (float)$coupon['min_order_amount']) {
            $minOrder = (float)$coupon['min_order_amount'];
            $shortfall = ceil($minOrder - $subtotal);
            $couponError = "Add ₹{$shortfall} more to use '{$coupon['code']}' (Min order ₹" . number_format($minOrder, 0) . ").";
        } else {
            $discVal = (float)$coupon['discount_value'];
            if ($coupon['discount_type'] === 'percentage') {
                $discountAmount = ($subtotal * $discVal) / 100.0;
                if ($coupon['max_discount_amount'] !== null && (float)$coupon['max_discount_amount'] > 0) {
                    $discountAmount = min($discountAmount, (float)$coupon['max_discount_amount']);
                }
            } else {
                // Fixed discount
                $discountAmount = $discVal;
                if ($coupon['max_discount_amount'] !== null && (float)$coupon['max_discount_amount'] > 0) {
                    $discountAmount = min($discountAmount, (float)$coupon['max_discount_amount']);
                }
            }
            $discountAmount = min($discountAmount, $subtotal);
            $discountAmount = round($discountAmount, 2);

            $appliedCoupon = [
                'id'                  => (int)$coupon['id'],
                'code'                => $coupon['code'],
                'discount_type'       => $coupon['discount_type'],
                'discount_value'      => $discVal,
                'min_order_amount'    => (float)$coupon['min_order_amount'],
                'max_discount_amount' => $coupon['max_discount_amount'] !== null ? (float)$coupon['max_discount_amount'] : null,
                'amount_saved'        => $discountAmount,
            ];
        }
    }

    // Net cart amount after coupons
    $netSubtotal = round(max(0.0, $subtotal - $discountAmount), 2);
    $totalSavings = round(($totalMrp - $subtotal) + $discountAmount, 2);

    // Fetch active promotional coupons and evaluate dynamic applicability for this cart
    $availableCoupons = [];
    try {
        $cStmt = $pdo->query("
            SELECT id, code, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, used_count
            FROM coupons 
            WHERE is_active = 1
            ORDER BY min_order_amount ASC, discount_value DESC
        ");
        $allCoupons = $cStmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($allCoupons as $c) {
            // Check usage limit
            if ($c['usage_limit'] !== null && (int)$c['usage_limit'] > 0 && (int)$c['used_count'] >= (int)$c['usage_limit']) {
                continue;
            }

            $cMin = (float)$c['min_order_amount'];
            $cVal = (float)$c['discount_value'];
            $isApplicable = ($subtotal >= $cMin);
            $shortfall = $isApplicable ? 0.0 : ceil($cMin - $subtotal);

            // Compute potential discount on current cart
            $potentialSavings = 0.0;
            if ($c['discount_type'] === 'percentage') {
                $potentialSavings = ($subtotal * $cVal) / 100.0;
                if ($c['max_discount_amount'] !== null && (float)$c['max_discount_amount'] > 0) {
                    $potentialSavings = min($potentialSavings, (float)$c['max_discount_amount']);
                }
            } else {
                $potentialSavings = $cVal;
                if ($c['max_discount_amount'] !== null && (float)$c['max_discount_amount'] > 0) {
                    $potentialSavings = min($potentialSavings, (float)$c['max_discount_amount']);
                }
            }
            $potentialSavings = min($potentialSavings, $subtotal);
            $potentialSavings = round($potentialSavings, 2);

            $title = ($c['discount_type'] === 'percentage')
                ? round($cVal) . '% OFF'
                : '₹' . round($cVal) . ' FLAT OFF';

            $description = ($c['discount_type'] === 'percentage')
                ? ($c['max_discount_amount'] ? ('Get ' . round($cVal) . '% off up to ₹' . round($c['max_discount_amount'])) : ('Save ' . round($cVal) . '% on your order'))
                : ('Flat ₹' . round($cVal) . ' discount on your order');

            $terms = ($cMin > 0)
                ? ('Valid on orders above ₹' . number_format($cMin, 0))
                : 'No minimum order required';

            $availableCoupons[] = [
                'id'                  => (int)$c['id'],
                'code'                => $c['code'],
                'discount_type'       => $c['discount_type'],
                'discount_value'      => $cVal,
                'min_order_amount'    => $cMin,
                'max_discount_amount' => $c['max_discount_amount'] !== null ? (float)$c['max_discount_amount'] : null,
                'is_applicable'       => $isApplicable,
                'shortfall'           => $shortfall,
                'potential_savings'   => $potentialSavings,
                'title'               => $title,
                'description'         => $description,
                'terms'               => $terms,
            ];
        }
    } catch (Throwable $e) {
        error_log('Error loading available coupons: ' . $e->getMessage());
    }

    // Load dynamic payment settings from database if configured
    $payConfig = [
        'online_payment_enabled' => true,
        'prepaid_discount'    => 50.0,
        'partial_advance'     => 49,
        'partial_cod_enabled' => true,
        'cod_fee'             => 0.0,
        'cod_available'       => false,
    ];
    try {
        $settStmt = $pdo->prepare("SELECT `value` FROM `site_settings` WHERE `key` = 'payment_settings' LIMIT 1");
        $settStmt->execute();
        $rawSettings = $settStmt->fetchColumn();
        if ($rawSettings) {
            $saved = json_decode($rawSettings, true);
            if (is_array($saved)) {
                $payConfig = array_merge($payConfig, $saved);
            }
        }
    } catch (Exception $e) {}

    $giftWrapTotal = 0.0;
    foreach ($recalculatedItems as $giftItem) {
        if (!empty($giftItem['gift_wrap'])) {
            if (isset($payConfig['gift_wrap_enabled']) && !$payConfig['gift_wrap_enabled']) ApiResponse::error('Gift packaging is currently unavailable. Please remove the wrapped item and add it without packaging.', 422);
            $giftWrapTotal += round(max(0, min(10000, (float)($payConfig['gift_wrap_price'] ?? 249))), 2) * $giftItem['quantity'];
        }
    }
    $giftWrapTotal = round($giftWrapTotal, 2);
    // Delivery / Shipping Rules:
    // 1. Prepaid Orders: 100% FREE DELIVERY (₹0 shipping fee across India)
    // 2. Partial COD Orders: 100% FREE DELIVERY (₹0 shipping fee across India)
    // 3. Full Cash on Delivery (COD): Standard shipping applies (Free on >= ₹999, else ₹99)
    $freeShippingThreshold = 999.0;
    $codShippingFee = ($netSubtotal >= $freeShippingThreshold) ? 0.0 : 99.0;
    $codFee = (float)($payConfig['cod_fee'] ?? 0.0);

    // 1. Prepaid Calculation
    // Free delivery: shipping fee = 0
    // Instant discount: flat ₹50 (or configured prepaid_discount), but cannot discount below ₹1.00 min gateway transaction
    $maxPrepaidDiscount = (float)($payConfig['prepaid_discount'] ?? 50.0);
    $prepaidIncentiveDiscount = 0.0;
    if ($netSubtotal > 1.0) {
        $prepaidIncentiveDiscount = min($maxPrepaidDiscount, round($netSubtotal - 1.0, 2));
    }
    $prepaidTotal = ($netSubtotal > 0.0) ? round(max(1.0, $netSubtotal - $prepaidIncentiveDiscount), 2) : 0.0;

    // 2. Partial COD Calculation
    // Free delivery: shipping fee = 0
    // Upfront deposit: ₹100 per item quantity (e.g., 2 items => ₹200 deposit, 3 items => ₹300 deposit)
    $totalItemQuantity = max(1, (int)array_sum(array_column($recalculatedItems, 'quantity')));
    $configuredAdvancePerItem = max(1.0, (float)($payConfig['partial_advance'] ?? 49));
    $totalRequiredAdvance = $configuredAdvancePerItem * $totalItemQuantity;
    $partialDeposit = ($netSubtotal > 0.0) ? round(min($totalRequiredAdvance, $netSubtotal), 2) : 0.0;
    $partialDueOnDelivery = round(max(0.0, $netSubtotal - $partialDeposit), 2);

    // 3. Full COD Calculation
    // Standard shipping applies if < 999 + optional COD fee
    $codTotal = round($netSubtotal + $codShippingFee + $codFee, 2);

    $prepaidTotal += $giftWrapTotal;
    $partialDeposit += $giftWrapTotal;
    $codTotal += $giftWrapTotal;
    $netSubtotal += $giftWrapTotal;
    $calculation = [
        'gift_wrap_total' => $giftWrapTotal,
        'items'                   => $recalculatedItems,
        'item_count'              => $totalItemQuantity,
        'subtotal'                => round($subtotal, 2),
        'total_mrp'               => round($totalMrp, 2),
        'discount_amount'         => round($discountAmount, 2),
        'total_savings'           => $totalSavings,
        'shipping_fee'            => 0.0, // Free on default active checkout methods (prepaid & partial COD)
        'cod_shipping_fee'        => $codShippingFee,
        'is_free_shipping'        => true,
        'final_total'             => $netSubtotal,
        'applied_coupon'          => $appliedCoupon,
        'coupon_error'            => $couponError,
        'available_coupons'       => $availableCoupons,
        'payment_splits' => [
            'full_prepaid' => [
                'enabled'               => (bool)($payConfig['online_payment_enabled'] ?? true),
                'title'                 => 'Prepaid (UPI / Cards / NetBanking)',
                'badge'                 => $prepaidIncentiveDiscount > 0 ? ('₹' . round($prepaidIncentiveDiscount) . ' OFF because of Prepaid Order') : 'Free Delivery Included',
                'incentive_discount'    => $prepaidIncentiveDiscount,
                'shipping_fee'          => 0.0,
                'is_free_shipping'      => true,
                'amount_due_now'        => $prepaidTotal,
                'amount_due_on_delivery'=> 0.0,
            ],
            'partial' => [
                'enabled'               => (bool)$payConfig['partial_cod_enabled'],
                'title'                 => 'Partial COD (Smart Split)',
                'badge'                 => $totalItemQuantity > 1 
                                            ? ('Pay ₹' . round($partialDeposit) . ' Deposit Now (₹' . round($configuredAdvancePerItem) . ' × ' . $totalItemQuantity . ' items) • Rest on Delivery')
                                            : ('Pay ₹' . round($partialDeposit) . ' Deposit Now • Rest on Delivery (Prepaid discount not applicable)'),
                'incentive_discount'    => 0.0,
                'shipping_fee'          => 0.0,
                'is_free_shipping'      => true,
                'amount_due_now'        => $partialDeposit,
                'amount_due_on_delivery'=> $partialDueOnDelivery,
                'advance_per_item'      => $configuredAdvancePerItem,
                'total_quantity'        => $totalItemQuantity,
            ],
            'cod' => [
                'enabled'               => (bool)$payConfig['cod_available'],
                'title'                 => 'Cash on Delivery (Full COD)',
                'badge'                 => $codShippingFee > 0 ? '₹99 Delivery Fee' : ($codFee > 0 ? ('₹' . round($codFee) . ' COD Fee') : 'Pay Full Cash at Doorstep'),
                'shipping_fee'          => $codShippingFee,
                'is_free_shipping'      => ($codShippingFee === 0.0),
                'cod_fee'               => $codFee,
                'amount_due_now'        => 0.0,
                'amount_due_on_delivery'=> $codTotal,
            ],
        ],
    ];

    ApiResponse::success($calculation, 'Order totals recalculated successfully');

} catch (Throwable $e) {
    ApiResponse::error('Calculation error: ' . $e->getMessage(), 500);
}
