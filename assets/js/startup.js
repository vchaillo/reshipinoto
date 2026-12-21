// This classic script does not depend on modules, import maps, Firebase or the service worker.
(function () {
  'use strict';
  var root = document.documentElement;
  var timer, errorScreen;
  var own = Object.prototype.hasOwnProperty;
  if (!Object.hasOwn) Object.hasOwn = function (object, key) { return own.call(object, key); };
  function at(index) {
    var position = Math.trunc(Number(index) || 0);
    if (position < 0) position += this.length;
    return position >= 0 && position < this.length ? this[position] : undefined;
  }
  if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', {value: at, configurable: true, writable: true});
  if (!String.prototype.at) Object.defineProperty(String.prototype, 'at', {value: at, configurable: true, writable: true});
  if (window.crypto && !window.crypto.randomUUID) {
    window.crypto.randomUUID = function () {
      var bytes = window.crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      return Array.prototype.map.call(bytes, function (n, index) {
        return ([4, 6, 8, 10].indexOf(index) !== -1 ? '-' : '') + ('0' + n.toString(16)).slice(-2);
      }).join('');
    };
  }
  if (!('inert' in HTMLElement.prototype)) {
    // Preserve the reflected state used by our controls on browsers without native inert.
    Object.defineProperty(HTMLElement.prototype, 'inert', {
      get: function () { return this.hasAttribute('inert'); },
      set: function (value) { if (value) this.setAttribute('inert', ''); else this.removeAttribute('inert'); },
      configurable: true
    });
  }

  function retry(button) {
    button.disabled = true;
    button.textContent = 'Chargement…';
    var reloaded = false;
    function reload() { if (!reloaded) { reloaded = true; location.reload(); } }
    // Ask only this application's service worker to update; do not delete local user data.
    setTimeout(reload, 1600);
    if (!navigator.serviceWorker || !navigator.serviceWorker.getRegistration) { reload(); return; }
    navigator.serviceWorker.getRegistration().then(function (registration) {
      return registration ? registration.update() : null;
    }).then(reload, reload);
  }
  function show(error) {
    clearTimeout(timer);
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { show(error); }); return; }
    root.classList.remove('launching');
    root.classList.remove('warming');
    var launch = document.getElementById('launch-screen');
    if (launch) launch.parentNode.removeChild(launch);
    if (errorScreen) return;
    var style = document.createElement('style');
    style.textContent =
      '.startup-error{position:fixed;inset:0;top:0;left:0;right:0;bottom:0;z-index:2147483646;background:#fcf7ef;color:#30251f;display:flex;align-items:center;justify-content:center;overflow:auto;padding:24px;box-sizing:border-box;font:16px/1.5 -apple-system,BlinkMacSystemFont,Arial,sans-serif;text-align:center}' +
      '[data-theme=dark] .startup-error{background:#191715;color:#f5ece3}' +
      '.startup-error-card{width:100%;max-width:390px;margin:auto;padding:24px 0}' +
      '.startup-error-symbol{display:flex;align-items:center;justify-content:center;margin:0 auto 24px;width:62px;height:62px;border-radius:20px;background:#a63d2717;color:#a63d27}' +
      '[data-theme=dark] .startup-error-symbol{color:#eea48f;background:#eea48f20}' +
      '.startup-error h1{font:600 1.65rem/1.2 Georgia,serif;margin:0 0 12px;color:inherit}' +
      '.startup-error p{margin:0 auto 24px;opacity:.76;max-width:330px}' +
      '.startup-error button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;width:100%;border:0;border-radius:14px;background:#a63d27;color:#fff;font:600 16px -apple-system,BlinkMacSystemFont,Arial,sans-serif;cursor:pointer}' +
      '.startup-error button:disabled{opacity:.6}' +
      '.startup-error details{margin-top:22px;font-size:13px;opacity:.7;overflow-wrap:anywhere;word-break:break-word}' +
      '.startup-error summary{cursor:pointer}';
    document.head.appendChild(style);
    errorScreen = document.createElement('section');
    errorScreen.className = 'startup-error';
    errorScreen.setAttribute('role', 'alert');
    errorScreen.setAttribute('aria-labelledby', 'startup-error-title');
    errorScreen.innerHTML = '<div class="startup-error-card"><div class="startup-error-symbol" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5m0 3h.01"/></svg></div><h1 id="startup-error-title">Impossible de charger la page</h1><p></p><button type="button"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></svg> Réessayer</button><details><summary>Détails techniques</summary><div></div></details></div>';
    var message = navigator.onLine === false ? 'Tu sembles être hors ligne. Vérifie ta connexion pour ouvrir Reshipinoto.' :
      'Une erreur empêche Reshipinoto de s’ouvrir. Réessaie dans un instant. Si le problème persiste, vérifie que ton navigateur et iOS sont à jour.';
    errorScreen.querySelector('p').textContent = message;
    // Keep diagnostics on the device; never upload browser or account information.
    var ios = navigator.userAgent.match(/(?:iPhone OS|CPU OS) ([\d_]+)/);
    var detail = (error && error.name ? error.name : 'StartupError') + ': ' +
      (error && error.message ? error.message : 'Le démarrage a dépassé le délai prévu.');
    errorScreen.querySelector('details div').textContent = detail + (ios ? ' · iOS ' + ios[1].replace(/_/g, '.') : '');
    var button = errorScreen.querySelector('button');
    button.onclick = function () { retry(button); };
    document.body.appendChild(errorScreen);
    button.focus();
  }
  window.reshipinotoStartupFailure = show;
  window.addEventListener('route-rendered', function () {
    clearTimeout(timer);
    if (errorScreen) { errorScreen.parentNode.removeChild(errorScreen); errorScreen = null; }
  });
  window.addEventListener('startup-ready', function () { clearTimeout(timer); });
  window.addEventListener('error', function (event) {
    var target = event.target;
    if ((target && target.tagName === 'SCRIPT' && /\/router\.js(?:\?|$)/.test(target.src)) ||
        (event.filename && /\/router\.js(?:\?|$)/.test(event.filename))) {
      show(event.error || new Error('Le module de démarrage n’a pas pu être chargé.'));
    }
  }, true);
  timer = setTimeout(function () { show(new Error('Délai de démarrage dépassé.')); }, 30000);
})();
