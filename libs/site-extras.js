/* PC Port Web and Classic: themes, accessibility, keyboard shortcuts and save protection,
 * matching the main port where these pages can support it (they have no Settings window,
 * so accessibility gets its own small window, opened from info or the themes window).
 * The page's touch code calls isLatchKey / tapLatch / nearbyButtonKey from here. */
(function () {
  'use strict';
  var root = document.documentElement;

  // ----- Shared storage (same keys as the main port, so choices carry across) -----
  var access = { latch: {}, bigHit: false, contrast: false, brightness: 100, contrastLevel: 100, colorFilter: 'none' };
  try { Object.assign(access, JSON.parse(localStorage.getItem('sm64_access') || '{}')); } catch (e) {}
  function saveAccess() { try { localStorage.setItem('sm64_access', JSON.stringify(access)); } catch (e) {} }
  window.siteAccess = access;
  function setPagePref(key, cls, on) { root.classList.toggle(cls, on); try { localStorage.setItem(key, on ? '1' : '0'); } catch (e) {} }

  // ----- Themes -----
  var THEMES = [
    { id: 'fire', name: 'Original', desc: "This page's own look." },
    { id: 'glass', name: 'Glass', desc: 'Frosted, see-through windows over the game.' },
    { id: 'material', name: 'Material', desc: "Rounded cards and soft colors, inspired by Google's style." },
    { id: 'fluent', name: 'Fluent', desc: 'Lightly frosted panels, inspired by Windows 11.' },
    { id: 'oled', name: 'Dark (OLED)', desc: 'Pure black and thin lines. Easy on OLED batteries.' },
    { id: 'light', name: 'Light', desc: 'Bright windows with dark text.' },
    { id: 'retro', name: 'Retro 64', desc: 'Grey plastic and colorful buttons.' },
    { id: 'neon', name: 'Neon', desc: 'Dark with glowing outlines.' },
    { id: 'glassn64', name: 'Modern Glassmorphic N64 UI', desc: 'Frosted glass, a floating pill toolbar and N64 colors. By mrcuriousmind3-web.' }
  ];
  function currentTheme() { return root.getAttribute('data-theme') || 'fire'; }
  function setTheme(id) {
    if (id === 'fire') { root.removeAttribute('data-theme'); root.classList.remove('themed'); }
    else { root.setAttribute('data-theme', id); root.classList.add('themed'); }
    try { localStorage.setItem('site_theme', id); } catch (e) {}
    renderThemes();
  }
  function renderThemes() {
    var grid = document.getElementById('theme-grid');
    if (!grid) return;
    grid.innerHTML = '';
    var hidden = [];
    THEMES.forEach(function (t) {
      if (!window.themeSupported(t.id)) { hidden.push(t.name); return; }
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'theme-card' + (currentTheme() === t.id ? ' current' : '');
      card.setAttribute('aria-pressed', currentTheme() === t.id ? 'true' : 'false');
      // each card shows its own colors, whatever theme is on (Original = this page's own look)
      card.setAttribute('data-preview', t.id !== 'fire' ? t.id : /\/classic\//.test(location.pathname) ? 'original-classic' : 'original');
      card.innerHTML = '<span class="theme-preview"><span class="tp-window"><span class="tp-title"></span><span class="tp-line"></span>' +
        '<span class="tp-toggle"></span><span class="tp-btn"></span></span></span><span class="theme-name"></span><span class="theme-desc"></span>';
      card.querySelector('.theme-name').textContent = t.name;
      card.querySelector('.theme-desc').textContent = t.desc;
      card.addEventListener('click', function () { setTheme(t.id); });
      grid.appendChild(card);
    });
    var note = document.getElementById('themes-hidden-note');
    note.hidden = !hidden.length;
    note.textContent = hidden.length ? hidden.join(' and ') + (hidden.length > 1 ? " aren't" : " isn't") + " shown because this device can't run " + (hidden.length > 1 ? 'them' : 'it') + ' smoothly.' : '';
  }
  function closeOtherModals(keep) {
    document.querySelectorAll('.modal').forEach(function (m) { if (m !== keep) { m.style.display = 'none'; m.classList.remove('open'); } });
  }
  window.toggleThemes = function () {
    var modal = document.getElementById('themes-modal');
    var open = modal.style.display !== 'flex';
    if (open) { renderThemes(); closeOtherModals(modal); }
    modal.style.display = open ? 'flex' : 'none';
  };
  try { var saved = localStorage.getItem('site_theme'); if (saved && saved !== 'fire' && !window.themeSupported(saved)) localStorage.setItem('site_theme', 'fire'); } catch (e) {}

  // ----- Screen filters (game picture only) -----
  function applyScreenFilters() {
    var c = document.getElementById('canvas');
    if (!c) return;
    var parts = [];
    if (access.brightness !== 100) parts.push('brightness(' + access.brightness / 100 + ')');
    if (access.contrastLevel !== 100) parts.push('contrast(' + access.contrastLevel / 100 + ')');
    if (access.colorFilter !== 'none') parts.push('url(#cb-' + access.colorFilter + ')');
    c.style.filter = parts.join(' ');
  }
  var svg = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' +
    '<filter id="cb-protan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0.4789 0.4769 0.0442 0 0  0.5973 -0.6887 1.0914 0 0  0 0 0 1 0"/></filter>' +
    '<filter id="cb-deutan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0.1628 0.7250 0.1122 0 0  0.4547 -0.6454 1.1907 0 0  0 0 0 1 0"/></filter>' +
    '<filter id="cb-tritan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="0.7412 -0.4072 0.6660 0 0  0.0751 0.5852 0.3397 0 0  0 0 1 0 0  0 0 0 1 0"/></filter></svg>';

  // ----- Touch help: tap to hold and easier-to-press buttons -----
  var latchedKeys = {};
  window.isLatchKey = function (key) { return !!(access.latch && access.latch[key]); };
  window.tapLatch = function (key) {
    if (latchedKeys[key]) { releaseLatch(key); return; }
    latchedKeys[key] = true;
    pressTouchKey(key);
    document.querySelectorAll('.t-btn[data-key="' + key + '"]').forEach(function (b) { b.classList.add('latched'); });
  };
  function releaseLatch(key) {
    if (!latchedKeys[key]) return;
    delete latchedKeys[key];
    releaseTouchKey(key);
    document.querySelectorAll('.t-btn[data-key="' + key + '"]').forEach(function (b) { b.classList.remove('latched'); });
  }
  window.clearLatches = function () {
    latchedKeys = {};
    document.querySelectorAll('.t-btn.latched').forEach(function (b) { b.classList.remove('latched'); });
  };
  window.nearbyButtonKey = function (x, y) {
    if (!access.bigHit) return null;
    var best = null, bestDist = Infinity;
    document.querySelectorAll('#touch-controls .t-btn').forEach(function (btn) {
      var r = btn.getBoundingClientRect();
      if (!r.width || getComputedStyle(btn).display === 'none' || getComputedStyle(btn).visibility === 'hidden') return;
      var dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d <= 16 && d < bestDist) { bestDist = d; best = btn.getAttribute('data-key'); }
    });
    return best;
  };
  // Which keys this page's Z, B and A buttons send
  function keyOf(id) { var b = document.getElementById(id); return b ? b.getAttribute('data-key') : null; }

  // ----- Accessibility window -----
  window.toggleAccess = function () {
    var modal = document.getElementById('access-modal');
    var open = modal.style.display !== 'flex';
    if (open) { renderAccess(); closeOtherModals(modal); }
    modal.style.display = open ? 'flex' : 'none';
  };
  function renderAccess() {
    var list = document.getElementById('access-list');
    list.innerHTML = '';
    function section(title, note) {
      var h = document.createElement('h4'); h.className = 'acc-section'; h.textContent = title; list.appendChild(h);
      if (note) { var p = document.createElement('p'); p.className = 'acc-note'; p.textContent = note; list.appendChild(p); }
    }
    function row(id, name, desc, control) {
      var r = document.createElement('div'); r.className = 'setting-row';
      var head = document.createElement('div'); head.className = 'setting-head';
      var label = document.createElement('label'); label.htmlFor = id; label.textContent = name;
      head.appendChild(label); head.appendChild(control); r.appendChild(head);
      var d = document.createElement('p'); d.className = 'setting-desc'; d.textContent = desc; r.appendChild(d);
      list.appendChild(r);
    }
    function toggle(id, name, desc, get, set) {
      var c = document.createElement('input'); c.type = 'checkbox'; c.className = 'setting-switch'; c.id = id; c.checked = !!get();
      c.addEventListener('change', function () { set(c.checked); });
      row(id, name, desc, c);
    }
    function slider(id, name, desc, min, max, step, get, set) {
      var wrap = document.createElement('span'); wrap.className = 'setting-range';
      var c = document.createElement('input'); c.type = 'range'; c.id = id; c.min = min; c.max = max; c.step = step; c.value = get();
      var out = document.createElement('output'); out.textContent = c.value + '%';
      c.addEventListener('input', function () { out.textContent = c.value + '%'; set(Number(c.value)); });
      wrap.appendChild(c); wrap.appendChild(out);
      row(id, name, desc, wrap);
    }
    function choice(id, name, desc, options, get, set) {
      var c = document.createElement('select'); c.id = id;
      options.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; op.selected = o[0] === get(); c.appendChild(op); });
      c.addEventListener('change', function () { set(c.value); });
      row(id, name, desc, c);
    }
    section('Reading', 'These change right away.');
    if (window.SITE_LANGS) choice('acc-lang', 'Language', "The site's menus and windows. The game itself stays in English.",
      Object.keys(SITE_LANGS).map(function (c) { return [c, SITE_LANGS[c]]; }), function () { return getSiteLang(); }, function (v) { setSiteLang(v); });
    toggle('acc-big-ui', 'Bigger text', 'Makes the windows, top bar and messages bigger and easier to read from a distance, like on a TV.',
      function () { return window.isBigUi && isBigUi(); }, function (on) { if (window.setBigUi) setBigUi(on); });
    toggle('acc-plain-font', 'Plain font', "Uses your device's normal font for the site's menus and buttons. The game itself doesn't change.",
      function () { return root.classList.contains('plain-font'); }, function (on) { setPagePref('site_plain_font', 'plain-font', on); });
    toggle('acc-reduce-motion', 'Reduce motion', 'Stops the floating windows, drifting pictures and sliding animations. Starts on by itself if your device is set to reduce motion.',
      function () { return root.classList.contains('reduce-motion'); }, function (on) { setPagePref('site_reduce_motion', 'reduce-motion', on); });
    section('Screen', 'Changes how the game picture looks. Filters can slow down older phones a little.');
    slider('acc-brightness', 'Brightness', 'Brightens dark places (100% is normal).', 60, 160, 5,
      function () { return access.brightness; }, function (v) { access.brightness = v; saveAccess(); applyScreenFilters(); });
    slider('acc-contrast', 'Contrast', 'Makes things stand out more from the background (100% is normal).', 70, 150, 5,
      function () { return access.contrastLevel; }, function (v) { access.contrastLevel = v; saveAccess(); applyScreenFilters(); });
    choice('acc-color', 'Color filter', 'Shifts colors so the ones that are hard to tell apart become easier to see.',
      [['none', 'Off'], ['protan', 'Red-weak (protanopia)'], ['deutan', 'Green-weak (deuteranopia)'], ['tritan', 'Blue-yellow (tritanopia)']],
      function () { return access.colorFilter; }, function (v) { access.colorFilter = v; saveAccess(); applyScreenFilters(); });
    section('Touch controls');
    [['touch-z', 'Z'], ['touch-b', 'B'], ['touch-a', 'A']].forEach(function (b) {
      var key = keyOf(b[0]);
      if (!key) return;
      toggle('acc-latch-' + b[1].toLowerCase(), 'Tap to hold ' + b[1], 'Tap ' + b[1] + " once to hold it down and tap again to let go, so you don't have to keep a finger on it.",
        function () { return !!access.latch[key]; }, function (on) { access.latch[key] = on; if (!on) releaseLatch(key); saveAccess(); });
    });
    toggle('acc-swipe', 'Swipe to look around', 'Drag on an empty part of the right side of the screen (left side for left-handed layouts) to turn the camera.',
      function () { return access.swipeLook !== false; }, function (on) { access.swipeLook = on; saveAccess(); });
    toggle('acc-big-hit', 'Easier to press buttons', 'Counts taps that land just outside a button as pressing it, without making the buttons look bigger.',
      function () { return access.bigHit; }, function (on) { access.bigHit = on; saveAccess(); });
    toggle('acc-touch-contrast', 'High-contrast buttons', 'Gives the touch buttons and joystick bold outlines so they stand out on bright levels.',
      function () { return access.contrast; }, function (on) { access.contrast = on; saveAccess(); root.classList.toggle('touch-contrast', on); });
  }

  // ----- Save protection -----
  function updatePersistInfo(persisted) {
    var el = document.getElementById('persist-info');
    if (!el) return;
    if (!navigator.storage || !navigator.storage.persist) { el.textContent = 'Save protection: not offered by this browser. Back up your save now and then.'; return; }
    el.classList.toggle('on', !!persisted);
    el.textContent = persisted ? "Save protection: on ✓ This browser won't clear your saves to free up space."
      : 'Save protection: off. The browser may clear saves if space runs low. Adding the game to your home screen usually turns it on.';
  }
  window.askToKeepData = function () {
    if (!navigator.storage || !navigator.storage.persist) { updatePersistInfo(false); return; }
    navigator.storage.persisted().then(function (already) {
      if (already) { updatePersistInfo(true); return; }
      var ask = function () {
        ['pointerdown', 'keydown'].forEach(function (t) { window.removeEventListener(t, ask, true); });
        navigator.storage.persist().then(updatePersistInfo, function () { updatePersistInfo(false); });
      };
      ['pointerdown', 'keydown'].forEach(function (t) { window.addEventListener(t, ask, true); });
      updatePersistInfo(false);
    }, function () { updatePersistInfo(false); });
  };

  // ----- Keyboard shortcuts (computers) -----
  var SHORTCUTS = { F1: function () { toggleInstructions(); }, F3: function () { toggleSaveWindow(); }, F4: function () { toggleFullscreen(); } };
  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' && t.type !== 'checkbox' && t.type !== 'range' || t.tagName === 'TEXTAREA')) return;
    if (e.code === 'Escape') {
      var open = Array.prototype.filter.call(document.querySelectorAll('.modal'), function (m) { return getComputedStyle(m).display !== 'none'; });
      if (!open.length) return;
      var modal = open[open.length - 1];
      var sub = modal.querySelector('.gp-subview:not([hidden]) .gp-back, #save-qr-view:not([hidden]) #save-qr-back');
      if (sub) sub.click();
      else { var close = modal.querySelector('.close-btn'); if (close) close.click(); else modal.style.display = 'none'; }
      e.preventDefault(); e.stopPropagation();
      return;
    }
    if (SHORTCUTS[e.code]) { e.preventDefault(); e.stopPropagation(); SHORTCUTS[e.code](); }
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    document.body.insertAdjacentHTML('beforeend', svg);
    applyScreenFilters();
    if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(updatePersistInfo, function () {});
    else updatePersistInfo(false);
  });
})();
