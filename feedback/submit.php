<?php
/**
 * Bochek Games feedback proxy.
 *
 * Same-origin ONLY. Receives one validated feedback note from a game page and
 * forwards it to the Bochek Brain game-feedback service with a per-game server
 * credential. The browser never sees the credential. This file stores no raw
 * notes; it keeps only hashed idempotency receipts and hashed rate-limit hits.
 */
declare(strict_types=1);

const FB_SCHEMA_VERSION = 1;
const FB_MAX_BODY_BYTES = 8192;
const FB_MIN_MESSAGE_LENGTH = 3;
const FB_MAX_MESSAGE_LENGTH = 1000;
const FB_RATE_WINDOW_SECONDS = 600;
const FB_RATE_MAX_WINDOW = 5;
const FB_RATE_DAY_SECONDS = 86400;
const FB_RATE_MAX_DAY = 20;
const FB_RECEIPT_TTL_SECONDS = 604800;
const FB_DEFAULT_API_BASE = 'https://ai.bochek.com';
const FB_DEFAULT_PUBLIC_ORIGIN = 'https://games.bochek.com';
const FB_DEFAULT_CREDENTIAL_DIR_REL = '/.bochek-private/games-feedback';
const FB_FORWARD_PATH = '/v1/games-feedback/notes';

/**
 * Per-game allowlist. Add a new Codex game here before enabling its feedback
 * button. Categories must match BOCHEK_FEEDBACK_CATEGORIES in feedback.js.
 */
const FB_GAME_ALLOWLIST = array(
    'game_prism_vault' => array(
        'versions' => array('20261224b'),
        'categories' => array('bug', 'idea', 'praise', 'other'),
        'messages' => array('min' => 3, 'max' => 1000),
        'max_level' => 12,
    ),
    'game_rush_hour_loop' => array(
        'versions' => array('2.1.1'),
        'categories' => array('bug', 'idea', 'praise', 'other'),
        'messages' => array('min' => 3, 'max' => 1000),
        'max_level' => 0,
    ),
    'game_mosaic_of_crowns' => array(
        'versions' => array('1.2.1'),
        'categories' => array('bug', 'idea', 'praise', 'other'),
        'messages' => array('min' => 3, 'max' => 1000),
        'max_level' => 0,
    ),
);

function fb_send_headers(): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
    header('X-Frame-Options: DENY');
    header('Vary: Origin');
}

function fb_respond(int $status, array $body, array $headers = array()): void
{
    http_response_code($status);
    fb_send_headers();
    foreach ($headers as $header) {
        header($header);
    }
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function fb_fail(int $status, string $code, array $headers = array()): void
{
    fb_respond($status, array('ok' => false, 'sent' => false, 'error' => $code), $headers);
}

function fb_env(string $name): ?string
{
    $value = getenv($name);
    if ($value === false) {
        return null;
    }
    $value = trim($value);
    return $value === '' ? null : $value;
}

function fb_is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    return isset($_SERVER['SERVER_PORT']) && (string) $_SERVER['SERVER_PORT'] === '443';
}

function fb_is_loopback_host(string $host): bool
{
    return $host === '127.0.0.1' || $host === '::1' || $host === 'localhost';
}

function fb_allowed_origin(): string
{
    $origin = fb_env('BOCHEK_FEEDBACK_ALLOWED_ORIGIN');
    if ($origin === null) {
        return FB_DEFAULT_PUBLIC_ORIGIN;
    }
    $origin = rtrim($origin, '/');
    if (!preg_match('#^https?://(?:[a-z0-9-]+\.)*[a-z0-9-]+(?::\d{1,5})?$#i', $origin)) {
        fb_fail(503, 'feedback_not_configured');
    }
    return $origin;
}

function fb_is_local_origin(string $origin): bool
{
    return (bool) preg_match('#^http://(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$#i', $origin);
}

function fb_path_is_inside(string $path, string $root): bool
{
    $realRoot = realpath($root);
    $realPath = realpath($path);
    if ($realRoot === false || $realPath === false) {
        return false;
    }
    $realRoot = rtrim($realRoot, DIRECTORY_SEPARATOR);
    if ($realRoot === '') {
        return false;
    }
    return $realPath === $realRoot || strpos($realPath, $realRoot . DIRECTORY_SEPARATOR) === 0;
}

