/* Save tools for Super Mario 64 web pages: the save file window with automatic
 * save history, star counts, backup/load, and moving a save with a QR code or link.
 * Used by PC Port Web and Classic (the main port has the same code in its page).
 * Needs on the page: exportSave(), describeLastBackup(), #file-input, the save
 * window markup (#save-modal) and libs/qrcode.js for the QR code.
 */
// ----- Save file pop-up and save history -----
// The game keeps its 512-byte save in localStorage (sm64_save_file). Every time
// it changes, a copy goes into a short history so an earlier save can be restored.
var SAVE_KEY = 'sm64_save_file', HISTORY_KEY = 'sm64_save_history', HISTORY_MAX = 10;

function readSaveHistory() {
  try { var h = JSON.parse(localStorage.getItem(HISTORY_KEY)); return Array.isArray(h) ? h : []; } catch (e) { return []; }
}
function writeSaveHistory(h) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, HISTORY_MAX))); } catch (e) {}
}
function currentSaveData() {
  try { return localStorage.getItem(SAVE_KEY) || ''; } catch (e) { return ''; }
}
// Adds the current save to the history if it changed since the last copy
function recordSaveSnapshot() {
  var data = currentSaveData();
  if (!data) return;
  var h = readSaveHistory();
  if (h.length && h[0].d === data) return;
  h.unshift({ t: Date.now(), d: data });
  writeSaveHistory(h);
  var modal = document.getElementById('save-modal');
  if (modal && modal.style.display === 'flex') renderSaveWindow();
}
recordSaveSnapshot();
setInterval(recordSaveSnapshot, 5000);
window.addEventListener('pagehide', recordSaveSnapshot);

// Reads the star count of each of the four files from a save (null = empty file)
function saveSummary(data) {
  var bytes;
  try { var bin = atob(data); bytes = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); }
  catch (e) { return null; }
  if (bytes.length !== 512) return null;
  function popcount7(v) { v &= 0x7f; var c = 0; while (v) { c += v & 1; v >>= 1; } return c; }
  var files = [];
  for (var f = 0; f < 4; f++) {
    var found = null;
    for (var copy = 0; copy < 2 && !found; copy++) {
      var o = f * 112 + copy * 56;
      var le = bytes[o + 52] === 0x41 && bytes[o + 53] === 0x44; // signature "DA"
      var be = bytes[o + 52] === 0x44 && bytes[o + 53] === 0x41;
      if (!le && !be) continue;
      var flags = le ? (bytes[o + 8] | bytes[o + 9] << 8 | bytes[o + 10] << 16 | bytes[o + 11] << 24) >>> 0
                     : (bytes[o + 8] << 24 | bytes[o + 9] << 16 | bytes[o + 10] << 8 | bytes[o + 11]) >>> 0;
      if (!(flags & 1)) { found = { empty: true }; break; }
      var stars = popcount7(flags >>> 24);
      for (var c = 0; c < 25; c++) stars += popcount7(bytes[o + 12 + c]);
      found = { stars: stars };
    }
    files.push(found && !found.empty ? found.stars : null);
  }
  return files;
}
function summaryText(files) {
  if (!files) return 'Save data';
  var used = files.map(function(s, i) { return s === null ? null : 'ABCD'[i] + ': ' + s + '\u2605'; }).filter(Boolean);
  return used.length ? used.join('  ') : 'No files started';
}
function whenText(t) {
  var d = new Date(t), now = new Date();
  var time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  var startToday = new Date(); startToday.setHours(0, 0, 0, 0);
  if (t >= startToday.getTime()) return 'Today, ' + time;
  if (t >= startToday.getTime() - 86400000) return 'Yesterday, ' + time;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + time;
}
function saveBytes(data) {
  var bin = atob(data), out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function downloadSaveBytes(bytes, name) {
  var blob = new Blob([bytes], { type: 'application/octet-stream' });
  var link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
}

function renderSaveWindow() {
  var current = currentSaveData();
  var files = current ? saveSummary(current) : null;
  var box = document.getElementById('save-current');
  box.innerHTML = '';
  if (!current) {
    box.innerHTML = '<p class="save-small">No save yet. Play until the game saves, and it will show up here.</p>';
  } else {
    ['A', 'B', 'C', 'D'].forEach(function(letter, i) {
      var stars = files ? files[i] : null;
      var chip = document.createElement('div');
      chip.className = 'save-file' + (stars === null ? ' empty' : '');
      chip.innerHTML = '<span class="save-file-name">Mario ' + letter + '</span><span class="save-file-stars">' +
        (stars === null ? 'New' : stars + ' \u2605') + '</span>';
      box.appendChild(chip);
    });
  }
  if (typeof makeFileChipsOpenStars === 'function') makeFileChipsOpenStars();
  document.getElementById('save-last-backup').textContent = 'Last backup: ' + describeLastBackup();

  var list = document.getElementById('save-history-list');
  list.innerHTML = '';
  var h = readSaveHistory();
  if (!h.length) {
    list.innerHTML = '<li class="save-small">Nothing yet. Your first save will appear here.</li>';
    return;
  }
  h.forEach(function(entry, idx) {
    var li = document.createElement('li');
    var isCurrent = entry.d === current;
    var info = document.createElement('div');
    info.className = 'save-entry-info';
    info.innerHTML = '<span class="save-entry-when">' + whenText(entry.t) + (isCurrent ? ' <em>current</em>' : '') +
      '</span><span class="save-entry-stars">' + summaryText(saveSummary(entry.d)) + '</span>';
    li.appendChild(info);
    var actions = document.createElement('div');
    actions.className = 'save-entry-actions';
    if (!isCurrent) {
      var restore = document.createElement('button');
      restore.type = 'button';
      restore.textContent = 'Restore';
      restore.addEventListener('click', function() { restoreSaveSnapshot(entry); });
      actions.appendChild(restore);
    }
    var dl = document.createElement('button');
    dl.type = 'button';
    dl.textContent = 'Download';
    dl.addEventListener('click', function() {
      var d = new Date(entry.t);
      var stamp = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) +
        '_' + ('0' + d.getHours()).slice(-2) + ('0' + d.getMinutes()).slice(-2);
      downloadSaveBytes(saveBytes(entry.d), 'sm64_save_file_' + stamp + '.bin');
    });
    actions.appendChild(dl);
    li.appendChild(actions);
    list.appendChild(li);
  });
}

