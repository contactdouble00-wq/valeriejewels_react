<?php

function parseReviewCsv($handle): array {
    $header = fgetcsv($handle, 0, ',', '"', '');
    if ($header === false) {
        throw new InvalidArgumentException('The CSV file is empty.');
    }
    $header[0] = preg_replace('/^\xEF\xBB\xBF/', '', $header[0]);
    $columns = array_map(fn($value) => strtolower(trim($value)), $header);
    if (count($columns) !== count(array_unique($columns))) {
        throw new InvalidArgumentException('The CSV has duplicate column names.');
    }
    foreach (['customer_name', 'rating', 'review_message'] as $required) {
        if (!in_array($required, $columns, true)) {
            throw new InvalidArgumentException("Missing required CSV column: {$required}.");
        }
    }

    $rows = [];
    $line = 1;
    while (($values = fgetcsv($handle, 0, ',', '"', '')) !== false) {
        $line++;
        if (count($values) === 1 && trim($values[0]) === '') continue;
        if (count($values) !== count($columns)) {
            throw new InvalidArgumentException("Row {$line}: expected " . count($columns) . ' columns.');
        }
        $row = array_combine($columns, array_map('trim', $values));
        if (!mb_check_encoding(implode('', $values), 'UTF-8')) {
            throw new InvalidArgumentException("Row {$line}: save the CSV with UTF-8 encoding.");
        }
        $name = $row['customer_name'];
        $rating = $row['rating'];
        $message = $row['review_message'];
        if ($name === '' || mb_strlen($name) > 120 || $message === '' || mb_strlen($message) > 5000) {
            throw new InvalidArgumentException("Row {$line}: customer name (max 120) and review message (max 5000) are required.");
        }
        if (!preg_match('/^[1-5]$/', $rating)) {
            throw new InvalidArgumentException("Row {$line}: rating must be a whole number from 1 to 5.");
        }
        $dateTime = $row['date_time'] ?? '';
        if ($dateTime !== '') {
            $parsedDate = DateTimeImmutable::createFromFormat('!Y-m-d H:i:s', $dateTime);
            if (!$parsedDate || $parsedDate->format('Y-m-d H:i:s') !== $dateTime) {
                throw new InvalidArgumentException("Row {$line}: date_time must use YYYY-MM-DD HH:MM:SS (IST).");
            }
        }
        $images = trim($row['images'] ?? '') === '' ? [] : array_map('trim', explode('|', $row['images']));
        if (count($images) > 5) {
            throw new InvalidArgumentException("Row {$line}: at most five image URLs are allowed.");
        }
        foreach ($images as $url) {
            if (strlen($url) > 2048 || !filter_var($url, FILTER_VALIDATE_URL) || parse_url($url, PHP_URL_SCHEME) !== 'https') {
                throw new InvalidArgumentException("Row {$line}: images must be public HTTPS URLs separated by |.");
            }
        }
        $rows[] = [$name, (int)$rating, $message, $images, $dateTime];
        if (count($rows) > 500) {
            throw new InvalidArgumentException('A CSV can contain at most 500 reviews.');
        }
    }
    if (!$rows) throw new InvalidArgumentException('The CSV contains no reviews.');
    return $rows;
}