function fb_path_has_symlink(string $path): bool
{
    $current = rtrim($path, DIRECTORY_SEPARATOR);
    while ($current !== '' && $current !== DIRECTORY_SEPARATOR) {
        if (is_link($current)) {
            return true;
        }
        $parent = dirname($current);
        if ($parent === $current) {
            break;
        }
        $current = $parent;
    }
    return false;
}

function fb_state_dir(): string
{
    $dir = fb_env('BOCHEK_FEEDBACK_STATE_DIR');
    if ($dir === null) {
        $dir = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'bochek-games-feedback-' . substr(hash('sha256', __DIR__), 0, 12);
    }
    if (fb_path_has_symlink($dir)) {
        error_log('bochek-feedback: state directory must not be a symlink');
        fb_fail(503, 'feedback_not_configured');
    }
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
        error_log('bochek-feedback: state directory is not available');
        fb_fail(503, 'feedback_not_configured');
    }
    if (fb_path_has_symlink($dir)) {
        error_log('bochek-feedback: state directory must not be a symlink');
        fb_fail(503, 'feedback_not_configured');
    }
    $real = realpath($dir);
    if ($real === false || !is_writable($real)) {
        error_log('bochek-feedback: state directory is not writable');
        fb_fail(503, 'feedback_not_configured');
    }
    $docroot = isset($_SERVER['DOCUMENT_ROOT']) ? (string) $_SERVER['DOCUMENT_ROOT'] : '';
    if ($docroot !== '' && fb_path_is_inside($real, $docroot)) {
        error_log('bochek-feedback: state directory must be outside the web root');
        fb_fail(503, 'feedback_not_configured');
    }
    @chmod($real, 0700);
    return $real;
}

function fb_salt(string $stateDir): string
{
    $file = $stateDir . DIRECTORY_SEPARATOR . 'salt';
    if (is_file($file)) {
        $salt = @file_get_contents($file);
        if (is_string($salt)) {
            $salt = trim($salt);
            if (preg_match('/^[0-9a-f]{64}$/', $salt)) {
                return $salt;
            }
        }
        error_log('bochek-feedback: state salt is invalid');
        fb_fail(503, 'feedback_not_configured');
    }
    $salt = bin2hex(random_bytes(32));
    $handle = @fopen($file, 'x');
    if ($handle !== false) {
        fwrite($handle, $salt);
        fflush($handle);
        fclose($handle);
        @chmod($file, 0600);
        return $salt;
    }
    // Another request created the salt first.
    $salt = @file_get_contents($file);
    if (!is_string($salt) || !preg_match('/^[0-9a-f]{64}$/', trim($salt))) {
        error_log('bochek-feedback: state salt could not be created');
        fb_fail(503, 'feedback_not_configured');
    }
    return trim($salt);
}

