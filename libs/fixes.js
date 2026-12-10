/* Bug fixes: bugs that were fixed from reports on GitHub, and who found them. Shown in the
 * "Bug fixes" tab of the What's new window (index.html). Add new fixes to the top of FIXES. */
(function () {
  'use strict';
  var GH = 'https://github.com/';
  var ISSUES = GH + 'NotAn127/SM64-PC-Port-WebGL/issues/';
  // Picture copies live in images/credits/, found relative to this script so it works from every page
  var AVATAR_DIR = (function () {
    try { return new URL('../images/credits/', document.currentScript.src).href; } catch (e) { return '/images/credits/'; }
  })();

  // Newest first. date: when it was reported; fixed: when it was fixed (fixes from the last
  // 30 days are marked new). where: the version the bug was in, as it was called at the time;
  // old: true when that was an older version of the site (before SM64 Plus became the main
  // page in December 2026, the main page was PC Port Web, then called "Super Mario 64 PC Web").
  // found: who reported it (GitHub names). helped: who added a workaround or useful details.
  var FIXES = [
    { date: '2026-12-10', fixed: '2026-12-10', issues: [21], where: 'SM64 Plus', title: 'Black screen after changing settings',
      bug: "On some devices (many Macs), 8x anti-aliasing or the Recommended and Modern presets turned the game black, even after reopening it.",
      fix: 'Anti-aliasing is now kept within what your device can show, and a setting that was too high is fixed automatically.',
      found: ['gaganjoyi1234-byte'] },
    { date: '2026-12-09', fixed: '2026-12-09', issues: [18, 19], where: 'All versions', title: 'Music kept playing in the game',
      bug: 'With a ROM already saved, pressing START could start an insert screen song that never stopped.',
      fix: 'The insert screen music now stops for good once the game starts.',
      found: ['OrangePikmineer', '10538282-hash'] },
    { date: '2026-09-29', fixed: '2026-10-09', issues: [6], where: 'PC Port Web', old: true, title: "The game didn't load in Firefox",
      bug: 'A test file caused an error that stopped the page from loading.',
      fix: 'The test was taken out and the site went back to the working version.',
      found: ['pokeyjojo'] },
    { date: '2023-11-16', fixed: '2023-11-27', issues: [5], where: 'PC Port Web', old: true, title: 'No sound or music',
      bug: 'Browsers block sound until you interact with the page, so the game could start silent.',
      fix: 'Sound now turns on with your first tap, click or key press.',
      found: ['Jared54545'], helped: ['Algiuxs', 'parkerlreed'] }
  ];
  // Reports about the same bug become one card. Entries that share a report number or a
  // title are combined: every report number, everyone who found or helped, the earliest
  // date, and each version it happened in. So a new report of a known bug can be added
  // either to that bug's entry or as its own entry with the same title.
  FIXES = (function combine(list) {
    var out = [];
    function union(a, b) { (b || []).forEach(function (x) { if (a.indexOf(x) === -1) a.push(x); }); return a; }
    list.forEach(function (f) {
      var same = out.filter(function (o) {
        return o.title.toLowerCase() === f.title.toLowerCase() || o.issues.some(function (n) { return f.issues.indexOf(n) !== -1; });
      })[0];
      if (!same) {
        out.push({ date: f.date, fixed: f.fixed || f.date, old: !!f.old, issues: f.issues.slice(), where: f.where, title: f.title, bug: f.bug, fix: f.fix,
                   found: f.found.slice(), helped: (f.helped || []).slice() });
        return;
      }
      union(same.issues, f.issues); union(same.found, f.found); union(same.helped, f.helped);
      if (f.date < same.date) same.date = f.date;
      if ((f.fixed || f.date) > same.fixed) same.fixed = f.fixed || f.date;
      same.old = same.old && !!f.old;
      if (same.where !== f.where) same.where = 'All versions';
    });
    out.forEach(function (o) {
      o.issues.sort(function (a, b) { return a - b; });
      // someone who found it isn't listed again as a helper
      o.helped = o.helped.filter(function (h) { return o.found.indexOf(h) === -1; });
    });
    return out;
  })(FIXES);
  var SEEN_KEY = 'sm64plus_fixes_seen2'; // the fixes (by report numbers) already seen in the tab
  var NEW_DAYS = 30;
  function isRecent(f) { return (Date.now() - new Date(f.fixed + 'T12:00:00').getTime()) / 86400000 <= NEW_DAYS; }
  function keyOf(f) { return f.issues.join(','); }
  function seenList() { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || []; } catch (e) { return []; } }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function niceDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    try { return d.toLocaleDateString(document.documentElement.lang || undefined, { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch (e) { return iso; }
  }
  // A person: their GitHub picture (a copy ships with the site, the live one replaces it) and name
  function person(login) {
    var a = el('a', 'fix-person no-translate');
    a.href = GH + encodeURIComponent(login); a.target = '_blank'; a.rel = 'noopener';
    a.title = 'GitHub: ' + login;
    var pic = el('span', 'fix-pic');
    pic.appendChild(el('span', 'fix-initial', login.charAt(0).toUpperCase()));
    var img = document.createElement('img');
    img.alt = ''; img.decoding = 'async';
    img.onload = function () { pic.classList.add('has-img'); };
    img.onerror = function () { if (img.parentNode) img.parentNode.removeChild(img); pic.classList.remove('has-img'); };
    img.src = AVATAR_DIR + encodeURIComponent(login) + '.jpg';
    pic.appendChild(img);
    var live = new Image();
    live.referrerPolicy = 'no-referrer';
    live.onload = function () { img.src = live.src; if (!img.parentNode) pic.appendChild(img); };
    live.src = 'https://avatars.githubusercontent.com/' + encodeURIComponent(login) + '?s=96';
    a.appendChild(pic);
    a.appendChild(el('span', 'fix-login', login));
    return a;
  }
  function people(label, list) {
    var row = el('div', 'fix-people');
    row.appendChild(el('span', 'fix-label', label));
    list.forEach(function (login) { row.appendChild(person(login)); });
    return row;
  }

  window.siteFixes = {
    // Recent fixes not seen in the tab yet (the tab's green count)
    unseen: function () { var seen = seenList(); return FIXES.filter(function (f) { return isRecent(f) && seen.indexOf(keyOf(f)) === -1; }).length; },
    markSeen: function () { try { localStorage.setItem(SEEN_KEY, JSON.stringify(FIXES.map(keyOf))); } catch (e) {} },
    // Fills the tab: a short thank-you, one card per fix, and a way to report a bug
    render: function (box) {
      box.innerHTML = '';
      box.appendChild(el('p', 'fixes-lead', 'Bugs fixed thanks to reports on GitHub. Thank you for finding them!'));
      FIXES.forEach(function (f, i) {
        var recent = isRecent(f);
        var card = el('section', 'news-entry fix' + (recent ? ' fresh' : '') + (f.old ? ' fix-old' : ''));
        card.style.setProperty('--i', i + 1);
        var head = el('h3', 'fix-title');
        head.appendChild(el('span', 'fix-check', '✔')).setAttribute('aria-hidden', 'true');
        head.appendChild(el('span', null, f.title));
        if (recent) { head.appendChild(document.createTextNode(' ')); head.appendChild(el('span', 'fix-new', 'new')); }
        card.appendChild(head);

        var meta = el('div', 'fix-meta');
        if (f.old) meta.appendChild(el('span', 'fix-chip fix-chip-old', 'Old version'));
        meta.appendChild(el('span', 'fix-chip', f.where));
        [['Reported', f.date], ['Fixed', f.fixed]].forEach(function (d) {
          var when = el('span', 'fix-date');
          when.appendChild(el('span', null, d[0]));
          when.appendChild(document.createTextNode(' '));
          when.appendChild(el('span', 'no-translate', niceDate(d[1])));
          meta.appendChild(when);
        });
        if (f.issues.length > 1) {
          var times = el('span', 'fix-count');
          times.appendChild(el('span', 'no-translate', String(f.issues.length)));
          times.appendChild(document.createTextNode(' '));
          times.appendChild(el('span', null, 'reports'));
          meta.appendChild(times);
        }
        f.issues.forEach(function (n) {
          var a = el('a', 'fix-issue no-translate', '#' + n);
          a.href = ISSUES + n; a.target = '_blank'; a.rel = 'noopener'; a.title = 'Report #' + n + ' on GitHub';
          meta.appendChild(a);
        });
        card.appendChild(meta);

        var bug = el('p', 'fix-line');
        bug.appendChild(el('span', 'fix-tag', 'The bug'));
        bug.appendChild(el('span', null, f.bug));
        card.appendChild(bug);
        var fix = el('p', 'fix-line fix-done');
        fix.appendChild(el('span', 'fix-tag', 'Fixed'));
        fix.appendChild(el('span', null, f.fix));
        card.appendChild(fix);

        card.appendChild(people('Found by', f.found));
        if (f.helped.length) card.appendChild(people('Helped', f.helped));
        box.appendChild(card);
      });
      // Report a bug: the Report window when the page has one, otherwise the GitHub form
      var foot = el('p', 'fixes-foot');
      foot.appendChild(el('span', null, 'Found a bug?'));
      foot.appendChild(document.createTextNode(' '));
      var rep = el('a', 'fixes-report', 'Report it');
      rep.href = ISSUES + 'new?template=feedback.yml'; rep.target = '_blank'; rep.rel = 'noopener';
      rep.addEventListener('click', function (e) {
        if (typeof window.toggleReport !== 'function' || !document.getElementById('report-modal')) return;
        e.preventDefault();
        var news = document.getElementById('news-modal');
        if (news && typeof window.toggleNews === 'function') window.toggleNews(false);
        window.toggleReport();
      });
      foot.appendChild(rep);
      box.appendChild(foot);
    }
  };
})();
