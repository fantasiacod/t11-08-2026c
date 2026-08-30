<?php
/**
 * API: Real-time Visitor & Download Analytics
 */
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Api-Token');
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-cache, no-store, must-revalidate');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/storage.php';

$data = storage_read();
if (!is_array($data)) {
    $data = [];
}

if (!isset($data['stats']) || !is_array($data['stats'])) {
    $data['stats'] = ['views' => 0, 'previews' => 0, 'downloads' => 0];
}

$action = isset($_REQUEST['action']) ? trim($_REQUEST['action']) : 'get';

if ($action === 'reset') {
    require_once __DIR__ . '/_auth.php';
    api_require_token();
}

if ($action === 'view') {
    $data['stats']['views'] = (int)$data['stats']['views'] + 1;
} elseif ($action === 'preview') {
    $data['stats']['previews'] = (int)$data['stats']['previews'] + 1;
} elseif ($action === 'download') {
    $data['stats']['downloads'] = (int)$data['stats']['downloads'] + 1;
    $cardIdx = isset($_REQUEST['cardIndex']) ? (string)$_REQUEST['cardIndex'] : null;
    if ($cardIdx !== null) {
        if (!isset($data['cardStats']) || !is_array($data['cardStats'])) {
            $data['cardStats'] = [];
        }
        $data['cardStats'][$cardIdx] = isset($data['cardStats'][$cardIdx]) ? (int)$data['cardStats'][$cardIdx] + 1 : 1;
    }
} elseif ($action === 'reset') {
    $data['stats'] = ['views' => 0, 'previews' => 0, 'downloads' => 0];
    $data['cardStats'] = [];
}

if (in_array($action, ['view', 'preview', 'download', 'reset'], true)) {
    // Only a reset changes what the public site renders. Bumping
    // last_modified on plain view/download tracking would make every
    // visitor's poll trigger a pointless full refetch.
    if ($action === 'reset') {
        $data['last_modified'] = time();
    }
    storage_write($data);
}

echo json_encode([
    'success' => true,
    'stats' => $data['stats'],
    'cardStats' => isset($data['cardStats']) ? $data['cardStats'] : []
], JSON_UNESCAPED_UNICODE);