function fb_auth_header_line(string $game): array
{
    $file = fb_env('BOCHEK_FEEDBACK_CREDENTIAL_FILE');
    $gameFile = null;
    if ($file === null) {
        $dir = fb_env('BOCHEK_FEEDBACK_CREDENTIAL_DIR');
        if ($dir === null) {
            $dir = dirname(__DIR__, 3) . FB_DEFAULT_CREDENTIAL_DIR_REL;
        }
        $gameFile = rtrim($dir, '/\\') . DIRECTORY_SEPARATOR . $game . '.json';
    } else {
        $gameFile = $file;
    }

    if (!is_file($gameFile)) {
        error_log('bochek-feedback: credential file is missing');
        fb_fail(503, 'feedback_not_configured');
    }
    $real = realpath($gameFile);
    if ($real === false) {
        error_log('bochek-feedback: credential path is invalid');
        fb_fail(503, 'feedback_not_configured');
    }
    $docroot = isset($_SERVER['DOCUMENT_ROOT']) ? (string) $_SERVER['DOCUMENT_ROOT'] : '';
    if ($docroot !== '' && fb_path_is_inside($real, $docroot)) {
        error_log('bochek-feedback: credential must be outside the web root');
        fb_fail(503, 'feedback_not_configured');
    }
    clearstatcache(true, $real);
    $perms = @fileperms($real);
    if ($perms === false || (($perms & 0777) !== 0600)) {
        error_log('bochek-feedback: credential file permissions must be 0600');
        fb_fail(503, 'feedback_not_configured');
    }
    if (function_exists('posix_geteuid')) {
        $owner = @fileowner($real);
        if ($owner === false || $owner !== posix_geteuid()) {
            error_log('bochek-feedback: credential file owner does not match the PHP user');
            fb_fail(503, 'feedback_not_configured');
        }
    }
    $raw = @file_get_contents($real);
    if (!is_string($raw) || $raw === '' || strlen($raw) > 4096) {
        error_log('bochek-feedback: credential file is unreadable');
        fb_fail(503, 'feedback_not_configured');
    }
    $raw = trim($raw);
    $token = '';
    $authHeader = 'Authorization';
    $authScheme = 'Bearer';
    if ($raw !== '' && substr($raw, 0, 1) === '{') {
        $cfg = json_decode($raw, true, 4);
        if (!is_array($cfg) || !isset($cfg['token']) || !is_string($cfg['token']) || trim($cfg['token']) === '') {
            error_log('bochek-feedback: credential JSON is invalid');
            fb_fail(503, 'feedback_not_configured');
        }
        $token = trim($cfg['token']);
        if (isset($cfg['authHeader'])) {
            if (!is_string($cfg['authHeader']) || !preg_match('/^[A-Za-z0-9-]{1,64}$/', $cfg['authHeader'])) {
                error_log('bochek-feedback: credential authHeader is invalid');
                fb_fail(503, 'feedback_not_configured');
            }
            $authHeader = $cfg['authHeader'];
        }
        if (isset($cfg['authScheme'])) {
            if (!is_string($cfg['authScheme']) || ($cfg['authScheme'] !== '' && !preg_match('/^[A-Za-z][A-Za-z0-9._-]{0,31}$/', $cfg['authScheme']))) {
                error_log('bochek-feedback: credential authScheme is invalid');
                fb_fail(503, 'feedback_not_configured');
            }
            $authScheme = $cfg['authScheme'];
        }
    } else {
        $token = $raw;
    }
    if ($token === '' || preg_match('/[\r\n]/', $token)) {
        error_log('bochek-feedback: credential token is invalid');
        fb_fail(503, 'feedback_not_configured');
    }
    $line = $authHeader . ': ' . ($authScheme !== '' ? $authScheme . ' ' : '') . $token;
    return array('line' => $line);
}

function fb_api_base(): string
{
    $base = fb_env('BOCHEK_FEEDBACK_API_BASE');
    if ($base === null) {
        return FB_DEFAULT_API_BASE;
    }
    $base = rtrim($base, '/');
    // Production is fixed to https://ai.bochek.com. Only a loopback mock may
    // override this, so user input can never turn the proxy into an SSRF tool.
    if ($base !== FB_DEFAULT_API_BASE && !preg_match('#^http://(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$#', $base)) {
        error_log('bochek-feedback: API base override is not allowed');
        fb_fail(503, 'feedback_not_configured');
    }
    return $base;
}

function fb_parse_json_object(string $raw): array
{
    $object = json_decode($raw, false, 8);
    if (!($object instanceof stdClass)) {
        fb_fail(400, 'invalid_json');
    }
    $data = json_decode($raw, true, 8);
    if (!is_array($data)) {
        fb_fail(400, 'invalid_json');
    }
    return $data;
}

function fb_validate_note(array $data): array
{
    $allowedKeys = array('schemaVersion', 'noteUuid', 'game', 'version', 'category', 'message', 'level', 'timestamp');
    foreach (array_keys($data) as $key) {
        if (!is_string($key) || !in_array($key, $allowedKeys, true)) {
            fb_fail(400, 'invalid_fields');
        }
    }
    foreach (array('schemaVersion', 'noteUuid', 'game', 'version', 'category', 'message') as $required) {
        if (!array_key_exists($required, $data)) {
            fb_fail(400, 'missing_field');
        }
    }
    if (!is_int($data['schemaVersion']) || $data['schemaVersion'] !== FB_SCHEMA_VERSION) {
        fb_fail(400, 'invalid_schema_version');
    }
    if (!is_string($data['noteUuid']) || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i', $data['noteUuid'])) {
        fb_fail(400, 'invalid_note_uuid');
    }
    $noteUuid = strtolower($data['noteUuid']);

    if (!is_string($data['game']) || !array_key_exists($data['game'], FB_GAME_ALLOWLIST)) {
        fb_fail(400, 'invalid_game');
    }
    $game = $data['game'];
    $rules = FB_GAME_ALLOWLIST[$game];

    if (!is_string($data['version']) || !in_array($data['version'], $rules['versions'], true)) {
        fb_fail(400, 'invalid_version');
    }
    $version = $data['version'];

    if (!is_string($data['category']) || !in_array($data['category'], $rules['categories'], true)) {
        fb_fail(400, 'invalid_category');
    }
    $category = $data['category'];

    if (!is_string($data['message']) || $data['message'] === '' || preg_match('//u', $data['message']) !== 1) {
        fb_fail(400, 'invalid_message');
    }
    $message = str_replace("\r\n", "\n", $data['message']);
    $message = str_replace("\r", "\n", $message);
    if (preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $message)) {
        fb_fail(400, 'invalid_message');
    }
    $message = trim($message);
    $length = function_exists('mb_strlen') ? mb_strlen($message, 'UTF-8') : strlen($message);
    if ($length < $rules['messages']['min'] || $length > $rules['messages']['max']) {
        fb_fail(400, 'invalid_message_length');
    }

    $level = null;
    if (array_key_exists('level', $data) && $data['level'] !== null) {
        if (!is_int($data['level']) || $data['level'] < 1 || $data['level'] > $rules['max_level']) {
            fb_fail(400, 'invalid_level');
        }
        $level = $data['level'];
    }

    if (array_key_exists('timestamp', $data) && $data['timestamp'] !== null) {
        if (!is_string($data['timestamp']) || strlen($data['timestamp']) > 40 || !preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/', $data['timestamp'])) {
            fb_fail(400, 'invalid_timestamp');
        }
        // Accepted for contract compatibility, but the server sets the trusted
        // timestamp when it forwards the note.
    }

    return array(
        'noteUuid' => $noteUuid,
        'game' => $game,
        'version' => $version,
        'category' => $category,
        'message' => $message,
        'level' => $level,
    );
}

