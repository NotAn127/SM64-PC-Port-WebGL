/* Credits window (all three SM64 pages): what each version is built from, with links. */
(function () {
  'use strict';
  var GH = 'https://github.com/';
  // Picture copies live in images/credits/, found relative to this script so it works from every page
  var AVATAR_DIR = (function () {
    try { return new URL('../images/credits/', document.currentScript.src).href; } catch (e) { return '/images/credits/'; }
  })();
  // Which version this page is, so each one credits what it is actually built from
  var VERSION = /\/(pc-port-web|Old%20Stuff|Old Stuff)\//.test(location.pathname) ? 'pcweb' : /\/classic\//.test(location.pathname) ? 'classic' : 'plus';
  var US = { name: 'This website', who: 'NotAn127 & Claude (Anthropic)', link: GH + 'NotAn127/SM64-PC-Port-WebGL', site: 'GitHub', gh: 'NotAn127', star: true };
  var DECOMP = { name: 'Super Mario 64 decompilation', who: 'n64decomp', link: GH + 'n64decomp/sm64', site: 'GitHub', gh: 'n64decomp' };
  var QR = { name: 'qrcode-generator', who: 'Kazuhiko Arase', what: 'QR codes for moving saves and settings (MIT).', link: GH + 'kazuhikoarase/qrcode-generator', site: 'GitHub', gh: 'kazuhikoarase' };
  var SM63 = { name: 'Super Mario 63', who: 'Runouw', what: 'The Super Mario 63 songs, backgrounds and logo on the insert screen.' };
  var THEME = { name: 'Glassmorphic N64 theme', who: 'mrcuriousmind3-web', what: 'The Modern Glassmorphic N64 UI theme.', link: GH + 'mrcuriousmind3-web/SM64-PC-Port-WebGL', site: 'GitHub', gh: 'mrcuriousmind3-web' };
  function withWhat(c, what) { var o = {}; for (var k in c) o[k] = c[k]; o.what = what; return o; }
  var UPDATED = 'Added this version to the site and brought it up to date.';
  var CREDITS = {
    plus: [
      withWhat(US, 'Made SM64 Plus playable in the browser and built this site.'),
      { name: 'Super Mario 64 Plus', who: 'MorsGames', what: 'The enhanced game this version runs, with all its options and upgrades.', link: GH + 'MorsGames/sm64plus', site: 'GitHub', gh: 'MorsGames' },
      { name: 'SM64 Plus Launcher', who: 'MorsGames', what: 'The Game Settings options and their descriptions.', link: GH + 'MorsGames/sm64plus-launcher', site: 'GitHub', gh: 'MorsGames' },
      { name: 'sm64-port', who: 'sm64-port team', what: 'The PC port SM64 Plus is built on.', link: GH + 'sm64-port/sm64-port', site: 'GitHub', gh: 'sm64-port' },
      withWhat(DECOMP, 'The decompiled source code behind it all.'),
      SM63,
      { name: 'sm64-binds', who: 'Gumbo64', what: 'The idea of locking the game files to your own ROM.', link: GH + 'Gumbo64/sm64-binds', site: 'GitHub', gh: 'Gumbo64' },
      QR, THEME
    ],
    pcweb: [
      withWhat(US, UPDATED),
      { name: 'PC Port Web', who: 'August Berchelmann', what: 'The web build of the PC port this version runs.', link: 'https://augustberchelmann.com/mario/', site: 'Website' },
      withWhat(DECOMP, 'The decompiled source code the PC port is built from.'),
      SM63, QR, THEME
    ],
    classic: [
      withWhat(US, UPDATED),
      { name: 'Classic', who: 'misyltoad (formerly froggi)', what: 'The 2020 browser version of Super Mario 64 this version runs. Its original site is gone now.', link: GH + 'misyltoad', site: 'GitHub', gh: 'misyltoad' },
      withWhat(DECOMP, 'The decompiled source code the game is built from.'),
      SM63, QR, THEME
    ]
  }[VERSION];

  // Where the game is being played, shown as a small badge with a device icon
  function platformInfo() {
    var ua = navigator.userAgent || '';
    var app = (window.matchMedia && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches)) || navigator.standalone === true;
    var where, icon;
    if (/Electron/.test(ua)) { where = 'Desktop app'; icon = 'desktop'; }
    else if (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) { where = 'Android app'; icon = 'phone'; }
    else if (/Xbox/.test(ua)) { where = 'Xbox'; icon = 'gamepad'; }
    else if (/SMART-TV|SmartTV|Tizen|Web0S|webOS.*TV|AFT[A-Z]|CrKey|BRAVIA|Android TV|GoogleTV/i.test(ua)) { where = 'TV'; icon = 'tv'; }
    else if (/PlayStation/.test(ua)) { where = 'PlayStation'; icon = 'gamepad'; }
    else if (/iPhone|iPod/.test(ua)) { where = 'iPhone'; icon = 'phone'; }
    else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) { where = 'iPad'; icon = 'tablet'; }
    else if (/Android/.test(ua)) { if (/Mobile/.test(ua)) { where = 'Android phone'; icon = 'phone'; } else { where = 'Android tablet'; icon = 'tablet'; } }
    else if (/CrOS/.test(ua)) { where = 'Chromebook'; icon = 'laptop'; }
    else if (/Windows/.test(ua)) { where = 'Windows'; icon = 'desktop'; }
    else if (/Macintosh/.test(ua)) { where = 'Mac'; icon = 'laptop'; }
    else if (/Linux/.test(ua)) { where = 'Linux'; icon = 'desktop'; }
    else { where = 'Browser'; icon = 'desktop'; }
    return { text: where + (app ? ' · home screen app' : ' · browser'), icon: icon };
  }
  var ICONS = {
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10.5 18.5h3"/>',
    tablet: '<rect x="4.5" y="2.5" width="15" height="19" rx="2.2"/><path d="M10.5 18.5h3"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1.4"/><path d="M2.5 18.5h19"/>',
    desktop: '<rect x="3" y="4" width="18" height="12" rx="1.6"/><path d="M9 20h6M12 16v4"/>',
    tv: '<rect x="2.5" y="5" width="19" height="12.5" rx="1.8"/><path d="M8 21h8M9 2.5l3 2.5 3-2.5"/>',
    gamepad: '<path d="M7 8h10a4.5 4.5 0 0 1 4.3 5.8l-1 3.2a2.2 2.2 0 0 1-3.6.9L14.5 16h-5l-2.2 1.9a2.2 2.2 0 0 1-3.6-.9l-1-3.2A4.5 4.5 0 0 1 7 8z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="15.5" cy="11.5" r=".6"/><circle cx="17" cy="13.5" r=".6"/>'
  };
  function fillBadge(el) {
    var info = platformInfo();
    el.innerHTML = '<span class="pb-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[info.icon] + '</svg></span>';
    var t = document.createElement('span'); t.textContent = info.text; el.appendChild(t);
    el.title = 'Where you are playing';
  }

  function build() {
    if (document.getElementById('credits-modal')) return;
    var modal = document.createElement('div');
    modal.id = 'credits-modal';
    modal.className = 'modal';
    modal.addEventListener('click', function (e) { if (e.target === modal) window.toggleCredits(); });
    modal.innerHTML = '<div class="modal-content credits-content" role="dialog" aria-labelledby="credits-title">' +
      '<span class="close-btn" aria-label="Close">&times;</span>' +
      '<div class="credits-sparkles" aria-hidden="true"></div>' +
      '<h2 id="credits-title" class="credits-title"><span class="cr-star cr-star-l" aria-hidden="true">&#9733;</span><span class="cr-word">Credits</span><span class="cr-star cr-star-r" aria-hidden="true">&#9733;</span></h2>' +
      '<p class="credits-lead">Thanks to everyone whose work makes this possible.</p>' +
      '<div class="credits-scroll"><ul class="credits-list"></ul>' +
      '<div class="credits-foot"><span class="credits-note">Super Mario 64 is © Nintendo. This is a fan project, not affiliated with or endorsed by Nintendo.</span>' +
      '<span class="credits-badge platform-badge no-translate" title="Where you are playing"></span></div></div></div>';
    modal.querySelector('.close-btn').addEventListener('click', function () { window.toggleCredits(); });
    var list = modal.querySelector('.credits-list');
    // Twinkling stars behind the cards
    var sparkles = modal.querySelector('.credits-sparkles');
    for (var k = 0; k < 14; k++) {
      var st = document.createElement('span');
      st.textContent = k % 3 ? '\u2726' : '\u2605';
      st.style.left = (4 + Math.random() * 92) + '%';
      st.style.top = (3 + Math.random() * 92) + '%';
      st.style.fontSize = (8 + Math.random() * 10) + 'px';
      st.style.animationDelay = (-Math.random() * 4).toFixed(2) + 's';
      st.style.animationDuration = (2.6 + Math.random() * 2.4).toFixed(2) + 's';
      sparkles.appendChild(st);
    }
    CREDITS.forEach(function (c, i) {
      var li = document.createElement('li');
      li.className = 'credit' + (c.star ? ' credit-star' : '');
      li.style.setProperty('--i', i);
      // Their GitHub picture, or their initials when there isn't one (or while offline)
      var pic = document.createElement('span');
      pic.className = 'credit-pic no-translate';
      var initials = c.who.replace(/\(.*?\)/g, '').split(/[\s&-]+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0].toUpperCase(); }).join('');
      var ini = document.createElement('span'); ini.className = 'credit-initials'; ini.textContent = initials;
      pic.appendChild(ini);
      if (c.gh) {
        // A copy of their picture ships with the site, so it shows right away (and offline).
        // Then the live one from GitHub replaces it if it loads, so it stays current.
        var img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.onload = function () { pic.classList.add('has-img'); };
        img.onerror = function () { if (img.parentNode) img.parentNode.removeChild(img); pic.classList.remove('has-img'); };
        img.src = AVATAR_DIR + encodeURIComponent(c.gh) + '.jpg';
        pic.appendChild(img);
        var live = new Image();
        live.referrerPolicy = 'no-referrer';
        live.onload = function () { if (img.parentNode) img.src = live.src; else { img.src = live.src; pic.appendChild(img); } };
        live.src = 'https://avatars.githubusercontent.com/' + encodeURIComponent(c.gh) + '?s=128';
      }
      var name = document.createElement('span'); name.className = 'credit-name'; name.textContent = c.name;
      var who = document.createElement('span'); who.className = 'credit-who no-translate'; who.textContent = c.who;
      var what = document.createElement('span'); what.className = 'credit-what'; what.textContent = c.what;
      li.appendChild(pic); li.appendChild(name); li.appendChild(who); li.appendChild(what);
      if (c.link) {
        var a = document.createElement('a');
        a.className = 'credit-link'; a.href = c.link; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = c.site;
        li.appendChild(a);
      }
      list.appendChild(li);
    });
    fillBadge(modal.querySelector('.credits-badge'));
    document.body.appendChild(modal);
  }

  // A small platform badge on the insert screen (every theme)
  document.addEventListener('DOMContentLoaded', function () {
    var ui = document.getElementById('rom-ui');
    if (!ui || ui.querySelector('.rom-platform-badge')) return;
    var badge = document.createElement('span');
    badge.className = 'platform-badge rom-platform-badge no-translate';
    fillBadge(badge);
    ui.insertBefore(badge, ui.firstChild);
  });

  window.toggleCredits = function () {
    build();
    var modal = document.getElementById('credits-modal');
    var open = modal.style.display !== 'flex';
    if (open) document.querySelectorAll('.modal').forEach(function (m) { if (m !== modal) { m.style.display = 'none'; m.classList.remove('open'); } });
    modal.style.display = open ? 'flex' : 'none';
    if (open) {
      var sc = modal.querySelector('.credits-scroll'); if (sc) sc.scrollTop = 0;
      // Replay the entrance each time it opens
      modal.classList.remove('cr-open'); void modal.offsetWidth; modal.classList.add('cr-open');
    }
  };
})();
