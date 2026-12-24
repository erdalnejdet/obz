<?php

use PHPMailer\PHPMailer\Exception;
use PHPMailer\PHPMailer\PHPMailer;

require __DIR__ . '/PHPMailer/Exception.php';
require __DIR__ . '/PHPMailer/PHPMailer.php';
require __DIR__ . '/PHPMailer/SMTP.php';

date_default_timezone_set('Europe/Istanbul');

function wants_json()
{
    $accept = isset($_SERVER['HTTP_ACCEPT']) ? $_SERVER['HTTP_ACCEPT'] : '';
    return strpos($accept, 'application/json') !== false;
}

function respond($ok, $message, $status = 200)
{
    http_response_code($status);
    header('X-Content-Type-Options: nosniff');
    if (wants_json()) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(array('ok' => $ok, 'message' => $message), JSON_UNESCAPED_UNICODE);
        exit;
    }

    header('Content-Type: text/html; charset=utf-8');
    $title = $ok ? 'Talebiniz alındı' : 'Gönderilemedi';
    $color = $ok ? '#1c2f59' : '#d70827';
    echo '<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'
        . htmlspecialchars($title, ENT_QUOTES, 'UTF-8')
        . '</title></head><body style="margin:0;font-family:Arial,sans-serif;background:#f4f7fb;color:#16213a">'
        . '<main style="max-width:520px;margin:12vh auto;padding:32px;background:#fff;border-radius:16px">'
        . '<h1 style="margin:0 0 12px;font-size:28px;color:' . $color . '">' . htmlspecialchars($title, ENT_QUOTES, 'UTF-8') . '</h1>'
        . '<p style="margin:0 0 20px;line-height:1.5">' . htmlspecialchars($message, ENT_QUOTES, 'UTF-8') . '</p>'
        . '<a href="./" style="color:#1c2f59;font-weight:700">Sayfaya dön</a></main></body></html>';
    exit;
}

function field($key)
{
    if (!isset($_POST[$key]) || is_array($_POST[$key])) {
        return '';
    }
    return trim(str_replace(array("\r", "\n"), '', (string) $_POST[$key]));
}

function esc($value)
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function text_length($value)
{
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Geçersiz istek.', 405);
}

if (field('hp_field') !== '') {
    respond(true, 'Teşekkürler! Talebiniz iletildi, ekibimiz sizi arayacak.');
}

$formType = field('type');
$labels = array(
    'randevu-form' => 'Ön değerlendirme formu',
    'modal-form' => 'Hızlı talep formu',
);
if (!isset($labels[$formType])) {
    respond(false, 'Geçersiz form.', 400);
}

$name = field('name');
$phone = field('tel');
if ($phone === '') {
    $phone = field('phone');
}
$email = field('mail');
if ($email === '') {
    $email = field('email');
}
$branch = field('branch');
$boyRaw = str_replace(',', '.', field('boy'));
$kiloRaw = str_replace(',', '.', field('kilo'));
$kvkk = field('kvkk');
$page = field('page');
if ($page === '') {
    $page = field('url');
}
$utm = field('utm');

if (text_length($name) < 3 || text_length($name) > 120) {
    respond(false, 'Lütfen ad soyad girin.', 422);
}
$digits = preg_replace('/\D+/', '', $phone);
if ($digits === null || strlen($digits) < 10 || strlen($digits) > 15) {
    respond(false, 'Lütfen geçerli bir telefon numarası girin.', 422);
}
if ($kvkk === '') {
    respond(false, 'Devam etmek için aydınlatma metnini onaylayın.', 422);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(false, 'E-posta adresi geçersiz.', 422);
}
if (text_length($branch) > 120) {
    $branch = '';
}
if (text_length($utm) > 300) {
    $utm = substr($utm, 0, 300);
}
if (!filter_var($page, FILTER_VALIDATE_URL) || !preg_match('#^https?://#i', $page)) {
    $page = '';
}

$boy = '';
$kilo = '';
$vki = '';
if (is_numeric($boyRaw) && is_numeric($kiloRaw)) {
    $boyNum = (float) $boyRaw;
    $kiloNum = (float) $kiloRaw;
    if ($boyNum >= 120 && $boyNum <= 230 && $kiloNum >= 30 && $kiloNum <= 350) {
        $boy = (string) (int) round($boyNum);
        $kilo = (string) (int) round($kiloNum);
        $vki = number_format($kiloNum / pow($boyNum / 100, 2), 1, ',', '');
    }
}

