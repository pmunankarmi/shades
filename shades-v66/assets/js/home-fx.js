/* Shades Beach, direction A: home page motion.
   The idea is in the name: pictures open like a beach shutter. The hero plays through Day, Stay and Member
   until a guest touches it, the day section's sky runs from morning to night as you scroll, the sun turning into the moon, and the page ends with
   the brand's suns opening the last picture. One rAF loop, native scroll, no library. */
(function () {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var rtl = document.documentElement.getAttribute('dir') === 'rtl';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var smooth = function (x) { return x * x * (3 - 2 * x); };
  var wide = window.matchMedia('(min-width:900px)');
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)');
  document.documentElement.classList.add('fx');

  /* ---- the reveal: the next picture opens through the brand's sun symbol (his call, 22 Dec 2026: the
     guideline's pattern, not lines). One layer holds the picture, laid exactly over the box; a soft front
     sweeps across from the reading side, the suns grow open behind it, then the gaps fill and the real image
     takes over. The masks are in home-fx.css; n only sets how many suns fit across. ---- */
  function shutter(box, im, n, done, o) {
    o = o || {};
    if (box._wipe) box._wipe();
    if (!im.complete || !im.naturalWidth) { done(); return; }
    var W = box.clientWidth, H = box.clientHeight, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    var bw = im.naturalWidth * s, bh = im.naturalHeight * s, ox = (W - bw) / 2, oy = (H - bh) / 2;
    var T = (o.dur || 720) + n * (o.step || 38) + 380, url = im.currentSrc || im.src, ended = false;
    var cell = Math.max(78, Math.round(W / Math.max(3, Math.round(n * 0.62))));
    var wrap = document.createElement('div'); wrap.className = 'fx-slats'; wrap.setAttribute('aria-hidden', 'true');
    var el = document.createElement('i');
    el.style.cssText = 'left:0;width:' + W + 'px;--fx-cell:' + cell + 'px;background-image:url("' + url + '");background-size:' + bw + 'px ' + bh + 'px;background-position:' + ox + 'px ' + oy + 'px;animation-duration:' + T + 'ms';
    wrap.appendChild(el);
    box.appendChild(wrap);
    function finish() {
      if (ended) return; ended = true; box._wipe = null;
      done();
      /* one frame later, so the real image has painted under the layer */
      requestAnimationFrame(function () { wrap.remove(); });
    }
    box._wipe = finish;
    el.addEventListener('animationend', finish);
    setTimeout(finish, T + 80);
  }
  function setOn(box, list, im) {
    box.classList.add('no-fade');
    list.forEach(function (x) { x.classList.toggle('is-on', x === im); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.remove('no-fade'); }); });
  }

  /* ---- the selector hero, when the page has one (the day hero in dial.js runs itself) ---- */
  var HERO = !$('#hero[data-selector]') ? null : (function () {
  var hero = $('#hero'), media = $('.hero-media', hero), shots = $$('img', media), copyBox = $('.hero-copy', hero), panel = $('.hero-panel', hero);
  var curtain = $('.curtain'), choose = $('#choose');
  var variants = JSON.parse(hero.getAttribute('data-hero-copy')), order = ['day', 'stay', 'member'], AUTO = 6000;
  var h1 = $('h1', copyBox), lead = $('.lead', copyBox), copyTab = 'day', copyTm;
  shots.forEach(function (im) { im.loading = 'eager'; });
  function linesHtml(lines) { return lines.map(function (x) { var d = document.createElement('i'); d.textContent = x; return '<span class="mask"><span>' + d.innerHTML + '</span></span>'; }).join(''); }
  function showCopy(tab, instant) {
    var v = variants[tab]; if (!v || tab === copyTab) return;
    copyTab = tab; clearTimeout(copyTm);
    function fill() {
      h1.classList.remove('is-out'); lead.classList.remove('is-out');
      h1.innerHTML = linesHtml(v.lines); lead.textContent = v.lead;
      void h1.offsetWidth;
      $$('.mask', h1).forEach(function (m, i) { m.firstChild.style.transitionDelay = (i * 70) + 'ms'; m.classList.add('is-in'); });
    }
    if (instant) { fill(); return; }
    h1.classList.add('is-out'); lead.classList.add('is-out');
    copyTm = setTimeout(fill, 340);
  }
  /* every tab keeps the same room, so nothing jumps when the hero changes */
  function lockHero() {
    h1.style.minHeight = lead.style.minHeight = panel.style.minHeight = '';
    var clone = copyBox.cloneNode(true), mh = 0, ml = 0;
    clone.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;width:' + copyBox.offsetWidth + 'px';
    copyBox.parentNode.appendChild(clone);
    var ch = $('h1', clone), cl = $('.lead', clone);
    order.forEach(function (k) { ch.innerHTML = linesHtml(variants[k].lines); cl.textContent = variants[k].lead; mh = Math.max(mh, ch.offsetHeight); ml = Math.max(ml, cl.offsetHeight); });
    clone.remove();
    h1.style.minHeight = mh + 'px'; lead.style.minHeight = ml + 'px';
    var panes = $$('[data-panel]', hero), open = panes.filter(function (p) { return !p.hidden; })[0], mp = 0;
    panes.forEach(function (p) { panes.forEach(function (q) { q.hidden = q !== p; }); mp = Math.max(mp, panel.offsetHeight); });
    panes.forEach(function (q) { q.hidden = q !== open; });
    panel.style.minHeight = mp + 'px';
    curtain.style.setProperty('--stick', Math.min(0, window.innerHeight - hero.offsetHeight) + 'px');
  }

  /* the opening: shutters part on the first picture */
  (function () {
    var first = shots.filter(function (x) { return x.classList.contains('is-on'); })[0]; if (!first) return;
    first.style.opacity = '0'; first.style.transition = 'none';
    var played = false;
    function play() {
      if (played) return; played = true;
      shutter(media, first, count(media), function () { first.style.opacity = ''; first.style.transition = ''; }, { dur: 860, step: 46 });
    }
    if (first.complete && first.naturalWidth) play();
    else { first.addEventListener('load', play); setTimeout(function () { if (!played) { played = true; first.style.opacity = ''; first.style.transition = ''; } }, 2200); }
  })();
  function count(box) { return clamp(Math.round(box.clientWidth / 110), 6, 14); }

  /* the hero plays through the tabs until a guest touches it */
  var autoTm, touched = /[?&]shade=/.test(location.search), held = false, heroSeen = true;
  function tabNow() { var b = $('[data-hero-tabs] [aria-selected="true"]', hero); return b ? b.getAttribute('data-tab') : 'day'; }
  function autoSync() {
    clearTimeout(autoTm);
    var run = !touched && !held && heroSeen && !document.hidden;
    hero.classList.toggle('is-auto', run);
    if (run) autoTm = setTimeout(function () {
      window.SHADES_HERO_TAB(order[(order.indexOf(tabNow()) + 1) % order.length], true);
      hero.classList.remove('is-auto'); void hero.offsetWidth; autoSync();
    }, AUTO);
  }
  function touch() { touched = true; autoSync(); }
  panel.addEventListener('pointerdown', touch); panel.addEventListener('focusin', touch);
  hero.addEventListener('click', function (e) { if (e.target.closest('button,a')) touch(); });
  if (fine.matches) {
    panel.addEventListener('pointerenter', function () { held = true; autoSync(); });
    panel.addEventListener('pointerleave', function () { held = false; autoSync(); });
  }
  document.addEventListener('visibilitychange', autoSync);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { heroSeen = es[0].intersectionRatio > 0.45; autoSync(); }, { threshold: [0, 0.45, 1] }).observe(hero);

  /* pointer depth on a desktop */
  var pTarget = [0, 0], pNow = [0, 0];
  if (fine.matches) {
    hero.addEventListener('pointermove', function (e) { pTarget = [(e.clientX / window.innerWidth - 0.5), (e.clientY / window.innerHeight - 0.5)]; }, { passive: true });
    hero.addEventListener('pointerleave', function () { pTarget = [0, 0]; });
  }
  var heroIn = $('.hero-in', hero), covered = false;
  function heroFrame(now) {
    var vh = window.innerHeight, cover = clamp((vh - choose.getBoundingClientRect().top - 40) / (vh - 40), 0, 1);
    if (cover >= 1) { if (!covered) { covered = true; hero.style.visibility = 'hidden'; document.body.classList.remove('in-hero'); } return; }
    if (covered) { covered = false; hero.style.visibility = ''; }
    pNow[0] += (pTarget[0] - pNow[0]) * 0.07; pNow[1] += (pTarget[1] - pNow[1]) * 0.07;
    media.style.transform = 'translate3d(' + (pNow[0] * -30).toFixed(1) + 'px,' + (pNow[1] * -20).toFixed(1) + 'px,0) scale(' + (1.075 + 0.02 * Math.sin(now / 5200) + cover * 0.09).toFixed(4) + ')';
    copyBox.style.transform = 'translate3d(' + (pNow[0] * 16).toFixed(1) + 'px,' + (pNow[1] * 10).toFixed(1) + 'px,0)';
    heroIn.style.transform = 'translate3d(0,' + (cover * -64).toFixed(1) + 'px,0)';
    heroIn.style.opacity = (1 - clamp(cover * 1.5, 0, 1)).toFixed(3);
    hero.style.setProperty('--cover', cover.toFixed(3));
    document.body.classList.toggle('in-hero', cover < 0.5);
  }
  window.SHADES_HDR_AT = function () { return hero.offsetHeight - 110; };
  return {
    frame: heroFrame, lock: lockHero, show: showCopy, tabNow: tabNow, auto: autoSync, curtain: curtain,
    media: function (key) {
      var next = shots.filter(function (x) { return x.getAttribute('data-media') === key; })[0];
      if (!next || next.classList.contains('is-on') || media._to === next) return;
      media._to = next;
      shutter(media, next, count(media), function () { media._to = null; setOn(media, shots, next); });
    },
    state: function () { return { tab: tabNow(), copy: copyTab, auto: hero.classList.contains('is-auto'), touched: touched }; }
  };
  })();

  /* ---- four cards: each opens as it arrives. They stay still under the mouse (his call, 14 Dec 2026) ---- */
  var cards = $$('.pgrid .pcard');
  cards.forEach(function (c) {
    var im = $('img', c); im.loading = 'eager';
    c._t = [0, 0]; c._n = [0, 0];
  });
  function openCard(c, i) {
    if (c._opened) return; c._opened = true;
    var im = $('img', c);
    function go() { setTimeout(function () { shutter(c, im, 6, function () { c.classList.add('is-open'); setTimeout(function () { c.classList.add('is-live'); }, 500); }, { dur: 640, step: 42 }); }, i % 3 * 90); }
    if (im.complete && im.naturalWidth) go(); else { im.addEventListener('load', go); im.addEventListener('error', function () { c.classList.add('is-open'); }); }
  }
  if ('IntersectionObserver' in window) {
    var cardIo = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { openCard(en.target, cards.indexOf(en.target)); cardIo.unobserve(en.target); } }); }, { threshold: 0.18 });
    cards.forEach(function (c) { cardIo.observe(c); });
  } else cards.forEach(function (c) { c.classList.add('is-open'); });
  function cardsFrame(vh) {
    cards.forEach(function (c) {
      var r = c.getBoundingClientRect(); if (r.bottom < -40 || r.top > vh + 40) return;
      c._n[0] += (c._t[0] - c._n[0]) * 0.1; c._n[1] += (c._t[1] - c._n[1]) * 0.1;
      c.style.setProperty('--py', (((r.top + r.height / 2 - vh / 2) / vh) * -28).toFixed(1) + 'px');
      c.style.setProperty('--ix', (c._n[0] * -22).toFixed(1) + 'px'); c.style.setProperty('--iy', (c._n[1] * -16).toFixed(1) + 'px');
      c.style.setProperty('--ry', (c._n[0] * 7).toFixed(2)); c.style.setProperty('--rx', (c._n[1] * -6).toFixed(2));
    });
  }

  /* ---- a day at Shades: scroll carries the sky from morning to night, and the sun crosses it and becomes the moon ---- */
  var jr = $('#journey'), jstrip = $('.jstrip', jr), jc = $$('.jcard', jr), jclock = $('[data-jclock]', jr), jsky = $('.jsky', jr), jsun = $('.jsun', jr), jplate = $$('.jplate', jr), jplates = $('.jplates', jr), jday = $('.jsun-day', jr), jlow = $('.jsun-low', jr), jmoon = $('.jsun-moon', jr), jhd = $('.display', jr), jPinned = false, jNow = 0, jGeo = null, jPainted = -1, jDark = false;
  function hex(h) { return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  /* moment, and the colours of that moment's sky photo: its top and its horizon */
  var SKY = [
    [0, '93B8DC', 'C8DAEA'],
    [1, '47A1E5', '9ED4FE'],
    [1.55, '789CC3', 'B8D3E7'],
    [2, 'BA7C49', 'F5B886'],
    [2.55, '854646', 'D1725B'],
    [3, '121E4E', '50538E'],
    [4, '081021', '162237']
  ].map(function (r) { return [r[0]].concat(r.slice(1).map(hex)); });
  /* how high the sun stands at 09:00, 13:00, 17:30 and as it goes down behind the pictures */
  var SUN_H = [0.14, 1, 0.42, -0.38], SUN_SET = 2.75, MOON_UP = 2.7, MOON_H = 0.8;
  function mixC(a, b, f) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * f); }); }
  function rgb(c) { return 'rgb(' + c.join(',') + ')'; }
  function lum(c) { var l = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; }
  function sunHeight(p) {
    if (p >= SUN_SET) return SUN_H[3];
    var q = p < 2 ? p : 2 + (p - 2) / (SUN_SET - 2), i = Math.min(2, Math.floor(q)), t = q - i, a = SUN_H[Math.max(0, i - 1)], b = SUN_H[i], c = SUN_H[i + 1], d = SUN_H[Math.min(3, i + 2)];
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  }
  function moonHeight(p) { var t = clamp((p - MOON_UP) / (4 - MOON_UP), 0, 1); return SUN_H[3] + (MOON_H - SUN_H[3]) * (1 - (1 - t) * (1 - t)); }
  var jmins = jc.map(function (c) { var m = $('.jt', c).textContent.split(':'); return +m[0] * 60 + +m[1]; });
  jc.forEach(function (c) { $('img', c).loading = 'eager'; });
  /* the sun keeps to the open sky beside the headline and the clock, so the moon never sits behind white text */
  function jMeasure() {
    if (!jsky.offsetWidth) return;
    var d = jsun.offsetWidth, r = d / 2, gap = 18, dir = rtl ? -1 : 1, rg = document.createRange(), s, t, k, st;
    rg.selectNodeContents(jhd);
    function read() { s = jsky.getBoundingClientRect(); t = rg.getBoundingClientRect(); k = jclock.getBoundingClientRect(); st = jstrip.getBoundingClientRect(); }
    function band() { return rtl ? t.left - k.right : k.left - t.right; }
    /* the clock keeps the width of its widest time, or the row would wrap and jump as the digits change */
    var now = jclock.textContent, widest = 0;
    jclock.style.minWidth = '';
    ['09:00', '18:00', '19:50', '20:00', '20:50', '20:55', '23:00'].forEach(function (v) { jclock.textContent = v; widest = Math.max(widest, jclock.getBoundingClientRect().width); });
    jclock.textContent = now; jclock.style.minWidth = Math.ceil(widest + 2) + 'px';
    jr.classList.remove('j-stack'); read();
    /* no room beside the headline: the clock takes its own row, and the sun has the side of the page */
    if (k.top < t.bottom && band() < d * 2 + gap * 2) { jr.classList.add('j-stack'); read(); }
    var inRow = k.top < t.bottom, low = st.top - s.top;
    var hdr = jPinned ? parseFloat(getComputedStyle($('.jstick', jr)).paddingTop) || 0 : 0;
    var high = Math.max(r, Math.min(jPinned ? hdr + r + 8 : t.top - s.top, low - d));
    var edge = rtl ? r + 14 : s.width - r - 14;
    var after = function (v) { return v + dir * (r + gap) - s.left; }, x0, x1, xm;
    if (inRow) { x0 = after(rtl ? t.left : t.right); x1 = (rtl ? k.right : k.left) - dir * (r + gap) - s.left; xm = x0 + (x1 - x0) / 4; }
    else {
      xm = after(rtl ? t.left : t.right); if ((xm - edge) * dir > 0) xm = edge;
      x0 = after(rtl ? k.left : k.right); if ((x0 - xm) * dir > 0) x0 = xm;
      x1 = edge;
    }
    jGeo = { x0: x0, xm: xm, x1: x1, low: low, high: high, ty: clamp(((t.top + k.bottom) / 2 - s.top) / (s.height * 0.72), 0, 1) };
    jPainted = -1;
  }
  function jLayout() {
    jPinned = wide.matches && window.innerHeight >= 640;
    jr.classList.toggle('is-pinned', jPinned);
    if (!jPinned) jc.forEach(function (c) { c.style.flexGrow = ''; c.style.removeProperty('--a'); });
    jMeasure(); skyPaint();
  }
  function skyPaint() {
    if (!jGeo || jNow === jPainted) return;
    jPainted = jNow;
    var p = jNow, k = 0; while (k < SKY.length - 2 && p > SKY[k + 1][0]) k++;
    var A = SKY[k], B = SKY[k + 1], f = clamp((p - A[0]) / (B[0] - A[0]), 0, 1), st = jsky.style;
    var top = mixC(A[1], B[1], f), bot = mixC(A[2], B[2], f);
    st.setProperty('--s1', rgb(top)); st.setProperty('--s2', rgb(bot));
    jplate.forEach(function (im, i) {
      var o = i === k ? 1 : i === k + 1 ? f : 0;
      im.style.opacity = o; im.style.visibility = o ? 'visible' : 'hidden';
    });
    jplates.style.setProperty('--dr', ((0.5 - p / 4) * 3).toFixed(2) + '%');
    /* the white sun warms as it sinks and sets behind the pictures, then the moon comes up from behind them */
    var warm = smooth(clamp((p - 1.45) / 0.6, 0, 1)), set = smooth(clamp((p - 2.45) / 0.33, 0, 1)), isMoon = p >= MOON_UP;
    jday.style.opacity = (1 - warm).toFixed(3); jlow.style.opacity = (warm * (1 - set)).toFixed(3);
    jmoon.style.opacity = smooth(clamp((p - MOON_UP) / 0.25, 0, 1)).toFixed(3);
    st.setProperty('--sx', (p < 1 ? jGeo.x0 + (jGeo.xm - jGeo.x0) * p : jGeo.xm + (jGeo.x1 - jGeo.xm) * ((p - 1) / 3)).toFixed(1) + 'px');
    st.setProperty('--sy', (jGeo.low - (jGeo.low - jGeo.high) * (isMoon ? moonHeight(p) : sunHeight(p))).toFixed(1) + 'px');
    jDark = p >= 2.2;
    /* by day the words are the brand's darkest gray, so the sky behind them is a little lighter at noon and at golden hour;
       at nightfall that light goes, the shade comes and the words turn white, all in the same breath */
    var fall = smooth(clamp((p - 2.17) / 0.06, 0, 1));
    st.setProperty('--lift', ((p < 1 ? 0.26 * smooth(clamp(p, 0, 1)) : 0.26 + 0.08 * smooth(clamp((p - 1) / 0.9, 0, 1))) * (1 - fall)).toFixed(3));
    st.setProperty('--veil', (0.3 * fall * (1 - smooth(clamp((p - 2.6) / 0.4, 0, 1)))).toFixed(3));
  }
  function jFrame(vh) {
    var r = jr.getBoundingClientRect(); if (r.bottom < -60 || r.top > vh + 60) return;
    var last = jc.length - 1, target = 0;
    if (jPinned) {
      var x = clamp(-r.top / Math.max(1, r.height - vh), 0, 1) * last, i = Math.min(last - 1, Math.floor(x));
      target = i + smooth(x - i);
    } else {
      var max = jstrip.scrollWidth - jstrip.clientWidth;
      target = max > 2 ? (Math.abs(jstrip.scrollLeft) / max) * last : clamp((vh - r.top) / (vh + r.height), 0, 1) * last;
    }
    jNow += (target - jNow) * 0.13; if (Math.abs(target - jNow) < 0.001) jNow = target;
    var a = Math.min(last - 1, Math.floor(jNow)), f = jNow - a;
    skyPaint();
    jr.classList.toggle('is-night', jDark);
    var mins = Math.round((jmins[a] + (jmins[a + 1] - jmins[a]) * f) / 5) * 5;
    jclock.textContent = String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
    jc.forEach(function (c, k) {
      var close = clamp(1 - Math.abs(jNow - k), 0, 1);
      if (jPinned) { c.style.flexGrow = (1 + 1.75 * close).toFixed(3); c.style.setProperty('--a', clamp((close - 0.62) / 0.38, 0, 1).toFixed(3)); }
      else { var o = clamp(k - jNow, -1, 1); c.style.setProperty('--o', o.toFixed(3)); c.style.setProperty('--oa', Math.abs(o).toFixed(3)); }
    });
  }

  /* facilities are now plain photo cards (pages_home.facilities): nothing to run here */

  /* ---- stay: two doors swing flat as they arrive ---- */
  var split = $('#stay .split'), splitPanels = split ? $$('.split-panel', split) : [];
  function stayFrame(vh) {
    if (!split) return;
    var r = split.getBoundingClientRect(); if (r.bottom < -40 || r.top > vh + 40) return;
    split.style.setProperty('--door', (1 - smooth(clamp((vh - r.top) / (vh * 0.68), 0, 1))).toFixed(3));
    splitPanels.forEach(function (p) { var b = p.getBoundingClientRect(); p.style.setProperty('--py', (((b.top + b.height / 2 - vh / 2) / vh) * -34).toFixed(1) + 'px'); });
  }

  /* ---- members: the photo drifts slower than the page ---- */
  var mem = $('.member-bg'), memImg = mem && $('img', mem);
  function memFrame(vh) {
    if (!memImg) return;
    var r = mem.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
    memImg.style.setProperty('--py', (((r.top + r.height / 2 - vh / 2) / vh) * -60).toFixed(1) + 'px');
  }

  /* ---- gallery: the tiles pass at two speeds ---- */
  var mosaic = $('#gallery .mosaic');
  function galFrame(vh) {
    if (!mosaic) return;
    var r = mosaic.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
    mosaic.style.setProperty('--g', clamp((r.top + r.height / 2 - vh / 2) / (vh / 2), -1, 1).toFixed(3));
  }

  /* ---- the last picture: scrolling opens the shutters ---- */
  var cta = $('#book');
  function ctaFrame(vh) {
    var r = cta.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
    var open = smooth(clamp((vh - r.top - 60) / (Math.min(r.height, vh) * 0.86), 0, 1));
    cta.style.setProperty('--open', open.toFixed(3));
    /* the same suns open the last picture, driven by the scroll: front, then suns, then the gaps */
    /* same overlapping curves as the fxSun keyframes: suns from the first moment, no stop before the fill */
    var out = function (x) { return 1 - (1 - x) * (1 - x); };
    cta.style.setProperty('--fx-s', out(clamp(open / 0.5, 0, 1)).toFixed(3));
    cta.style.setProperty('--fx-r', (out(clamp(open / 0.66, 0, 1)) * 1.04).toFixed(3));
    cta.style.setProperty('--fx-f', smooth(clamp((open - 0.30) / 0.70, 0, 1)).toFixed(3));
    cta.classList.toggle('is-open', open > 0.995);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var vh = window.innerHeight;
    if (HERO) HERO.frame(now); cardsFrame(vh); jFrame(vh); stayFrame(vh); memFrame(vh); galFrame(vh); ctaFrame(vh);
  }

  window.SHADES_FX = {
    media: function (key) { if (HERO) HERO.media(key); },
    copy: function (tab) { if (HERO) HERO.show(tab); },
    fac: function (im, list) {
      if (!im || im.classList.contains('is-on') || facMedia._to === im) return;
      facMedia._to = im;
      shutter(facMedia, im, clamp(Math.round(facMedia.clientWidth / 90), 5, 9), function () { facMedia._to = null; setOn(facMedia, list, im); }, { dur: 560, step: 30 });
      facCap.classList.remove('is-new'); void facCap.offsetWidth; facCap.classList.add('is-new');
    },
    state: function () { var h = HERO ? HERO.state() : {}; return { tab: h.tab, copy: h.copy, auto: h.auto, touched: h.touched, j: jNow, pinned: jPinned, slats: $$('.fx-slats').length }; }
  };

  if (HERO) { HERO.show(HERO.tabNow(), true); HERO.curtain.classList.add('is-live'); }
  function layout() { if (HERO) HERO.lock(); jLayout(); }
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(layout, 120); });
  layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  window.addEventListener('load', layout);
  if (HERO) HERO.auto();
  requestAnimationFrame(frame);
})();
