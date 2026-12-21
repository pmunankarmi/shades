/* My Shades: the guest's own page. A DESIGN, shown on the demo only (flows.js sends the real site to the sign-in).
   sample() has the shape of what the booking system's next version describes (GetMe: profile, memberships, companions,
   upcoming and past bookings with what can be done to each). When that version is online, sample() is replaced by the call
   and the buttons by CreateChangeRequest, WithdrawChangeRequest, CreateMyPaymentRequest, UpdateMe and ForgetCompanion. */
(function () {
  'use strict';
  var S = window.SHADES, API = window.SHADES_API, D = window.SHADES_DATA, $ = S && S.$, $$ = S && S.$$;
  if (!S || !API.mock) return;
  var isAr = D.lang === 'ar', esc = S.esc, L = S.L, IMG = document.querySelector('script[src*="js/api.js"]').src.replace(/js\/api\.js.*/, 'img/');
  function T(en, ar) { return isAr ? ar : en; }

  /* ================= sign in with a code ================= */
  (function () {
    var f = $('#code-form'); if (!f) return;
    if (S.store('user')) { location.replace(D.routes.my); return; } /* already signed in: straight to the page */
    var one = $('[data-c1]', f), two = $('[data-c2]', f), code = $('#code-in'), cells = $$('[data-cells] i', f), wait = $('[data-again]', f), mail = '', tick;
    function paint() { var v = code.value; cells.forEach(function (c, i) { c.textContent = v[i] || ''; c.classList.toggle('is-next', document.activeElement === code && i === Math.min(v.length, 5)); }); }
    function count(n) {
      clearInterval(tick);
      function show() { wait.disabled = n > 0; wait.textContent = n > 0 ? T('Send a new code in ' + n + 's', 'يمكنك طلب رمز جديد بعد ' + n + ' ثانية') : T('Send a new code', 'إرسال رمز جديد'); }
      show(); tick = setInterval(function () { n--; show(); if (n <= 0) clearInterval(tick); }, 1000);
    }
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!two.hidden) return; if (!S.validateAll(one)) return;
      mail = $('#code-email').value.trim(); $('[data-c-mail]', f).textContent = mail; one.hidden = true; two.hidden = false; code.value = ''; paint(); code.focus(); count(30);
    });
    code.addEventListener('input', function () {
      code.value = S.toAscii(code.value).replace(/\D/g, '').slice(0, 6); paint();
      if (code.value.length === 6) { code.disabled = true; f.classList.add('is-in'); S.store('user', { email: mail }); setTimeout(function () { location.href = D.routes.my; }, 700); }
    });
    ['focus', 'blur', 'click'].forEach(function (n) { code.addEventListener(n, paint); });
    wait.addEventListener('click', function () { code.value = ''; paint(); code.focus(); count(30); S.toast(T('New code sent', 'أرسلنا رمزًا جديدًا')); });
    $('[data-c-back]', f).addEventListener('click', function () { two.hidden = true; one.hidden = false; $('#code-email').focus(); });
  })();

  var root = $('#my-shades'); if (!root) return;

  /* ================= the sample guest ================= */
  var VAT = D.pricing.vat_rate || 0.15, TODAY = S.today();
  function seek(from, step, ok) { var d = from; for (var i = 0; i < 90; i++) { if (ok(d)) return d; d = API.addDays(d, step); } return from; }
  function dow(d) { return API.parse(d).getDay(); }
  function visitTotal(b) { var q = API.quoteVisit(b.date, b.slot, b.counts); return q ? q.total : 0; }
  function stayTotal(b) { var q = API.quoteStay(b.type, b.date, b.nights); return q ? q.total : 0; }
  function priced(b) { b.total = b.kind === 'visit' ? visitTotal(b) : stayTotal(b); return b; }
  function sample() {
    var u = S.store('user');
    function opens(d, n, type) { for (var i = 0; i < n; i++) if (!API.isOpenDate(API.addDays(d, i), type)) return false; return true; }
    var first = seek(API.addDays(TODAY, 6), 1, function (d) { return dow(d) === 4; }), later = API.addDays(first, 3);
    /* two nights on dates that are open in the calendar; past the end of the saved dates, any two weekday nights */
    var nights = seek(later, 1, function (d) { return opens(d, 2, 'chalet-1') && API.quoteStay('chalet-1', d, 2); });
    if (!API.quoteStay('chalet-1', nights, 2)) nights = seek(later, 1, function (d) { return dow(d) === 2; });
    return {
      me: { first: T('Noura', 'نورة'), last: T('Al Harbi', 'الحربي'), email: u && u.email || 'noura@example.com', phone: '+966 50 000 0000', news: true },
      member: { tier: 'solo', months: 12, number: '10026042', until: API.addDays(TODAY, 212) },
      people: [T('Sara Al Harbi', 'سارة الحربي'), T('Lina Al Harbi', 'لينا الحربي'), T('Reem Al Zahrani', 'ريم الزهراني')],
      upcoming: [
        priced({ id: 4821, kind: 'visit', state: 'paid', slot: 'Before6PM', date: first, counts: { ladies: 2, kids: 1 } }),
        priced({ id: 4856, kind: 'stay', state: 'topay', type: 'chalet-1', nights: 2, guests: 2, date: nights })
      ],
      past: [
        priced({ id: 4610, kind: 'visit', slot: 'After6PM_Dinner', date: seek(API.addDays(TODAY, -12), -1, function (d) { return dow(d) === 5; }), counts: { ladies: 4 } }),
        priced({ id: 4392, kind: 'stay', type: 'glamp-1', nights: 1, guests: 2, date: seek(API.addDays(TODAY, -44), -1, function (d) { return dow(d) === 4; }) }),
        priced({ id: 4177, kind: 'visit', slot: 'Before6PM', date: seek(API.addDays(TODAY, -75), -1, function (d) { return dow(d) === 6; }), counts: { ladies: 3, kids: 2 } })
      ]
    };
  }
  var A = sample();

  /* ================= words and pictures ================= */
  /* the same beach at the hour of the booking: morning light for a day visit, lanterns for a night */
  var HOUR = { Before6PM: 'b-0900', PremiumSlot: 'b-1730', After6PM_NoDinner: 'b-2000', After6PM_Dinner: 'b-2300' }, STAY = { 'chalet-1': 'card-chalets', 'glamp-1': 'glamping-ext-morning' };
  function shot(b) { return b.kind === 'visit' ? HOUR[b.slot] || 'b-1300' : STAY[b.type] || 'hero-stay'; }
  function pic(name, w) { return IMG + name + '-' + (w || 1200) + '.webp'; }
  function what(b) { return b.kind === 'visit' ? L(S.slotByName(b.slot).label) : L(API.stayType(b.type).name); }
  function who(b) { return S.guestsLabel(b.kind === 'visit' ? S.total(b.counts) : b.guests); }
  function year(d) { return d.slice(0, 4) === TODAY.slice(0, 4) ? '' : ' ' + d.slice(0, 4); }
  function day(d) { return S.fmtDate(d) + year(d); }
  function when(b) { return b.kind === 'visit' ? day(b.date) : T(S.fmtDate(b.date) + ' to ' + day(API.addDays(b.date, b.nights)), 'من ' + S.fmtDate(b.date) + ' إلى ' + day(API.addDays(b.date, b.nights))); }
  function away(d) {
    var n = Math.round((API.parse(d) - API.parse(TODAY)) / 864e5);
    if (!isAr) return n === 1 ? 'Tomorrow' : 'In ' + n + ' days';
    return n === 1 ? 'غدًا' : n === 2 ? 'بعد يومين' : n <= 10 ? 'بعد ' + n + ' أيام' : 'بعد ' + n + ' يومًا';
  }
  function asked(b) {
    var r = b.req; if (!r) return '';
    var t = r.kind === 'cancel' ? T('You asked to cancel.', 'طلبت إلغاء الحجز.') : T('You asked to move to ', 'طلبت تغيير الموعد إلى ') + esc(r.kind2 === 'stay' ? when(r) : day(r.date) + T(', ', '، ') + what(r)) + '.';
    return '<p class="my-asked"><span>' + t + ' ' + T('Waiting for Shades.', 'بانتظار ردّ شيدز.') + '</span><button type="button" class="linkish" data-undo="' + b.id + '">' + T('Withdraw request', 'سحب الطلب') + '</button></p>';
  }
  function acts(b) {
    return b.req ? '' : '<button type="button" class="linkish" data-change="' + b.id + '">' + T('Change', 'تعديل') + '</button><button type="button" class="linkish" data-cancel="' + b.id + '">' + T('Cancel', 'إلغاء') + '</button>';
  }
  var STATE = { paid: T('Paid', 'مدفوع'), topay: T('Approved, waiting for payment', 'تمت الموافقة، بانتظار السداد') };

  /* ================= drawing ================= */
  function hello() { var h = new Date().getHours(); return (h >= 4 && h < 12 ? T('Good morning', 'صباح الخير') : h >= 12 && h < 17 ? T('Good afternoon', 'طاب يومك') : T('Good evening', 'مساء الخير')) + T(', ', '، ') + A.me.first + '.'; }
  function drawNext() {
    var b = A.upcoming[0], n = shot(b);
    $('[data-next]').innerHTML = '<picture><source media="(max-width:899px)" srcset="' + pic(n + (/^b-/.test(n) ? '-p' : '')) + '"><img src="' + pic(n, 1800) + '" alt=""></picture><div class="my-next-in"><span class="my-away">' + away(b.date) + '</span>' +
      '<h2 class="display">' + esc(S.fmtDate(b.date)) + '</h2><p class="my-what">' + esc(what(b)) + T(', ', '، ') + '<span class="num">' + esc(L(S.slotByName(b.slot).time)) + '</span></p><p class="my-sub">' + [who(b), T(S.fmtMoney(b.total) + ', paid', 'المبلغ المدفوع ' + S.fmtMoney(b.total)), T('Booking ', 'الحجز رقم ') + b.id].map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</p>' +
      asked(b) + '<div class="my-acts">' + '<button type="button" class="btn btn-primary" data-ics="' + b.id + '"><span>' + T('Add to calendar', 'أضف إلى التقويم') + '</span></button>' + (b.req ? '' : '<button type="button" class="btn btn-ghost" data-change="' + b.id + '"><span>' + T('Change the day', 'تغيير يوم الزيارة') + '</span></button>') + (b.req ? '' : '<button type="button" class="my-quiet" data-cancel="' + b.id + '">' + T('Cancel', 'إلغاء') + '</button>') + '</div></div>';
  }
  function row(b, past) {
    return '<li class="my-row"><img src="' + pic(shot(b), 640) + '" alt="" loading="lazy"><div class="my-row-t"><h3>' + esc(what(b)) + '</h3><p>' + esc(when(b)) + '</p><p class="muted">' + esc(who(b)) + (b.state ? '<span class="my-state is-' + b.state + '">' + STATE[b.state] + '</span>' : '') + '</p>' + asked(b) + '</div><b class="my-sum num">' + S.fmtMoney(b.total) + '</b><div class="my-row-a">' +
      (past ? '<a class="btn btn-outline btn-sm" href="' + again(b) + '"><span>' + T('Book again', 'احجز مجددًا') + '</span></a>' : (b.state === 'topay' && !b.req ? '<button type="button" class="btn btn-primary btn-sm" data-pay="' + b.id + '"><span>' + T('Pay now', 'ادفع الآن') + '</span></button>' : '') + acts(b)) + '</div></li>';
  }
  function again(b) { return b.kind === 'visit' ? D.routes.visit + '?slot=' + b.slot : D.routes['book-stay'] + '?type=' + b.type + '&guests=' + b.guests + '&nights=' + b.nights; }
  function drawLists() {
    var rest = A.upcoming.slice(1); $('[data-coming]').hidden = !rest.length;
    $('[data-coming-list]').innerHTML = rest.map(function (b) { return row(b); }).join(''); $('[data-past-list]').innerHTML = A.past.map(function (b) { return row(b, 1); }).join('');
  }
  function tierName() { var m = D.memberships.tiers.filter(function (x) { return x.id === A.member.tier; })[0]; return L(m.label) + T(', ', '، ') + T('1 year', 'سنة كاملة'); }
  function cardInner() {
    var m = A.member;
    return '<div class="mc-top"><img class="mc-logo" src="' + IMG.replace('/img/', '/brand/') + 'logo-primary-white.svg" alt="Shades Beach"></div><div class="mc-qr">' + $('#my-qr').innerHTML + '</div><div class="mc-low"><b>' + esc(A.me.first + ' ' + A.me.last) + '</b><span>' + esc(tierName()) + '</span><dl><div><dt>' + T('Member number', 'رقم العضوية') + '</dt><dd class="num">' + m.number + '</dd></div><div><dt>' + T('Valid until', 'سارية حتى') + '</dt><dd>' + esc(API.parse(m.until).getDate() + ' ' + D.i18n.months[API.parse(m.until).getMonth()] + ' ' + m.until.slice(0, 4)) + '</dd></div></dl></div>';
  }
  function drawCard() { $('[data-card]').innerHTML = cardInner(); }
  function drawPeople() {
    $('[data-people]').innerHTML = A.people.length ? A.people.map(function (p, i) { return '<li><span>' + esc(p) + '</span><button type="button" class="linkish" data-forget="' + i + '" aria-label="' + esc(T('Remove ', 'إزالة') + p) + '">' + T('Remove', 'إزالة') + '</button></li>'; }).join('') : '<li class="muted">' + T('Nobody saved.', 'لم تُحفظ بيانات أي مرافق بعد.') + '</li>';
  }
  function drawMe(edit) {
    var m = A.me, box = $('[data-me]');
    function kv(k, v, ltr) { return '<div><span>' + k + '</span><b' + (ltr ? ' dir="ltr"' : '') + '>' + esc(v) + '</b></div>'; }
    function inp(id, k, v, type, ltr) { return '<div class="field" data-v="' + type + '"><label for="' + id + '">' + k + '</label><input class="input" id="' + id + '" value="' + esc(v) + '" required' + (ltr ? ' dir="ltr"' : '') + '><span class="err-msg" role="alert"></span></div>'; }
    if (!edit) {
      box.innerHTML = '<div class="kv">' + kv(T('Name', 'الاسم'), m.first + ' ' + m.last) + kv(T('Phone', 'الهاتف'), m.phone, 1) + kv(T('Email', 'البريد الإلكتروني'), m.email, 1) + kv(T('Offers by email', 'العروض عبر البريد الإلكتروني'), m.news ? T('Yes', 'نعم') : T('No', 'لا')) + '</div><button type="button" class="btn btn-outline btn-sm" data-edit><span>' + T('Edit my details', 'تعديل بياناتي') + '</span></button>';
      return;
    }
    box.innerHTML = '<form novalidate data-me-form><div class="my-2f">' + inp('me-first', T('First name', 'الاسم الأول'), m.first, 'text') + inp('me-last', T('Last name', 'اسم العائلة'), m.last, 'text') + '</div>' + inp('me-phone', T('Phone', 'الهاتف'), m.phone, 'phone', 1) +
      '<label class="check" for="me-news"><input type="checkbox" id="me-news"' + (m.news ? ' checked' : '') + '><span>' + T('Send me offers by email', 'أرغب في تلقّي العروض عبر البريد الإلكتروني') + '</span></label><div class="btn-row"><button class="btn btn-primary btn-sm" type="submit"><span>' + T('Save', 'حفظ') + '</span></button><button type="button" class="linkish" data-noedit>' + T('Back', 'رجوع') + '</button></div></form>';
    $('#me-first').focus();
  }
  function drawHello() { $('[data-hello]').textContent = hello(); }
  function drawBookings() { drawNext(); drawLists(); }
  function find(id) { return A.upcoming.filter(function (b) { return b.id === +id; })[0]; }

  /* ================= sheets ================= */
  var X = '<button type="button" class="tool tool-ic" data-sheet-close aria-label="' + T('Close', 'إغلاق') + '"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  function sheet(title, html) { var w = document.createElement('div'); w.className = 'my-sheet'; w.innerHTML = '<div class="sheet-h"><h3>' + esc(title) + '</h3>' + X + '</div>' + html; return w; }

  function change(b) {
    var n = { id: b.id, kind: b.kind, kind2: b.kind, date: b.date, slot: b.slot, counts: b.counts, type: b.type, nights: b.nights, guests: b.guests };
    var w = sheet(b.kind === 'visit' ? T('Change your visit', 'تعديل زيارتك') : T('Change your stay', 'تعديل إقامتك'), (b.kind === 'visit' ? '<div class="my-sky" aria-hidden="true">' + Object.keys(HOUR).map(function (k) { return '<img src="' + pic(HOUR[k], 1200) + '" alt="" data-k="' + k + '">'; }).join('') + '</div><div class="my-slots" data-slots></div>' : '') + '<div class="cal" data-cal></div>' +
      (b.kind === 'visit' ? '' : '<div class="chips my-nights" data-nights></div>') + '<div class="sheet-foot my-foot"><p data-sum></p><button type="button" class="btn btn-primary btn-block" data-send><span>' + T('Ask for this change', 'طلب التعديل') + '</span></button><p class="tiny muted">' + T('Your booking stays as it is until Shades says yes.', 'يبقى حجزك كما هو إلى أن توافق شيدز على التعديل.') + '</p></div>');
    function same() { return n.date === b.date && n.slot === b.slot && n.nights === b.nights; }
    function paint() {
      $$('.my-sky img', w).forEach(function (i) { i.classList.toggle('is-on', i.getAttribute('data-k') === n.slot); });
      var sl = $('[data-slots]', w); if (sl) sl.innerHTML = D.timeslots.filter(function (s) { return !s.date || s.date === n.date; }).sort(function (x, y) { return x.order - y.order; }).map(function (s) { var q = API.quoteVisit(n.date, s.name, n.counts); return q ? '<button type="button" data-s="' + esc(s.name) + '" aria-pressed="' + (s.name === n.slot) + '"><b>' + esc(L(s.label)) + '</b><span class="num">' + esc(L(s.time)) + '</span></button>' : ''; }).join('');
      var nt = $('[data-nights]', w); if (nt) { var mx = Math.min(5, API.maxNights(n.date, n.type)), h = ''; n.nights = Math.min(n.nights, mx); for (var i = 1; i <= mx; i++) h += '<button type="button" class="chip" data-n="' + i + '" aria-pressed="' + (i === n.nights) + '">' + S.nightsLabel(i) + '</button>'; nt.innerHTML = h; }
      priced(n); var df = n.total - b.total;
      $('[data-sum]', w).innerHTML = '<b>' + esc(b.kind === 'visit' ? S.fmtDate(n.date) + T(', ', '، ') + what(n) : when(n)) + '</b><span>' + S.fmtMoney(n.total) + (same() ? '' : df ? '<small>' + (df > 0 ? T(S.fmtMoney(df) + ' more', 'زيادة قدرها ' + S.fmtMoney(df)) : T(S.fmtMoney(-df) + ' less', 'انخفاض قدره ' + S.fmtMoney(-df))) + '</small>' : '<small>' + T('Same price', 'السعر نفسه') + '</small>') + '</span>';
      $('[data-send]', w).disabled = same();
    }
    w.addEventListener('click', function (e) {
      var s = e.target.closest('[data-s]'), k = e.target.closest('[data-n]');
      if (s) { n.slot = s.getAttribute('data-s'); paint(); $('[data-s="' + n.slot + '"]', w).focus({ preventScroll: true }); }
      if (k) { n.nights = +k.getAttribute('data-n'); paint(); cal(); }
      if (e.target.closest('[data-send]')) { b.req = n; S.closeSheet(); drawBookings(); S.toast(T('Request sent', 'أرسلنا طلبك')); }
    });
    function cal() { new S.Calendar($('[data-cal]', w), { mode: b.kind === 'visit' ? 'visit' : 'stay', type: b.type, selected: n.date, nights: n.nights, onSelect: function (d) { n.date = d; if (n.slot && !API.quoteVisit(d, n.slot, n.counts)) n.slot = 'Before6PM'; paint(); } }); }
    S.openSheet(w); cal(); paint();
  }
  function cancel(b) {
    var w = sheet(T('Cancel this booking?', 'هل تريد إلغاء هذا الحجز؟'), '<p>' + esc(what(b)) + '<br>' + esc(when(b)) + '</p><p class="muted">' + T('Shades checks the request and any refund follows the ', 'سنراجع طلبك، ويخضع أي مبلغ يُردّ إليك ') + '<a class="linkish" href="' + D.routes.refunds + '">' + T('refund policy', 'لسياسة الاسترداد') + '</a>.</p><div class="my-2b"><button type="button" class="btn btn-dark" data-yes><span>' + T('Ask to cancel', 'طلب الإلغاء') + '</span></button><button type="button" class="btn btn-outline" data-sheet-close><span>' + T('Keep my booking', 'الاحتفاظ بحجزي') + '</span></button></div>');
    $('[data-yes]', w).addEventListener('click', function () { b.req = { kind: 'cancel' }; S.closeSheet(); drawBookings(); S.toast(T('Request sent', 'أرسلنا طلبك')); });
    S.openSheet(w);
  }
  function bigCard() { var w = sheet(T('My member card', 'بطاقة عضويتي'), '<div class="my-card is-big">' + cardInner() + '</div>'); S.openSheet(w); }

  /* ================= actions ================= */
  root.addEventListener('click', function (e) {
    function on(a) { var x = e.target.closest('[' + a + ']'); return x ? x.getAttribute(a) || true : null; }
    var v;
    if ((v = on('data-change'))) change(find(v));
    else if ((v = on('data-cancel'))) cancel(find(v));
    else if ((v = on('data-undo'))) { delete find(v).req; drawBookings(); S.toast(T('Your booking stays as it was', 'لم يطرأ أي تغيير على حجزك')); }
    else if ((v = on('data-pay'))) S.toast(T("Shades' payment page opens here", 'تُفتح هنا صفحة الدفع الخاصة بشيدز'));
    else if ((v = on('data-ics'))) { var b = find(v); S.downloadIcs('Shades Beach', b.date, what(b) + ', ' + who(b)); }
    else if ((v = on('data-forget'))) { A.people.splice(+v, 1); drawPeople(); }
    else if (on('data-edit')) drawMe(true);
    else if (on('data-noedit')) drawMe();
    else if (on('data-card-open')) bigCard();
    else if (on('data-out')) { S.store('user', null); location.href = D.routes.login; }
  });
  root.addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target; if (!S.validateAll(f)) return;
    A.me.first = $('#me-first').value.trim(); A.me.last = $('#me-last').value.trim(); A.me.phone = $('#me-phone').value.trim(); A.me.news = $('#me-news').checked;
    drawMe(); drawHello(); drawCard(); S.toast(T('Saved', 'تم الحفظ'));
  });
  drawHello(); drawBookings(); drawCard(); drawPeople(); drawMe();
})();
