/* Credits window (all three SM64 pages): the projects this site is built on, with links. */
(function () {
  'use strict';
  var GH = 'https://github.com/';
  // Picture copies live in images/credits/, found relative to this script so it works from every page
  var AVATAR_DIR = (function () {
    try { return new URL('../images/credits/', document.currentScript.src).href; } catch (e) { return '/images/credits/'; }
  })();
  var CREDITS = [
    { name: 'This website', who: 'NotAn127 & Claude (Anthropic)', what: 'Web version, site, themes, accessibility and translations.', link: GH + 'NotAn127/SM64-PC-Port-WebGL', site: 'GitHub', gh: 'NotAn127', star: true },
    { name: 'Super Mario 64 Plus', who: 'MorsGames', what: 'The enhanced game the main port runs.', link: GH + 'MorsGames/sm64plus', site: 'GitHub', gh: 'MorsGames' },
    { name: 'SM64 Plus Launcher', who: 'MorsGames', what: 'Settings options and descriptions.', link: GH + 'MorsGames/sm64plus-launcher', site: 'GitHub', gh: 'MorsGames' },
    { name: 'Super Mario 64 decompilation', who: 'n64decomp', what: 'The source code everything here is built from.', link: GH + 'n64decomp/sm64', site: 'GitHub', gh: 'n64decomp' },
    { name: 'sm64-port', who: 'sm64-port team', what: 'The PC port that SM64 Plus is based on.', link: GH + 'sm64-port/sm64-port', site: 'GitHub', gh: 'sm64-port' },
    { name: 'PC Port Web', who: 'August Berchelmann', what: 'The web build of the PC port.', link: 'https://augustberchelmann.com/mario/', site: 'Website' },
    { name: 'Classic', who: 'froggi', what: 'The 2020 browser version of Super Mario 64.' },
    { name: 'sm64-binds', who: 'Gumbo64', what: 'The idea of unlocking the game with your own ROM.', link: GH + 'Gumbo64/sm64-binds', site: 'GitHub', gh: 'Gumbo64' },
    { name: 'qrcode-generator', who: 'Kazuhiko Arase', what: 'QR codes for moving saves and settings (MIT).', link: GH + 'kazuhikoarase/qrcode-generator', site: 'GitHub', gh: 'kazuhikoarase' },
    { name: 'Glassmorphic N64 theme', who: 'mrcuriousmind3-web', what: 'The Modern Glassmorphic N64 UI theme.', link: GH + 'mrcuriousmind3-web/SM64-PC-Port-WebGL', site: 'GitHub', gh: 'mrcuriousmind3-web' }
  ];

  // Where the game is being played, shown as a small badge
  function platformLabel() {
    var ua = navigator.userAgent || '';
    var app = (window.matchMedia && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches)) || navigator.standalone === true;
    var where;
    if (/Electron/.test(ua)) where = 'Desktop app';
    else if (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) where = 'Android app';
    else if (/Xbox/.test(ua)) where = 'Xbox';
    else if (/SMART-TV|SmartTV|Tizen|Web0S|webOS.*TV|AFT[A-Z]|CrKey|BRAVIA|Android TV|GoogleTV/i.test(ua)) where = 'TV';
    else if (/PlayStation/.test(ua)) where = 'PlayStation';
    else if (/iPhone|iPod/.test(ua)) where = 'iPhone';
    else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) where = 'iPad';
    else if (/Android/.test(ua)) where = /Mobile/.test(ua) ? 'Android phone' : 'Android tablet';
    else if (/CrOS/.test(ua)) where = 'Chromebook';
    else if (/Windows/.test(ua)) where = 'Windows';
    else if (/Macintosh/.test(ua)) where = 'Mac';
    else if (/Linux/.test(ua)) where = 'Linux';
    else where = 'Browser';
    return '\u25CF ' + where + (app ? ' \u00b7 home screen app' : ' \u00b7 browser');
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
    modal.querySelector('.credits-badge').textContent = platformLabel();
    document.body.appendChild(modal);
  }

  // A small platform badge on the insert screen (shown by the Glassmorphic N64 theme)
  document.addEventListener('DOMContentLoaded', function () {
    var ui = document.getElementById('rom-ui');
    if (!ui || ui.querySelector('.rom-platform-badge')) return;
    var badge = document.createElement('span');
    badge.className = 'platform-badge rom-platform-badge no-translate';
    badge.textContent = platformLabel();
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