function fb_payload_hash(array $note): string
{
    $canonical = json_encode(array(
        $note['game'],
        $note['version'],
        $note['category'],
        $note['message'],
        $note['level'],
    ), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    return hash('sha256', (string) $canonical);
}

function fb_receipt_file(string $stateDir, string $salt, string $noteUuid): string
{
    $dir = $stateDir . DIRECTORY_SEPARATOR . 'accepted';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
        error_log('bochek-feedback: receipt directory is not available');
        fb_fail(503, 'feedback_not_configured');
    }
    @chmod($dir, 0700);
    return $dir . DIRECTORY_SEPARATOR . hash('sha256', $salt . '|receipt|' . $noteUuid) . '.json';
}

function fb_receipt_lookup(string $stateDir, string $salt, string $noteUuid, string $payloadHash): string
{
    $file = fb_receipt_file($stateDir, $salt, $noteUuid);
    if (!is_file($file)) {
        return 'missing';
    }
    $raw = @file_get_contents($file);
    $receipt = is_string($raw) ? json_decode($raw, true) : null;
    if (!is_array($receipt) || !isset($receipt['at']) || !is_int($receipt['at']) || !isset($receipt['payload']) || !is_string($receipt['payload'])) {
        return 'missing';
    }
    if ($receipt['at'] < time() - FB_RECEIPT_TTL_SECONDS) {
        @unlink($file);
        return 'missing';
    }
    return hash_equals($receipt['payload'], $payloadHash) ? 'duplicate' : 'conflict';
}

function fb_receipt_store(string $stateDir, string $salt, string $noteUuid, string $payloadHash): void
{
    $file = fb_receipt_file($stateDir, $salt, $noteUuid);
    $data = json_encode(array('at' => time(), 'payload' => $payloadHash));
    if ($data === false || @file_put_contents($file, $data, LOCK_EX) === false) {
        error_log('bochek-feedback: receipt could not be stored');
        fb_fail(503, 'feedback_not_configured');
    }
    @chmod($file, 0600);

    // Light periodic cleanup so hashed receipts do not grow without limit.
    if (function_exists('random_int') && random_int(1, 25) === 1) {
        $cutoff = time() - FB_RECEIPT_TTL_SECONDS;
        $files = glob($stateDir . DIRECTORY_SEPARATOR . 'accepted' . DIRECTORY_SEPARATOR . '*.json');
        if (is_array($files)) {
            foreach (array_slice($files, 0, 500) as $old) {
                $mtime = @filemtime($old);
                if ($mtime !== false && $mtime < $cutoff) {
                    @unlink($old);
                }
            }
        }
    }
}

