const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const source = fs.readFileSync('shades-v66/assets/js/flows.js', 'utf8');
const stay = source.split('  /* ================= STAY ================= */')[1].split('  /* ================= MEMBERSHIP ================= */')[0];
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function setup({lang='en', params='', stale=false, quoteError=false, closed=false, hotelError=false}={}) {
 const calls=[], events=[], fields=[]; let cur=0, labels=[], valid=true, consent=false, nodes={};
 const el=()=>({innerHTML:'',disabled:false,classList:{add(){},toggle(){}},handlers:{},addEventListener(n,f){this.handlers[n]=f;},setAttribute(){},querySelector(){return {textContent:''};}});
 const root=el(),steps=el(),side=el(),pane=el();
 Object.defineProperty(pane,'innerHTML',{get(){return this.html||'';},set(v){this.html=v;nodes={};}});
 function $(selector,scope) {
  if(selector==='#stay-flow')return root;
  if(selector==='[data-steps]')return steps;
  if(selector==='[data-pane]')return pane;
  if(selector==='[data-side]')return side;
  const key=(selector.match(/^\[([^=\]]+)/)||[])[1];
  if(scope===pane && key && new RegExp(key+'(?:[\\s=>])').test(pane.innerHTML))return nodes[selector]||(nodes[selector]=el());
  return null;
 }
 function $$(selector,scope) {
  if(selector==='[data-type]' && scope===pane)return [...pane.innerHTML.matchAll(/data-type="([^"]+)"/g)].map(m=>({setAttribute(){},getAttribute(){return m[1];},addEventListener(n,f){this.click=f;nodes[m[1]]=this;}}));
  return [];
 }
 const D=JSON.parse(fs.readFileSync('shades-v66/content/'+lang+'/book-stay.json','utf8'));
 D.routes={terms:'/terms/',refunds:'/refunds/',home:'/'};
 const quote={price:1148.94,vatAmount:172.34,municipalityFeeAmount:28.72,totalWithTaxes:1350,nights:[{date:'2026-12-24',count:1,rate:1148.94}]};
 const API={mode:'wordpress',mock:false,isRequestOnly:id=>/^hotel-/.test(id||''),maxGuests:id=>id==='hotel-1'?1:id==='hotel-3'?3:2,maxNights:()=>14,addDays:(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+n*86400000).toISOString().slice(0,10),getStayAvailability:async(...a)=>{calls.push(['availability',...a]);return closed?'Closed':'Available';},getStayPrice:async(...a)=>{calls.push(['quote',...a]);if(quoteError)throw Error('Quote unavailable');return quote;},createHotelRequest:async p=>{calls.push(['hotel-request',p]);if(hotelError)throw Error('Save unavailable');return {HotelRequest:72,status:'pending_confirmation',destination:'wordpress'};},createStay(){throw Error('Booking submissions forbidden in tests');}};
 const S={$,$$,params:()=>new URLSearchParams(params),store:()=>stale?{type:'removed-room'}:null,goodDate:()=>true,L:o=>typeof o==='object'?o[lang]:o,fmtDate:s=>s,guestsLabel:n=>String(n),nightsLabel:n=>String(n),fmtMoney:n=>'SAR '+n,track:(...x)=>events.push(x),validateAll:()=>valid,pickDate(m,d,n,fn){fn('2026-12-24');},pickNights(){},pickGuests(){},toast(){}};
 const guest={forename:'A<&',surname:'Guest',phone:'0500000000',email:'fixture@example.invalid',gender:'Male',age:'30+',ID:'DO-NOT-SHARE-ID'};
 const context={window:{ShadesThemeBooking:{assets:'/assets/'}},D,I:D.i18n,API,S,$,$$,esc,isAr:lang==='ar',L:S.L,stepper:(r,s,c)=>{labels=s;cur=c;},field:(id,label,o)=>{fields.push(id);return '<input id="'+id+'" value="'+esc(o.value)+'">';},guestBlock:(p,title)=>'<div>'+title+'<input id="'+p+'-id"></div>',typed:g=>g,read:()=>({...guest}),nav:(back,next)=>'<div class="pane-nav">'+(back?'<button data-back></button>':'')+(next?'<button data-next></button>':'')+'</div>',fld:k=>'<button data-fld="'+k+'"></button><span data-out="'+k+'"></span>',ico:()=>'',kv:r=>r.map(x=>x.map(esc).join(':')).join('|'),summaryCard(){},promoBox:()=>'',wirePromo(){},termsBox:()=>'<input id="agree">',submitBtn:()=>'<button data-back></button><button data-submit></button>',agreed:()=>consent,scrollTop(){},waLink:t=>'https://api.whatsapp.com/send/?phone=966548028080&text='+encodeURIComponent(t),showReasons(){},confirmation(){throw Error('Hotel must not invent a booking confirmation');}};
 vm.runInNewContext(stay,context);
 return {calls,events,fields,get step(){return cur;},get labels(){return labels;},get html(){return pane.innerHTML;},get priceHTML(){return $('[data-price]',pane)?.innerHTML;},select(id){assert.ok(nodes[id]);nodes[id].click();},click(sel){const n=$(sel,pane);assert.ok(n,'Missing '+sel+' at step '+cur);assert.equal(n.disabled,false);n.handlers.click.call(n);},get disabled(){return $('[data-next]',pane)?.disabled;},set valid(v){valid=v;},set consent(v){consent=v;}};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 for(const lang of ['en','ar']){
  for(const type of ['hotel-1','hotel-2','hotel-3']){
   const t=setup({lang,params:type==='hotel-3'?'guests=3':''});t.select(type);t.click('[data-next]');assert.equal(t.step,1);t.click('[data-fld="checkin"]');t.click('[data-next]');
   assert.equal(t.step,2);assert.equal(t.labels.length,6);assert.doesNotMatch(t.html,/data-hotel-wa/);t.click('[data-next]');
   assert.equal(t.step,3);assert.ok(t.fields.includes('g0-email'));if(type==='hotel-3')assert.ok(t.fields.includes('g2-first'));assert.ok(!t.fields.some(id=>/-id$|-gender$|-age$/.test(id)));
   t.valid=false;t.click('[data-next]');assert.equal(t.step,3,'details validation');t.valid=true;t.click('[data-next]');assert.equal(t.step,4);
   assert.match(t.html,/id="agree"/);assert.doesNotMatch(t.html,/data-submit(?:\s|>)|data-hotel-wa/);t.click('[data-submit-hotel]');assert.equal(t.step,4,'consent required');
   t.consent=true;t.click('[data-submit-hotel]');assert.equal(t.step,4,'wait for confirmed save');await settle();assert.equal(t.step,5);assert.match(t.html,/H-72/);assert.match(t.html,lang==='ar'?/بانتظار التأكيد/:/Pending confirmation/);assert.doesNotMatch(t.html,/data-conf|data-submit|data-hotel-wa|DO-NOT-SHARE-ID/);
   assert.deepEqual(t.calls.map(c=>c[0]),['hotel-request'],'only WordPress hotel endpoint');assert.ok(!t.events.some(e=>e[0]==='booking_completed'));assert.ok(t.events.some(e=>e[0]==='hotel_request_saved'));

  }
  for(const type of ['chalet-1','villa-1','glamp-1']){
   const t=setup({lang,params:'type='+type});assert.equal(t.step,1);t.click('[data-fld="checkin"]');t.click('[data-next]');assert.equal(t.disabled,true);await settle();assert.equal(t.disabled,false);assert.deepEqual(t.calls.map(c=>c[0]),['availability','quote']);assert.match(t.priceHTML,/SAR 1350/);assert.ok(t.calls.every(c=>c[1]===type));t.click('[data-next]');assert.equal(t.step,3);assert.match(t.html,/g0-id/);t.click('[data-next]');assert.equal(t.step,4);assert.match(t.html,/data-submit/);assert.doesNotMatch(t.html,/data-submit-hotel|data-hotel-wa/);
  }
 }
 for(const options of [{quoteError:true},{closed:true}]){
  const t=setup({...options,params:'type=glamp-1&in=2026-12-24'});await settle();assert.equal(t.step,2);assert.equal(t.disabled,true,'failed/closed stays cannot proceed');
 }
 const failed=setup({hotelError:true,params:'type=hotel-2&in=2026-12-24'});failed.click('[data-next]');failed.click('[data-next]');failed.consent=true;failed.click('[data-submit-hotel]');await settle();assert.equal(failed.step,4,'save failure never displays success');assert.doesNotMatch(failed.html,/H-72|data-hotel-wa/);
 assert.equal(setup({stale:true}).step,0,'removed saved room is ignored');
 console.log('Passed English/Arabic stay flows: six-step hotel requests, validation/consent, WordPress-only pending requests, no hotel service calls, service quotes for chalet/villa/glamping, failed quotes and stale selections. No bookings or messages sent.');
})().catch(e=>{console.error(e);process.exitCode=1;});
