/* Shades Beach UI layer: header, launcher, sheets, hero selector, calendar, guest steppers,
   journey, facilities, gallery, events, forms and analytics. No dependencies. */
(function () {
  'use strict';
  var D = window.SHADES_DATA, I = D.i18n, API = window.SHADES_API;
  var isAr = D.lang === 'ar';
  var CATS = ['ladies', 'gentlemen', 'couples', 'youngAdults', 'kids', 'householdAssistants'];
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtMoney(n) { n = Number(n); var s = n.toLocaleString('en-US',{maximumFractionDigits:2}); return isAr ? s + ' ر.س' : 'SAR ' + s; }
  function fmtDate(iso, short) {
    if (!iso) return '';
    var d = API.parse(iso), dow = d.getDay(), m = I.months[d.getMonth()];
    if (isAr) return I.days[dow] + ' ' + d.getDate() + ' ' + m;
    return (short ? I.daysShort[dow] : I.days[dow]) + ' ' + d.getDate() + ' ' + (short ? m.slice(0, 3) : m);
  }
  function today() { return API.iso(new Date()); }
  function plural(n, one, two, few, many) {
    if (!isAr) return n + ' ' + (n === 1 ? one : few);
    if (n === 1) return one; if (n === 2) return two; if (n >= 3 && n <= 10) return n + ' ' + few; return n + ' ' + many;
  }
  function guestsLabel(n) { return isAr ? plural(n, 'ضيف واحد', 'ضيفان', 'ضيوف', 'ضيفًا') : plural(n, 'guest', '', 'guests'); }
  function nightsLabel(n) { return isAr ? plural(n, 'ليلة واحدة', 'ليلتان', 'ليالٍ', 'ليلة') : plural(n, 'night', '', 'nights'); }
  function total(counts) { return CATS.reduce(function (s, k) { return s + (counts[k] || 0) * (k === 'couples' ? 2 : 1); }, 0); }
  function adults(counts) { return (counts.ladies || 0) + (counts.gentlemen || 0) + (counts.couples || 0); }
  function params() { return new URLSearchParams(location.search); }
  /* a date from a link: a real one, from today to the end of the booking window */
  function goodDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '') || API.iso(API.parse(s)) !== s) return false;
    var mx = new Date(); mx.setMonth(mx.getMonth() + (D.site.booking.advance_window_months || 3)); return s >= today() && s <= API.iso(mx);
  }
  function store(k, v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem('shades_' + k) || 'null'); sessionStorage.setItem('shades_' + k, JSON.stringify(v)); } catch (e) { return null; } }
  function slotByName(n) { for (var i = 0; i < D.timeslots.length; i++) if (D.timeslots[i].name === n) return D.timeslots[i]; return null; }
  function L(o) { return o && typeof o === 'object' ? (o[D.lang] || o.en || '') : (o || ''); }

  /* ---- analytics (GA4-style dataLayer, no personal data) ---- */
  function track(name, p) { window.dataLayer = window.dataLayer || []; window.dataLayer.push(Object.assign({ event: name, lang: D.lang, page: document.documentElement.getAttribute('data-page') }, p || {})); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-track]'); if (!t) return;
    track(t.getAttribute('data-track'), { label: t.getAttribute('data-exp') || (t.textContent || '').trim().slice(0, 40) });
  });

  /* ---- toast + copy ---- */
  var toastT;
  function toast(msg) { var t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('is-on'); }, 2200); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]'); if (!b) return;
    var v = b.getAttribute('data-copy');
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(function () { toast(I.copied); });
    else toast(v);
  });

  /* ---- header ---- */
  var hdr = $('#hdr'), over = hdr && hdr.classList.contains('hdr-over');
  function onScroll() {
    if (!hdr) return;
    var y = window.scrollY;
    if (over) hdr.classList.toggle('is-solid', y > (window.SHADES_HDR_AT ? window.SHADES_HDR_AT() : 40));
    var mob = $('#mobcta');
    if (mob && !document.body.classList.contains('no-mobcta')) mob.classList.toggle('is-on', y > (window.SHADES_HDR_AT ? window.SHADES_HDR_AT() : (over ? window.innerHeight * 0.55 : 160)));
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var mnav = $('#mnav');
  function openMenu() { if (!mnav) return; mnav.hidden = false; document.body.style.overflow = 'hidden'; $('[data-menu]').setAttribute('aria-expanded', 'true'); var f = $('[data-menu-close]', mnav); f && f.focus(); }
  function closeMenu() { if (!mnav || mnav.hidden) return; mnav.hidden = true; document.body.style.overflow = ''; var b = $('[data-menu]'); b && b.setAttribute('aria-expanded', 'false'); b && b.focus(); }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-menu]')) openMenu(); if (e.target.closest('[data-menu-close]')) closeMenu(); });

  /* ---- announcement ---- */
  (function () {
    var a = $('#ann'); if (!a) return;
    var id = a.getAttribute('data-ann');
    try { if (localStorage.getItem('shades_ann_' + id)) return; } catch (e) {}
    a.hidden = false;
    $('[data-ann-close]', a).addEventListener('click', function () { a.hidden = true; try { localStorage.setItem('shades_ann_' + id, '1'); } catch (e) {} });
  })();

  /* ---- modal helpers ---- */
  function trapTab(container, e) {
    var f = $$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea,[tabindex]:not([tabindex="-1"])', container).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  var launcher = $('#launcher'), lastFocus;
  function openLauncher() { if (!launcher) return; lastFocus = document.activeElement; launcher.hidden = false; document.body.style.overflow = 'hidden'; var f = $('.launch-card', launcher); f && f.focus(); }
  function closeLauncher() { if (!launcher || launcher.hidden) return; launcher.hidden = true; document.body.style.overflow = ''; lastFocus && lastFocus.focus && lastFocus.focus(); }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-launch]')) { e.preventDefault(); openLauncher(); }
    if (e.target.closest('[data-launch-close]')) closeLauncher();
  });
  if (params().get('book') === '1') openLauncher();

  var sheet = $('#sheet'), sheetBody = $('#sheet-body'), sheetOnClose, sheetLast;
  function openSheet(content, onClose) {
    if (!sheet) return;
    sheetLast = document.activeElement;
    sheetBody.innerHTML = '';
    if (typeof content === 'string') sheetBody.innerHTML = content; else sheetBody.appendChild(content);
    sheet.hidden = false; document.body.style.overflow = 'hidden'; sheetOnClose = onClose;
    var f = $('.sheet-h button, .cal-d.av, button, input, select', sheetBody); f && f.focus();
  }
  function closeSheet() { if (!sheet || sheet.hidden) return; sheet.hidden = true; document.body.style.overflow = ''; var cb = sheetOnClose; sheetOnClose = null; cb && cb(); sheetLast && sheetLast.focus && sheetLast.focus(); }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-sheet-close]')) closeSheet(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeLauncher(); closeSheet(); closeLightbox(); closeMenu(); }
    if (e.key === 'Tab') { if (launcher && !launcher.hidden) trapTab(launcher, e); else if (sheet && !sheet.hidden) trapTab(sheet, e); else if (mnav && !mnav.hidden) trapTab(mnav, e); }
  });

  /* ---- reveal on scroll ---- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -8% 0px' }) : null;
  $$('.rv,.mask').forEach(function (x) { if (io) io.observe(x); else x.classList.add('is-in'); });

  /* ---- moving photos: the photo is there first, its film comes in over it, and runs only while it is on screen ---- */
  $$('video[data-film]').forEach(function (v) {
    var c = navigator.connection || {};
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches || c.saveData) return; /* the photo stays */
    var on = false;
    function play() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    v.muted = true;
    v.addEventListener('playing', function () { v.classList.add('is-on'); });
    v.addEventListener('canplay', function () { if (on) play(); });
    var near = new IntersectionObserver(function (es) {
      if (!es[es.length - 1].isIntersecting) return; near.disconnect();
      var b = v.getBoundingClientRect(); v.src = v.getAttribute(b.width / b.height <= .8 ? 'data-film-phone' : 'data-film'); /* the tall one is cut for phones */
      if (on) play(); /* V7.2: the visible callback can run before the near callback. */
    }, { rootMargin: '700px 0px' });
    near.observe(v);
    new IntersectionObserver(function (es) { on = es[es.length - 1].isIntersecting; if (!v.src) return; if (on) play(); else v.pause(); }).observe(v);
  });

  /* WordPress Stay: keep chat above the visible mobile summary in either direction. */
  (function () {
    var summary = $('#stay-flow [data-side]'), chat = $('.wa-fab');
    if (!summary || !chat) return;
    var queued = false, header = $('#hdr');
    function update() {
      queued = false;
      if (!window.matchMedia('(max-width:999px)').matches) {
        document.body.style.removeProperty('--shades-chat-bottom');
        chat.classList.remove('shades-chat-covered');
        return;
      }
      var rect = summary.getBoundingClientRect(), visible = rect.bottom > 0 && rect.top < window.innerHeight;
      var bottom = visible ? Math.max(136, window.innerHeight - Math.max(0, rect.top) + 16) : 84;
      document.body.style.setProperty('--shades-chat-bottom', Math.ceil(bottom) + 'px');
      // In a short viewport, leave the summary readable when no space remains above it.
      var headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
      chat.classList.toggle('shades-chat-covered', visible && rect.top < headerBottom + chat.offsetHeight + 32);
    }
    function schedule() { if (!queued) { queued = true; window.requestAnimationFrame(update); } }
    if (window.ResizeObserver) new ResizeObserver(schedule).observe(summary);
    else if (window.MutationObserver) new MutationObserver(schedule).observe(summary, { childList: true, subtree: true, attributes: true, characterData: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('scroll', schedule, { passive: true });
    schedule();
  })();

  /* ---- sun indicator (desktop, subtle) ---- */
  (function () {
    var s = $('.sun-dot'); if (!s) return;
    var raf; document.addEventListener('pointermove', function (e) { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { s.style.setProperty('--sx', e.clientX + 'px'); s.style.setProperty('--sy', e.clientY + 'px'); }); }, { passive: true });
  })();

  /* ---- Calendar ---- */
  function Calendar(root, o) {
    this.root = root; this.o = o || {}; this.selected = this.o.selected || null; this.nights = this.o.nights || 1;
    var t = new Date(); this.min = API.iso(t); var mx = new Date(t); mx.setMonth(mx.getMonth() + (D.site.booking.advance_window_months || 3)); this.max = API.iso(mx);
    var d = API.parse(this.selected && this.selected >= this.min ? this.selected : this.min); this.y = d.getFullYear(); this.m = d.getMonth();
    if (!this.selected && API.mode !== 'wordpress') { /* open on a month with something to choose */
      var days = new Date(this.y, this.m + 1, 0).getDate(), n = 0;
      for (var i = 1; i <= days; i++) { var iso = this.y + '-' + String(this.m + 1).padStart(2, '0') + '-' + String(i).padStart(2, '0'); if (this.state(iso) === 'av') n++; }
      if (n < 4 && API.iso(new Date(this.y, this.m + 1, 1)) <= this.max) { this.m++; if (this.m > 11) { this.m = 0; this.y++; } }
    }
    this.statuses = {}; this.generation = 0; this.render(); this.load();
  }
  Calendar.prototype.load = function () {
    if (API.mode !== "wordpress") return; var self=this, generation=++this.generation, dates=[], days=new Date(this.y,this.m+1,0).getDate();
    for(var i=1;i<=days;i++){var date=this.y+"-"+String(this.m+1).padStart(2,"0")+"-"+String(i).padStart(2,"0");if(date>=this.min&&date<=this.max)dates.push(date);}
    dates.forEach(function(date){self.statuses[date]="Loading";});this.render();
    API.calendarBatch(dates,this.o).then(function(results){if(generation!==self.generation||!self.root.isConnected)return;Object.assign(self.statuses,results);self.render();},function(){if(generation!==self.generation)return;dates.forEach(function(date){self.statuses[date]="Error";});self.render();});
  };
  Calendar.prototype.state = function (iso) {
    if (iso < this.min || iso > this.max) return 'off';
    if (API.mode === 'wordpress') { var state=this.statuses&&this.statuses[iso]; return state==='Available'?'av':state==='Closed'||state==='Unavailable'?'closed':state==='Error'?'unknown':'checking'; }
    if (this.o.mode === 'stay') return API.isOpenDate(iso, this.o.type) ? 'av' : 'closed';
    return API.dayType(iso) ? 'av' : 'closed';
  };
  Calendar.prototype.render = function () {
    var self = this, y = this.y, m = this.m;
    var first = new Date(y, m, 1), startDow = first.getDay(), days = new Date(y, m + 1, 0).getDate();
    var minD = API.parse(this.min), maxD = API.parse(this.max);
    var prevOk = (y > minD.getFullYear()) || (y === minD.getFullYear() && m > minD.getMonth());
    var nextOk = (y < maxD.getFullYear()) || (y === maxD.getFullYear() && m < maxD.getMonth());
    var h = '<div class="cal-h"><button type="button" data-cal-prev ' + (prevOk ? '' : 'disabled') + ' aria-label="' + I.prevMonth + '"><svg class="ic flip-rev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg></button><b>' + I.months[m] + ' ' + y + '</b><button type="button" data-cal-next ' + (nextOk ? '' : 'disabled') + ' aria-label="' + I.nextMonth + '"><svg class="ic flip-rev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg></button></div>';
    h += '<div class="cal-dow">' + I.daysShort.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="cal-g" role="grid">';
    for (var i = 0; i < startDow; i++) h += '<span class="cal-d empty"></span>';
    var tod = today();
    for (var dd = 1; dd <= days; dd++) {
      var iso = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
      var st = this.state(iso), cls = 'cal-d ' + st, dow = new Date(y, m, dd).getDay(), label = fmtDate(iso);
      if (iso === tod) cls += ' today';
      if (this.selected === iso) cls += ' sel';
      else if (this.o.mode === 'stay' && this.selected && iso > this.selected && iso < API.addDays(this.selected, this.nights)) cls += ' range';
      if (this.o.mode !== 'stay' && (dow === 5 || dow === 6)) cls += ' wk';
      if (st === 'closed') label += ', ' + I.closed;
      if (st === 'off') label += ', ' + (iso < tod ? I.past : I.outOfRange);
      if (st === 'checking') label += ', ' + I.checking; if (st === 'unknown') label += ', ' + I.priceUnavailable;
      if (st === 'av') label += ', ' + I.available;
      h += '<button type="button" class="' + cls + '" data-d="' + iso + '" ' + (st === 'av' ? '' : 'disabled aria-disabled="true" tabindex="-1"') + ' aria-label="' + esc(label) + '" title="' + esc(label) + '"' + (this.selected === iso ? ' aria-pressed="true"' : '') + '>' + dd + '</button>';
    }
    h += '</div><div class="cal-legend"><span><i></i>' + I.available + '</span>' + (API.isRequestOnly(this.o.type) ? '' : '<span><i class="c"></i>' + I.closed + '</span>') + (this.o.mode !== 'stay' ? '<span><i class="w"></i>' + I.weekend + '</span>' : '') + '<span><i class="s"></i>' + I.selectDate + '</span></div>';
    this.root.innerHTML = h;
    $('[data-cal-prev]', this.root).addEventListener('click', function () { self.m--; if (self.m < 0) { self.m = 11; self.y--; } self.render(); self.load(); });
    $('[data-cal-next]', this.root).addEventListener('click', function () { self.m++; if (self.m > 11) { self.m = 0; self.y++; } self.render(); self.load(); });
    $$('.cal-d.av', this.root).forEach(function (b) { b.addEventListener('click', function () { self.selected = b.getAttribute('data-d'); self.render(); self.o.onSelect && self.o.onSelect(self.selected); }); });
    this.root.addEventListener('keydown', function (e) {
      var b = e.target.closest('.cal-d'); if (!b) return;
      var iso = b.getAttribute('data-d'), step = { ArrowLeft: isAr ? 1 : -1, ArrowRight: isAr ? -1 : 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!step) return; e.preventDefault();
      var n = API.addDays(iso, step), t = $('[data-d="' + n + '"]', self.root); if (t) t.focus();
    });
  };

  /* ---- guest steppers ---- */
  function GuestStepper(root, counts, o) {
    this.root = root; this.counts = Object.assign({}, counts); this.o = o || {}; this.kind = this.o.kind || 'visit'; this.render();
  }
  GuestStepper.prototype.render = function () {
    var self = this, rows;
    var descs = isAr ? { ladies: '19 سنة فأكثر', gentlemen: '19 سنة فأكثر', couples: 'سيدة ورجل', youngAdults: 'من 11 إلى 18 سنة', kids: 'من 3 إلى 10 سنوات', householdAssistants: 'العمالة المنزلية ومربّيات الأطفال' }
                     : { ladies: '19 and over', gentlemen: '19 and over', couples: 'One lady and one gentleman', youngAdults: '11 to 18 years', kids: '3 to 10 years', householdAssistants: 'Helpers and nannies' };
    if (this.kind === 'stay') rows = [{ k: 'guests', label: isAr ? 'الضيوف' : 'Guests', desc: this.o.desc || (API.stayType(this.o.type) && API.isRequestOnly(this.o.type) ? L(API.stayType(this.o.type).name) : (isAr ? 'يسمح النظام حاليًا بضيفين كحد أقصى لكل حجز' : 'Up to 2 per reservation on the current system')), max: this.o.max || API.maxGuests(this.o.type), min: 1 }];
    else rows = CATS.map(function (k) { return { k: k, label: I[k], desc: descs[k], max: 20, min: 0 }; });
    var max = this.kind === 'stay' ? (this.o.max || API.maxGuests(this.o.type)) : (D.site.booking.max_guests_per_visit || 20);
    var tot = this.kind === 'stay' ? (this.counts.guests || 0) : total(this.counts);
    var h = rows.map(function (r) {
      var v = self.counts[r.k] || 0, addMore = self.kind === 'stay' ? v < r.max : (tot + (r.k === 'couples' ? 2 : 1)) <= max;
      return '<div class="stp"><div class="stp-l"><b>' + esc(r.label) + '</b><span>' + esc(r.desc) + '</span></div><div class="stp-c"><button type="button" data-dec="' + r.k + '" aria-label="-" ' + (v <= r.min ? 'disabled' : '') + '><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg></button><output aria-live="polite">' + v + '</output><button type="button" data-inc="' + r.k + '" aria-label="+" ' + (addMore ? '' : 'disabled') + '><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg></button></div></div>';
    }).join('');
    if (this.kind !== 'stay') h += '<p class="tiny muted" style="margin-top:10px">' + I.couplesNote + ' ' + I.maxGuests + '</p>';
    this.root.innerHTML = h;
    $$('[data-inc],[data-dec]', this.root).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-inc') || b.getAttribute('data-dec');
        self.counts[k] = (self.counts[k] || 0) + (b.hasAttribute('data-inc') ? 1 : -1);
        self.render(); self.o.onChange && self.o.onChange(self.counts);
      });
    });
  };
  function guestSummary(counts) {
    var n = total(counts); if (!n) return I.selectDate === I.selectDate ? (isAr ? 'أضف الضيوف' : 'Add guests') : '';
    var parts = CATS.filter(function (k) { return counts[k]; }).map(function (k) { return counts[k] + ' ' + I[k]; });
    return guestsLabel(n) + (parts.length > 1 || (parts.length === 1 && !/^(ladies|gentlemen)$/.test(CATS.filter(function (k) { return counts[k]; })[0])) ? ' · ' + parts.join(', ') : '');
  }

  /* ---- pickers as sheets ---- */
  function pickDate(mode, selected, nights, onPick, title, type, guests, note) {
    var wrap = document.createElement('div');
    wrap.innerHTML = '<div class="sheet-h"><h3>' + esc(title || I.selectDate) + '</h3><button type="button" class="tool tool-ic" data-sheet-close aria-label="' + I.close + '"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="cal" data-cal></div>' + (mode === 'stay' ? '<p class="tiny muted" style="margin-top:12px">' + (note ? esc(note) : API.isRequestOnly(type) ? (isAr ? 'اختر أي تاريخ، وسنؤكّد لك حجز الغرفة عبر البريد الإلكتروني.' : 'Pick any date. Shades confirms the room by email.') : isAr ? 'التواريخ المتاحة تأتي من نظام الحجز للإقامة المختارة.' : 'Dates shown as available come from the booking service for the selected stay.') + '</p>' : '');
    openSheet(wrap);
    new Calendar($('[data-cal]', wrap), { mode: mode, type: type, guests: guests, selected: selected, nights: nights, onSelect: function (iso) { setTimeout(function () { closeSheet(); onPick(iso); }, 160); } });
  }
  function pickGuests(kind, counts, onDone, title, type, limit) {
    var wrap = document.createElement('div'), st;
    wrap.innerHTML = '<div class="sheet-h"><h3>' + esc(title || (isAr ? 'الضيوف' : 'Guests')) + '</h3><button type="button" class="tool tool-ic" data-sheet-close aria-label="' + I.close + '"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div data-stp></div><div class="sheet-foot"><button type="button" class="btn btn-dark btn-block" data-done><span>' + I.done + '</span></button></div>';
    st = new GuestStepper($('[data-stp]', wrap), counts, Object.assign({ kind: kind, type: type }, limit && typeof limit === 'object' ? limit : {}));
    $('[data-done]', wrap).addEventListener('click', function () { closeSheet(); onDone(st.counts); });
    openSheet(wrap, function () { onDone(st.counts); });
  }
  function pickSlot(current, onPick, dateIso) {
    var wrap = document.createElement('div');
    var slots = D.timeslots.slice().sort(function (a, b) { return a.order - b.order; });
    var dt = dateIso ? API.dayType(dateIso) : 'weekday';
    wrap.innerHTML = '<div class="sheet-h"><h3>' + I.selectSlot + '</h3><button type="button" class="tool tool-ic" data-sheet-close aria-label="' + I.close + '"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="slot-list">' +
      slots.map(function (s) { var u = D.pricing.visit.unit_pre_tax[dt || 'weekday'][s.name]; u = u || s.units; var from = u ? Math.round(u.ladies * (1 + (D.pricing.vat_rate || 0.15))) : null; var sub = [s.date ? fmtDate(s.date) : '', L(s.time), L(s.note)].filter(Boolean).map(esc).join(' · ');
        return '<button type="button" class="slot" data-pick-slot="' + esc(s.name) + '" aria-pressed="' + (s.name === current) + '"><b>' + esc(L(s.label)) + '</b><span>' + sub + '</span>' + (!API.mock ? '<span class="sp">' + (dateIso ? '…' : '') + '</span>' : from ? '<span class="sp">' + I.from + ' ' + fmtMoney(from) + '</span>' : '') + '</button>'; }).join('') + '</div>';
    $$('[data-pick-slot]', wrap).forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') === 'true') return; closeSheet(); onPick(b.getAttribute('data-pick-slot')); }); });
    openSheet(wrap);
    /* connected: that day's real prices, and the periods not sold that day cannot be picked */
    if (!API.mock && dateIso) API.getSlotPrices(dateIso).then(function (p) {
      slots.forEach(function (s) {
        var b = $('[data-pick-slot="' + s.name + '"]', wrap), v = p[s.name]; if (!b) return;
        var sp = $('.sp', b); if (sp) sp.textContent = v ? I.from + ' ' + fmtMoney(v) : v === 0 ? I.notOnDate : I.priceUnavailable;
        if (v === 0 || (API.mode==='wordpress' && !(v>0))) { b.disabled=true;b.setAttribute('aria-disabled', 'true'); b.classList.add('is-off'); }
      });
    });
  }
  function pickNights(max, current, onPick, type) {
    var wrap = document.createElement('div');
    var opts = ''; for (var i = 1; i <= max; i++) opts += '<button type="button" class="chip" data-n="' + i + '" aria-pressed="' + (i === current) + '">' + nightsLabel(i) + '</button>';
    wrap.innerHTML = '<div class="sheet-h"><h3>' + (isAr ? 'كم ليلة تودّ الإقامة؟' : 'How many nights?') + '</h3><button type="button" class="tool tool-ic" data-sheet-close aria-label="' + I.close + '"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="chips">' + opts + '</div>' + (API.isRequestOnly(type) ? '' : '<p class="tiny muted" style="margin-top:12px">' + (isAr ? 'يتحدّد الحد الأقصى لعدد الليالي بحسب توافرها تباعًا من تاريخ الوصول.' : 'The maximum follows the consecutive open dates after your check-in.') + '</p>');
    $$('[data-n]', wrap).forEach(function (b) { b.addEventListener('click', function () { closeSheet(); onPick(+b.getAttribute('data-n')); }); });
    openSheet(wrap);
  }

  /* ---- hero selector ---- */
  (function () {
    var hero = $('#hero'); if (!hero || !hero.hasAttribute('data-selector')) return;
    var S = { tab: 'day', date: null, slot: 'Before6PM', counts: { ladies: 0, gentlemen: 0, couples: 0, youngAdults: 0, kids: 0, householdAssistants: 0 }, stayKind: 'chalet', checkin: null, nights: 1, sguests: 2, tier: null };
    function setMedia(key) { if (window.SHADES_FX) { SHADES_FX.media(key); return; } $$('.hero-media img', hero).forEach(function (im) { im.classList.toggle('is-on', im.getAttribute('data-media') === key); }); }
    function setTab(tab, silent) {
      S.tab = tab;
      $$('[data-hero-tabs] button', hero).forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === tab); });
      $$('[data-panel]', hero).forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== tab; });
      hero.classList.remove('acc-day', 'acc-stay', 'acc-member'); hero.classList.add('acc-' + tab);
      setMedia(tab === 'stay' ? 'stay-' + S.stayKind : tab);
      if (window.SHADES_FX) SHADES_FX.copy(tab);
      if (!silent) track('experience_selected', { experience: tab });
    }
    window.SHADES_HERO_TAB = setTab;
    $$('[data-hero-tabs] button', hero).forEach(function (b) { b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); }); });
    /* day */
    var outDate = $('[data-out="date"]', hero), outGuests = $('[data-out="guests"]', hero), sum = $('[data-sum]', hero), cont = $('[data-continue]', hero);
    function refreshDay() { if (sum) sum.hidden = true; }
    $('[data-fld="date"]', hero).addEventListener('click', function () { pickDate('visit', S.date, 1, function (iso) { S.date = iso; outDate.textContent = fmtDate(iso, true); refreshDay(); }, null, null, total(S.counts)); });
    $('[data-fld="guests"]', hero).addEventListener('click', function () { pickGuests('visit', S.counts, function (c) { S.counts = c; outGuests.textContent = guestSummary(c); refreshDay(); }, null, null, total(S.counts)); });
    var outSlot = $('[data-out="slot"]', hero), fldSlot = $('[data-fld="slot"]', hero);
    if (fldSlot) fldSlot.addEventListener('click', function () { pickSlot(S.slot, function (n) { S.slot = n; var sl = slotByName(n); outSlot.textContent = sl ? L(sl.label) : n; refreshDay(); }, S.date); });
    $('[data-check]', hero).addEventListener('click', function () {
      var errs = [];
      if (!S.date) errs.push(I.selectDate);
      if (!total(S.counts) || !adults(S.counts)) errs.push(I.adultsRequired);
      if (!S.slot) errs.push(I.selectSlot);
      if (errs.length) { toast(errs[0]); return; }
      track('availability_search', { product: 'day', dayType: API.dayType(S.date) });
      sum.hidden = false; var price = $('[data-sum-price]', sum);
      $('[data-sum-date]', sum).textContent = fmtDate(S.date, true); $('[data-sum-guests]', sum).textContent = guestsLabel(total(S.counts));
      var sl = slotByName(S.slot); $('[data-sum-slot]', sum).textContent = sl ? L(sl.label) : S.slot;
      price.textContent = I.calculating; price.classList.add('skel');
      var q = new URLSearchParams({ date: S.date, slot: S.slot }); CATS.forEach(function (k) { if (S.counts[k]) q.set(k, S.counts[k]); });
      cont.href = D.routes.visit + '?' + q.toString();
      Promise.all([API.getVisitAvailability(S.date, total(S.counts)), API.getVisitPrice(S.date, S.slot, S.counts)]).then(function (r) {
        price.classList.remove('skel');
        if (r[0] !== 'Available' || r[1].Error) { price.textContent = r[0] !== 'Available' ? I.closed : I.priceUnavailable; cont.setAttribute('aria-disabled', 'true'); return; }
        price.textContent = fmtMoney(r[1].totalWithTaxes); cont.removeAttribute('aria-disabled');
      }).catch(function () { price.classList.remove('skel'); price.textContent = I.netError; });
    });
    /* stay */
    var outIn = $('[data-out="checkin"]', hero), outN = $('[data-out="nights"]', hero), outSG = $('[data-out="sguests"]', hero), find = $('[data-find-stay]', hero);
    function stayLink() {
      var type = S.stayKind === 'chalet' ? 'chalet-1' : 'glamp-1';
      var q = new URLSearchParams({ type: type }); if (S.checkin) { q.set('in', S.checkin); q.set('nights', S.nights); } q.set('guests', S.sguests);
      find.href = D.routes['book-stay'] + '?' + q.toString();
    }
    $$('[data-stay-kind] button', hero).forEach(function (b) { b.addEventListener('click', function () { S.stayKind = b.getAttribute('data-kind'); $$('[data-stay-kind] button', hero).forEach(function (x) { x.setAttribute('aria-selected', x === b); }); setMedia('stay-' + S.stayKind); stayLink(); track('stay_selected', { type: S.stayKind }); }); });
    $('[data-fld="checkin"]', hero).addEventListener('click', function () { pickDate('stay', S.checkin, S.nights, function (iso) { S.checkin = iso; S.nights = Math.min(S.nights, API.maxNights(iso)); outIn.textContent = fmtDate(iso, true); outN.textContent = nightsLabel(S.nights); stayLink(); }, I.checkIn); });
    $('[data-fld="nights"]', hero).addEventListener('click', function () { var max = S.checkin ? API.maxNights(S.checkin) : (D.site.booking.max_nights || 14); pickNights(max, S.nights, function (n) { S.nights = n; outN.textContent = nightsLabel(n); stayLink(); }); });
    $('[data-fld="sguests"]', hero).addEventListener('click', function () { pickGuests('stay', { guests: S.sguests }, function (c) { S.sguests = c.guests || 1; outSG.textContent = guestsLabel(S.sguests); stayLink(); }); });
    find.addEventListener('click', function () { track('availability_search', { product: 'stay', type: S.stayKind }); });
    stayLink();
    /* member */
    $$('[data-tier]', hero).forEach(function (ch) { ch.addEventListener('click', function () { S.tier = ch.getAttribute('data-tier'); $$('[data-tier]', hero).forEach(function (x) { x.setAttribute('aria-pressed', x === ch); }); $('[data-explore-members]', hero).href = D.routes.memberships + '?tier=' + S.tier; track('membership_selected', { tier: S.tier, from: 'hero' }); }); });
    var initial = params().get('shade'); setTab(initial && /^(day|stay|member)$/.test(initial) ? initial : 'day', true);
  })();

  /* ---- journey ---- */
  (function () {
    var j = $('#journey'); if (!j) return;
    var cards = $$('.jcard', j);
    if (cards.length) {
      cards.forEach(function (c) { ['mouseenter', 'focus'].forEach(function (ev) { c.addEventListener(ev, function () { j.style.setProperty('--jbg', c.getAttribute('data-bg')); j.classList.toggle('is-night', c.getAttribute('data-night') === '1'); }); }); });
      return;
    }
    var moments = $$('.moment', j), imgs = $$('.journey-media img', j), tm = $('.journey-time', j);
    if (!moments.length) return;
    function on(i) { moments.forEach(function (m, k) { m.classList.toggle('is-on', k === i); }); imgs.forEach(function (im, k) { im.classList.toggle('is-on', k === i); }); j.style.setProperty('--jbg', moments[i].getAttribute('data-bg')); j.classList.toggle('is-night', moments[i].getAttribute('data-night') === '1'); if (tm) tm.textContent = moments[i].getAttribute('data-time'); }
    if (!('IntersectionObserver' in window)) { on(0); return; }
    var obs = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) on(+e.target.getAttribute('data-i')); }); }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });
    moments.forEach(function (m) { obs.observe(m); }); on(0);
  })();

  /* ---- facilities (the earlier list-and-picture layout; the home page now uses photo cards) ---- */
  (function () {
    var fac = $('#facilities'); if (!fac || !$('.fac-item', fac)) return;
    var items = $$('.fac-item', fac), imgs = $$('.fac-media img', fac), cap = $('.fac-cap', fac);
    function setF(i) { items.forEach(function (it, k) { it.classList.toggle('is-on', k === i); }); if (window.SHADES_FX) SHADES_FX.fac(imgs[i], imgs); else imgs.forEach(function (im, k) { im.classList.toggle('is-on', k === i); }); if (cap) { $('h3', cap).textContent = items[i].getAttribute('data-label'); $('p', cap).textContent = items[i].getAttribute('data-blurb'); } }
    items.forEach(function (it, i) { ['mouseenter', 'focus', 'click'].forEach(function (ev) { it.addEventListener(ev, function () { setF(i); }); }); });
    setF(0);
    window.SHADES_FAC = setF;
  })();

  /* ---- gallery filter + lightbox ---- */
  var lb = $('#lightbox'), lbItems = [], lbIdx = 0;
  function visibleLb() { return $$('[data-lb]').filter(function (x) { return !x.closest('.is-hidden'); }); }
  function openLightbox(el) { if (!lb) return; lbItems = visibleLb(); lbIdx = lbItems.indexOf(el); showLb(); lb.hidden = false; document.body.style.overflow = 'hidden'; $('[data-lb-close]', lb).focus(); }
  function showLb() { var it = lbItems[lbIdx]; if (!it) return; $('#lb-img').src = it.getAttribute('data-lb'); $('#lb-img').alt = it.getAttribute('data-cap') || ''; $('#lb-cap').textContent = it.getAttribute('data-cap') || ''; }
  function closeLightbox() { if (!lb || lb.hidden) return; lb.hidden = true; document.body.style.overflow = ''; }
  document.addEventListener('click', function (e) {
    var it = e.target.closest('[data-lb]'); if (it) { e.preventDefault(); openLightbox(it); return; }
    if (e.target.closest('[data-lb-close]')) closeLightbox();
    if (e.target.closest('[data-lb-next]')) { lbIdx = (lbIdx + 1) % lbItems.length; showLb(); }
    if (e.target.closest('[data-lb-prev]')) { lbIdx = (lbIdx - 1 + lbItems.length) % lbItems.length; showLb(); }
    var f = e.target.closest('[data-filter]');
    if (f) { var v = f.getAttribute('data-filter'); $$('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', x === f); }); $$('[data-cat]').forEach(function (m) { m.classList.toggle('is-hidden', v !== 'all' && m.getAttribute('data-cat') !== v); }); var none = $('[data-no-results]'); if (none) none.hidden = $$('[data-cat]').some(function (m) { return !m.classList.contains('is-hidden'); }); }
  });
  /* Gallery: fill whatever the photo grid leaves empty with the brand pattern. Each grid cell is checked for the space
     under the lowest photo in it; neighbouring gaps of the same height become one tile. Tiles are decoration: no link, no data-lb. */
  var mos = $('[data-mosaic-fill]');
  function fillMosaic() {
    if (!mos) return;
    $$('.mfill', mos).forEach(function (x) { x.remove(); });
    var cs = getComputedStyle(mos), cols = cs.gridTemplateColumns.split(' ').map(parseFloat), rows = cs.gridTemplateRows.split(' ').map(parseFloat);
    var gx = parseFloat(cs.columnGap) || 0, gy = parseFloat(cs.rowGap) || 0, W = mos.clientWidth, rtl = cs.direction === 'rtl';
    if (!cols.length || !rows.length || isNaN(cols[0]) || isNaN(rows[0])) return;
    var mr = mos.getBoundingClientRect();
    var tiles = $$('.mi', mos).filter(function (m) { return !m.classList.contains('is-hidden'); }).map(function (m) { var r = m.getBoundingClientRect(); return { l: r.left - mr.left, r: r.right - mr.left, t: r.top - mr.top, b: r.bottom - mr.top }; });
    if (!tiles.length) return;
    var gaps = [], y = 0;
    rows.forEach(function (rh) {
      var x = 0;
      cols.forEach(function (cw) {
        var l = rtl ? W - x - cw : x, top = y;
        tiles.forEach(function (t) { if (t.l < l + cw - 2 && t.r > l + 2 && t.t < y + rh - 2 && t.b > y + 2) top = Math.max(top, Math.min(t.b, y + rh) + (t.b < y + rh - 2 ? gy : 0)); });
        if (y + rh - top >= 56) gaps.push({ l: l, t: top, w: cw, h: y + rh - top });
        x += cw + gx;
      });
      y += rh + gy;
    });
    gaps.sort(function (a, b) { return a.t - b.t || a.l - b.l; });
    var merged = [];
    gaps.forEach(function (g) { var p = merged[merged.length - 1]; if (p && Math.abs(p.t - g.t) < 2 && Math.abs(p.h - g.h) < 2 && Math.abs(p.l + p.w + gx - g.l) < 2) p.w += gx + g.w; else merged.push(g); });
    merged.forEach(function (g) { var d = document.createElement('div'); d.className = 'mfill'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'left:' + g.l + 'px;top:' + g.t + 'px;width:' + g.w + 'px;height:' + g.h + 'px'; mos.appendChild(d); });
  }
  if (mos) {
    var mfT; var mfLater = function () { clearTimeout(mfT); mfT = setTimeout(fillMosaic, 80); };
    fillMosaic(); window.addEventListener('load', fillMosaic); window.addEventListener('resize', mfLater);
    $$('img', mos).forEach(function (im) { if (!im.complete) im.addEventListener('load', mfLater); });
    document.addEventListener('click', function (e) { if (e.target.closest('[data-filter]')) setTimeout(fillMosaic, 0); });
  }
  document.addEventListener('keydown', function (e) { if (lb && !lb.hidden) { if (e.key === 'ArrowRight') { lbIdx = (lbIdx + 1) % lbItems.length; showLb(); } if (e.key === 'ArrowLeft') { lbIdx = (lbIdx - 1 + lbItems.length) % lbItems.length; showLb(); } } });

  /* ---- events: dates relative to today, week strip ---- */
  (function () {
    var evs = $$('[data-ev-offset],[data-ev-fixed]'); var base = new Date();
    evs.forEach(function (el) {
      var fixed = el.getAttribute('data-ev-fixed'), d = fixed ? API.parse(fixed) : new Date(base); if (!fixed) d.setDate(d.getDate() + (+el.getAttribute('data-ev-offset'))); var iso = API.iso(d);
      el.setAttribute('data-ev-date', iso);
      var day = $('[data-ev-day]', el), mon = $('[data-ev-mon]', el), full = $('[data-ev-full]', el);
      if (day) day.textContent = d.getDate(); if (mon) mon.textContent = I.months[d.getMonth()].slice(0, isAr ? 6 : 3); if (full) full.textContent = fmtDate(iso);
    });
    /* an event leaves the list by itself the day after */
    var listed = $$('.efeat,.ecard'); evs = evs.filter(function (el) { var gone = el.getAttribute('data-ev-date') < today(); if (gone && listed.indexOf(el) >= 0) el.remove(); return !gone; });
    var none = $('[data-no-events]'); if (none) none.hidden = $$('.efeat,.ecard').length > 0;
    var week = $('#week'); if (week) {
      var has = {}; evs.forEach(function (el) { has[el.getAttribute('data-ev-date')] = true; });
      var h = ''; for (var i = 0; i < 7; i++) { var d = new Date(base); d.setDate(d.getDate() + i); var iso = API.iso(d), closed = (D.site.hours.closed_weekdays || []).indexOf(d.getDay()) >= 0; h += '<div class="wday' + (has[iso] ? ' has' : '') + (i === 0 ? ' today' : '') + (closed ? ' closed' : '') + '" title="' + esc(fmtDate(iso)) + '"><b>' + d.getDate() + '</b><span>' + (isAr ? I.days[d.getDay()] : I.daysShort[d.getDay()]) + '</span></div>'; }
      week.innerHTML = h;
    }
    $$('[data-ics]').forEach(function (b) { b.addEventListener('click', function () {
      var el = b.closest('[data-ev-offset],[data-ev-fixed]') || b, iso = el.getAttribute('data-ev-date') || b.getAttribute('data-ics-date') || today();
      downloadIcs(b.getAttribute('data-ics'), iso, b.getAttribute('data-ics-desc') || '');
    }); });
    $$('[data-share]').forEach(function (b) { b.addEventListener('click', function () {
      var data = { title: document.title, url: location.href };
      if (navigator.share) navigator.share(data).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { toast(I.copied); });
    }); });
  })();
  function downloadIcs(title, iso, desc) {
    var dt = iso.replace(/-/g, '');
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shades Beach//EN', 'BEGIN:VEVENT', 'UID:' + Date.now() + '@shadesbeach.com', 'DTSTART;VALUE=DATE:' + dt, 'SUMMARY:' + title, 'LOCATION:Shades Beach, Durrat Al Arous, Jeddah', 'DESCRIPTION:' + (desc || '').replace(/\n/g, '\\n'), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a'); a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics); a.download = I.ical; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---- forms ---- */
  function toAscii(s) { return String(s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }); }
  var V = {
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); },
    phone: function (v) { var s = toAscii(v).replace(/[\s\-()]/g, ''); return /^(?:\+9665\d{8}|009665\d{8}|05\d{8}|9665\d{8})$/.test(s); },
    id: function (v) { return /^[A-Za-z0-9]{6,20}$/.test(toAscii(v).trim()); },
    password: function (v) { return v.length >= 8; },
    newpass: function (v) { return v.length >= 8 && /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v) && /[!@#$%^&*()_+=.,\-]/.test(v) && /^[A-Za-z\d!@#$%^&*()_+=.,\-]+$/.test(v); }, /* the rule of Shades' accounts */
    dob: function (v) { return /^\d{4}-\d{2}-\d{2}$/.test(v); }
  };
  function validateField(f) {
    var input = f.querySelector('input,select,textarea'); if (!input) return true;
    var rule = f.getAttribute('data-v'), v = input.type === 'checkbox' ? (input.checked ? 'on' : '') : (input.value || ''), ok = true, msg = '';
    if (input.required && !v.trim()) { ok = false; msg = I.required; }
    else if (v && rule && V[rule] && !V[rule](v)) { ok = false; msg = I['invalid' + rule.charAt(0).toUpperCase() + rule.slice(1)] || I.required; }
    if (ok && input.type === 'file' && input.files && input.files[0] && !/^image\/(jpeg|png)$/.test(input.files[0].type)) { ok = false; msg = I.photoType; }
    if (rule === 'match') { var other = f.getAttribute('data-match'); if (other && v !== (document.getElementById(other) || {}).value) { ok = false; msg = I.passwordMismatch; } }
    f.classList.toggle('is-err', !ok); var m = f.querySelector('.err-msg'); if (m) m.textContent = msg;
    if (!ok) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return ok;
  }
  function validateAll(root) { var ok = true, first = null; $$('.field', root).forEach(function (f) { if (!validateField(f)) { ok = false; first = first || f; } }); if (first) { first.querySelector('input,select,textarea').focus(); } return ok; }
  document.addEventListener('input', function (e) { var f = e.target.closest('.field.is-err'); if (f) validateField(f); });
  document.addEventListener('blur', function (e) { var f = e.target.closest && e.target.closest('.field'); if (f && e.target.value) validateField(f); }, true);

  window.SHADES = { $: $, $$: $$, esc: esc, fmtMoney: fmtMoney, fmtDate: fmtDate, today: today, guestsLabel: guestsLabel, nightsLabel: nightsLabel, total: total, adults: adults, CATS: CATS, params: params, store: store, slotByName: slotByName, L: L,
    track: track, toast: toast, openSheet: openSheet, closeSheet: closeSheet, openLauncher: openLauncher, Calendar: Calendar, GuestStepper: GuestStepper, guestSummary: guestSummary, pickDate: pickDate, pickGuests: pickGuests, pickNights: pickNights, pickSlot: pickSlot,
    validateField: validateField, validateAll: validateAll, toAscii: toAscii, downloadIcs: downloadIcs, goodDate: goodDate };
})();
/* ---- stay search bar, stay calendar previews, membership filters ---- */
(function () {
  'use strict';
  var D = window.SHADES_DATA, I = D.i18n, API = window.SHADES_API, S = window.SHADES; if (!S) return;
  var $ = S.$, $$ = S.$$;
  var bar = $('[data-stay-search]');
  if (bar) {
    var st = { type: $('[data-ss-type]', bar).value, checkin: null, nights: 1, guests: 2 }, find = $('[data-find-stay]', bar);
    function link() { var q = new URLSearchParams({ type: st.type }); if (st.checkin) { q.set('in', st.checkin); q.set('nights', st.nights); } q.set('guests', st.guests); find.href = D.routes['book-stay'] + '?' + q.toString(); }
    function showAll() {
      $('[data-out="checkin"]', bar).textContent = st.checkin ? S.fmtDate(st.checkin, true) : I.selectDate;
      $('[data-out="nights"]', bar).textContent = S.nightsLabel(st.nights); $('[data-out="sguests"]', bar).textContent = S.guestsLabel(st.guests); link();
    }
    $('[data-ss-type]', bar).addEventListener('change', function () {
      st.type = this.value; st.guests = Math.min(st.guests, API.maxGuests(st.type));
      if (st.checkin && API.mode !== 'wordpress' && !API.isOpenDate(st.checkin, st.type)) st.checkin = null;
      if (st.checkin) st.nights = Math.min(st.nights, API.maxNights(st.checkin, st.type));
      showAll();
    });
    $('[data-fld="checkin"]', bar).addEventListener('click', function () { S.pickDate('stay', st.checkin, st.nights, function (iso) { st.checkin = iso; st.nights = Math.min(st.nights, API.maxNights(iso, st.type)); showAll(); }, I.checkIn, st.type, st.guests); });
    $('[data-fld="nights"]', bar).addEventListener('click', function () { S.pickNights(st.checkin ? API.maxNights(st.checkin, st.type) : 14, st.nights, function (n) { st.nights = n; showAll(); }, st.type); });
    $('[data-fld="sguests"]', bar).addEventListener('click', function () { S.pickGuests('stay', { guests: st.guests }, function (c) { st.guests = c.guests || 1; showAll(); }, null, st.type); });
    find.addEventListener('click', function () { S.track('availability_search', { product: 'stay', type: st.type }); });
    link();
  }
  $$('[data-cal-preview]').forEach(function (c) {
    var type = c.getAttribute('data-cal-preview');
    if (API.mock) draw(); else API.ready.then(draw); /* connected: wait for today's open dates */
    function draw() { new S.Calendar(c, { mode: 'stay', onSelect: function (iso) { location.href = D.routes['book-stay'] + '?type=' + type + '&in=' + iso + '&nights=1&guests=2'; } }); }
  });
  var mf = $('[data-mfilters]');
  if (mf) {
    var months = +(S.params().get('months') || 12), variant = 'ladies', tierParam = S.params().get('tier');
    function apply() {
      $$('[data-months-btn]', mf).forEach(function (b) { b.setAttribute('aria-selected', +b.getAttribute('data-months-btn') === months); });
      $$('[data-variant-btn]', mf).forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-variant-btn') === variant); });
      var shown = 0;
      $$('.mcard').forEach(function (card) {
        var ok = +card.getAttribute('data-months') === months && (!card.getAttribute('data-variant') || card.getAttribute('data-variant') === variant);
        card.hidden = !ok; if (ok) shown++;
        card.classList.toggle('is-sel', ok && tierParam && card.getAttribute('data-tier') === tierParam);
      });
      var none = $('[data-mnone]'); if (none) none.hidden = shown > 0;
      $$('[data-cmp-months]').forEach(function (tbl) { tbl.hidden = +tbl.getAttribute('data-cmp-months') !== months; });
      var vn = $('[data-variant-note]'); if (vn) vn.hidden = months === 12;
    }
    $$('[data-months-btn]', mf).forEach(function (b) { b.addEventListener('click', function () { months = +b.getAttribute('data-months-btn'); if (months !== 12 && variant === 'gentlemen') variant = 'ladies'; apply(); S.track('membership_viewed', { months: months }); }); });
    $$('[data-variant-btn]', mf).forEach(function (b) { b.addEventListener('click', function () { variant = b.getAttribute('data-variant-btn'); if (variant === 'gentlemen') months = 12; apply(); }); });
    apply();
    if (tierParam) { var target = $('.mcard.is-sel'); if (target) setTimeout(function () { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 300); }
  }
})();
