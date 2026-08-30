<?php
/**
 * Storage abstraction layer.
 * ------------------------------------------------------------
 * All site data (config, cards, stats, cardStats) is stored as a
 * single JSON document. This layer decides WHERE that document
 * lives, so the rest of the API never cares which database a
 * particular client chose.
 *
 * TRADITIONAL (need a PHP extension on the host):
 *   json     - data/site_data.json   (default; works everywhere)
 *   sqlite   - data/site_data.db     (pdo_sqlite)
 *   mysql    - MySQL / MariaDB       (pdo_mysql)
 *   pgsql    - PostgreSQL            (pdo_pgsql)
 *
 * CLOUD (plain HTTPS; work on hosts with no DB extensions at all):
 *   supabase - Supabase REST (PostgREST)
 *   firebase - Firebase Realtime Database REST
 *   upstash  - Upstash Redis REST
 *
 * Every non-json driver mirrors writes to data/site_data.json as a
 * local backup, so an outage can never leave the public site blank.
 */

function storage_config_path()
{
    return __DIR__ . '/../data/db_config.json';
}

function storage_ensure_data_dir()
{
    $dir = __DIR__ . '/../data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    return $dir;
}

function storage_settings()
{
    $defaults = ['driver' => 'json'];
    $path = storage_config_path();
    if (!file_exists($path)) {
        return $defaults;
    }
    $cfg = json_decode((string) @file_get_contents($path), true);
    if (!is_array($cfg) || empty($cfg['driver'])) {
        return $defaults;
    }
    return array_merge($defaults, $cfg);
}

function storage_save_settings(array $settings)
{
    storage_ensure_data_dir();
    return @file_put_contents(
        storage_config_path(),
        json_encode($settings, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        LOCK_EX
    ) !== false;
}

// =================================================================
// HTTP helper (used by the cloud drivers)
// =================================================================

/**
 * Minimal HTTP client that works with either cURL or allow_url_fopen,
 * because shared hosts often disable one or the other.
 */
function storage_http($method, $url, $headers = array(), $body = null, $timeout = 12)
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_CUSTOMREQUEST  => $method,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => $timeout,
            CURLOPT_CONNECTTIMEOUT => $timeout,
            CURLOPT_HTTPHEADER     => $headers,
            CURLOPT_SSL_VERIFYPEER => true,
        ));
        if ($body !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
        }
        $resp = curl_exec($ch);
        if ($resp === false) {
            $err = curl_error($ch);
            curl_close($ch);
            throw new RuntimeException('فشل الاتصال بالشبكة: ' . $err);
        }
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        return array('status' => $status, 'body' => (string) $resp);
    }

    if (!ini_get('allow_url_fopen')) {
        throw new RuntimeException('الاستضافة لا تدعم cURL ولا allow_url_fopen، لذا لا يمكن استخدام القواعد السحابية.');
    }

    $hdr = implode("\r\n", $headers);
    $ctx = stream_context_create(array('http' => array(
        'method'        => $method,
        'header'        => $hdr,
        'content'       => $body,
        'timeout'       => $timeout,
        'ignore_errors' => true,
    )));
    $resp = @file_get_contents($url, false, $ctx);
    $status = 0;
    if (isset($http_response_header) && isset($http_response_header[0])
        && preg_match('#\s(\d{3})\s#', $http_response_header[0], $m)) {
        $status = (int) $m[1];
    }
    if ($resp === false) {
        throw new RuntimeException('فشل الاتصال بالخدمة السحابية.');
    }
    return array('status' => $status, 'body' => (string) $resp);
}

// =================================================================
// Traditional drivers (PDO)
// =================================================================

/**
 * Parse a full connection string / URI into host, port, db, user, pass.
 * Lets a client paste the single string that Supabase, Neon, Railway and
 * most managed providers hand out, instead of filling five fields.
 * Accepts: postgres://user:pass@host:5432/dbname?sslmode=require
 *          mysql://user:pass@host:3306/dbname
 */
