/* Swipe to look around (touch), used by all three SM64 pages.
 * Drag on an empty part of the screen (right half, or left half for left-handed layouts)
 * to turn the camera.
 *  - Main port (SM64 Plus): the swipe drives the analog camera, smoothly, through the page's
 *    window.swipeLookAnalog(x, y) hook.
 *  - Otherwise (and on PC Port Web / Classic): every ~70px of sideways swipe taps C-left or
 *    C-right, and every ~90px up or down taps C-up or C-down.
 * On by default; "Swipe to look around" in Accessibility turns it off. */
(function () {
  'use strict';
  var STEP_X = 70, STEP_Y = 90;
  var active = null; // { id, x, y, lastX, lastY, lastT, accX, accY, vx, vy }
  var decayTimer = null;

  function settings() { return window.access || window.siteAccess || {}; }
  function enabled() { return settings().swipeLook !== false; }
  function touchOn() { return typeof isTouchControlsVisible === 'function' && isTouchControlsVisible(); }
  function editing() { return typeof isEditMode !== 'undefined' && isEditMode; }
  function leftHanded() { return typeof touchStyle !== 'undefined' && touchStyle && touchStyle.leftHanded; }
  function cKey(id, fallback) { var b = document.getElementById(id); return (b && b.getAttribute('data-key')) || fallback; }
  // C button taps are queued and spaced out, so a fast swipe still counts every step
  var tapQueue = [], tapping = false;
  function tap(key) {
    if (typeof pressTouchKey !== 'function') return;
    if (tapQueue.length < 6) tapQueue.push(key);
    if (!tapping) nextTap();
  }
  function nextTap() {
    var key = tapQueue.shift();
    if (!key) { tapping = false; return; }
    tapping = true;
    pressTouchKey(key);
    setTimeout(function () { releaseTouchKey(key); setTimeout(nextTap, 60); }, 70);
  }
  function analog(x, y) { return typeof window.swipeLookAnalog === 'function' && window.swipeLookAnalog(x, y); }

  // Only touches that start on the game itself, not on a button, stick, window or bar
  var BLOCKED = '.t-btn, #joystick-container, #camstick-container, #joystick-zone, .modal, #toolbar, #toolbar-toggle, ' +
    '#layout-panel, #layout-panel-show, #quick-btn, #quick-menu, #tips, #perf-toast, #battery-toast, #news-notice, #update-toast, ' +
    '#backup-nudge, .layout-icon, #edit-layout-btn, #reset-layout-btn, #rom-screen, #loading-screen, a, button, input, select';

  document.addEventListener('touchstart', function (e) {
    if (active || !enabled() || !touchOn() || editing()) return;
    var t = e.changedTouches[0];
    var target = document.elementFromPoint(t.clientX, t.clientY) || e.target;
    if (target && target.closest && target.closest(BLOCKED)) return;
    var half = window.innerWidth / 2;
    if (leftHanded() ? t.clientX > half : t.clientX < half) return;
    active = { id: t.identifier, lastX: t.clientX, lastY: t.clientY, lastT: performance.now(), accX: 0, accY: 0, vx: 0, vy: 0 };
    clearInterval(decayTimer);
  }, { passive: true });

  document.addEventListener('touchmove', function (e) {
    if (!active) return;
    var t = Array.prototype.find.call(e.changedTouches, function (x) { return x.identifier === active.id; });
    if (!t) return;
    var now = performance.now(), dt = Math.max(8, now - active.lastT);
    var dx = t.clientX - active.lastX, dy = t.clientY - active.lastY;
    active.lastX = t.clientX; active.lastY = t.clientY; active.lastT = now;
    // Smooth speed in pixels per millisecond
    active.vx = active.vx * 0.5 + (dx / dt) * 0.5;
    active.vy = active.vy * 0.5 + (dy / dt) * 0.5;
    var x = Math.max(-1, Math.min(1, active.vx / 0.6));
    var y = Math.max(-1, Math.min(1, active.vy / 0.8));
    if (analog(x, y)) return;
    // Step mode: a C button tap for every stretch of swipe
    active.accX += dx; active.accY += dy;
    while (active.accX >= STEP_X) { tap(cKey('touch-c-right', 'ArrowRight')); active.accX -= STEP_X; }
    while (active.accX <= -STEP_X) { tap(cKey('touch-c-left', 'ArrowLeft')); active.accX += STEP_X; }
    while (active.accY >= STEP_Y) { tap(cKey('touch-c-down', 'ArrowDown')); active.accY -= STEP_Y; }
    while (active.accY <= -STEP_Y) { tap(cKey('touch-c-up', 'ArrowUp')); active.accY += STEP_Y; }
  }, { passive: true });

  function end(e) {
    if (!active) return;
    if (e && !Array.prototype.some.call(e.changedTouches, function (x) { return x.identifier === active.id; })) return;
    active = null;
    analog(0, 0);
  }
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', end, { passive: true });

  // When the finger stops moving without lifting, the camera stops too
  setInterval(function () {
    if (!active) return;
    if (performance.now() - active.lastT > 80) { active.vx = 0; active.vy = 0; analog(0, 0); }
  }, 50);
})();
