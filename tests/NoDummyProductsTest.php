<?php
// Google and Meta read these files, so sample products or stock photos here can end up in live ads.
$root = dirname(__DIR__);
$files = ["$root/frontend/index.html", "$root/sitemap.xml", "$root/frontend/public/sitemap.xml"];
foreach (["$root/frontend/src", "$root/api"] as $dir) {
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS)) as $file) {
        if (preg_match('/\.(php|jsx?|json)$/', $file->getFilename())) $files[] = $file->getPathname();
    }
}
foreach ($files as $file) {
    if (str_contains(file_get_contents($file), 'images.unsplash.com')) throw new RuntimeException("Stock photo found in $file");
}
preg_match('#<script type="application/ld\+json">(.*?)</script>#s', file_get_contents("$root/frontend/index.html"), $m);
$graph = json_decode($m[1] ?? '', true, 512, JSON_THROW_ON_ERROR)['@graph'];
foreach ($graph as $item) {
    if (in_array('Product', (array)$item['@type'], true)) throw new RuntimeException('Hardcoded product found in index.html');
}
echo "No dummy products checks passed\n";
