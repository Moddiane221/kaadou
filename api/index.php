<?php
/**
 * Taqwim : API du site sur hébergement PHP (Hostinger). Remplace les fonctions Netlify.
 * Routes : /api/login, /api/ads, /ads.txt, /api/content, /api/geo, /api/contact, /api/paytech/*
 * Les secrets et les données sont HORS du dossier public, dans <dossier du domaine>/taqwim-private/ (voir LISEZMOI-HOSTINGER.md).
 */
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');

// ───────────── Configuration et dossiers privés ─────────────
function private_dir(): string {
    $env = getenv('TQ_PRIVATE_DIR');
    if ($env) return rtrim($env, '/');
    $root = rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? ''), '/');
    return dirname($root) . '/taqwim-private';
}
function cfg(string $k, $default = '') {
    static $c = null;
    if ($c === null) {
        $c = [];
        $f = private_dir() . '/config.php';
        if (is_file($f)) { $r = include $f; if (is_array($r)) $c = $r; }
    }
    $v = $c[$k] ?? getenv($k);
    return ($v === false || $v === null || $v === '') ? $default : $v;
}

// ───────────── Réponses ─────────────
function out_json($data, int $status = 200, array $headers = []): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    foreach ($headers as $k => $v) header("$k: $v");
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function body_json(): ?array {
    $raw = file_get_contents('php://input');
    if ($raw === false || strlen($raw) > 300000) return null;
    $d = json_decode($raw, true);
    return is_array($d) ? $d : null;
}
function hdr(string $name): string { return (string)($_SERVER['HTTP_' . strtoupper(str_replace('-', '_', $name))] ?? ''); }
function b64url(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function origin(): string {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || hdr('X-Forwarded-Proto') === 'https';
    return ($https ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'www.kaadou.com');
}

// ───────────── Stockage de fichiers (clé → JSON) ─────────────
function kv_dir(string $store): string {
    $d = private_dir() . '/data/' . preg_replace('/[^a-z0-9_-]/i', '', $store);
    if (!is_dir($d)) @mkdir($d, 0700, true);
    return $d;
}
function kv_path(string $store, string $key): string { return kv_dir($store) . '/' . sha1($key) . '.json'; }
function kv_get(string $store, string $key) {
    $p = kv_path($store, $key);
    if (!is_file($p)) return null;
    $d = json_decode((string)file_get_contents($p), true);
    return is_array($d) && ($d['k'] ?? null) === $key ? $d['v'] : null;
}
function kv_set(string $store, string $key, $value): bool {
    $p = kv_path($store, $key);
    $tmp = $p . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (file_put_contents($tmp, json_encode(['k' => $key, 'v' => $value], JSON_UNESCAPED_UNICODE), LOCK_EX) === false) return false;
    return rename($tmp, $p);
}
function kv_delete(string $store, string $key): void { $p = kv_path($store, $key); if (is_file($p)) @unlink($p); }
function kv_list(string $store): array {
    $out = [];
    foreach (glob(kv_dir($store) . '/*.json') ?: [] as $f) {
        $d = json_decode((string)file_get_contents($f), true);
        if (is_array($d) && isset($d['k'])) $out[] = $d['k'];
    }
    return $out;
}

// ───────────── Authentification admin ─────────────
const COOKIE_NAME = 'tq_admin';
const SESSION_TTL = 28800;
function admin_password(): string { return (string)cfg('ADMIN_PASSWORD', ''); }
function configured(): bool { return strlen(admin_password()) >= 8; }
function secret(): string { $s = (string)cfg('SESSION_SECRET', ''); return $s !== '' ? $s : 'taqwim|' . admin_password(); }
function mac(string $v): string { return b64url(hash_hmac('sha256', $v, secret(), true)); }
function safe_equal(string $a, string $b): bool { return hash_equals(hash_hmac('sha256', $a, 'cmp', true), hash_hmac('sha256', $b, 'cmp', true)); }
function set_session_cookie(string $value, int $maxAge): void {
    setcookie(COOKIE_NAME, $value, ['expires' => $maxAge > 0 ? time() + $maxAge : 1, 'path' => '/', 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
}
function is_admin(): bool {
    if (!configured()) return false;
    $c = $_COOKIE[COOKIE_NAME] ?? '';
    if (!is_string($c) || strpos($c, '.') === false) return false;
    [$exp, $sig] = explode('.', $c, 2);
    if ($exp === '' || $sig === '' || !hash_equals(mac($exp), $sig)) return false;
    return (int)$exp > time();
}
function guard_write(): bool {
    if (hdr('X-Requested-With') !== 'taqwim') return false;
    $o = hdr('Origin');
    if ($o === '') return true;
    return (parse_url($o, PHP_URL_HOST) ?: '') === (parse_url(origin(), PHP_URL_HOST) ?: '-');
}

// ───────────── Configuration des publicités ─────────────
const SLOT_IDS = ['top', 'mid', 'bottom'];
const DEFAULT_CLIENT = 'ca-pub-8417437223756934';
const OFFICIAL_KEYS = ['newyear', 'achoura', 'magal', 'gamou', 'miraj', 'ramadan', 'qadr', 'korite', 'arafat', 'tabaski'];
function empty_slot(string $id): array { return ['id' => $id, 'enabled' => false, 'type' => 'code', 'code' => '', 'image' => '', 'link' => '', 'alt' => '', 'adslot' => '']; }
function clean_official($o): array {
    $out = [];
    if (is_array($o)) foreach (OFFICIAL_KEYS as $k) if (isset($o[$k]) && is_string($o[$k]) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $o[$k])) $out[$k] = $o[$k];
    return $out ?: new stdClass();
}
function read_config(): array {
    $raw = kv_get('config', 'config');
    $base = ['slots' => array_map('empty_slot', SLOT_IDS), 'adsTxt' => '', 'adsenseClient' => DEFAULT_CLIENT, 'autoAds' => true, 'official' => new stdClass()];
    if (!is_array($raw) || !isset($raw['slots']) || !is_array($raw['slots'])) return $base;
    $slots = [];
    foreach (SLOT_IDS as $id) {
        $found = [];
        foreach ($raw['slots'] as $s) if (is_array($s) && ($s['id'] ?? null) === $id) { $found = $s; break; }
        $slots[] = array_merge(empty_slot($id), array_intersect_key($found, empty_slot($id)), ['id' => $id]);
    }
    $base['slots'] = $slots;
    $base['adsTxt'] = is_string($raw['adsTxt'] ?? null) ? $raw['adsTxt'] : '';
    $cl = $raw['adsenseClient'] ?? '';
    $base['adsenseClient'] = is_string($cl) && preg_match('/^ca-pub-\d{10,20}$/', $cl) ? $cl : DEFAULT_CLIENT;
    $base['autoAds'] = ($raw['autoAds'] ?? true) !== false;
    $base['official'] = clean_official($raw['official'] ?? null);
    return $base;
}
function https_or_empty(string $u): bool { if ($u === '') return true; return strtolower((string)parse_url($u, PHP_URL_SCHEME)) === 'https'; }
function validate_ads(array $b): array {
    if (!isset($b['slots']) || !is_array($b['slots'])) return ['error' => 'Données invalides.'];
    $slots = [];
    foreach (SLOT_IDS as $id) {
        $s = [];
        foreach ($b['slots'] as $x) if (is_array($x) && ($x['id'] ?? null) === $id) { $s = $x; break; }
        $type = ($s['type'] ?? '') === 'image' ? 'image' : (($s['type'] ?? '') === 'adsense' ? 'adsense' : 'code');
        $slot = [
            'id' => $id, 'enabled' => ($s['enabled'] ?? false) === true, 'type' => $type,
            'code' => is_string($s['code'] ?? null) ? $s['code'] : '',
            'image' => is_string($s['image'] ?? null) ? trim($s['image']) : '',
            'link' => is_string($s['link'] ?? null) ? trim($s['link']) : '',
            'alt' => is_string($s['alt'] ?? null) ? mb_substr(trim($s['alt']), 0, 200) : '',
            'adslot' => is_string($s['adslot'] ?? null) ? trim($s['adslot']) : '',
        ];
        if ($slot['adslot'] !== '' && !preg_match('/^\d{6,20}$/', $slot['adslot'])) return ['error' => "L'identifiant de bloc AdSense (emplacement « $id ») ne contient que des chiffres."];
        if (mb_strlen($slot['code']) > 20000) return ['error' => "Le code de l'emplacement « $id » dépasse 20 000 caractères."];
        if (strlen($slot['image']) > 2000 || strlen($slot['link']) > 2000) return ['error' => 'Adresse trop longue.'];
        if (!https_or_empty($slot['image']) || !https_or_empty($slot['link'])) return ['error' => "Les adresses de l'image et du lien doivent commencer par https://."];
        if ($slot['enabled'] && $type === 'code' && trim($slot['code']) === '') return ['error' => "Collez le code de l'annonce, ou désactivez l'emplacement « $id »."];
        if ($slot['enabled'] && $type === 'image' && $slot['image'] === '') return ['error' => "Ajoutez l'adresse de l'image, ou désactivez l'emplacement « $id »."];
        $slots[] = $slot;
    }
    $client = is_string($b['adsenseClient'] ?? null) ? trim($b['adsenseClient']) : '';
    if ($client !== '' && !preg_match('/^ca-pub-\d{10,20}$/', $client)) return ['error' => "L'identifiant d'éditeur AdSense doit ressembler à ca-pub-1234567890123456."];
    foreach ($slots as $sl) if ($sl['enabled'] && $sl['type'] === 'adsense' && ($client === '' || $sl['adslot'] === '')) return ['error' => "Pour l'emplacement « {$sl['id']} », renseignez l'identifiant d'éditeur AdSense et l'identifiant de bloc."];
    $adsTxt = is_string($b['adsTxt'] ?? null) ? trim(str_replace("\r\n", "\n", $b['adsTxt'])) : '';
    if (mb_strlen($adsTxt) > 5000) return ['error' => 'Le fichier ads.txt dépasse 5 000 caractères.'];
    return ['value' => ['slots' => $slots, 'adsTxt' => $adsTxt, 'adsenseClient' => $client, 'autoAds' => ($b['autoAds'] ?? false) === true, 'official' => clean_official($b['official'] ?? null)]];
}

function route_ads(): void {
    $m = $_SERVER['REQUEST_METHOD'];
    if ($m === 'GET') {
        $cfg = read_config();
        if (($_GET['all'] ?? '') === '1') { if (!is_admin()) out_json(['error' => 'Non connecté.'], 401); out_json($cfg); }
        $slots = array_values(array_filter($cfg['slots'], fn($s) => $s['enabled']));
        out_json(['client' => $cfg['adsenseClient'], 'autoAds' => $cfg['autoAds'], 'official' => $cfg['official'], 'slots' => $slots], 200, ['Cache-Control' => 'public, max-age=60']);
    }
    if ($m === 'PUT') {
        if (!is_admin()) out_json(['error' => 'Non connecté.'], 401);
        if (!guard_write()) out_json(['error' => 'Requête refusée.'], 403);
        $b = body_json(); if ($b === null) out_json(['error' => 'Requête invalide.'], 400);
        $r = validate_ads($b); if (isset($r['error'])) out_json(['error' => $r['error']], 400);
        if (!kv_set('config', 'config', $r['value'])) out_json(['error' => "Écriture impossible : vérifiez les droits du dossier taqwim-private."], 500);
        out_json(['ok' => true]);
    }
    out_json(['error' => 'Méthode non autorisée.'], 405);
}
function route_adstxt(): void {
    $cfg = read_config();
    $t = $cfg['adsTxt'] ?: ($cfg['adsenseClient'] ? 'google.com, ' . preg_replace('/^ca-/', '', $cfg['adsenseClient']) . ', DIRECT, f08c47fec0942fa0' : '');
    header('Content-Type: text/plain; charset=utf-8');
    if ($t === '') { http_response_code(404); echo 'Not found'; exit; }
    header('Cache-Control: public, max-age=300');
    echo $t . "\n"; exit;
}

// ───────────── Connexion ─────────────
function route_login(): void {
    $m = $_SERVER['REQUEST_METHOD'];
    if ($m !== 'POST' && $m !== 'DELETE') out_json(['error' => 'Méthode non autorisée.'], 405);
    if (!guard_write()) out_json(['error' => 'Requête refusée.'], 403);
    if ($m === 'DELETE') { set_session_cookie('', 0); out_json(['ok' => true]); }
    if (!configured()) out_json(['error' => "Compte admin non configuré : créez le fichier taqwim-private/config.php avec ADMIN_PASSWORD (8 caractères minimum), voir LISEZMOI-HOSTINGER.md."], 503);
    $b = body_json(); if ($b === null) out_json(['error' => 'Requête invalide.'], 400);
    $ok = safe_equal(mb_substr((string)($b['user'] ?? ''), 0, 100), (string)cfg('ADMIN_USER', 'admin')) & safe_equal(mb_substr((string)($b['password'] ?? ''), 0, 200), admin_password());
    if (!$ok) { usleep(900000); out_json(['error' => 'Identifiant ou mot de passe incorrect.'], 401); }
    $exp = (string)(time() + SESSION_TTL);
    set_session_cookie($exp . '.' . mac($exp), SESSION_TTL);
    out_json(['ok' => true]);
}

// ───────────── Contenu modifiable (textes) ─────────────
function content_key($p): ?string {
    if ($p === '*') return 'global';
    if (!is_string($p) || $p === '' || $p[0] !== '/' || strlen($p) > 200 || preg_match('/[^A-Za-z0-9\/._%~-]/', $p)) return null;
    $n = preg_replace('#/{2,}#', '/', preg_replace('/index\.html$/', '', $p));
    return 'p:' . $n;
}
function content_clean($o): array {
    $out = ['t' => new stdClass(), 'hide' => [], 'add' => [], 'title' => '', 'desc' => ''];
    if (!is_array($o)) return $out;
    $t = []; $n = 0;
    if (isset($o['t']) && is_array($o['t'])) foreach ($o['t'] as $h => $v) {
        if (!is_string($h) || !preg_match('/^[a-f0-9]{12}$/', $h) || !is_string($v) || $n >= 600) continue;
        $t[$h] = mb_substr($v, 0, 20000); $n++;
    }
    if ($t) $out['t'] = $t;
    if (isset($o['hide']) && is_array($o['hide'])) $out['hide'] = array_slice(array_values(array_unique(array_filter($o['hide'], fn($h) => is_string($h) && preg_match('/^[a-f0-9]{12}$/', $h)))), 0, 600);
    if (isset($o['add']) && is_array($o['add'])) {
        $add = [];
        foreach ($o['add'] as $a) {
            if (!is_array($a) || !is_string($a['after'] ?? null) || !preg_match('/^[a-f0-9]{12}$/', $a['after']) || !is_string($a['html'] ?? null)) continue;
            $add[] = ['after' => $a['after'], 'tag' => ($a['tag'] ?? '') === 'li' ? 'li' : 'p', 'html' => mb_substr($a['html'], 0, 20000)];
            if (count($add) >= 100) break;
        }
        $out['add'] = $add;
    }
    $out['title'] = is_string($o['title'] ?? null) ? trim(mb_substr($o['title'], 0, 160)) : '';
    $out['desc'] = is_string($o['desc'] ?? null) ? trim(mb_substr($o['desc'], 0, 400)) : '';
    return $out;
}
function content_empty(array $o): bool { return !count((array)$o['t']) && !$o['hide'] && !$o['add'] && $o['title'] === '' && $o['desc'] === ''; }
function content_read(string $key): ?array { $v = kv_get('content', $key); return $v === null ? null : content_clean($v); }

function route_content(): void {
    $m = $_SERVER['REQUEST_METHOD'];
    if ($m === 'GET') {
        $admin = is_admin();
        if (($_GET['list'] ?? '') === '1' || ($_GET['export'] ?? '') === '1') {
            if (!$admin) out_json(['error' => 'Non connecté.'], 401);
            $keys = kv_list('content');
            if (($_GET['export'] ?? '') === '1') {
                $all = []; foreach ($keys as $k) $all[$k] = content_read($k);
                out_json(['version' => 1, 'exportedAt' => gmdate('c'), 'content' => $all], 200, ['Content-Disposition' => 'attachment; filename="taqwim-contenu.json"']);
            }
            out_json(['keys' => $keys]);
        }
        $k = content_key($_GET['path'] ?? '/');
        if ($k === null) out_json(['error' => 'Chemin invalide.'], 400);
        if (($_GET['edit'] ?? '') === '1') { if (!$admin) out_json(['error' => 'Non connecté.'], 401); out_json(content_read($k) ?? content_clean(null)); }
        $g = content_read('global'); $p = content_read($k);
        out_json(['global' => $g && !content_empty($g) ? $g : null, 'page' => $p && !content_empty($p) ? $p : null], 200, ['Cache-Control' => 'public, max-age=30']);
    }
    if ($m === 'PUT' || $m === 'DELETE') {
        if (!is_admin()) out_json(['error' => 'Non connecté.'], 401);
        if (!guard_write()) out_json(['error' => 'Requête refusée.'], 403);
        $b = body_json(); if ($b === null) out_json(['error' => 'Requête invalide.'], 400);
        $k = content_key($b['path'] ?? null); if ($k === null) out_json(['error' => 'Chemin invalide.'], 400);
        if ($m === 'DELETE') { kv_delete('content', $k); out_json(['ok' => true, 'removed' => true]); }
        $v = content_clean($b['content'] ?? null);
        if (content_empty($v)) { kv_delete('content', $k); out_json(['ok' => true, 'removed' => true]); }
        if (!kv_set('content', $k, $v)) out_json(['error' => 'Écriture impossible : vérifiez les droits du dossier taqwim-private.'], 500);
        out_json(['ok' => true]);
    }
    out_json(['error' => 'Méthode non autorisée.'], 405);
}

// ───────────── Pays du visiteur (choix de la langue) ─────────────
function route_geo(): void {
    $c = '';
    foreach (['HTTP_CF_IPCOUNTRY', 'HTTP_X_COUNTRY_CODE', 'HTTP_CLOUDFRONT_VIEWER_COUNTRY', 'GEOIP_COUNTRY_CODE', 'HTTP_X_VERCEL_IP_COUNTRY'] as $h) {
        $v = strtoupper(trim((string)($_SERVER[$h] ?? '')));
        if (preg_match('/^[A-Z]{2}$/', $v) && !in_array($v, ['XX', 'T1'], true)) { $c = $v; break; }
    }
    // Option : GEO_LOOKUP = true dans config.php active une recherche par IP (service ipwho.is, aucune donnée stockée).
    if ($c === '' && cfg('GEO_LOOKUP', false)) {
        $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
        if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            $ctx = stream_context_create(['http' => ['timeout' => 2]]);
            $r = @file_get_contents('https://ipwho.is/' . rawurlencode($ip) . '?fields=success,country_code', false, $ctx);
            $d = $r ? json_decode($r, true) : null;
            if (is_array($d) && ($d['success'] ?? false) && preg_match('/^[A-Z]{2}$/', (string)($d['country_code'] ?? ''))) $c = $d['country_code'];
        }
    }
    out_json(['c' => $c], 200, ['Cache-Control' => 'private, no-store']);
}

// ───────────── Formulaire de contact ─────────────
function route_contact(): void {
    $m = $_SERVER['REQUEST_METHOD'];
    if ($m === 'GET') {
        if (!is_admin()) out_json(['error' => 'Non connecté.'], 401);
        $rows = []; foreach (kv_list('messages') as $k) { $v = kv_get('messages', $k); if ($v) $rows[] = $v; }
        usort($rows, fn($a, $b) => strcmp($b['at'], $a['at']));
        out_json(['messages' => array_slice($rows, 0, 200)]);
    }
    if ($m !== 'POST') out_json(['error' => 'Méthode non autorisée.'], 405);
    $ref = hdr('Origin') ?: hdr('Referer');
    if ($ref !== '' && (parse_url($ref, PHP_URL_HOST) ?: '') !== (parse_url(origin(), PHP_URL_HOST) ?: '-')) { http_response_code(403); exit('Refusé'); }
    $go = function (string $to) { header('Location: ' . $to, true, 303); exit; };
    if (trim((string)($_POST['bot-field'] ?? '')) !== '') $go('/contact/merci/'); // robot : on fait semblant
    $nom = trim(preg_replace('/[\r\n]+/', ' ', (string)($_POST['nom'] ?? '')));
    $email = trim((string)($_POST['email'] ?? ''));
    $sujet = trim(preg_replace('/[\r\n]+/', ' ', (string)($_POST['sujet'] ?? '')));
    $msg = trim((string)($_POST['message'] ?? ''));
    if ($nom === '' || mb_strlen($nom) > 80 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 120 || $msg === '' || mb_strlen($msg) > 3000) $go('/contact/?erreur=1');
    // Limite : 5 messages par heure et par adresse IP
    $ip = hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? '') . '|' . secret());
    $times = array_filter((array)(kv_get('rate', $ip) ?? []), fn($t) => $t > time() - 3600);
    if (count($times) >= 5) $go('/contact/?erreur=2');
    $times[] = time(); kv_set('rate', $ip, array_values($times));
    $rec = ['id' => date('YmdHis') . '-' . bin2hex(random_bytes(2)), 'at' => gmdate('c'), 'nom' => $nom, 'email' => $email, 'sujet' => mb_substr($sujet, 0, 80), 'message' => $msg];
    kv_set('messages', $rec['id'], $rec);
    $to = (string)cfg('CONTACT_EMAIL', '');
    if ($to !== '' && filter_var($to, FILTER_VALIDATE_EMAIL)) {
        $host = preg_replace('/^www\./', '', (string)parse_url(origin(), PHP_URL_HOST));
        $headers = "From: Taqwim <no-reply@$host>\r\nReply-To: $email\r\nContent-Type: text/plain; charset=UTF-8\r\n";
        @mail($to, '=?UTF-8?B?' . base64_encode('[Taqwim] ' . ($sujet ?: 'Message')) . '?=', "De : $nom <$email>\nSujet : $sujet\n\n$msg\n", $headers);
    }
    $go('/contact/merci/');
}

