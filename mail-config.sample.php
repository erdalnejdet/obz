<?php
/**
 * Örnek SMTP ayarı. Bu dosyayı mail-config.php olarak kopyalayıp doldurun.
 * Şifreyi repoya veya sohbete yazmayın.
 */
return [
    'host' => 'mail.istanbulcerrahi.com.tr',
    'port' => 587,
    'secure' => 'tls',
    'username' => 'info@istanbulcerrahi.com.tr',
    'password' => '',
    'from_email' => 'info@istanbulcerrahi.com.tr',
    'from_name' => 'İstanbul Cerrahi Hastanesi',
    'to_email' => 'erdalnejdet1@gmail.com',
    'to_name' => 'İstanbul Cerrahi İletişim',
    // Sunucu sertifikası kendinden imzalıysa true yapın.
    'allow_self_signed' => true,
];
