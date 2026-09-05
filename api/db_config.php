<?php
/**
 * API: Database driver configuration & connection test.
 * Lets the admin panel pick where site data is stored
 * (JSON file / SQLite / MySQL) and verify it works.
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

/**
 * GET: report the current driver and what this host supports.
 * Requires a login: the connection details below (host, database name,
 * username) are half of what an attacker needs to reach the client's
 * database, so they must never be readable by an anonymous visitor.
 */
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    require_once __DIR__ . '/_auth.php';
    api_require_token();

    $s = storage_settings();
    echo json_encode([
        'success'   => true,
        'driver'    => $s['driver'],
        'available' => storage_available_drivers(),
        // Never echo the password back to the browser.
        'host'      => isset($s['host']) ? $s['host'] : '',
        'port'      => isset($s['port']) ? $s['port'] : '',
        'database'  => isset($s['database']) ? $s['database'] : '',
        'username'  => isset($s['username']) ? $s['username'] : '',
        'url'       => isset($s['url']) ? $s['url'] : '',
        'has_password' => !empty($s['password']),
        'has_api_key'  => !empty($s['apiKey']),
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'طريقة الطلب غير مسموح بها.'], JSON_UNESCAPED_UNICODE);
    exit;
}

// Writing/testing DB settings is an admin action.
require_once __DIR__ . '/_auth.php';
api_require_token();

$input = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'بيانات غير صالحة.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$driver = isset($input['driver']) ? trim((string) $input['driver']) : 'json';
$allDrivers = ['json', 'sqlite', 'mysql', 'pgsql', 'supabase', 'firebase'];
if (!in_array($driver, $allDrivers, true)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'نوع قاعدة بيانات غير مدعوم.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$existing  = storage_settings();
$candidate = ['driver' => $driver];

// If the client pasted a full connection string, expand it into fields
// and let it decide the driver. One paste instead of five inputs.
$connStr = isset($input['connectionString']) ? trim((string) $input['connectionString']) : '';
if ($connStr !== '') {
    $parsed = storage_parse_connection_string($connStr);
    if (!$parsed) {
        http_response_code(200);
        echo json_encode([
            'success' => false,
            'message' => 'نص الاتصال غير صالح. المتوقع مثل: postgresql://user:pass@host:5432/dbname',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $candidate = $parsed;
    $driver = $parsed['driver'];
}

if (($driver === 'mysql' || $driver === 'pgsql') && $connStr === '') {
    $defaultPort = ($driver === 'mysql') ? '3306' : '5432';
    $candidate['host']     = isset($input['host']) ? trim((string) $input['host']) : 'localhost';
    $candidate['port']     = !empty($input['port']) ? trim((string) $input['port']) : $defaultPort;
    $candidate['database'] = isset($input['database']) ? trim((string) $input['database']) : '';
    $candidate['username'] = isset($input['username']) ? trim((string) $input['username']) : '';
    if ($driver === 'pgsql') {
        $candidate['sslmode'] = !empty($input['sslmode']) ? trim((string) $input['sslmode']) : 'require';
    }
    // A blank password field means "keep the saved one".
    $sentPass = isset($input['password']) ? (string) $input['password'] : '';
    $candidate['password'] = $sentPass !== ''
        ? $sentPass
        : (isset($existing['password']) ? $existing['password'] : '');
}

if (storage_is_cloud($driver)) {
    $candidate['url'] = isset($input['url']) ? trim((string) $input['url']) : '';
    if ($candidate['url'] !== '' && !preg_match('#^https?://#i', $candidate['url'])) {
        $candidate['url'] = 'https://' . $candidate['url'];
    }
    // A blank key field means "keep the saved one".
    $sentKey = isset($input['apiKey']) ? trim((string) $input['apiKey']) : '';
    $candidate['apiKey'] = $sentKey !== ''
        ? $sentKey
        : (isset($existing['apiKey']) ? $existing['apiKey'] : '');

    if ($candidate['url'] === '') {
        http_response_code(200);
        echo json_encode(['success' => false, 'message' => 'يرجى إدخال رابط الخدمة.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($driver !== 'firebase' && $candidate['apiKey'] === '') {
        http_response_code(200);
        echo json_encode(['success' => false, 'message' => 'يرجى إدخال المفتاح أو التوكن.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

$action = isset($input['action']) ? $input['action'] : 'save';

// Always verify the connection before committing to it, so a client
// can never lock themselves out with bad credentials.
if ($driver !== 'json') {
    try {
        if (storage_is_cloud($driver)) {
            storage_cloud_read($candidate);   // throws on any failure
        } else {
            $pdo = storage_pdo($candidate);
            $pdo->query('SELECT 1');
        }
    } catch (Exception $e) {
        http_response_code(200);
        echo json_encode([
            'success' => false,
            'message' => 'فشل الاتصال بقاعدة البيانات: ' . $e->getMessage(),
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

if ($action === 'test') {
    echo json_encode([
        'success' => true,
        'message' => 'الاتصال بقاعدة البيانات ناجح ✅',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// Carry the existing site content over to the new destination so
// switching databases never appears to wipe the site.
$existingData = storage_read();

if (!storage_save_settings($candidate)) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'تعذر حفظ إعدادات قاعدة البيانات (تحقق من صلاحيات مجلد data).',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (is_array($existingData) && !empty($existingData)) {
    storage_write($existingData);
}

echo json_encode([
    'success' => true,
    'driver'  => $driver,
    'message' => 'تم الاتصال وحفظ الإعدادات ونقل بياناتك بنجاح ✅',
], JSON_UNESCAPED_UNICODE);
