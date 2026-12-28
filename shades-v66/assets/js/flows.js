/* Shades Beach transactional flows: day-access checkout, stay checkout, membership application,
   account. Short flows: pick, review, details, confirm. Requests go through SHADES_API, which decides
   whether they are really sent (see api.js). */
(function () {
  'use strict';
  var D = window.SHADES_DATA, I = D.i18n, API = window.SHADES_API, S = window.SHADES;
  if (!S) return;
  var $ = S.$, $$ = S.$$, esc = S.esc, isAr = D.lang === 'ar';
  function L(o) { return S.L(o); }
  function ico(n) { var p = { check: 'M5 12.5l4.5 4.5L19 7.5', arrow: 'M5 12h14M13 6l6 6-6 6', cal: 'M3 5h18M8 3v4M16 3v4M3 9h18v11H3z', users: 'M2.5 20a6.5 6.5 0 0 1 13 0M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3', moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z', info: 'M12 11v5M12 8h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', alert: 'M12 10v4M12 17h.01M12 3l9.5 17h-19z' }[n]; return '<svg class="ic' + (n === 'arrow' ? ' flip' : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + p + '"/></svg>'; }
  function fld(key, label, value, icon) { return '<button type="button" class="fld-btn" data-fld="' + key + '">' + ico(icon) + '<span class="fl"><b>' + esc(label) + '</b><span data-out="' + key + '">' + esc(value) + '</span></span></button>'; }
  function field(id, label, opts) {
    opts = opts || {};
    var req = opts.required !== false, type = opts.type || 'text', extra = opts.attrs || '', inner;
    if (opts.options) inner = '<select class="select" id="' + id + '" name="' + id + '" ' + (req ? 'required' : '') + ' ' + extra + '><option value="">' + (isAr ? 'اختر' : 'Select') + '</option>' + opts.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (opts.value === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
    else inner = '<input class="input" id="' + id + '" name="' + id + '" type="' + type + '" ' + (req ? 'required' : '') + ' value="' + esc(opts.value || '') + '" ' + (opts.placeholder ? 'placeholder="' + esc(opts.placeholder) + '"' : '') + ' ' + (opts.autocomplete ? 'autocomplete="' + opts.autocomplete + '"' : '') + ' ' + (opts.inputmode ? 'inputmode="' + opts.inputmode + '"' : '') + ' ' + extra + '>';
    return '<div class="field" ' + (opts.v ? 'data-v="' + opts.v + '"' : '') + (opts.match ? ' data-match="' + opts.match + '"' : '') + '><label for="' + id + '">' + esc(label) + (req ? ' <span class="req" aria-hidden="true">*</span>' : '') + '</label>' + inner + (opts.hint ? '<span class="hint">' + esc(opts.hint) + '</span>' : '') + '<span class="err-msg" role="alert"></span></div>';
  }
  function guestBlock(prefix, title, o) {
    o = o || {};
    var ages = o.ages || [['19-30', '19–30'], ['30+', '30+']];
    return '<div class="card"><h3>' + esc(title) + '</h3><div class="grid-2">' +
      field(prefix + '-first', isAr ? 'الاسم الأول' : 'First name', { autocomplete: 'given-name', value: o.first }) +
      field(prefix + '-last', isAr ? 'اسم العائلة' : 'Last name', { autocomplete: 'family-name', value: o.last }) +
      field(prefix + '-gender', isAr ? 'الجنس' : 'Gender', { options: [['Male', isAr ? 'ذكر' : 'Male'], ['Female', isAr ? 'أنثى' : 'Female']], value: o.gender }) +
      field(prefix + '-age', isAr ? 'الفئة العمرية' : 'Age group', { options: ages, value: o.age }) +
      field(prefix + '-id', isAr ? 'رقم الهوية أو جواز السفر' : 'ID / passport number', { v: 'id', value: o.id }) +
      (o.contact !== false ? field(prefix + '-phone', isAr ? 'رقم الجوّال' : 'Mobile number', { v: 'phone', type: 'tel', autocomplete: 'tel', placeholder: '05XXXXXXXX', inputmode: 'tel', value: o.phone, attrs: 'dir="ltr"' }) + field(prefix + '-email', isAr ? 'البريد الإلكتروني' : 'Email', { v: 'email', type: 'email', autocomplete: 'email', value: o.email, attrs: 'dir="ltr"' }) : '') +
      '</div></div>';
  }
  /* what was typed, back into the form when a guest returns to the step */
  function typed(g) { return Object.assign({ first: g.forename, last: g.surname, id: g.ID }, g); }
  function read(prefix, contact) { var g = { forename: val(prefix + '-first'), surname: val(prefix + '-last'), gender: val(prefix + '-gender'), age: val(prefix + '-age'), ID: val(prefix + '-id') }; if (contact !== false) { g.phone = val(prefix + '-phone'); g.email = val(prefix + '-email'); } return g; }
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  function stepper(root, steps, cur) { if (!root) return; root.innerHTML = steps.map(function (s, i) { return '<span class="step' + (i < cur ? ' is-done' : i === cur ? ' is-on' : '') + '" ' + (i === cur ? 'aria-current="step"' : '') + '><i>' + (i < cur ? '✓' : i + 1) + '</i>' + esc(s) + '</span>'; }).join(''); }
  function termsBox(kind) { /* kinds: day, stay (chalets and glamping), hotel, member */
    var rules = isAr ? {
      day: ['قيمة التذكرة اليومية غير قابلة للاسترداد، ويمكن تغيير الموعد حسب التوافر.', 'على كل ضيف إبراز وثيقة هوية رسمية سارية المفعول عند الاستقبال.', 'يُمنع إدخال المأكولات والمشروبات من الخارج.'],
      stay: ['يُدفع عند الوصول مبلغ تأمين نقدي قدره 500 ريال سعودي.', 'نرسل إليك التأكيد وعرض السعر عبر البريد الإلكتروني، ويُشترط السداد خلال 24 ساعة.', 'يُشترط للنظر في طلب الاسترداد إبلاغنا قبل الموعد بـ24 ساعة على الأقل.'],
      hotel: ['سنؤكّد لك حجز الغرفة وسعرها عبر البريد الإلكتروني قبل سداد أي مبلغ.', 'على كل ضيف إبراز وثيقة هوية رسمية سارية المفعول عند الوصول.'],
      member: ['نراجع كل طلب عضوية ونبلغ مقدّمه بالقرار عبر البريد الإلكتروني.', 'لا يجوز بيع العضوية أو نقلها إلى شخص آخر.', 'كل عضو مسؤول عن ضيوفه.']
    } : {
      day: ['Day access is non-refundable; rescheduling is subject to availability.', 'Valid official ID for every guest at reception.', 'No outside food or drinks.'],
      stay: ['SAR 500 cash security deposit on arrival.', 'Confirmation and quote by email; payment within 24 hours.', 'Refunds only with at least 24 hours\' notice.'],
      hotel: ['Shades confirms the room and the price by email before you pay anything.', 'Valid official ID for every guest on arrival.'],
      member: ['Shades reviews every application and emails the decision.', 'Memberships cannot be sold or transferred.', 'Members are responsible for their guests.']
    };
    return '<div class="card"><ul class="prose" style="margin-bottom:12px">' + rules[kind].map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<p class="small" style="margin-bottom:14px"><a class="linkish" href="' + D.routes.terms + '" target="_blank" rel="noopener">' + (isAr ? 'الشروط والأحكام' : 'Terms & Conditions') + '</a> · <a class="linkish" href="' + D.routes.refunds + '" target="_blank" rel="noopener">' + (isAr ? 'سياسة الإلغاء واسترداد المبالغ' : 'Cancellation & Refund Policy') + '</a></p>' +
      '<div class="field"><label class="check" for="agree"><input type="checkbox" id="agree" required><span>' + (isAr ? 'أقرّ بصحة البيانات وأوافق على الشروط والأحكام.' : 'The information is accurate and I agree to the Terms & Conditions.') + '</span></label><span class="err-msg" role="alert"></span></div></div>';
  }
  function agreed(pane) { var a = $('#agree', pane); if (!a) return true; if (!a.checked) { a.closest('.field').classList.add('is-err'); a.closest('.field').querySelector('.err-msg').textContent = I.agree; a.focus(); return false; } return true; }
  function kv(rows) { return '<div class="card"><div class="kv">' + rows.map(function (r) { return '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') + '</div></div>'; }
  function summaryCard(root, title, rows, lines, tot, note) {
    if (!root) return;
    root.innerHTML = '<button type="button" class="sum-bar" data-sum-toggle aria-expanded="false"><span>' + esc(title) + '</span><b>' + (tot ? esc(tot) : '') + '</b></button><h3>' + esc(title) + '</h3>' +
      rows.map(function (r) { return '<div class="sum-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') +
      (lines && lines.length ? '<div class="sum-lines">' + lines.map(function (l) { return '<div><span>' + esc(l[0]) + '</span><span>' + esc(l[1]) + '</span></div>'; }).join('') + '</div>' : '') +
      (tot ? '<div class="sum-tot"><span>' + I.total + '</span><span class="big">' + esc(tot) + '</span></div>' : '') +
      (note ? '<p class="sum-note">' + esc(note) + '</p>' : '');
    root.classList.add('is-collapsed');
    $('[data-sum-toggle]', root).addEventListener('click', function () { var c = root.classList.toggle('is-collapsed'); this.setAttribute('aria-expanded', !c); });
  }
  function waLink(text) { return 'https://api.whatsapp.com/send/?phone=' + D.site.contact.whatsapp + '&text=' + encodeURIComponent(text); }
  /* the last line of a finished request: what really happened, by mode */
  function sentNote() {
    if (API.mode === 'wordpress') return isAr ? 'أُرسل طلبك إلى نظام الحجز وهو بانتظار المراجعة. لم يُخصم أي مبلغ.' : 'Your request was sent to the booking service and is awaiting review. Nothing has been charged.';
    if (API.mode === 'live') return isAr ? 'لم يُخصم أي مبلغ. إذا لم تجد رسالة شيدز في صندوق الوارد، فتحقّق من مجلد البريد غير المرغوب فيه.' : 'Nothing has been charged. If the email from Shades does not arrive, check your spam folder.';
    if (API.mode === 'test') return isAr ? 'عنوان تجريبي: لم يُرسل هذا الطلب إلى شيدز.' : 'Test address: this request was not sent to Shades.';
    if (API.mode === 'local') return isAr ? 'نسخة اختبار: بقي هذا الطلب على هذا الجهاز ولم يصل إلى شيدز.' : 'Test copy: this request stayed on this computer and did not reach Shades.';
    return isAr ? 'نموذج أولي: لم يُرسل أي طلب ولم يُحصَّل أي مبلغ.' : 'Prototype: nothing was sent and nothing was charged.';
  }
  /* ---- when the system says no: its reasons in the guest's words ---- */
  function reasons(r) {
    if (r && r.Unsure) return [isAr ? 'لم نتلقَّ ردًا من نظام الحجز، لكن قد يكون طلبك قد وصل. تحقّق من بريدك الإلكتروني قبل إرساله مجددًا.' : 'The booking system did not answer, and your request may have arrived. Check your email before you send it again.'];
    if (r && r.Changed) return [I.priceChanged];
    if (r && r.Busy) return [isAr ? 'تجاوزت عدد المحاولات المسموح به. انتظر دقيقة ثم حاول مجددًا.' : 'Too many attempts. Wait a minute and try again.'];
    if (r && typeof r.Message === 'string') return [r.Message];
    if (API.mode === 'wordpress' && r && typeof r.message === 'string') return [r.message];
    var what = isAr ? { forename: 'الاسم الأول', surname: 'اسم العائلة', gender: 'الجنس', age: 'الفئة العمرية', email: 'البريد الإلكتروني', phone: 'رقم الجوّال', 'id number': 'رقم الهوية', title: 'اللقب', relationship: 'صلة القرابة أو العلاقة', 'date of birth': 'تاريخ الميلاد', 'id type': 'نوع الهوية', nationality: 'الجنسية', residency: 'مكان الإقامة', address: 'عنوان السكن', 'job title': 'المسمّى الوظيفي', 'company name': 'الشركة', image: 'الصورة الشخصية' }
      : { forename: 'first name', surname: 'last name', gender: 'gender', age: 'age group', email: 'email', phone: 'mobile number', 'id number': 'ID number', title: 'title', relationship: 'relationship', 'date of birth': 'date of birth', 'id type': 'ID type', nationality: 'nationality', residency: 'place of residence', address: 'home address', 'job title': 'job title', 'company name': 'company', image: 'photo' };
    var out = [], other = false;
    API.errors(r).forEach(function (x) {
      var m = /Invalid (forename|surname|gender|age|email|ID number|phone) for (?:guest #(\d+)|(primary))/i.exec(x), b = /\[Guest #(\d+)\]\s*(.*)/.exec(x), k, n;
      if (m) { k = m[1].toLowerCase(); n = m[3] ? 0 : +m[2]; }
      else if (b) { n = +b[1]; k = Object.keys(what).sort(function (p, q) { return q.length - p.length; }).filter(function (w) { return new RegExp('\\b' + w + '\\b', 'i').test(b[2]); })[0]; } /* longest first, whole words: 'image' is not 'age' */
      if (k) { var who = n ? I.guestN.replace('{n}', n + 1) : I.primaryGuest; return out.push(isAr ? 'راجع بيانات ' + who + ' في خانة «' + what[k] + '».' : who + ': check the ' + what[k] + '.'); }
      if (/not enough|slots remaining/i.test(x)) return out.push(I.fullDay);
      if (/date you selected/i.test(x)) return out.push(I.refusedDay); /* word for word: the reason is the team's */
      if (/marked as closed|day of week|search date/i.test(x)) return out.push(I.dateClosed);
      if (/number of guests/i.test(x)) return out.push(I.maxGuests);
      if (/timeslot/i.test(x)) return out.push(I.notThatDay);
      if (/already exists/i.test(x)) return out.push(isAr ? 'يوجد حساب مسجّل بهذا البريد الإلكتروني. سجّل الدخول للمتابعة.' : 'An account with this email already exists. Sign in instead.');
      if (/unable to authenticate/i.test(x)) return out.push(isAr ? 'تحقّق من صحة البريد الإلكتروني وكلمة المرور.' : 'The email or password is not right.');
      if (/password must/i.test(x)) return out.push(I.invalidNewpass);
      if (/must be logged in/i.test(x)) return out.push(isAr ? 'انتهت جلستك. ارجع إلى خطوة الحساب وسجّل الدخول.' : 'Your session ended. Go back to the account step and sign in.');
      if (/picture|image/i.test(x)) return out.push(isAr ? 'أضف صورة واحدة واضحة لكل عضو.' : 'Add one clear photo for every member.');
      other = true;
    });
    if (other || !out.length) out.push(isAr ? 'لم يقبل نظام الحجز هذا الطلب. راسلنا عبر واتساب لنساعدك.' : 'The booking system did not accept this request. Message us on WhatsApp and we will help.');
    return out.filter(function (x, i) { return out.indexOf(x) === i; });
  }
  function showReasons(pane, r) {
    var old = $('[data-why]', pane); if (old) old.remove();
    var d = document.createElement('div'); d.className = 'alert alert-err'; d.setAttribute('data-why', ''); d.setAttribute('role', 'alert'); d.style.marginTop = '14px';
    d.innerHTML = ico('alert') + '<span>' + reasons(r).map(esc).join('<br>') + '</span>';
    var n = $('.pane-nav', pane); n.parentNode.insertBefore(d, n); d.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function refText(id) { return /^\d+$/.test(String(id)) ? '#' + id : id; }
  function confirmation(root, ref, rows, next, icsTitle, icsDate) {
    ref = refText(ref);
    var wa = waLink((isAr ? 'مرحبًا، رقم طلبي هو ' : 'Hello, my request reference is ') + ref);
    root.innerHTML = '<div class="tick-anim">' + ico('check') + '</div><div class="ref-box"><p class="kicker">' + I.ref + '</p><div class="big">' + esc(ref) + '</div><p>' + I.reqSentSub + '</p></div>' +
      '<div style="margin-top:16px">' + kv(rows) + '</div>' +
      '<div class="card"><ul class="prose" style="margin-bottom:0">' + next.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="btn-row" style="margin-top:18px"><button type="button" class="btn btn-dark" data-ics-btn><span>' + I.addToCalendar + '</span></button><a class="btn btn-outline" href="' + wa + '" target="_blank" rel="noopener" data-track="whatsapp_click"><span>' + I.whatsapp + '</span></a><a class="btn btn-outline" href="' + D.routes.home + '"><span>' + (isAr ? 'الرئيسية' : 'Home') + '</span></a></div>' +
      '<p class="tiny muted" style="margin-top:14px" data-sent-note>' + sentNote() + '</p>';
    $('[data-ics-btn]', root).addEventListener('click', function () { S.downloadIcs(icsTitle, icsDate, ref); });
    /* the request number, not the photo at the top of the page */
    scrollTop(root.closest('.pane') || root);
  }
  function nav(back, next, label) { return '<div class="pane-nav">' + (back ? '<button type="button" class="btn btn-outline" data-back><span>' + I.back + '</span></button>' : '<span></span>') + (next ? '<button type="button" class="btn btn-primary" data-next><span>' + esc(label || I.continue) + '</span>' + ico('arrow') + '</button>' : '') + '</div>'; }
  function submitBtn() { return '<div class="pane-nav"><button type="button" class="btn btn-outline" data-back><span>' + I.back + '</span></button><button type="button" class="btn btn-primary btn-lg" data-submit><span>' + I.submit + '</span>' + ico('arrow') + '</button></div>'; }
  function promoBox(state) { if(API.mode==='wordpress')return '';return '<div class="card"><h3>' + (isAr ? 'رمز الخصم' : 'Discount code') + '</h3><div class="promo"><input class="input" id="promo" type="text" autocomplete="off" placeholder="' + (isAr ? 'أدخل الرمز' : 'Enter code') + '" value="' + esc(state.promo ? state.promo.code : '') + '" dir="ltr"><button type="button" class="btn btn-outline" data-promo><span>' + (isAr ? 'تطبيق' : 'Apply') + '</span></button></div><p class="promo-msg" data-promo-msg></p></div>'; }
  function wirePromo(pane, state, ctx, save, quote) {
    var pb = $('[data-promo]', pane); if (!pb) return;
    pb.addEventListener('click', function () {
      var code = $('#promo', pane).value, msg = $('[data-promo-msg]', pane); if (!code.trim()) { msg.className = 'promo-msg no'; msg.textContent = I.promoEmpty; return; }
      msg.className = 'promo-msg'; msg.textContent = I.checking;
      API.validateReferral(code, ctx).then(function (r) {
        if (r.Valid) { state.promo = { code: code.trim().toUpperCase(), valid: true, type: r.DiscountType, percent: r.DiscountPercent, fixed: r.FixedPrice }; msg.className = 'promo-msg ok'; msg.textContent = I.promoApplied + (r.DiscountPercent ? ' · ' + r.DiscountPercent + '%' : ''); S.track('promo_code_applied', { product: ctx.CategoryType }); }
        else { state.promo = null; msg.className = 'promo-msg no'; msg.textContent = I.promoInvalid; }
        save(); quote();
      }).catch(function () { msg.className = 'promo-msg no'; msg.textContent = I.netError; });
    });
  }
  function scrollTop(root) { window.scrollTo({ top: Math.max(0, root.getBoundingClientRect().top + window.scrollY - 90), behavior: 'smooth' }); }

  function start() {
  /* ================= DAY ACCESS ================= */
  (function () {
    var root = $('#visit-flow'); if (!root) return;
    var P = S.params(), CATS = S.CATS, st = S.store('visit') || {};
    var state = { step: 0, date: P.get('date') || st.date || null, slot: P.get('slot') || st.slot || 'Before6PM', counts: st.counts || {}, promo: st.promo || null, quote: null, guests: st.guests || {}, referer: st.referer || '' };
    CATS.forEach(function (k) { if (P.get(k)) state.counts[k] = +P.get(k); state.counts[k] = Math.min(Math.max(Math.floor(state.counts[k]) || 0, 0), D.site.booking.max_guests_per_visit || 20); });
    if (state.date && (!S.goodDate(state.date) || (API.mode !== 'wordpress' && !API.dayType(state.date)))) state.date = null; /* past, too far ahead, not a date, or a closed weekday */
    /* the home page's booking card has already picked the day, so it lands on the review step */
    if (P.get('step') === 'review' && state.date && S.total(state.counts) && S.adults(state.counts)) state.step = 1;
    var steps = [I.visit, I.review, I.guestsStep, I.confirm, I.done];
    var stepRoot = $('[data-steps]', root) || $('[data-steps]'), pane = $('[data-pane]', root), side = $('[data-side]', root);
    function save() { S.store('visit', { date: state.date, slot: state.slot, counts: state.counts, promo: state.promo, guests: state.guests, referer: state.referer }); }
    function slotLabel() { var s = S.slotByName(state.slot); return s ? L(s.label) : ''; }
    /* a period Shades no longer sells is not carried over */
    if (!API.mock && !S.slotByName(state.slot)) state.slot = API.mode==='wordpress' ? null : (D.timeslots[0] || {}).name || null;
    function guestList() { var out = []; for (var i = 0, n = S.total(state.counts); i < n; i++) out.push(Object.assign({ isPrimary: i === 0 }, state.guests['g' + i] || {})); return out; }
    var quoteSequence = 0;
    function render() {
      quoteSequence++;
      stepper(stepRoot, steps, state.step); var h = '';
      if (state.step === 0) {
        h = '<div class="pane-h"><h2>' + (isAr ? 'اختر يوم الزيارة' : 'Pick your day') + '</h2></div><div class="card"><div class="fld-grid">' +
          fld('date', isAr ? 'التاريخ' : 'Date', state.date ? S.fmtDate(state.date, true) : I.selectDate, 'cal') +
          fld('guests', isAr ? 'الضيوف' : 'Guests', S.total(state.counts) ? S.guestSummary(state.counts) : (isAr ? 'أضف الضيوف' : 'Add guests'), 'users') +
          fld('slot', isAr ? 'فترة الزيارة' : 'Period', slotLabel(), 'sun') + '</div></div>' + nav(false, true);
      } else if (state.step === 1) {
        h = '<div class="pane-h"><h2>' + I.reviewTitle + '</h2></div><div class="card"><div data-avail class="avail wait"><i></i>' + I.checking + '</div><div data-price style="margin-top:14px"><div class="skel" style="height:90px"></div></div></div>' + promoBox(state) + nav(true, true);
      } else if (state.step === 2) {
        var n = S.total(state.counts), g = state.guests, plan = API.guestPlan(state.counts); /* gender and age follow the guests picked, so the price stays the one quoted */
        var key = JSON.stringify(state.counts); /* the guests changed since the form was filled: keep the names, not the old gender and age */
        plan.forEach(function (x, i) { var had = g['g' + i] || {}; g['g' + i] = g.key === key ? Object.assign({}, x, had) : Object.assign({}, had, { gender: undefined, age: undefined }, x); });
        g.key = key;
        h = '<div class="pane-h"><h2>' + I.guestDetails + '</h2><p>' + (isAr ? 'نطابق البيانات مع وثائق الهوية عند الاستقبال.' : 'Details are checked against ID at reception.') + '</p></div>' + guestBlock('g0', I.primaryGuest, typed(g.g0 || {}));
        for (var i = 1; i < n; i++) h += guestBlock('g' + i, I.guestN.replace('{n}', i + 1), Object.assign({ contact: false, ages: [['19-30', '19–30'], ['30+', '30+'], ['11-18', '11–18'], ['Kids 2-10', isAr ? 'الأطفال من 3 إلى 10 سنوات' : 'Kids 3–10'], ['Household Assistant', I.householdAssistants]] }, typed(g['g' + i] || {})));
        h += nav(true, true);
      } else if (state.step === 3) {
        var q = state.quote || {};
        h = '<div class="pane-h"><h2>' + (isAr ? 'أكّد طلبك' : 'Confirm your request') + '</h2><p>' + L(D.site.booking.payment_note) + '</p></div>' +
          kv([[I.dayAccess, slotLabel()], [isAr ? 'التاريخ' : 'Date', S.fmtDate(state.date)], [isAr ? 'الضيوف' : 'Guests', S.guestSummary(state.counts)], [I.total, q.totalWithTaxes ? S.fmtMoney(q.totalWithTaxes) : '']]) + '<div data-requote></div>' + termsBox('day') + submitBtn();
      } else h = '<div class="pane-h"><h2>' + I.reqSent + '</h2></div><div data-conf></div>';
      pane.innerHTML = h; pane.classList.add('is-on'); wire(); renderSide(); scrollTop(root);
    }
    function renderSide() {
      var rows = [[isAr ? 'التاريخ' : 'Date', state.date ? S.fmtDate(state.date, true) : '—'], [isAr ? 'الضيوف' : 'Guests', S.total(state.counts) ? S.guestsLabel(S.total(state.counts)) : '—'], [isAr ? 'فترة الزيارة' : 'Period', slotLabel() || '—']];
      var q = state.quote, lines = null, tot = null;
      if (q && q.lines) { lines = q.lines.map(function (l) { return [l.n + ' × ' + I[l.cat], S.fmtMoney(l.gross)]; }); if (q.discount) lines.push([I.promoApplied, '−' + S.fmtMoney(Math.round(q.discount * 1.15))]); lines.push([I.vat, S.fmtMoney(q.vatAmount)]); tot = S.fmtMoney(q.totalWithTaxes); }
      summaryCard(side, I.dayAccess, rows, lines, tot, isAr ? 'يشمل السعر ضريبة القيمة المضافة. لن يُخصم أي مبلغ الآن.' : 'Includes VAT. Nothing is charged now.');
    }
    function quote() {
      var sequence = ++quoteSequence;
      var av = $('[data-avail]', pane), pr = $('[data-price]', pane); if (!av) return;
      Promise.all([API.getVisitAvailability(state.date, S.total(state.counts)), API.getVisitPrice(state.date, state.slot, state.counts, state.promo)]).then(function (r) {
        if (sequence !== quoteSequence) return;
        var ok = r[0] === 'Available' && !r[1].Error, full = r[0] === 'Unavailable', why = full ? I.fullDay : r[0] !== 'Available' ? (API.dayType(state.date) ? I.dateClosed : I.sunday) : r[1].NotSold ? I.notThatDay : I.priceUnavailable;
        av.className = 'avail ' + (ok ? 'ok' : 'no'); av.innerHTML = '<i></i>' + (full ? I.soldOut : r[0] !== 'Available' ? I.closed : ok ? I.available : I.notAvailable);
        state.quote = ok ? r[1] : null;
        if (ok) { var q = r[1]; pr.innerHTML = '<table class="rate-table"><tbody>' + q.lines.map(function (l) { return '<tr><td>' + l.n + ' × ' + I[l.cat] + '</td><td>' + S.fmtMoney(l.gross) + '</td></tr>'; }).join('') + (q.discount ? '<tr><td>' + I.promoApplied + '</td><td>−' + S.fmtMoney(Math.round(q.discount * 1.15)) + '</td></tr>' : '') + '<tr><td>' + I.vat + '</td><td>' + S.fmtMoney(q.vatAmount) + '</td></tr><tr><th>' + I.total + '</th><th>' + S.fmtMoney(q.totalWithTaxes) + '</th></tr></tbody></table><p class="tiny muted" style="margin-top:8px">' + (q.dayType === 'service' ? (isAr ? 'السعر من نظام الحجز' : 'Price from booking service') : q.dayType === 'weekend' ? I.weekend : I.weekday) + ' · ' + S.fmtDate(state.date) + '</p>'; $('[data-next]', pane).disabled = false; }
        else { pr.innerHTML = '<div class="alert alert-err">' + ico('alert') + '<span>' + why + '</span></div>'; $('[data-next]', pane).disabled = true; }
        renderSide();
      }).catch(function (error) { if (sequence !== quoteSequence) return; av.className = 'avail no'; av.innerHTML = '<i></i>' + esc(error.message || I.priceUnavailable); pr.innerHTML = ''; $('[data-next]', pane).disabled = true; });
    }
    /* Shades prices the guests as typed in the form, so the total is asked again with their real gender and age */
    function requote() {
      var sequence = ++quoteSequence;
      var sub = $('[data-submit]', pane), box = $('[data-requote]', pane), was = state.quote && state.quote.totalWithTaxes; if (!sub || !box) return;
      sub.disabled = true;
      API.getVisitPrice(state.date, state.slot, guestList(), state.promo).then(function (q) {
        if (sequence !== quoteSequence) return;
        if (q.Error) { box.innerHTML = '<div class="alert alert-err">' + ico('alert') + '<span>' + (q.NotSold ? I.notThatDay : I.priceUnavailable) + '</span></div>'; return; }
        sub.disabled = false; if (q.totalWithTaxes === was) return;
        var agreement = $('#agree', pane); if (agreement) agreement.checked = false;
        state.quote = q; var rows = $$('.kv > div', pane); rows[rows.length - 1].querySelector('b').textContent = S.fmtMoney(q.totalWithTaxes); renderSide();
        box.innerHTML = '<div class="alert alert-info">' + ico('info') + '<span>' + I.newTotal.replace('{a}', S.fmtMoney(q.totalWithTaxes)).replace('{b}', S.fmtMoney(was || 0)) + '</span></div>';
      }).catch(function () { if (sequence !== quoteSequence) return; box.innerHTML = '<div class="alert alert-err">' + ico('alert') + '<span>' + I.netError + '</span></div>'; });
    }
    function wire() {
      var fd = $('[data-fld="date"]', pane); if (fd) fd.addEventListener('click', function () { S.pickDate('visit', state.date, 1, function (iso) { state.date = iso; state.quote = null; save(); $('[data-out="date"]', pane).textContent = S.fmtDate(iso, true); renderSide(); }, null, null, S.total(state.counts)); });
      var fg = $('[data-fld="guests"]', pane); if (fg) fg.addEventListener('click', function () { S.pickGuests('visit', state.counts, function (c) { state.counts = c; state.quote = null; save(); $('[data-out="guests"]', pane).textContent = S.total(c) ? S.guestSummary(c) : (isAr ? 'أضف الضيوف' : 'Add guests'); renderSide(); }); });
      var fs = $('[data-fld="slot"]', pane); if (fs) fs.addEventListener('click', function () { S.pickSlot(state.slot, function (n) { var sl = S.slotByName(n); state.slot = n; if (sl && sl.date) { state.date = sl.date; $('[data-out="date"]', pane).textContent = S.fmtDate(sl.date, true); } save(); $('[data-out="slot"]', pane).textContent = slotLabel(); renderSide(); }, state.date); });
      var back = $('[data-back]', pane); if (back) back.addEventListener('click', function () { state.step--; render(); });
      var next = $('[data-next]', pane); if (next) next.addEventListener('click', function () {
        if (state.step === 0) {
          var errs = []; if (!state.date) errs.push(I.selectDate); if (!S.total(state.counts) || !S.adults(state.counts)) errs.push(I.adultsRequired); if (!state.slot) errs.push(I.selectSlot);
          if (errs.length) { S.toast(errs[0]); return; }
          S.track('booking_started', { product: 'day', guests: S.total(state.counts), dayType: API.dayType(state.date) });
        }
        if (state.step === 2) { if (!S.validateAll(pane)) return; var n = S.total(state.counts); state.guests = { key: JSON.stringify(state.counts) }; for (var i = 0; i < n; i++) state.guests['g' + i] = read('g' + i, i === 0); save(); }
        S.track('booking_step_completed', { product: 'day', step: state.step + 1 }); state.step++; render();
      });
      if (state.step === 3) requote();
      wirePromo(pane, state, { CategoryType: 'daily_access' }, save, quote);
      if (state.step === 1) { $('[data-next]', pane).disabled = true; quote(); }
      var sub = $('[data-submit]', pane); if (sub) sub.addEventListener('click', function () {
        if (!agreed(pane)) return;
        sub.disabled = true; sub.querySelector('span').textContent = I.submitting; if (back) back.disabled = true;
        API.createVisit({ date: state.date, slot: state.slot, guests: guestList(), code: state.promo ? state.promo.code : '', referer: state.referer || '', hash: state.quote && state.quote.hash }).then(function (r) {
          if (!r.Created) throw r;
          S.track('booking_completed', { product: 'day', value: state.quote ? state.quote.totalWithTaxes : 0, currency: 'SAR' });
          S.store('visit', null); state.step = 4; render();
          confirmation($('[data-conf]', pane), r.Created, [[I.dayAccess, slotLabel()], [isAr ? 'التاريخ' : 'Date', S.fmtDate(state.date)], [isAr ? 'الضيوف' : 'Guests', S.guestSummary(state.counts)], [I.total, state.quote ? S.fmtMoney(state.quote.totalWithTaxes) : '']],
            isAr ? ['سنؤكّد طلبك عبر البريد الإلكتروني.', 'أحضر وثيقة هوية رسمية لكل ضيف.', 'الأولوية في استخدام كراسي التشمّس لمن يصل أولًا.'] : ['Shades confirms by email.', 'Bring an official ID for every guest.', 'Sunbeds are first come, first served.'],
            'Shades Beach: ' + slotLabel(), state.date);
        }).catch(function (r) { if (back) back.disabled = false; sub.disabled = false; sub.querySelector('span').textContent = I.submit; showReasons(pane, r); });
      });
    }
    render();
    if (P.get('slot') && P.get('date')) S.track('booking_started', { product: 'day', from: 'hero' });
  })();

  /* ================= STAY ================= */
  (function () {
    var root = $('#stay-flow'); if (!root) return;
    var P = S.params(), st = S.store('stay') || {}, CAP = D.site.booking.max_nights || 14;
    var types = D.stays.items, byId = {}; types.forEach(function (t) { byId[t.id] = t; });
    var most = Math.max.apply(null, types.map(function (t) { return API.maxGuests(t.id); }));
    var kindP = ['hotel', 'chalet', 'glamping'].indexOf(P.get('kind')) >= 0 ? P.get('kind') : null;
    var state = { step: 0, kind: 'all', type: byId[P.get('type')] ? P.get('type') : byId[st.type] ? st.type : null, checkin: P.get('in') || st.checkin || null, nights: +(P.get('nights') || st.nights || 1), guests: +(P.get('guests') || st.guests || 2), promo: st.promo || null, quote: null, avail: null, gdata: st.gdata || {} };
    if (kindP && !byId[P.get('type')]) {
      state.kind = kindP;
      var ofKind = types.filter(function (t) { return t.kind === kindP; });
      if (ofKind.length === 1) state.type = ofKind[0].id; else if (state.type && byId[state.type].kind !== kindP) state.type = null;
    }
    if (state.checkin && !S.goodDate(state.checkin)) state.checkin = null;
    state.nights = Math.min(CAP, Math.max(1, Math.floor(state.nights) || 1)); state.guests = Math.min(most, Math.max(1, Math.floor(state.guests) || 1));
    /* what the guest asked for, so a room for one does not leave the next choice at one guest */
    var want = { guests: state.guests, nights: state.nights, said: P.has('guests') };
    if (state.type) {
      if (state.checkin && API.mode !== 'wordpress' && !API.isOpenDate(state.checkin, state.type)) state.checkin = null; /* a date this stay does not sell */
      state.guests = Math.min(state.guests, API.maxGuests(state.type));
      if (state.checkin) state.nights = Math.min(state.nights, API.maxNights(state.checkin, state.type));
    }

    function onRequest() { return API.isRequestOnly(state.type); }
    var hotelReference = null;
    function localHotel() { return onRequest() && API.mode === 'wordpress'; }
    function hotelGuest(prefix, title, guest, primary) {
      guest = guest || {};
      return '<div class="card"><h3>' + esc(title) + '</h3><div class="grid-2">' +
        field(prefix + '-first', isAr ? 'الاسم الأول' : 'First name', { autocomplete: 'given-name', value: guest.forename }) +
        field(prefix + '-last', isAr ? 'اسم العائلة' : 'Last name', { autocomplete: 'family-name', value: guest.surname }) +
        (primary ? field(prefix + '-phone', isAr ? 'رقم الجوّال' : 'Mobile number', { v: 'phone', type: 'tel', autocomplete: 'tel', value: guest.phone, attrs: 'dir="ltr"' }) +
          field(prefix + '-email', isAr ? 'البريد الإلكتروني' : 'Email', { v: 'email', type: 'email', autocomplete: 'email', value: guest.email, attrs: 'dir="ltr"' }) : '') + '</div></div>';
    }
    var stepRoot = $('[data-steps]'), pane = $('[data-pane]', root), side = $('[data-side]', root);
    var first = [].slice.call(pane.childNodes), cards = $$('[data-bk-card]', pane), chips = $$('[data-kind-btn]', pane), list = $('.bk-list', pane), outs = {};
    $$('[data-out]', pane).forEach(function (o) { outs[o.getAttribute('data-out')] = o; });
    cards.forEach(function (c) { c.from = $('[data-bk-price]', c).innerHTML; });
    function steps() { return [isAr ? 'إقامتك' : 'Your stay', I.guestDetails, I.confirm, localHotel() ? (isAr ? 'تم استلام الطلب' : 'Request received') : I.done]; }
    function save() { S.store('stay', { type: state.type, checkin: state.checkin, nights: state.nights, guests: state.guests, promo: state.promo, gdata: state.gdata }); }
    function tname() { return state.type ? L(byId[state.type].name) : '—'; }
    function end() { return API.addDays(state.checkin, state.nights); }
    function upTo(n) { return isAr ? 'الحد الأقصى من هذا التاريخ: ' + S.nightsLabel(n) : 'Up to ' + S.nightsLabel(n) + ' from this date'; }
    /* the system gives one price for the whole stay, the snapshot one per night */
    function nightRow(n, short) { return n.count > 1 ? S.nightsLabel(n.count) : S.fmtDate(n.date, short); }

    /* ---- prices: asked once per choice, asked again just before the request is sent ---- */
    // Card previews must not replace the selected quote used for final consent.
    var kept = {};
    function price(type, promo, fresh) {
      var g = Math.min(state.guests, API.maxGuests(type)), start=state.checkin, finish=end();
      if (fresh) return API.getStayPrice(type,start,finish,promo,g);
      var k=[type,start,finish,g,promo ? promo.code : ''].join('|'), now=Date.now();
      if (!kept[k] || now-kept[k].at>30000) {
        if(Object.keys(kept).length>=64)kept={};
        var entry=kept[k]={at:now};
        entry.promise=Promise.all([API.getStayAvailability(type,start,finish,g),API.peekStayPrice(type,start,finish,promo,g)]).then(function(r){
          if(r[0]!=='Available')return {NotSold:true};return r[1];
        }).catch(function(error){if(kept[k]===entry)delete kept[k];throw error;});
      }
      return kept[k].promise;
    }

    /* ---- step 1 ---- */
    function paintCard(c) {
      var t = byId[c.getAttribute('data-bk-card')], p = $('[data-bk-price]', c), n = $('[data-bk-note]', c), note = '', on = state.type === t.id, sums = false;
      c.hidden = state.kind !== 'all' && state.kind !== t.kind;
      if(c.hidden){c.asked=null;p.classList.remove('is-wait');return;}
      c.classList.toggle('is-on', on); $('.bk-pick', c).setAttribute('aria-pressed', on);
      if (want.said && want.guests > API.maxGuests(t.id)) note = isAr ? 'العدد الأقصى: ' + S.guestsLabel(API.maxGuests(t.id)) : 'For ' + (API.maxGuests(t.id) > 1 ? 'up to ' : '') + S.guestsLabel(API.maxGuests(t.id));
      if (state.checkin && !API.isRequestOnly(t.id)) {
        if (API.mode !== 'wordpress' && !API.isOpenDate(state.checkin, t.id)) note = (isAr ? 'غير متاح في ' : 'Not available on ') + S.fmtDate(state.checkin, true);
        else if (API.maxNights(state.checkin, t.id) < state.nights) note = upTo(API.maxNights(state.checkin, t.id));
        else sums = true;
      }
      n.textContent = note; n.hidden = !note; c.classList.toggle('is-off', !!note && !on);
      if (!sums) { c.asked = null; p.classList.remove('is-wait'); p.innerHTML = c.from; return; }
      function total(v) { p.innerHTML = '<b>' + S.fmtMoney(v) + '</b><span>· ' + S.nightsLabel(state.nights) + '</span>'; }
      if (API.mock) { var q = API.quoteStay(t.id, state.checkin, state.nights); if (q) total(q.total); return; }
      var ask = c.asked = [state.checkin,state.nights,state.guests,t.id].join('|'); p.classList.add('is-wait');
      price(t.id).then(function (r) {
        if (c.asked !== ask) return; p.classList.remove('is-wait');
        if (r.totalWithTaxes) total(r.totalWithTaxes);
        else { p.innerHTML = c.from; if (r.NotSold) { n.textContent = I.notAvailable; n.hidden = false; } }
      }, function () { if (c.asked === ask) { p.classList.remove('is-wait'); p.innerHTML = c.from; n.textContent = I.priceUnavailable; n.hidden = false; } });
    }
    function paint() {
      outs.checkin.textContent = state.checkin ? S.fmtDate(state.checkin, true) : I.selectDate;
      outs.nights.textContent = S.nightsLabel(state.nights); outs.sguests.textContent = S.guestsLabel(state.guests);
      chips.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-kind-btn') === state.kind); });
      cards.forEach(paintCard);
    }
    var wait;
    function changed() { save(); stepper(stepRoot, steps(), 0); clearTimeout(wait); if (API.mock) paint(); else { outs.checkin.textContent = state.checkin ? S.fmtDate(state.checkin, true) : I.selectDate; wait = setTimeout(paint, 180); } quote(); }
    /* the calendar follows the place, else the kind on show; with everything on show any day can be picked */
    function dateType() { return state.type || (state.kind !== 'all' ? types.filter(function (t) { return t.kind === state.kind; })[0].id : types.filter(function (t) { return t.request_only; }).map(function (t) { return t.id; })[0]); }
    function askDate() {
      var any = !state.type && state.kind === 'all';
      S.pickDate('stay', state.checkin, state.nights, function (iso) {
        state.checkin = iso; var max = API.maxNights(iso, dateType()); state.nights = Math.min(want.nights, max);
        if (want.nights > max) S.toast(upTo(max));
        changed();
      }, I.checkIn, dateType(), state.guests, any ? (isAr ? 'تسجيل الوصول إلى الشاليهات وأكواخ التخييم الفاخر من الاثنين إلى الجمعة.' : 'Chalets and glamping check in from Monday to Friday.') : null);
    }
    function choose(id) {
      state.type = id; S.track('stay_selected', { type: id });
      var max = API.maxGuests(id), open = state.checkin && (API.mode === 'wordpress' || API.isOpenDate(state.checkin, id)), n = open ? API.maxNights(state.checkin, id) : CAP;
      state.guests = Math.min(want.guests, max); state.nights = Math.min(want.nights, n);
      if (want.guests > max) S.toast(tname() + ': ' + S.guestsLabel(max)); else if (want.nights > n) S.toast(upTo(n));
      changed();
      if (state.checkin && !open) askDate();
    }
    cards.forEach(function (c) { $('.bk-pick', c).addEventListener('click', function () { choose(c.getAttribute('data-bk-card')); }); });
    chips.forEach(function (b) {
      b.addEventListener('click', function () {
        state.kind = b.getAttribute('data-kind-btn');
        if (state.type && state.kind !== 'all' && byId[state.type].kind !== state.kind) { state.type = null; state.guests = want.guests; }
        changed();
      });
    });
    $('[data-fld="checkin"]', pane).addEventListener('click', askDate);
    $('[data-fld="nights"]', pane).addEventListener('click', function () { S.pickNights(state.checkin ? API.maxNights(state.checkin, dateType()) : CAP, state.nights, function (n) { state.nights = want.nights = n; changed(); }, dateType()); });
    $('[data-fld="sguests"]', pane).addEventListener('click', function () {
      S.pickGuests('stay', { guests: state.guests }, function (c) { var g = c.guests || 1; if (g === state.guests && want.said) return; state.guests = want.guests = g; want.said = true; changed(); }, null, state.type,
        state.type ? null : { max: most, desc: isAr ? 'حتى 3 ضيوف في غرف الفندق، وضيفان في الشاليه أو كوخ التخييم الفاخر' : 'Up to 3 in a hotel room, 2 in a chalet or a glamping pod' });
    });

    /* ---- the summary, with the one button of step 1 ---- */
    function renderSide() {
      var rows = [[isAr ? 'الإقامة' : 'Stay', tname()], [I.checkIn, state.checkin ? S.fmtDate(state.checkin, true) : '—'], [I.checkOut, state.checkin ? S.fmtDate(end(), true) : '—'], [isAr ? 'الضيوف' : 'Guests', S.guestsLabel(state.guests)]];
      var q = state.quote, lines = null, tot = null;
      if (q && q.nights) { lines = q.nights.map(function (n) { return [nightRow(n, true), S.fmtMoney(n.rate)]; }); if (q.discount) lines.push([I.promoApplied, '−' + S.fmtMoney(q.discount)]); lines.push([I.vat, S.fmtMoney(q.vatAmount)]); lines.push([I.muni, S.fmtMoney(q.municipalityFeeAmount)]); tot = S.fmtMoney(q.totalWithTaxes); }
      summaryCard(side, state.type ? tname() : isAr ? 'إقامتك' : 'Your stay', onRequest() ? rows.concat([[isAr ? 'السعر' : 'Price', I.onRequest]]) : rows, lines, tot, !state.type ? '' : onRequest() ? (isAr ? 'لا يلزم الدفع الآن.' : 'You pay nothing now.') : I.deposit + '.');
      if (onRequest()) $('.sum-bar b', side).textContent = I.onRequest; /* the phone's bar shows this one line only */
      if (state.step) return;
      var a = state.avail, no = a === 'full' || a === 'closed', b = document.createElement('div'); b.className = 'bk-go';
      b.innerHTML = (a ? '<div data-avail class="avail ' + (a === 'ok' ? 'ok' : a === 'wait' ? 'wait' : 'no') + '"><i></i><span>' + esc(a === 'ok' ? I.available : a === 'wait' ? I.checking : a === 'full' ? I.soldOut : a === 'closed' ? I.notAvailable : I.netError) + '</span></div>' : '') +
        '<button type="button" class="btn btn-primary btn-block" data-next' + (a === 'wait' ? ' disabled' : '') + '><span>' + esc(!state.checkin ? I.selectDate : no ? (isAr ? 'غيّر التاريخ' : 'Change the date') : I.continue) + '</span>' + ico('arrow') + '</button>';
      side.appendChild(b);
      $('[data-next]', b).addEventListener('click', function () {
        if (!state.checkin || no) return askDate();
        if (!state.type) { S.toast(isAr ? 'اختر مكان إقامتك' : 'Choose where you want to stay'); list.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
        if (!onRequest() && (!state.quote || state.avail !== 'ok')) return quote(); /* the service did not answer: ask again */
        S.track('booking_started', { product: 'stay', type: state.type }); go(1);
      });
    }
    var asked = 0, later;
    function quote() {
      var my = ++asked, sending = state.step === 2; clearTimeout(later);
      if (!sending) state.quote = null;
      state.avail = null;
      if (!state.type || !state.checkin || onRequest()) return renderSide();
      if (API.mode !== 'wordpress' && !API.isOpenDate(state.checkin, state.type)) { state.avail = 'closed'; return renderSide(); }
      state.avail = 'wait'; shown();
      later = setTimeout(function () {
        Promise.all([API.getStayAvailability(state.type, state.checkin, end(), state.guests), price(state.type, state.promo, true)]).then(function (r) {
          if (my !== asked) return;
          var ok = r[0] === 'Available' && !r[1].Error;
          if(sending && state.quote && ok && Number(state.quote.totalWithTaxes)!==Number(r[1].totalWithTaxes)){var agree=$('#agree',pane);if(agree)agree.checked=false;}
          state.quote = ok ? r[1] : null; state.avail = ok ? 'ok' : r[0] === 'Unavailable' ? 'full' : 'closed'; shown();
        }).catch(function () { if (my === asked) { state.quote = null; state.avail = 'down'; shown(); } });
      }, API.mock ? 0 : 250);
    }
    function shown() {
      renderSide(); var pr = $('[data-price]', pane), sub = $('[data-submit]', pane), q = state.quote; if (!pr) return;
      if(sub)sub.disabled = state.avail !== 'ok';
      pr.innerHTML = q ? '<table class="rate-table"><tbody>' + q.nights.map(function (n) { return '<tr><td>' + nightRow(n) + '</td><td>' + S.fmtMoney(n.rate) + '</td></tr>'; }).join('') + (q.discount ? '<tr><td>' + I.promoApplied + '</td><td>−' + S.fmtMoney(q.discount) + '</td></tr>' : '') + '<tr><td>' + I.vat + '</td><td>' + S.fmtMoney(q.vatAmount) + '</td></tr><tr><td>' + I.muni + '</td><td>' + S.fmtMoney(q.municipalityFeeAmount) + '</td></tr><tr><th>' + I.total + '</th><th>' + S.fmtMoney(q.totalWithTaxes) + '</th></tr></tbody></table>'
        : state.avail === 'wait' ? '<div class="skel" style="height:110px"></div>'
        : '<div class="alert alert-err" style="margin:0">' + ico('alert') + '<span>' + (state.avail === 'full' ? I.fullStay : state.avail === 'down' ? I.netError : isAr ? 'هذه الليالي غير متاحة. اختر تاريخًا آخر.' : 'Those nights are not open. Choose another date.') + '</span></div>';
    }

    /* ---- the steps after it ---- */
    function go(n) { ++asked; clearTimeout(later); clearTimeout(wait); cards.forEach(function(c){c.asked=null;}); state.step = n; render(); scrollTop(stepRoot); }
    function render() {
      stepper(stepRoot, steps(), state.step);
      if (state.step === 0) { pane.innerHTML = ''; first.forEach(function (n) { pane.appendChild(n); }); paint(); return quote(); }
      var h = '', stayRows = state.checkin ? [[isAr ? 'الإقامة' : 'Stay', tname()], [I.checkIn, S.fmtDate(state.checkin)], [I.checkOut, S.fmtDate(end())], [isAr ? 'عدد الليالي' : 'Nights', S.nightsLabel(state.nights)], [isAr ? 'الضيوف' : 'Guests', S.guestsLabel(state.guests)]] : [];
      if (state.step === 1) {
        h = '<div class="pane-h"><h2>' + I.guestDetails + '</h2></div>' + (localHotel() ? hotelGuest('g0', I.primaryGuest, state.gdata.g0, true) : guestBlock('g0', I.primaryGuest, typed(state.gdata.g0 || {})));
        for (var gi = 1; gi < state.guests; gi++) h += localHotel() ? hotelGuest('g' + gi, I.guestN.replace('{n}', gi + 1), state.gdata['g' + gi], false) : guestBlock('g' + gi, I.guestN.replace('{n}', gi + 1), Object.assign({ contact: false }, typed(state.gdata['g' + gi] || {})));
        h += nav(true, true);
      } else if (state.step === 2) {
        h = '<div class="pane-h"><h2>' + (isAr ? 'أكّد طلبك' : 'Confirm your request') + '</h2><p>' + (onRequest() ? (isAr ? 'سنرسل لك التأكيد والسعر عبر البريد الإلكتروني، ثم يمكنك السداد.' : 'Shades replies by email with the confirmation and the price. You pay after that.') : L(D.site.booking.payment_note)) + '</p></div>' +
          kv(stayRows.concat([onRequest() ? [isAr ? 'السعر' : 'Price', I.onRequest] : [isAr ? 'مبلغ التأمين' : 'Deposit', S.fmtMoney(D.stays.deposit_sar) + ' ' + (isAr ? 'نقدًا عند الوصول' : 'cash on arrival')]])) +
          (onRequest() ? '' : '<div class="card" data-price></div>' + promoBox(state)) + termsBox(onRequest() ? 'hotel' : 'stay') + (localHotel() ? '<div class="pane-nav"><button type="button" class="btn btn-outline" data-back><span>' + I.back + '</span></button><button type="button" class="btn btn-primary btn-lg" data-submit-hotel><span>' + (isAr ? 'إرسال طلب الفندق' : 'Send hotel request') + '</span>' + ico('arrow') + '</button></div>' : submitBtn());
      } else if (localHotel()) {
        h = '<div class="pane-h"><h2>' + (isAr ? 'تم استلام طلب الفندق' : 'Hotel request received') + '</h2><p>' + (isAr ? 'حُفظ طلبك وهو بانتظار التأكيد. سيتواصل معك فريق شيدز لتأكيد الغرفة والسعر. لم يُخصم أي مبلغ.' : 'Your request has been saved and is pending confirmation. Shades will contact you to confirm the room and price. Nothing has been charged.') + '</p></div>' +
          kv([[isAr ? 'رقم الطلب' : 'Request reference', 'H-' + hotelReference], [isAr ? 'الحالة' : 'Status', isAr ? 'بانتظار التأكيد' : 'Pending confirmation'], [isAr ? 'الغرفة' : 'Room', tname()], [I.checkIn, S.fmtDate(state.checkin)], [I.checkOut, S.fmtDate(API.addDays(state.checkin, state.nights))], [isAr ? 'الضيوف' : 'Guests', S.guestsLabel(state.guests)], [I.primaryGuest, [state.gdata.g0.forename, state.gdata.g0.surname].join(' ')]]) +
          '<div class="btn-row"><a class="btn btn-outline" href="' + esc(D.routes.home) + '">' + (isAr ? 'الرئيسية' : 'Home') + '</a></div>';
      } else h = '<div class="pane-h"><h2>' + I.reqSent + '</h2></div><div data-conf></div>';
      pane.innerHTML = h; renderSide(); wire();
      if (state.step === 2 && !onRequest()) quote();
    }
    function wire() {
      var back = $('[data-back]', pane), next = $('[data-next]', pane), sub = $('[data-submit]', pane);
      if (back) back.addEventListener('click', function () { if (state.step === 1) keep(); go(state.step - 1); });
      if (next) next.addEventListener('click', function () { if (!S.validateAll(pane)) return; keep(); S.track('booking_step_completed', { product: 'stay', step: 2 }); go(2); });
      wirePromo(pane, state, { CategoryType: 'accommodation' }, save, quote);
      var hotelSubmit = $('[data-submit-hotel]', pane); if (hotelSubmit) hotelSubmit.addEventListener('click', function () {
        if (!agreed(pane) || hotelSubmit.disabled) return;
        hotelSubmit.disabled = true; hotelSubmit.querySelector('span').textContent = I.submitting; if (back) back.disabled = true;
        var guests = []; for (var i = 0; i < state.guests; i++) guests.push(state.gdata['g' + i] || {});
        var saveRequest = typeof API.createHotelRequest === 'function' ? API.createHotelRequest({type:state.type,checkin:state.checkin,checkout:API.addDays(state.checkin,state.nights),guests:guests}) : Promise.reject(new Error(isAr ? 'يرجى تحديث إضافة ربط الحجز لتفعيل طلبات الفندق.' : 'Update the booking connector to enable WordPress hotel requests.'));
        saveRequest.then(function (r) {
          if (!r || !Number.isInteger(r.HotelRequest) || r.HotelRequest < 1 || r.status !== 'pending_confirmation' || r.destination !== 'wordpress') throw new Error(isAr ? 'لم يتم تأكيد حفظ طلب الفندق. حاول إرسال الطلب نفسه مرة أخرى.' : 'Your hotel request was not confirmed. Retry the same request.');
          hotelReference = r.HotelRequest; S.store('stay', null); state.step = 3; render(); S.track('hotel_request_saved', {reference:hotelReference});
        }).catch(function (error) { if (back) back.disabled = false; hotelSubmit.disabled = false; hotelSubmit.querySelector('span').textContent = isAr ? 'إرسال طلب الفندق' : 'Send hotel request'; showReasons(pane, {Message:error.message}); });
      });
      if (sub) sub.addEventListener('click', function () {
        if (sub.disabled || state.avail !== 'ok' || !state.quote || !agreed(pane)) return;
        sub.disabled = true; sub.querySelector('span').textContent = I.submitting; if(back)back.disabled=true;
        var guests = [Object.assign({ isPrimary: true }, state.gdata.g0 || {})]; for (var gp = 1; gp < state.guests; gp++) guests.push(Object.assign({ isPrimary: false }, state.gdata['g' + gp] || {}));
        API.createStay({ type: state.type, checkin: state.checkin, checkout: end(), nights: state.nights, guests: guests, code: state.promo ? state.promo.code : '', hash: state.quote && state.quote.hash }).then(function (r) {
          if (!r.Created) throw r; S.track('booking_completed', { product: 'stay', type: state.type, value: state.quote ? state.quote.totalWithTaxes : 0, currency: 'SAR' });
          var ask = onRequest(); S.store('stay', null); go(3);
          confirmation($('[data-conf]', pane), r.Created, [[isAr ? 'الإقامة' : 'Stay', tname()], [I.checkIn, S.fmtDate(state.checkin)], [I.checkOut, S.fmtDate(end())], [isAr ? 'الضيوف' : 'Guests', S.guestsLabel(state.guests)], ask ? [isAr ? 'السعر' : 'Price', I.onRequest] : [I.total, state.quote ? S.fmtMoney(state.quote.totalWithTaxes) : '']],
            ask ? (isAr ? ['سنؤكّد لك حجز الغرفة وسعرها عبر البريد الإلكتروني.', 'يتم السداد بعد التأكيد.', 'أحضر وثيقة هوية رسمية لكل ضيف.'] : ['Shades confirms the room and the price by email.', 'You pay after the confirmation.', 'Bring an official ID for every guest.']) :
            isAr ? ['سنتحقّق من التوافر ونرسل لك عرض السعر عبر البريد الإلكتروني.', 'يجب السداد خلال 24 ساعة من التأكيد.', 'عند الوصول، أبرز هويتك وادفع مبلغ تأمين نقدي قدره 500 ريال سعودي.'] : ['Shades confirms availability and emails the quote.', 'Payment within 24 hours of confirmation.', 'SAR 500 cash deposit and ID on arrival.'],
            'Shades Beach: ' + tname(), state.checkin);
        }).catch(function (r) { if(back)back.disabled=false; sub.disabled = false; sub.querySelector('span').textContent = I.submit; showReasons(pane, r); if(r && r.Changed)quote(); });
      });
    }
    /* what was typed is kept, also when the guest goes back a step */
    function keep() { state.gdata = { g0: read('g0', true) }; for (var i = 1; i < state.guests; i++) state.gdata['g' + i] = read('g' + i, false); save(); }
    render();
    if (P.get('type') || P.get('kind') || P.get('in')) window.scrollTo(0, Math.max(0, stepRoot.getBoundingClientRect().top + window.scrollY - 90)); /* came to book: start at the booking, not at the photo */
  })();

  /* ================= MEMBERSHIP ================= */
  (function () {
    var root = $('#join-flow'); if (!root) return;
    var P = S.params(), M = D.memberships, st = S.store('join') || {};
    var pk = +(P.get('package') || st.package || 0);
    var state = { step: 0, package: pk || null, account: st.account || null, applicant: st.applicant || {}, members: st.members || [], accountMode: 'new', photos: {}, signedIn: false, hear: st.hear || '', referrer: st.referrer || '' };
    /* the photos stay in memory only: they cannot be kept between visits like the typed answers */
    var listEl = $('#member-lists'), LISTS = listEl ? JSON.parse(listEl.textContent) : { nationalities: [], cities: [] };
    var steps = [isAr ? 'الباقة' : 'Plan', isAr ? 'الحساب' : 'Account', isAr ? 'مقدّم الطلب' : 'Applicant', isAr ? 'الأعضاء' : 'Members', I.confirm, I.done];
    var stepRoot = $('[data-steps]', root) || $('[data-steps]'), pane = $('[data-pane]', root), side = $('[data-side]', root);
    function pkg() { for (var i = 0; i < M.packages.length; i++) if (M.packages[i].package === state.package) return M.packages[i]; return null; }
    function tier(p) { for (var i = 0; i < M.tiers.length; i++) if (M.tiers[i].id === p.tier) return M.tiers[i]; }
    function dur(p) { for (var i = 0; i < M.durations.length; i++) if (M.durations[i].months === p.months) return L(M.durations[i].label); }
    function name(p) { var t = tier(p), v = p.variant && (t.variants || []).filter(function (x) { return x.id === p.variant; })[0]; return L(v ? v.card : t.label) + ' · ' + dur(p); }
    function save() { S.store('join', { package: state.package }); }
    function extra(p) { return tier(p).members - 1; }
    /* the values are exactly the ones Shades' system accepts */
    var names = null; try { names = isAr && window.Intl && Intl.DisplayNames ? new Intl.DisplayNames(['ar'], { type: 'region' }) : null; } catch (e) {}
    var nats = LISTS.nationalities.filter(function (x) { return !isAr || x.ar || x.c; }).map(function (x) { return [x.v, isAr ? x.ar || (names ? names.of(x.c) : x.v) : x.en || x.v]; });
    if (isAr) nats = nats.slice(0, 6).concat(nats.slice(6).sort(function (p, q) { return p[1].localeCompare(q[1], 'ar'); }));
    var res = LISTS.cities.map(function (x) { return [x.v, isAr ? x.ar : x.en || x.v]; });
    var rels = [['Spouse', isAr ? 'الزوج أو الزوجة' : 'Spouse'], ['Family', isAr ? 'أحد أفراد العائلة' : 'Family'], ['Friend', isAr ? 'صديق' : 'Friend']];
    var hears = [['Social Media', isAr ? 'وسائل التواصل الاجتماعي' : 'Social media'], ['Friends & Family', isAr ? 'الأصدقاء والعائلة' : 'Friends and family'], ['Ad', isAr ? 'إعلان' : 'An ad'], ['Other', isAr ? 'أخرى' : 'Other']];
    function memberForm(prefix, title, o, isPrimary) {
      o = o || {};
      return '<div class="card"><h3>' + esc(title) + '</h3><div class="grid-2">' +
        (isPrimary ? '' : field(prefix + '-rel', isAr ? 'صلة القرابة أو العلاقة' : 'Relationship', { options: rels, value: o.rel })) +
        field(prefix + '-title', isAr ? 'اللقب' : 'Title', { options: M.application.titles.map(function (t) { return [t, isAr ? { 'Mr.': 'السيد', 'Mrs.': 'السيدة', 'Miss': 'الآنسة' }[t] || t : t]; }), value: o.title }) +
        field(prefix + '-first', isAr ? 'الاسم الأول' : 'First name', { autocomplete: 'given-name', value: o.first }) +
        field(prefix + '-last', isAr ? 'اسم العائلة' : 'Last name', { autocomplete: 'family-name', value: o.last }) +
        field(prefix + '-dob', isAr ? 'تاريخ الميلاد' : 'Date of birth', { type: 'date', v: 'dob', value: o.dob }) +
        field(prefix + '-gender', isAr ? 'الجنس' : 'Gender', { options: [['Male', isAr ? 'ذكر' : 'Male'], ['Female', isAr ? 'أنثى' : 'Female']], value: o.gender }) +
        field(prefix + '-phone', isAr ? 'رقم الجوّال' : 'Mobile number', { v: 'phone', type: 'tel', placeholder: '05XXXXXXXX', inputmode: 'tel', value: o.phone, attrs: 'dir="ltr"' }) +
        field(prefix + '-email', isAr ? 'البريد الإلكتروني' : 'Email', { v: 'email', type: 'email', value: o.email, attrs: 'dir="ltr"' }) +
        field(prefix + '-idtype', isAr ? 'نوع الهوية' : 'ID type', { options: M.application.id_types.map(function (t) { return [t, isAr ? ({ 'National ID': 'الهوية الوطنية', 'Iqama': 'الإقامة', 'Passport': 'جواز السفر' })[t] : t]; }), value: o.idtype }) +
        field(prefix + '-id', isAr ? 'رقم الهوية' : 'ID number', { v: 'id', value: o.id }) +
        field(prefix + '-nat', isAr ? 'الجنسية' : 'Nationality', { options: nats, value: o.nat }) +
        field(prefix + '-res', isAr ? 'مكان الإقامة' : 'Place of residence', { options: res, value: o.res }) +
        field(prefix + '-addr', isAr ? 'عنوان السكن' : 'Home address', { value: o.addr }) +
        field(prefix + '-job', isAr ? 'المسمّى الوظيفي' : 'Job title', { value: o.job }) +
        field(prefix + '-co', isAr ? 'الشركة' : 'Company', { value: o.co }) +
        field(prefix + '-other', isAr ? 'هل لديك عضوية في نادٍ شاطئي آخر؟' : 'Member of another beach?', { options: [['No', I.no], ['Yes', I.yes]], value: o.other }) +
        field(prefix + '-otherb', isAr ? 'ما اسم النادي؟' : 'Which beach?', { required: false, value: o.otherb }) +
        field(prefix + '-photo', isAr ? 'الصورة الشخصية' : 'Photo', { type: 'file', hint: state.photos[prefix] ? I.photoKept.replace('{f}', state.photos[prefix].name) : I.photoHint, required: !API.mock && !state.photos[prefix], attrs: 'accept="image/png,image/jpeg"' }) +
        (isPrimary ? field('a-hear', isAr ? 'كيف عرفت شيدز؟' : 'How did you hear about Shades?', { options: hears, value: state.hear }) + field('a-referrer', isAr ? 'من رشّح لك شيدز؟ (اختياري)' : 'Who referred you? (optional)', { required: false, value: state.referrer }) : '') +
        '</div></div>';
    }
    function keepPhoto(prefix) { var e = document.getElementById(prefix + '-photo'); if (e && e.files && e.files[0]) state.photos[prefix] = e.files[0]; }
    /* a phone photo can be bigger than the system takes: made smaller here, the face stays sharp */
    function shrink(file) {
      if (!file || file.size < 2.5e6 || !window.createImageBitmap) return Promise.resolve(file);
      return createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (b) {
        var k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
        c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
        return new Promise(function (ok) { c.toBlob(function (x) { ok(x ? new File([x], 'photo.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', .88); });
      }).catch(function () { return file; });
    }
    function readMember(prefix) { keepPhoto(prefix); var o = {}; ['rel', 'title', 'first', 'last', 'dob', 'gender', 'phone', 'email', 'idtype', 'id', 'nat', 'res', 'addr', 'job', 'co', 'other', 'otherb'].forEach(function (k) { o[k] = val(prefix + '-' + k); }); return o; }
    function render() {
      stepper(stepRoot, steps, state.step); var h = '', p = pkg();
      if (state.step === 0 && !M.packages.length) { h = '<div class="alert alert-err" role="status">' + esc(API.membershipError || (isAr ? 'أسعار العضوية غير متاحة حاليًا.' : 'Membership prices are unavailable.')) + '</div>';
      } else if (state.step === 0) {
        h = '<div class="pane-h"><h2>' + (isAr ? 'اختر باقتك' : 'Choose your plan') + '</h2>' + (API.membershipApplicationEnabled === false ? '<p class="small muted" role="status">' + (isAr ? 'طلبات العضوية متوقفة حاليًا. يمكنك الاطلاع على الباقات والأسعار.' : 'Membership applications are currently paused. You can view plans and prices.') + '</p>' : '') + '</div><div class="type-cards" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">' +
          M.packages.map(function (q) { return '<button type="button" class="tcard" data-pk="' + q.package + '" aria-pressed="' + (state.package === q.package) + '"><span class="tick">' + ico('check') + '</span><b>' + esc(name(q)) + '</b><span>' + (q.offer_price ? '<s>' + S.fmtMoney(q.price) + '</s> <strong>' + S.fmtMoney(q.offer_price) + '</strong>' : '<strong>' + S.fmtMoney(q.price) + '</strong>') + '</span></button>'; }).join('') + '</div>' + nav(false, true);
      } else if (state.step === 1) {
        h = '<div class="pane-h"><h2>' + (isAr ? 'حسابك' : 'Your account') + '</h2><p>' + I.loginNeeded + '</p></div><div class="card"><div class="acc-tabs seg"><button type="button" data-acc="new" aria-selected="' + (state.accountMode !== 'login') + '">' + (isAr ? 'إنشاء حساب' : 'Create account') + '</button><button type="button" data-acc="login" aria-selected="' + (state.accountMode === 'login') + '">' + (isAr ? 'تسجيل الدخول' : 'Sign in') + '</button></div><div class="grid-2">' +
          field('acc-email', isAr ? 'البريد الإلكتروني' : 'Email', { v: 'email', type: 'email', autocomplete: 'email', value: state.account ? state.account.email : '', attrs: 'dir="ltr"' }) + field('acc-pw', isAr ? 'كلمة المرور' : 'Password', state.accountMode === 'login' ? { type: 'password', autocomplete: 'current-password' } : { v: API.mock ? 'password' : 'newpass', type: 'password', autocomplete: 'new-password', hint: API.mock ? (isAr ? '8 خانات على الأقل' : 'At least 8 characters') : I.passHint }) +
          (state.accountMode !== 'login' ? field('acc-pw2', isAr ? 'تأكيد كلمة المرور' : 'Confirm password', { v: 'match', match: 'acc-pw', type: 'password', autocomplete: 'new-password' }) : '') + '</div></div>' + nav(true, true);
      } else if (state.step === 2) {
        h = '<div class="pane-h"><h2>' + (isAr ? 'بيانات مقدّم الطلب' : 'Applicant details') + '</h2></div>' + memberForm('a', I.primaryGuest, state.applicant, true) + nav(true, true);
      } else if (state.step === 3) {
        var n = p ? extra(p) : 0;
        if (!n) h = '<div class="pane-h"><h2>' + (isAr ? 'لا يوجد أعضاء إضافيون' : 'No additional members') + '</h2><p>' + (isAr ? 'تشمل العضوية الفردية شخصًا واحدًا.' : 'Solo covers one member.') + '</p></div>' + nav(true, true);
        else { h = '<div class="pane-h"><h2>' + (isAr ? 'الأعضاء الإضافيون' : 'Additional members') + '</h2></div>'; for (var i = 0; i < n; i++) h += memberForm('m' + i, I.guestN.replace('{n}', i + 2), state.members[i], false); h += nav(true, true); }
      } else if (state.step === 4) {
        var a = state.applicant;
        h = '<div class="pane-h"><h2>' + (isAr ? 'أكّد طلب العضوية' : 'Confirm your application') + '</h2><p>' + L(M.application.outcome) + '</p></div>' +
          kv([[isAr ? 'الباقة' : 'Plan', name(p)], [I.price, p.offer_price ? S.fmtMoney(p.offer_price) + ' (' + I.was + ' ' + S.fmtMoney(p.price) + ')' : S.fmtMoney(p.price)], [isAr ? 'مقدّم الطلب' : 'Applicant', (a.first || '') + ' ' + (a.last || '')]].concat(state.members.map(function (m, i) { return [I.guestN.replace('{n}', i + 2), (m.first || '') + ' ' + (m.last || '')]; }))) + termsBox('member') +
          '<div class="pane-nav"><button type="button" class="btn btn-outline" data-back><span>' + I.back + '</span></button><button type="button" class="btn btn-primary btn-lg" data-submit><span>' + (isAr ? 'إرسال طلب العضوية' : 'Submit application') + '</span>' + ico('arrow') + '</button></div>';
      } else h = '<div class="pane-h"><h2>' + (isAr ? 'تلقّينا طلب عضويتك' : 'Application received') + '</h2></div><div data-conf></div>';
      pane.innerHTML = h; pane.classList.add('is-on'); wire(); renderSide(); scrollTop(root);
    }
    function renderSide() {
      var p = pkg(), rows = [[isAr ? 'الباقة' : 'Plan', p ? name(p) : '—'], [I.membersIncluded, p ? String(tier(p).members) : '—']];
      summaryCard(side, isAr ? 'عضويتك' : 'Your membership', rows, null, p ? S.fmtMoney(p.offer_price || p.price) : null, isAr ? 'يتم السداد بعد قبول الطلب.' : 'Paid after acceptance.');
    }
    function wire() {
      $$('[data-pk]', pane).forEach(function (b) { b.addEventListener('click', function () { state.package = +b.getAttribute('data-pk'); $$('[data-pk]', pane).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); save(); renderSide(); S.track('membership_selected', { package: state.package }); }); });
      $$('[data-acc]', pane).forEach(function (b) { b.addEventListener('click', function () { state.accountMode = b.getAttribute('data-acc'); render(); }); });
      var back = $('[data-back]', pane); if (back) back.addEventListener('click', function () { state.step--; render(); });
      var next = $('[data-next]', pane); if (next) next.addEventListener('click', function () {
        if (state.step === 0) { if (!pkg()) { S.toast(isAr ? 'اختر باقة متاحة' : 'Choose an available plan'); return; } S.track('membership_application_started', { package: state.package }); }
        if (state.step === 1) {
          if (!S.validateAll(pane)) return; state.account = { email: val('acc-email') }; save();
          if (!API.mock) { /* Shades' own accounts: the application needs a signed-in guest */
            var lab = next.querySelector('span'), was = lab.textContent, pw = document.getElementById('acc-pw').value; next.disabled = true; lab.textContent = isAr ? 'لحظة من فضلك…' : 'One moment…';
            (state.accountMode === 'login' ? API.login(state.account.email, pw) : API.register(state.account.email, pw)).then(function (r) {
              next.disabled = false; lab.textContent = was;
              if (!r.ok) return showReasons(pane, r);
              state.step++; render();
            }).catch(function (e) { next.disabled = false; lab.textContent = was; showReasons(pane, {Message:e.message || I.netError}); });
            return;
          }
        }
        if (state.step === 2) { if (!S.validateAll(pane)) return; state.applicant = readMember('a'); state.hear = val('a-hear'); state.referrer = val('a-referrer'); save(); }
        if (state.step === 3) { var n = extra(pkg()); if (n) { if (!S.validateAll(pane)) return; state.members = []; for (var i = 0; i < n; i++) state.members.push(readMember('m' + i)); } else state.members = []; save(); }
        state.step++; render();
      });
      var sub = $('[data-submit]', pane); if (sub) sub.addEventListener('click', function () {
        if (!agreed(pane)) return;
        sub.disabled = true; sub.querySelector('span').textContent = I.submitting;
        var people = [state.applicant].concat(state.members), keys = people.map(function (x, i) { return i ? 'm' + (i - 1) : 'a'; });
        if (!API.mock && keys.some(function (k) { return !state.photos[k]; })) { sub.disabled = false; sub.querySelector('span').textContent = isAr ? 'إرسال طلب العضوية' : 'Submit application'; return showReasons(pane, { Error: ['A picture must be provided for each guest.'] }); }
        Promise.all(keys.map(function (k) { return shrink(state.photos[k]); })).then(function (photos) {
          return API.createMembership({ package: state.package, people: people, photos: photos, referrer: state.referrer, hear: state.hear });
        }).then(function (r) {
          if (!r.Created) throw r; S.track('membership_application_completed', { package: state.package }); S.store('join', null); state.step = 5; render(); var p = pkg();
          confirmation($('[data-conf]', pane), r.Created, [[isAr ? 'الباقة' : 'Plan', name(p)], [I.price, S.fmtMoney(p.offer_price || p.price)], [I.membersIncluded, String(tier(p).members)]],
            isAr ? ['سنراجع طلب عضويتك ونبلغك بالقرار عبر البريد الإلكتروني.', 'سنرسل لك تفاصيل السداد بعد قبول الطلب.'] : ['Shades reviews your application and emails the decision.', 'Payment details follow acceptance.'], 'Shades Beach membership', S.today());
        }).catch(function (r) { sub.disabled = false; sub.querySelector('span').textContent = isAr ? 'إرسال طلب العضوية' : 'Submit application'; if(r.Changed){state.step=0;render();} showReasons(pane, {Message:r.message || I.netError,Error:r.Error,Changed:r.Changed,Unsure:r.Unsure}); });
      });
    }
    save(); render();
  })();

  /* ================= CONTACT FORM ================= */
  (function () {
    var f = $('#contact-form'), done = $('[data-msg-done]'); if (!f || !done) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!S.validateAll(f)) return;
      var first = val('msg-name').split(/\s+/)[0];
      S.track('contact_submitted', { topic: val('msg-topic') });
      /* Shades' system has no inbox for messages: on the real site the message goes to them on WhatsApp */
      if (!API.mock) {
        done.innerHTML = '<h3>' + esc(isAr ? 'خطوة أخيرة' : 'One last step') + '</h3><p>' + (isAr ? 'رسالتك جاهزة. أرسلها إلى شيدز عبر واتساب.' : 'Your message is ready. Send it to Shades on WhatsApp.') + '</p><div class="btn-row" style="margin-top:14px"><a class="btn btn-primary" data-msg-wa href="' + esc(waLink(val('msg-topic') + '\n' + val('msg-text') + '\n\n' + val('msg-name'))) + '" target="_blank" rel="noopener"><span>' + (isAr ? 'إرسال عبر واتساب' : 'Send on WhatsApp') + '</span></a></div>';
        f.hidden = true; done.hidden = false; done.focus(); return;
      }
      done.innerHTML = '<div class="tick-anim">' + ico('check') + '</div><h3>' + esc((isAr ? 'شكرًا لك، ' : 'Thank you, ') + first + '.') + '</h3><p>' + (isAr ? 'سنردّ عليك قريبًا.' : 'We will get back to you soon.') + '</p>' +
        '<p class="tiny muted">' + (isAr ? 'نموذج أولي: لم تُرسل أي رسالة.' : 'Prototype: nothing was sent.') + '</p>';
      f.hidden = true; done.hidden = false; done.focus();
    });
  })();

  /* ================= ACCOUNT ================= */
  (function () {
    var f = $('#login-form'); if (!f) return;
    if (!API.mock) $$('[data-forgot]').forEach(function (a) { a.href = API.systemUrl('forgot-password.php'); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!S.validateAll(f)) return; var b = $('button[type=submit]', f), old = $('[data-why]', f); if (old) old.remove(); b.disabled = true;
      API.login(val('login-email'), document.getElementById('login-pw').value, $('#login-remember').checked).then(function (r) {
        b.disabled = false;
        if (!r.ok) { var d = document.createElement('div'); d.className = 'alert alert-err'; d.setAttribute('data-why', ''); d.setAttribute('role', 'alert'); d.style.marginTop = '14px'; d.innerHTML = ico('alert') + '<span>' + reasons(r).map(esc).join('<br>') + '</span>'; b.parentNode.insertBefore(d, b.nextSibling); return; }
        S.store('user', { email: r.user.email });
        if (API.mock) { location.href = D.routes.my; return; }
        /* Shades' system has no page that lists a guest's bookings, so nothing is claimed here */
        f.innerHTML = '<h3>' + (isAr ? 'أنت الآن مسجّل الدخول' : 'You are signed in') + '</h3><p>' + esc(r.user.email) + '</p><p class="muted">' + (isAr ? 'ستصلك تأكيدات الحجز والفواتير عبر البريد الإلكتروني.' : 'Booking confirmations and invoices come to your email.') + '</p><div class="btn-row" style="margin-top:14px"><a class="btn btn-primary" href="' + D.routes.visit + '"><span>' + (isAr ? 'احجز زيارة ليوم واحد' : 'Book a day') + '</span></a><a class="btn btn-outline" href="' + D.routes.memberships + '"><span>' + (isAr ? 'العضويات' : 'Memberships') + '</span></a></div>';
      }).catch(function () { b.disabled = false; S.toast(I.netError); });
    });
  })();
  (function () {
    var my = $('#my-shades'); if (!my) return;
    if (!API.mock) { location.replace(D.routes.login); return; } /* a demo page: the real site has only the sign-in */
    var u = S.store('user'); $$('[data-user]', my).forEach(function (w) { w.textContent = u ? u.email : (isAr ? 'ضيف (عرض توضيحي)' : 'Guest (demo)'); });
  })();
  }
  /* on the real site the steps wait for today's periods and open dates; on the demo they start at once */
  if (API.mock) start(); else API.ready.then(start);
})();