// ───────────── Dons PayTech ─────────────
function paytech_verify(array $p, string $key, string $secret): bool {
    if ($key === '' || $secret === '') return false;
    if (!empty($p['hmac_compute'])) {
        $amount = $p['final_item_price'] ?? ($p['item_price'] ?? '');
        $mac = hash_hmac('sha256', $amount . '|' . ($p['ref_command'] ?? '') . '|' . $key, $secret);
        return hash_equals($mac, (string)$p['hmac_compute']);
    }
    if (!empty($p['api_key_sha256']) && !empty($p['api_secret_sha256']))
        return hash_equals(hash('sha256', $key), (string)$p['api_key_sha256']) && hash_equals(hash('sha256', $secret), (string)$p['api_secret_sha256']);
    return false;
}
function route_paytech(string $sub): void {
    $key = (string)cfg('PAYTECH_API_KEY', ''); $secret = (string)cfg('PAYTECH_API_SECRET', '');
    $go = function (string $to) { header('Location: ' . $to, true, 302); header('Cache-Control: no-store'); exit; };
    if ($sub === 'success') $go('/outils/soutenir/?don=ok');
    if ($sub === 'cancel') $go('/outils/soutenir/?don=annule');
    if ($sub === 'create') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') out_json(['error' => 'Méthode non autorisée.'], 405);
        if (hdr('X-Requested-With') !== 'taqwim') out_json(['error' => 'Requête refusée.'], 403);
        if ($key === '' || $secret === '') out_json(['error' => "Les dons ne sont pas encore activés."], 503);
        $b = body_json(); if ($b === null) out_json(['error' => 'Requête invalide.'], 400);
        $amount = (int)round((float)($b['amount'] ?? 0));
        if ($amount < 100 || $amount > 2000000) out_json(['error' => 'Le montant doit être entre 100 et 2000000 FCFA.'], 400);
        $o = origin();
        $ref = 'DON-' . strtoupper(base_convert((string)time(), 10, 36)) . '-' . strtoupper(bin2hex(random_bytes(3)));
        $payload = ['item_name' => 'Don à Taqwim', 'item_price' => $amount, 'currency' => 'XOF', 'ref_command' => $ref, 'command_name' => 'Don libre pour le développement de Taqwim',
            'env' => cfg('PAYTECH_ENV', 'prod') === 'test' ? 'test' : 'prod', 'ipn_url' => $o . '/api/paytech/webhook', 'success_url' => $o . '/api/paytech/success', 'cancel_url' => $o . '/api/paytech/cancel', 'custom_field' => json_encode(['kind' => 'don'])];
        $ch = curl_init('https://paytech.sn/api/payment/request-payment');
        curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_POSTFIELDS => json_encode($payload),
            CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: application/json', 'API_KEY: ' . $key, 'API_SECRET: ' . $secret]]);
        $res = curl_exec($ch); curl_close($ch);
        $d = $res ? json_decode((string)$res, true) : null;
        if (!is_array($d)) out_json(['error' => 'Le service de paiement ne répond pas. Réessayez.'], 502);
        $to = $d['redirect_url'] ?? ($d['redirectUrl'] ?? '');
        if ((int)($d['success'] ?? 0) !== 1 || !is_string($to) || strpos($to, 'https://') !== 0) out_json(['error' => 'Paiement impossible pour le moment.'], 502);
        out_json(['redirect_url' => $to]);
    }
    if ($sub === 'webhook') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') { echo 'OK'; exit; }
        $raw = (string)file_get_contents('php://input');
        if (strlen($raw) > 20000) { http_response_code(403); exit('Forbidden'); }
        $p = stripos(hdr('Content-Type'), 'application/json') !== false ? (json_decode($raw, true) ?: []) : $_POST;
        if (!is_array($p) || !paytech_verify($p, $key, $secret)) { http_response_code(403); exit('Forbidden'); }
        $ref = (string)($p['ref_command'] ?? '');
        if (($p['type_event'] ?? '') === 'sale_complete' && preg_match('/^DON-[A-Z0-9-]{4,40}$/', $ref) && kv_get('dons', $ref) === null) {
            kv_set('dons', $ref, ['ref' => $ref, 'amount' => (int)($p['final_item_price'] ?? ($p['item_price'] ?? 0)), 'currency' => substr((string)($p['currency'] ?? 'XOF'), 0, 6),
                'method' => substr((string)($p['payment_method'] ?? ''), 0, 40), 'env' => ($p['env'] ?? '') === 'test' ? 'test' : 'prod', 'at' => gmdate('c')]);
        }
        echo 'OK'; exit;
    }
    if ($sub === 'stats') {
        if (!is_admin()) out_json(['error' => 'Non connecté.'], 401);
        $rows = []; foreach (array_slice(kv_list('dons'), 0, 500) as $k) { $v = kv_get('dons', $k); if ($v) $rows[] = $v; }
        usort($rows, fn($a, $b) => strcmp($b['at'], $a['at']));
        $real = array_values(array_filter($rows, fn($r) => $r['env'] === 'prod'));
        out_json(['count' => count($real), 'total' => array_sum(array_column($real, 'amount')), 'recent' => array_slice($rows, 0, 30)]);
    }
    out_json(['error' => 'Introuvable.'], 404);
}

// ───────────── Routeur ─────────────
$path = rtrim((string)parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH), '/');
if ($path === '/ads.txt') route_adstxt();
header('X-Content-Type-Options: nosniff');
switch (true) {
    case $path === '/api/login': route_login();
    case $path === '/api/ads': route_ads();
    case $path === '/api/content': route_content();
    case $path === '/api/geo': route_geo();
    case $path === '/api/contact': route_contact();
    case strpos($path, '/api/paytech/') === 0: route_paytech(substr($path, strlen('/api/paytech/')));
    default: out_json(['error' => 'Introuvable.'], 404);
}
