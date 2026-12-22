<?php
require_once __DIR__ . '/../api/config/database.php';
require_once __DIR__ . '/../api/utils/merchant_feed.php';

$pdo = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$migration = new ReflectionMethod(Database::class, 'ensureSqliteTablesExist');
$migration->invoke(null, $pdo);
$columns = $pdo->query('PRAGMA table_info(products)')->fetchAll(PDO::FETCH_COLUMN, 1);
foreach (['feed_color', 'feed_size', 'feed_gender', 'feed_age_group'] as $column) {
    if (!in_array($column, $columns, true)) throw new RuntimeException("Missing $column migration");
}

$xml = merchantFeedXml([
    [
        'id' => 7, 'name' => 'Silver & Pearl', 'slug' => 'silver-pearl',
        'description' => '<p>Handmade &amp; polished.</p>', 'short_description' => '',
        'image_url' => '/uploads/silver.jpg', 'price' => 899,
        'stock_quantity' => 3, 'feed_color' => 'Silver', 'feed_size' => '',
        'feed_gender' => 'female', 'feed_age_group' => 'adult',
    ],
    [
        'id' => 8, 'name' => 'Missing image', 'slug' => 'missing-image',
        'description' => 'Description', 'image_url' => '', 'price' => 999,
    ],
], 'https://valeriejewels.in');
$feed = simplexml_load_string($xml);
if ($feed === false || count($feed->channel->item) !== 1) throw new RuntimeException('Feed XML or exclusion invalid');
$item = $feed->channel->item[0]->children('http://base.google.com/ns/1.0');
foreach ([
    'id' => 'vj-7', 'title' => 'Silver & Pearl',
    'description' => 'Handmade & polished.',
    'link' => 'https://valeriejewels.in/silver-pearl',
    'image_link' => 'https://valeriejewels.in/api/uploads/silver.jpg',
    'price' => '899.00 INR', 'availability' => 'in_stock',
    'color' => 'Silver', 'gender' => 'female', 'age_group' => 'adult',
] as $key => $expected) {
    if ((string)$item->{$key} !== $expected) throw new RuntimeException("Incorrect $key");
}
if (isset($item->size)) throw new RuntimeException('Empty attribute was emitted');
echo "Merchant feed checks passed\n";
