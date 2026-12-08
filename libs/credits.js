/* Credits window (all three SM64 pages): the projects this site is built on, with links. */
(function () {
  'use strict';
  var GH = 'https://github.com/';
  var CREDITS = [
    { name: 'Super Mario 64 Plus', who: 'MorsGames', what: 'The enhanced game the main port runs.', link: GH + 'MorsGames/sm64plus', site: 'GitHub' },
    { name: 'SM64 Plus Launcher', who: 'MorsGames', what: 'Settings options and descriptions.', link: GH + 'MorsGames/sm64plus-launcher', site: 'GitHub' },
    { name: 'Super Mario 64 decompilation', who: 'n64decomp', what: 'The source code everything here is built from.', link: GH + 'n64decomp/sm64', site: 'GitHub' },
    { name: 'sm64-port', who: 'sm64-port team', what: 'The PC port that SM64 Plus is based on.', link: GH + 'sm64-port/sm64-port', site: 'GitHub' },
    { name: 'PC Port Web', who: 'August Berchelmann', what: 'The web build of the PC port.', link: 'https://augustberchelmann.com/mario/', site: 'Website' },
    { name: 'Classic', who: 'froggi', what: 'The 2020 browser version of Super Mario 64.' },
    { name: 'sm64-binds', who: 'Gumbo64', what: 'The idea of unlocking the game with your own ROM.', link: GH + 'Gumbo64/sm64-binds', site: 'GitHub' },
    { name: 'qrcode-generator', who: 'Kazuhiko Arase', what: 'QR codes for moving saves and settings (MIT).', link: GH + 'kazuhikoarase/qrcode-generator', site: 'GitHub' },
    { name: 'This website', who: 'NotAn127 & Claude (Anthropic)', what: 'Web version, site, themes, accessibility and translations.', link: GH + 'NotAn127/SM64-PC-Port-WebGL', site: 'GitHub', star: true }
  ];

  function build() {
    if (document.getElementById('credits-modal')) return;
    var modal = document.createElement('div');
    modal.id = 'credits-modal';
    modal.className = 'modal';
    modal.addEventListener('click', function (e) { if (e.target === modal) window.toggleCredits(); });
    modal.innerHTML = '<div class="modal-content credits-content" role="dialog" aria-labelledby="credits-title">' +
      '<span class="close-btn" aria-label="Close">&times;</span>' +
      '<h2 id="credits-title">Credits</h2>' +
      '<p class="credits-lead">Thanks to everyone whose work makes this possible.</p>' +
      '<ul class="credits-list"></ul>' +
      '<p class="credits-note">Super Mario 64 is © Nintendo. This is a fan project, not affiliated with or endorsed by Nintendo.</p></div>';
    modal.querySelector('.close-btn').addEventListener('click', function () { window.toggleCredits(); });
    var list = modal.querySelector('.credits-list');
    CREDITS.forEach(function (c) {
      var li = document.createElement('li');
      li.className = 'credit' + (c.star ? ' credit-star' : '');
      var name = document.createElement('span'); name.className = 'credit-name'; name.textContent = c.name;
      var who = document.createElement('span'); who.className = 'credit-who no-translate'; who.textContent = c.who;
      var what = document.createElement('span'); what.className = 'credit-what'; what.textContent = c.what;
      var text = document.createElement('span'); text.className = 'credit-text';
      text.appendChild(name); text.appendChild(who); text.appendChild(what);
      li.appendChild(text);
      if (c.link) {
        var a = document.createElement('a');
        a.className = 'credit-link'; a.href = c.link; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = c.site;
        li.appendChild(a);
      }
      list.appendChild(li);
    });
    document.body.appendChild(modal);
  }

  window.toggleCredits = function () {
    build();
    var modal = document.getElementById('credits-modal');
    var open = modal.style.display !== 'flex';
    if (open) document.querySelectorAll('.modal').forEach(function (m) { if (m !== modal) { m.style.display = 'none'; m.classList.remove('open'); } });
    modal.style.display = open ? 'flex' : 'none';
  };
})();
