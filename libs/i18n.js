/* Site languages (all three SM64 pages).
 *
 * The pages are written in English. When another language is picked, this swaps any piece of
 * the site's text that has a translation in libs/lang/<code>.js, including text added later
 * (windows, tips, messages), and swaps it back when English is picked again. The game itself,
 * and the SM64 Plus settings' own names and descriptions, stay in English.
 *
 * Language: the saved choice ('site_lang'), otherwise the browser's language if offered.
 *
 * On Windows (with a mouse), TVs and consoles the English text says "click" instead of "tap".
 */
(function () {
  'use strict';
  var LANGS = { en: 'English', es: 'Español', pt: 'Português', fr: 'Français' };
  window.SITE_LANGS = LANGS;
  window.I18N = window.I18N || {}; // filled by libs/lang/*.js: I18N.es = { dict: {...}, patterns: [[regex, fn], ...] }
  var root = document.documentElement;
  var base = (document.currentScript && document.currentScript.src.replace(/i18n\.js.*$/, '')) || 'libs/';

  function pick() {
    var saved = null;
    try { saved = localStorage.getItem('site_lang'); } catch (e) {}
    if (saved && LANGS[saved]) return saved;
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    var code = nav.slice(0, 2).toLowerCase();
    return LANGS[code] ? code : 'en';
  }
  var lang = pick();

  // "Click" instead of "tap" on Windows with a mouse, TVs and consoles (the main page sets
  // click-ui early; the older pages get it from here)
  var CLICK = (function () {
    if (root.classList.contains('click-ui')) return true;
    var ua = navigator.userAgent;
    var tv = /Xbox|SMART-TV|SmartTV|Tizen|Web0S|webOS.*TV|AFT[A-Z]|CrKey|PlayStation|BRAVIA|Android TV|GoogleTV/i.test(ua);
    var coarseOnly = window.matchMedia && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
    var on = tv || (/Windows NT/.test(ua) && !coarseOnly);
    if (on) root.classList.add('click-ui');
    return on;
  })();
  window.isClickUi = function () { return CLICK; };
  var CLICK_WORDS = [
    [/\bTap or click\b/g, 'Click'], [/\btap or click\b/g, 'click'],
    [/\bDouble-tap\b/g, 'Double-click'], [/\bdouble-tap\b/g, 'double-click'],
    [/\bone-tap\b/g, 'one-click'], [/\bone tap\b/g, 'one click'],
    [/\bTapping\b/g, 'Clicking'], [/\btapping\b/g, 'clicking'],
    [/\bTapped\b/g, 'Clicked'], [/\btapped\b/g, 'clicked'],
    [/\bTaps\b/g, 'Clicks'], [/\btaps\b/g, 'clicks'],
    [/\bTap\b/g, 'Click'], [/\btap\b/g, 'click']
  ];
  function toClick(text) {
    if (!/tap/i.test(text)) return text;
    for (var i = 0; i < CLICK_WORDS.length; i++) text = text.replace(CLICK_WORDS[i][0], CLICK_WORDS[i][1]);
    return text;
  }

  var ORIG = '__i18nOrig';
  var SKIP = 'script, style, canvas, textarea, .no-translate, #settings-list .setting-row.launcher-row, .sc-name';
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }

  function translateString(text) {
    var pack = I18N[lang];
    if (!pack) return null;
    var key = norm(text);
    if (!key) return null;
    var hit = pack.dict[key];
    if (hit !== undefined) return hit;
    for (var i = 0; i < (pack.patterns || []).length; i++) {
      var m = key.match(pack.patterns[i][0]);
      if (m) return pack.patterns[i][1].apply(null, m);
    }
    return null;
  }

  // What a piece of English text should show right now: the translation, the "click"
  // wording, or itself
  function convert(orig) {
    if (lang === 'en') return CLICK ? toClick(orig) : orig;
    var t = translateString(orig);
    if (t === null) return CLICK ? toClick(orig) : orig;
    return orig.match(/^\s*/)[0] + t + orig.match(/\s*$/)[0];
  }

  function doText(node) {
    var p = node.parentElement;
    if (!p || p.closest(SKIP)) return;
    var orig = node[ORIG] !== undefined ? node[ORIG] : node.nodeValue;
    // Text the page changed since we changed it becomes the new original
    if (node[ORIG] !== undefined && node.nodeValue !== node.__i18nLast) orig = node.nodeValue;
    if (!/[A-Za-z]/.test(orig)) return;
    var t = convert(orig);
    if (t === orig) {
      if (node[ORIG] !== undefined && node.nodeValue !== orig) node.nodeValue = orig;
      node.__i18nLast = orig;
      return;
    }
    node[ORIG] = orig;
    node.__i18nLast = t;
    if (node.nodeValue !== t) node.nodeValue = t;
  }
  var ATTRS = ['title', 'aria-label', 'placeholder'];
  function doAttrs(el) {
    if (el.closest(SKIP)) return;
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var store = '__i18n_' + a;
      var cur = el.getAttribute(a);
      if (el[store] && cur !== el[store].last) el[store] = null; // the page changed it
      var orig = el[store] ? el[store].orig : cur;
      var t = convert(orig);
      el[store] = { orig: orig, last: t };
      if (cur !== t) el.setAttribute(a, t);
    });
  }
  function walk(rootNode) {
    if (rootNode.nodeType === 3) { doText(rootNode); return; }
    if (rootNode.nodeType !== 1) return;
    if (rootNode.closest && rootNode.closest(SKIP)) return;
    doAttrs(rootNode);
    var w = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (w.nextNode()) {
      var n = w.currentNode;
      if (n.nodeType === 3) doText(n); else doAttrs(n);
    }
  }

  var observer = null, busy = false;
  function observe() {
    if (observer || !window.MutationObserver) return;
    observer = new MutationObserver(function (records) {
      if (busy || (lang === 'en' && !CLICK)) return;
      busy = true;
      records.forEach(function (r) {
        if (r.type === 'characterData') doText(r.target);
        else if (r.type === 'attributes') doAttrs(r.target);
        else r.addedNodes.forEach(walk);
      });
      busy = false;
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  function loadPack(code) {
    if (code === 'en' || I18N[code]) return Promise.resolve();
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = base + 'lang/' + code + '.js?v=' + (window.I18N_VERSION || '1');
      s.onload = s.onerror = function () { resolve(); };
      document.head.appendChild(s);
    });
  }
  function apply() {
    root.lang = lang === 'pt' ? 'pt-BR' : lang;
    busy = true;
    walk(document.body);
    busy = false;
    observe();
  }

  window.getSiteLang = function () { return lang; };
  window.setSiteLang = function (code) {
    if (!LANGS[code]) return;
    lang = code;
    try { localStorage.setItem('site_lang', code); } catch (e) {}
    loadPack(code).then(apply);
  };
  // For code that builds messages: t('English text') gives the translation (or the English)
  window.t = function (text) {
    var r = lang === 'en' ? null : translateString(text);
    if (r === null) return CLICK ? toClick(text) : text;
    return r;
  };

  function start() { loadPack(lang).then(apply); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
