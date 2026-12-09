/* Music on the insert ROM screen (main page).
 *
 * Plays the songs in Music/ in a random order while the insert screen is up (the Super
 * Mario 63 songs only now and then). Each song has its own background and colors: the
 * insert screen (and only it) takes the song's colors while music plays. The SM63 songs
 * show the Super Mario 63 logo, with the SM64 Plus logo shrunk underneath it (still
 * there, so it's clear what this site is). Shows "Now playing" for 3 seconds in the top left when a song
 * starts, draws a bar visualizer along the bottom, and makes the logo bump to the beat.
 *
 * Browsers only allow sound after a tap, click or key press, so it starts on the first
 * one on the insert screen (or from the music button in the top right). Turning it off is
 * remembered. It fades out as soon as a ROM is inserted.
 */
(function () {
  'use strict';
  var screen = document.getElementById('rom-screen');
  if (!screen) return;
  var logo = document.getElementById('rom-logo');

  var BG = 'images/rom-screen/', LOGOS = 'images/logos/';
  // accent / deep (buttons) / light (text, glow) colors as "r, g, b"; tint darkens the screen
  var TRACKS = [
    { file: 'Title63.mp3', title: 'Title', game: 'Super Mario 63', bg: 'bg-sm63-clouds.jpg', pixel: true, logo: 'super-mario-63.webp', weight: 0.2, accent: '79, 179, 255', deep: '28, 98, 196', light: '214, 238, 255', tint: '4, 24, 60' },
    { file: 'FileSelect64.mp3', title: 'File Select', game: 'Super Mario 64', accent: '255, 210, 74', deep: '196, 120, 10', light: '255, 243, 190', tint: '40, 22, 0' },
    { file: 'FileSelect63.mp3', title: 'File Select', game: 'Super Mario 63', bg: 'bg-sm63-castle.webp', pixel: true, logo: 'super-mario-63.webp', weight: 0.2, accent: '255, 92, 92', deep: '190, 28, 40', light: '255, 222, 222', tint: '40, 4, 8' },
    { file: 'BowserRoad64.mp3', title: 'Bowser Road', game: 'Super Mario 64', bg: 'bg-dark-world.jpeg', accent: '92, 227, 138', deep: '20, 128, 66', light: '205, 255, 222', tint: '0, 22, 12' },
    { file: 'SnowMountain64.mp3', title: 'Snow Mountain', game: 'Super Mario 64', bg: 'bg-snow-mountain.jpeg', accent: '143, 214, 255', deep: '42, 118, 196', light: '232, 247, 255', tint: '10, 30, 60' },
    { file: 'WetDryWorld64.mp3', title: 'Wet-Dry World', game: 'Super Mario 64', bg: 'bg-water-town.jpeg', accent: '74, 150, 255', deep: '18, 70, 190', light: '210, 228, 255', tint: '0, 14, 56' },
    { file: 'JollyRogerBay64.mp3', title: 'Jolly Roger Bay', game: 'Super Mario 64', bg: 'bg-water-town.jpeg', accent: '47, 212, 200', deep: '10, 128, 132', light: '205, 255, 249', tint: '0, 34, 40' },
    { file: 'LethalLavalLand64.mp3', title: 'Lethal Lava Land', game: 'Super Mario 64', accent: '255, 122, 26', deep: '196, 52, 8', light: '255, 214, 170', tint: '44, 8, 0' },
    { file: 'Credits64.mp3', title: 'Credits', game: 'Super Mario 64', accent: '255, 154, 209', deep: '196, 64, 132', light: '255, 228, 242', tint: '44, 6, 28' }
  ];
  var PREF = 'sm64_menu_music'; // '0' = off

  var m = { audio: null, ctx: null, analyser: null, gain: null, data: null, current: -1, recent: [], started: false, stopped: false, raf: 0,
            bgLayer: 0, slow: 0, beat: 0, npTimer: 0 };
  function prefOn() { try { return localStorage.getItem(PREF) !== '0'; } catch (e) { return true; } }
  function setPref(on) { try { localStorage.setItem(PREF, on ? '1' : '0'); } catch (e) {} }
  function siteVolume() {
    try {
      if (localStorage.getItem('sm64_muted') === '1') return 0;
      var v = parseFloat(localStorage.getItem('sm64_volume'));
      return v >= 0 && v <= 1 ? v : 1;
    } catch (e) { return 1; }
  }
  function calm() { return document.documentElement.classList.contains('reduce-motion') || document.documentElement.classList.contains('lite-effects'); }
  function word(tap) { return document.documentElement.classList.contains('click-ui') ? tap.replace('Tap', 'Click') : tap; }
  function tr(s) { return typeof window.t === 'function' ? window.t(s) : s; }

  // ----- Pieces added to the insert screen -----
  function el(tag, id, cls) { var e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; return e; }
  var bgA = el('div', null, 'rom-music-bg'), bgB = el('div', null, 'rom-music-bg');
  var tint = el('div', 'rom-music-tint');
  var vis = el('canvas', 'rom-visualizer');
  [bgA, bgB, tint, vis].forEach(function (e) { e.setAttribute('aria-hidden', 'true'); });
  var shots = document.getElementById('rom-shots');
  screen.insertBefore(bgA, shots); screen.insertBefore(bgB, shots);
  var vignette = document.getElementById('rom-vignette');
  screen.insertBefore(tint, vignette.nextSibling);
  screen.insertBefore(vis, tint.nextSibling);

  var np = el('div', 'rom-now-playing');
  np.setAttribute('role', 'status'); np.setAttribute('aria-live', 'polite'); np.hidden = true;
  np.innerHTML = '<span class="np-note" aria-hidden="true">&#9835;</span><span class="np-text"><span class="np-label">Now playing</span>' +
    '<span class="np-title no-translate"></span><span class="np-game no-translate"></span></span>';
  screen.appendChild(np);

  var ctrl = el('div', 'rom-music-ctrl');
  ctrl.innerHTML = '<button type="button" id="rom-music-toggle"><span class="mm-icon" aria-hidden="true">&#9835;</span> <span class="mm-label"></span></button>' +
    '<button type="button" id="rom-music-next" aria-label="Next song" title="Next song" hidden>&#9197;</button>';
  screen.appendChild(ctrl);
  var toggleBtn = ctrl.querySelector('#rom-music-toggle'), nextBtn = ctrl.querySelector('#rom-music-next');

  function refreshButton() {
    var playing = m.started && !m.stopped && m.audio && !m.audio.paused;
    var label = playing ? 'Music on' : (prefOn() && !m.started ? word('Tap for music') : 'Music off');
    toggleBtn.querySelector('.mm-label').textContent = tr(label);
    toggleBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    toggleBtn.classList.toggle('waiting', prefOn() && !m.started);
    nextBtn.hidden = !playing;
  }

  // ----- Song changes: colors, background, "Now playing" -----
  function applyTrack(tk) {
    screen.style.setProperty('--mc', tk.accent);
    screen.style.setProperty('--mc-deep', tk.deep);
    screen.style.setProperty('--mc-light', tk.light);
    screen.style.setProperty('--mc-tint', tk.tint);
    m.col = tk.accent; m.lig = tk.light;
    var front = m.bgLayer ? bgB : bgA, back = m.bgLayer ? bgA : bgB;
    setLogo(tk.logo);
    if (tk.bg) {
      back.style.backgroundImage = 'url("' + BG + tk.bg + '")';
      back.classList.toggle('pixel', !!tk.pixel);
      back.classList.add('show'); front.classList.remove('show');
      m.bgLayer = 1 - m.bgLayer;
    } else {
      bgA.classList.remove('show'); bgB.classList.remove('show');
    }
    screen.classList.add('music-on');
    showNowPlaying(tk);
  }
  // The Super Mario 63 songs show its logo above the SM64 Plus logo, which shrinks but stays
  var alt = el('img', 'rom-logo-alt');
  alt.alt = ''; alt.setAttribute('aria-hidden', 'true'); alt.draggable = false;
  screen.appendChild(alt);
  m.base = 1; m.shrink = 0;
  function setLogo(file) {
    if (file) { if (alt.getAttribute('src') !== LOGOS + file) alt.src = LOGOS + file; placeAlt(); alt.classList.add('show'); }
    else alt.classList.remove('show');
    m.shrink = file ? 1 : 0;
    if (!m.raf || calm()) { m.base = file ? 0.45 : 1; logo.style.scale = file ? '0.45' : ''; } // no animation loop: jump straight there
  }
  // Puts the SM63 logo over the top part of where the SM64 Plus logo normally sits
  function placeAlt() {
    var r = logo.getBoundingClientRect(), sr = screen.getBoundingClientRect();
    var k = parseFloat(logo.style.scale) || 1;
    var w = r.width / k, h = r.height / k, cx = r.left + r.width / 2 - sr.left, top = r.bottom - h - sr.top;
    alt.style.width = (w * 1.1) + 'px';
    alt.style.height = (h * 0.66) + 'px';
    alt.style.left = (cx - w * 0.55) + 'px';
    alt.style.top = (top - h * 0.14) + 'px';
  }
  function showNowPlaying(tk) {
    np.querySelector('.np-title').textContent = tk.title;
    np.querySelector('.np-game').textContent = tk.game;
    np.hidden = false;
    np.classList.remove('out'); void np.offsetWidth; np.classList.add('in');
    clearTimeout(m.npTimer);
    m.npTimer = setTimeout(function () {
      np.classList.remove('in'); np.classList.add('out');
      m.npTimer = setTimeout(function () { np.hidden = true; np.classList.remove('out'); }, 450);
    }, 3000);
  }

  // Next song: random, never the same one twice in a row, the SM63 songs less often
  function pickNext() {
    var pool = TRACKS.map(function (tk, i) { return i; }).filter(function (i) { return i !== m.current && m.recent.indexOf(i) === -1; });
    if (!pool.length) pool = TRACKS.map(function (tk, i) { return i; }).filter(function (i) { return i !== m.current; });
    var total = pool.reduce(function (sum, i) { return sum + (TRACKS[i].weight || 1); }, 0), r = Math.random() * total;
    for (var k = 0; k < pool.length; k++) { r -= TRACKS[pool[k]].weight || 1; if (r <= 0) return pool[k]; }
    return pool[pool.length - 1];
  }
  function playNext() {
    if (m.stopped) return;
    m.current = pickNext();
    m.recent.push(m.current); if (m.recent.length > 3) m.recent.shift(); // a little variety
    var tk = TRACKS[m.current];
    m.audio.src = 'Music/' + tk.file;
    var p = m.audio.play();
    if (p && p.catch) p.catch(function () { refreshButton(); });
    applyTrack(tk);
    refreshButton();
  }

  // ----- Start / stop -----
  function start() {
    if (m.stopped || screen.classList.contains('inserting')) return;
    if (m.started) { // turned back on
      setPref(true);
      if (m.ctx && m.ctx.state === 'suspended') m.ctx.resume();
      m.audio.play().catch(function () {});
      applyTrack(TRACKS[m.current]);
      loop();
      refreshButton();
      return;
    }
    m.started = true;
    setPref(true);
    m.audio = new Audio();
    m.audio.preload = 'auto';
    m.audio.addEventListener('ended', playNext);
    m.audio.addEventListener('play', refreshButton);
    m.audio.addEventListener('pause', refreshButton);
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      m.ctx = new AC();
      var src = m.ctx.createMediaElementSource(m.audio);
      m.analyser = m.ctx.createAnalyser();
      m.analyser.fftSize = 512;
      m.analyser.smoothingTimeConstant = 0.78;
      m.gain = m.ctx.createGain();
      m.gain.gain.value = 0.75 * siteVolume();
      src.connect(m.analyser); m.analyser.connect(m.gain); m.gain.connect(m.ctx.destination);
      m.data = new Uint8Array(m.analyser.frequencyBinCount);
    } catch (e) { m.ctx = null; m.audio.volume = 0.75 * siteVolume(); } // still plays, just no visualizer
    playNext();
    loop();
  }
  function turnOff() {
    setPref(false);
    if (m.audio) m.audio.pause();
    screen.classList.remove('music-on');
    bgA.classList.remove('show'); bgB.classList.remove('show');
    setLogo(null);
    cancelAnimationFrame(m.raf); m.raf = 0;
    clearVis();
    refreshButton();
  }
  // Fades out and lets go of the audio once the ROM goes in (the game makes its own sound)
  function stopForGood() {
    if (m.stopped) return;
    m.stopped = true;
    ctrl.classList.add('gone');
    alt.classList.add('leaving');
    if (!m.started) return;
    var from = m.gain ? m.gain.gain.value : m.audio.volume, t0 = performance.now();
    (function fade() {
      var k = Math.max(0, 1 - (performance.now() - t0) / 900);
      if (m.gain) m.gain.gain.value = from * k; else m.audio.volume = from * k;
      if (k > 0) { requestAnimationFrame(fade); return; }
      m.audio.pause(); m.audio.removeAttribute('src');
      cancelAnimationFrame(m.raf); m.raf = 0;
      clearVis();
      if (m.ctx && m.ctx.close) m.ctx.close().catch(function () {});
    })();
  }
  new MutationObserver(function () {
    if (screen.classList.contains('inserting') || screen.classList.contains('to-black') || screen.classList.contains('gone')) stopForGood();
  }).observe(screen, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', function () {
    if (!m.started || m.stopped || !prefOn()) return;
    if (document.hidden) m.audio.pause(); else m.audio.play().catch(function () {});
  });

  toggleBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var playing = m.started && m.audio && !m.audio.paused;
    if (playing) turnOff(); else start();
  });
  nextBtn.addEventListener('click', function (e) { e.stopPropagation(); playNext(); });

  // First tap / click / key on the insert screen starts the music (not the Insert ROM button,
  // which would start it just before the game takes over)
  function firstGesture(e) {
    if (m.started || m.stopped || !prefOn()) return;
    if (e.target && e.target.closest && e.target.closest('#rom-insert-btn, #rom-music-ctrl, a, input')) return;
    if (screen.classList.contains('gone') || getComputedStyle(screen).display === 'none') return;
    start();
  }
  screen.addEventListener('pointerdown', firstGesture);
  window.addEventListener('keydown', function (e) {
    if (screen.classList.contains('gone') || m.stopped) return;
    if (e.key === 'm' || e.key === 'M') { if (m.started && !m.audio.paused) turnOff(); else start(); return; }
    if (!document.querySelector('.modal[style*="flex"]')) firstGesture(e);
  });

  // ----- Visualizer and beat -----
  function sizeVis() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = screen.clientWidth, h = Math.round(Math.min(140, Math.max(70, screen.clientHeight * 0.16)));
    vis.style.height = h + 'px';
    if (vis.width !== Math.round(w * dpr) || vis.height !== Math.round(h * dpr)) { vis.width = Math.round(w * dpr); vis.height = Math.round(h * dpr); }
  }
  function clearVis() {
    var g = vis.getContext('2d'); g.clearRect(0, 0, vis.width, vis.height);
    m.beat = 0; m.base = m.shrink ? 0.45 : 1; logo.style.scale = m.shrink ? '0.45' : ''; alt.style.scale = '';
    screen.style.removeProperty('--beat');
  }
  function loop() {
    if (m.raf || !m.analyser) return;
    sizeVis();
    var g = vis.getContext('2d');
    (function frame() {
      m.raf = requestAnimationFrame(frame);
      if (!m.audio || m.audio.paused) return;
      m.analyser.getByteFrequencyData(m.data);
      var d = m.data, n = d.length;
      // Beat: low notes against their recent average
      var bass = 0; for (var i = 1; i < 7; i++) bass += d[i]; bass /= 6 * 255;
      m.slow = m.slow ? m.slow * 0.94 + bass * 0.06 : bass;
      var kick = Math.max(0, bass - m.slow * 0.98);
      m.beat = Math.max(Math.min(kick * 2.2, 0.12), m.beat * 0.86);
      var target = m.shrink ? 0.45 : 1;
      m.base += (target - m.base) * (calm() ? 1 : 0.12);
      var bump = calm() ? 0 : m.beat;
      logo.style.scale = (m.base * (1 + bump)).toFixed(3);
      if (m.shrink || alt.classList.contains('show')) { placeAlt(); alt.style.scale = (1 + bump).toFixed(3); }
      if (!calm()) screen.style.setProperty('--beat', m.beat.toFixed(3));
      // Bars
      if (calm()) return;
      var W = vis.width, H = vis.height;
      g.clearRect(0, 0, W, H);
      var bars = Math.max(24, Math.min(72, Math.floor(W / (16 * Math.min(window.devicePixelRatio || 1, 2)))));
      var gap = W / bars, bw = gap * 0.62;
      var col = m.col || '255, 210, 74', lig = m.lig || '255, 243, 190';
      var grad = g.createLinearGradient(0, H, 0, 0);
      grad.addColorStop(0, 'rgba(' + col + ', 0.85)'); grad.addColorStop(1, 'rgba(' + lig + ', 0.95)');
      g.fillStyle = grad;
      var lo = 2, hi = Math.floor(n * 0.72);
      for (var b = 0; b < bars; b++) {
        // spread the bars over the notes on a curve, so the low end isn't crammed in
        var f0 = Math.floor(lo * Math.pow(hi / lo, b / bars)), f1 = Math.max(f0 + 1, Math.floor(lo * Math.pow(hi / lo, (b + 1) / bars)));
        var v = 0; for (var k = f0; k < f1; k++) v = Math.max(v, d[k]);
        var bh = Math.max(2, Math.pow(v / 255, 1.4) * H * 0.95);
        var x = b * gap + (gap - bw) / 2;
        g.globalAlpha = 0.75;
        if (g.roundRect) { g.beginPath(); g.roundRect(x, H - bh, bw, bh, Math.min(bw / 2, 4)); g.fill(); }
        else g.fillRect(x, H - bh, bw, bh);
      }
      g.globalAlpha = 1;
    })();
  }
  window.addEventListener('resize', function () { if (m.raf) sizeVis(); if (m.shrink) placeAlt(); });

  refreshButton();
  window.menuMusic = { start: start, off: turnOff, next: playNext, tracks: TRACKS };
})();