function storage_parse_connection_string($str)
{
    $str = trim($str);
    if ($str === '' || strpos($str, '://') === false) {
        return null;
    }
    $p = parse_url($str);
    if (!$p || empty($p['host'])) {
        return null;
    }
    $scheme = isset($p['scheme']) ? strtolower($p['scheme']) : '';
    $driver = in_array($scheme, array('postgres', 'postgresql', 'pgsql'), true) ? 'pgsql'
            : (in_array($scheme, array('mysql', 'mariadb'), true) ? 'mysql' : null);
    if ($driver === null) {
        return null;
    }
    $out = array(
        'driver'   => $driver,
        'host'     => $p['host'],
        'port'     => isset($p['port']) ? (string) $p['port'] : ($driver === 'pgsql' ? '5432' : '3306'),
        'database' => isset($p['path']) ? ltrim($p['path'], '/') : '',
        'username' => isset($p['user']) ? urldecode($p['user']) : '',
        'password' => isset($p['pass']) ? urldecode($p['pass']) : '',
    );
    if ($driver === 'pgsql') {
        $out['sslmode'] = 'require';
        if (!empty($p['query'])) {
            parse_str($p['query'], $q);
            if (!empty($q['sslmode'])) {
                $out['sslmode'] = $q['sslmode'];
            }
        }
    }
    return $out;
}

