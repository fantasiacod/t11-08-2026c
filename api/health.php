<?php
/**
 * API: System health check.
 * Lets a client (and you, when supporting them) see exactly what is
 * wrong with their hosting instead of guessing from a blank page.
 */
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-cache, no-store, must-revalidate');

require_once __DIR__ . '/storage.php';

$checks = [];

function add_check(&$checks, $id, $label, $ok, $detail, $fix = '', $severity = 'error')
{
    $checks[] = [
        'id'       => $id,
        'label'    => $label,
        'ok'       => (bool) $ok,
        'detail'   => $detail,
        'fix'      => $fix,
        'severity' => $ok ? 'ok' : $severity,
    ];
}

// --- PHP version -------------------------------------------------
$phpOk = version_compare(PHP_VERSION, '7.4', '>=');
add_check($checks, 'php_version', 'إصدار PHP', $phpOk, 'PHP ' . PHP_VERSION,
    $phpOk ? '' : 'يتطلب الموقع PHP 7.4 أو أحدث. اطلب من الاستضافة ترقية الإصدار.');

// --- Writable data directory -------------------------------------
$dataDir = __DIR__ . '/../data';
if (!is_dir($dataDir)) { @mkdir($dataDir, 0755, true); }
$dataWritable = is_dir($dataDir) && is_writable($dataDir);
add_check($checks, 'data_writable', 'إمكانية الكتابة في مجلد data', $dataWritable,
    $dataWritable ? 'المجلد قابل للكتابة' : 'المجلد غير قابل للكتابة',
    'غيّر صلاحيات مجلد data إلى 755 أو 775 من مدير الملفات في الاستضافة.');

// --- Writable uploads directory ----------------------------------
$upDir = __DIR__ . '/../uploads';
if (!is_dir($upDir)) { @mkdir($upDir, 0755, true); }
$upWritable = is_dir($upDir) && is_writable($upDir);
add_check($checks, 'uploads_writable', 'إمكانية الكتابة في مجلد uploads', $upWritable,
    $upWritable ? 'المجلد قابل للكتابة' : 'المجلد غير قابل للكتابة',
    'غيّر صلاحيات مجلد uploads إلى 755 أو 775، وإلا لن يمكن رفع الصور.');

// --- Sessions working --------------------------------------------
$sessOk = false;
$sessDetail = '';
if (session_status() === PHP_SESSION_NONE) { @session_start(); }
if (session_status() === PHP_SESSION_ACTIVE) {
    $_SESSION['__healthcheck'] = 'ok';
    $sessOk = isset($_SESSION['__healthcheck']);
    $savePath = session_save_path();
    $sessDetail = 'الجلسات تعمل' . ($savePath ? " (مسار الحفظ: {$savePath})" : '');
    unset($_SESSION['__healthcheck']);
} else {
    $sessDetail = 'تعذر بدء الجلسة — تسجيل الدخول لن يعمل';
}
add_check($checks, 'sessions', 'جلسات PHP (تسجيل الدخول)', $sessOk, $sessDetail,
    'تأكد أن مجلد الجلسات قابل للكتابة، أو اطلب من الدعم الفني تفعيل session.save_path.');

// --- Credentials file protected ----------------------------------
$authFile = __DIR__ . '/../data/admin_auth.php';
add_check($checks, 'auth_file', 'ملف بيانات الدخول', file_exists($authFile),
    file_exists($authFile) ? 'موجود ومشفّر (bcrypt)' : 'لم يُنشأ بعد (سيُنشأ عند أول تسجيل دخول)',
    '', 'warning');

// --- Storage driver ----------------------------------------------
$settings = storage_settings();
$drivers  = storage_available_drivers();
$driverOk = !empty($drivers[$settings['driver']]);
add_check($checks, 'storage_driver', 'نوع التخزين الحالي', $driverOk,
    'المستخدم حالياً: ' . $settings['driver'],
    $driverOk ? '' : 'الاستضافة لا تدعم هذا النوع. اختر نوعاً آخر من صفحة قاعدة البيانات.');

