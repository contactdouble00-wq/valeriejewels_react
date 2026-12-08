<?php
require_once __DIR__ . '/../api/shipping/providers/JustShypProvider.php';

$cases = [
    [['success' => true, 'status_code' => 200, 'data' => ['status' => 'deleted']], true],
    [['success' => false, 'status_code' => 404, 'message' => 'Shipment not found.'], true],
    [['success' => false, 'status_code' => 200, 'message' => 'Shipment has been deleted'], true],
    [['success' => true, 'status_code' => 200, 'data' => ['status' => 'in_transit']], false],
    [['success' => true, 'status_code' => 200, 'data' => ['status' => 'cancelled']], true],
    [['success' => true, 'status_code' => 200, 'data' => ['status' => 'canceled']], true],
    [['success' => true, 'status_code' => 200, 'data' => ['status' => 'delivered']], false],
    [['success' => false, 'status_code' => 500, 'message' => 'Shipment not found'], false],
    [['success' => false, 'status_code' => 401, 'message' => 'Shipment not found'], false],
    [['success' => false, 'status_code' => 404, 'message' => 'Not Found'], false],
    [['success' => true, 'status_code' => 200, 'data' => []], false],
];
foreach ($cases as $index => [$response, $expected]) {
    if (JustShypProvider::shipmentWasDeleted($response) !== $expected) {
        throw new RuntimeException("JustShyp resync case {$index} failed");
    }
}
echo "JustShyp resync checks passed\n";
