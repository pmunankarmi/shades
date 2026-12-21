/* Shades Beach data/API layer: the one place that talks to Shades' reservation system
   (service.shadesbeach.com). Every UI call goes through this object, nothing else knows where the
   numbers come from. What it does depends on the address the page is served from (content/booking.json):
     live   shadesbeach.com            real prices and dates, requests are sent to Shades
     test   anything.shadesbeach.com   real prices and dates, requests are NOT sent
     local  localhost + ?booking=local a test copy, requests stay on this computer
     demo   everywhere else            the stored snapshot, nothing leaves the page */
(function () {
  'use strict';
  var D = window.SHADES_DATA;
  var VAT = D.pricing.vat_rate || 0.15;
  var MUNI = D.pricing.stay.muni_rate || 0.025;

  var ENDPOINTS = {
    timeslots:        'Public/Requests/GetTimeslots.php',              // GET
    visitAvailability:'Bookings/Requests/GetVisitAvailabilityForDate.php', // POST SearchGuests, SearchDate
    visitPrice:       'Bookings/Requests/GetDynamicVisitPrice.php',    // POST SearchDate, TimeSlot, GuestData(JSON)
    referral:         'Bookings/Requests/ValidateReferralCode.php',    // POST Code, CategoryType, Category
    createVisit:      'Bookings/Requests/CreateVisit.php',             // POST multipart Type, ReferralCode, Referer, SearchDate, TimeSlot, GuestData
    stayOpenDates:    'Bookings/Requests/GetStayOpenDates.php',        // GET months=3
    stayAvailability: 'Bookings/Requests/GetStayAvailabilityForDate.php', // POST SearchDateStart, SearchDateEnd, SearchGuests, SearchType
    stayPrice:        'Bookings/Requests/GetDynamicStayPrice.php',     // POST SearchType, SearchDateStart, SearchDateEnd, ReferralCode, GuestData
    createStay:       'Bookings/Requests/CreateStay.php',              // POST SearchType, searchDays, Referer, ReferralCode, SearchDateStart, SearchDateEnd, GuestData
    login:            'Authentication/Requests/RequestLogin.php',      // POST Username, Password, Remember
    register:         'Authentication/Requests/RequestRegister.php',   // POST Username, Password, PasswordConfirm, Marketing
    createMembership: 'Membership/Requests/CreateMembership.php',      // POST multipart Package, Guests(JSON), Referrer, HearAbout, PrimaryPicture, Guest<N>Picture (session required)
    announcement:     'Index/Requests/GetAnnouncement.php'             // GET
  };

  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function round2(n) { return Math.round(n * 100) / 100; }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }

  /* ---- pricing engine: mirrors the backend matrix so quotes match the live site ---- */
  function dayType(isoDate) {
    var g = parse(isoDate).getDay();
    var dt = D.pricing.visit.day_types;
    if (dt.closed.indexOf(g) >= 0) return null;
    return dt.weekend.indexOf(g) >= 0 ? 'weekend' : 'weekday';
  }
  function eventSlot(name) { return D.timeslots.filter(function (s) { return s.name === name && s.date; })[0] || null; }
  function quoteVisit(isoDate, slot, counts) {
    var dt = dayType(isoDate);
    if (!dt) return null;
    var ev = eventSlot(slot), u = ev ? (ev.date === isoDate ? ev.units : null) : D.pricing.visit.unit_pre_tax[dt][slot];
    if (!u) return null;
    var F = (counts.ladies || 0) + (counts.couples || 0), M = (counts.gentlemen || 0) + (counts.couples || 0);
    var c = Math.min(F, M), l = F - c, g = M - c;
    var lines = [
      { cat: 'couples', n: c, unit: u.couples }, { cat: 'ladies', n: l, unit: u.ladies }, { cat: 'gentlemen', n: g, unit: u.gentlemen },
      { cat: 'youngAdults', n: counts.youngAdults || 0, unit: u.youngAdults }, { cat: 'kids', n: counts.kids || 0, unit: u.kids },
      { cat: 'householdAssistants', n: counts.householdAssistants || 0, unit: u.householdAssistants }
    ].filter(function (x) { return x.n > 0; });
    if (lines.some(function (x) { return !(x.unit > 0); })) return null; /* a kind of guest the event has no ticket for */
    var base = round2(lines.reduce(function (s, x) { return s + x.n * x.unit; }, 0));
    var vat = round2(base * VAT);
    lines.forEach(function (x) { x.gross = Math.round(x.n * x.unit * (1 + VAT)); });
    return { dayType: dt, lines: lines, base: base, vat: vat, muni: 0, total: Math.round(base + vat) };
  }
  function stayNightRate(type, isoDate) {
    var g = parse(isoDate).getDay();
    var t = D.pricing.stay.by_type[type];
    if (!t || D.pricing.stay.closed_checkin_weekdays.indexOf(g) >= 0) return null;
    if (g === 4) return t.thu;
    if (g === 5) return t.fri;
    return t.mon_wed;
  }
  function quoteStay(type, checkin, nights) {
    var total = 0, nightsOut = [];
    for (var i = 0; i < nights; i++) {
      var d = addDays(checkin, i), r = stayNightRate(type, d);
      if (r === null) return null;
      nightsOut.push({ date: d, rate: r });
      total += r;
    }
    var base = round2(total / (1 + VAT + MUNI));
    return { nights: nightsOut, total: total, base: base, vat: round2(base * VAT), muni: round2(base * MUNI), checkout: addDays(checkin, nights) };
  }

  /* ---- which system this page talks to ---- */
  var BK = D.booking || {}, HOST = location.hostname;
  var MODE = (function () {
    if ((BK.live_hosts || []).indexOf(HOST) >= 0) return 'live';
    if (BK.test_suffix && HOST.slice(-BK.test_suffix.length) === BK.test_suffix) return 'test';
    if (HOST === 'localhost' || HOST === '127.0.0.1') { /* only ever on the developer's own computer */
      var q = new URLSearchParams(location.search).get('booking');
      try { if (q) sessionStorage.setItem('shades_booking_mode', q); q = q || sessionStorage.getItem('shades_booking_mode'); } catch (e) {}
      if (q === 'local') return 'local';
    }
    return 'demo';
  })();
  var MOCK = MODE === 'demo', SENDS = MODE === 'live' || MODE === 'local';
  document.documentElement.setAttribute('data-booking', MODE);

  /* ---- real transport ---- */
  function call(path, opt, ms) {
    var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, ms || 15000);
    return fetch(API.base + path, Object.assign({ credentials: 'include' }, c ? { signal: c.signal } : {}, opt || {})).then(function (r) {
      return r.text().then(function (x) {
        clearTimeout(t);
        if (r.status === 429) return { Error: ['busy'], Busy: true };
        /* the next version of the system refuses a request whose price changed since the quote */
        if (r.status === 409) return { Error: ['price changed'], Changed: true };
        try { return JSON.parse(x); } catch (e) { throw { BadAnswer: r.status }; }
      });
    });
  }
  function post(path, data, multipart, ms) {
    var body = multipart ? new FormData() : new URLSearchParams();
    Object.keys(data).forEach(function (k) { if (data[k] != null) body.append(k, data[k]); });
    return call(path, { method: 'POST', body: body }, ms);
  }
  function get(path, q) { return call(path + (q ? '?' + new URLSearchParams(q).toString() : ''), null, 8000); }
  /* the system answers {"Error": "text"} or {"Error": ["text", ...]} */
  function errList(r) { var e = r && r.Error; return !e ? [] : Array.isArray(e) ? e : [String(e)]; }
  /* sending: no answer does not mean it was not received, so the guest is told to check before sending again */
  function send(path, data, multipart) { return post(path, data, multipart, 60000).catch(function () { throw { Unsure: true }; }); }

  /* ---- who is coming: one entry per guest in the order the form asks, the main guest (an adult) first ---- */
  var AGE = { adult: '19-30', youngAdults: '11-18', kids: 'Kids 2-10', householdAssistants: 'Household Assistant' };
  function guestPlan(c) {
    var out = [], i;
    for (i = 0; i < (c.couples || 0); i++) out.push({ gender: 'Male' }, { gender: 'Female' });
    for (i = 0; i < (c.ladies || 0); i++) out.push({ gender: 'Female' });
    for (i = 0; i < (c.gentlemen || 0); i++) out.push({ gender: 'Male' });
    ['youngAdults', 'kids', 'householdAssistants'].forEach(function (k) { for (i = 0; i < (c[k] || 0); i++) out.push({ age: AGE[k] }); });
    return out;
  }
  function countsFrom(list) {
    var c = { ladies: 0, gentlemen: 0, couples: 0, youngAdults: 0, kids: 0, householdAssistants: 0 };
    list.forEach(function (g) {
      var k = Object.keys(AGE).filter(function (a) { return AGE[a] === g.age; })[0];
      if (k && k !== 'adult') c[k]++; else if (g.gender === 'Female') c.ladies++; else c.gentlemen++;
    });
    return c;
  }
  function priceGuests(list) { return list.map(function (g, i) { return { isPrimary: i === 0, gender: g.gender || 'Male', age: g.age || AGE.adult }; }); }
  function ascii(s) { return window.SHADES ? window.SHADES.toAscii(s || '') : String(s || ''); }
  /* the system wants a phone and an email for every guest; the form only asks the main guest, so theirs stands for the group */
  function sendGuests(list) {
    var p = list[0] || {};
    return list.map(function (g, i) {
      return { isPrimary: i === 0, forename: g.forename, surname: g.surname, gender: g.gender, age: g.age, ID: ascii(g.ID).trim(),
        phone: ascii(g.phone || p.phone).replace(/[\s\-()]/g, ''), email: (g.email || p.email || '').trim() };
    });
  }

  /* ---- the system's answers in the shape the pages draw ---- */
  function promoOff(base, taxRate, promo) {
    if (!promo || !promo.valid) return 0;
    if (promo.type === 'percentage') return round2(base * promo.percent / 100);
    if (promo.type === 'fixed' && promo.fixed != null) return Math.max(0, round2(base - promo.fixed / (1 + taxRate)));
    return 0;
  }
  function readVisit(r, date, promo) {
    if (errList(r).length) return { Error: errList(r) };
    var b = r.breakdown || {}, cn = b.counts || {}, up = b.unitPricesPreTax || {}, def = 0, hole = false, lines = [];
    ['couples', 'ladies', 'gentlemen', 'youngAdults', 'kids', 'householdAssistants'].forEach(function (k) {
      if (!(cn[k] > 0)) return;
      if (!(up[k] > 0)) hole = true;
      def += cn[k] * up[k]; lines.push({ cat: k, n: cn[k], unit: +up[k] });
    });
    /* a period that is not sold on that day comes back with a price of 0: never show it as free */
    if (hole || !(r.totalWithTaxes > 0)) return { Error: ['not sold'], NotSold: true };
    var rate = r.price > 0 ? r.vatAmount / r.price : VAT, k = def > 0 ? r.price / def : 1;
    /* today's system does not price a visit with a code, so it is worked out here; a version that does is trusted */
    var own = r.discount && r.discount.applied, off = own ? 0 : promoOff(+r.price, rate, promo);
    lines.forEach(function (x) { x.gross = Math.round(x.n * x.unit * k * (1 + rate)); });
    var base = round2(r.price - off), vat = off ? round2(base * rate) : +r.vatAmount;
    return { price: base, defaultPrice: +r.price, vatAmount: vat, municipalityFeeAmount: 0, totalWithTaxes: off ? Math.round(base + vat) : +r.totalWithTaxes, lines: lines, dayType: dayType(date), discount: own ? Math.max(0, round2(r.defaultPrice - r.price)) : off, hash: r.quoteHash };
  }
  function readStay(r, start, n) {
    if (errList(r).length) return { Error: errList(r) };
    if (!(r.totalWithTaxes > 0)) return { Error: ['not sold'], NotSold: true };
    var d = r.discount || {}, off = d.applied ? Math.max(0, Math.round((r.defaultPrice - r.price) * (1 + VAT + MUNI))) : 0;
    return { price: +r.price, vatAmount: +r.vatAmount, municipalityFeeAmount: +r.municipalityFeeAmount, totalWithTaxes: +r.totalWithTaxes, discount: off, hash: r.quoteHash,
      nights: [{ date: start, count: n, rate: Math.round(r.totalWithTaxes + off) }] };
  }
  /* visit periods: ours keep their names; a new one (an event night) shows the name Shades gave it */
  function readSlots(list) {
    var known = {}; D.timeslots.forEach(function (s) { known[s.name] = s; });
    var ar = function (x) { return x === '12:00 AM' ? '12:00 منتصف الليل' : x.replace('AM', 'ص').replace('PM', 'م'); };
    return (list || []).filter(function (x) { return +x.IsActive; }).map(function (x) {
      var name = x.DisplayName || x.Name, hrs = /(\d{1,2}:\d{2} [AP]M)\s*[-–]\s*(\d{1,2}:\d{2} [AP]M)/.exec(name), k = known[x.Name], s;
      var day = /\(\D*(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})\)/.exec(name);
      var mon = day ? 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(day[2].toLowerCase()) / 3 : -1;
      s = k ? Object.assign({}, k) : { name: x.Name, start: x.StartTime, end: x.EndTime, time: { en: '', ar: '' }, note: { en: '', ar: '' }, extra: true };
      if (!k) { var nm = name.replace(/\s*\(.*\)\s*/, ' ').replace(hrs ? hrs[0] : /$^/, '').trim(); s.label = { en: nm, ar: nm }; }
      if (hrs) s.time = { en: hrs[1] + ' – ' + hrs[2], ar: ar(hrs[1]) + ' – ' + ar(hrs[2]) };
      var told = (D.events || []).filter(function (e) { return e.slot === x.Name; })[0]; if (told) s.label = told.title; /* our list has the Arabic name too */
      if (day && mon >= 0 && mon % 1 === 0) s.date = day[3] + '-' + String(mon + 1).padStart(2, '0') + '-' + String(day[1]).padStart(2, '0');
      s.order = +x.DisplayOrder; return s;
    });
  }

  var slotCache = {}, refCounter = 0;
  function makeRef(prefix) { refCounter++; return prefix + '-' + Date.now().toString(36).slice(-4).toUpperCase() + String(refCounter).padStart(2, '0'); }
  var openSet = null;
  function setOpen(list) { openSet = {}; list.forEach(function (d) { openSet[d] = true; }); D.stays.open_dates = list; }
  function openDates() { if (!openSet) { openSet = {}; (D.stays.open_dates || []).forEach(function (d) { openSet[d] = true; }); } return openSet; }

  var API = {
    mode: MODE, mock: MOCK, sends: SENDS, down: false,
    base: MODE === 'local' ? BK.local_service : BK.service,
    endpoints: ENDPOINTS,
    systemUrl: function (p) { return BK.system_site + p; },
    errors: errList, guestPlan: guestPlan, countsFrom: countsFrom,
    latency: 260,
    dayType: dayType, quoteVisit: quoteVisit, quoteStay: quoteStay, addDays: addDays, iso: iso, parse: parse,

    getTimeslots: function () {
      if (!API.mock) return get(ENDPOINTS.timeslots).then(function (r) { return readSlots(r.timeslots); });
      return delay(80).then(function () { return D.timeslots; });
    },
    getVisitAvailability: function (date, guests) {
      if (!API.mock) return post(ENDPOINTS.visitAvailability, { SearchGuests: guests, SearchDate: date }).then(function (r) { return r.Result; });
      return delay(API.latency).then(function () { return dayType(date) ? 'Available' : 'Closed'; });
    },
    /* who: the numbers picked ({ladies: 2, ...}) or the guests as typed in the form ([{gender, age}, ...]) */
    getVisitPrice: function (date, slot, who, promo) {
      var list = Array.isArray(who) ? who : guestPlan(who), counts = Array.isArray(who) ? countsFrom(who) : who;
      if (!API.mock) return post(ENDPOINTS.visitPrice, { SearchDate: date, TimeSlot: slot, GuestData: JSON.stringify(priceGuests(list)), ReferralCode: promo && promo.code || '' }).then(function (r) { return readVisit(r, date, promo); });
      return delay(API.latency).then(function () {
        var q = quoteVisit(date, slot, counts);
        if (!q) return { Error: ['No pricing rule for that date'], NotSold: true };
        var discount = 0;
        discount = promoOff(q.base, VAT, promo);
        var base = round2(q.base - discount), vat = round2(base * VAT);
        return { price: base, defaultPrice: q.base, vatAmount: vat, municipalityFeeAmount: 0, totalWithTaxes: Math.round(base + vat), lines: q.lines, dayType: q.dayType, discount: discount };
      });
    },
    /* what each period costs one lady on that date, an event night on its own date ({name: SAR}); 0 = not sold then. Connected only. */
    getSlotPrices: function (date) {
      if (API.mock) return Promise.resolve(null);
      slotCache[date] = slotCache[date] || Promise.all(D.timeslots.map(function (s) {
        return API.getVisitPrice(s.date || date, s.name, { ladies: 1 }).then(function (q) { return q.Error ? (q.NotSold ? 0 : null) : q.totalWithTaxes; }, function () { return null; });
      })).then(function (v) { var o = {}; D.timeslots.forEach(function (s, i) { o[s.name] = v[i]; }); return o; });
      return slotCache[date];
    },
    validateReferral: function (code, ctx) {
      if (!API.mock) return post(ENDPOINTS.referral, Object.assign({ Code: code.trim().toUpperCase() }, ctx || {}));
      return delay(API.latency).then(function () {
        var c = (code || '').trim().toUpperCase();
        /* Example code for the demo only; the real codes are in the booking system. */
        if (c === 'SHADES10') return { Valid: true, DiscountType: 'percentage', DiscountPercent: 10, CategorySpecific: false };
        return { Valid: false, Message: 'invalid' };
      });
    },
    /* payload: {date, slot, guests, code, referer, hash}; QuoteHash is for the next version of the system, today's ignores it */
    createVisit: function (p) {
      if (SENDS) return send(ENDPOINTS.createVisit, { Type: 'Beach', ReferralCode: p.code || '', Referer: p.referer || '', SearchDate: p.date, TimeSlot: p.slot, GuestData: JSON.stringify(sendGuests(p.guests)), QuoteHash: p.hash }, true);
      return delay(900).then(function () { return { Created: makeRef('SB') }; });
    },
    getStayOpenDates: function () {
      if (!API.mock) return get(ENDPOINTS.stayOpenDates, { months: 3 }).then(function (r) { return r.openDates || []; });
      return delay(80).then(function () { return D.stays.open_dates || []; });
    },
    stayType: function (type) { return (D.stays.items || []).filter(function (t) { return t.id === type; })[0] || null; },
    /* the hotel is not in the reservation system yet: no rates and no list of open dates. The guest picks any date
       and Shades confirms the room and the price. It turns into a normal stay once request_only is dropped in stays.json */
    isRequestOnly: function (type) { var t = API.stayType(type); return !!(t && t.request_only); },
    maxGuests: function (type) { var t = API.stayType(type); return t && t.guests_per_booking || D.site.booking.max_guests_per_stay_booking || 2; },
    isOpenDate: function (d, type) { return API.isRequestOnly(type) || !!openDates()[d]; },
    maxNights: function (checkin, type) {
      var n = 0, cap = D.site.booking.max_nights || 14;
      for (var i = 0; i < cap; i++) { if (!API.isOpenDate(addDays(checkin, i), type)) break; n++; }
      return Math.max(n, 1);
    },
    getStayAvailability: function (type, start, end, guests) {
      if (!API.mock) return post(ENDPOINTS.stayAvailability, { SearchDateStart: start, SearchDateEnd: end, SearchGuests: guests || 1, SearchType: type }).then(function (r) { return r.Result; });
      return delay(API.latency).then(function () {
        var n = Math.round((parse(end) - parse(start)) / 864e5), ok = true;
        for (var i = 0; i < n; i++) if (!API.isOpenDate(addDays(start, i), type)) ok = false;
        return ok ? 'Available' : 'Closed';
      });
    },
    getStayPrice: function (type, start, end, promo, guests) {
      var nn = Math.round((parse(end) - parse(start)) / 864e5);
      if (!API.mock) return post(ENDPOINTS.stayPrice, { SearchType: type, SearchDateStart: start, SearchDateEnd: end, ReferralCode: promo && promo.code || '', GuestData: JSON.stringify(priceGuests(guestPlan({ gentlemen: guests || 1 }))) }).then(function (r) { return readStay(r, start, nn); });
      return delay(API.latency).then(function () {
        var n = Math.round((parse(end) - parse(start)) / 864e5);
        var q = quoteStay(type, start, n);
        if (!q) return { Error: ['No pricing rule found for ' + type + '.'] };
        var discount = promo && promo.valid && promo.type === 'percentage' ? round2(q.base * promo.percent / 100) : 0;
        var base = round2(q.base - discount), vat = round2(base * VAT), muni = round2(base * MUNI);
        return { price: base, vatAmount: vat, municipalityFeeAmount: muni, totalWithTaxes: Math.round(base + vat + muni), nights: q.nights, discount: discount };
      });
    },
    /* payload: {type, checkin, checkout, nights, guests, code, hash} */
    createStay: function (p) {
      if (SENDS) return send(ENDPOINTS.createStay, { SearchType: p.type, searchDays: p.nights, Referer: '', ReferralCode: p.code || '', SearchDateStart: p.checkin, SearchDateEnd: p.checkout, GuestData: JSON.stringify(sendGuests(p.guests)), QuoteHash: p.hash });
      return delay(900).then(function () { return { Created: makeRef('ST') }; });
    },
    /* payload: {package, people: [form values], photos: [File], referrer, hear}. Needs a signed-in account. */
    createMembership: function (p) {
      if (!SENDS) return delay(1100).then(function () { return { Created: makeRef('MB') }; });
      var data = { Package: p.package, Referrer: p.referrer || '', HearAbout: p.hear || '', Guests: JSON.stringify(p.people.map(function (m, i) {
        return { Index: i, Relationship: i ? m.rel : 'Primary', Title: m.title, Forename: m.first, Surname: m.last, DoB: m.dob, Gender: m.gender, Phone: ascii(m.phone).replace(/[\s\-()]/g, ''), Email: m.email,
          IDNo: ascii(m.id).trim(), IDType: m.idtype, Nationality: m.nat, Residency: m.res, Address: m.addr, Job: m.job, Company: m.co, MemberOther: m.other, MemberOtherBeach: m.otherb || '' };
      })) };
      p.photos.forEach(function (f, i) { data[i ? 'Guest' + i + 'Picture' : 'PrimaryPicture'] = f; });
      var go = function () { return send(ENDPOINTS.createMembership, data, true).then(function (r) { return r.MembershipID ? { Created: r.MembershipID } : r; }); };
      return go().then(function (r) {
        /* the system refuses its own choice "Friends & Family" (it checks the text after turning & into &amp;): the application
           is not lost for that, it goes again as "Other". Nothing is created by a refused request. */
        if (data.HearAbout !== 'Other' && /how did you hear/i.test(errList(r).join(' '))) { data.HearAbout = 'Other'; return go(); }
        return r;
      });
    },
    /* Shades' accounts. Already signed in counts as signed in. */
    login: function (email, password, remember) {
      if (!SENDS) return delay(600).then(function () { return { ok: !!email && !!password, user: { email: email } }; });
      return post(ENDPOINTS.login, { Username: email, Password: password, Remember: remember ? 'on' : '' }).then(function (r) { return signedIn(r, email); });
    },
    register: function (email, password, marketing) {
      if (!SENDS) return delay(700).then(function () { return { ok: !!email && !!password, user: { email: email, marketing: !!marketing } }; });
      return post(ENDPOINTS.register, { Username: email, Password: password, PasswordConfirm: password, Marketing: marketing ? 'on' : '' }).then(function (r) { return signedIn(r, email); });
    },
    getAnnouncement: function () {
      if (!API.mock) return get(ENDPOINTS.announcement);
      return Promise.resolve({ Enabled: true, Content: '', Time: 0 });
    }
  };
  function signedIn(r, email) { var e = errList(r); return r.Success || /already logged in/i.test(e.join(' ')) ? { ok: true, user: { email: email } } : { ok: false, Error: e, Busy: r.Busy }; }

  /* today's visit periods and open stay dates, kept for ten minutes so moving between pages asks once */
  /* on the demo, event nights come from the What's On list; connected, the system names them itself */
  if (MOCK) (D.events || []).forEach(function (e) { if (e.slot && e.units && e.date >= iso(new Date())) D.timeslots.push({ name: e.slot, label: e.title, time: e.time || { en: '', ar: '' }, note: { en: '', ar: '' }, date: e.date, units: e.units, order: 9, extra: true }); });
  API.ready = (function () {
    if (MOCK) return Promise.resolve();
    var key = 'shades_live_' + MODE, kept = null;
    function use(v) { D.timeslots = v.slots; setOpen(v.open); }
    try { kept = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) {}
    if (kept && Date.now() - kept.t < 6e5) { use(kept); return Promise.resolve(); }
    return Promise.all([API.getTimeslots(), API.getStayOpenDates()]).then(function (r) {
      if (!r[0].length) throw 0;
      var v = { t: Date.now(), slots: r[0], open: r[1] }; use(v);
      try { sessionStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
    }).catch(function () { API.down = true; });
  })();
  window.SHADES_API = API;
})();
