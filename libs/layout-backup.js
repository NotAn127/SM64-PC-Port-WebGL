/* PC Port Web and Classic: back up the touch layout and page preferences as a file or a
 * link / QR code (the main port does this from its Settings window, with game settings too).
 * Uses b64urlEncode, b64urlDecode and streamBytes from save-tools.js. */
var LAYOUT_KEYS = ['sm64_touch_style', 'sm64_touch_layout', 'sm64_toolbar_hidden', 'sm64_touch_on_pc', 'site_big_ui'];

function collectLayoutBackup() {
  var data = {};
  LAYOUT_KEYS.forEach(function(k) { try { var v = localStorage.getItem(k); if (v !== null) data[k] = v; } catch (e) {} });
  return { app: 'sm64-web', kind: 'layout', version: 1, saved: new Date().toISOString(), data: data };
}

// Also accepts a settings backup from the main port: only the touch layout parts are used here
function applyLayoutBackup(cfg) {
  if (!cfg || !cfg.data || (cfg.app !== 'sm64-web' && cfg.app !== 'sm64plus-web')) throw new Error('bad');
  var keys = Object.keys(cfg.data).filter(function(k) { return LAYOUT_KEYS.indexOf(k) !== -1 && typeof cfg.data[k] === 'string'; });
  if (!keys.length) throw new Error('bad');
  if (!confirm('Use this touch layout on this device?\n\nThe touch buttons and page preferences here are replaced, then the page reloads. Your save stays as it is.')) return false;
  keys.forEach(function(k) { localStorage.setItem(k, cfg.data[k]); });
  location.replace(location.href.split('#')[0]);
  return true;
}

function makeLayoutLink() {
  var bytes = new TextEncoder().encode(JSON.stringify(collectLayoutBackup()));
  var base = location.href.split('#')[0].split('?')[0];
  if (typeof CompressionStream === 'undefined') return Promise.resolve(base + '#cfg=r.' + b64urlEncode(bytes));
  return streamBytes(bytes, new CompressionStream('deflate-raw')).then(function(z) { return base + '#cfg=z.' + b64urlEncode(z); });
}

function importLayoutLink(text) {
  var m = String(text).match(/cfg=([rz])\.([A-Za-z0-9_-]+)/);
  if (!m) return;
  var raw = b64urlDecode(m[2]);
  (m[1] === 'z' ? streamBytes(raw, new DecompressionStream('deflate-raw')) : Promise.resolve(raw))
    .then(function(bytes) { applyLayoutBackup(JSON.parse(new TextDecoder().decode(bytes))); })
    .catch(function() { alert('That layout link is damaged or incomplete. Try copying it again.'); });
}

function showLayoutQr(show) {
  var view = document.getElementById('cfg-qr-view'), box = document.getElementById('cfg-qr-code');
  view.hidden = !show;
  if (!show) return;
  box.innerHTML = '';
  makeLayoutLink().then(function(link) {
    view.dataset.link = link;
    if (typeof qrcode !== 'function') { box.innerHTML = '<p class="save-small">The QR code couldn\'t load. Use Copy link instead.</p>'; return; }
    try {
      var qr = qrcode(0, 'L'); qr.addData(link); qr.make();
      box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 3, scalable: true, alt: 'QR code for your touch layout' });
    } catch (e) {
      box.innerHTML = '<p class="save-small">Too much for a QR code. Use Copy link or Download instead.</p>';
    }
  });
}

(function() {
  if (/[#&]cfg=/.test(location.hash)) {
    var incoming = location.hash;
    history.replaceState(null, '', location.href.split('#')[0]);
    setTimeout(function() { importLayoutLink(incoming); }, 300);
  }
  function on(id, fn) { var el = document.getElementById(id); if (el) el.addEventListener('click', function(e) { e.preventDefault(); fn.call(this); }); }
  on('cfg-download', function() {
    var blob = new Blob([JSON.stringify(collectLayoutBackup(), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sm64-touch-layout-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function() { URL.revokeObjectURL(a.href); }, 30000);
  });
  on('cfg-load', function() { document.getElementById('cfg-file').click(); });
  var file = document.getElementById('cfg-file');
  if (file) file.addEventListener('change', function() {
    var f = this.files[0]; this.value = '';
    if (!f) return;
    f.text().then(function(text) { applyLayoutBackup(JSON.parse(text)); })
      .catch(function() { alert("That file isn't a layout backup from this site."); });
  });
  on('cfg-qr', function() { showLayoutQr(true); });
  on('cfg-qr-back', function() { showLayoutQr(false); });
  on('cfg-qr-copy', function() {
    var link = document.getElementById('cfg-qr-view').dataset.link, btn = this;
    if (!link) return;
    function done() { btn.textContent = 'Copied!'; setTimeout(function() { btn.textContent = 'Copy link'; }, 1500); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function() { prompt('Copy this link:', link); });
    else prompt('Copy this link:', link);
  });
})();
