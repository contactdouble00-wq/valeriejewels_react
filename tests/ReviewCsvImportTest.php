<?php
require_once __DIR__ . '/../api/utils/review_csv.php';

function parseText(string $csv): array {
    $stream = fopen('php://temp', 'w+');
    fwrite($stream, $csv);
    rewind($stream);
    try {
        return parseReviewCsv($stream);
    } finally {
        fclose($stream);
    }
}

$rows = parseText("\xEF\xBB\xBFcustomer_name,rating,review_message,date_time,images\nAsha,5,\"Lovely, comfortable\",2026-12-01 14:30:00,https://example.com/a.jpg|https://example.com/b.jpg\nRita,4,Great,,\n");
if (count($rows) !== 2 || $rows[0][2] !== 'Lovely, comfortable' || count($rows[0][3]) !== 2 || $rows[0][4] !== '2026-12-01 14:30:00' || $rows[1][3] !== [] || $rows[1][4] !== '') {
    throw new RuntimeException('Valid review CSV was parsed incorrectly.');
}
if (parseText("customer_name,rating,review_message\nAsha,5,Great\n")[0][4] !== '') {
    throw new RuntimeException('Legacy review CSV no longer works.');
}

foreach ([
    "customer_name,rating,review_message\nAsha,6,Great\n",
    "customer_name,rating,review_message,images\nAsha,5,Great,http://example.com/a.jpg\n",
    "customer_name,rating,review_message\nAsha,5\n",
    "customer_name,rating,review_message,date_time\nAsha,5,Great,2026-02-30 10:15:00\n",
    "customer_name,rating,review_message,date_time\nAsha,5,Great,12/01/2026 2:30 PM\n",
] as $invalid) {
    try {
        parseText($invalid);
        throw new RuntimeException('Invalid CSV was accepted.');
    } catch (InvalidArgumentException $expected) {
    }
}

echo "Review CSV parser checks passed.\n";
