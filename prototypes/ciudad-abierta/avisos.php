<?php
// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Llegan los avisos de problemas desde cualquier móvil u ordenador a un sitio donde revisarlos juntos?
// Date: 2027-01-02
// BUZÓN DE AVISOS. Cualquiera que juegue puede enviar uno; leerlos pide una clave, y aquí solo está su huella.
// Se guardan en avisos_datos/, que la publicación no toca. Para revisarlos: fuentes/avisos.py
// POST texto JSON -> guarda un aviso.  Con la cabecera X-Clave: ?accion=lista, ?accion=foto&n=3, y por POST ?accion=estado o borrar.
const HUELLA_CLAVE = 'e8e69ed246e07d648d82d107046a35e0849219a74c0851042e992724dd8fbcb8';
const FOTO_MAX = 700000, PENDIENTES_MAX = 400, TOTAL_MAX = 3000, POR_HORA = 25, POR_DIA_TODOS = 200;
const CATEGORIAS = ['carretera', 'edificios', 'vehiculos', 'movimiento', 'jugabilidad', 'graficos', 'sonido', 'otro'];
const CABEZA = "<?php http_response_code(404); exit; __halt_compiler(); ?>\n"; // si alguien abre el archivo, no ve nada

ini_set('display_errors', '0');
header('Access-Control-Allow-Origin: *'); // también se avisa desde el juego abierto con doble clic; no hay sesión que robar
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function responder($codigo, $datos) { http_response_code($codigo); header('Content-Type: application/json; charset=utf-8'); echo json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); exit; }
function leer($f) { $t = @file_get_contents($f); if ($t === false) return null; $i = strpos($t, "\n"); return json_decode(substr($t, $i + 1), true); }
function escribir($f, $d) { $t = CABEZA . json_encode($d, JSON_HEX_TAG | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); $tmp = $f . '.tmp.php'; if (@file_put_contents($tmp, $t) !== strlen($t) || !@rename($tmp, $f)) { @unlink($tmp); responder(500, ['error' => 'No se ha podido guardar']); } }
function texto($v, $max) { if (!is_string($v)) return ''; $v = preg_replace('/[\x00-\x08\x0B-\x1F\x7F]/', '', $v); return preg_match('//u', $v) && preg_match('/^.{0,' . $max . '}/us', $v, $m) ? trim($m[0]) : ''; }
function archivos($dir) { $l = glob($dir . '/aviso-*.php') ?: []; return array_values(array_filter($l, function ($f) { return substr($f, -8) !== '.tmp.php'; })); }

$dir = __DIR__ . '/avisos_datos';
if (!is_dir($dir) && !@mkdir($dir, 0755) && !is_dir($dir)) responder(500, ['error' => 'No se puede crear la carpeta']);
if (!file_exists($dir . '/.htaccess')) @file_put_contents($dir . '/.htaccess', "Require all denied\n");
if (!file_exists($dir . '/index.php')) @file_put_contents($dir . '/index.php', CABEZA);
$candado = fopen($dir . '/candado.php', 'c'); if (!$candado || !flock($candado, LOCK_EX)) responder(500, ['error' => 'No se puede escribir']);
$accion = isset($_GET['accion']) ? $_GET['accion'] : ''; $post = $_SERVER['REQUEST_METHOD'] === 'POST';

// ---- Revisar: solo con la clave
if ($accion !== '') {
  if (!hash_equals(HUELLA_CLAVE, hash('sha256', isset($_SERVER['HTTP_X_CLAVE']) ? $_SERVER['HTTP_X_CLAVE'] : ''))) responder(403, ['error' => 'Falta la clave']);
  if ($accion === 'lista') { $l = []; foreach (archivos($dir) as $f) { $a = leer($f); if (!$a) continue; $a['foto'] = !empty($a['foto']); unset($a['id']); $l[] = $a; } usort($l, function ($a, $b) { return $a['n'] - $b['n']; }); responder(200, ['avisos' => $l]); }
  $n = (int)(isset($_GET['n']) ? $_GET['n'] : 0); $f = null; foreach (archivos($dir) as $g) if (strpos(basename($g), sprintf('aviso-%05d-', $n)) === 0) $f = $g;
  if (!$f || !($a = leer($f))) responder(404, ['error' => 'No existe']);
  if ($accion === 'foto') { if (empty($a['foto'])) responder(404, ['error' => 'Sin captura']); header('Content-Type: image/jpeg'); echo base64_decode($a['foto']); exit; }
  if ($accion === 'estado' && $post) { $e = isset($_GET['estado']) ? $_GET['estado'] : ''; if (!in_array($e, ['pendiente', 'corregido', 'descartado'], true)) responder(400, ['error' => 'Estado desconocido']); $a['estado'] = $e; $a['nota'] = texto(isset($_GET['nota']) ? $_GET['nota'] : '', 300); escribir($f, $a); responder(200, ['n' => $n, 'estado' => $e]); }
  if ($accion === 'borrar' && $post) { unlink($f); responder(200, ['n' => $n, 'borrado' => true]); }
  responder(400, ['error' => 'Acción desconocida']);
}

