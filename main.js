/* İstanbul Cerrahi – Landing Page etkileşimleri (bağımlılıksız) */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Konu sayfaları alt klasörde: yollar main.js'in bulunduğu klasöre göre çözülür
  const ROOT = new URL('.', document.currentScript.src).href;
  let lastBmi = null, lastBody = null;

  /* ---- Analytics yardımcı (GTM/GA4 varsa dataLayer'a yazar) ---- */
  const track = (event, data = {}) => { (window.dataLayer = window.dataLayer || []).push({ event, ...data }); };
  $$('[data-track]').forEach(a => a.addEventListener('click', () => track(a.dataset.track)));
  $$('a[href^="tel:"]').forEach(a => a.addEventListener('click', () => track('phone_click', { number: a.getAttribute('href') })));

  /* ---- Yıl ---- */
  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---- Header gölgesi + mobil dock + aktif menü ---- */
  const hdr = $('#hdr'), dock = $('.dock'), fab = $('#fab');
  const onScroll = () => {
    const y = scrollY;
    hdr.classList.toggle('is-scrolled', y > 10);
    const nearForm = $('#randevu').getBoundingClientRect();
    const formVisible = nearForm.top < innerHeight && nearForm.bottom > 0;
    dock.classList.toggle('is-on', y > 500 && !formVisible);
    fab?.classList.toggle('is-on', y > 450 && !formVisible);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const navLinks = $$('.nav a');
  const secObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach(a => { const h = a.getAttribute('href'), s = h.startsWith('#') && $(h); if (s) secObs.observe(s); });

  /* ---- Mobil menü ---- */
  const burger = $('#burger'), mnav = $('#mnav');
  const setMenu = open => {
    if (!burger || !mnav) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    hdr.classList.toggle('menu-open', open);
    document.body.classList.toggle('menu-lock', open);
    if (open) { mnav.hidden = false; requestAnimationFrame(() => mnav.classList.add('is-open')); }
    else { mnav.classList.remove('is-open'); setTimeout(() => { if (!mnav.classList.contains('is-open')) mnav.hidden = true; }, 350); }
  };
  burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', mnav || document.createElement('nav')).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 1080) setMenu(false); });

  /* ---- Reveal ---- */
  const revObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); revObs.unobserve(e.target); }
  }), { threshold: .12 });
  $$('.reveal').forEach(el => {
    const sib = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
    el.style.setProperty('--d', Math.min(sib.indexOf(el), 6) * 0.08 + 's');
    revObs.observe(el);
  });

  /* ---- Sayaçlar ---- */
  const fmt = n => n.toLocaleString('tr-TR');
  const count = el => {
    const end = +el.dataset.count, suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = fmt(end) + suf; return; }
    const t0 = performance.now(), dur = 1600;
    const step = t => {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(Math.round(end * e)) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const cObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { count(e.target); cObs.unobserve(e.target); }
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => cObs.observe(el));

  /* ---- H1 kelime döndürücü ---- */
  const words = ['yeni bir başlangıç.', 'sağlıklı kilo.', 'daha hafif yarınlar.', 'kendinize yatırım.'];
  const rw = $('.rotator__word');
  if (rw && !reduce) {
    let i = 0;
    setInterval(() => {
      rw.classList.add('out');
      setTimeout(() => { i = (i + 1) % words.length; rw.textContent = words[i]; rw.classList.remove('out'); rw.style.animation = 'none'; void rw.offsetWidth; rw.style.animation = ''; }, 450);
    }, 2800);
  }

  /* ---- Hero video: yalnızca görünürken, hareket azaltma kapalıyken oynar ---- */
  const hv = $('#heroVid');
  if (hv && !reduce) new IntersectionObserver(([e]) => { e.isIntersecting ? hv.play().catch(() => {}) : hv.pause(); }, { threshold: .2 }).observe(hv);

  /* ---- Sinematik tanıtım oynatıcı ---- */
  const player = $('#player');
  if (player) {
    const video = $('video', player);
    if (video) { $$('.story', player).forEach(s => s.remove()); }
    const stories = $$('.story', player), tabs = $$('[data-go]', player), btn = $('#playBtn');
    const DUR = 5200; let cur = 0, start = performance.now(), paused = reduce, elapsed = 0, visible = false;
    $$('.story__ui--cal i', player).forEach((el, k) => el.style.setProperty('--i', k));
    const go = n => {
      cur = (n + stories.length) % stories.length; start = performance.now(); elapsed = 0;
      stories.forEach((s, k) => s.classList.toggle('is-on', k === cur));
      tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === cur); b.querySelector('i').style.setProperty('--p', k < cur ? 1 : 0); });
    };
    const setPaused = v => {
      paused = v; player.classList.toggle('is-paused', v);
      btn.setAttribute('aria-pressed', String(!v)); btn.setAttribute('aria-label', v ? 'Oynat' : 'Duraklat');
      if (video) v ? video.pause() : video.play();
      if (!v) start = performance.now() - elapsed;
    };
    const tick = t => {
      if (!paused && visible && stories.length) {
        elapsed = t - start;
        const p = Math.min(elapsed / DUR, 1);
        tabs[cur].querySelector('i').style.setProperty('--p', p);
        if (p >= 1) go(cur + 1);
      } else if (paused || !visible) start = t - elapsed;
      requestAnimationFrame(tick);
    };
    tabs.forEach(b => b.addEventListener('click', () => { go(+b.dataset.go); track('reel_chapter', { chapter: b.textContent.trim() }); }));
    btn.addEventListener('click', () => setPaused(!paused));
    player.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') go(cur + 1); else if (e.key === 'ArrowLeft') go(cur - 1);
      else if (e.key === ' ') { e.preventDefault(); setPaused(!paused); }
    });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .35 }).observe(player);
    setPaused(paused); go(0); requestAnimationFrame(tick);
  }

  /* ---- Paket sekmeleri ---- */
  const tabBtns = $$('.tabs [data-tab]');
  tabBtns.forEach(b => b.addEventListener('click', () => {
    tabBtns.forEach(x => x.setAttribute('aria-selected', x === b));
    $$('.pkg').forEach(p => {
      const on = p.dataset.group === b.dataset.tab;
      p.hidden = !on; if (on) { p.classList.remove('is-in'); requestAnimationFrame(() => p.classList.add('is-in')); }
    });
  }));

  /* ---- Modal form ----
     [data-modal] olan tüm CTA'lar modalı açar. data-branch varsa yöntem modal'a ve ana forma işlenir. */
  const modal = $('#leadModal'), mForm = $('#modalForm'), sel = $('#f-branch');
  const defaultSub = $('#m-sub')?.textContent;
  const openModal = (opts = {}) => {
    if (!modal || modal.open) return;
    const sub = $('#m-sub');
    mForm.branch.value = (sel && sel.value) || 'Henüz bilmiyorum, yönlendirilmek istiyorum';
    if (opts.branch) { mForm.branch.value = opts.branch; sub.textContent = `${opts.branch}: bilgilerinizi bırakın, ekibimiz sizi arasın.`; }
    else if (lastBmi) sub.textContent = `VKİ'niz ${lastBmi}. Bilgilerinizi bırakın; obezite ekibimiz size uygun yolu telefonda anlatsın.`;
    else sub.textContent = defaultSub;
    mForm.boy.value = lastBody ? lastBody.cm : ''; mForm.kilo.value = lastBody ? lastBody.kg : '';
    modal.showModal(); document.body.classList.add('modal-open');
    setTimeout(() => mForm.name.focus(), 60);
    track('modal_open', { source: opts.source || 'cta', item: opts.branch || '' });
  };
  const closeModal = () => { modal?.close(); };
  modal?.addEventListener('close', () => document.body.classList.remove('modal-open'));
  modal?.addEventListener('click', e => { if (e.target === modal) closeModal(); }); // arka plana tıkla → kapat
  $$('[data-close]', modal || document).forEach(b => b.addEventListener('click', closeModal));
  $$('[data-modal]').forEach(a => a.addEventListener('click', e => {
    if (!modal) return;
    e.preventDefault();
    const v = a.dataset.branch;
    if (v && sel) sel.value = v;
    if (v) track('select_item', { item: v });
    openModal({ branch: v, source: a.dataset.track || a.className.split(' ')[0] });
  }));

  /* ---- Video penceresi: dosya ancak tıklanınca indirilir ---- */
  const vbox = $('#videoBox'), vv = $('#vboxVideo'); let vBranch = '';
  $$('[data-video]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.video;
    vBranch = b.dataset.branch || '';
    vbox.classList.toggle('vbox--wide', 'wide' in b.dataset);
    $('#vbox-title').textContent = b.dataset.title;
    vv.poster = `${ROOT}assets/video/${id}.jpg`; vv.src = `${ROOT}assets/video/${id}.mp4`;
    vbox.showModal(); document.body.classList.add('modal-open');
    vv.play().catch(() => {});
    track('video_open', { video: id });
  }));
  vbox?.addEventListener('close', () => { vv.pause(); vv.removeAttribute('src'); vv.load(); document.body.classList.remove('modal-open'); });
  vbox?.addEventListener('click', e => { if (e.target === vbox) vbox.close(); });
  $('#vboxClose')?.addEventListener('click', () => vbox.close());
  // dialog 'close' olayı sonradan gelir; formu ondan sonra aç ki kaydırma kilidi kalkmasın
  $('#vboxCta')?.addEventListener('click', () => {
    vbox.addEventListener('close', () => openModal({ branch: vBranch, source: 'video' }), { once: true });
    vbox.close();
  });

  /* ---- Video sahnesi: soldaki oynatıcı + konu listesi ---- */
  const stage = $('#stage');
  if (stage) {
    const sv = $('#stageVid'), cover = $('#stagePlay'), end = $('#stageEnd'), rows = $$('[data-stage]');
    let cur = rows[0];
    const rowOf = b => b.closest('.vrow');
    const load = b => {
      const { stage: id, title, dur } = b.dataset;
      cur = b;
      rows.forEach(r => { rowOf(r).classList.toggle('is-on', r === b); r.setAttribute('aria-expanded', r === b); rowOf(r).style.removeProperty('--p'); });
      sv.pause(); sv.removeAttribute('src'); sv.controls = false; sv.load();
      sv.poster = `${ROOT}assets/video/${id}.jpg`; sv.setAttribute('aria-label', title);
      $('img', cover).src = `${ROOT}assets/video/${id}.webp`;
      $('b', cover).textContent = title; $('small span', cover).textContent = dur;
      cover.setAttribute('aria-label', 'Videoyu oynat: ' + title);
      cover.hidden = false; end.hidden = true;
    };
    const play = () => {
      if (!sv.getAttribute('src')) { sv.src = `${ROOT}assets/video/${cur.dataset.stage}.mp4`; track('video_open', { video: cur.dataset.stage }); }
      cover.hidden = true; end.hidden = true; sv.controls = true;
      sv.play().catch(() => {});
    };
    cover.addEventListener('click', () => { play(); sv.focus({ preventScroll: true }); });
    rows.forEach(b => b.addEventListener('click', () => {
      if (b !== cur) load(b);
      play();
      if (matchMedia('(max-width:900px)').matches) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }));
    sv.addEventListener('timeupdate', () => { if (sv.duration) rowOf(cur).style.setProperty('--p', sv.currentTime / sv.duration); });
    sv.addEventListener('ended', () => {
      if (document.fullscreenElement) document.exitFullscreen?.();
      sv.controls = false; end.hidden = false;
    });
    $('#stageNext').addEventListener('click', () => { load(rows[(rows.indexOf(cur) + 1) % rows.length]); play(); });
    $('#stageCta').addEventListener('click', () => openModal({ branch: cur.dataset.branch || '', source: 'video' }));
    // Oynarken mobil alt şerit videonun ve konu listesinin üstünü örtmesin
    ['play', 'pause', 'ended', 'emptied'].forEach(n => sv.addEventListener(n, () => document.body.classList.toggle('vid-on', !sv.paused && !sv.ended)));
    // Başka bir pencere açılınca ya da sahne ekrandan çıkınca ses arkada sürmesin
    document.addEventListener('click', e => { if (e.target.closest('[data-modal],[data-video]')) sv.pause(); });
    new IntersectionObserver(([x]) => { if (!x.isIntersecting && !document.fullscreenElement) sv.pause(); }).observe(stage);
  }

  /* Çıkış niyeti: masaüstünde imleç sayfadan çıkınca, oturumda 1 kez, 20 sn sonra */
  const t0Page = Date.now();
  document.addEventListener('mouseout', e => {
    if (e.relatedTarget || e.clientY > 10 || matchMedia('(max-width:720px)').matches) return;
    if (Date.now() - t0Page < 20000 || sessionStorage.getItem('exitShown')) return;
    if (document.querySelector('.lead-form.is-sent') || vbox?.open || $('#stageVid')?.paused === false) return;
    sessionStorage.setItem('exitShown', '1');
    openModal({ source: 'exit_intent' });
  });

  /* ---- VKİ hesaplayıcı (gösterge + forma aktarma + fab kişiselleştirme) ---- */
  const bmi = $('#bmi');
  const bmiNum = i => parseFloat(i.value.trim().replace(',', '.')) || 0;
  // Boy "1,70" gibi metre olarak yazılırsa santimetreye çevrilir.
  const bmiRead = () => { const h = bmiNum(bmi.h); return { cm: h > 0 && h < 3 ? Math.round(h * 100) : h, kg: bmiNum(bmi.w) }; };
  const cmOk = cm => cm >= 120 && cm <= 230, kgOk = kg => kg >= 30 && kg <= 350;
  const bmiClear = text => {
    lastBmi = null; lastBody = null;
    bmi.out.textContent = text; bmi.out.classList.remove('is-err');
    $('.gauge__needle', bmi).style.transform = ''; $('.gauge__v b', bmi).textContent = '–';
    $$('.legend li').forEach(li => li.classList.remove('is-on'));
    $('.bmi__send', bmi).hidden = true;
  };
  const bmiShow = ({ cm, kg }) => {
    const v = +(kg / (cm / 100) ** 2).toFixed(1), r = v.toFixed(1).replace('.', ',');
    lastBmi = r; lastBody = { cm, kg };
    let msg, band;
    if (v >= 40) { band = 4; msg = 'Obezite cerrahisi için değerlendirme aralığındasınız.'; }
    else if (v >= 35) { band = 3; msg = 'Kiloya bağlı bir hastalığınız varsa cerrahi değerlendirme önerilebilir.'; }
    else if (v >= 30) { band = 2; msg = 'Metabolik hastalığınız varsa cerrahi ya da kilo yönetimi programı için görüşelim.'; }
    else if (v >= 25) { band = 1; msg = 'Diyetisyen eşliğinde kilo yönetimi programı size uygun olabilir.'; }
    else { band = 0; msg = 'VKİ değeriniz cerrahi aralığın altında.'; }
    bmi.out.innerHTML = `<b>${msg}</b>`; bmi.out.classList.remove('is-err');
    // gösterge: VKİ 18 → -90°, 45 → +90°
    const ang = Math.max(-90, Math.min(90, ((v - 18) / 27) * 180 - 90));
    $('.gauge__needle', bmi).style.transform = `rotate(${ang}deg)`;
    $('.gauge__v b', bmi).textContent = r;
    $$('.legend li').forEach((li, k) => li.classList.toggle('is-on', k === band));
    $('.bmi__send', bmi).hidden = false;
    // forma aktar
    const fh = $('#f-h'), fw = $('#f-w');
    if (fh) fh.value = cm; if (fw) fw.value = kg;
    // sabit butonu kişiselleştir
    const ft = $('#fabTitle'), fs = $('#fabSub');
    if (ft && v >= 30) { ft.textContent = `VKİ ${r}: Ön değerlendirme al`; fs.textContent = 'Ücretsiz · ekibimiz sizi arasın'; }
    return v;
  };
  let bmiTimer, bmiSent;
  const bmiTrack = v => { const k = v.toFixed(1); if (k !== bmiSent) { bmiSent = k; track('bmi_calc', { bmi: +k }); } };
  // Sonuç yazarken kendiliğinden çıkar; düğmeye basmak şart değildir.
  bmi?.addEventListener('input', e => {
    e.target.classList.remove('is-bad'); clearTimeout(bmiTimer);
    const d = bmiRead();
    if (cmOk(d.cm) && kgOk(d.kg)) { const v = bmiShow(d); bmiTimer = setTimeout(() => bmiTrack(v), 1200); }
    else bmiClear(cmOk(d.cm) ? 'Şimdi kilonuzu yazın.' : kgOk(d.kg) ? 'Şimdi boyunuzu yazın.' : 'Boyunuzu ve kilonuzu yazın, sonuç burada görünecek.');
  });
  bmi?.addEventListener('submit', e => {
    e.preventDefault(); clearTimeout(bmiTimer);
    const d = bmiRead(), badH = !cmOk(d.cm), badW = !kgOk(d.kg);
    bmi.h.classList.toggle('is-bad', badH); bmi.w.classList.toggle('is-bad', badW);
    if (badH || badW) {
      bmiClear(badH ? 'Boyunuzu santimetre olarak yazın. Örnek: 170' : 'Kilonuzu yazın. Örnek: 115');
      bmi.out.classList.add('is-err'); (badH ? bmi.h : bmi.w).focus();
      return;
    }
    bmiTrack(bmiShow(d));
    document.activeElement?.blur(); // mobil klavye sonucu kapatmasın
    $('.gauge', bmi).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    fab?.classList.add('nudge'); setTimeout(() => fab?.classList.remove('nudge'), 1000);
  });

  /* ---- Sabit butonu periyodik dürt (dikkat çekici, rahatsız etmeden) ---- */
  if (fab && !reduce) setInterval(() => {
    if (!fab.classList.contains('is-on') || document.hidden) return;
    fab.classList.add('nudge'); setTimeout(() => fab.classList.remove('nudge'), 1000);
  }, 9000);

  /* ---- Hekim slider ---- */
  const drs = $('#drs');
  $$('[data-slide]').forEach(b => b.addEventListener('click', () => {
    drs?.scrollBy({ left: +b.dataset.slide * drs.clientWidth * .8, behavior: 'smooth' });
  }));


  /* ---- Ortak form mantığı (ana form + modal) → mail.php ----
     Ad Soyad, telefon ve KVKK zorunlu. E-posta isteğe bağlı. */
  const ENDPOINT = ROOT + 'mail.php';
  const validate = f => {
    let ok = true;
    $$('input,select,textarea', f).forEach(el => {
      if (el.type === 'hidden' || el.name === 'hp_field') return;
      const bad = el.type === 'checkbox' ? (el.required && !el.checked) : !el.checkValidity();
      el.classList.toggle('is-bad', bad);
      if (bad && ok) { ok = false; el.focus(); }
    });
    return ok;
  };
  $$('.lead-form').forEach(f => {
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const msgEl = $('.form__msg', f); msgEl.classList.remove('err');
      if (!validate(f)) {
        msgEl.textContent = 'Lütfen Ad Soyad, Telefon ve onay alanını kontrol edin.'; msgEl.classList.add('err');
        return;
      }
      const btn = $('button[type="submit"]', f);
      const btnLabel = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Gönderiliyor…';
      msgEl.textContent = '';
      const params = new URLSearchParams(location.search);
      const utm = ['utm_source', 'utm_medium', 'utm_campaign'].map(k => params.get(k)).filter(Boolean).join(' / ');
      const body = new FormData(f);
      body.set('page', location.href);
      if (utm) body.set('utm', utm);
      try {
        const res = await fetch(ENDPOINT, { method: 'POST', headers: { Accept: 'application/json' }, body });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) throw new Error((data && data.message) || 'Gönderilemedi');
        track('generate_lead', { form: f.id, item: body.get('branch') || '', has_email: !!body.get('mail') });
        msgEl.textContent = data.message || 'Teşekkürler! Talebiniz iletildi, ekibimiz sizi arayacak.';
        f.classList.add('is-sent');
        f.reset();
        if (f === mForm) setTimeout(closeModal, 1800);
      } catch (err) {
        msgEl.textContent = (err && err.message) || 'Talebiniz şu an iletilemedi. Lütfen 0212 296 94 50 numarasını arayın veya WhatsApp’tan yazın.';
        msgEl.classList.add('err');
      } finally {
        btn.disabled = false;
        btn.textContent = btnLabel;
      }
    });
    $$('input,select,textarea', f).forEach(el => el.addEventListener('input', () => el.classList.remove('is-bad')));
  });

  /* ---- Hero canvas: akan "nabız" partikülleri ---- */
  const cv = $('#heroFx');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d'); let W, H, dpr, pts = [], run = true;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = Array.from({ length: Math.round(W * H / 16000) }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: Math.random() * 1.6 + .4 }));
    };
    size(); addEventListener('resize', size);
    new IntersectionObserver(([e]) => { run = e.isIntersecting; if (run) requestAnimationFrame(draw); }).observe(cv);
    let ph = 0;
    function draw() {
      if (!run) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
        ctx.fillStyle = 'rgba(74,215,223,.55)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
        if (d < 12000) { ctx.strokeStyle = `rgba(40,187,197,${.16 * (1 - d / 12000)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      // EKG çizgisi
      ph += 2.2; const y0 = H * .86;
      ctx.beginPath(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(74,215,223,.35)';
      for (let x = 0; x <= W; x += 4) {
        const k = ((x + ph) % 420) / 420; let y = y0;
        if (k > .40 && k < .44) y -= 22; else if (k > .44 && k < .48) y += 30; else if (k > .48 && k < .53) y -= 48; else if (k > .53 && k < .57) y += 12;
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      requestAnimationFrame(draw);
    }
  }
})();
