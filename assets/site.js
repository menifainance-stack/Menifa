/* MENIFA FINANCE — site behaviour (no dependencies) */
(function () {
  'use strict';

  /* ===== configuration: the developer fills these in production ===== */
  var CONFIG = {
    whatsapp: '972524502821',
    phone: '052-4502821',
    // Lead webhook (e.g. Make.com custom webhook -> Google Sheets CRM). Empty = WhatsApp hand-off only.
    leadWebhook: 'https://hook.us2.make.com/9pclkzy81xfnlh1nfyista793l9hbdig',
    // Meta Conversions API (scenario 7379937). Same body, fire-and-forget; Make sends Lead with eventID only when cookie_marketing=כן.
    capiWebhook: 'https://hook.us2.make.com/hash85v8nzw6cwxma5d9l7tao957141o',
    // Weekly club: sign-up and removal (scenario 7667875). Separate from the leads.
    clubWebhook: 'https://hook.us2.make.com/3nfmn9gjttgta9i53j148e75ppulva18',
    // Tracking IDs load ONLY after the visitor consents to that category.
    // IDs are set in parts.py -> TRACKING and injected as window.MENIFA_TRACK
    ga4: (window.MENIFA_TRACK || {}).ga4 || 'G-8ZP1G2VP40', // statistics. Property 557328779.
    // Menifa Website. An empty page-level id still uses this one.
    // fbevents.js loads only after marketing consent (see loadTrackers).
    metaPixel: (window.MENIFA_TRACK || {}).meta_pixel || '1085659520839178',
    clarity: (window.MENIFA_TRACK || {}).clarity || '',       // statistics
    consentVersion: 2
  };
  window.MENIFA_CONFIG = CONFIG;

  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (n) { return Math.round(n).toLocaleString('he-IL'); };
  var waLink = function (text) { return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text); };

  /* ===== mobile nav + dropdown ===== */
  var burger = $('.burger'), mnav = $('.mnav');
  if (burger && mnav) {
    burger.addEventListener('click', function () { mnav.classList.add('open'); burger.setAttribute('aria-expanded', 'true'); var c = $('.mnav-close'); if (c) c.focus(); });
    $$('.mnav-close, .mnav a').forEach(function (el) { el.addEventListener('click', function () { mnav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }); });
  }
  $$('.nav-dd').forEach(function (dd) {
    var b = $('button', dd);
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      $$('.nav-dd.open').forEach(function (d) { if (d !== dd) { d.classList.remove('open'); $('button', d).setAttribute('aria-expanded', 'false'); } });
      var o = dd.classList.toggle('open'); b.setAttribute('aria-expanded', o ? 'true' : 'false');
    });
    document.addEventListener('click', function () { dd.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    $$('.nav-dd.open').forEach(function (d) { d.classList.remove('open'); });
    if (mnav) mnav.classList.remove('open');
    closeWa(); closeA11y();
  });

  /* ===== copy buttons ===== */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-copy'), old = b.textContent;
      var done = function () { b.textContent = 'הועתק'; setTimeout(function () { b.textContent = old; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { selectText(b.previousElementSibling); });
      else selectText(b.previousElementSibling);
    });
  });
  function selectText(el) { if (!el) return; var r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }

  /* ===== WhatsApp widget ===== */
  var waBtn = $('#wa-btn'), waPop = $('#wa-pop');
  function closeWa() { if (waPop && !waPop.hidden) { waPop.hidden = true; waBtn.setAttribute('aria-expanded', 'false'); } }
  if (waBtn && waPop) {
    waBtn.addEventListener('click', function () { var open = waPop.hidden; waPop.hidden = !open; waBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open) closeA11y(); });
    $('.wa-close', waPop).addEventListener('click', closeWa);
    $$('.wa-topics a', waPop).forEach(function (a) { a.href = waLink(a.getAttribute('data-msg')); });
  }
  $$('a[data-wa]').forEach(function (a) { a.href = waLink(a.getAttribute('data-wa') || 'שלום תמיר, אשמח לתאם שיחת ייעוץ'); });

  /* ===== accessibility widget ===== */
  var A11Y_KEY = 'menifa-a11y';
  var a11yBtn = $('#a11y-btn'), a11yPanel = $('#a11y-panel');
  var a11yState = store.get(A11Y_KEY) || { fs: 0 };
  var root = document.documentElement;
  var FS = [1, 1.12, 1.25, 1.4];
  function applyA11y() {
    root.style.setProperty('--fs', FS[a11yState.fs || 0]);
    ['contrast', 'readable', 'headings', 'links', 'nomotion', 'cursor'].forEach(function (k) { root.classList.toggle('a11y-' + k, !!a11yState[k]); });
    if (a11yPanel) {
      $$('[data-fs]', a11yPanel).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-fs') === (a11yState.fs || 0))); });
      $$('[data-mode]', a11yPanel).forEach(function (b) { b.setAttribute('aria-pressed', String(!!a11yState[b.getAttribute('data-mode')])); });
    }
  }
  function closeA11y() { if (a11yPanel && !a11yPanel.hidden) { a11yPanel.hidden = true; a11yBtn.setAttribute('aria-expanded', 'false'); a11yBtn.focus(); } }
  applyA11y();
  if (a11yBtn && a11yPanel) {
    a11yBtn.addEventListener('click', function () { var open = a11yPanel.hidden; a11yPanel.hidden = !open; a11yBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open) { closeWa(); var f = $('button', a11yPanel); if (f) f.focus(); } });
    $('.a11y-close', a11yPanel).addEventListener('click', closeA11y);
    $$('[data-fs]', a11yPanel).forEach(function (b) { b.addEventListener('click', function () { a11yState.fs = +b.getAttribute('data-fs'); store.set(A11Y_KEY, a11yState); applyA11y(); }); });
    $$('[data-mode]', a11yPanel).forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-mode'); a11yState[k] = !a11yState[k]; store.set(A11Y_KEY, a11yState); applyA11y(); }); });
    $('#a11y-reset').addEventListener('click', function () { a11yState = { fs: 0 }; store.set(A11Y_KEY, a11yState); applyA11y(); });
  }

  /* ===== cookie consent (opt-in, granular) ===== */
  var C_KEY = 'menifa-consent';
  var banner = $('#cookie'), modal = $('#cookie-modal');
  var consent = store.get(C_KEY);
  if (consent && consent.v !== CONFIG.consentVersion) consent = null;
  function saveConsent(stats, mkt) {
    consent = { v: CONFIG.consentVersion, necessary: true, statistics: !!stats, marketing: !!mkt, ts: new Date().toISOString() };
    store.set(C_KEY, consent);
    if (banner) banner.hidden = true;
    if (modal) modal.hidden = true;
    loadTrackers();
    /* One event per save. GA and the cookieless beacon both listen for it. */
    window.dispatchEvent(new CustomEvent('consent-update'));
  }
  function openPrefs() {
    if (!modal) return;
    $('#ck-stats').checked = !!(consent && consent.statistics);
    $('#ck-mkt').checked = !!(consent && consent.marketing);
    modal.hidden = false; $('#ck-stats').focus();
  }
  function loadScript(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
  /* page_location allowlist: utm_* and gclid only. Email, phone, or any other query never reaches GA. */
  function safePageLocation() {
    try {
      var u = new URL(location.href);
      var next = new URL(u.origin + u.pathname);
      u.searchParams.forEach(function (value, key) {
        if (key === 'gclid' || key.indexOf('utm_') === 0) next.searchParams.append(key, value);
      });
      if (u.hash) next.hash = u.hash;
      return next.href;
    } catch (e) {
      return location.origin + location.pathname;
    }
  }
  function isPreviewHost() {
    return /\.vercel\.app$/i.test(location.hostname);
  }
  /* Leads are sent only from the live domain. Previews and local copies must never create a real lead. */
  function isLiveHost() {
    return /(^|\.)menifa\.org$/i.test(location.hostname);
  }
  function gaOff() {
    if (window.MENIFA_GA_OFF) return true;
    var meta = document.querySelector('meta[name="menifa-ga"]');
    return !!(meta && String(meta.getAttribute('content') || '').toLowerCase() === 'off');
  }
  function isGaCollect(url) {
    return typeof url === 'string' && /\/g\/(?:s\/)?collect/i.test(url) && /google-analytics\.com|analytics\.google\.com/i.test(url);
  }
  /* Fetch, XHR, sendBeacon and image are patched only on *.vercel.app.
     That is where Preview hits gain _dbg=1, and where a statistics opt-out
     can drop the cookieless ping. menifa.org is not patched. */
  function scrubPairString(body) {
    return String(body || '').split('&').filter(function (part) {
      if (!part) return false;
      var text = part;
      try { text = decodeURIComponent(part.replace(/\+/g, ' ')); } catch (e) {}
      return !hasSensitiveText(text);
    }).join('&');
  }
  function hasSensitiveText(text) {
    return /@[a-z0-9.-]+\.[a-z]{2,}/i.test(text) || /(?:\+972|0)5\d[-\s]?\d{3}[-\s]?\d{4}/.test(text) || /מסורב/.test(text);
  }
  function scrubCollect(url) {
    try {
      var u = new URL(url);
      var drop = [];
      u.searchParams.forEach(function (value, key) {
        var text = value;
        try { text = decodeURIComponent(value); } catch (e) {}
        if (hasSensitiveText(text) || hasSensitiveText(key)) drop.push(key);
      });
      drop.forEach(function (k) { u.searchParams.delete(k); });
      return u.toString();
    } catch (e) {
      return url;
    }
  }
  function tuneCollect(url) {
    if (!isGaCollect(url)) return url;
    if (window.__menifaGaRevoked) return null;
    url = scrubCollect(url);
    if (!isPreviewHost() || /(?:^|[?&])_dbg=/.test(url)) return url;
    return url + (url.indexOf('?') === -1 ? '?' : '&') + '_dbg=1';
  }
  function armGaTransport() {
    if (!isPreviewHost() || window.__menifaGaTransport) return;
    window.__menifaGaTransport = true;
    var origBeacon = navigator.sendBeacon && navigator.sendBeacon.bind(navigator);
    if (origBeacon) {
      navigator.sendBeacon = function (url, data) {
        if (typeof url !== 'string') return origBeacon(url, data);
        var next = tuneCollect(url);
        if (next === null) return true;
        if (typeof data === 'string') data = scrubPairString(data);
        return origBeacon(next, data);
      };
    }
    var origFetch = window.fetch && window.fetch.bind(window);
    if (origFetch) {
      window.fetch = function (input, init) {
        try {
          if (typeof input === 'string') {
            var next = tuneCollect(input);
            if (next === null) return Promise.resolve(new Response('', { status: 204 }));
            input = next;
            if (init && typeof init.body === 'string') init = Object.assign({}, init, { body: scrubPairString(init.body) });
          } else if (input && typeof input.url === 'string') {
            var rewritten = tuneCollect(input.url);
            if (rewritten === null) return Promise.resolve(new Response('', { status: 204 }));
            if (rewritten !== input.url) input = new Request(rewritten, input);
          }
        } catch (e) {}
        return origFetch(input, init);
      };
    }
    var xo = XMLHttpRequest.prototype.open;
    var xs = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function () {
      var args = Array.prototype.slice.call(arguments);
      if (typeof args[1] === 'string') {
        var next = tuneCollect(args[1]);
        if (next === null) { this.__menifaDrop = true; args[1] = 'about:blank'; }
        else args[1] = next;
      }
      return xo.apply(this, args);
    };
    XMLHttpRequest.prototype.send = function () {
      if (this.__menifaDrop) return;
      return xs.apply(this, arguments);
    };
    try {
      var proto = window.HTMLImageElement && HTMLImageElement.prototype;
      var desc = proto && Object.getOwnPropertyDescriptor(proto, 'src');
      if (desc && desc.set && desc.get) {
        Object.defineProperty(proto, 'src', {
          configurable: true,
          enumerable: desc.enumerable,
          get: function () { return desc.get.call(this); },
          set: function (v) {
            if (typeof v === 'string') {
              var next = tuneCollect(v);
              if (next === null) return;
              v = next;
            }
            desc.set.call(this, v);
          }
        });
      }
    } catch (e2) {}
  }
  function safeReferrer() {
    var raw = document.referrer;
    if (!raw) return '';
    try {
      var u = new URL(raw);
      var next = new URL(u.origin + u.pathname);
      u.searchParams.forEach(function (value, key) {
        if (key === 'gclid' || key.indexOf('utm_') === 0) next.searchParams.append(key, value);
      });
      return next.href;
    } catch (e) {
      return String(raw).split('?')[0].split('#')[0];
    }
  }
  function gaConfig() {
    var cfg = {
      page_location: safePageLocation(),
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    };
    var ref = safeReferrer();
    if (ref) cfg.page_referrer = ref;
    /* DebugView only on Vercel Preview. Never on menifa.org. */
    if (isPreviewHost()) cfg.debug_mode = true;
    return cfg;
  }
  function deleteGaCookies(id) {
    var suffix = String(id || '').replace(/^G-/, '');
    var names = ['_ga'];
    if (suffix) names.push('_ga_' + suffix);
    var domains = ['menifa.org', '.menifa.org'];
    var host = location.hostname;
    if (host && domains.indexOf(host) < 0) domains.push(host);
    if (host && host.indexOf('.') > 0 && domains.indexOf('.' + host) < 0) domains.push('.' + host);
    names.forEach(function (name) {
      var tail = '=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      document.cookie = name + tail;
      document.cookie = name + tail + '; Secure';
      domains.forEach(function (domain) {
        document.cookie = name + tail + '; domain=' + domain;
        document.cookie = name + tail + '; domain=' + domain + '; Secure';
      });
    });
  }
  function revokeGa() {
    var id = CONFIG.ga4;
    if (id) window['ga-disable-' + id] = true;
    window.__menifaGaRevoked = true;
    armGaTransport();
    updateGaConsent();
    deleteGaCookies(id);
  }
  function updateGaConsent() {
    if (!window.gtag || !window.__ga) return;
    window.gtag('consent', 'update', {
      analytics_storage: consent && consent.statistics ? 'granted' : 'denied',
      ad_storage: consent && consent.marketing ? 'granted' : 'denied',
      ad_user_data: consent && consent.marketing ? 'granted' : 'denied',
      ad_personalization: consent && consent.marketing ? 'granted' : 'denied'
    });
  }
  function loadGa() {
    if (gaOff() || !consent || !consent.statistics || !CONFIG.ga4) return;
    window.__menifaGaRevoked = false;
    window['ga-disable-' + CONFIG.ga4] = false;
    armGaTransport();
    if (window.__ga) { updateGaConsent(); return; }
    window.__ga = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    /* Consent Mode v2 default is denied, before config. The script loads only after this queue is set. */
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500
    });
    window.gtag('js', new Date());
    window.gtag('config', CONFIG.ga4, gaConfig());
    updateGaConsent();
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + CONFIG.ga4);
  }
  function loadTrackers() {
    if (!consent) return;
    if (!gaOff() && consent.statistics) loadGa();
    else if (window.__ga) revokeGa();
    if (consent.statistics && CONFIG.clarity && !window.clarity) {
      (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, 'clarity', 'script', CONFIG.clarity);
    }
    if (consent.marketing && CONFIG.metaPixel && !window.fbq) {
      (function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      fbq('set','autoConfig',false,'1085659520839178');
      fbq('init', CONFIG.metaPixel); fbq('track', 'PageView');
    }
    flushEvents();
  }
  /* ===== conversion events. Meta receives only PageView (in loadTrackers) and Lead (after the webhook). ===== */
  var evQ = [];
  var GA_ALLOW = {
    form_submit_success: { hero_variant: 1, form_id: 1, lead_uuid: 1, page_path: 1, landing_page_path: 1, utm_source: 1, utm_medium: 1, utm_campaign: 1, utm_content: 1, utm_term: 1 },
    whatsapp_click: { hero_variant: 1, wa_variant: 1, cta_location: 1, link_url: 1 },
    quiz_step: { step_number: 1 },
    quiz_start: { quiz: 1 },
    quiz_complete: { hero_variant: 1, quiz: 1 },
    form_start: { form_id: 1, page_path: 1, lead_source: 1 },
    contact_phone: { hero_variant: 1, page: 1, page_path: 1 },
    calculator_use: { calculator: 1, page: 1, page_path: 1 },
    filecheck_cta_click: { hero_variant: 1, cta_location: 1, cta_kind: 1, page_path: 1 }
  };
  var BLOCK_KEYS = { need: 1, answers: 1, currency: 1, value: 1, phone: 1, name: 1, email: 1, form: 1, link_text: 1, note: 1, income: 1, loan: 1, balance: 1, equity: 1, health: 1, amount: 1, text: 1, message: 1, ua: 1 };
  function sensitiveValue(v) {
    var s = String(v == null ? '' : v);
    if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(s)) return true;
    if (/(?:\+972|0)5\d[-\s]?\d{3}[-\s]?\d{4}/.test(s)) return true;
    if (/מסורב/.test(s)) return true;
    return false;
  }
  function cleanGaParams(name, params) {
    var allow = GA_ALLOW[name];
    var clean = {};
    Object.keys(params || {}).forEach(function (k) {
      if (BLOCK_KEYS[k]) return;
      if (allow && !allow[k]) return;
      var v = params[k];
      if (v == null || v === '') return;
      if (sensitiveValue(v)) return;
      clean[k] = v;
    });
    return clean;
  }
  function sendEvent(name, params) {
    var hv = null; try { hv = localStorage.getItem('menifa-hero'); } catch (e) {}
    if (hv === 'a' || hv === 'b') params = Object.assign({ hero_variant: hv }, params || {});
    var clean = cleanGaParams(name, params);
    (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: name }, clean));
    if (window.__menifaGaRevoked || gaOff() || !consent || !consent.statistics) return;
    if (window.gtag && window.__ga) window.gtag('event', name, clean);
  }
  function fireMetaLead(eventId) {
    if (!consent || !consent.marketing || !window.fbq) return;
    window.fbq('track', 'Lead', {}, { eventID: eventId });
    (window.dataLayer = window.dataLayer || []).push({ event: 'Lead', event_id: eventId });
  }
  // Campaign landing pages only. Every other page that loads site.js stays on PageView.
  function isCampaignLead(source) {
    return source === 'lp-ihud' || source === 'lp-mihzur';
  }
  function attributionParams() {
    var att = {};
    try { att = JSON.parse(sessionStorage.getItem('menifa-att') || '{}'); } catch (e) {}
    var out = { page_path: location.pathname };
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) {
      if (att[k]) out[k] = String(att[k]).slice(0, 120);
    });
    var landing = att.landing || location.pathname;
    try { if (/^https?:/i.test(landing)) landing = new URL(landing).pathname; } catch (e) {}
    out.landing_page_path = String(landing).split('?')[0].split('#')[0];
    return out;
  }
  function trackFormSuccess(form, data) {
    var source = (data && data.source) || (form && form.getAttribute('data-lead')) || '';
    var params = attributionParams();
    params.form_id = (form && (form.id || form.getAttribute('data-lead'))) || source;
    params.lead_uuid = (data && data.event_id) || '';
    window.menifaTrack('form_submit_success', params);
  }
  function flushEvents() { if (!consent || !consent.statistics || gaOff()) return; while (evQ.length) { var e = evQ.shift(); sendEvent(e[0], e[1]); } }
  window.menifaTrack = function (name, params) {
    if (consent && consent.statistics && !gaOff()) sendEvent(name, params);
    else if (!consent) evQ.push([name, params]);
  };
  function waLinkUrl(href) {
    try {
      var u = new URL(href, location.href);
      u.searchParams.delete('text');
      u.hash = '';
      return u.origin + u.pathname + (u.search ? u.search : '');
    } catch (e) {
      return String(href || '').split('?')[0];
    }
  }
  function waVariant(href) {
    if (/api\.whatsapp\.com/i.test(href)) return 'api';
    if (/wa\.me/i.test(href)) return 'wa.me';
    return 'wa';
  }
  function ctaLocation(a) {
    var named = a.getAttribute('data-cta') || a.getAttribute('data-cta-location');
    if (named) return String(named).slice(0, 64);
    var zone = a.closest && a.closest('#wa-pop, footer, header, nav, aside, [id]');
    if (!zone) return 'page';
    if (zone.id) return String(zone.id).slice(0, 64);
    return zone.tagName.toLowerCase();
  }
  function cookie(n) { var m = document.cookie.match('(?:^|; )' + n + '=([^;]*)'); return m ? decodeURIComponent(m[1]) : ''; }
  /* Readable origin of a lead, shown to Tamir in the existing `referrer` field.
     Order: Google ad click, referring site, the app whose built-in browser opened the page, fbclid, unnamed in-app browser.
     fbclid is also added to organic links, so on its own it never means "ad". */
  function leadOrigin(att) {
    var host = att.referrer && att.referrer !== 'direct' ? String(att.referrer).toLowerCase() : '';
    var ua = navigator.userAgent || '';
    if (att.gclid || att.gbraid || att.wbraid) return 'גוגל, מודעה';
    var known = [
      [/(^|\.)instagram\.com$/, 'אינסטגרם'], [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'פייסבוק'], [/(^|\.)tiktok\.com$/, 'טיקטוק'],
      [/(^|\.)(youtube\.com|youtu\.be)$/, 'יוטיוב'], [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'לינקדאין'], [/(^|\.)(whatsapp\.com|wa\.me)$/, 'וואטסאפ'],
      [/^mail\.google\.com$/, 'מייל'], [/^gemini\.google\.com$/, 'Gemini'],
      [/^((www|m)\.)?google(\.[a-z]{2,3}){1,2}$|^com\.google\.android\.googlequicksearchbox$/, 'גוגל, חיפוש'],
      [/(^|\.)bing\.com$/, 'בינג, חיפוש'], [/(^|\.)(chatgpt\.com|chat\.openai\.com)$/, 'ChatGPT'], [/(^|\.)perplexity\.ai$/, 'Perplexity'], [/(^|\.)claude\.ai$/, 'Claude']
    ];
    for (var i = 0; host && i < known.length; i++) if (known[i][0].test(host)) return known[i][1];
    if (host && !/(^|\.)menifa\.org$/.test(host)) return 'אתר אחר: ' + host;
    var apps = [[/Instagram/i, 'אינסטגרם'], [/FBAN|FBAV|FB_IAB/, 'פייסבוק'], [/musical_ly|BytedanceWebview|TikTok/i, 'טיקטוק'], [/LinkedInApp/i, 'לינקדאין'], [/WhatsApp/i, 'וואטסאפ'], [/Telegram/i, 'טלגרם']];
    for (var j = 0; j < apps.length; j++) if (apps[j][0].test(ua)) return apps[j][1] + ' (מתוך האפליקציה)';
    if (att.fbclid) return 'פייסבוק או אינסטגרם';
    // Some apps fake the user agent, but the browser brand list still says WebView.
    var brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
    if (/; wv\)/.test(ua) || brands.some(function (b) { return /WebView/i.test(b.brand); }) || (/iPhone|iPad/.test(ua) && !/Safari\//.test(ua))) return 'אפליקציה לא מזוהה';
    return 'לא ידוע (כניסה ישירה)';
  }
  // remember campaign attribution for the whole visit (first landing page)
  try { var qp = new URLSearchParams(location.search), att0 = JSON.parse(sessionStorage.getItem('menifa-att') || '{}'), got = false;
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'fbclid'].forEach(function (k) { if (qp.get(k)) { att0[k] = qp.get(k); got = true; } });
    if (!att0.landing) { att0.landing = location.pathname; att0.referrer = document.referrer ? new URL(document.referrer).hostname : 'direct'; got = true; }
    if (got) sessionStorage.setItem('menifa-att', JSON.stringify(att0));
    /* The address bar stays intact, including fbclid, so Meta can write _fbc after marketing consent.
       GA still receives only the allowlisted page_location from gaConfig. */
  } catch (er) {}
  window.menifaIds = function () { return { event_id: 'lead_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), fbp: cookie('_fbp'), fbc: cookie('_fbc') }; };
  // clicks: WhatsApp / phone
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href') || '';
    if (/wa\.me\/|api\.whatsapp\.com/i.test(h) || a.hasAttribute('data-wa')) {
      /* Schedule CTA and the floating button track themselves, and only after consent. Do not queue them here. */
      if (a.hasAttribute('data-wa-schedule') || a.hasAttribute('data-wa-float')) return;
      window.menifaTrack('whatsapp_click', {
        wa_variant: waVariant(a.href || h),
        cta_location: ctaLocation(a),
        link_url: waLinkUrl(a.href || h)
      });
    }
    else if (/^tel:/.test(h)) window.menifaTrack('contact_phone', { page: location.pathname });
  }, true);
  // first interaction with each calculator
  var usedCalc = {};
  document.addEventListener('input', function (e) {
    var box = e.target.closest && e.target.closest('[data-calc], #calc-ptax'); if (!box) return;
    var id = box.id || box.getAttribute('data-calc'); if (usedCalc[id]) return; usedCalc[id] = 1;
    window.menifaTrack('calculator_use', { calculator: id, page: location.pathname });
  }, true);
  window.MenifaConsent = { get: function () { return consent; }, open: openPrefs };
  function policyHref(p, file, fallback) {
    var link = p.querySelector('a[href*="' + file + '"]');
    if (!link) return fallback;
    var raw = link.getAttribute('href') || '';
    if (!raw || /^(?:https?:|javascript:|data:)/i.test(raw)) return fallback;
    return raw;
  }
  function policyLink(href, label) {
    var a = document.createElement('a');
    a.setAttribute('href', href);
    a.textContent = label;
    return a;
  }
  /* Short line on phones only. Desktop keeps the HTML sentence. */
  function syncCompactCookieCopy() {
    if (!banner) return;
    var p = banner.querySelector('p');
    if (!p) return;
    var narrow = window.matchMedia('(max-width: 480px)').matches;
    if (!narrow) {
      if (p.getAttribute('data-cookie-compact') === '1' && p.__menifaFull) {
        p.innerHTML = p.__menifaFull;
        p.removeAttribute('data-cookie-compact');
      }
      return;
    }
    if (p.getAttribute('data-cookie-compact') === '1') return;
    if (!p.__menifaFull) p.__menifaFull = p.innerHTML;
    /* Same sentence as q/assets/js/aic-track.js. Kept in both files: the quiz pages do not load site.js. */
    var COMPACT_COOKIE_BEFORE = 'עוגיות סטטיסטיקה ושיווק פועלות רק באישורכם. פרטים ';
    var cookiesHref = policyHref(p, 'cookies.html', 'cookies.html');
    var privacyHref = policyHref(p, 'privacy.html', 'privacy.html');
    p.textContent = '';
    p.appendChild(document.createTextNode(COMPACT_COOKIE_BEFORE));
    p.appendChild(policyLink(cookiesHref, 'במדיניות העוגיות'));
    p.appendChild(document.createTextNode(' '));
    p.appendChild(policyLink(privacyHref, 'ובמדיניות הפרטיות'));
    p.appendChild(document.createTextNode('.'));
    p.setAttribute('data-cookie-compact', '1');
  }
  if (banner) {
    syncCompactCookieCopy();
    window.addEventListener('resize', syncCompactCookieCopy);
    if (!consent) banner.hidden = false; else loadTrackers();
    $('#ck-all').addEventListener('click', function () { saveConsent(true, true); });
    $('#ck-none').addEventListener('click', function () { saveConsent(false, false); });
    $('#ck-prefs').addEventListener('click', openPrefs);
  }
  if (modal) {
    $('#ck-save').addEventListener('click', function () { saveConsent($('#ck-stats').checked, $('#ck-mkt').checked); });
    $('#ck-cancel').addEventListener('click', function () { modal.hidden = true; });
  }
  $$('[data-cookie-settings]').forEach(function (b) { b.addEventListener('click', openPrefs); });

  /* ===== product fan (home) ===== */
  var PRODUCTS = window.MENIFA_PRODUCTS || [];
  var fan = $('#fan'), panel = $('#fan-panel');
  if (fan && panel && PRODUCTS.length) {
    var blades = $$('.blade', fan), sel = 4;
    var render = function () {
      var p = PRODUCTS[sel];
      blades.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === sel)); });
      $('[data-f=no]', panel).textContent = p.no;
      $('[data-f=title]', panel).textContent = p.title;
      $('[data-f=lead]', panel).textContent = p.lead;
      $('[data-f=who]', panel).textContent = p.who;
      $('[data-f=hook]', panel).textContent = p.hook;
      var ul = $('[data-f=points]', panel); ul.innerHTML = '';
      p.points.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
      var cta = $('[data-f=cta]', panel); cta.textContent = 'לבדיקת ' + p.short + ' מול תמיר'; cta.href = waLink('שלום תמיר, אשמח לבדוק: ' + p.title);
      var more = $('[data-f=more]', panel); more.href = p.href; more.textContent = 'כל המידע על ' + p.title;
      panel.classList.remove('panel-in'); void panel.offsetWidth; panel.classList.add('panel-in');
    };
    blades.forEach(function (b, i) { b.addEventListener('click', function () { sel = i; render(); }); });
    $('[data-f=prev]', panel).addEventListener('click', function () { sel = (sel + PRODUCTS.length - 1) % PRODUCTS.length; render(); });
    $('[data-f=next]', panel).addEventListener('click', function () { sel = (sel + 1) % PRODUCTS.length; render(); });
    render();
  }

  /* ===== bank carousel ===== */
  $$('.banks').forEach(function (wrap) {
    var track = $('.bank-track', wrap); if (!track) return;
    var step = function () { var c = $('.bank', track); return c ? c.getBoundingClientRect().width + 20 : 260; };
    // RTL: scrollLeft goes negative; scrollBy with negative left moves "forward" (towards the end).
    var prev = $('[data-car=prev]', wrap), next = $('[data-car=next]', wrap);
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var paused = false;
    ['mouseenter', 'focusin', 'touchstart'].forEach(function (ev) { track.addEventListener(ev, function () { paused = true; }, { passive: true }); });
    ['mouseleave', 'focusout'].forEach(function (ev) { track.addEventListener(ev, function () { paused = false; }); });
    if (!reduce) setInterval(function () {
      if (paused || root.classList.contains('a11y-nomotion')) return;
      var max = track.scrollWidth - track.clientWidth;
      if (Math.abs(track.scrollLeft) >= max - 4) track.scrollTo({ left: 0, behavior: 'smooth' });
      else track.scrollBy({ left: -step(), behavior: 'smooth' });
    }, 3200);
    $$('img', track).forEach(function (img) {
      var ok = function () { img.closest('.bank').classList.add('has-logo'); };
      if (img.complete && img.naturalWidth) ok(); else img.addEventListener('load', ok);
      img.addEventListener('error', function () { img.remove(); });
    });
  });

  /* ===== calculators ===== */
  function pmt(P, annual, years) { var n = years * 12, i = annual / 100 / 12; return i === 0 ? P / n : P * i / (1 - Math.pow(1 + i, -n)); }
  function incomeTax(taxable) {
    // 2026 annual brackets for earned income (section 121 as amended 31.3.2026), top one includes the 3% surtax; credit points 2.25
    var b = [[84120, .10], [120720, .14], [228000, .20], [301200, .31], [560280, .35], [721560, .47], [Infinity, .50]];
    var tax = 0, prev = 0;
    for (var k = 0; k < b.length; k++) { var top = b[k][0]; if (taxable > prev) { tax += (Math.min(taxable, top) - prev) * b[k][1]; } prev = top; }
    return Math.max(0, tax - 2.25 * 2904);
  }
  function selfEmployedNI(annualIncome) {
    // 2026 self-employed national insurance + health tax (btl circular 1502)
    var m = annualIncome / 12, low = 7703, cap = 51910, ni = 0;
    ni += Math.min(m, low) * (0.0447 + 0.0323);
    if (m > low) ni += (Math.min(m, cap) - low) * (0.1283 + 0.0517);
    return ni * 12;
  }
  var CALCS = {
    mortgage: function (v) { var m = pmt(v.loan, v.rate, v.years); return { monthly: '₪' + fmt(m), total: '₪' + fmt(m * v.years * 12), interest: '₪' + fmt(m * v.years * 12 - v.loan) }; },
    pension: function (v) { var r = v.ret / 100 / 12, n = v.years * 12, fv = v.lump * Math.pow(1 + r, n) + (r ? v.monthly * (Math.pow(1 + r, n) - 1) / r : v.monthly * n); var dep = v.lump + v.monthly * n; return { total: '₪' + fmt(fv), deposits: '₪' + fmt(dep), profit: '₪' + fmt(fv - dep) }; },
    dti: function (v) { var pay = v.mortgage + v.loans, d = v.income ? pay / v.income * 100 : 0; var cls = d <= 30 ? ['מצוין', 'ok'] : d <= 40 ? ['סביר', 'mid'] : d <= 50 ? ['גבולי — מעל רף 40%', 'bad'] : ['מעל התקרה הרגולטורית', 'bad']; return { ratio: d.toFixed(1) + '%', total: '₪' + fmt(pay), cls: '<span class="pill ' + cls[1] + '">' + cls[0] + '</span>' }; },
    refinance: function (v) { var a = pmt(v.balance, v.cur, v.years), b = pmt(v.balance, v.next, v.years); return { monthly: '₪' + fmt(a - b), total: '₪' + fmt((a - b) * v.years * 12) }; },
    equity: function (v) { var goal = v.price * 0.25, need = goal - v.have; var yrs = need <= 0 ? 0 : need / v.save / 12; return { goal: '₪' + fmt(goal), time: need <= 0 ? 'כבר יש לכם' : yrs.toFixed(1) + ' שנים' }; },
    cpi: function (v) {
      var n = v.years * 12, i = v.rate / 100 / 12, g = Math.pow(1 + v.cpi / 100, 1 / 12) - 1, bal = v.loan, paid = 0, base = pmt(v.loan, v.rate, v.years);
      for (var k = 0; k < n; k++) { bal *= (1 + g); var p = pmt(bal, v.rate, (n - k) / 12); var intr = bal * i; paid += p; bal -= (p - intr); }
      return { total: '₪' + fmt(paid), extra: '₪' + fmt(paid - base * n) };
    },
    balon: function (v) {
      var gap = Math.max(0, v.price * (1 - v.paid / 100 - v.ltv / 100)), n = v.years * 12;
      var a = pmt(gap, v.bank, v.years), b = pmt(gap, v.nonbank, v.years), d = b - a;
      return { gap: '₪' + fmt(gap), bankm: '₪' + fmt(a), nbm: '₪' + fmt(b), diffm: '₪' + fmt(d), difft: '₪' + fmt(d * n),
        _note: 'מחשבון עסקת בלון: דירה ' + fmt(v.price) + ' ₪, שולם ' + v.paid + '%, מימון בנקאי ' + v.ltv + '%, חסר ' + fmt(gap) + ' ₪ ל-' + v.years + ' שנים. בנק ' + v.bank + '% = ' + fmt(a) + ' ₪/חודש, חוץ־בנקאי ' + v.nonbank + '% = ' + fmt(b) + ' ₪/חודש' };
    },
    ihud: function (v) {
      var a = pmt(v.debt, v.cur, v.curyears), b = pmt(v.debt, v.next, v.nextyears);
      var ia = a * v.curyears * 12 - v.debt, ib = b * v.nextyears * 12 - v.debt, di = ib - ia;
      var cmp = di > 0 ? '<span class="pill mid">סך הריבית גבוה ב-' + fmt(di) + ' ₪, כי הפריסה ארוכה יותר</span>' : '<span class="pill ok">גם סך הריבית נמוך ב-' + fmt(-di) + ' ₪</span>';
      return { now: '₪' + fmt(a), next: '₪' + fmt(b), freed: '₪' + fmt(a - b), cls: cmp,
        _note: 'מחשבון איחוד הלוואות: חוב ' + fmt(v.debt) + ' ₪. היום ' + v.cur + '% ל-' + v.curyears + ' שנים = ' + fmt(a) + ' ₪/חודש. אחרי ' + v.next + '% ל-' + v.nextyears + ' שנים = ' + fmt(b) + ' ₪/חודש' };
    },
    hon: function (v) {
      var base = Math.max(0, v.value * 0.5 - v.balance), cap = v.value * 0.5 + 200000, want = v.value * v.ltv / 100;
      // הוראה 329 סעיף 10א: עד 70%, והחלק שמעל 50% עד 200,000 ₪ במצטבר על הנכס
      var max = Math.max(0, Math.min(want, cap) - v.balance), extra = max - base, capped = want > cap && extra > 0;
      var a = pmt(extra, v.bank, v.years), b = pmt(extra, v.nonbank, v.years), d = (b - a) * v.years * 12;
      var cls = extra > 0 ? '<span class="pill ok">מימון בנקאי חוסך כ-' + fmt(d) + ' ₪ על ההון הנוסף</span>' + (capped ? '<p style="font-size:.86rem;margin-top:8px">בתרחיש שבחרתם נכנסת המגבלה של בנק ישראל: עד 200,000 ₪ מעל 50% משווי הנכס.</p>' : '') : '<span class="pill mid">בתרחיש הזה אין הון נוסף מעל 50%</span>';
      return { base: '₪' + fmt(base), max: '₪' + fmt(max), extra: '₪' + fmt(extra), cmp: extra > 0 ? '₪' + fmt(a) + ' מול ₪' + fmt(b) : '—', cls: cls,
        _note: 'מחשבון חילוץ הון: נכס ' + fmt(v.value) + ' ₪, יתרת משכנתא ' + fmt(v.balance) + ' ₪, תרחיש מימון ' + v.ltv + '%' + (capped ? ' (הוגבל ל-200,000 ₪ מעל 50%)' : '') + '. הון ב-50% = ' + fmt(base) + ' ₪, בתרחיש = ' + fmt(max) + ' ₪. על ההון הנוסף: בנק ' + v.bank + '% = ' + fmt(a) + ' ₪/חודש, חוץ־בנקאי ' + v.nonbank + '% = ' + fmt(b) + ' ₪/חודש, ל-' + v.years + ' שנים' };
    },
    gishur: function (v) {
      var net = Math.max(0, v.oldvalue - v.oldbal), gap = Math.max(0, v.newprice - v.cash);
      var bridge = Math.min(net, gap), longterm = Math.max(0, gap - net), monthly = bridge * v.rate / 100 / 12;
      var assets = v.newprice + v.oldvalue, debt = v.oldbal + bridge + longterm, ratio = assets ? debt / assets * 100 : 0;
      var cls = bridge > 0 ? '<span class="pill mid">כל חודש נוסף עד המכירה עולה כ-' + fmt(monthly) + ' ₪</span>' : '<span class="pill ok">בתרחיש הזה לא נדרש גישור</span>';
      return { net: '₪' + fmt(net), bridge: '₪' + fmt(bridge), longterm: '₪' + fmt(longterm), monthly: '₪' + fmt(monthly), total: '₪' + fmt(monthly * v.months), ltv: ratio.toFixed(0) + '%', cls: cls,
        _note: 'מחשבון גישור: דירה חדשה ' + fmt(v.newprice) + ' ₪, הון זמין ' + fmt(v.cash) + ' ₪, דירה ישנה ' + fmt(v.oldvalue) + ' ₪ עם יתרה ' + fmt(v.oldbal) + ' ₪. גישור ' + fmt(bridge) + ' ₪ ב-' + v.rate + '% = ' + fmt(monthly) + ' ₪/חודש, ' + v.months + ' חודשים = ' + fmt(monthly * v.months) + ' ₪. משכנתא קבועה ' + fmt(longterm) + ' ₪' };
    },
    gerushin: function (v) {
      var equity = Math.max(0, v.value - v.balance), payout = equity * (100 - v.share) / 100;
      var loan = Math.max(0, v.balance + payout - v.cash), ltv = v.value ? loan / v.value * 100 : 0;
      var pay = loan ? pmt(loan, v.rate, v.years) : 0, free = Math.max(1, v.income - v.oblig), pti = pay / free * 100;
      var need = pay / 0.4 + v.oblig, net = Math.max(0, v.value * 0.975 - v.balance);
      var cls = ltv > 75 ? '<span class="pill bad">המשכנתא עוברת את תקרת 75% לדירה יחידה. חסרים כ-' + fmt(loan - v.value * 0.75) + ' ₪ הון</span>'
        : (pti > 40 ? '<span class="pill mid">ההחזר הוא ' + pti.toFixed(0) + '% מההכנסה הפנויה, מעל 40%. כדאי לבדוק הון נוסף, תקופה ארוכה יותר או מכירה</span>'
        : '<span class="pill ok">בתרחיש הזה המימון וההחזר בתוך הרף המקובל</span>');
      return { equity: '₪' + fmt(equity), payout: '₪' + fmt(payout), newloan: '₪' + fmt(loan), ltv: ltv.toFixed(0) + '%', pay: '₪' + fmt(pay), pti: pti.toFixed(0) + '%', need: '₪' + fmt(need),
        sale: '₪' + fmt(net * v.share / 100), cls: cls,
        _note: 'מחשבון גירושין: דירה ' + fmt(v.value) + ' ₪, יתרה ' + fmt(v.balance) + ' ₪, חלק ' + v.share + '%, הון זמין ' + fmt(v.cash) + ' ₪. תשלום לבן הזוג ' + fmt(payout) + ' ₪, משכנתא חדשה ' + fmt(loan) + ' ₪ (' + ltv.toFixed(0) + '%), החזר ' + fmt(pay) + ' ₪/חודש. הכנסה נטו ' + fmt(v.income) + ' ₪, התחייבויות ' + fmt(v.oblig) + ' ₪, יחס החזר ' + pti.toFixed(0) + '%' };
    },
    shtei: function (v) {
      var single = [[1978745, 0], [2347040, 3.5], [6055070, 5], [20183565, 8], [Infinity, 10]], additional = [[6055070, 8], [Infinity, 10]];
      var tax = function (p, b) { var t = 0, prev = 0; for (var k = 0; k < b.length; k++) { if (p > prev) t += (Math.min(p, b[k][0]) - prev) * b[k][1] / 100; prev = b[k][0]; } return t; };
      var extra = tax(v.newprice, additional) - tax(v.newprice, single);
      var flow = v.rent * (1 - v.costs / 100) - v.pay, gain = v.value * (Math.pow(1 + v.growth / 100, v.horizon) - 1);
      var capcost = v.equity * v.rate / 100 * v.horizon;
      var net = gain + flow * 12 * v.horizon - extra - capcost;
      var cls = net > 0 ? '<span class="pill ok">בתרחיש הזה ההחזקה מובילה ב-' + fmt(net) + ' ₪</span>' : '<span class="pill bad">בתרחיש הזה המכירה עדיפה ב-' + fmt(-net) + ' ₪</span>';
      return { flow: (flow < 0 ? '-₪' : '₪') + fmt(Math.abs(flow)), extra: '₪' + fmt(extra), capcost: '₪' + fmt(capcost), gain: '₪' + fmt(gain), cls: cls,
        _note: 'מחשבון למכור או להחזיק: דירה קיימת ' + fmt(v.value) + ' ₪, שכירות ' + fmt(v.rent) + ' ₪, משכנתא עליה ' + fmt(v.pay) + ' ₪/חודש, דירה חדשה ' + fmt(v.newprice) + ' ₪, תוספת מס רכישה ' + fmt(extra) + ' ₪, אופק ' + v.horizon + ' שנים' };
    },
    horim: function (v) {
      var need = v.price * 0.25, gap = Math.max(0, need - v.own), max = Math.max(0, v.value * 0.5 - v.balance);
      var pay = gap ? pmt(gap, v.rate, v.years) : 0, pti = v.income ? pay / v.income * 100 : 0;
      var cls = gap <= 0 ? '<span class="pill ok">לילד יש מספיק הון עצמי לדירה יחידה. עזרה תקטין את המשכנתא שלו</span>'
        : gap > max ? '<span class="pill bad">על דירת ההורים אפשר לגייס עד כ-' + fmt(max) + ' ₪. חסרים עוד כ-' + fmt(gap - max) + ' ₪</span>'
        : pti > 40 ? '<span class="pill bad">ההחזר הוא ' + pti.toFixed(0) + '% מההכנסה של ההורים, מעל 40%. כדאי לבדוק תקופה ארוכה יותר או סכום קטן יותר</span>'
        : pti > 30 ? '<span class="pill mid">ההחזר הוא ' + pti.toFixed(0) + '% מההכנסה של ההורים. כדאי לבדוק איך זה נראה גם אחרי הפרישה</span>'
        : '<span class="pill ok">בתרחיש הזה ההורים יכולים לסגור את הפער, וההחזר בטווח סביר</span>';
      return { need: '₪' + fmt(need), gap: '₪' + fmt(gap), max: '₪' + fmt(max), pay: '₪' + fmt(pay), pti: pti.toFixed(0) + '%', cls: cls,
        _note: 'מחשבון עזרת הורים: דירת הילד ' + fmt(v.price) + ' ₪, הון של הילד ' + fmt(v.own) + ' ₪, חסר ' + fmt(gap) + ' ₪. דירת ההורים ' + fmt(v.value) + ' ₪, יתרה ' + fmt(v.balance) + ' ₪, אפשר לגייס עד ' + fmt(max) + ' ₪. הכנסת ההורים ' + fmt(v.income) + ' ₪, החזר ' + fmt(pay) + ' ₪/חודש (' + pti.toFixed(0) + '%) ב-' + v.rate + '% ל-' + v.years + ' שנים' };
    },
    piraon: function (v) {
      var n = v.years * 12, pay = pmt(v.balance, v.rate, v.years), pv = function (r) { var i = r / 100 / 12; return i === 0 ? pay * n : pay * (1 - Math.pow(1 + i, -n)) / i; };
      var cap = v.avg < v.rate ? Math.max(0, pv(v.avg) - v.balance) : 0, disc = v.age >= 5 ? 30 : (v.age >= 3 ? 20 : 0);
      var capNet = cap * (1 - disc / 100), notice = v.notice >= 10 ? 0 : v.balance * 0.001, total = capNet + notice + 60;
      var cls = cap === 0 ? '<span class="pill ok">הריבית הממוצעת היום לא נמוכה מהריבית בחוזה, ולכן אין עמלת היוון</span>'
        : (total > v.balance * 0.05 ? '<span class="pill bad">עמלה גבוהה. כדאי לבדוק פירעון חלקי, מועד אחר או מחזור רק של המסלולים בלי עמלה</span>' : '<span class="pill mid">יש עמלת היוון. בודקים אם החיסכון במחזור גדול ממנה</span>');
      return { cap: '₪' + fmt(cap), disc: disc + '%', capnet: '₪' + fmt(capNet), notice: '₪' + fmt(notice), total: '₪' + fmt(total), cls: cls,
        _note: 'מחשבון עמלת פירעון: מסלול קבוע ' + fmt(v.balance) + ' ₪, ריבית בחוזה ' + v.rate + '%, ממוצעת היום ' + v.avg + '%, ' + v.years + ' שנים שנותרו, ותק ' + v.age + ' שנים. עמלה משוערת ' + fmt(total) + ' ₪' };
    },
    kdaiut: function (v) {
      var a = pmt(v.balance, v.cur, v.years), b = pmt(v.balance + v.fee, v.next, v.years), save = a - b, gross = save * v.years * 12, net = gross - v.costs;
      var back = save > 0 ? Math.ceil(v.costs / save) : 0;
      var cls = save <= 0 ? '<span class="pill bad">אחרי העמלה ההחזר לא יורד. בתרחיש הזה מחזור מלא לא משתלם</span>'
        : (back > 60 ? '<span class="pill mid">העלויות חוזרות רק אחרי ' + back + ' חודשים. כדאי לבדוק מחזור חלקי</span>' : '<span class="pill ok">העלויות חוזרות תוך כ-' + back + ' חודשים</span>');
      return { now: '₪' + fmt(a), next: '₪' + fmt(b), monthly: (save < 0 ? '-₪' : '₪') + fmt(Math.abs(save)), net: (net < 0 ? '-₪' : '₪') + fmt(Math.abs(net)), back: back ? back + ' חודשים' : '—', cls: cls,
        _note: 'מחשבון כדאיות מחזור: יתרה ' + fmt(v.balance) + ' ₪, ' + v.cur + '% היום מול ' + v.next + '% אחרי, ' + v.years + ' שנים, עמלת פירעון ' + fmt(v.fee) + ' ₪, עלויות ' + fmt(v.costs) + ' ₪. חיסכון חודשי ' + fmt(save) + ' ₪, נטו לתקופה ' + fmt(net) + ' ₪' };
    },
    sachar: function (v) {
      var base = pmt(v.loan, v.rate, v.years), n = v.years * 12, save = base - pmt(v.loan, Math.max(0.01, v.rate - v.gap), v.years);
      var back = Math.round(v.fee / save), lo = 0, hi = v.rate - 0.01;
      for (var k = 0; k < 40; k++) { var mid = (lo + hi) / 2; if ((base - pmt(v.loan, v.rate - mid, v.years)) * n < v.fee) lo = mid; else hi = mid; }
      var cls = back > n ? '<span class="pill bad">בתרחיש הזה שכר הטרחה לא חוזר לאורך התקופה</span>'
        : (back > 60 ? '<span class="pill mid">החזרה איטית, יותר מחמש שנים. שקלו פגישה בודדת במקום ליווי מלא</span>' : '<span class="pill ok">בתרחיש הזה שכר הטרחה חוזר תוך חמש שנים</span>');
      return { monthly: '₪' + fmt(save), total: '₪' + fmt(save * n), back: back > n ? '—' : back + ' חודשים', min: hi.toFixed(2) + '%', cls: cls };
    },
    mivne: function (v) {
      var min = Math.max(0, v.balance - v.land), cap = min * 1.2, gapTotal = Math.max(0, v.reinst - min);
      var ratio = v.reinst > 0 ? Math.min(1, min / v.reinst) : 1, partial = v.damage * ratio, gapPart = v.damage - partial;
      var cls = v.balance <= 30000 ? '<span class="pill ok">יתרה של 30,000 ₪ ומטה: לפי הוראה 451 אין חובה לביטוח נכס</span>'
        : (gapTotal > 0 ? '<span class="pill bad">ביטוח לפי דרישת הבנק בלבד משאיר פער של כ-' + fmt(gapTotal) + ' ₪ באובדן מלא</span>' : '<span class="pill ok">הסכום שהבנק דורש מכסה את ערך הכינון</span>');
      return { min: '₪' + fmt(min), cap: '₪' + fmt(cap), gap: '₪' + fmt(gapTotal), partial: '₪' + fmt(partial), gappart: '₪' + fmt(gapPart), cls: cls,
        _note: 'מחשבון ביטוח מבנה: יתרה ' + fmt(v.balance) + ' ₪, ערך קרקע ' + fmt(v.land) + ' ₪, ערך כינון ' + fmt(v.reinst) + ' ₪. הבנק דורש ' + fmt(min) + ' ₪, פער באובדן מלא ' + fmt(gapTotal) + ' ₪' };
    },
    kamadira: function (v) {
      var pay = Math.max(0, v.income * v.pti / 100 - v.oblig), i = v.rate / 100 / 12, n = v.years * 12;
      var loanInc = i === 0 ? pay * n : pay * (1 - Math.pow(1 + i, -n)) / i;
      var byEquity = v.ltv < 100 ? v.equity / (1 - v.ltv / 100) : Infinity, byIncome = v.equity + loanInc;
      var price = Math.min(byEquity, byIncome), loan = Math.max(0, price - v.equity);
      var cls = byEquity < byIncome ? '<span class="pill mid">ההון העצמי הוא מה שמגביל אתכם. כל 100 אלף ₪ הון נוסף מגדילים את התקרה בכ-' + fmt(100000 / (1 - v.ltv / 100)) + ' ₪</span>'
        : '<span class="pill mid">ההכנסה היא מה שמגבילה אתכם. הארכת תקופה או סגירת הלוואות קיימות מגדילות את התקרה</span>';
      return { pay: '₪' + fmt(pay), price: '₪' + fmt(price), loan: '₪' + fmt(loan), byeq: '₪' + fmt(byEquity), byinc: '₪' + fmt(byIncome), cls: cls,
        _note: 'מחשבון כמה דירה: הכנסה נטו ' + fmt(v.income) + ' ₪, התחייבויות ' + fmt(v.oblig) + ' ₪, הון ' + fmt(v.equity) + ' ₪, מימון עד ' + v.ltv + '%, יחס החזר ' + v.pti + '%, ' + v.rate + '% ל-' + v.years + ' שנים. מחיר מקסימלי ' + fmt(price) + ' ₪, משכנתא ' + fmt(loan) + ' ₪' };
    },
    atzmai: function (v) {
      // disposable income (BOI directive 329) = net income minus loans with more than 18 months left; payment = 40% of it
      var i = v.rate / 100 / 12, n = v.years * 12, round = function (x) { return Math.round(x / 10000) * 10000; };
      var free = function (own, loans) { return Math.max(0, own + v.spouse - loans); };
      var loanFor = function (f) { return f * 0.4 * (1 - Math.pow(1 + i, -n)) / i; };
      var isNew = v.prev === 0, own = isNew ? v.last : (v.last + v.prev) / 2, weakOwn = isNew ? v.last : Math.min(v.last, v.prev);
      var f = free(own, v.loans), loan = round(loanFor(f)), weak = round(loanFor(free(weakOwn, v.loans))), cut = round(loanFor(free(own, 0))) - loan;
      var cls = f === 0 ? '<span class="pill bad">ההלוואות גבוהות מההכנסה. מתחילים בסידור ההלוואות, ורק אחר כך מגישים</span>'
        : isNew ? '<span class="pill mid">עסק חדש: הבנק ירצה לראות רציפות, למשל עבודה קודמת כשכירים באותו תחום</span>'
        : v.last < v.prev ? '<span class="pill mid">ההכנסה ירדה בשנה האחרונה. תכננו לפי הסכום של השנה החלשה, והכינו הסבר מתועד</span>'
        : cut > 0 ? '<span class="pill mid">הלוואה שנשארו לה 18 חודשים או פחות לא נספרת. בדקו את יתרת התקופה של כל הלוואה</span>'
        : '<span class="pill ok">אין הלוואות שמקטינות את הסכום. השלב הבא הוא להכין את הדוחות והאישורים</span>';
      return { loan: '₪' + fmt(loan), pay: '₪' + fmt(f * 0.4), free: '₪' + fmt(f), weak: isNew ? '—' : '₪' + fmt(weak), cut: '₪' + fmt(cut), cls: cls,
        _note: 'מחשבון עצמאים: נטו ' + fmt(v.last) + ' ₪ בשנה האחרונה, ' + (isNew ? 'עסק חדש' : fmt(v.prev) + ' ₪ בשנה שלפניה') + ', בן/בת זוג ' + fmt(v.spouse) + ' ₪, הלוואות ' + fmt(v.loans) + ' ₪/חודש, ' + v.rate + '% ל-' + v.years + ' שנים. משכנתא משוערת ' + fmt(loan) + ' ₪, החזר ' + fmt(f * 0.4) + ' ₪/חודש' };
    },
    tsumot: function (v) {
      var linked = v.amount * v.share / 100, growth = Math.pow(1 + v.idx / 100, v.months / 12) - 1, cost = linked * growth;
      return { linked: '₪' + fmt(linked), cost: '₪' + fmt(cost), monthly: '₪' + fmt(v.months ? cost / v.months : 0),
        _note: 'מחשבון הצמדה לתשומות: יתרת תשלומים לקבלן ' + fmt(v.amount) + ' ₪, צמוד ' + v.share + '%, ' + v.months + ' חודשים, מדד שנתי ' + v.idx + '%. הצמדה משוערת ' + fmt(cost) + ' ₪' };
    },
    selfemployed: function (v) { var profit = Math.max(0, v.gross - v.exp); var ni = selfEmployedNI(profit); var taxable = Math.max(0, profit - v.pension - ni * 0.52); var tax = incomeTax(taxable); var net = profit - ni - tax - v.pension; return { annual: '₪' + fmt(net), monthly: '₪' + fmt(net / 12), _href: 'mashkanta-leatzmaim.html?neto=' + Math.max(0, Math.round(net / 12)) + '#calc-atzmai' }; }
  };
  $$('[data-calc]').forEach(function (box) {
    var type = box.getAttribute('data-calc'), fn = CALCS[type]; if (!fn) return;
    // ?neto= comes from the self-employed net calculator: fill both years, the visitor then corrects the earlier one
    var neto = type === 'atzmai' ? parseInt(new URLSearchParams(location.search).get('neto'), 10) : 0;
    if (neto > 0) { $('[name=last]', box).value = neto; $('[name=prev]', box).value = neto; $('[data-neto]', box).hidden = false; }
    var run = function () {
      var v = {};
      $$('input[type=range]', box).forEach(function (inp) {
        v[inp.name] = parseFloat(inp.value);
        var out = $('output[for="' + inp.id + '"]', box);
        if (out) { var u = inp.getAttribute('data-unit') || ''; var val = parseFloat(inp.value); out.textContent = u === '₪' ? '₪' + fmt(val) : (u === '%' ? val.toFixed(2).replace(/\.?0+$/, '') + '%' : val + (u ? ' ' + u : '')); }
      });
      var r = fn(v);
      if (r._note) { box.setAttribute('data-summary', r._note); delete r._note; }
      if (r._href) { $('[data-next]', box).href = r._href; delete r._href; }
      Object.keys(r).forEach(function (k) { var el = $('[data-out="' + k + '"]', box); if (el) { if (k === 'cls') el.innerHTML = r[k]; else el.textContent = r[k]; } });
    };
    $$('input', box).forEach(function (inp) { inp.addEventListener('input', run); });
    run();
  });

  /* ===== step-by-step quiz forms (form[data-steps]): one fieldset at a time ===== */
  $$('form[data-steps]').forEach(function (form) {
    var steps = $$('fieldset.step', form), cur = 0, started = false;
    var back = $('[data-step-back]', form), count = $('.steps-count', form), quiz = form.getAttribute('data-lead') || 'quiz';
    var show = function (k) {
      cur = Math.max(0, Math.min(k, steps.length - 1));
      steps.forEach(function (fs, j) { fs.hidden = j !== cur; });
      if (back) back.hidden = cur === 0;
      if (count) count.textContent = 'שלב ' + (cur + 1) + ' מתוך ' + steps.length;
      var first = $('input:checked, input', steps[cur]); if (first && k > 0) first.focus();
    };
    $$('input[type=radio]', form).forEach(function (r) {
      r.addEventListener('change', function () {
        if (!started) { started = true; window.menifaTrack('quiz_start', { quiz: quiz }); }
        window.menifaTrack('quiz_step', { step_number: cur + 1 });
        if (cur < steps.length - 1) show(cur + 1);
        if (cur === steps.length - 1) window.menifaTrack('quiz_complete', { quiz: quiz });
      });
    });
    // clear the answer we return to: re-clicking a checked radio fires no change event, so the form would get stuck
    if (back) back.addEventListener('click', function () { show(cur - 1); var c = $('input[type=radio]:checked', steps[cur]); if (c) c.checked = false; });
    show(0);
  });

  /* ===== lead forms ===== */
  // An Israeli mobile, local or +972. Seven identical digits (050-0000000) or 1234567 are filler, not a phone:
  // stopping them here keeps them out of the leads sheet and out of Meta's Lead event.
  function isRealMobile(raw) {
    var d = String(raw || '').replace(/\D/g, '').replace(/^(00)?972/, '').replace(/^0/, '');
    return /^5\d{8}$/.test(d) && !/(\d)\1{6}$/.test(d) && !/1234567$/.test(d);
  }
  $$('form[data-lead]').forEach(function (form) {
    var err = $('.form-err', form), ok = form.parentNode.querySelector('.form-ok');
    var leadKey = form.getAttribute('data-lead') || '';
    if (leadKey.indexOf('lp') === 0) {
      var formStarted = false;
      form.addEventListener('focusin', function () {
        if (formStarted) return;
        formStarted = true;
        window.menifaTrack('form_start', {
          form_id: form.id || leadKey,
          page_path: location.pathname,
          lead_source: 'lp'
        });
      });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {}, extra = [];
      $$('input, select, textarea', form).forEach(function (el) { if (!el.name) return; if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; return; } data[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim(); });
      $$('fieldset[data-q]', form).forEach(function (fs) { var c = $('input:checked', fs); if (c) extra.push($('legend', fs).textContent.trim() + ' ' + c.value); });
      if (!data.name || data.name.length < 2) { err.textContent = 'נא למלא שם מלא.'; $('[name=name]', form).focus(); return; }
      if (!isRealMobile(data.phone)) { err.textContent = 'נא למלא מספר נייד תקין, 10 ספרות שמתחילות ב-05.'; $('[name=phone]', form).focus(); return; }
      if (!data.consent) { err.textContent = 'כדי שתמיר יוכל לחזור אליכם יש לאשר את מדיניות הפרטיות.'; $('[name=consent]', form).focus(); return; }
      err.textContent = '';
      var calcBox = form.getAttribute('data-calc-note') && document.getElementById(form.getAttribute('data-calc-note'));
      if (calcBox && calcBox.getAttribute('data-summary')) data.note = (data.note ? data.note + ' | ' : '') + calcBox.getAttribute('data-summary');
      data.page = location.pathname; data.source = form.getAttribute('data-lead'); data.ts = new Date().toISOString();
      data.form_version = 'site-v1';
      var ids = window.menifaIds ? window.menifaIds() : {};
      data.event_id = ids.event_id || '';
      var att = {}; try { att = JSON.parse(sessionStorage.getItem('menifa-att') || '{}'); } catch (er) {}
      Object.keys(att).forEach(function (k) { data[k] = att[k]; });
      data.referrer = leadOrigin(att);
      data.fbp = ids.fbp || '';
      data.fbc = ids.fbc || '';
      data.ua = navigator.userAgent;
      data.event_source_url = location.origin + location.pathname;
      data.cookie_marketing = (consent && consent.marketing) ? 'כן' : 'לא';
      var msg = 'שלום תמיר, השארתי פרטים באתר מניפה.\nשם: ' + data.name + '\nטלפון: ' + data.phone + (data.need ? '\nנושא: ' + data.need : '') + (data.when ? '\nמתי נוח: ' + data.when : '') + (extra.length ? '\n' + extra.join('\n') : '') + (data.note ? '\nהערה: ' + data.note : '');
      data.answers = extra;
      var finish = function (sent) {
        form.hidden = true;
        if (ok) {
          ok.classList.add('show');
          $('[data-f=okmsg]', ok).textContent = sent ? 'הפרטים התקבלו. תמיר יחזור אליכם בהקדם, בשעות הפעילות.' : 'עוד צעד אחד: לחצו על הכפתור כדי לשלוח את הפרטים לתמיר בוואטסאפ.';
          var a = $('[data-f=wa]', ok); a.href = waLink(msg); a.textContent = sent ? 'רוצים מענה מהיר יותר? כתבו בוואטסאפ' : 'שליחת הפרטים בוואטסאפ';
          ok.focus();
        }
      };
      if (CONFIG.leadWebhook && isLiveHost()) {
        // form-urlencoded + cors, so a non-2xx Make response is visible. keepalive survives page navigation.
        var body = new URLSearchParams();
        Object.keys(data).forEach(function (k) { var v = data[k]; body.append(k, Array.isArray(v) ? v.join(' | ') : (v === true ? 'כן' : v === false ? 'לא' : String(v == null ? '' : v))); });
        var done = false, t = setTimeout(function () { if (!done) { done = true; finish(false); } }, 6000);
        if (CONFIG.capiWebhook && data.cookie_marketing === 'כן') { try { fetch(CONFIG.capiWebhook, { method: 'POST', mode: 'no-cors', keepalive: true, body: new URLSearchParams(body) }).catch(function () {}); } catch (er) {} }
        fetch(CONFIG.leadWebhook, { method: 'POST', mode: 'cors', keepalive: true, body: body })
          .then(function (res) {
            if (done) return;
            done = true;
            clearTimeout(t);
            if (res && res.ok) {
              if (isCampaignLead(data.source)) fireMetaLead(data.event_id);
              trackFormSuccess(form, data);
              finish(true);
              if (!isCampaignLead(data.source) && !form.hasAttribute('data-no-todah')) location.assign('/todah.html?f=' + encodeURIComponent(String(data.source || '').slice(0, 40)));
            } else finish(false);
          }, function () { if (!done) { done = true; clearTimeout(t); finish(false); } });
      } else {
        finish(false);
        if (ok && !isLiveHost()) $('[data-f=okmsg]', ok).textContent = 'זו תצוגה מקדימה של האתר, ולכן הפרטים לא נשלחו.';
      }
    });
  });

  /* ===== weekly club: sign-up forms and the exit pop-up =====
     Every form[data-club] posts {action:join} to its own Make webhook (scenario 7667875), never to the leads one:
     a subscriber gave an e-mail for a newsletter, not a phone for a call. */
  (function () {
    var KEY = 'menifa-club', DAY = 864e5, MAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/;
    var CONSENT = 'אני מאשר/ת למניפה פיננסית לשלוח לי למייל עדכון שבועי, הכולל גם דברי פרסומת. אפשר להסיר בכל עת בלחיצה.';
    // Previews and local copies never create a real subscriber.
    var live = isLiveHost();
    function post(o, cb) {
      if (!live) { setTimeout(function () { cb(true); }, 200); return; }
      var done = false, end = function (ok) { if (!done) { done = true; clearTimeout(t); cb(ok); } };
      var t = setTimeout(function () { end(false); }, 8000);
      fetch(CONFIG.clubWebhook, { method: 'POST', mode: 'cors', keepalive: true, body: new URLSearchParams(o) }).then(function (r) { end(r.ok); }, function () { end(false); });
    }
    function bind(form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var mail = $('[name=email]', form), ok = $('[name=consent]', form), err = $('.form-err', form), b = $('[type=submit]', form);
        if (!MAIL.test(mail.value.trim())) { err.textContent = 'נא למלא כתובת מייל תקינה.'; mail.focus(); return; }
        if (!ok.checked) { err.textContent = 'כדי שנוכל לשלוח את העדכון, צריך לסמן את האישור.'; ok.focus(); return; }
        err.textContent = ''; b.disabled = true;
        post({ action: 'join', email: mail.value.trim(), consent: 'כן', consent_text: CONSENT, page: location.pathname, source: form.getAttribute('data-club') }, function (sent) {
          b.disabled = false;
          if (!sent) { err.textContent = 'ההרשמה לא נקלטה. נסו שוב בעוד רגע, או כתבו לנו: menifainance@gmail.com'; return; }
          store.set(KEY, { joined: Date.now() });
          window.menifaTrack('newsletter_signup', { form_id: form.getAttribute('data-club'), page_path: location.pathname });
          var done = form.parentNode.querySelector('.club-ok');
          form.hidden = true; done.hidden = false; done.focus();
        });
      });
    }
    $$('form[data-club]').forEach(bind);

    var leave = $('[data-club-leave]');
    if (leave) {
      var token = new URLSearchParams(location.search).get('t') || '', msg = $('[data-club-leave-msg]');
      if (!/^[0-9a-f]{64}$/.test(token)) { leave.hidden = true; msg.textContent = 'הקישור לא מלא. שלחו מייל עם המילה "הסרה" לכתובת menifainance@gmail.com ונסיר אתכם.'; }
      leave.addEventListener('click', function () {
        leave.disabled = true;
        post({ action: 'leave', token: token }, function (sent) {
          leave.disabled = false; leave.hidden = sent;
          msg.textContent = sent ? 'הבקשה התקבלה, והכתובת שלכם תוסר מהרשימה.' : 'הבקשה לא נקלטה. נסו שוב, או שלחו מייל עם המילה "הסרה" לכתובת menifainance@gmail.com.';
        });
      });
    }

    var p = location.pathname, s = (!live && location.hash === '#club') ? {} : store.get(KEY) || {}, clubPage = !!$('form[data-club]');

    /* Every blog article ends with the sign-up form, after the lead card. Built here so the consent wording has one source. */
    var art = /^\/blog\//.test(p) && !clubPage && !s.joined && $('article.prose');
    if (art) {
      var end = document.createElement('section');
      end.className = 'card club-end'; end.setAttribute('aria-labelledby', 'club-end-t');
      end.innerHTML = '<h2 id="club-end-t">רוצים להישאר מעודכנים?</h2>' +
        '<p>פעם בשבוע, מייל קצר אחד מתמיר גרמה: מה קרה במשכנתאות, בנדל"ן ובקרנות הפנסיה והגמל, ומה זה אומר על הכסף שלכם. ללא עלות.</p>' +
        '<form class="club-form" data-club="article" novalidate><label for="club-a">המייל שלכם</label><input id="club-a" name="email" type="email" inputmode="email" autocomplete="email" dir="ltr" placeholder="name@example.com" required>' +
        '<label class="club-ck"><input name="consent" type="checkbox" required><span>' + CONSENT + ' <a href="/privacy.html">מדיניות הפרטיות</a></span></label>' +
        '<p class="form-err" role="alert"></p><button class="btn btn-a" type="submit">אני רוצה להצטרף</button></form>' +
        '<p class="club-ok" hidden tabindex="-1" role="status"><b>נרשמתם.</b> בדקות הקרובות יגיע אליכם מייל אישור. אם הוא לא מופיע, בדקו בתיקיית קידומי המכירות או הספאם.</p>';
      art.appendChild(end); bind($('form', end));
    }

    /* Exit pop-up. Not on campaign, legal, thank-you or club pages, and not for someone who started a lead or club form. */
    if (/^\/(lp|q|g|studio)\//.test(p) || /\/(todah|moadon|hasara|privacy|terms|cookies|accessibility|contact|bdikat-tik)(\.html)?$/.test(p) || clubPage) return;
    if (s.joined || (s.shown && Date.now() - s.shown < 30 * DAY)) return;
    var t0 = Date.now(), busy = false, box = null, back = null, deepest = 0, trail = [];
    document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('form[data-lead], form[data-club]')) busy = true; });
    function close() {
      if (!box) return;
      document.body.removeChild(box); box = null;
      document.removeEventListener('keydown', onKey, true);
      if (back && back.focus) back.focus({ preventScroll: true });
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = $$('button, input, a[href]', box).filter(function (x) { return x.offsetParent; }), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
    function open() {
      if (box || busy || (modal && !modal.hidden) || (waPop && !waPop.hidden) || (a11yPanel && !a11yPanel.hidden) || (mnav && mnav.classList.contains('open'))) return;
      off(); store.set(KEY, { shown: Date.now() }); back = document.activeElement;
      box = document.createElement('div'); box.className = 'modal club-pop';
      box.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="club-t"><button class="club-x" type="button" aria-label="סגירה">✕</button>' +
        '<h2 id="club-t">רגע לפני שיוצאים: חשוב לכם להישאר מעודכנים?</h2>' +
        '<div class="club-body"><p>פעם בשבוע, מייל קצר אחד מתמיר גרמה: מה קרה במשכנתאות, בנדל"ן ובקרנות הפנסיה והגמל, ומה זה אומר על הכסף שלכם. ללא עלות.</p>' +
        '<form class="club-form" data-club="popup" novalidate><label for="club-e">המייל שלכם</label><input id="club-e" name="email" type="email" inputmode="email" autocomplete="email" dir="ltr" placeholder="name@example.com" required>' +
        '<label class="club-ck"><input name="consent" type="checkbox" required><span>' + CONSENT + ' <a href="/privacy.html">מדיניות הפרטיות</a></span></label>' +
        '<p class="form-err" role="alert"></p><button class="btn btn-a" type="submit">אני רוצה להצטרף</button><button class="club-no" type="button">לא עכשיו</button></form>' +
        '<p class="club-ok" hidden tabindex="-1" role="status"><b>נרשמתם.</b> בדקות הקרובות יגיע אליכם מייל אישור. אם הוא לא מופיע, בדקו בתיקיית קידומי המכירות או הספאם.</p></div></div>';
      document.body.appendChild(box); bind($('form', box));
      $('.club-x', box).addEventListener('click', close); $('.club-no', box).addEventListener('click', close);
      box.addEventListener('mousedown', function (e) { if (e.target === box) close(); });
      document.addEventListener('keydown', onKey, true);
      $('.club-x', box).focus({ preventScroll: true });
      window.menifaTrack('newsletter_popup_view', { page_path: p });
    }
    /* Desktop: the pointer leaves through the top of the window. Phone: no such signal, so a fast scroll back up after real reading. */
    function onOut(e) { if (!e.relatedTarget && e.clientY <= 0 && Date.now() - t0 > 12000) open(); }
    function onScroll() {
      var y = window.pageYOffset, now = Date.now(), room = document.documentElement.scrollHeight - innerHeight;
      deepest = Math.max(deepest, room > 0 ? y / room : 0);
      trail.push([now, y]);
      trail = trail.filter(function (q) { return now - q[0] <= 350; });
      if (now - t0 > 30000 && deepest > .35 && Math.max.apply(null, trail.map(function (q) { return q[1]; })) - y > innerHeight * .6) open();
    }
    function off() { document.removeEventListener('mouseout', onOut); window.removeEventListener('scroll', onScroll); }
    if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) document.addEventListener('mouseout', onOut);
    else window.addEventListener('scroll', onScroll, { passive: true });
    if (!live && location.hash === '#club') setTimeout(open, 600); // preview link: opens at once, never on the live site
  })();

  /* ===== palette switcher (preview) ===== */
  (function () {
    var KEY = 'menifa-palette', valid = ['goldday', 'privatebank', 'maison', 'atelier', 'emerald', 'navy', 'onyx', 'bordeaux', 'petrol', 'sapphire', 'ivory', 'white', 'royal', 'sand'], light = ['goldday', 'ivory', 'white', 'royal', 'sand', 'atelier'], sig = ['privatebank', 'maison', 'atelier'];
    var fromHash = (location.hash || '').replace('#palette-', '');
    var cur = root.getAttribute('data-palette') === 'goldday' ? 'goldday' : 'privatebank';
    var apply = function (k) { root.classList.toggle('light', light.indexOf(k) > -1); if (k === 'emerald') root.removeAttribute('data-palette'); else root.setAttribute('data-palette', k); $$('[data-pal]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pal') === k)); }); };
    apply(cur);
    var FXKEY = 'menifa-fx';
    var fx = 'refined';
    var applyFx = function (f) { root.classList.toggle('fx-refined', f === 'refined'); $$('[data-fx]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-fx') === f)); }); window.dispatchEvent(new Event('menifa-fx')); };
    applyFx(fx);
    $$('[data-pal]').forEach(function (b) { b.addEventListener('click', function () { cur = b.getAttribute('data-pal'); store.set(KEY, cur); apply(cur); if (sig.indexOf(cur) > -1 && !store.get(FXKEY)) applyFx('refined'); }); });
    $$('[data-fx]').forEach(function (b) { b.addEventListener('click', function () { fx = b.getAttribute('data-fx'); store.set(FXKEY, fx); applyFx(fx); }); });
    var mn = $('[data-pal-min]'), pal = $('#pal');
    if (mn && pal) mn.addEventListener('click', function () { var m = pal.classList.toggle('min'); mn.textContent = m ? 'שילובי צבעים' : 'הסתרה'; });
  })();

  /* ===== refined effects: reveal, count-up, fan tilt ===== */
  (function () {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var targets = $$('.sec-head, .card, .svc, .panel, .prose > h2, .rv');
    targets.forEach(function (el) { el.classList.add('rv'); });
    if (!('IntersectionObserver' in window) || reduce) { targets.forEach(function (el) { el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) { io.observe(el); });
    // count-up for testimonial savings (only in refined mode, starts when visible)
    var counted = false;
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || !root.classList.contains('fx-refined')) return;
        cio.unobserve(e.target);
        var el = e.target, m = el.textContent.match(/(\D*)(\d+)(\D*)/); if (!m) return;
        var end = +m[2], t0 = null;
        var step = function (t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1300); var v = Math.round(end * (1 - Math.pow(1 - k, 3))); el.textContent = m[1] + v + m[3]; if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    }, { threshold: .6 });
    $$('.testi .save').forEach(function (el) { cio.observe(el); });
  })();

  var y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();

  /* yearly average rates -> calculator */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.yr[data-rate]'); if (!b) return;
    var inp = document.getElementById(b.getAttribute('data-target')); if (!inp) return;
    inp.value = b.getAttribute('data-rate'); inp.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelectorAll('.yr.on').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on');
    var rc = document.querySelector('#calc .result-card'); if (rc && rc.getBoundingClientRect().top < 0) rc.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  /* ===== navigation: always land at the top of a new page, smooth in-page anchors, instant-feel prefetch ===== */
  (function () {
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
    var head = function () { var h = document.querySelector('.site-head'); return h ? h.getBoundingClientRect().height : 0; };
    function toTop() {
      var html = document.documentElement, prev = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
      // also scrolls an outer container when the page is embedded (e.g. preview frame)
      try { (document.querySelector('.ticker') || document.body).scrollIntoView({ block: 'start', behavior: 'instant' }); } catch (e) {}
      html.style.scrollBehavior = prev;
    }
    function toHash(hash) {
      var el = hash && hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!el) return false;
      var y = el.getBoundingClientRect().top + window.pageYOffset - 12;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); return true;
    }
    function land() { if (!toHash(location.hash)) toTop(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', land); else land();
    window.addEventListener('pageshow', function (e) { if (e.persisted) land(); });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
      var h = a.getAttribute('href'); if (h.length < 2) return;
      if (toHash(h)) { e.preventDefault(); try { history.pushState(null, '', h); } catch (er) {} }
    });
    // prefetch internal pages on hover / touch so the click opens instantly
    var done = {};
    function pf(e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      var u; try { u = new URL(a.href, location.href); } catch (er) { return; }
      if (u.origin !== location.origin || u.pathname === location.pathname || done[u.pathname] || !/\.html?$|\/$/.test(u.pathname)) return;
      done[u.pathname] = 1; var l = document.createElement('link'); l.rel = 'prefetch'; l.href = u.href; document.head.appendChild(l);
    }
    document.addEventListener('pointerover', pf, { passive: true });
    document.addEventListener('touchstart', pf, { passive: true });
  })();

  /* ===== smart purchase-tax calculator (מס רכישה) ===== */
  (function () {
    var box = document.getElementById('calc-ptax'); if (!box) return;
    var C; try { C = JSON.parse(box.getAttribute('data-ptax')); } catch (e) { return; }
    var q = function (s) { return box.querySelector(s); };
    var N = function (n) { return Math.round(n).toLocaleString('en-US'); };
    var S = function (n) { return '₪' + N(n); };
    var pct = function (r) { return (Math.round(r * 100) / 100).toString().replace(/\.0+$/, '') + '%'; };
    var dstr = function (d) { return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear(); };
    var addD = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
    var addM = function (d, n) { var x = new Date(d); x.setMonth(x.getMonth() + n); return x; };
    var LBL = { single: 'דירה יחידה', upgrade: 'משפרי דיור', additional: 'דירה נוספת', oleh: 'עולה חדש' };
    var price = q('#pt-price'), rng = q('#pt-price-r'), date = q('#pt-date'), hand = q('#pt-hand'), handL = q('.pt-hand-l');
    var two = q('#pt-two'), twoBox = q('.pt-two-box'), share = q('#pt-share'), third = q('#pt-third');
    var today = new Date(); date.value = today.toISOString().slice(0, 10);
    function brk(t) { return t === 'additional' ? C.additional : t === 'oleh' ? C.oleh : C.single; }
    function calc(p, t) {
      var rows = [], prev = 0, tax = 0, marg = 0;
      brk(t).forEach(function (b) {
        var top = b[0] == null ? Infinity : b[0], part = Math.max(0, Math.min(p, top) - prev), tx = part * b[1] / 100;
        rows.push({ from: prev, to: top, rate: b[1], part: part, tax: tx }); if (part > 0) marg = b[1]; tax += tx; prev = top;
      });
      return { tax: tax, rows: rows, marg: marg };
    }
    function val(name) { var r = box.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; }
    function eff(t) { return (third.checked && (t === 'additional' || t === 'upgrade')) ? 'single' : t; }
    function run() {
      var p = Math.max(0, parseInt(String(price.value).replace(/[^\d]/g, ''), 10) || 0);
      var t0 = val('pt-type'), deal = val('pt-deal'), t = eff(t0);
      handL.hidden = deal !== 'new';
      twoBox.hidden = !two.checked;
      var sh = two.checked ? parseInt(share.value, 10) / 100 : 1;
      q('output[for="pt-share"]').textContent = Math.round(sh * 100) + '%';
      var A = calc(p, t), tax = A.tax * sh, rowsHtml = '';
      A.rows.forEach(function (r) {
        var lab = r.to === Infinity ? 'מעל ' + N(r.from) : (r.from ? N(r.from) + ' עד ' : 'עד ') + N(r.to);
        rowsHtml += '<tr class="' + (r.part > 0 ? (r.tax > 0 ? 'hit' : '') : 'off') + '"><td>' + lab + '</td><td>' + pct(r.rate) + '</td><td>' + (r.part ? S(r.part * sh) : '—') + '</td><td>' + (r.part ? S(r.tax * sh) : '—') + '</td></tr>';
      });
      var B = null, t2 = '';
      if (two.checked) {
        t2 = val('pt-type2'); B = calc(p, t2 === 'upgrade' ? 'single' : t2);
        var b = B.tax * (1 - sh); tax += b;
        rowsHtml += '<tr class="hit"><td colspan="3">רוכש שני (' + Math.round((1 - sh) * 100) + '%, ' + LBL[t2] + ')</td><td>' + S(b) + '</td></tr>';
      }
      rowsHtml += '</tbody><tfoot><tr><td colspan="3">סה״כ מס רכישה</td><td>' + S(tax) + '</td></tr></tfoot><tbody>';
      q('[data-pt="rows"]').innerHTML = rowsHtml;
      q('[data-pt="tax"]').textContent = S(tax); q('[data-pt="tax2"]').textContent = S(tax);
      q('[data-pt="eff"]').textContent = p ? (tax / p * 100).toFixed(2) + '%' : '—';
      q('[data-pt="marg"]').textContent = pct(A.marg);
      // comparison
      var cmp = '';
      if (t === 'single' || t === 'oleh') {
        var add = calc(p, 'additional').tax * sh + (B ? B.tax * (1 - sh) : 0);
        cmp = 'לעומת רוכש <b>דירה נוספת</b>: ' + S(add) + '. המעמד שלכם חוסך <b>' + S(add - tax) + '</b>.';
        if (t === 'oleh') { var reg = calc(p, 'single').tax * sh + (B ? B.tax * (1 - sh) : 0); if (reg > tax) cmp += ' ולעומת מדרגות רגילות של דירה יחידה: חיסכון של <b>' + S(reg - tax) + '</b>.'; }
        if (t0 !== t) cmp += ' (חושב כדירה יחידה, כי חלק של עד שליש בדירה אחרת לא נספר.)';
      }
      if (t0 === 'upgrade' && t === 'single' && !third.checked) {
        var addU = calc(p, 'additional').tax * sh + (B ? B.tax * (1 - sh) : 0);
        cmp = 'בתנאי שהדירה הקודמת תימכר בזמן. אם לא, המס יעלה ל-' + S(addU) + ', כלומר <b>' + S(addU - tax) + ' יותר</b>, ועוד הצמדה וריבית.';
      }
      if (t === 'additional') {
        var sg = calc(p, 'single').tax * sh + (B ? B.tax * (1 - sh) : 0);
        cmp = 'אילו זו הייתה <b>דירה יחידה</b>, למשל אם הדירה הקיימת נמכרת במסגרת שדרוג דיור: ' + S(sg) + '. ההפרש: <b>' + S(tax - sg) + '</b>.';
      }
      q('[data-pt="cmp"]').innerHTML = cmp;
      // cash
      var ltv = C.ltv[t0 === 'upgrade' ? 'upgrade' : t] || 75, eq = p * (1 - ltv / 100);
      q('[data-pt="eq"]').textContent = S(eq);
      q('[data-pt="eqn"]').textContent = 'מימון עד ' + ltv + '% (' + (t0 === 'upgrade' ? 'משפר דיור' : t === 'additional' ? 'דירה נוספת' : 'דירה יחידה') + ', לפי בנק ישראל)';
      q('[data-pt="cash"]').textContent = S(eq + tax);
      // dates
      var d = date.value ? new Date(date.value) : today, dl = '';
      dl += '<li>דיווח העסקה לרשות המסים: עד <b>' + dstr(addD(d, 30)) + '</b> (30 יום)</li>';
      dl += '<li>תשלום מס הרכישה: עד <b>' + dstr(addD(d, 60)) + '</b> (60 יום). איחור גורר הצמדה וקנסות.</li>';
      if (t0 === 'upgrade' && !third.checked) {
        if (deal === 'used') dl += '<li class="warn">מכירת הדירה הקודמת: עד <b>' + dstr(addM(d, C.sell_months_used)) + '</b> (' + C.sell_months_used + ' חודשים מהרכישה)</li>';
        else dl += '<li class="warn">מכירת הדירה הקודמת: עד ' + (hand.value ? '<b>' + dstr(addM(new Date(hand.value), C.sell_months_new)) + '</b>' : C.sell_months_new + ' חודשים ממסירת הדירה החדשה') + ' (' + C.sell_months_new + ' חודשים מהמסירה)</li>';
      }
      if (t === 'oleh') dl += '<li>ההטבה לעולים חלה על רכישה בתוך 7 שנים מיום העלייה.</li>';
      q('[data-pt="dates"]').innerHTML = dl;
      // tips
      var tips = [], F = C.single[0][0], F2 = C.single[1][0];
      if ((t === 'single' || t === 'oleh') && p > F && p - F <= 200000) {
        var save = calc(p, t).tax - calc(F, t).tax;
        tips.push('המחיר עובר את תקרת הפטור (' + S(F) + ') ב-<b>' + S(p - F) + '</b>. הורדה של הסכום הזה במו״מ חוסכת <b>' + S(save * sh) + '</b> מס, מעבר להנחה עצמה.');
      }
      if (t === 'single' && p > F2 && p - F2 <= 150000) tips.push('עברתם את המדרגה של 5% ב-<b>' + S(p - F2) + '</b>. כל שקל מעל ' + S(F2) + ' ממוסה ב-5% במקום 3.5%.');
      if (tax > 0) tips.push('<b>מיטלטלין</b> (מטבח, מזגנים, ריהוט) שנמכרים עם הדירה אפשר לפרט בחוזה בנפרד, בשווי אמיתי ומתועד. הם לא חייבים במס רכישה, ורשות המסים בודקת שהשווי סביר.');
      if (deal === 'new') tips.push('בדירה מקבלן מס הרכישה מחושב על המחיר <b>כולל מע״מ</b>. שדרוגים ותוספות שנכנסים לחוזה מגדילים את המס.');
      if (t0 === 'upgrade' && !third.checked) tips.push('לא בטוחים שתמכרו בזמן? <b>הלוואת גישור</b> ותכנון נכון של המשכנתא נותנים מרווח. זה נבנה מראש, לא אחרי שהמועד עובר.');
      if (t === 'additional') tips.push('בני זוג נחשבים <b>יחידה אחת</b>. גם אם הדירה הקיימת רשומה רק על שם אחד מכם, הרכישה המשותפת היא דירה נוספת.');
      if (t === 'additional' && !third.checked) tips.push('יש לכם בדירה הקיימת חלק של <b>עד שליש</b>? סמנו את האפשרות. במקרה כזה הדירה לא נספרת והמס יורד משמעותית.');
      if (two.checked) tips.push('ברכישה של הורה וילד, כל אחד ממוסה לפי המצב שלו. <b>חלוקת הבעלות</b> משנה את המס. הזיזו את הסרגל וראו כמה.');
      if (t === 'oleh') tips.push('שירות צבאי לא נספר בתוך 7 השנים. כדאי לבקש אישור זכאות לפני החתימה.');
      q('[data-pt="tips"]').innerHTML = tips.slice(0, 4).map(function (x) { return '<li>' + x + '</li>'; }).join('');
    }
    price.addEventListener('input', function () {
      var raw = price.value.replace(/[^\d]/g, '').slice(0, 9), n = parseInt(raw, 10) || 0;
      price.value = raw ? N(n) : ''; rng.value = Math.min(Math.max(n, +rng.min), +rng.max); run();
    });
    price.addEventListener('focus', function () { price.select(); });
    rng.addEventListener('input', function () { price.value = N(+rng.value); run(); });
    box.addEventListener('change', run);
    share.addEventListener('input', run);
    run();
  })();

  /* Direct WhatsApp button on every page that loads this file.
     Pages that already have .fab-wa keep that one control (the topic
     popup is retired). Pages without it get a single injected link.
     Twin logic: q/assets/js/aic-track.js. Prefill is built at click time.
     GA4 and Meta Contact run only when consent already allows that
     category. A click before consent is not queued. */
  (function mountWaFloat() {
    if (/^\/(lp|q)\/(ihud|mihzur)(\/|\/index\.html)?$/i.test(String(location.pathname || ''))) return;
    var WA_NUMBER = CONFIG.whatsapp;
    var LABEL = 'וואטסאפ — לתיאום שיחה';
    var GREETING = 'שלום, אשמח לתיאום שיחה';
    var SVG = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.6a8.6 8.6 0 0 1-12.7 7.6L3 20.6l1.5-4.6A8.6 8.6 0 1 1 20.5 11.6z"/><path d="M9 8.6c.2 2.9 2.6 5.6 5.6 6.3l1.2-1.3-1.8-1-1 .8a5 5 0 0 1-2.4-2.4l.8-1-1-1.8z" fill="currentColor" stroke="none"/></svg>';
    var link = null;
    var heldFocus = false;
    var queued = false;

    function isHome() {
      var path = String(location.pathname || '/');
      var bare = path.replace(/\/index\.html$/i, '').replace(/\/+$/, '');
      return bare === '';
    }
    function pickAtt() {
      var att = {};
      try { att = JSON.parse(sessionStorage.getItem('menifa-att') || '{}'); } catch (e) {}
      var qp = null;
      try { qp = new URLSearchParams(location.search); } catch (e2) {}
      return function (key) {
        var fromUrl = qp && qp.get(key);
        if (fromUrl) return fromUrl;
        if (att && att[key] != null && att[key] !== '') return String(att[key]);
        return '';
      };
    }
    function safeToken(value, max) {
      var s = String(value || '').trim();
      if (!s) return '';
      if (/@/.test(s) || /(?:\+972|0)5\d/.test(s)) return '';
      s = s.replace(/[^A-Za-z0-9_-]/g, '');
      if (!s) return '';
      return s.slice(0, max);
    }
    function sourceLine() {
      var pick = pickAtt();
      var parts = [];
      ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (key) {
        var token = safeToken(pick(key), 32);
        if (token) parts.push(token);
      });
      var gclid = safeToken(pick('gclid'), 6);
      var fbclid = safeToken(pick('fbclid'), 6);
      if (gclid) parts.push('gclid:' + gclid);
      if (fbclid) parts.push('fbclid:' + fbclid);
      if (!parts.length) return '';
      return 'מקור: ' + parts.join('/');
    }
    function pageContext() {
      if (isHome()) return '';
      var marked = document.querySelector('[data-wa-page]');
      var name = marked ? (marked.getAttribute('data-wa-page') || '') : '';
      if (marked && marked.getAttribute('data-wa-quiz') === '1' && name) name += ' (שאלון)';
      if (!name) {
        var h1 = document.querySelector('h1');
        if (h1) name = h1.textContent || '';
      }
      if (!name) name = String(document.title || '').split(/[|·]/)[0];
      name = name.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 72);
      return name;
    }
    function messageFor() {
      var lines = [GREETING];
      if (!isHome()) {
        var ctx = pageContext();
        if (ctx) lines.push('עמוד: ' + ctx);
      }
      var source = sourceLine();
      if (source && !/עלות/.test(source)) lines.push(source);
      if (isHome()) return GREETING + (lines.length > 1 && lines[1].indexOf('מקור:') === 0 ? '\n' + lines[1] : '');
      return lines.join('\n');
    }
    function hrefFor() {
      return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(messageFor());
    }
    function consentNow() {
      var api = window.MenifaConsent;
      if (!api || typeof api.get !== 'function') return null;
      var value = api.get();
      if (!value || value.v !== 2) return null;
      return value;
    }
    function track() {
      var consentValue = consentNow();
      if (!consentValue) return;
      var page = location.pathname || '';
      if (consentValue.statistics && !gaOff() && !window.__menifaGaRevoked && window.gtag && window.__ga) {
        var pick = pickAtt();
        var params = { page_path: page, page: page, wa_variant: 'wa.me', cta_location: 'float' };
        ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (key) {
          var token = safeToken(pick(key), 80);
          if (token) params[key] = token;
        });
        window.gtag('event', 'whatsapp_click', params);
      }
      if (consentValue.marketing && typeof window.fbq === 'function') {
        window.fbq('track', 'Contact', { content_name: page });
      }
    }
    function arm(anchor) {
      if (anchor.getAttribute('data-wa-armed') === '1') return;
      anchor.setAttribute('data-wa-armed', '1');
      anchor.setAttribute('aria-label', LABEL);
      function refresh() { anchor.href = hrefFor(); }
      anchor.addEventListener('pointerdown', refresh);
      anchor.addEventListener('focus', refresh);
      anchor.addEventListener('click', function () { refresh(); track(); });
      anchor.addEventListener('auxclick', function () { refresh(); track(); });
    }
    function makeLink(inFab) {
      var a = document.createElement('a');
      a.className = inFab ? 'wa-float wa-float-in-fab' : 'wa-float';
      a.setAttribute('data-wa-float', '');
      a.href = 'https://wa.me/' + WA_NUMBER;
      a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', LABEL);
      a.innerHTML = SVG;
      return a;
    }
    function ensure() {
      if (link && document.body.contains(link)) return link;
      var existing = document.querySelector('[data-wa-float]');
      if (existing) { link = existing; arm(link); return link; }
      var fab = document.querySelector('.fab-wa');
      if (fab) {
        var pop = fab.querySelector('.wa-pop, #wa-pop');
        if (pop) { pop.hidden = true; pop.setAttribute('aria-hidden', 'true'); try { pop.inert = true; } catch (e) {} }
        var btn = fab.querySelector('#wa-btn');
        link = makeLink(true);
        if (btn) fab.replaceChild(link, btn);
        else fab.appendChild(link);
        arm(link);
        return link;
      }
      if (document.querySelector('.fab-wa, [data-wa-float]')) return link;
      link = makeLink(false);
      document.body.appendChild(link);
      arm(link);
      return link;
    }
    function safeInset() {
      var probe = document.getElementById('wa-safe-probe');
      if (!probe) {
        probe = document.createElement('div');
        probe.id = 'wa-safe-probe';
        probe.setAttribute('aria-hidden', 'true');
        probe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);pointer-events:none;visibility:hidden';
        document.body.appendChild(probe);
      }
      return probe.getBoundingClientRect().height || 0;
    }
    function baseLift() {
      var lift = 20 + safeInset();
      var cookie = document.getElementById('cookie');
      if (cookie && !cookie.hidden) {
        var r = cookie.getBoundingClientRect();
        if (r.height > 8 && r.bottom > 0) lift = Math.max(lift, Math.ceil(window.innerHeight - r.top) + 12);
      }
      var dock = document.querySelector('.aic-dock');
      if (dock) {
        var d = dock.getBoundingClientRect();
        if (d.height > 8) lift = Math.max(lift, Math.ceil(window.innerHeight - d.top) + 12);
      }
      return lift;
    }
    function fieldFocused(el) {
      if (!el || !el.matches) return false;
      if (!el.matches('input, textarea, select')) return false;
      if (el.closest('#cookie, #cookie-modal, .modal')) return false;
      return !!(el.closest('form, .aic-phone, .aic-input-row'));
    }
    function hold(on) {
      if (!link) return;
      link.classList.toggle('is-held', on);
      if (on) { link.setAttribute('aria-hidden', 'true'); link.setAttribute('tabindex', '-1'); }
      else { link.removeAttribute('aria-hidden'); link.removeAttribute('tabindex'); }
    }
    function hits(anchor) {
      var rect = anchor.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return false;
      var parent = anchor.closest('.fab-wa');
      var prev = anchor.style.pointerEvents;
      var parentPrev = parent ? parent.style.pointerEvents : '';
      anchor.style.pointerEvents = 'none';
      if (parent) parent.style.pointerEvents = 'none';
      var points = [
        [rect.left + rect.width / 2, rect.top + rect.height / 2],
        [rect.left + 3, rect.top + 3],
        [rect.right - 3, rect.top + 3],
        [rect.left + 3, rect.bottom - 3],
        [rect.right - 3, rect.bottom - 3]
      ];
      var blocked = false;
      for (var i = 0; i < points.length; i++) {
        var el = document.elementFromPoint(points[i][0], points[i][1]);
        if (!el) continue;
        if (el.closest && el.closest('[data-wa-float], .wa-pop, #wa-safe-probe')) continue;
        if (el.closest && el.closest('#cookie, .cookie, .fab-a11y, .aic-dock, form, .aic-phone, .aic-input-row, a.btn-a, a.btn-dark, a.head-cta, button[type="submit"], .aic-send')) {
          blocked = true;
          break;
        }
      }
      anchor.style.pointerEvents = prev;
      if (parent) parent.style.pointerEvents = parentPrev;
      return blocked;
    }
    function place() {
      if (!ensure()) return;
      var shell = link.closest('.fab-wa') || link;
      document.documentElement.style.setProperty('--wa-fab-bottom', baseLift() + 'px');
      if (heldFocus || fieldFocused(document.activeElement)) {
        hold(true);
        return;
      }
      shell.classList.remove('wa-float-stack');
      var step;
      for (step = 0; step <= 8; step++) {
        document.documentElement.style.setProperty('--wa-float-extra', (step * 56) + 'px');
        if (!hits(link)) { hold(false); return; }
      }
      if (document.querySelector('.fab-a11y')) {
        shell.classList.add('wa-float-stack');
        for (step = 0; step <= 4; step++) {
          document.documentElement.style.setProperty('--wa-float-extra', (step * 56) + 'px');
          if (!hits(link)) { hold(false); return; }
        }
      }
      document.documentElement.style.setProperty('--wa-float-extra', '0px');
      shell.classList.remove('wa-float-stack');
      hold(true);
    }
    function schedule() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; place(); });
    }
    ensure();
    place();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    window.addEventListener('consent-update', schedule);
    document.addEventListener('focusin', function (e) {
      if (fieldFocused(e.target)) { heldFocus = true; schedule(); }
    });
    document.addEventListener('focusout', function () {
      setTimeout(function () {
        heldFocus = fieldFocused(document.activeElement);
        schedule();
      }, 0);
    });
    var cookie = document.getElementById('cookie');
    if (cookie && window.MutationObserver) new MutationObserver(schedule).observe(cookie, { attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
    if (cookie && window.ResizeObserver) new ResizeObserver(schedule).observe(cookie);
    var dock = document.querySelector('.aic-dock');
    if (dock && window.ResizeObserver) new ResizeObserver(schedule).observe(dock);
  })();
  /* Free file check CTA inside blog articles: one card after the second
     H2 of the article body. Jumps to the page's own lead form (field
     names untouched) or opens WhatsApp. Added 18.12.2026. */
  (function mountFileCheckCta() {
    if (!/^\/blog\/./.test(String(location.pathname || ''))) return;
    var prose = document.querySelector('main .prose');
    if (!prose || prose.querySelector('.filecheck-cta')) return;
    var heads = prose.querySelectorAll(':scope > h2');
    var at = heads[1] || heads[0];
    if (!at) return;
    var form = document.querySelector('form[data-lead]');
    var topic = (document.querySelector('h1') || {}).textContent || '';
    topic = topic.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 72);
    var waText = 'שלום תמיר, אשמח לבדיקת תיק ללא עלות' + (topic ? '\nעמוד: ' + topic : '');
    var box = document.createElement('aside');
    box.className = 'filecheck-cta';
    box.setAttribute('aria-label', 'בדיקת תיק ללא עלות');
    box.innerHTML = '<p class="filecheck-t">בדיקת תיק ללא עלות</p>' +
      '<p class="filecheck-d">תמיר עובר על המשכנתא או על העסקה שלכם ואומר בשיחה אחת אם יש כאן כסף לחסוך. 30 דקות, בלי התחייבות.</p>' +
      '<div class="filecheck-acts">' +
      (form ? '<a class="btn btn-a" href="#form" data-filecheck="form">השארת פרטים לבדיקה</a>' : '<a class="btn btn-a" href="/bdikat-tik.html" data-filecheck="quiz">שאלון בדיקת תיק (דקה)</a>') +
      '<a class="btn btn-wa" href="' + waLink(waText) + '" data-filecheck="wa" rel="noopener noreferrer">וואטסאפ לתמיר</a></div>';
    prose.insertBefore(box, at);
    box.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-filecheck]'); if (!a) return;
      var kind = a.getAttribute('data-filecheck');
      if (window.menifaTrack) window.menifaTrack('filecheck_cta_click', { cta_location: 'article_inline', cta_kind: kind, page_path: location.pathname });
      if (kind === 'form' && form) {
        e.preventDefault();
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var first = form.querySelector('[name=name]');
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 450);
      }
    });
  })();
})();