// ---- Recibir un aviso
if (!$post) responder(405, ['error' => 'Aquí solo se envían avisos']);
$crudo = file_get_contents('php://input', false, null, 0, 1200000); $d = strlen($crudo) < 1200000 ? json_decode($crudo, true) : null;
if (!is_array($d)) responder(400, ['error' => 'Aviso ilegible']);
$id = isset($d['id']) && is_string($d['id']) && preg_match('/^[a-z0-9]{16,40}$/', $d['id']) ? $d['id'] : '';
if (!$id || !in_array(isset($d['categoria']) ? $d['categoria'] : '', CATEGORIAS, true)) responder(400, ['error' => 'Aviso incompleto']);
// El mismo aviso enviado dos veces, porque se cortó la respuesta, cuenta una
$todos = archivos($dir); foreach ($todos as $f) if (substr($f, -strlen("-$id.php")) === "-$id.php") responder(200, ['n' => (int)substr(basename($f), 6, 5)]);
$foto = ''; if (!empty($d['foto']) && is_string($d['foto'])) { $b = base64_decode(preg_replace('#^data:image/jpeg;base64,#', '', $d['foto']), true); $m = $b !== false && strlen($b) <= FOTO_MAX ? @getimagesizefromstring($b) : false; if ($m && $m[2] === IMAGETYPE_JPEG && $m[0] <= 2000 && $m[1] <= 2000) $foto = base64_encode($b); }

// Límites contra el abuso. De la dirección solo se guarda una huella, y como mucho una hora
$fc = $dir . '/control.php'; $c = leer($fc) ?: ['n' => 0, 'sal' => bin2hex(random_bytes(16)), 'ips' => [], 'dia' => '', 'hoy' => 0]; $ahora = time(); $hoy = gmdate('Y-m-d');
foreach ($c['ips'] as $k => $v) { $v = array_values(array_filter($v, function ($t) use ($ahora) { return $t > $ahora - 3600; })); if ($v) $c['ips'][$k] = $v; else unset($c['ips'][$k]); }
if ($c['dia'] !== $hoy) { $c['dia'] = $hoy; $c['hoy'] = 0; }
$ip = substr(hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? '', $c['sal']), 0, 16);
if (count($c['ips'][$ip] ?? []) >= POR_HORA || $c['hoy'] >= POR_DIA_TODOS) responder(429, ['error' => 'Demasiados avisos seguidos']);
if (count($todos) >= PENDIENTES_MAX) { $p = 0; foreach ($todos as $f) { $a = leer($f); if ($a && $a['estado'] === 'pendiente') $p++; } if ($p >= PENDIENTES_MAX || count($todos) >= TOTAL_MAX) responder(429, ['error' => 'El buzón está lleno']); }

$sitio = []; $s = isset($d['sitio']) && is_array($d['sitio']) ? $d['sitio'] : [];
foreach (['x', 'y', 'z', 'rumbo', 'camR', 'camP', 'kmh'] as $k) if (isset($s[$k]) && (is_int($s[$k]) || is_float($s[$k]))) $sitio[$k] = round($s[$k], 2);
foreach (['calle', 'modo', 'vehiculo', 'vista', 'reloj', 'clima', 'calidad', 'version', 'huella', 'uso', 'pantalla', 'mapa'] as $k) if (!empty($s[$k])) $sitio[$k] = texto($s[$k], 80);
$c['n']++; $c['hoy']++; $c['ips'][$ip][] = $ahora; escribir($fc, $c);
escribir(sprintf('%s/aviso-%05d-%s.php', $dir, $c['n'], $id), ['n' => $c['n'], 'id' => $id, 'fecha' => gmdate('c'), 'estado' => 'pendiente', 'categoria' => $d['categoria'], 'texto' => texto($d['texto'] ?? '', 1000), 'sitio' => $sitio, 'foto' => $foto]);
responder(201, ['n' => $c['n']]);
