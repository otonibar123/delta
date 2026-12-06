/*
 * Consent banner + Google Analytics 4 loader (Consent Mode v2, "basic" mode).
 * GA4 (gtag.js) is only downloaded after the visitor clicks "Accept":
 * nothing is sent to Google before consent (CNIL guidelines).
 *
 * Usage, in <head>:
 *   <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
 *   gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
 *   gtag('js',new Date());gtag('config','G-XXXXXXXXXX');</script>
 *   <script src="/consent.js" data-ga="G-XXXXXXXXXX" data-lang="fr" data-privacy="/confidentialite" defer></script>
 * Any link with data-consent-open (e.g. "Cookies" in the footer) reopens the banner.
 */
(function () {
  var script = document.currentScript;
  var GA_ID = script && script.getAttribute('data-ga');
  var LANG = (script && script.getAttribute('data-lang')) || 'fr';
  var PRIVACY = (script && script.getAttribute('data-privacy')) || '';
  var KEY = 'consent-ga4';
  var MAX_AGE = 1000 * 60 * 60 * 24 * 182; // ask again after ~6 months

  var TEXT = {
    fr: { msg: 'Nous utilisons Google Analytics pour mesurer l’audience du site, seulement si vous l’acceptez.', ok: 'Accepter', no: 'Refuser', more: 'En savoir plus' },
    en: { msg: 'We use Google Analytics to measure site traffic, only if you agree.', ok: 'Accept', no: 'Decline', more: 'Learn more' },
    pt: { msg: 'Usamos o Google Analytics para medir a audiência do site, somente se você aceitar.', ok: 'Aceitar', no: 'Recusar', more: 'Saiba mais' }
  }[LANG] || null;
  var T = TEXT || { msg: 'We use Google Analytics to measure site traffic, only if you agree.', ok: 'Accept', no: 'Decline', more: 'Learn more' };

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (typeof window.gtag !== 'function') window.gtag = gtag;

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && v.t && Date.now() - v.t < MAX_AGE) return v.c;
    } catch (e) {}
    return null;
  }
  function save(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ c: choice, t: Date.now() })); } catch (e) {}
  }

  var loaded = false;
  function loadGA() {
    if (loaded || !GA_ID) return;
    loaded = true;
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }
  function deleteGACookies() {
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (/^_ga/.test(name)) {
        var host = location.hostname.split('.');
        for (var i = 0; i < host.length - 1; i++) {
          var d = host.slice(i).join('.');
          document.cookie = name + '=; Max-Age=0; path=/; domain=.' + d;
        }
        document.cookie = name + '=; Max-Age=0; path=/';
      }
    });
  }

  var banner;
  function close() { if (banner) { banner.remove(); banner = null; } }
  function choose(choice) {
    save(choice);
    close();
    if (choice === 'granted') loadGA();
    else {
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
      deleteGACookies();
      if (loaded) location.reload(); // stop an already loaded GA
    }
  }
  function open() {
    if (banner) return;
    banner = document.createElement('div');
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-live', 'polite');
    banner.setAttribute('aria-label', 'Cookies');
    banner.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483647;max-width:640px;margin:0 auto;' +
      'background:#fff;color:#222;border:1px solid #ddd;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.18);' +
      'padding:16px;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;display:flex;flex-wrap:wrap;gap:12px;align-items:center';
    var p = document.createElement('p');
    p.style.cssText = 'margin:0;flex:1 1 280px';
    p.textContent = T.msg + ' ';
    if (PRIVACY) {
      var a = document.createElement('a');
      a.href = PRIVACY; a.textContent = T.more; a.style.cssText = 'color:inherit;text-decoration:underline';
      p.appendChild(a);
    }
    var box = document.createElement('div');
    box.style.cssText = 'display:flex;gap:8px;flex:0 0 auto';
    function btn(label, choice) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      // Same size and weight for both buttons: refusing must be as easy as accepting.
      b.style.cssText = 'cursor:pointer;padding:9px 18px;border-radius:8px;border:1px solid #222;font:inherit;font-weight:600;' +
        (choice === 'granted' ? 'background:#222;color:#fff' : 'background:#fff;color:#222');
      b.addEventListener('click', function () { choose(choice); });
      return b;
    }
    box.appendChild(btn(T.no, 'denied'));
    box.appendChild(btn(T.ok, 'granted'));
    banner.appendChild(p);
    banner.appendChild(box);
    (document.body || document.documentElement).appendChild(banner);
  }

  window.siteConsent = { open: open, choice: read };
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-consent-open]');
    if (el) { e.preventDefault(); open(); }
  });

  var c = read();
  if (c === 'granted') loadGA();
  else if (c !== 'denied') {
    if (document.body) open(); else document.addEventListener('DOMContentLoaded', open);
  }
})();