function fb_rate_limit(string $stateDir, string $salt, string $ip): void
{
    $key = hash('sha256', $salt . '|ip|' . $ip);
    $file = $stateDir . DIRECTORY_SEPARATOR . 'rate-' . $key . '.json';
    $handle = @fopen($file, 'c+');
    if ($handle === false) {
        error_log('bochek-feedback: rate-limit store is not writable');
        fb_fail(503, 'feedback_not_configured');
    }
    if (!flock($handle, LOCK_EX)) {
        fclose($handle);
        error_log('bochek-feedback: rate-limit lock failed');
        fb_fail(503, 'feedback_not_configured');
    }
    $now = time();
    $raw = stream_get_contents($handle);
    $stored = is_string($raw) ? json_decode($raw, true) : null;
    $hits = array();
    if (is_array($stored) && isset($stored['hits']) && is_array($stored['hits'])) {
        foreach ($stored['hits'] as $hit) {
            if (is_int($hit) && $hit > $now - FB_RATE_DAY_SECONDS && $hit <= $now + 60) {
                $hits[] = $hit;
            }
        }
    }
    $windowHits = array();
    foreach ($hits as $hit) {
        if ($hit > $now - FB_RATE_WINDOW_SECONDS) {
            $windowHits[] = $hit;
        }
    }
    $retryAfter = 0;
    if (count($windowHits) >= FB_RATE_MAX_WINDOW) {
        $retryAfter = max(1, min($windowHits) + FB_RATE_WINDOW_SECONDS - $now);
    } elseif (count($hits) >= FB_RATE_MAX_DAY) {
        $retryAfter = max(1, min($hits) + FB_RATE_DAY_SECONDS - $now);
    }
    if ($retryAfter > 0) {
        flock($handle, LOCK_UN);
        fclose($handle);
        fb_fail(429, 'rate_limited', array('Retry-After: ' . $retryAfter));
    }
    $hits[] = $now;
    $encoded = json_encode(array('hits' => $hits));
    if ($encoded === false) {
        flock($handle, LOCK_UN);
        fclose($handle);
        fb_fail(503, 'feedback_not_configured');
    }
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, $encoded);
    fflush($handle);
    @chmod($file, 0600);
    flock($handle, LOCK_UN);
    fclose($handle);
}

function fb_forward(string $url, string $authLine, string $json): array
{
    $headers = array(
        'Content-Type: application/json',
        'Accept: application/json',
        'Expect:',
        $authLine,
    );
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        if ($ch === false) {
            return array('status' => 0, 'error' => 'network');
        }
        curl_setopt_array($ch, array(
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $json,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADER => false,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_MAXREDIRS => 0,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 12,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_USERAGENT => 'BochekGames-Feedback/1.0',
            CURLOPT_FORBID_REUSE => true,
        ));
        $body = curl_exec($ch);
        $errno = curl_errno($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        if ($body === false) {
            return array('status' => 0, 'error' => $errno === CURLE_OPERATION_TIMEDOUT ? 'timeout' : 'network');
        }
        return array('status' => $status, 'body' => substr((string) $body, 0, 4096));
    }

    // Fallback for hosts without cURL.
    $context = stream_context_create(array(
        'http' => array(
            'method' => 'POST',
            'header' => implode("\r\n", $headers),
            'content' => $json,
            'timeout' => 12,
            'ignore_errors' => true,
            'follow_location' => 0,
            'max_redirects' => 0,
            'protocol_version' => 1.1,
        ),
        'ssl' => array(
            'verify_peer' => true,
            'verify_peer_name' => true,
        ),
    ));
    $body = @file_get_contents($url, false, $context);
    if ($body === false) {
        return array('status' => 0, 'error' => 'network');
    }
    $status = 0;
    if (isset($http_response_header) && is_array($http_response_header) && isset($http_response_header[0]) && preg_match('#\s(\d{3})\s#', $http_response_header[0], $match)) {
        $status = (int) $match[1];
    }
    return array('status' => $status, 'body' => substr((string) $body, 0, 4096));
}

// ---------------------------------------------------------------------------
// Request handling
// ---------------------------------------------------------------------------

if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
    fb_fail(405, 'method_not_allowed', array('Allow: POST'));
}
if (isset($_SERVER['QUERY_STRING']) && $_SERVER['QUERY_STRING'] !== '') {
    fb_fail(400, 'query_not_allowed');
}

$allowedOrigin = fb_allowed_origin();
$localTestOrigin = fb_is_local_origin($allowedOrigin);
if (!fb_is_https()) {
    $localTestMode = $localTestOrigin
        && fb_env('BOCHEK_FEEDBACK_ALLOW_LOCAL_HTTP') === '1'
        && fb_is_loopback_host((string) ($_SERVER['REMOTE_ADDR'] ?? ''));
    if (!$localTestMode) {
        fb_fail(403, 'https_required');
    }
}

