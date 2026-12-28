const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const source = fs.readFileSync('shades-v66/assets/js/flows.js', 'utf8');
const visit = source.split('  /* ================= DAY ACCESS ================= */')[1].split('  /* ================= STAY ================= */')[0];
const stay = source.split('  /* ================= STAY ================= */')[1].split('  /* ================= MEMBERSHIP ================= */')[0];
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function setup({lang='en', params='', stale=false, quoteError=false, closed=false, hotelError=false, holdQuote=false, holdCreate=false, flow='stay'}={}) {
 const calls=[], events=[], fields=[]; let cur=0, labels=[], valid=true, consent=false, nodes={}, pickedDate='2026-12-24'; const waiting=[],waitingCreates=[];
 const el=()=>({innerHTML:'',disabled:false,classList:{add(){},toggle(){}},handlers:{},addEventListener(n,f){this.handlers[n]=f;},setAttribute(){},querySelector(){return {textContent:''};}});
 const root=el(),steps=el(),side=el(),pane=el();
 Object.defineProperty(pane,'innerHTML',{get(){return this.html||'';},set(v){this.html=v;nodes={};}});
 function $(selector,scope) {
  if(selector===(flow==='visit'?'#visit-flow':'#stay-flow'))return root;
  if(selector==='[data-steps]')return steps;
  if(selector==='[data-pane]')return pane;
  if(selector==='[data-side]')return side;
  if(scope===pane && selector==='#agree' && pane.innerHTML.includes('id=\"agree\"'))return nodes.agree||(nodes.agree={checked:false});
  const key=(selector.match(/^\[([^=\]]+)/)||[])[1];
  if(scope===pane && key && new RegExp(key+'(?:[\\s=>])').test(pane.innerHTML))return nodes[selector]||(nodes[selector]=el());
  return null;
 }
 function $$(selector,scope) {
  if(selector==='.kv > div' && scope===pane)return [{querySelector:()=>({textContent:''})}];
  if(selector==='[data-type]' && scope===pane)return [...pane.innerHTML.matchAll(/data-type="([^"]+)"/g)].map(m=>({setAttribute(){},getAttribute(){return m[1];},addEventListener(n,f){this.click=f;nodes[m[1]]=this;}}));
  return [];
 }
 const D=JSON.parse(fs.readFileSync('shades-v66/content/'+lang+'/book-stay.json','utf8'));
 D.routes={terms:'/terms/',refunds:'/refunds/',home:'/'};
 const quote={lines:[{cat:'serviceQuote',n:1,gross:1148.94}],discount:0,dayType:'service',price:1148.94,vatAmount:172.34,municipalityFeeAmount:28.72,totalWithTaxes:1350,nights:[{date:'2026-12-24',count:1,rate:1148.94}]};
 const API={mode:'wordpress',mock:false,isRequestOnly:id=>/^hotel-/.test(id||''),maxGuests:id=>id==='hotel-1'?1:id==='hotel-3'?3:2,maxNights:()=>14,addDays:(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+n*86400000).toISOString().slice(0,10),getStayAvailability:async(...a)=>{calls.push(['availability',...a]);return closed?'Closed':'Available';},getStayPrice:async(...a)=>{calls.push(['quote',...a]);if(quoteError)throw Error('Quote unavailable');if(holdQuote)return new Promise((resolve,reject)=>waiting.push({resolve,reject}));return quote;},createHotelRequest:async p=>{calls.push(['hotel-request',p]);if(hotelError)throw Error('Save unavailable');return {HotelRequest:72,status:'pending_confirmation',destination:'wordpress'};},createStay:async p=>{if(holdCreate)return new Promise((resolve,reject)=>waitingCreates.push({resolve,reject}));throw Error('Real booking submissions forbidden in tests');}};
 API.guestPlan=()=>[{gender:'Female',age:'30+'}];API.dayType=()=> 'weekday';API.getVisitAvailability=API.getStayAvailability;API.getVisitPrice=API.getStayPrice;API.createVisit=API.createStay;
 const S={$,$$,CATS:['ladies','gentlemen','couples','youngAdults','kids','householdAssistants'],total:c=>Object.entries(c).reduce((n,[k,v])=>n+Number(v)*(k==='couples'?2:1),0),adults:c=>(c.ladies||0)+(c.gentlemen||0)+2*(c.couples||0),guestSummary:()=> 'Fixture guests',slotByName:()=>({label:{en:'Day Access',ar:'دخول نهاري'}}),params:()=>new URLSearchParams(params),store:()=>stale?{type:'removed-room'}:null,goodDate:()=>true,L:o=>typeof o==='object'?o[lang]:o,fmtDate:s=>s,guestsLabel:n=>String(n),nightsLabel:n=>String(n),fmtMoney:n=>'SAR '+n,track:(...x)=>events.push(x),validateAll:()=>valid,pickDate(m,d,n,fn){fn(pickedDate);},pickNights(){},pickGuests(){},toast(){}};
 const guest={forename:'A<&',surname:'Guest',phone:'0500000000',email:'fixture@example.invalid',gender:'Male',age:'30+',ID:'DO-NOT-SHARE-ID'};
 const context={window:{ShadesThemeBooking:{assets:'/assets/'}},D,I:D.i18n,API,S,$,$$,esc,isAr:lang==='ar',L:S.L,stepper:(r,s,c)=>{labels=s;cur=c;},field:(id,label,o)=>{fields.push(id);return '<input id="'+id+'" value="'+esc(o.value)+'">';},guestBlock:(p,title)=>'<div>'+title+'<input id="'+p+'-id"></div>',typed:g=>g,read:()=>({...guest}),nav:(back,next)=>'<div class="pane-nav">'+(back?'<button data-back></button>':'')+(next?'<button data-next></button>':'')+'</div>',fld:k=>'<button data-fld="'+k+'"></button><span data-out="'+k+'"></span>',ico:()=>'',kv:r=>r.map(x=>x.map(esc).join(':')).join('|'),summaryCard(){},promoBox:()=>'',wirePromo(){},termsBox:()=>'<input id="agree">',submitBtn:()=>'<button data-back></button><button data-submit></button>',agreed:()=>consent,scrollTop(){},waLink:t=>'https://api.whatsapp.com/send/?phone=966548028080&text='+encodeURIComponent(t),showReasons(){},confirmation(){throw Error('Hotel must not invent a booking confirmation');}};
 vm.runInNewContext(flow==='visit'?visit:stay,context);
 return {calls,events,fields,waiting,waitingCreates,quote,set date(v){pickedDate=v;},get step(){return cur;},get labels(){return labels;},get html(){return pane.innerHTML;},get agree(){return $('#agree',pane);},get backDisabled(){return $('[data-back]',pane)?.disabled;},get submitDisabled(){return $('[data-submit]',pane)?.disabled;},get priceHTML(){return $('[data-price]',pane)?.innerHTML;},select(id){assert.ok(nodes[id]);nodes[id].click();},click(sel){const n=$(sel,pane);assert.ok(n,'Missing '+sel+' at step '+cur);assert.equal(n.disabled,false);n.handlers.click.call(n);},get disabled(){return $('[data-next]',pane)?.disabled;},set valid(v){valid=v;},set consent(v){consent=v;}};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 for(const flow of ['visit'])for(const rejectOld of [false,true]){
  const t=setup({flow,holdQuote:true,params:flow==='stay'?'type=glamp-1&in=2026-12-24':'date=2026-12-24&ladies=1&step=review'});
  assert.equal(t.waiting.length,1);t.click('[data-back]');t.date='2026-12-25';t.click(flow==='stay'?'[data-fld="checkin"]':'[data-fld="date"]');t.click('[data-next]');assert.equal(t.waiting.length,2);
  if(rejectOld)t.waiting[0].reject(Error('Old quote failed'));else t.waiting[0].resolve({...t.quote,totalWithTaxes:111});
  await settle();assert.equal(t.disabled,true,'old response must not enable the current review');assert.doesNotMatch(t.priceHTML,/SAR 111/);
  t.waiting[1].resolve(t.quote);await settle();assert.equal(t.disabled,false);assert.match(t.priceHTML,/SAR 1350/);
 }
 for(const changed of [false,true]){
  const t=setup({flow:'visit',holdQuote:true,params:'date=2026-12-24&ladies=1&step=review'});
  t.waiting[0].resolve(t.quote);await settle();t.click('[data-next]');t.click('[data-next]');assert.equal(t.step,3);assert.equal(t.submitDisabled,true);
  t.agree.checked=true;t.waiting[1].resolve({...t.quote,totalWithTaxes:changed?1400:1350});await settle();assert.equal(t.submitDisabled,false);assert.equal(t.agree.checked,!changed,'changed final quote requires new terms acceptance');
 }
 for(const flow of ['visit']){
  const t=setup({flow,holdCreate:true,params:flow==='stay'?'type=glamp-1&in=2026-12-24':'date=2026-12-24&ladies=1&step=review'});await settle();t.click('[data-next]');t.click('[data-next]');await settle();t.consent=true;t.click('[data-submit]');assert.equal(t.backDisabled,true);assert.equal(t.submitDisabled,true);assert.equal(t.waitingCreates.length,1);
  t.waitingCreates[0].reject(Error('Mock save not confirmed'));await settle();assert.equal(t.backDisabled,false);assert.equal(t.submitDisabled,false);
 }

 console.log('Passed visit flow regression checks: late responses, changed final quote consent and pending submission controls. No service requests.');
})().catch(e=>{console.error(e);process.exitCode=1;});