// --- Can we actually read/write site data? -----------------------
$rw = false;
$rwDetail = '';
try {
    $probe = storage_read();
    $probe['__healthcheck'] = time();
    $wrote = storage_write($probe);
    $back  = storage_read();
    $rw = $wrote && isset($back['__healthcheck']);
    unset($back['__healthcheck']);
    storage_write($back);
    $rwDetail = $rw ? 'القراءة والكتابة تعملان' : 'فشلت الكتابة الفعلية';
} catch (Exception $e) {
    $rwDetail = 'خطأ: ' . $e->getMessage();
}
add_check($checks, 'storage_rw', 'قراءة وكتابة بيانات الموقع', $rw, $rwDetail,
    'تحقق من صلاحيات مجلد data أو من بيانات الاتصال بقاعدة البيانات.');

// --- Optional extensions -----------------------------------------
add_check($checks, 'pdo_sqlite', 'دعم SQLite', !empty($drivers['sqlite']),
    !empty($drivers['sqlite']) ? 'متاح' : 'غير متاح على هذه الاستضافة',
    'اختياري: لتفعيله اطلب تفعيل إضافة pdo_sqlite.', 'warning');
add_check($checks, 'pdo_mysql', 'دعم MySQL', !empty($drivers['mysql']),
    !empty($drivers['mysql']) ? 'متاح' : 'غير متاح على هذه الاستضافة',
    'اختياري: لتفعيله اطلب تفعيل إضافة pdo_mysql.', 'warning');
add_check($checks, 'pdo_pgsql', 'دعم PostgreSQL', !empty($drivers['pgsql']),
    !empty($drivers['pgsql']) ? 'متاح' : 'غير متاح على هذه الاستضافة',
    'اختياري: لتفعيله اطلب تفعيل إضافة pdo_pgsql.', 'warning');

// Cloud databases only need outbound HTTPS, so they rescue hosts that
// have no database extensions at all.
$canHttp = function_exists('curl_init') || ini_get('allow_url_fopen');
add_check($checks, 'cloud_http', 'دعم القواعد السحابية (Supabase / Firebase / Upstash)', $canHttp,
    $canHttp
        ? ('متاح عبر ' . (function_exists('curl_init') ? 'cURL' : 'allow_url_fopen'))
        : 'غير متاح: لا cURL ولا allow_url_fopen',
    'اطلب من الاستضافة تفعيل إضافة cURL لتتمكن من استخدام القواعد السحابية.');
add_check($checks, 'mbstring', 'إضافة mbstring', function_exists('mb_strlen'),
    function_exists('mb_strlen') ? 'متاحة' : 'غير متاحة (يعمل الموقع ببديل تلقائي)',
    '', 'warning');
add_check($checks, 'finfo', 'إضافة finfo (فحص أنواع الصور)', function_exists('finfo_open'),
    function_exists('finfo_open') ? 'متاحة' : 'غير متاحة (يُستخدم بديل تلقائي)',
    '', 'warning');

// --- HTTPS -------------------------------------------------------
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');
add_check($checks, 'https', 'الاتصال المشفّر HTTPS', $isHttps,
    $isHttps ? 'الموقع يعمل عبر HTTPS' : 'الموقع يعمل عبر HTTP غير المشفّر',
    'فعّل شهادة SSL المجانية من لوحة الاستضافة. بدونها تنتقل كلمة المرور بدون تشفير.',
    'warning');

$errors   = count(array_filter($checks, fn($c) => $c['severity'] === 'error'));
$warnings = count(array_filter($checks, fn($c) => $c['severity'] === 'warning'));

echo json_encode([
    'success'  => true,
    'errors'   => $errors,
    'warnings' => $warnings,
    'checks'   => $checks,
], JSON_UNESCAPED_UNICODE);
