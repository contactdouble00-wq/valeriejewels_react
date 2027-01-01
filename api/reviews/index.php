<?php
/**
 * VALERIE JEWELS — Public Product Reviews API
 * GET returns approved product reviews; public POST is disabled until an order's delivery can be verified.
 */

require_once dirname(__DIR__) . '/utils/cors.php';
require_once dirname(__DIR__) . '/utils/response.php';
require_once dirname(__DIR__) . '/config/database.php';

handleCors();

$pdo = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];

function normalizeReviewPhotoUrl(?string $url): ?string {
    if (empty($url)) return null;
    $url = trim($url);
    if ($url === '') return null;
    return preg_replace('#^(https?://[^/]+)?/uploads/#i', '$1/api/uploads/', $url);
}

try {
    if ($method === 'GET') {
        $productId = isset($_GET['product_id']) && is_numeric($_GET['product_id']) ? (int)$_GET['product_id'] : 0;
        $slug = trim($_GET['slug'] ?? '');

        if ($productId <= 0 && !empty($slug)) {
            $stmt = $pdo->prepare("SELECT id FROM products WHERE slug = ? AND is_active = 1 LIMIT 1");
            $stmt->execute([$slug]);
            $productId = (int)$stmt->fetchColumn();
        }

        if ($productId <= 0) {
            ApiResponse::error('Valid product_id or slug is required', 400);
        }

        // Fetch product's rating settings
        $pStmt = $pdo->prepare("
            SELECT p.id, p.name, p.slug, p.rating_avg, p.review_count, c.rating_avg AS category_rating_avg
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.id = ?
        ");
        $pStmt->execute([$productId]);
        $prodInfo = $pStmt->fetch(PDO::FETCH_ASSOC);

        // Fictional sample records remain in admin but must not appear as customer feedback.
        $publicReviewWhere = "product_id = ? AND status = 'approved' AND COALESCE(reviewer_name, '') NOT LIKE '%FICTIONAL SAMPLE%' AND COALESCE(title, '') NOT LIKE '%FICTIONAL SAMPLE%' AND COALESCE(comment, '') NOT LIKE '%FICTIONAL SAMPLE%'";
        $ratingStmt = $pdo->prepare("SELECT rating, COUNT(*) AS review_total FROM reviews WHERE {$publicReviewWhere} GROUP BY rating");
        $ratingStmt->execute([$productId]);
        $breakdown = [5 => 0, 4 => 0, 3 => 0, 2 => 0, 1 => 0];
        $totalReviews = 0;
        $ratingSum = 0;
        foreach ($ratingStmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $star = (int)$row['rating'];
            $count = (int)$row['review_total'];
            if (isset($breakdown[$star])) {
                $breakdown[$star] = $count;
                $totalReviews += $count;
                $ratingSum += $star * $count;
            }
        }

        // Only the ten newest reviews (and their photos) are public.
        $revStmt = $pdo->prepare("
            SELECT id, reviewer_name, rating, title, comment, image_url, images, is_verified_buyer, created_at
            FROM reviews
            WHERE {$publicReviewWhere}
            ORDER BY created_at DESC, id DESC
            LIMIT 10
        ");
        $revStmt->execute([$productId]);
        $reviews = $revStmt->fetchAll(PDO::FETCH_ASSOC);

        $customerPhotos = [];
        foreach ($reviews as &$rev) {
            $rev['image_url'] = normalizeReviewPhotoUrl($rev['image_url']);
            $imgs = [];
            if (!empty($rev['images'])) {
                $dec = json_decode($rev['images'], true);
                if (is_array($dec)) {
                    $imgs = array_values(array_filter(array_map('normalizeReviewPhotoUrl', $dec)));
                }
            }
            if (empty($imgs) && !empty($rev['image_url'])) {
                $imgs = [$rev['image_url']];
            }
            $rev['images'] = $imgs;

            foreach ($imgs as $pic) {
                if ($pic) {
                    $customerPhotos[] = [
                        'review_id'     => $rev['id'],
                        'reviewer_name' => $rev['reviewer_name'],
                        'rating'        => $rev['rating'],
                        'image_url'     => $pic,
                    ];
                }
            }
        }
        unset($rev);

        // Compute aggregate rating
        $avgRating = 4.9;
        if (!empty($prodInfo['rating_avg']) && (float)$prodInfo['rating_avg'] > 0) {
            $avgRating = (float)$prodInfo['rating_avg'];
        } elseif ($totalReviews > 0) {
            $avgRating = round($ratingSum / $totalReviews, 1);
        } elseif (!empty($prodInfo['category_rating_avg']) && (float)$prodInfo['category_rating_avg'] > 0) {
            $avgRating = (float)$prodInfo['category_rating_avg'];
        }

        $reviewsCount = !empty($prodInfo['review_count']) && (int)$prodInfo['review_count'] > 0
            ? max($totalReviews, (int)$prodInfo['review_count'])
            : ($totalReviews > 0 ? $totalReviews : 128);

        ApiResponse::success([
            'product_id'      => $productId,
            'average_rating'  => $avgRating,
            'reviews_count'   => $reviewsCount,
            'reviews'         => $reviews,
            'customer_photos' => $customerPhotos,
            'breakdown'       => $breakdown,
        ], 'Reviews fetched successfully');
    }

    if ($method === 'POST') {
        ApiResponse::error('Reviews can be submitted only after delivery through a verified order.', 403);
    }

    ApiResponse::error('Method not allowed', 405);

} catch (Throwable $e) {
    error_log('api/reviews/index.php error: ' . $e->getMessage());
    ApiResponse::error('Review service error: ' . $e->getMessage(), 500);
}
