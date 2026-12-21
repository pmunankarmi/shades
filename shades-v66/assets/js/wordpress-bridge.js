/* The V6.6 forms use the WordPress connector. No demo success, direct service fetches or client-side rates. */
(function(){'use strict';
 var api=window.SHADES_API,d=window.SHADES_DATA,c=window.ShadesBooking,cfg=window.ShadesThemeBooking||{},enabled=!!(cfg.enabled&&c),stores={},keys={},uncertain={},busy={};
 var message=d.lang==='ar'?'الاتصال بنظام الحجز غير مفعّل بعد. تواصل مع شيدز للاستفسار.':'Booking connection is not enabled yet. Please contact Shades for availability.';
 try{var saved=JSON.parse(sessionStorage.getItem('shades_connector_attempts')||'{}');keys=saved.keys||{};uncertain=saved.uncertain||{};}catch(_){}
 function remember(){try{sessionStorage.setItem('shades_connector_attempts',JSON.stringify({keys:keys,uncertain:uncertain}));}catch(_){}}
 function requirePrice(q){if(!q||!Number.isFinite(Number(q.totalWithTaxes))||Number(q.totalWithTaxes)<=0)throw new Error(d.i18n.priceUnavailable);return q;}
 function unavailable(){return Promise.reject(new Error(message));}
 if(window.ShadesBookingConfig&&Array.isArray(window.ShadesBookingConfig.visitSlots))d.timeslots=d.timeslots.filter(function(slot){return window.ShadesBookingConfig.visitSlots.includes(slot.name);});
 d.i18n.serviceQuote=d.lang==='ar'?'السعر قبل الضريبة':'Service price before tax';
 api.mode='wordpress';api.mock=false;api.sends=enabled;api.base='';api.ready=Promise.resolve();api.isOpenDate=function(){return false;};api.maxNights=function(){return 14;};
 api.login=api.register=api.createMembership=function(){return Promise.reject(new Error(d.lang==='ar'?'يرجى التواصل مع شيدز بخصوص الحساب أو العضوية.':'Please contact Shades for account access or membership applications.'));};
 api.getTimeslots=function(){return Promise.resolve(d.timeslots.filter(function(s){return !s.date||s.date>=api.iso(new Date());}));};api.getAnnouncement=function(){return Promise.resolve({});};api.validateReferral=function(){return Promise.resolve({Valid:false});};api.getStayOpenDates=function(){return Promise.resolve([]);};api.getVisitPrices=function(){return Promise.resolve(null);};
 ['getVisitAvailability','getVisitPrice','getVisitQuoteForGuests','getStayAvailability','getStayPrice','createVisit','createStay','calendarBatch'].forEach(function(name){api[name]=unavailable;});
 if(!enabled){if(document.querySelector('[data-steps],#qb,[data-stay]')){var n=document.createElement('div');n.className='shades-booking-notice';n.setAttribute('role','status');n.textContent=message;document.body.appendChild(n);}return;}
 api.calendarBatch=function(dates,o){if(o.mode==='stay'&&api.isRequestOnly(o.type))return Promise.resolve(Object.fromEntries(dates.map(function(date){return [date,'Available'];}))); var state=window.SHADES?window.SHADES.store(o.mode==='stay'?'stay':'visit')||{}:{};var n=o.guests|| (o.mode==='stay'?Number(state.guests||2):api.guestPlan(state.counts||{ladies:1}).length);var type=o.type||state.type||'glamp-1',nights=Number(o.nights||state.nights||1);var key=o.mode+':'+type+':'+nights;
  if(!stores[key])stores[key]=new window.ShadesVisitAvailabilityStore(function(batch,guests){return o.mode==='stay'?c.stayCalendar(batch,guests,type,nights):c.calendar(batch,guests);});
  return stores[key].get(dates,n);
 };
 api.getVisitAvailability=function(date,n){return c.availability('visit',{SearchDate:date,SearchGuests:n}).then(function(r){return r.Result;});};
 api.getVisitQuoteForGuests=function(date,slot,list){return c.quote({SearchDate:date,TimeSlot:slot,guests:list.map(function(g){return {gender:g.gender||'Male',age:g.age||'19-30'};})}).then(function(q){requirePrice(q);q.lines=[{cat:'serviceQuote',n:1,gross:q.price}];return q;});};
 api.getVisitPrice=function(date,slot,counts){return api.getVisitQuoteForGuests(date,slot,Array.isArray(counts)?counts:api.guestPlan(counts));};
 api.getStayAvailability=function(type,start,end,n){return c.availability('stay',{SearchType:type,SearchDateStart:start,SearchDateEnd:end,SearchGuests:n}).then(function(r){return r.Result;});};
 api.getStayPrice=function(type,start,end,promo,n){return c.stayQuote({SearchType:type,SearchDateStart:start,SearchDateEnd:end,SearchGuests:n}).then(function(q){requirePrice(q);q.nights=[{date:start,count:Math.round((api.parse(end)-api.parse(start))/864e5),rate:q.price}];return q;});};
 function clean(list){var p=list[0]||{};return list.map(function(g,i){return {isPrimary:i===0,forename:g.forename,surname:g.surname,gender:g.gender,age:g.age,ID:g.ID,phone:g.phone||p.phone,email:g.email||p.email};});}
 async function submit(kind,p){
  if(uncertain[kind])throw new Error('The service has not confirmed the earlier request. Contact Shades before trying again.');
  if(busy[kind])throw new Error('A booking request is already being sent.');
  var agree=document.getElementById('agree');if(!agree||!agree.checked)throw new Error(d.i18n.agree);
  var payload=kind==='visit'?{SearchDate:p.date,TimeSlot:p.slot,Referer:p.referer||'',guests:clean(p.guests),Type:'false',agreement:true}:{SearchType:p.type,SearchDateStart:p.checkin,SearchDateEnd:p.checkout,guests:clean(p.guests),agreement:true};
  busy[kind]=true;
  try{
   var reviewed=api.reviewed&&api.reviewed[kind];
   var quote=kind==='visit'?await api.getVisitQuoteForGuests(p.date,p.slot,p.guests):await api.getStayPrice(p.type,p.checkin,p.checkout,null,p.guests.length);
   if(!reviewed||Number(reviewed.totalWithTaxes)!==Number(quote.totalWithTaxes)){api.reviewed[kind]=null;agree.checked=false;throw Object.assign(new Error(d.i18n.priceChanged),{status:422,Changed:true});}
   keys[kind]=keys[kind]||c.newKey();remember();var result=await c.create(kind,payload,keys[kind]);
   if(!result.Created)throw new Error('The booking service did not confirm the request.');
   keys[kind]=null;Object.keys(stores).forEach(function(k){stores[k].clear();});return result;
  }catch(e){if(e.status&&[400,422,429].includes(e.status))keys[kind]=null;else if(keys[kind]){uncertain[kind]=true;e.Unsure=true;}if(e.status===429)e.Busy=true;throw e;}finally{busy[kind]=false;remember();}
 }
 api.reviewed={};var visitPrice=api.getVisitPrice,visitGuests=api.getVisitQuoteForGuests,stayPrice=api.getStayPrice;
 // Remember the quote displayed by the form for the final price check.
 api.getVisitPrice=function(){return visitPrice.apply(api,arguments).then(function(q){api.reviewed.visit=q;return q;});};
 api.getVisitQuoteForGuests=function(){return visitGuests.apply(api,arguments).then(function(q){api.reviewed.visit=q;return q;});};
 api.getStayPrice=function(){return stayPrice.apply(api,arguments).then(function(q){api.reviewed.stay=q;return q;});};
 api.createVisit=function(p){return submit('visit',p);};api.createStay=function(p){return submit('stay',p);};
})();
