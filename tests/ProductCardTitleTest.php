<?php
require_once __DIR__ . '/../api/config/database.php';
$pdo = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$migration = new ReflectionMethod(Database::class, 'ensureSqliteTablesExist');
$migration->invoke(null, $pdo);
$columns = $pdo->query('PRAGMA table_info(products)')->fetchAll(PDO::FETCH_COLUMN, 1);
if (!in_array('card_title', $columns, true)) throw new RuntimeException('Card title migration missing');
$pdo->exec("INSERT INTO categories (name, slug) VALUES ('Test', 'card-title-category')");
$categoryId = $pdo->lastInsertId();
$pdo->prepare("INSERT INTO products (category_id, sku, name, slug, price, mrp, card_title) VALUES (?, 'CARD-TEST', 'Full detailed product title', 'card-title-test', 999, 1299, 'Silver Jhumka Box')")->execute([$categoryId]);
$pdo->exec("UPDATE products SET card_title = COALESCE(NULL, card_title) WHERE slug = 'card-title-test'");
$row = $pdo->query("SELECT name, card_title FROM products WHERE slug = 'card-title-test'")->fetch(PDO::FETCH_ASSOC);
if ($row['name'] !== 'Full detailed product title' || $row['card_title'] !== 'Silver Jhumka Box') throw new RuntimeException('Titles were not preserved independently');
echo "Product card title checks passed\n";