function restoreSaveSnapshot(entry) {
  if (!confirm('Go back to the save from ' + whenText(entry.t) + '?\n\n' + summaryText(saveSummary(entry.d)) +
               '\n\nYour current save stays in the history, so you can switch back. The game restarts to load it.')) return;
  recordSaveSnapshot(); // make sure the current save is in the history first
  try { localStorage.setItem(SAVE_KEY, entry.d); } catch (e) { alert('Could not restore the save: ' + e.message); return; }
  var h = readSaveHistory();
  h.unshift({ t: Date.now(), d: entry.d }); // the restored save becomes the newest entry
  writeSaveHistory(h);
  location.reload();
}

// ----- Moving a save with a QR code or link -----
// The 512-byte save is compressed (mostly zeros) and put after #save= in a link to
// this site. Opening the link on another device offers to load it.
function b64urlEncode(bytes) {
  var bin = ''; for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(text) {
  var b = text.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
  var bin = atob(b), out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function streamBytes(bytes, transform) {
  return new Response(new Blob([bytes]).stream().pipeThrough(transform)).arrayBuffer().then(function(b) { return new Uint8Array(b); });
}
function makeSaveLink(data) {
  var bytes = saveBytes(data);
  var base = location.href.split('#')[0].split('?')[0];
  if (typeof CompressionStream === 'undefined') return Promise.resolve(base + '#save=r.' + b64urlEncode(bytes));
  return streamBytes(bytes, new CompressionStream('deflate-raw')).then(function(z) { return base + '#save=z.' + b64urlEncode(z); });
}
function readSaveLink(text) {
  var m = String(text).match(/save=([rz])\.([A-Za-z0-9_-]+)/);
  if (!m) return Promise.reject(new Error('no-save'));
  var raw = b64urlDecode(m[2]);
  var p = m[1] === 'z' ? streamBytes(raw, new DecompressionStream('deflate-raw')) : Promise.resolve(raw);
  return p.then(function(bytes) {
    if (bytes.length !== 512) throw new Error('bad-save');
    var bin = ''; for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  });
}
// Loads a save from a link, after asking. reloadAfter: restart the game to load it
function importSaveLink(text, reloadAfter) {
  return readSaveLink(text).then(function(data) {
    if (data === currentSaveData()) { alert('That save is already the one on this device.'); return false; }
    if (!confirm('Load this save from your other device?\n\n' + summaryText(saveSummary(data)) +
                 '\n\nThe save on this device stays in its save history, so you can switch back.')) return false;
    recordSaveSnapshot();
    localStorage.setItem(SAVE_KEY, data);
    var h = readSaveHistory(); h.unshift({ t: Date.now(), d: data }); writeSaveHistory(h);
    if (reloadAfter) location.reload();
    return true;
  }).catch(function(err) {
    alert(err && err.message === 'no-save' ? "That doesn't look like a save link." : "That save link is damaged or incomplete. Try copying it again.");
    return false;
  });
}
// Opened from a save link: offer it before the game starts (no restart needed)
var pendingSaveImport = Promise.resolve();
if (/[#&]save=/.test(location.hash)) {
  var incoming = location.hash;
  history.replaceState(null, '', location.href.split('#')[0]);
  pendingSaveImport = importSaveLink(incoming, false); // the game waits for this
}

function showSaveQr(show) {
  var view = document.getElementById('save-qr-view');
  var parts = ['save-current', 'save-last-backup'].map(function(id) { return document.getElementById(id); });
  var others = document.querySelectorAll('#save-modal .save-actions:not(#save-qr-view .save-actions), #save-modal .save-paste, #save-modal .save-history-title, #save-modal .save-history, #save-modal .save-history-title + .save-small');
  view.hidden = !show;
  parts.concat(Array.from(others)).forEach(function(el) { if (el && !view.contains(el)) el.hidden = show; });
  document.getElementById('save-qr-btn').classList.toggle('active', show);
  if (!show) return;
  var data = currentSaveData(), box = document.getElementById('save-qr-code');
  box.innerHTML = '';
  if (!data) { box.innerHTML = '<p class="save-small">No save yet. Play until the game saves first.</p>'; return; }
  document.getElementById('save-qr-summary').textContent = summaryText(saveSummary(data));
  makeSaveLink(data).then(function(link) {
    view.dataset.link = link;
    if (typeof qrcode !== 'function') { box.innerHTML = '<p class="save-small">The QR code couldn\'t load. Use Copy link instead.</p>'; return; }
    var qr = qrcode(0, 'M'); qr.addData(link); qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 3, scalable: true, alt: 'QR code for your save' });
  });
}
document.getElementById('save-qr-btn').addEventListener('click', function() {
  showSaveQr(document.getElementById('save-qr-view').hidden);
});
document.getElementById('save-qr-back').addEventListener('click', function() { showSaveQr(false); });
document.getElementById('save-qr-copy').addEventListener('click', function() {
  var link = document.getElementById('save-qr-view').dataset.link, btn = this;
  if (!link) return;
  function done() { btn.textContent = 'Copied!'; setTimeout(function() { btn.textContent = 'Copy link'; }, 1500); }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function() { prompt('Copy this link:', link); });
  else prompt('Copy this link:', link);
});
document.getElementById('save-paste-load').addEventListener('click', function() {
  var input = document.getElementById('save-paste-input');
  if (!input.value.trim()) return;
  importSaveLink(input.value.trim(), true);
});

function toggleSaveWindow() {
  var modal = document.getElementById('save-modal');
  var open = modal.style.display !== 'flex';
  if (open) {
    recordSaveSnapshot();
    renderSaveWindow();
    showSaveQr(false);
    if (typeof showStarChecklist === 'function') showStarChecklist(null);
    document.querySelectorAll('.modal').forEach(function(m) { if (m !== modal) m.style.display = 'none'; });
  }
  modal.style.display = open ? 'flex' : 'none';
}
document.getElementById('save-backup-btn').addEventListener('click', function() { exportSave(); setTimeout(renderSaveWindow, 500); });
document.getElementById('save-load-btn').addEventListener('click', function() { document.getElementById('file-input').click(); });
