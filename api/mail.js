// Form isteğini alıp SMTP ile e-posta gönderir. mail.php dosyasının Vercel karşılığıdır.
// Ayarlar Vercel'deki ortam değişkenlerinden okunur; şifreyi repoya yazmayın (.env.example).
import nodemailer from 'nodemailer';

const LABELS = {
  'randevu-form': 'Ön değerlendirme formu',
  'modal-form': 'Hızlı talep formu',
  'es-obesidad': 'İspanyolca obezite formu',
  'es-plastica': 'İspanyolca plastik cerrahi formu',
};
const TEXT = {
  tr: {
    ok: 'Teşekkürler! Talebiniz iletildi, ekibimiz sizi arayacak.',
    name: 'Lütfen ad soyad girin.',
    tel: 'Lütfen geçerli bir telefon numarası girin.',
    kvkk: 'Devam etmek için aydınlatma metnini onaylayın.',
    mail: 'E-posta adresi geçersiz.',
    fail: 'Talebiniz şu an iletilemedi. Lütfen 0212 296 94 50 numarasını arayın veya WhatsApp’tan yazın.',
    back: 'Sayfaya dön',
  },
  es: {
    ok: 'Gracias. Hemos recibido su solicitud y nuestro equipo se pondrá en contacto con usted.',
    name: 'Escriba su nombre y apellidos.',
    tel: 'Escriba un teléfono válido, con el prefijo de su país.',
    kvkk: 'Acepte la política de privacidad para continuar.',
    mail: 'El correo electrónico no es válido.',
    fail: 'No hemos podido enviar su solicitud. Escríbanos por WhatsApp o llámenos al +90 212 296 94 50.',
    back: 'Volver a la página',
  },
};
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export async function POST(request) {
  let form;
  try { form = await request.formData(); } catch { form = new FormData(); }
  const field = k => { const v = form.get(k); return typeof v === 'string' ? v.replace(/[\r\n]/g, '').trim() : ''; };
  const lang = field('lang') === 'es' ? 'es' : 'tr';
  const t = TEXT[lang];
  const reply = (status, key) => {
    const ok = status === 200, message = t[key];
    const headers = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' };
    if ((request.headers.get('accept') || '').includes('application/json')) return Response.json({ ok, message }, { status, headers });
    return new Response(`<!DOCTYPE html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${message}</title><body style="font-family:Arial,sans-serif;max-width:520px;margin:12vh auto;padding:24px;color:#1c2f59"><p>${message}</p><a href="/">${t.back}</a></body></html>`,
      { status, headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } });
  };

  if (field('hp_field')) return reply(200, 'ok');
  const label = LABELS[field('type')];
  if (!label) return reply(400, 'fail');

  const name = field('name');
  let phone = field('tel');
  const prefix = field('prefijo');
  if (/^\+\d{1,4}$/.test(prefix) && !/^(\+|00)/.test(phone)) phone = `${prefix} ${phone}`;
  const digits = phone.replace(/\D/g, '').length;
  const email = field('mail');
  if (name.length < 3 || name.length > 120) return reply(422, 'name');
  if (digits < 10 || digits > 15 || phone.length > 40) return reply(422, 'tel');
  if (!field('kvkk')) return reply(422, 'kvkk');
  if (email && (email.length > 254 || !/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]+$/.test(email))) return reply(422, 'mail');

  // Ülke adı: +1 ve +44 gibi kodları birden çok ülke paylaşır.
  const country = /^[\p{L} .,()-]{2,60}$/u.test(field('pais')) ? ` (${field('pais')})` : '';
  const max = (v, n) => (v.length > n ? '' : v);
  const page = /^https?:\/\//i.test(field('page')) ? max(field('page'), 500) : '';
  const cm = Number(field('boy').replace(',', '.')), kg = Number(field('kilo').replace(',', '.'));
  const body = cm >= 120 && cm <= 230 && kg >= 30 && kg <= 350;
  const date = new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'short', timeStyle: 'short' });
  const rows = Object.entries({
    'Ad Soyad': name,
    'Telefon': phone + country,
    'E-posta': email,
    'Boy': body ? `${Math.round(cm)} cm` : '',
    'Kilo': body ? `${Math.round(kg)} kg` : '',
    'VKİ': body ? (kg / (cm / 100) ** 2).toFixed(1).replace('.', ',') : '',
    'Yöntem': max(field('branch'), 120),
    'Not': max(field('nota'), 400),
    'Form': label,
    'Sayfa': page,
    'Kampanya': field('utm').slice(0, 300),
    'KVKK onayı': 'Evet',
  }).filter(([, v]) => v);

  const { SMTP_HOST, SMTP_PORT = '587', SMTP_SECURE = 'tls', SMTP_USER, SMTP_PASS, SMTP_SELF_SIGNED, MAIL_FROM, MAIL_TO } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !MAIL_TO) {
    console.error('Mail ayarı eksik: SMTP_HOST, SMTP_USER, SMTP_PASS ve MAIL_TO gerekli.');
    return reply(503, 'fail');
  }
  try {
    const ssl = SMTP_SECURE === 'ssl';
    await nodemailer.createTransport({
      host: SMTP_HOST, port: Number(SMTP_PORT), secure: ssl, requireTLS: !ssl,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      tls: { rejectUnauthorized: SMTP_SELF_SIGNED !== 'true' },
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 15000,
    }).sendMail({
      from: { name: 'İstanbul Cerrahi Hastanesi', address: MAIL_FROM || SMTP_USER },
      to: MAIL_TO,
      replyTo: email ? { name, address: email } : undefined,
      subject: `İstanbul Cerrahi ${label} ${date}`,
      text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
      html: `<!DOCTYPE html><html lang="tr"><body style="margin:0;background:#eef3f8;padding:24px 12px;font-family:Arial,Helvetica,sans-serif"><table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff">
<tr><td colspan="2" style="background:#1c2f59;padding:28px 24px;color:#fff"><p style="margin:0 0 8px;font-size:13px;color:#28bbc5">İstanbul Cerrahi Hastanesi</p><h1 style="margin:0;font-size:26px">Yeni ön değerlendirme talebi</h1></td></tr>
${rows.map(([k, v]) => `<tr><td style="padding:12px 24px;border-bottom:1px solid #e7ebf1;color:#5c6b82;font-size:14px;width:130px;vertical-align:top"><b>${esc(k)}</b></td><td style="padding:12px 24px;border-bottom:1px solid #e7ebf1;color:#16213a;font-size:15px">${esc(v)}</td></tr>`).join('\n')}
<tr><td colspan="2" style="padding:20px 24px;color:#5c6b82;font-size:13px;line-height:1.5">${esc(label)} üzerinden ${esc(date)} tarihinde gönderildi. Hasta sağlık verisi içerir; yalnızca ön değerlendirme için kullanın.</td></tr></table></body></html>`,
    });
  } catch (err) {
    console.error('Mail gönderilemedi:', err.code || '', err.responseCode || '');
    return reply(500, 'fail');
  }
  return reply(200, 'ok');
}
