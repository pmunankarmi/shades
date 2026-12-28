const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const source=fs.readFileSync('shades-v66/assets/js/flows.js','utf8');
const tick=async()=>{for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r));};
function setup({lang='en',params='',hold=false,closed=false,fail=false,changedOnSubmit=false}={}){
 const {window,document}=parseHTML(fs.readFileSync(`shades-v66/content/${lang}/stay.html`,'utf8'));
 window.HTMLElement.prototype.getBoundingClientRect=()=>({top:0});window.HTMLElement.prototype.scrollIntoView=()=>{};
 Object.defineProperty(window.HTMLSelectElement.prototype,'value',{configurable:true,get(){return this.querySelector('option[selected]')?.getAttribute('value')||'';}});
 window.scrollTo=()=>{};window.scrollY=0;
 const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
 const calls=[],waiting=[],timers=new Map();let serial=0,valid=true,quoteTotal=1350,stored;
 const D=JSON.parse(fs.readFileSync(`shades-v66/content/${lang}/stay.json`,'utf8'));D.lang=lang;
 const quote=()=>({totalWithTaxes:quoteTotal,price:1100,vatAmount:165,municipalityFeeAmount:85,nights:[{date:'2027-01-06',count:1,rate:1100}]});
 const API={mode:'wordpress',mock:false,ready:Promise.resolve(),maxGuests:id=>id==='hotel-1'?1:id==='hotel-3'?3:2,isRequestOnly:id=>/^hotel-/.test(id||''),maxNights:()=>14,isOpenDate(){throw Error('WordPress must use asynchronous availability');},addDays:(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+n*864e5).toISOString().slice(0,10),
 getStayAvailability:async(...a)=>{calls.push(['availability',...a]);return closed?'Closed':'Available';},
 peekStayPrice:async(...a)=>{calls.push(['preview',...a]);return quote();},
 getStayPrice:async(...a)=>{calls.push(['quote',...a]);if(fail)throw Error('Offline');if(hold)return new Promise((resolve,reject)=>waiting.push({resolve,reject}));return quote();},
 createHotelRequest:async p=>{calls.push(['local-hotel',p]);return {HotelRequest:72,status:'pending_confirmation',destination:'wordpress'};},
 createStay:async p=>{calls.push(['mock-create',p]);if(changedOnSubmit){quoteTotal=1600;throw Object.assign(Error('Price changed'),{Changed:true});}throw Error('Save not confirmed');},errors:()=>[]};
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const S={$,$$,esc,L:o=>typeof o==='object'?o[lang]:o,params:()=>new URLSearchParams(params),store:(k,v)=>{if(v!==undefined)stored=v;return stored;},goodDate:()=>true,fmtDate:s=>s,guestsLabel:n=>n+' guests',nightsLabel:n=>n+' nights',fmtMoney:n=>'SAR '+n,track(){},toast(){},validateAll:()=>valid,pickDate:(m,s,n,fn,title,type,guests)=>{calls.push(['calendar',type,guests]);fn('2027-01-07');},pickNights:(max,n,fn)=>fn(3),pickGuests:(kind,c,fn)=>fn({guests:3}),validateReferral:()=>false};
 window.SHADES_DATA=D;window.SHADES_API=API;window.SHADES=S;
 vm.runInNewContext(source,{window,document,URLSearchParams,Promise,console,setTimeout(fn){const id=++serial;timers.set(id,fn);return id;},clearTimeout:id=>timers.delete(id)});
 const flush=async()=>{for(let i=0;i<4;i++){await tick();const tasks=[...timers.values()];timers.clear();tasks.forEach(fn=>fn());}await tick();};
 const click=sel=>{const el=$(sel);assert.ok(el,'Missing '+sel);assert.ok(!el.disabled,'Disabled '+sel);el.click();};
 return {window,document,$,$$,calls,waiting,quote,flush,click,set valid(v){valid=v;},set total(v){quoteTotal=v;},get step(){return Number($('.step.is-on i')?.textContent)-1;},get html(){return $('[data-pane]').innerHTML;},get side(){return $('[data-side]').textContent;}};
}
(async()=>{
 for(const lang of ['en','ar']){
  for(const type of ['hotel-1','hotel-2','hotel-3']){
   const t=setup({lang,params:`type=${type}&in=2027-01-06&guests=3`});await t.flush();assert.equal(t.step,0);assert.equal(t.$$('[data-bk-card]').length,6);
   t.click('[data-side] [data-next]');assert.equal(t.step,1);assert.ok(t.$('#g0-email'));assert.ok(!t.$('#g0-id'));if(type==='hotel-3')assert.ok(t.$('#g2-first'));
   t.valid=false;t.click('[data-pane] [data-next]');assert.equal(t.step,1);t.valid=true;t.$('#g0-first').value='TEST';t.$('#g0-last').value='Guest';t.$('#g0-phone').value='0500000000';t.$('#g0-email').value='fixture@example.invalid';t.click('[data-pane] [data-next]');assert.equal(t.step,2);
   t.click('[data-submit-hotel]');await t.flush();assert.equal(t.step,2);assert.equal(t.calls.filter(c=>c[0]==='local-hotel').length,0,'terms required');
   t.$('#agree').checked=true;t.click('[data-submit-hotel]');assert.ok(t.$('[data-back]').disabled);await t.flush();assert.equal(t.step,3);assert.match(t.html,/H-72/);assert.match(t.html,lang==='ar'?/بانتظار التأكيد/:/Pending confirmation/);assert.doesNotMatch(t.html,/data-hotel-wa|data-submit|data-conf/);
   assert.ok(t.calls.filter(c=>['quote','availability','preview'].includes(c[0])).every(c=>!c[1].startsWith('hotel-')),'hotel never reaches service');
  }
  for(const type of ['chalet-1','villa-1','glamp-1']){
   const t=setup({lang,params:`type=${type}&in=2027-01-06&guests=2`});await t.flush();assert.match(t.side,/SAR 1350/);t.click('[data-side] [data-next]');assert.equal(t.step,1);assert.ok(t.$('#g0-id'));t.click('[data-pane] [data-next]');assert.equal(t.step,2);assert.ok(t.$('[data-submit]').disabled);t.$('#agree').checked=true;t.total=1400;await t.flush();assert.equal(t.$('#agree').checked,false,'changed final quote clears consent');assert.equal(t.$('[data-submit]').disabled,false);assert.match(t.side,/SAR 1400/);
   t.$('#agree').checked=true;t.click('[data-submit]');assert.ok(t.$('[data-back]').disabled);await t.flush();assert.equal(t.step,2);assert.equal(t.$('[data-back]').disabled,false,'failure retains details and allows retry');
  }
 }
 for(const opts of [{closed:true},{fail:true}]){
  const t=setup({...opts,params:'type=glamp-1&in=2027-01-06'});await t.flush();t.click('[data-side] [data-next]');await t.flush();assert.equal(t.step,0,'failed availability/quote blocks progression');
 }
 const repriced=setup({changedOnSubmit:true,params:'type=glamp-1&in=2027-01-06'});await repriced.flush();repriced.click('[data-side] [data-next]');repriced.click('[data-pane] [data-next]');await repriced.flush();repriced.$('#agree').checked=true;repriced.click('[data-submit]');await repriced.flush();assert.equal(repriced.step,2);assert.match(repriced.side,/SAR 1600/);assert.equal(repriced.$('#agree').checked,false);assert.equal(repriced.calls.filter(c=>c[0]==='mock-create').length,1,'repricing never repeats a write');
 const t=setup({hold:true,params:'type=glamp-1&in=2027-01-06'});await t.flush();assert.equal(t.waiting.length,1);t.click('[data-bk-card="chalet-1"] .bk-pick');await t.flush();assert.equal(t.waiting.length,2);t.waiting[0].resolve({...t.quote(),totalWithTaxes:111});await t.flush();assert.ok(t.$('[data-side] [data-next]').disabled);assert.doesNotMatch(t.side,/SAR 111/);t.waiting[1].resolve(t.quote());await t.flush();assert.match(t.side,/SAR 1350/);
 const guests=setup({params:'type=hotel-3&in=2027-01-06&guests=3'});await guests.flush();guests.click('[data-bk-card="hotel-1"] .bk-pick');await guests.flush();guests.click('[data-bk-card="hotel-3"] .bk-pick');await guests.flush();assert.match(guests.side,/3 guests/);guests.click('[data-fld="checkin"]');assert.ok(guests.calls.some(c=>c[0]==='calendar'&&c[1]==='hotel-3'&&c[2]===3));
 guests.click('[data-kind-btn="glamping"]');await guests.flush();assert.ok(guests.$('[data-bk-card="hotel-1"]').hidden);assert.equal(guests.$('[data-bk-card="glamp-1"]').hidden,false);
 console.log('Passed V7.1 English/Arabic combined stay flows: six cards, hotel local pending receipts, guest validation/consent, live quote failures, final price changes, late responses, filters, guest/calendar updates. Mock transport only.');
})().catch(e=>{console.error(e);process.exitCode=1;});
