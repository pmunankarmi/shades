/* Book this shade: the hero's button grows into a short booking card. Pick the period, the date (a calendar) and the
   guests and the live total shows; Continue opens the visit page at the review step with it all filled in.
   Close it, tap outside, press Escape or just keep scrolling and it folds back into the button. */
(function () {
  'use strict';
  var S = window.SHADES, API = window.SHADES_API, D = window.SHADES_DATA; if (!S || !API || !D) return;
  var qb = document.getElementById('qb'), cta = document.querySelector('[data-offer-cta]'); if (!qb || !cta) return;
  var $ = S.$, $$ = S.$$, I = D.i18n, isAr = D.lang === 'ar';
  var panel = $('.qb-panel', qb), dateOut = $('[data-qb-dateout]', qb), calBox = $('[data-qb-calendar]', qb), calBtn = $('[data-qb-cal]', qb);
  var gBox = $('[data-qb-guests]', qb), allBtn = $('[data-qb-all]', qb), totalEl = $('[data-qb-total]', qb), labelEl = $('[data-qb-label]', qb), go = $('[data-qb-go]', qb);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saved = S.store('visit') || {};
  var st = { date: saved.date && saved.date >= S.today() ? saved.date : null, slot: 'Before6PM', counts: Object.assign({}, saved.counts || {}) };
  var open = false, lastFocus = null, y0 = 0, seq = 0, closeT;

  /* ---- the date: one field; tapping it opens the month calendar inside the card ---- */
  function drawDate() { dateOut.textContent = st.date ? S.fmtDate(st.date, true) : I.selectDate; calBtn.classList.toggle('is-set', !!st.date); }
  function showCal(on) {
    calBox.hidden = !on; calBtn.setAttribute('aria-expanded', on);
    if (!on) return;
    new S.Calendar(calBox, { mode: 'visit', guests: S.total(st.counts)||1, selected: st.date, onSelect: function (iso) {
      st.date = iso; drawDate(); update();
      setTimeout(function () { showCal(false); calBtn.focus({ preventScroll: true }); }, 160);
    } });
    var first = $('.cal-d.sel', calBox) || $('.cal-d.av', calBox); if (first) first.focus({ preventScroll: true });
  }
  calBtn.addEventListener('click', function () { showCal(calBox.hidden); });

  /* ---- guests: ladies and gentlemen first, the other kinds on one tap ---- */
  function drawGuests() { new S.GuestStepper(gBox, st.counts, { kind: 'visit', onChange: function (c) { st.counts = c; if(!calBox.hidden)showCal(true); update(); } }); }
  function showAll(on) { gBox.classList.toggle('is-all', on); allBtn.hidden = on; allBtn.setAttribute('aria-expanded', on); }
  allBtn.addEventListener('click', function () { showAll(true); var r = $$('.stp', gBox)[2]; var b = r && $('button[data-inc]', r); if (b) b.focus(); });

  /* ---- period ---- */
  function drawSlots() { $$('[data-qb-slot]', qb).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-qb-slot') === st.slot); }); }
  $$('[data-qb-slot]', qb).forEach(function (b) { b.addEventListener('click', function () { st.slot = b.getAttribute('data-qb-slot'); drawSlots(); update(); }); });

  /* connected: a period Shades has switched off is not offered */
  if (!API.mock) API.ready.then(function () { $$('[data-qb-slot]', qb).forEach(function (b) { b.hidden = !S.slotByName(b.getAttribute('data-qb-slot')); }); });

  /* ---- the live total, from the same booking service the visit page uses ---- */
  function hint(msg) { seq++; labelEl.textContent = msg; totalEl.textContent = ''; totalEl.classList.remove('skel'); qb.classList.remove('has-total'); go.setAttribute('aria-disabled', 'true'); }
  function link() {
    var q = new URLSearchParams({ date: st.date, slot: st.slot });
    S.CATS.forEach(function (k) { if (st.counts[k]) q.set(k, st.counts[k]); });
    q.set('step', 'review');
    return D.routes.visit + '?' + q.toString() + '#book';
  }
  function update() {
    var n = S.total(st.counts);
    if (!st.date) return hint(I.selectDate);
    if (!n || !S.adults(st.counts)) return hint(qb.getAttribute('data-hint-adult'));
    var tk = ++seq;
    labelEl.textContent = I.total; totalEl.textContent = I.calculating; totalEl.classList.add('skel'); go.setAttribute('aria-disabled', 'true');
    Promise.all([API.getVisitAvailability(st.date, n), API.getVisitPrice(st.date, st.slot, st.counts)]).then(function (r) {
      if (tk !== seq) return;
      totalEl.classList.remove('skel');
      if (r[0] !== 'Available' || r[1].Error) { hint(r[0] === 'Unavailable' ? I.soldOut : r[0] !== 'Available' ? I.closed : r[1].NotSold ? I.notOnDate : I.notAvailable); return; }
      totalEl.textContent = S.fmtMoney(r[1].totalWithTaxes); qb.classList.add('has-total');
      go.href = link(); go.removeAttribute('aria-disabled');
    }).catch(function () { if (tk === seq) hint(I.netError); });
  }
  go.addEventListener('click', function (e) {
    if (go.getAttribute('aria-disabled') === 'true') { e.preventDefault(); labelEl.classList.remove('is-nudge'); void labelEl.offsetWidth; labelEl.classList.add('is-nudge'); return; }
    S.store('visit', Object.assign({}, S.store('visit') || {}, { date: st.date, slot: st.slot, counts: st.counts }));
    S.track('booking_started', { product: 'day', from: 'hero_card', guests: S.total(st.counts), dayType: API.dayType(st.date) });
  });

  /* ---- open: the card grows out of the button; close: it folds back into it ---- */
  function place() {
    if (window.matchMedia('(min-width: 700px)').matches) {
      var b = cta.getBoundingClientRect(), hdr = document.querySelector('.hdr'), top = (hdr ? Math.max(0, hdr.getBoundingClientRect().bottom) : 0) + 14;
      var bottom = Math.max(16, window.innerHeight - b.bottom), w = panel.offsetWidth, vw = document.documentElement.clientWidth;
      /* grow from the button's outer corner: its right edge in English, its left edge in Arabic */
      if (isAr) { panel.style.left = Math.min(Math.max(16, b.left), vw - w - 16) + 'px'; panel.style.right = 'auto'; }
      else { panel.style.right = Math.min(Math.max(16, vw - b.right), vw - w - 16) + 'px'; panel.style.left = 'auto'; }
      panel.style.bottom = bottom + 'px';
      panel.style.maxHeight = Math.max(320, window.innerHeight - bottom - top) + 'px';
    } else { panel.style.left = ''; panel.style.right = ''; panel.style.bottom = ''; panel.style.maxHeight = ''; }
  }
  function clipTo(b) {
    var p = panel.getBoundingClientRect(), c = function (v) { return Math.max(0, v).toFixed(1) + 'px'; };
    return 'inset(' + c(b.top - p.top) + ' ' + c(p.right - b.right) + ' ' + c(p.bottom - b.bottom) + ' ' + c(b.left - p.left) + ' round ' + (b.height / 2).toFixed(1) + 'px)';
  }
  function show() {
    if (open) return; clearTimeout(closeT);
    open = true; lastFocus = document.activeElement; y0 = window.scrollY;
    var m = /slot=([^&]+)/.exec(cta.getAttribute('href') || ''); if (m) st.slot = decodeURIComponent(m[1]);
    var dial = document.querySelector('.dial'); if (dial) qb.style.setProperty('--acc', getComputedStyle(dial).getPropertyValue('--acc'));
    drawSlots(); drawDate(); showCal(false); drawGuests(); showAll(S.CATS.slice(2).some(function (k) { return st.counts[k]; })); update();
    qb.hidden = false; place();
    var b = cta.getBoundingClientRect();
    if (!reduce) { panel.style.transition = 'none'; panel.style.clipPath = clipTo(b); void panel.offsetWidth; panel.style.transition = ''; }
    requestAnimationFrame(function () { panel.style.clipPath = ''; qb.classList.add('is-open'); });
    cta.classList.add('is-held');
    if (window.SHADES_DIAL && SHADES_DIAL.play) SHADES_DIAL.play(false);
    setTimeout(function () { if (!open) return; var f = $('.qb-x', qb); if (f) f.focus({ preventScroll: true }); }, reduce ? 0 : 380);
  }
  function hide(scrolled) {
    if (!open) return; open = false;
    var b = cta.getBoundingClientRect(), seen = b.bottom > 0 && b.top < window.innerHeight;
    qb.classList.remove('is-open');
    if (!reduce && seen) panel.style.clipPath = clipTo(b);
    closeT = setTimeout(function () { qb.hidden = true; panel.style.clipPath = ''; cta.classList.remove('is-held'); }, reduce ? 0 : 460);
    if (window.SHADES_DIAL && SHADES_DIAL.play) SHADES_DIAL.play(true, 2500);
    if (!scrolled && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  cta.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(); });
  qb.addEventListener('click', function (e) { if (e.target.closest('[data-qb-close]')) hide(); });
  document.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'Escape') { hide(); return; }
    if (e.key === 'Tab') {
      var f = $$('a[href],button:not([disabled])', panel).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  /* the page is never locked: scroll it and the card folds away so the page carries on */
  window.addEventListener('scroll', function () { if (open && Math.abs(window.scrollY - y0) > 24) hide(true); }, { passive: true });
  window.addEventListener('resize', function () { if (open) place(); });
  window.SHADES_QB = { open: show, close: hide, state: function () { return { open: open, date: st.date, slot: st.slot, counts: st.counts, total: totalEl.textContent, ready: go.getAttribute('aria-disabled') !== 'true', href: go.getAttribute('href') }; } };
})();
