/* Star checklist for the "save file" window (all three SM64 pages).
 * Reads one file of the 512-byte save and shows which stars it has in each course,
 * its best coin score, and which cap switches and keys it has.
 *
 * Save layout (per file, 56 bytes, a backup copy follows): flags u32 at +8,
 * courseStars[25] at +12 (bits 0-6 = stars), courseCoinScores[15] at +37,
 * signature "DA" at +52. The castle's own stars live in flags bits 24-28.
 */
var STAR_COURSES = [
  'Bob-omb Battlefield', "Whomp's Fortress", 'Jolly Roger Bay', 'Cool, Cool Mountain', "Big Boo's Haunt",
  'Hazy Maze Cave', 'Lethal Lava Land', 'Shifting Sand Land', 'Dire, Dire Docks', "Snowman's Land",
  'Wet-Dry World', 'Tall, Tall Mountain', 'Tiny-Huge Island', 'Tick Tock Clock', 'Rainbow Ride'
];
// Bonus areas: [course slot, name, how many stars]
var STAR_BONUS = [
  [15, 'Bowser in the Dark World', 1], [16, 'Bowser in the Fire Sea', 1], [17, 'Bowser in the Sky', 1],
  [18, "Princess's Secret Slide", 2], [19, 'Cavern of the Metal Cap', 1], [20, 'Tower of the Wing Cap', 1],
  [21, 'Vanish Cap under the Moat', 1], [22, 'Wing Mario over the Rainbow', 1], [23, 'Secret Aquarium', 1]
];

function readStarFile(data, fileIndex) {
  var bytes;
  try { var bin = atob(data); bytes = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); }
  catch (e) { return null; }
  if (bytes.length !== 512) return null;
  for (var copy = 0; copy < 2; copy++) {
    var o = fileIndex * 112 + copy * 56;
    var le = bytes[o + 52] === 0x41 && bytes[o + 53] === 0x44;
    var be = bytes[o + 52] === 0x44 && bytes[o + 53] === 0x41;
    if (!le && !be) continue;
    var flags = le ? (bytes[o + 8] | bytes[o + 9] << 8 | bytes[o + 10] << 16 | bytes[o + 11] << 24) >>> 0
                   : (bytes[o + 8] << 24 | bytes[o + 9] << 16 | bytes[o + 10] << 8 | bytes[o + 11]) >>> 0;
    if (!(flags & 1)) return null;
    var stars = [], coins = [];
    for (var c = 0; c < 25; c++) stars.push(bytes[o + 12 + c] & 0x7f);
    for (var k = 0; k < 15; k++) coins.push(bytes[o + 37 + k]);
    return { flags: flags, stars: stars, coins: coins };
  }
  return null;
}

function starRow(name, bits, count, extra) {
  var got = 0, icons = '';
  for (var i = 0; i < count; i++) {
    var on = !!(bits & (1 << i));
    if (on) got++;
    icons += '<span class="sc-star' + (on ? ' on' : '') + '" title="Star ' + (i + 1) + (count === 7 && i === 6 ? ' (100 coins)' : '') +
      (on ? ': collected' : ': not yet') + '">' + (on ? '★' : '☆') + '</span>';
  }
  var li = document.createElement('li');
  li.className = 'sc-row' + (got === count ? ' done' : '');
  li.innerHTML = '<span class="sc-name"></span><span class="sc-stars">' + icons + '</span>' +
    '<span class="sc-extra">' + (extra || '') + '</span>';
  li.querySelector('.sc-name').textContent = name;
  return { el: li, got: got };
}

