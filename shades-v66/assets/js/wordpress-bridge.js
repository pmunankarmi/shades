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
 ['createHotelRequest','getVisitAvailability','getVisitPrice','getVisitQuoteForGuests','getStayAvailability','getStayPrice','peekStayPrice','createVisit','createStay','calendarBatch'].forEach(function(name){api[name]=unavailable;});
 if(!enabled){if(d.memberships){d.memberships.packages=[];api.membershipError=message;if(document.querySelectorAll){document.querySelectorAll('[data-membership-price]').forEach(function(el){el.textContent=d.lang==='ar'?'غير متاح':'Unavailable';});}}if(document.querySelector('[data-steps],#qb,[data-stay]')){var n=document.createElement('div');n.className='shades-booking-notice';n.setAttribute('role','status');n.textContent=message;document.body.appendChild(n);}return;}
 // Hotel enquiries are stored only in WordPress, with their own local reference.
 api.createHotelRequest=async function(p){
  if(typeof c.hotelRequest!=='function')throw new Error(d.lang==='ar'?'يرجى تحديث إضافة ربط الحجز لتفعيل طلبات الفندق.':'Update the booking connector to enable WordPress hotel requests.');
  var agree=document.getElementById('agree');if(!agree||!agree.checked)throw new Error(d.i18n.agree);
  if(busy.hotel)throw new Error('A hotel request is already being saved.');
  var payload={SearchType:p.type,SearchDateStart:p.checkin,SearchDateEnd:p.checkout,agreement:true,guests:p.guests.map(function(g,i){var guest={forename:g.forename,surname:g.surname};if(!i){guest.phone=g.phone;guest.email=g.email;}return guest;})};
  busy.hotel=true;
  try{keys.hotel=keys.hotel||c.newKey();remember();var r=await c.hotelRequest(payload,keys.hotel);if(!r||!Number.isInteger(r.HotelRequest)||r.HotelRequest<1||r.status!=='pending_confirmation'||r.destination!=='wordpress')throw new Error('Your hotel request was not confirmed. Retry the same request.');keys.hotel=null;remember();return r;}
  finally{busy.hotel=false;}
 };
 // Guest account cookies remain on the WordPress server, scoped to this visitor.
 if(typeof c.membership==='function'){
  api.membershipReadOnly=!!(window.ShadesBookingConfig&&window.ShadesBookingConfig.membershipReadOnly);
  api.membershipApplicationEnabled=!(window.ShadesBookingConfig&&window.ShadesBookingConfig.membershipApplicationEnabled===false);
  api.login=function(email,password){if(api.membershipReadOnly)return Promise.reject(new Error('Membership preview is read-only. No account details were sent.'));return c.membership('login',{Username:email,Password:password});};
  api.register=function(email,password){if(api.membershipReadOnly)return Promise.reject(new Error('Membership preview is read-only. No account was created.'));return c.membership('register',{Username:email,Password:password,PasswordConfirm:password});};
  api.logout=function(){return c.membership('logout');};
  api.systemUrl=function(path){return path==='forgot-password.php'?'https://service.shades.orionstaging.dev/forgot-password.php':'#';};
  api.getMembershipPrices=function(){return c.membership('prices').then(function(r){
   if(!r||r.currency!=='SAR'||!Array.isArray(r.packages))throw new Error('Membership prices are unavailable.');
   api.membershipReadOnly=r.readOnly===true;api.membershipApplicationEnabled=r.applicationEnabled!==false;api.membershipPublished=r.priceKind==='published';
   return r.packages;
  });};
  api.createMembership=async function(p){
   if(api.membershipApplicationEnabled===false)throw Object.assign(new Error(d.lang==='ar'?'طلبات العضوية متوقفة حاليًا. لم يتم إرسال أي طلب.':'Membership applications are paused. Nothing has been submitted.'),{status:503});
   var agree=document.getElementById('agree');if(!agree||!agree.checked)throw new Error(d.i18n.agree);
   if(uncertain.membership)throw new Error('The earlier application was not confirmed. Contact Shades before trying again.');
   if(busy.membership)throw new Error('An application is already being sent.');
   var selected=(d.memberships.packages||[]).find(function(q){return q.package===p.package;});
   var packages=await api.getMembershipPrices(),current=packages.find(function(q){return q.package===p.package;});
   if(!selected||!current||Number(selected.price)!==Number(current.price)){if(selected&&current)selected.price=current.price;agree.checked=false;throw Object.assign(new Error(d.i18n.priceChanged),{status:422,Changed:true});}
   var payload=new FormData();
   payload.append('Package',p.package);payload.append('HearAbout',p.hear||'');payload.append('Referrer',p.referrer||'');
   payload.append('ReviewedPrice',selected.price);payload.append('agreement','true');
   payload.append('Guests',JSON.stringify(p.people.map(function(m,i){return {Index:i,Relationship:i?m.rel:'Primary',Title:m.title,Forename:m.first,Surname:m.last,DoB:m.dob,Gender:m.gender,Phone:(window.SHADES?window.SHADES.toAscii(m.phone):String(m.phone||'')).replace(/[\s\-()]/g,''),Email:m.email,IDNo:(window.SHADES?window.SHADES.toAscii(m.id):String(m.id||'')).trim(),IDType:m.idtype,Nationality:m.nat,Residency:m.res,Address:m.addr,Job:m.job,Company:m.co,MemberOther:m.other,MemberOtherBeach:m.otherb||''};})));
   p.photos.forEach(function(photo,i){payload.append(i?'Guest'+i+'Picture':'PrimaryPicture',photo);});
   busy.membership=true;
   try{keys.membership=keys.membership||c.newKey();remember();var r=await c.membership('create',payload,keys.membership);if(!r.Created)throw new Error('Application result was not confirmed.');keys.membership=null;return r;}
   catch(e){if(e.status&&[400,401,413,422,429,503].includes(e.status))keys.membership=null;else{uncertain.membership=true;e.Unsure=true;}throw e;}
   finally{busy.membership=false;remember();}
  };
 }
 // Remove the old listing notice when a page cache still contains its markup.
 var oldMembershipNotice=document.querySelector('#plans [data-membership-status]');if(oldMembershipNotice)oldMembershipNotice.remove();
 // Replace static design rates before transactional flows start. Never fall back to them.
 if(d.memberships&&document.querySelector('#join-flow,.mcard')){
  var designs=d.memberships.packages.slice();d.memberships.packages=[];
  api.ready=(typeof api.getMembershipPrices==='function'?api.getMembershipPrices():Promise.reject(new Error(message))).then(function(prices){
   d.memberships.packages=designs.filter(function(p){return prices.some(function(q){return q.package===p.package;});}).map(function(p){var q=prices.find(function(x){return x.package===p.package;});return Object.assign({},p,{price:q.price,offer_price:null});});
   if(!d.memberships.packages.length)api.membershipError=d.lang==='ar'?'لا توجد أسعار عضوية متاحة حاليًا.':'No staging membership prices are configured.';
  }).catch(function(e){api.membershipError=d.lang==='ar'?'أسعار العضوية غير متاحة حاليًا. يرجى التواصل مع شيدز.':'Membership prices are currently unavailable. Please contact Shades.';}).then(function(){
   document.querySelectorAll('[data-membership-price]').forEach(function(el){var p=d.memberships.packages.find(function(q){return q.package===Number(el.dataset.membershipPrice);});el.textContent=p?(window.SHADES?window.SHADES.fmtMoney(p.price):'SAR '+p.price):(d.lang==='ar'?'غير متاح':'Unavailable');});

  });
 }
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
 // Only the latest requested quote may become the reviewed price.
 var reviewSequence={visit:0,stay:0};
 function reviewQuote(kind,work,args){var sequence=++reviewSequence[kind];api.reviewed[kind]=null;return work.apply(api,args).then(function(q){if(sequence===reviewSequence[kind])api.reviewed[kind]=q;return q;});}
 api.getVisitPrice=function(){return reviewQuote('visit',visitPrice,arguments);};
 api.getVisitQuoteForGuests=function(){return reviewQuote('visit',visitGuests,arguments);};
 api.peekStayPrice=function(){return stayPrice.apply(api,arguments);};
 api.getStayPrice=function(){return reviewQuote('stay',stayPrice,arguments);};
 api.createVisit=function(p){return submit('visit',p);};api.createStay=function(p){return submit('stay',p);};
})();
