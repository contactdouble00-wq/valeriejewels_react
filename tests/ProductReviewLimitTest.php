<?php

if (in_array('--endpoint', $argv, true)) {
    require_once __DIR__ . '/../api/config/database.php';
    $pdo = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $pdo->exec('CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, slug TEXT, rating_avg REAL, review_count INTEGER, category_id INTEGER);
        CREATE TABLE categories (id INTEGER PRIMARY KEY, rating_avg REAL);
        CREATE TABLE reviews (id INTEGER PRIMARY KEY, product_id INTEGER, reviewer_name TEXT, rating INTEGER, title TEXT, comment TEXT, image_url TEXT, images TEXT, is_verified_buyer INTEGER, status TEXT, created_at TEXT);
        INSERT INTO products (id, name, slug) VALUES (1, "Test", "test");');
    $insert = $pdo->prepare('INSERT INTO reviews VALUES (?, 1, ?, ?, NULL, ?, ?, NULL, 0, "approved", ?)');
    for ($i = 1; $i <= 12; $i++) {
        $insert->execute([$i, "Customer {$i}", $i === 1 ? 1 : 5, "Review {$i}", "https://example.com/{$i}.jpg", sprintf('2026-12-%02d 12:00:00', $i)]);
    }
    $insert->execute([13, 'Fictional Customer', 1, '[FICTIONAL SAMPLE — NOT VERIFIED] Test', 'https://example.com/13.jpg', '2026-12-13 12:00:00']);
    $property = new ReflectionProperty(Database::class, 'instance');
    $property->setValue(null, $pdo);
    $_SERVER['REQUEST_METHOD'] = 'GET';
    $_GET['product_id'] = 1;
    require __DIR__ . '/../api/reviews/index.php';
}

$process = proc_open([PHP_BINARY, __FILE__, '--endpoint'], [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
if (!is_resource($process)) throw new RuntimeException('Could not start review API test.');
$output = stream_get_contents($pipes[1]);
$error = stream_get_contents($pipes[2]);
fclose($pipes[1]);
fclose($pipes[2]);
if (proc_close($process) !== 0) throw new RuntimeException($error);
$data = json_decode($output, true)['data'] ?? null;
if (!$data || count($data['reviews']) !== 10 || count($data['customer_photos']) !== 10
    || $data['reviews'][0]['id'] !== 12 || $data['reviews'][9]['id'] !== 3
    || $data['reviews_count'] !== 12 || $data['breakdown']['1'] !== 1
    || $data['breakdown']['5'] !== 11 || $data['average_rating'] !== 4.7) {
    throw new RuntimeException('Public review limit or full review aggregates are incorrect: ' . $output);
}
echo "Public review limit checks passed.\n";