function renderStarChecklist(data, fileIndex, box) {
  box.innerHTML = '';
  var file = readStarFile(data, fileIndex);
  if (!file) { box.innerHTML = '<p class="save-small">This file hasn\'t been started yet.</p>'; return; }
  var total = 0;
  var head = document.createElement('div');
  head.className = 'sc-head';
  box.appendChild(head);

  var main = document.createElement('ul');
  main.className = 'sc-list';
  STAR_COURSES.forEach(function(name, c) {
    var coins = file.coins[c];
    var r = starRow((c + 1) + '. ' + name, file.stars[c], 7, coins ? '<span class="sc-coin" title="Best coin score">●</span>' + coins : '');
    total += r.got;
    main.appendChild(r.el);
  });
  var mainTitle = document.createElement('h4');
  mainTitle.className = 'sc-group';
  mainTitle.textContent = 'Courses';
  box.appendChild(mainTitle);
  box.appendChild(main);

  var bonus = document.createElement('ul');
  bonus.className = 'sc-list';
  STAR_BONUS.forEach(function(b) {
    var r = starRow(b[1], file.stars[b[0]], b[2]);
    total += r.got;
    bonus.appendChild(r.el);
  });
  var castle = starRow('Castle secrets (Toad and MIPS)', (file.flags >>> 24) & 0x1f, 5);
  total += castle.got;
  bonus.appendChild(castle.el);
  var bonusTitle = document.createElement('h4');
  bonusTitle.className = 'sc-group';
  bonusTitle.textContent = 'Bowser & secret stars';
  box.appendChild(bonusTitle);
  box.appendChild(bonus);

  // Cap switches and keys
  var items = [[1 << 1, 'Wing cap'], [1 << 2, 'Metal cap'], [1 << 3, 'Vanish cap'],
               [(1 << 4) | (1 << 6), 'Basement key'], [(1 << 5) | (1 << 7), 'Upstairs key']];
  var have = document.createElement('div');
  have.className = 'sc-items';
  items.forEach(function(it) {
    var on = !!(file.flags & it[0]);
    var chip = document.createElement('span');
    chip.className = 'sc-item' + (on ? ' on' : '');
    chip.textContent = (on ? '✓ ' : '') + it[1];
    have.appendChild(chip);
  });
  box.appendChild(have);

  head.innerHTML = '<span class="sc-file">Mario ' + 'ABCD'[fileIndex] + '</span><span class="sc-total">' + total + ' / 120 ★</span>' +
    '<span class="sc-bar"><span style="width:' + (total / 120 * 100).toFixed(1) + '%"></span></span>';
}

// The checklist is a view inside the save window, like the QR code view
function showStarChecklist(fileIndex) {
  var view = document.getElementById('save-stars-view');
  if (!view) return;
  var modal = document.getElementById('save-modal');
  var show = fileIndex !== null && fileIndex !== undefined;
  if (show) {
    var qr = document.getElementById('save-qr-view');
    if (qr && !qr.hidden && typeof showSaveQr === 'function') showSaveQr(false);
    renderStarChecklist(currentSaveData(), fileIndex, document.getElementById('save-stars-list'));
  }
  view.hidden = !show;
  modal.querySelector('.modal-content').classList.toggle('showing-stars', show);
  if (show) view.scrollTop = 0;
}

// Makes the file chips (A-D) open the checklist
function makeFileChipsOpenStars() {
  var chips = document.querySelectorAll('#save-current .save-file');
  Array.prototype.forEach.call(chips, function(chip, i) {
    if (chip.classList.contains('empty')) return;
    chip.setAttribute('role', 'button');
    chip.tabIndex = 0;
    chip.title = 'See which stars this file has';
    chip.classList.add('clickable');
    if (!chip.querySelector('.save-file-more')) chip.insertAdjacentHTML('beforeend', '<span class="save-file-more">stars ›</span>');
    chip.onclick = function() { showStarChecklist(i); };
    chip.onkeydown = function(e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showStarChecklist(i); } };
  });
}

document.addEventListener('DOMContentLoaded', function() {
  var back = document.getElementById('save-stars-back');
  if (back) back.addEventListener('click', function() { showStarChecklist(null); });
});