$configPath = __DIR__ . '/mail-config.php';
if (!is_file($configPath)) {
    respond(false, 'Mail sunucusu henüz yapılandırılmadı.', 503);
}
$config = require $configPath;
foreach (array('host', 'port', 'username', 'password', 'from_email', 'from_name', 'to_email', 'to_name') as $key) {
    if (!isset($config[$key]) || $config[$key] === '') {
        respond(false, 'Mail sunucusu henüz yapılandırılmadı.', 503);
    }
}

$rows = array(
    'Ad Soyad' => esc($name),
    'Telefon' => esc($phone),
    'E-posta' => esc($email),
    'Boy' => $boy !== '' ? esc($boy) . ' cm' : '',
    'Kilo' => $kilo !== '' ? esc($kilo) . ' kg' : '',
    'VKİ' => esc($vki),
    'Yöntem' => esc($branch),
    'Form' => esc($labels[$formType]),
    'Sayfa' => $page !== '' ? '<a href="' . esc($page) . '" style="color:#1c2f59">' . esc($page) . '</a>' : '',
    'Kampanya' => esc($utm),
    'KVKK onayı' => 'Evet',
);

$bodyRows = '';
foreach ($rows as $label => $value) {
    if ($value === '') {
        continue;
    }
    $bodyRows .= '<tr>'
        . '<td style="padding:12px 16px;border-bottom:1px solid #e7ebf1;color:#5c6b82;font-family:Arial,Helvetica,sans-serif;font-size:14px;width:160px;vertical-align:top"><b>' . esc($label) . '</b></td>'
        . '<td style="padding:12px 16px;border-bottom:1px solid #e7ebf1;color:#16213a;font-family:Arial,Helvetica,sans-serif;font-size:15px;vertical-align:top">' . $value . '</td>'
        . '</tr>';
}

$html = '<!DOCTYPE html><html lang="tr"><body style="margin:0;padding:0;background:#eef3f8">'
    . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f8;padding:24px 12px"><tr><td align="center">'
    . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden">'
    . '<tr><td style="background:#1c2f59;padding:28px 24px;color:#ffffff;font-family:Arial,Helvetica,sans-serif">'
    . '<p style="margin:0 0 8px;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:#28bbc5">İstanbul Cerrahi Hastanesi</p>'
    . '<h1 style="margin:0;font-size:28px;font-weight:700">Yeni ön değerlendirme talebi</h1>'
    . '</td></tr>'
    . '<tr><td style="padding:8px 8px 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' . $bodyRows . '</table></td></tr>'
    . '<tr><td style="padding:0 24px 24px;color:#5c6b82;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5">'
    . 'Bu ileti ' . esc($labels[$formType]) . ' üzerinden ' . date('d/m/Y H:i') . ' tarihinde gönderildi. Hasta sağlık verisi içerir; yalnızca ön değerlendirme için kullanın.'
    . '</td></tr></table></td></tr></table></body></html>';

$subject = 'İstanbul Cerrahi ' . $labels[$formType] . ' ' . date('d/m/Y H:i');

try {
    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = $config['host'];
    $mail->Port = (int) $config['port'];
    $mail->SMTPAuth = true;
    $mail->Username = $config['username'];
    $mail->Password = $config['password'];
    $mail->SMTPSecure = isset($config['secure']) ? $config['secure'] : 'tls';
    $mail->CharSet = 'UTF-8';
    $mail->Timeout = 20;
    if (!empty($config['allow_self_signed'])) {
        $mail->SMTPOptions = array(
            'ssl' => array(
                'verify_peer' => false,
                'verify_peer_name' => false,
                'allow_self_signed' => true,
            ),
        );
    }
    $mail->setFrom($config['from_email'], $config['from_name']);
    $mail->addAddress($config['to_email'], $config['to_name']);
    if ($email !== '') {
        $mail->addReplyTo($email, $name);
    }
    $mail->Subject = $subject;
    $mail->isHTML(true);
    $mail->Body = $html;
    $mail->AltBody = "Ad Soyad: {$name}\nTelefon: {$phone}\nE-posta: {$email}\nBoy: {$boy}\nKilo: {$kilo}\nVKİ: {$vki}\nYöntem: {$branch}\nForm: {$labels[$formType]}\nSayfa: {$page}\nKampanya: {$utm}\n";
    $mail->send();
} catch (Exception $e) {
    @file_put_contents(__DIR__ . '/mail-error.log', date('c') . ' ' . $e->getMessage() . "\n", FILE_APPEND | LOCK_EX);
    respond(false, 'Talebiniz şu an iletilemedi. Lütfen 444 44 24’ü arayın veya WhatsApp’tan yazın.', 500);
}

respond(true, 'Teşekkürler! Talebiniz iletildi, ekibimiz sizi arayacak.');
