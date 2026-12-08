/* "New version" message, used by all three SM64 pages.
 *
 * Each deploy writes the commit into version.txt and into this page's
 * <meta name="site-build"> (see .github/workflows/static.yml). If the two differ, the page
 * that's open is older than the site, and a small message offers a reload. It checks a few
 * seconds after opening, every 10 minutes, and when you come back to the tab.
 * Locally (no deploy stamp) it does nothing.
 */
(function () {
  'use strict';
  var meta = document.querySelector('meta[name="site-build"]');
  var mine = meta && meta.content;
  if (!mine || !/^[0-9a-f]{7,40}$/.test(mine)) return;
  var root = meta.getAttribute('data-root') || './';
  var dismissed = '';
  var toast = null;

  var css = document.createElement('style');
  css.textContent =
    '#update-toast{position:fixed;z-index:30000;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);' +
    'display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 20px);' +
    'padding:9px 12px 9px 16px;border-radius:14px;border:2px solid var(--update-accent,#ffc229);' +
    'background:var(--update-bg,rgba(20,4,0,.94));color:var(--update-text,#ffe0c2);font-size:14px;' +
    'box-shadow:0 8px 22px rgba(0,0,0,.55);animation:update-in .3s ease-out}' +
    '#update-toast[hidden]{display:none}' +
    '#update-toast button{padding:5px 12px;border-radius:9px;border:1px solid var(--update-accent,#ffc229);font:inherit;font-size:13px;cursor:pointer;' +
    'background:transparent;color:inherit}' +
    '#update-toast button.go{background:var(--update-accent,#ffc229);color:var(--update-accent-text,#2a0800);font-weight:bold}' +
    '#update-toast small{opacity:.75;font-size:12px}' +
    '@keyframes update-in{from{opacity:0;transform:translate(-50%,-12px)}to{opacity:1;transform:translate(-50%,0)}}' +
    'html.big-ui #update-toast{zoom:1.3}';
  document.head.appendChild(css);

  function reloadNow(button) {
    button.disabled = true;
    button.textContent = 'Reloading…';
    // Refresh the browser's copy of the page first, so the reload really gets the new one
    fetch(location.href.split('#')[0], { cache: 'reload' }).catch(function () {}).then(function () { location.reload(); });
  }

  function show(build) {
    if (build === dismissed) return;
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'update-toast';
      toast.setAttribute('role', 'status');
      toast.innerHTML = '<span>A new version of the site is ready. <small>Save in the game first.</small></span>' +
        '<button type="button" class="go">Reload</button><button type="button" class="later">Later</button>';
      toast.querySelector('.go').addEventListener('click', function () { reloadNow(this); });
      toast.querySelector('.later').addEventListener('click', function () { dismissed = toast.dataset.build; toast.hidden = true; });
      document.body.appendChild(toast);
    }
    toast.dataset.build = build;
    toast.hidden = false;
  }

  function check() {
    if (!navigator.onLine) return;
    fetch(root + 'version.txt?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (text) {
        var latest = (text || '').trim();
        if (/^[0-9a-f]{7,40}$/.test(latest) && latest !== mine) show(latest);
      })
      .catch(function () {});
  }

  setTimeout(check, 4000);
  setInterval(function () { if (!document.hidden) check(); }, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
