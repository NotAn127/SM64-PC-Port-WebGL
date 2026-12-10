/* Music on the insert ROM screen (every version: main page, PC Port Web and Classic).
 *
 * Plays the songs in Music/ in a random order while the insert screen is up (the Super
 * Mario 63 songs only now and then). Each song has its own background and colors: the
 * insert screen (and only it) takes the song's colors while music plays. The rare SM63
 * songs slap the Super Mario 63 logo on the SM64 Plus logo like a sticker, with a note
 * that this is still Super Mario 64 Plus. Shows "Now playing" for 3 seconds in the top left when a song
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

  // The PC Port Web and Classic pages sit one folder down
  var SUB = /\/(pc-port-web|classic|Old%20Stuff|Old Stuff)\//.test(location.pathname);
  var ROOT = SUB ? '../' : '';
  var BG = ROOT + 'images/rom-screen/', LOGOS = ROOT + 'images/logos/', MUSIC = ROOT + 'Music/';
  // accent / deep (buttons) / light (text, glow) colors as "r, g, b"; tint darkens the screen.
  // looks: several backgrounds with their own colors, one picked at random each time.
  // start / end: where the sound really starts and ends, in seconds (measured; the files end
  // with long, nearly silent fades, Jolly Roger Bay's lasting about 38 seconds)
  var TRACKS = [
    { file: 'Title63.mp3', start: 0, end: 77.2, title: 'Title', game: 'Super Mario 63', bg: 'bg-sm63-clouds.jpg', pixel: true, logo: 'super-mario-63.webp', weight: 0.2, rare: true, accent: '79, 179, 255', deep: '28, 98, 196', light: '214, 238, 255', tint: '4, 24, 60' },
    { file: 'FileSelect64.mp3', start: 0, end: 50.6, title: 'File Select', game: 'Super Mario 64', looks: [
        { bg: 'bg-file-select-purple.jpg', dim: 0.16, accent: '226, 80, 230', deep: '150, 30, 160', light: '255, 222, 255', tint: '40, 0, 44' },
        { bg: 'bg-file-select-green.jpg', dim: 0.16, accent: '52, 204, 72', deep: '12, 120, 32', light: '212, 255, 216', tint: '0, 30, 6' },
        { bg: 'bg-file-select-blue.jpg', dim: 0.16, accent: '70, 136, 255', deep: '26, 66, 190', light: '216, 230, 255', tint: '0, 12, 50' },
        { bg: 'bg-file-select-red.jpg', dim: 0.16, accent: '255, 76, 56', deep: '180, 22, 14', light: '255, 216, 206', tint: '44, 4, 0' },
        { bg: 'bg-file-select-yellow.jpg', dim: 0.16, accent: '255, 206, 44', deep: '190, 130, 0', light: '255, 245, 200', tint: '40, 28, 0' }
      ] },
    { file: 'TitleScreen64.mp3', start: 0, end: 207.6, title: 'Title', game: 'Super Mario 64', bg: '../source/castle-pattern.jpg', dim: 0.2, accent: '96, 136, 255', deep: '42, 52, 160', light: '214, 224, 255', tint: '8, 4, 30' },
    { file: 'FileSelect63.mp3', start: 0, end: 129.9, title: 'File Select', game: 'Super Mario 63', bg: 'bg-sm63-castle.webp', pixel: true, logo: 'super-mario-63.webp', weight: 0.2, rare: true, accent: '255, 92, 92', deep: '190, 28, 40', light: '255, 222, 222', tint: '40, 4, 8' },
    { file: 'BowserRoad64.mp3', start: 0.6, end: 128.9, title: 'Bowser Road', game: 'Super Mario 64', bg: 'bg-dark-world.jpeg', accent: '92, 227, 138', deep: '20, 128, 66', light: '205, 255, 222', tint: '0, 22, 12' },
    { file: 'SnowMountain64.mp3', start: 0, end: 192.0, title: 'Snow Mountain', game: 'Super Mario 64', bg: 'bg-snow-mountain.jpeg', accent: '143, 214, 255', deep: '42, 118, 196', light: '232, 247, 255', tint: '10, 30, 60' },
    { file: 'WetDryWorld64.mp3', start: 0.6, end: 223.3, title: 'Wet-Dry World', game: 'Super Mario 64', bg: 'bg-water-town.jpeg', accent: '74, 150, 255', deep: '18, 70, 190', light: '210, 228, 255', tint: '0, 14, 56' },
    { file: 'JollyRogerBay64.mp3', start: 0.6, end: 183.8, title: 'Jolly Roger Bay', game: 'Super Mario 64', bg: '../source/sea.jpg', fx: 'bubbles', accent: '47, 212, 200', deep: '10, 128, 132', light: '205, 255, 249', tint: '0, 34, 40' },
    { file: 'LethalLavalLand64.mp3', start: 0.6, end: 161.8, title: 'Lethal Lava Land', game: 'Super Mario 64', accent: '255, 122, 26', deep: '196, 52, 8', light: '255, 214, 170', tint: '44, 8, 0' },
    { file: 'Credits64.mp3', start: 0, end: 201.5, title: 'Credits', game: 'Super Mario 64', bg: 'bg-credits-cake.jpg', blur: true, accent: '255, 154, 209', deep: '196, 64, 132', light: '255, 228, 242', tint: '44, 6, 28' }
  ];
  var PREF = 'sm64_menu_music'; // '0' = off

  var m = { players: null, on: 0, next: -1, advancing: false, ctx: null, analyser: null, gain: null, data: null, current: -1, recent: [], started: false, stopped: false, raf: 0,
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
  // Rising bubbles for the underwater song (Jolly Roger Bay)
  var bubbles = el('div', null, 'rom-bubbles');
  bubbles.setAttribute('aria-hidden', 'true');
  for (var bi = 0; bi < 22; bi++) {
    var b = document.createElement('span'), size = 6 + Math.pow(Math.random(), 2) * 34;
    b.style.setProperty('--x', (Math.random() * 100).toFixed(1) + '%');
    b.style.setProperty('--s', size.toFixed(0) + 'px');
    b.style.setProperty('--d', (7 + Math.random() * 7 - size / 10).toFixed(1) + 's');
    b.style.setProperty('--delay', (-Math.random() * 14).toFixed(1) + 's');
    b.style.setProperty('--sway', (6 + Math.random() * 16).toFixed(0) + 'px');
    bubbles.appendChild(b);
  }
  // Light rays and shimmering light ripples, also for the underwater song
  var water = el('div', null, 'rom-water');
  water.setAttribute('aria-hidden', 'true');
  for (var ri = 0; ri < 6; ri++) {
    var ray = el('span', null, 'ray');
    ray.style.setProperty('--x', (6 + ri * 16 + Math.random() * 8).toFixed(1) + '%');
    ray.style.setProperty('--w', (6 + Math.random() * 9).toFixed(1) + 'vw');
    ray.style.setProperty('--r', (-14 + Math.random() * 28).toFixed(1) + 'deg');
    ray.style.setProperty('--a', (0.2 + Math.random() * 0.16).toFixed(2));
    ray.style.setProperty('--d', (5 + Math.random() * 5).toFixed(1) + 's');
    ray.style.setProperty('--delay', (-Math.random() * 8).toFixed(1) + 's');
    water.appendChild(ray);
  }
  water.appendChild(el('span', null, 'caustics'));
  water.appendChild(el('span', null, 'caustics caustics-b'));
  screen.insertBefore(water, tint.nextSibling);
  screen.insertBefore(bubbles, water.nextSibling);
  screen.insertBefore(vis, bubbles.nextSibling);

  var np = el('div', 'rom-now-playing');
  np.setAttribute('role', 'status'); np.setAttribute('aria-live', 'polite'); np.hidden = true;
  np.innerHTML = '<span class="np-note" aria-hidden="true">&#9835;</span><span class="np-text"><span class="np-label">Now playing</span>' +
    '<span class="np-title no-translate"></span><span class="np-game no-translate"></span></span>';
  screen.appendChild(np);

  var ctrl = el('div', 'rom-music-ctrl');
  // No skip button on purpose: songs only change when one ends, so the rare ones stay rare
  ctrl.innerHTML = '<button type="button" id="rom-music-toggle"><span class="mm-icon" aria-hidden="true">&#9835;</span> <span class="mm-label"></span></button>';
  screen.appendChild(ctrl);
  var toggleBtn = ctrl.querySelector('#rom-music-toggle');

  function refreshButton() {
    var playing = m.started && !m.stopped && activeAudio() && !activeAudio().paused;
    var label = playing ? 'Music on' : (prefOn() && !m.started ? word('Tap for music') : 'Music off');
    toggleBtn.querySelector('.mm-label').textContent = tr(label);
    toggleBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    toggleBtn.classList.toggle('waiting', prefOn() && !m.started);
  }

  // ----- Song changes: colors, background, "Now playing" -----
  // Songs with several looks get a random one, never the same as last time
  // (remembered between visits too)
  function pickLook(tk) {
    if (!tk.looks) return tk;
    var key = 'sm64_menu_look_' + tk.file, last = -1;
    try { last = parseInt(localStorage.getItem(key), 10); } catch (e) {}
    var opts = tk.looks.map(function (l, i) { return i; }).filter(function (i) { return i !== last; });
    var pick = opts[Math.floor(Math.random() * opts.length)], look = tk.looks[pick];
    try { localStorage.setItem(key, String(pick)); } catch (e) {}
    var out = {}; for (var k in tk) out[k] = tk[k]; for (var j in look) out[j] = look[j];
    return out;
  }
  function applyTrack(song, keepLook) {
    var tk = keepLook && m.look ? m.look : pickLook(song);
    m.look = tk;
    screen.style.setProperty('--mc', tk.accent);
    screen.style.setProperty('--mc-deep', tk.deep);
    screen.style.setProperty('--mc-light', tk.light);
    screen.style.setProperty('--mc-tint', tk.tint);
    screen.style.setProperty('--mc-dim', tk.dim != null ? tk.dim : 0.42); // how much the tint darkens the background
    m.col = tk.accent; m.lig = tk.light;
    var front = m.bgLayer ? bgB : bgA, back = m.bgLayer ? bgA : bgB;
    setLogo(tk.logo);
    if (tk.bg) {
      back.style.backgroundImage = 'url("' + BG + tk.bg + '")';
      back.classList.toggle('pixel', !!tk.pixel);
      back.classList.toggle('blur', !!tk.blur);
      back.classList.add('show'); front.classList.remove('show');
      m.bgLayer = 1 - m.bgLayer;
    } else {
      bgA.classList.remove('show'); bgB.classList.remove('show');
    }
    screen.setAttribute('data-music-fx', tk.fx || '');
    screen.classList.add('music-on');
    showNowPlaying(tk);
  }
  // Rare songs: the Super Mario 63 logo goes on the SM64 Plus logo like a sticker, plus a note
  var alt = el('img', 'rom-logo-alt');
  alt.alt = ''; alt.setAttribute('aria-hidden', 'true'); alt.draggable = false;
  screen.appendChild(alt);
  var rare = el('div', 'rom-rare-note');
  rare.innerHTML = '<span aria-hidden="true">&#9733;</span> <span class="rare-text">' + (SUB ? 'This is still Super Mario 64. You just got a rare song!' : 'This is still Super Mario 64 Plus. You just got a rare song!') + '</span>';
  rare.hidden = true;
  screen.appendChild(rare);
  function setLogo(file) {
    if (file) {
      if (alt.getAttribute('src') !== LOGOS + file) alt.src = LOGOS + file;
      placeAlt();
      alt.classList.remove('show'); void alt.offsetWidth; alt.classList.add('show'); // slap it on
      rare.hidden = false; rare.classList.remove('show'); void rare.offsetWidth; rare.classList.add('show');
    } else {
      alt.classList.remove('show');
      rare.classList.remove('show');
      setTimeout(function () { if (!rare.classList.contains('show')) rare.hidden = true; }, 400);
    }
    m.sticker = !!file;
  }
  // Sticker over the top-right of the logo; the note just under the logo
  function placeAlt() {
    var r = logo.getBoundingClientRect(), sr = screen.getBoundingClientRect();
    var k = parseFloat(logo.style.scale) || 1;
    var w = r.width / k, h = r.height / k, cx = r.left + r.width / 2 - sr.left, cy = r.top + r.height / 2 - sr.top;
    var sw = w * 0.5, sh = h * 0.62;
    alt.style.width = sw + 'px'; alt.style.height = sh + 'px';
    alt.style.left = (cx + w * 0.47 - sw * 0.75) + 'px';
    alt.style.top = (cy - h * 0.5 - sh * 0.22) + 'px';
    rare.style.left = cx + 'px';
    rare.style.top = (cy + h * 0.5 + 6) + 'px';
  }
  function showNowPlaying(tk) {
    np.querySelector('.np-label').textContent = tr(tk.rare ? 'Rare song' : 'Now playing');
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
  // Two players: while one plays, the next song loads in the other, so there's no wait
  function active() { return m.players[m.on]; }
  function idle() { return m.players[1 - m.on]; }
  function activeAudio() { return m.players ? active().audio : null; }
  function makePlayer() {
    var p = { audio: new Audio(), gain: null };
    p.audio.preload = 'auto';
    p.audio.addEventListener('play', refreshButton);
    p.audio.addEventListener('pause', refreshButton);
    p.audio.addEventListener('timeupdate', function () { if (p === active()) checkEnd(); });
    p.audio.addEventListener('ended', function () { if (p === active()) advance(); });
    if (m.ctx) {
      var src = m.ctx.createMediaElementSource(p.audio);
      p.gain = m.ctx.createGain();
      src.connect(p.gain); p.gain.connect(m.analyser);
    }
    return p;
  }
  function setLevel(p, v, secs) {
    if (p.gain) {
      var g = p.gain.gain, now = m.ctx.currentTime;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
      if (secs) g.linearRampToValueAtTime(v, now + secs); else g.setValueAtTime(v, now);
    } else {
      var from = p.audio.volume * 1, t0 = performance.now(), to = v * 0.75 * siteVolume();
      if (!secs) { p.audio.volume = to; return; }
      (function step() { var k = Math.min(1, (performance.now() - t0) / (secs * 1000)); p.audio.volume = from + (to - from) * k; if (k < 1) requestAnimationFrame(step); })();
    }
  }
  function playFrom(p, t) {
    function go() { try { p.audio.currentTime = t || 0; } catch (e) {} }
    if (p.audio.readyState >= 1) go(); else p.audio.addEventListener('loadedmetadata', go, { once: true });
    var r = p.audio.play();
    if (r && r.catch) r.catch(function () { refreshButton(); });
  }
  // Picks and loads the song after this one in the idle player
  function prepareNext() {
    if (m.stopped || m.next >= 0) return;
    m.next = pickNext();
    var p = idle();
    p.audio.src = MUSIC + TRACKS[m.next].file;
    p.audio.load();
  }
  // Move on as soon as the song's sound ends (not at the end of its silent tail)
  function checkEnd() {
    var tk = TRACKS[m.current], a = activeAudio();
    if (!tk || m.advancing) return;
    if (a.currentTime >= (tk.end || a.duration || 1e9) - 0.6) advance();
  }
  function advance() {
    if (m.stopped || m.advancing) return;
    m.advancing = true;
    if (m.next < 0) prepareNext();
    var old = active();
    m.on = 1 - m.on;
    var now = active();
    m.current = m.next; m.next = -1;
    m.recent.push(m.current); if (m.recent.length > 3) m.recent.shift(); // a little variety
    var tk = TRACKS[m.current];
    setLevel(now, 0); playFrom(now, tk.start); setLevel(now, 1, 0.6); // a short crossfade
    setLevel(old, 0, 0.8);
    setTimeout(function () { old.audio.pause(); m.advancing = false; }, 850);
    applyTrack(tk);
    refreshButton();
    setTimeout(prepareNext, 3000);
  }

  // ----- Start / stop -----
  // The insert screen is gone: a ROM went in, or a returning player's saved ROM made the page
  // remove it straight away (no insert animation), so the game is starting
  function screenGone() {
    return !screen.isConnected || screen.classList.contains('inserting') || screen.classList.contains('to-black') ||
      screen.classList.contains('gone') || getComputedStyle(screen).display === 'none';
  }
  function start() {
    if (m.stopped) return;
    if (screenGone()) { stopForGood(); return; }
    if (m.started) { // turned back on
      setPref(true);
      if (m.ctx && m.ctx.state === 'suspended') m.ctx.resume();
      active().audio.play().catch(function () {});
      applyTrack(TRACKS[m.current], true);
      loop();
      refreshButton();
      return;
    }
    m.started = true;
    setPref(true);
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      m.ctx = new AC();
      m.analyser = m.ctx.createAnalyser();
      m.analyser.fftSize = 512;
      m.analyser.smoothingTimeConstant = 0.78;
      m.gain = m.ctx.createGain();
      m.gain.gain.value = 0.75 * siteVolume();
      m.analyser.connect(m.gain); m.gain.connect(m.ctx.destination);
      m.data = new Uint8Array(m.analyser.frequencyBinCount);
    } catch (e) { m.ctx = null; } // still plays, just no visualizer
    m.players = [makePlayer(), makePlayer()];
    m.on = 0; m.next = -1;
    m.current = pickNext();
    m.recent.push(m.current);
    var first = active(), tk = TRACKS[m.current];
    first.audio.src = MUSIC + tk.file;
    setLevel(first, 1);
    playFrom(first, tk.start);
    applyTrack(tk);
    // Load the next song now, and let the second player play once while we still have the
    // tap (phones only let a player start sound after a tap)
    prepareNext();
    var second = idle();
    setLevel(second, 0);
    var unlock = second.audio.play();
    if (unlock && unlock.then) unlock.then(function () { if (second !== active()) second.audio.pause(); }).catch(function () {});
    refreshButton();
    loop();
  }
  function turnOff() {
    setPref(false);
    if (m.players) m.players.forEach(function (p) { p.audio.pause(); });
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
    alt.classList.add('leaving'); rare.classList.remove('show');
    if (!m.started) return;
    if (m.gain) { m.gain.gain.setValueAtTime(m.gain.gain.value, m.ctx.currentTime); m.gain.gain.linearRampToValueAtTime(0, m.ctx.currentTime + 0.9); }
    else m.players.forEach(function (p) { setLevel(p, 0, 0.9); });
    setTimeout(function () {
      m.players.forEach(function (p) { p.audio.pause(); p.audio.removeAttribute('src'); });
      cancelAnimationFrame(m.raf); m.raf = 0;
      clearVis();
      if (m.ctx && m.ctx.close) m.ctx.close().catch(function () {});
    }, 950);
  }
  new MutationObserver(function () {
    if (screenGone()) stopForGood();
  }).observe(screen, { attributes: true, attributeFilter: ['class'] });
  // Removed from the page (saved ROM): stop too
  if (screen.parentNode) new MutationObserver(function (list, obs) {
    if (!screen.isConnected) { obs.disconnect(); stopForGood(); }
  }).observe(screen.parentNode, { childList: true });
  document.addEventListener('visibilitychange', function () {
    if (!m.started || m.stopped || !prefOn() || screenGone()) return;
    if (document.hidden) activeAudio().pause(); else activeAudio().play().catch(function () {});
  });

  toggleBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var playing = m.started && activeAudio() && !activeAudio().paused;
    if (playing) turnOff(); else start();
  });

  // First tap / click / key on the insert screen starts the music (not the Insert ROM button,
  // which would start it just before the game takes over)
  function firstGesture(e) {
    if (m.started || m.stopped || !prefOn()) return;
    if (e.target && e.target.closest && e.target.closest('#rom-insert-btn, #rom-music-ctrl, a, input')) return;
    if (screenGone()) return;
    start();
  }
  screen.addEventListener('pointerdown', firstGesture);
  window.addEventListener('keydown', function (e) {
    if (m.stopped || screenGone()) return;
    if (e.key === 'm' || e.key === 'M') { if (m.started && !activeAudio().paused) turnOff(); else start(); return; }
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
    m.beat = 0; logo.style.scale = ''; alt.style.scale = '';
    screen.style.removeProperty('--beat');
  }
  function loop() {
    if (m.raf || !m.analyser) return;
    sizeVis();
    var g = vis.getContext('2d');
    (function frame() {
      m.raf = requestAnimationFrame(frame);
      if (!activeAudio() || activeAudio().paused) return;
      m.analyser.getByteFrequencyData(m.data);
      var d = m.data, n = d.length;
      // Beat: low notes against their recent average
      var bass = 0; for (var i = 1; i < 7; i++) bass += d[i]; bass /= 6 * 255;
      m.slow = m.slow ? m.slow * 0.94 + bass * 0.06 : bass;
      var kick = Math.max(0, bass - m.slow * 0.98);
      m.beat = Math.max(Math.min(kick * 2.2, 0.12), m.beat * 0.86);
      var bump = calm() ? 0 : m.beat;
      logo.style.scale = (1 + bump).toFixed(3);
      if (m.sticker) { placeAlt(); alt.style.scale = (1 + bump * 1.3).toFixed(3); }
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
  window.addEventListener('resize', function () { if (m.raf) sizeVis(); if (m.sticker) placeAlt(); });

  refreshButton();
  window.menuMusic = { start: start, off: turnOff, tracks: TRACKS };
})();
