<?php
/**
 * Serves the storefront's index.html with the head tags and HTTP status for the requested URL.
 * Lives beside index.html, not in /api, because api/.htaccess adds API-only security headers.
 */
$html = file_get_contents(__DIR__ . '/index.html');

try {
    require_once __DIR__ . '/api/utils/seo_head.php';
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $result = seoResolvePath($path, function () {
        require_once __DIR__ . '/api/config/database.php';
        return Database::getConnection();
    });
    $output = seoApplyHead($html, $result['page'], $result['noindex']);
    http_response_code($result['status']);
} catch (Throwable $e) {
    // The shop must still open when the SEO lookup fails.
    error_log('SEO head failed: ' . $e->getMessage());
    $output = $html;
}

header('Content-Type: text/html; charset=UTF-8');
echo $output;