$origin = isset($_SERVER['HTTP_ORIGIN']) ? (string) $_SERVER['HTTP_ORIGIN'] : '';
if ($origin === '' || !hash_equals($allowedOrigin, $origin)) {
    fb_fail(403, 'origin_not_allowed');
}
$fetchSite = isset($_SERVER['HTTP_SEC_FETCH_SITE']) ? (string) $_SERVER['HTTP_SEC_FETCH_SITE'] : '';
if ($fetchSite !== '' && $fetchSite !== 'same-origin') {
    fb_fail(403, 'origin_not_allowed');
}
$csrfHeader = isset($_SERVER['HTTP_X_BOCHEK_FEEDBACK']) ? (string) $_SERVER['HTTP_X_BOCHEK_FEEDBACK'] : '';
if ($csrfHeader !== '1') {
    fb_fail(403, 'csrf_header_missing');
}

$contentType = isset($_SERVER['CONTENT_TYPE']) ? trim((string) $_SERVER['CONTENT_TYPE']) : '';
if (!preg_match('#^application/json(?:\s*;\s*charset=utf-8)?$#i', $contentType)) {
    fb_fail(415, 'unsupported_media_type');
}
$contentLength = isset($_SERVER['CONTENT_LENGTH']) ? (int) $_SERVER['CONTENT_LENGTH'] : 0;
if ($contentLength > FB_MAX_BODY_BYTES) {
    fb_fail(413, 'payload_too_large');
}
$raw = file_get_contents('php://input', false, null, 0, FB_MAX_BODY_BYTES + 1);
if (!is_string($raw) || $raw === '') {
    fb_fail(400, 'invalid_json');
}
if (strlen($raw) > FB_MAX_BODY_BYTES) {
    fb_fail(413, 'payload_too_large');
}

$data = fb_parse_json_object($raw);
$note = fb_validate_note($data);
$payloadHash = fb_payload_hash($note);

// Load configuration before touching state or the upstream service.
$credential = fb_auth_header_line($note['game']);
$apiBase = fb_api_base();
$stateDir = fb_state_dir();
$salt = fb_salt($stateDir);

$receipt = fb_receipt_lookup($stateDir, $salt, $note['noteUuid'], $payloadHash);
if ($receipt === 'duplicate') {
    fb_respond(202, array('ok' => true, 'sent' => true, 'duplicate' => true));
}
if ($receipt === 'conflict') {
    fb_fail(409, 'duplicate_conflict');
}

$ip = isset($_SERVER['REMOTE_ADDR']) ? (string) $_SERVER['REMOTE_ADDR'] : 'unknown';
fb_rate_limit($stateDir, $salt, $ip);

$payload = array(
    'schemaVersion' => FB_SCHEMA_VERSION,
    'noteUuid' => $note['noteUuid'],
    'game' => $note['game'],
    'version' => $note['version'],
    'category' => $note['category'],
    'message' => $note['message'],
);
if ($note['level'] !== null) {
    $payload['level'] = (string) $note['level'];
}
$payload['timestamp'] = gmdate('Y-m-d\TH:i:s\Z');
$json = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
if ($json === false) {
    fb_fail(503, 'feedback_not_configured');
}

$upstream = fb_forward($apiBase . FB_FORWARD_PATH, $credential['line'], $json);
$status = isset($upstream['status']) ? (int) $upstream['status'] : 0;

if ($status === 202) {
    fb_receipt_store($stateDir, $salt, $note['noteUuid'], $payloadHash);
    fb_respond(202, array('ok' => true, 'sent' => true, 'duplicate' => false));
}
if ($status === 400 || $status === 422) {
    fb_fail(422, 'submission_rejected');
}
if ($status === 429) {
    fb_fail(429, 'upstream_rate_limited', array('Retry-After: 60'));
}
if ($status === 401 || $status === 403) {
    error_log('bochek-feedback: upstream rejected the server credential (status ' . $status . ')');
    fb_fail(503, 'feedback_unavailable');
}
if ($status === 0) {
    error_log('bochek-feedback: upstream request failed');
    $error = isset($upstream['error']) && $upstream['error'] === 'timeout' ? 'upstream_timeout' : 'upstream_unreachable';
    fb_fail($error === 'upstream_timeout' ? 504 : 502, $error);
}
error_log('bochek-feedback: upstream returned status ' . $status);
fb_fail(502, 'upstream_error');
