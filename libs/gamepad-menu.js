/* Controller support for the site's menus (great on Xbox and TVs), plus a bigger-text
 * mode for reading from the couch.
 *
 * With a controller connected:
 *   View / Back / Select ..... open the top bar (hold it on pages that set holdToOpen)
 *   D-pad or left stick ...... move between buttons
 *   A ........................ press / toggle
 *   B ........................ back / close
 *   LB / RB .................. switch tabs (Settings)
 *   Left / right on a slider or list changes its value.
 * While a menu is open the game doesn't see the controller, so Mario/Link stay put.
 *
 * Pages can set window.GamepadMenuConfig = { holdToOpen: true, layers: [...] } before this
 * file loads. A layer is { find: () => element|null, back: (element) => void }.
 */
(function () {
  'use strict';
  var cfg = window.GamepadMenuConfig || {};
  var root = document.documentElement;

  // ----- Bigger text (TV mode) -----
  var tvLike = /Xbox|SMART-TV|SmartTV|Tizen|Web0S|webOS.*TV|AFT[A-Z]|CrKey|PlayStation|BRAVIA|Android TV|GoogleTV/i.test(navigator.userAgent);
  var bigPref = null;
  try { bigPref = localStorage.getItem('site_big_ui'); } catch (e) {}
  if (bigPref === '1' || (bigPref === null && tvLike)) root.classList.add('big-ui');
  if (tvLike) root.classList.add('device-tv');
  window.setBigUi = function (on) {
    root.classList.toggle('big-ui', on);
    try { localStorage.setItem('site_big_ui', on ? '1' : '0'); } catch (e) {}
  };
  window.isBigUi = function () { return root.classList.contains('big-ui'); };

  // Legacy Edge on Xbox: let the page have the controller instead of a mouse cursor
  try { if ('gamepadInputEmulation' in navigator) navigator.gamepadInputEmulation = 'gamepad'; } catch (e) {}

  if (!navigator.getGamepads) return;
  var prevGet = navigator.getGamepads.bind(navigator);

  function realPads() {
    var list = [];
    try { list = Array.prototype.slice.call(prevGet() || []); } catch (e) {}
    return list.filter(function (p) { return p && p.connected && !/Virtual Touch|Touch Controls/i.test(p.id); });
  }

  // ----- Which menu is open -----
  function shown(el) {
    if (!el || el.hidden) return false;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function q(sel) { return document.querySelector(sel); }
  function clickIn(el, sel) { var b = el && el.querySelector(sel); if (b) b.click(); return !!b; }
  var toolbarMode = false;
  var defaultLayers = [
    { find: function () { var t = q('#tips'); return t && !t.hidden ? q('#tips-card') : null; }, back: function () { var s = q('#tips-skip'); if (s) s.click(); } },
    { find: function () { var t = q('#perf-toast'); return shown(t) ? t : null; }, back: function () { var b = q('#perf-later'); if (b) b.click(); } },
    { find: function () { var t = q('#battery-toast'); return shown(t) ? t : null; }, back: function () { var b = q('#battery-later'); if (b) b.click(); } },
    { find: function () { var t = q('#news-notice'); return shown(t) ? t : null; }, back: function () { var b = q('#news-notice-later'); if (b) b.click(); } },
    { find: function () { var m = q('#quick-menu'); return shown(m) ? m : null; }, back: function () { var b = q('#quick-btn'); if (b) b.click(); } },
    { find: function () {
        var open = Array.prototype.filter.call(document.querySelectorAll('.modal'), shown);
        if (!open.length) return null;
        var top = open[open.length - 1];
        return top.querySelector('.modal-content') || top;
      },
      back: function (el) {
        var modal = el.closest('.modal') || el;
        // A sub-view inside the window (like the QR code) goes back first
        var qrBack = modal.querySelector('#save-qr-view:not([hidden]) #save-qr-back, .gp-subview:not([hidden]) .gp-back');
        if (qrBack) { qrBack.click(); return; }
        if (!clickIn(modal, '.close-btn')) modal.style.display = 'none';
      } },
    { find: function () { return document.body.classList.contains('edit-mode-active') && shown(q('#layout-panel')) ? q('#layout-panel') : null; },
      back: function () { var e = q('#edit-layout-btn'); if (e) e.click(); } },
    { find: function () { var r = q('#rom-screen'); return shown(r) ? (q('#rom-ui') || r) : null; }, back: function () {} },
    { find: function () { return toolbarMode && shown(q('#toolbar')) ? q('#toolbar') : null; }, back: function () { toolbarMode = false; } }
  ];
  var layers = (cfg.layers || []).concat(defaultLayers);
  function activeLayer() {
    for (var i = 0; i < layers.length; i++) {
      var el = layers[i].find();
      if (el) return { el: el, layer: layers[i] };
    }
    return null;
  }

  // While a menu is open (with a controller in use), the game sees a resting controller
  var menuActive = false, holdUntilRelease = false;
  navigator.getGamepads = function () {
    var pads = prevGet();
    if (!menuActive && !holdUntilRelease) return pads;
    var now = performance.now();
    return Array.prototype.map.call(pads, function (p) {
      if (!p || /Virtual Touch|Touch Controls/i.test(p.id)) return p;
      return { id: p.id, index: p.index, connected: p.connected, mapping: p.mapping, timestamp: now,
               axes: p.axes.map(function () { return 0; }),
               buttons: p.buttons.map(function () { return { pressed: false, touched: false, value: 0 }; }) };
    });
  };

  // ----- Moving around -----
  var FOCUSABLE = 'button, a[href], input, select, summary, textarea, [tabindex]:not([tabindex="-1"])';
  function focusables(container) {
    return Array.prototype.filter.call(container.querySelectorAll(FOCUSABLE), function (el) {
      if (el.disabled || el.closest('[hidden]') || el.closest('details:not([open]) > :not(summary)')) return false;
      if (el.type === 'file' || el.type === 'hidden') return false;
      return shown(el);
    });
  }
  function center(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r }; }
  // Gap between two boxes along one axis (0 when they overlap)
  function gap(a1, a2, b1, b2) { return Math.max(0, b1 - a2, a1 - b2); }
  function moveFocus(container, dx, dy) {
    var items = focusables(container);
    if (!items.length) return;
    var cur = document.activeElement;
    if (!container.contains(cur) || items.indexOf(cur) === -1) { focus(items[0]); return; }
    var c = center(cur), best = null, bestScore = Infinity;
    items.forEach(function (el) {
      if (el === cur) return;
      var p = center(el), vx = p.x - c.x, vy = p.y - c.y;
      var along = dx ? vx * dx : vy * dy;
      if (along <= 4) return;
      var across = dx ? gap(c.r.top, c.r.bottom, p.r.top, p.r.bottom) : gap(c.r.left, c.r.right, p.r.left, p.r.right);
      var score = along + across * (dx ? 2.2 : 0.8) + (dx ? Math.abs(vy) : Math.abs(vx)) * 0.05;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (!best && dy) best = items[items.indexOf(cur) + dy] || null; // fall back to page order
    if (best) focus(best);
  }
  function focus(el) {
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function adjust(el, dir) {
    if (el.tagName === 'INPUT' && el.type === 'range') {
      var step = Number(el.step) || 1, v = Math.min(Number(el.max), Math.max(Number(el.min), Number(el.value) + dir * step));
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    if (el.tagName === 'SELECT') {
      var i = Math.min(el.options.length - 1, Math.max(0, el.selectedIndex + dir));
      if (i !== el.selectedIndex) { el.selectedIndex = i; el.dispatchEvent(new Event('change', { bubbles: true })); }
      return true;
    }
    return false;
  }
  function switchTab(container, dir) {
    var tabs = container.querySelectorAll('[role="tab"]');
    if (!tabs.length) return;
    var idx = Array.prototype.findIndex.call(tabs, function (t) { return t.getAttribute('aria-selected') === 'true'; });
    var next = tabs[Math.min(tabs.length - 1, Math.max(0, idx + dir))];
    if (next && next !== tabs[idx]) {
      next.click();
      // the tab row may be redrawn on click, so look the chosen tab up again
      var sel = container.querySelector('[role="tab"][aria-selected="true"]') || next;
      if (document.contains(sel)) focus(sel);
    }
  }

  // ----- On-screen hint -----
  var hint = document.createElement('div');
  hint.id = 'gp-hint';
  hint.innerHTML = '<span><b>A</b> select</span><span><b>B</b> back</span><span class="gp-tabs"><b>LB</b>/<b>RB</b> tabs</span>';
  hint.hidden = true;
  document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(hint); });

  // ----- Reading the controller -----
  var lastLayerEl = null, lastFocusId = '', prev = {}, repeatAt = 0, lastDir = '', viewDownAt = 0, viewHandled = false;
  function pressedNow(p, i) { var b = p.buttons[i]; return !!b && (b.pressed || b.value > 0.5); }
  function loop(t) {
    requestAnimationFrame(loop);
    var pads = realPads();
    if (!pads.length) { if (menuActive) setActive(null); holdUntilRelease = false; return; }
    var p = pads[0];
    var down = {}, anyDown = false;
    for (var i = 0; i < p.buttons.length; i++) { down[i] = pressedNow(p, i); anyDown = anyDown || down[i]; }
    if (holdUntilRelease && !anyDown && Math.abs(p.axes[0] || 0) < 0.3 && Math.abs(p.axes[1] || 0) < 0.3) holdUntilRelease = false;
    var edge = function (i) { return down[i] && !prev[i]; };

    // View / Back / Select opens the top bar (or a hold, on pages that ask for it)
    if (down[8] && !prev[8]) { viewDownAt = t; viewHandled = false; }
    if (down[8] && !viewHandled && (!cfg.holdToOpen || t - viewDownAt > 700)) {
      viewHandled = true;
      var bar = q('#toolbar');
      if (bar && !activeLayer()) {
        if (bar.classList.contains('collapsed')) { var tg = q('#toolbar-toggle'); if (tg) tg.click(); }
        toolbarMode = true;
      } else if (toolbarMode) { toolbarMode = false; }
    }

    var act = activeLayer();
    setActive(act);
    // A setting is waiting for a button press (button mapping): leave the controller alone
    if (act && document.querySelector('.capturing, [data-gp-pause]')) { prev = down; lastDir = ''; return; }
    if (act) {
      var el = act.el;
      if (!el.contains(document.activeElement)) {
        // The window redrew (e.g. after changing a setting): go back to the same control if it's still there
        var again = lastFocusId && document.getElementById(lastFocusId);
        var first = again && el.contains(again) && focusables(el).indexOf(again) !== -1 ? again : focusables(el)[0];
        if (first) focus(first);
      }
      if (document.activeElement && document.activeElement.id && el.contains(document.activeElement)) lastFocusId = document.activeElement.id;
      // directions, with repeat when held
      var ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      var dir = down[12] || ay < -0.6 ? 'u' : down[13] || ay > 0.6 ? 'd' : down[14] || ax < -0.6 ? 'l' : down[15] || ax > 0.6 ? 'r' : '';
      if (dir && (dir !== lastDir || t >= repeatAt)) {
        repeatAt = t + (dir !== lastDir ? 380 : 110);
        var cur = document.activeElement;
        var horizontal = dir === 'l' || dir === 'r';
        if (!(horizontal && el.contains(cur) && adjust(cur, dir === 'r' ? 1 : -1))) {
          moveFocus(el, dir === 'l' ? -1 : dir === 'r' ? 1 : 0, dir === 'u' ? -1 : dir === 'd' ? 1 : 0);
        }
      }
      lastDir = dir;
      if (edge(0)) {
        var a = document.activeElement;
        if (a && el.contains(a)) {
          // A list can't be opened with a controller, so A steps through its choices instead
          if (a.tagName === 'SELECT') { if (a.options.length) { a.selectedIndex = (a.selectedIndex + 1) % a.options.length; a.dispatchEvent(new Event('change', { bubbles: true })); } }
          else if (!(a.tagName === 'INPUT' && a.type === 'range')) a.click();
        }
      }
      if (edge(1)) act.layer.back(el);
      if (edge(4)) switchTab(el, -1);
      if (edge(5)) switchTab(el, 1);
    } else {
      lastDir = '';
    }
    prev = down;
  }
  function setActive(act) {
    var on = !!act;
    if (act && act.el !== lastLayerEl) { lastLayerEl = act.el; lastFocusId = ''; }
    if (on !== menuActive) {
      menuActive = on;
      if (!on) holdUntilRelease = true;
      document.body && document.body.classList.toggle('gp-nav', on);
      if (!on && document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }
    hint.hidden = !on;
    if (on) hint.querySelector('.gp-tabs').hidden = !act.el.querySelector('[role="tab"]');
  }
  requestAnimationFrame(loop);
})();