function storage_pdo(array $s)
{
    $driver = isset($s['driver']) ? $s['driver'] : 'json';
    $available = class_exists('PDO') ? PDO::getAvailableDrivers() : array();

    if ($driver === 'sqlite') {
        if (!in_array('sqlite', $available, true)) {
            throw new RuntimeException('استضافتك لا تدعم SQLite (pdo_sqlite غير مفعّل).');
        }
        storage_ensure_data_dir();
        $pdo = new PDO('sqlite:' . __DIR__ . '/../data/site_data.db');
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->exec('CREATE TABLE IF NOT EXISTS site_store (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
        return $pdo;
    }

    if ($driver === 'mysql' || $driver === 'pgsql') {
        if (!in_array($driver, $available, true)) {
            $label = ($driver === 'mysql') ? 'MySQL' : 'PostgreSQL';
            throw new RuntimeException("استضافتك لا تدعم {$label} (pdo_{$driver} غير مفعّل).");
        }

        $host = !empty($s['host']) ? $s['host'] : 'localhost';
        $name = isset($s['database']) ? $s['database'] : '';
        $user = isset($s['username']) ? $s['username'] : '';
        $pass = isset($s['password']) ? $s['password'] : '';
        $port = !empty($s['port']) ? (int) $s['port'] : (($driver === 'mysql') ? 3306 : 5432);

        if ($name === '' || $user === '') {
            throw new RuntimeException('بيانات الاتصال ناقصة (اسم قاعدة البيانات أو المستخدم).');
        }

        if ($driver === 'mysql') {
            $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
        } else {
            $ssl = !empty($s['sslmode']) ? $s['sslmode'] : 'require';
            $dsn = "pgsql:host={$host};port={$port};dbname={$name};sslmode={$ssl}";
        }

        $pdo = new PDO($dsn, $user, $pass, array(
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_TIMEOUT => 8,
        ));

        if ($driver === 'mysql') {
            $pdo->exec('CREATE TABLE IF NOT EXISTS site_store (k VARCHAR(64) NOT NULL PRIMARY KEY, v LONGTEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
        } else {
            $pdo->exec('CREATE TABLE IF NOT EXISTS site_store (k VARCHAR(64) PRIMARY KEY, v TEXT NOT NULL)');
        }
        return $pdo;
    }

    throw new RuntimeException('نوع قاعدة بيانات غير معروف: ' . $driver);
}

// =================================================================
// Cloud drivers (REST over HTTPS)
// =================================================================

function storage_is_cloud($driver)
{
    return in_array($driver, array('supabase', 'firebase', 'upstash'), true);
}

function storage_cloud_read(array $s)
{
    $driver = $s['driver'];
    $url = isset($s['url']) ? rtrim(trim($s['url']), '/') : '';
    $key = isset($s['apiKey']) ? trim($s['apiKey']) : '';

    if ($driver === 'supabase') {
        if ($url === '' || $key === '') {
            throw new RuntimeException('رابط أو مفتاح Supabase مفقود.');
        }
        $r = storage_http('GET', "{$url}/rest/v1/site_configs?key=eq.site_data&select=data", array(
            "apikey: {$key}",
            "Authorization: Bearer {$key}",
        ));
        if ($r['status'] === 404) {
            throw new RuntimeException('جدول site_configs غير موجود. شغّل كود SQL في Supabase أولاً.');
        }
        if ($r['status'] === 401 || $r['status'] === 403) {
            throw new RuntimeException('مفتاح Supabase غير صحيح أو لا يملك صلاحية.');
        }
        if ($r['status'] < 200 || $r['status'] >= 300) {
            throw new RuntimeException("Supabase أعاد الحالة {$r['status']}");
        }
        $rows = json_decode($r['body'], true);
        if (is_array($rows) && isset($rows[0]['data'])) {
            $d = $rows[0]['data'];
            if (is_array($d)) return $d;
            $decoded = json_decode((string) $d, true);
            return is_array($decoded) ? $decoded : array();
        }
        return array();
    }

    if ($driver === 'firebase') {
        if ($url === '') {
            throw new RuntimeException('رابط Firebase مفقود.');
        }
        $auth = ($key !== '') ? '?auth=' . rawurlencode($key) : '';
        $r = storage_http('GET', "{$url}/site_data.json{$auth}");
        if ($r['status'] === 401 || $r['status'] === 403) {
            throw new RuntimeException('Firebase رفض الوصول: تحقق من السر أو قواعد الأمان.');
        }
        if ($r['status'] < 200 || $r['status'] >= 300) {
            throw new RuntimeException("Firebase أعاد الحالة {$r['status']}");
        }
        $d = json_decode($r['body'], true);
        return is_array($d) ? $d : array();
    }

    if ($driver === 'upstash') {
        if ($url === '' || $key === '') {
            throw new RuntimeException('رابط أو توكن Upstash مفقود.');
        }
        $r = storage_http('GET', "{$url}/get/site_data", array("Authorization: Bearer {$key}"));
        if ($r['status'] === 401) {
            throw new RuntimeException('Upstash رفض التوكن. تحقق من REST Token.');
        }
        if ($r['status'] < 200 || $r['status'] >= 300) {
            throw new RuntimeException("Upstash أعاد الحالة {$r['status']}");
        }
        $wrap = json_decode($r['body'], true);
        if (is_array($wrap) && isset($wrap['result']) && $wrap['result'] !== null) {
            $d = json_decode((string) $wrap['result'], true);
            return is_array($d) ? $d : array();
        }
        return array();
    }

    throw new RuntimeException('نوع سحابي غير معروف: ' . $driver);
}

function storage_cloud_write(array $s, array $data)
{
    $driver = $s['driver'];
    $url = isset($s['url']) ? rtrim(trim($s['url']), '/') : '';
    $key = isset($s['apiKey']) ? trim($s['apiKey']) : '';
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

    if ($driver === 'supabase') {
        $payload = json_encode(array(
            'key'        => 'site_data',
            'data'       => $data,
            'updated_at' => date('c'),
        ), JSON_UNESCAPED_UNICODE);
        $r = storage_http('POST', "{$url}/rest/v1/site_configs", array(
            "apikey: {$key}",
            "Authorization: Bearer {$key}",
            'Content-Type: application/json',
            'Prefer: resolution=merge-duplicates',
        ), $payload);
        return $r['status'] >= 200 && $r['status'] < 300;
    }

    if ($driver === 'firebase') {
        $auth = ($key !== '') ? '?auth=' . rawurlencode($key) : '';
        $r = storage_http('PUT', "{$url}/site_data.json{$auth}",
            array('Content-Type: application/json'), $json);
        return $r['status'] >= 200 && $r['status'] < 300;
    }

    if ($driver === 'upstash') {
        $r = storage_http('POST', "{$url}/set/site_data", array(
            "Authorization: Bearer {$key}",
            'Content-Type: text/plain',
        ), $json);
        return $r['status'] >= 200 && $r['status'] < 300;
    }

    return false;
}

// =================================================================
// Public read / write
// =================================================================

function storage_read()
{
    $s = storage_settings();
    $driver = $s['driver'];

    if ($driver === 'json') {
        return storage_read_json_file();
    }

    try {
        if (storage_is_cloud($driver)) {
            $data = storage_cloud_read($s);
            if (empty($data)) {
                // Nothing stored remotely yet: seed from the local mirror so
                // switching providers never appears to wipe the site.
                $seed = storage_read_json_file();
                if (!empty($seed)) {
                    storage_cloud_write($s, $seed);
                    return $seed;
                }
            }
            return $data;
        }

        $pdo = storage_pdo($s);
        $stmt = $pdo->prepare('SELECT v FROM site_store WHERE k = ?');
        $stmt->execute(array('site_data'));
        $row = $stmt->fetchColumn();
        if ($row === false || $row === null) {
            $seed = storage_read_json_file();
            storage_write($seed);
            return $seed;
        }
        $data = json_decode((string) $row, true);
        return is_array($data) ? $data : array();
    } catch (Exception $e) {
        error_log('[storage_read] ' . $e->getMessage());
        // Never let the public site go blank because a database blipped.
        return storage_read_json_file();
    }
}

function storage_write(array $data)
{
    $s = storage_settings();
    $driver = $s['driver'];

    if ($driver === 'json') {
        return storage_write_json_file($data);
    }

    try {
        if (storage_is_cloud($driver)) {
            $ok = storage_cloud_write($s, $data);
            storage_write_json_file($data);
            return $ok;
        }

        $pdo = storage_pdo($s);
        $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

        if ($driver === 'sqlite' || $driver === 'pgsql') {
            $stmt = $pdo->prepare('INSERT INTO site_store (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v');
        } else {
            $stmt = $pdo->prepare('INSERT INTO site_store (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)');
        }
        $stmt->execute(array('site_data', $json));

        storage_write_json_file($data);
        return true;
    } catch (Exception $e) {
        error_log('[storage_write] ' . $e->getMessage());
        return storage_write_json_file($data);
    }
}

function storage_read_json_file()
{
    $file = __DIR__ . '/../data/site_data.json';
    if (!file_exists($file)) {
        return array();
    }
    $data = json_decode((string) @file_get_contents($file), true);
    return is_array($data) ? $data : array();
}

function storage_write_json_file(array $data)
{
    storage_ensure_data_dir();
    return @file_put_contents(
        __DIR__ . '/../data/site_data.json',
        json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE),
        LOCK_EX
    ) !== false;
}

/**
 * Which drivers can this particular host actually run?
 * The admin panel uses this to hide impossible options.
 */
function storage_available_drivers()
{
    $pdo = class_exists('PDO') ? PDO::getAvailableDrivers() : array();
    $canHttp = function_exists('curl_init') || ini_get('allow_url_fopen');
    return array(
        'json'     => true,
        'sqlite'   => in_array('sqlite', $pdo, true),
        'mysql'    => in_array('mysql', $pdo, true),
        'pgsql'    => in_array('pgsql', $pdo, true),
        'supabase' => (bool) $canHttp,
        'firebase' => (bool) $canHttp,
        'upstash'  => (bool) $canHttp,
    );
}
