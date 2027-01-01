<?php
require_once __DIR__ . '/../api/utils/seo_head.php';
function expectSeo($actual, $expected, string $label): void {
    if ($actual !== $expected) throw new RuntimeException("$label: expected " . json_encode($expected) . ', got ' . json_encode($actual));
}
$pdo = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$pdo->exec("CREATE TABLE products (id INTEGER PRIMARY KEY, slug TEXT, name TEXT, short_description TEXT, description TEXT, meta_title TEXT, meta_description TEXT, is_active INTEGER);
CREATE TABLE product_images (id INTEGER PRIMARY KEY, product_id INTEGER, image_url TEXT, is_primary INTEGER, display_order INTEGER);
INSERT INTO products VALUES
    (1, '16-pair-jhumka-box', '16 Pair \"Jhumka\" Box', 'Short', '', '', '', 1),
    (2, 'pearl-box', 'Pearl \$1 & Gift Box', '', '', 'Saved SEO title', 'A pearl earring box with sixteen different pairs.', 1),
    (3, 'hidden-box', 'Hidden Box', '', '', '', '', 0),
    (4, 'mystery-jewellery-jar', 'mystery jar', '', '', '', '', 1);
INSERT INTO product_images VALUES (1, 2, '/uploads/pearl.jpg', 1, 0);");
$db = fn() => $pdo;
$noDb = fn() => throw new RuntimeException('database must not be used here');
$canonical = fn(string $path) => seoResolvePath($path, $db)['page']['canonical'];

expectSeo(seoResolvePath('/jhumka-boxes/', $noDb)['page']['canonical'], 'https://valeriejewels.in/jhumka-boxes', 'Trailing slash');
expectSeo(seoResolvePath('/about', $noDb)['page']['canonical'], 'https://valeriejewels.in/about-us', 'Alias');
expectSeo(seoResolvePath('/order-confirmation/VJ-1', $noDb), ['status' => 200, 'page' => null, 'noindex' => true], 'Private page');
expectSeo(seoResolvePath('/assets/old.js', $noDb)['status'], 404, 'Missing file');
expectSeo($canonical('/16-pair-jhumka-box'), 'https://valeriejewels.in/16-pair-jhumka-box', 'Product');
expectSeo($canonical('/products/pearl-box'), 'https://valeriejewels.in/pearl-box', 'Products prefix');
expectSeo($canonical('/16-pair-jhumka'), 'https://valeriejewels.in/16-pair-jhumka-box', 'Shortened old slug');
expectSeo($canonical('/mystery-jar'), 'https://valeriejewels.in/mystery-jewellery-jar', 'Mystery alias');
foreach (['/no-such-page', '/hidden-box', '/a', '/%27%20OR%201=1--'] as $path) {
    expectSeo(seoResolvePath($path, $db)['status'], 404, "Unknown $path");
}

// Runs against the real template, so a change to its tags that breaks the replacements fails here.
$template = file_get_contents(__DIR__ . '/../frontend/index.html');
$render = function (string $path) use ($template, $db) {
    $r = seoResolvePath($path, $db);
    return seoApplyHead($template, $r['page'], $r['noindex']);
};
$html = $render('/pearl-box');
foreach (['<title>Pearl $1 &amp; Gift Box | Buy Online | Valerie Jewels</title>', '<link rel="canonical" href="https://valeriejewels.in/pearl-box"',
    'property="og:url" content="https://valeriejewels.in/pearl-box"', 'property="og:title" content="Pearl $1 &amp; Gift Box | Valerie Jewels"',
    'property="og:image" content="https://valeriejewels.in/api/uploads/pearl.jpg"', 'property="og:type" content="product"'] as $needle) {
    expectSeo(str_contains($html, $needle), true, "Head contains $needle");
}
expectSeo(preg_match('/name="description"\s+content="A pearl earring box/', $html), 1, 'Description replaced');
expectSeo(str_contains($html, 'WEAR YOUR ELEGANCE'), false, 'No homepage title left');
expectSeo(str_contains($html, 'noindex'), false, 'Product stays indexable');
expectSeo(str_contains($render('/16-pair-jhumka-box'), '<title>16 Pair &quot;Jhumka&quot; Box | Buy Online | Valerie Jewels</title>'), true, 'Title escaped');
$row = ['slug' => 'box', 'name' => 'Box', 'meta_title' => '', 'meta_description' => '', 'short_description' => 'A short tagline.', 'description' => "- **Twelve pairs** of earrings\nin one folding box."];
expectSeo(seoProductPage($row)['description'], 'Twelve pairs of earrings in one folding box.', 'Full description replaces a short tagline');
expectSeo(seoProductPage(['meta_description' => 'A saved search description, kept as it is.'] + $row)['description'], 'A saved search description, kept as it is.', 'Saved description wins');
expectSeo(seoProductPage(['short_description' => str_repeat('Long enough. ', 8)] + $row)['description'], trim(str_repeat('Long enough. ', 8)), 'Long tagline kept');
$missing = $render('/no-such-page');
expectSeo([str_contains($missing, 'content="noindex"'), str_contains($missing, 'rel="canonical"')], [true, false], '404 head');
echo "SEO head tests passed\n";
