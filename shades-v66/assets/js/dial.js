/* Shades Beach, the day hero.
   A real time-lapse of the club plays by itself from 09:00 to midnight, then starts again: the sun crosses
   the sky and sets into the sea, the moon comes up, and the people on the deck move with it. The hero is one
   screen and the page scrolls past it. A sideways swipe on the sky moves the day by hand. The film is a frame
   sequence on a canvas, so scrubbing never waits on a video seek. The accent colour, headline and bookable access all follow the hour. */
(function () {
  'use strict';
  var root = document.querySelector('[data-dial]'); if (!root) return;
  var S = window.SHADES || {};
  var cfg = JSON.parse(root.getAttribute('data-dial'));
  var $ = function (s) { return root.querySelector(s); }, $$ = function (s) { return [].slice.call(root.querySelectorAll(s)); };
  var scenes = $$('.scene'), sun = $('.dial-sun'), inner = $('.dial-in');
  var stage = $('.dial-scenes'), glow = $('.dial-glow');
  var bSun = $('.sky-sun'), bDay = $('.sky-day'), bLow = $('.sky-low'), bMoon = $('.sky-moon');
  var chips = $$('[data-stop]'), nowBtn = $('[data-now]');
  var clock = $('[data-clock]'), titleWrap = $('.dial-title'), title = $('[data-title]');
  var cta = $('[data-offer-cta]'), alt = $('[data-offer-alt]');
  var MIN = cfg.min, MAX = cfg.max, SPAN = MAX - MIN;
  var stops = cfg.stops.map(function (s) { var c = s.acc.replace('#', ''); s.rgb = [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; return s; });
  var cur = MIN, target = MIN, vel = 0, dragging = false, tween = null, lastStop = -1, lastOffer = null, G = null, touchedFlag = false, swapT, inView = true, raf = null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (location.protocol === 'file:') root.classList.add('no-skymask');
  var portrait = window.matchMedia('(max-aspect-ratio: 1/1)').matches;
  /* the sun rises before the film starts and touches the sea just after seven */
  var RISE = 6, SET = 19.2, MOON = 19.5;

  function clamp(h) { return Math.min(MAX, Math.max(MIN, h)); }
  function clamp01(v) { return Math.min(1, Math.max(0, v)); }
  function fmt(h) { var m = Math.round(h * 60 / 5) * 5, hh = Math.floor(m / 60) % 24, mm = m % 60; return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); }

  /* the sky follows the film, not the language: the sea and the sunset are on the same side in both */
  function geom() {
    var W = root.offsetWidth, H = root.offsetHeight, sk = cfg.sky[portrait ? 'p' : 'l'];
    var k = Math.max(W / sk.w, H / sk.h), ox = (W - sk.w * k) / 2, oy = (H - sk.h * k) / 2;
    /* the sun and the moon pass below the hanging logo, never behind it */
    var hdr = document.querySelector('.hdr'), lg = document.querySelector('.hdr .lg-photo'), low = hdr ? hdr.offsetHeight : 64;
    if (lg) low = Math.max(low, lg.parentNode.offsetTop + lg.offsetTop + lg.offsetHeight);
    var top = Math.max(H * 0.15, low + 64);
    G = { W: W, H: H, hz: oy + sk.hz * sk.h * k, sx: Math.min(W * 0.92, Math.max(W * 0.4, ox + sk.sx * sk.w * k)), top: top };
    root.style.setProperty('--hz', G.hz.toFixed(1) + 'px');
  }
  function sunAt(h) {
    var e = Math.sin(Math.PI * (h - RISE) / (SET - RISE)), x0 = G.W * 0.1;
    return { x: x0 + (G.sx - x0) * (h - 9) / (SET - 9), y: G.hz - e * (G.hz - G.top), e: e };
  }
  function moonAt(h) {
    var t = clamp01((h - MOON) / (MAX - MOON));
    return { x: G.W * (0.3 + 0.22 * t), y: G.top + (G.hz - G.top) * (0.42 - 0.34 * t), a: clamp01((h - MOON) / 1.1) };
  }

  /* ---- the film: a coarse-to-fine frame sequence, so the whole day can be scrubbed straight away.
     Between two frames it blends them, so the people walk instead of jumping ---- */
  var film = (function () {
    var cv = $('.dial-film'); if (!cv || !cfg.film || reduce) return null;
    var set = portrait ? 'p' : 'l';
    var n = cfg.film.n, imgs = new Array(n), ctx = cv.getContext('2d', { alpha: false }), drawn = -1, want = 0, started = false, loaded = 0;
    var conn = navigator.connection || {}, finest = conn.saveData ? 6 : 1;
    function url(i) { return cfg.film.base + set + '/' + String(i).padStart(4, '0') + '.webp'; }
    function frameOf(h) {
      var st = cfg.film.stops, seg = st.length - 1;
      if (h >= st[seg]) return n - 1;
      for (var i = 0; i < seg; i++) if (h < st[i + 1]) return (i + Math.max(0, (h - st[i]) / (st[i + 1] - st[i]))) / seg * (n - 1);
      return n - 1;
    }
    function nearest(i) { for (var d = 0; d < n; d++) { if (imgs[i - d]) return i - d; if (imgs[i + d]) return i + d; } return -1; }
    function size() {
      var r = Math.min(window.devicePixelRatio || 1, 1.5), w = Math.min(1920, Math.round(root.offsetWidth * r)), h = Math.round(w * root.offsetHeight / root.offsetWidth);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; drawn = -1; }
    }
    function paint(im, a) {
      var iw = im.naturalWidth, ih = im.naturalHeight, k = Math.max(cv.width / iw, cv.height / ih), sw = cv.width / k, sh = cv.height / k;
      ctx.globalAlpha = a; ctx.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, cv.width, cv.height);
    }
    function draw(fi) {
      want = fi;
      var i0 = Math.floor(fi), i1 = Math.min(n - 1, i0 + 1), f = fi - i0;
      if (imgs[i0] && imgs[i1] && f > 0.03 && f < 0.97) {
        var key = i0 + Math.round(f * 40) / 40; if (key === drawn) return;
        paint(imgs[i0], 1); paint(imgs[i1], f); ctx.globalAlpha = 1; drawn = key;
      } else {
        var g = nearest(Math.round(fi)); if (g < 0 || g === drawn) return;
        paint(imgs[g], 1); drawn = g;
      }
      if (!started) { started = true; root.classList.add('has-film'); }
    }
    /* once the day stops, show one clean frame: a blend of two frames at rest reads as a double image */
    function settle() { var g = nearest(Math.round(want)); if (g >= 0 && g !== drawn) { paint(imgs[g], 1); drawn = g; } }
    var order = [], seen = {};
    [24, 12, 6, 3, 1].forEach(function (st) { if (st < finest) return; for (var i = 0; i < n; i += st) if (!seen[i]) { seen[i] = 1; order.push(i); } });
    if (!seen[n - 1]) order.push(n - 1);
    var next = 0;
    function pump() {
      if (next >= order.length) return;
      var i = order[next++], im = new Image();
      im.decoding = 'async';
      im.onload = function () {
        imgs[i] = im; loaded++;
        if (drawn < 0 || Math.abs(i - want) < Math.abs(drawn - want) || Math.abs(i - want) < 1.5) { drawn = -1; draw(want); }
        pump();
      };
      im.onerror = pump;
      im.src = url(i);
    }
    size();
    for (var c = 0; c < 6; c++) pump();
    return { frameOf: frameOf, draw: draw, settle: settle, size: size, stats: function () { return { loaded: loaded, total: order.length, set: set, drawn: drawn }; } };
  })();

  /* ---- the headline changes letter by letter; joined-up writing (Arabic, the script font) moves by word so the letters stay joined ---- */
  var joined = (window.SHADES_DATA || {}).dir === 'rtl' || document.documentElement.classList.contains('gf');
  function letters(txt) {
    var n = 0;
    return txt.split(' ').map(function (w) {
      var parts = joined ? [w] : Array.from(w);
      return '<span class="w">' + parts.map(function (c) { return '<i class="ch" style="--i:' + (n++) + '">' + c.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</i>'; }).join('') + '</span>';
    }).join(' ');
  }
  function setTitle(txt) { title.innerHTML = letters(txt); title.setAttribute('aria-label', txt); }
  function swapTitle(txt) {
    if (title.getAttribute('aria-label') === txt) return;
    if (reduce) { setTitle(txt); return; }
    titleWrap.classList.add('is-swap'); clearTimeout(swapT);
    swapT = setTimeout(function () {
      /* a longer headline takes a second line on small screens: the clock above it glides to its new place */
      var was = clock.getBoundingClientRect().top;
      setTitle(txt);
      var by = was - clock.getBoundingClientRect().top;
      if (Math.abs(by) > 1 && clock.animate) clock.animate([{ transform: 'translateY(' + by + 'px)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' });
      void title.offsetWidth;
      titleWrap.classList.remove('is-swap');
    }, 240);
  }

  function place(el, x, y, extra) { el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)' + (extra || ''); }
  var movedAt = 0, settled = true;
  function render() {
    var h = cur, s = sunAt(h), m = moonAt(h);
    movedAt = performance.now(); settled = false;
    /* the sun warms as it gets low, then sinks behind the sea line; the moon fades up once it is dark */
    var up = h < SET + 0.35, warm = clamp01((h - 15.6) / 2.6);
    bSun.style.visibility = up ? 'visible' : 'hidden';
    if (up) { place(bSun, s.x, s.y, ' scale(' + (1 + warm * 0.22).toFixed(3) + ')'); bDay.style.opacity = (1 - warm).toFixed(3); bLow.style.opacity = warm.toFixed(3); }
    if (glow) { var ga = clamp01(s.e * 3) * (0.55 + warm * 0.25); glow.style.opacity = ga.toFixed(3); if (ga > 0) place(glow, s.x, s.y); }
    bMoon.style.visibility = m.a > 0 ? 'visible' : 'hidden';
    if (m.a > 0) { place(bMoon, m.x, m.y); bMoon.style.opacity = m.a.toFixed(3); }
    var at = up ? s : m;
    sun.style.transform = 'translate(' + at.x + 'px,' + Math.min(at.y, G.hz) + 'px)';
    var i = 0; while (i < stops.length - 1 && h >= stops[i + 1].h) i++;
    var a = stops[i], b = stops[Math.min(i + 1, stops.length - 1)];
    var loc = (b === a || h <= a.h) ? 0 : Math.min(1, (h - a.h) / (b.h - a.h));
    if (film) film.draw(film.frameOf(h));
    if (!root.classList.contains('has-film')) for (var k = 0; k < scenes.length; k++) { var op = k === i ? 1 : (k === i + 1 ? loc : 0); scenes[k].style.opacity = op; scenes[k].style.visibility = op > 0 ? 'visible' : 'hidden'; }
    var c = [0, 1, 2].map(function (j) { return Math.round(a.rgb[j] + (b.rgb[j] - a.rgb[j]) * loc); });
    root.style.setProperty('--acc', 'rgb(' + c.join(',') + ')');
    clock.textContent = fmt(h);
    var n = 0, best = 1e9; stops.forEach(function (st, k2) { var dd = Math.abs(st.h - h); if (dd < best) { best = dd; n = k2; } });
    if (n !== lastStop) {
      var first = lastStop < 0;
      lastStop = n;
      if (first) setTitle(stops[n].title); else swapTitle(stops[n].title);
      chips.forEach(function (ch) { ch.setAttribute('aria-pressed', ch.getAttribute('data-stop') === stops[n].id ? 'true' : 'false'); });
      if (touchedFlag && S.track) S.track('experience_selected', { experience: 'dial', shade: stops[n].id });
      if (dragging && navigator.vibrate) { try { navigator.vibrate(6); } catch (e) {} }
    }
    var off = h >= cfg.switchAt ? 'night' : 'day';
    if (off !== lastOffer) {
      lastOffer = off; var o = cfg.offers[off];
      cta.setAttribute('href', o.href); cta.setAttribute('data-exp', 'dial-' + off);
      root.classList.toggle('is-night', off === 'night'); if (alt) alt.hidden = off !== 'night';
    }
    sun.setAttribute('aria-valuenow', String(Math.round(h * 4) / 4));
    sun.setAttribute('aria-valuetext', fmt(h) + ', ' + stops[n].title + ' ' + cfg.offers[off].name);
  }

  /* the day plays by itself (RATE is hours of the day per second); a swipe or a key pauses it for a few seconds */
  var RATE = 0.5, playAt = Infinity, holdAt = 0, looping = false, lastTs = 0;
  function pause(ms) { playAt = performance.now() + (ms || 6000); holdAt = 0; }
  function loop() {
    looping = true; root.classList.add('is-looping');
    setTimeout(function () {
      cur = target = MIN; render(); root.classList.remove('is-looping');
      setTimeout(function () { looping = false; }, 900);
    }, 800);
  }

  function tick(ts) {
    raf = requestAnimationFrame(tick);
    /* a slow device draws fewer frames: count the real time between them (up to a quarter second) so the day keeps its pace */
    var dt = lastTs ? Math.min(0.25, (ts - lastTs) / 1000) : 0; lastTs = ts;
    if (tween) {
      var k = Math.min(1, (ts - tween.t0) / tween.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      target = tween.from + (tween.to - tween.from) * e;
      cur = target; render();
      if (k >= 1) tween = null;
    } else if (!dragging) {
      if (Math.abs(vel) > 0.002) { target = clamp(target + vel); vel *= 0.92; if (Math.abs(vel) <= 0.002) vel = 0; }
      else if (!reduce && ts >= playAt && !looping && Math.abs(target - cur) < 0.01) {
        if (cur < MAX) { cur = target = Math.min(MAX, cur + RATE * dt); render(); }
        else if (!holdAt) holdAt = ts + 1800;
        else if (ts >= holdAt) { holdAt = 0; loop(); }
      }
    }
    if (!tween) {
      var dlt = target - cur;
      if (Math.abs(dlt) > 0.002) { cur += dlt * (dragging ? 0.28 : 0.13); render(); }
      else if (cur !== target) { cur = target; render(); }
    }
    if (film && !settled && ts - movedAt > 220) { settled = true; film.settle(); }
  }
  function startLoop() { if (raf === null) { lastTs = 0; raf = requestAnimationFrame(tick); } }
  function stopLoop() { if (raf !== null) { cancelAnimationFrame(raf); raf = null; } }

  function go(h, opts) {
    h = clamp(h); opts = opts || {}; vel = 0; if (!forced) pause(opts.hold);
    if (reduce || opts.instant) { tween = null; cur = target = h; render(); return; }
    tween = { from: cur, to: h, t0: performance.now(), dur: opts.dur || (420 + 110 * Math.abs(h - cur)) };
    startLoop();
  }
  function touched() { if (!touchedFlag) { touchedFlag = true; root.classList.add('is-touched'); } pause(); }

  /* swipe anywhere on the sky to move the day; a vertical swipe stays a page scroll (touch-action: pan-y) */
  var lastHour = 0, lastMove = 0, sky = null;
  function trackVel(h) { var now = performance.now(), dt = now - lastMove; if (dt > 0) vel = (h - lastHour) / dt * 16 * 0.55; lastHour = h; lastMove = now; }
  function release() { if (!dragging) return; dragging = false; if (performance.now() - lastMove > 90) vel = 0; pause(); }
  root.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || e.target.closest('a,button,input,select,label')) return;
    sky = { x: e.clientX, y: e.clientY, h: cur, on: false, id: e.pointerId };
  });
  root.addEventListener('pointermove', function (e) {
    if (!sky || e.pointerId !== sky.id) return;
    var dx = e.clientX - sky.x, dy = e.clientY - sky.y;
    if (!sky.on) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      sky.on = true; dragging = true; tween = null; vel = 0; lastHour = cur; lastMove = performance.now(); touched(); root.classList.add('is-scrubbing');
      try { root.setPointerCapture(e.pointerId); } catch (x) {}
    }
    var h = clamp(sky.h + dx / (G.W * 0.8) * SPAN); trackVel(h); target = h;
    if (reduce) { cur = h; render(); }
  });
  function endSky(e) { if (!sky || (e.pointerId !== undefined && e.pointerId !== sky.id)) return; var was = sky.on; sky = null; if (was) { root.classList.remove('is-scrubbing'); release(); } }
  ['pointerup', 'pointercancel'].forEach(function (ev) { root.addEventListener(ev, endSky); });
  /* taking over a touch from the element it began on fires this on that element too; only the hero's own loss ends the swipe */
  root.addEventListener('lostpointercapture', function (e) { if (e.target === root) endSky(e); });

  /* the keyboard still moves the day through the (invisible) slider that sits on the sun or the moon */
  sun.addEventListener('keydown', function (e) {
    var q = 0.25, m = { ArrowRight: q, ArrowLeft: -q, ArrowUp: q, ArrowDown: -q, PageUp: 1, PageDown: -1 }[e.key];
    var base = tween ? tween.to : cur;
    if (e.key === 'Home') go(MIN, { instant: true }); else if (e.key === 'End') go(MAX, { instant: true }); else if (m) go(base + m, { instant: true }); else return;
    e.preventDefault(); touched();
  });
  function stopHour(id) { for (var i = 0; i < stops.length; i++) if (stops[i].id === id) return stops[i].h; return MIN; }
  chips.forEach(function (ch) { ch.addEventListener('click', function () { touched(); go(stopHour(ch.getAttribute('data-stop'))); }); });
  function jeddahHour() {
    try { var s = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', hour12: false }).split(':'); return (+s[0]) + (+s[1]) / 60; } catch (e) { return null; }
  }
  if (nowBtn) {
    var jh = jeddahHour();
    if (jh === null) nowBtn.hidden = true;
    else { var lab = nowBtn.querySelector('[data-now-time]'); if (lab) lab.textContent = fmt(jh); nowBtn.addEventListener('click', function () { touched(); var h2 = jeddahHour(); go(h2 < MIN ? MIN : h2); }); }
  }
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { geom(); if (film) film.size(); render(); }, 80); });

  /* the header stays see-through until the page has scrolled past the film */
  window.SHADES_HDR_AT = function () { return Math.max(40, root.offsetHeight - 90); };
  window.dispatchEvent(new Event('scroll'));

  geom(); render();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { geom(); render(); });
  /* the day starts in the morning; ?h=20 in the address holds it at 20:00, for screenshots */
  var forced = S.params ? S.params().get('h') : null, def = forced ? clamp(parseFloat(forced)) : MIN;
  cur = target = def; render();
  if (!forced && !reduce) playAt = performance.now() + 1500;
  /* the chat button waits until the film is done, so it never sits on the booking button */
  document.body.classList.add('in-hero');
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; document.body.classList.toggle('in-hero', inView); if (inView) startLoop(); else stopLoop(); }).observe(root);
  startLoop();
  window.SHADES_DIAL = {
    go: go, hour: function () { return cur; }, film: function () { return film ? film.stats() : null; },
    play: function (on, ms) { if (forced) return; if (on === false) playAt = Infinity; else playAt = performance.now() + (ms || 0); }
  };
})();
