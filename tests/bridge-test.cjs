const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const originalApi=fs.readFileSync('shades-v66/assets/js/api.js','utf8');
const zipGuestPlan=vm.runInNewContext('(function(){var AGE={adult:"19-30",youngAdults:"11-18",kids:"Kids 2-10",householdAssistants:"Household Assistant"};return '+originalApi.match(/function guestPlan\(c\) \{[\s\S]*?(?=  function countsFrom)/)[0]+';})()');
const code=fs.readFileSync('shades-v66/assets/js/wordpress-bridge.js','utf8');
function setup(enabled=true,defer=false){
 const calls=[],waiting=[],agree={checked:true};let total=230,fail=false,release;
 const window={SHADES_DATA:{lang:'en',timeslots:[{name:'Before6PM'},{name:'PremiumSlot'},{name:'After6PM_NoDinner'}],i18n:{agree:'Agree',priceChanged:'Price changed'}},ShadesBookingConfig:{visitSlots:['Before6PM','After6PM_NoDinner']},ShadesThemeBooking:{enabled},SHADES_API:{parse:s=>new Date(s),addDays:(s,n)=>new Date(+new Date(s)+n*864e5).toISOString().slice(0,10),guestPlan:zipGuestPlan},ShadesBooking:{quote:async p=>{calls.push(['quote',p]);if(defer)return new Promise(resolve=>waiting.push(n=>resolve({price:200,vatAmount:30,totalWithTaxes:n})));return {price:200,vatAmount:30,totalWithTaxes:total}},stayQuote:async p=>{calls.push(['stayQuote',p]);if(defer)return new Promise(resolve=>waiting.push(n=>resolve({price:200,vatAmount:30,municipalityFeeAmount:0,totalWithTaxes:n})));return {price:200,vatAmount:30,municipalityFeeAmount:0,totalWithTaxes:total}},create:async(k,p,key)=>{calls.push(['create',k,p,key]);if(fail)throw new Error('Timeout');return {Created:123}},newKey:()=> 'unique-key'},ShadesVisitAvailabilityStore:class{constructor(fn){this.fn=fn}get(d,g){return this.fn(d,g)}clear(){}}};
 const storage={};vm.runInNewContext(code,{window,document:{getElementById:()=>agree,querySelector:()=>null},sessionStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}});
 return {api:window.SHADES_API,calls,agree,waiting,setTotal:n=>total=n,setFail:()=>fail=true};
}
(async()=>{
 const t=setup(),guest={forename:'Test',surname:'Guest',gender:'Female',age:'30+',ID:'example',phone:'0500000000',email:'test@example.invalid'};
 assert.deepEqual(JSON.parse(JSON.stringify((await t.api.getTimeslots()).map(s=>s.name))),['Before6PM','After6PM_NoDinner'],'unsupported ZIP period is excluded using connector capabilities');
 const visit={date:'2027-01-04',slot:'Before6PM',guests:[guest]};
 await t.api.getVisitPrice(visit.date,visit.slot,{ladies:1});assert.deepEqual(JSON.parse(JSON.stringify(t.calls.at(-1)[1].guests)),[{gender:'Female',age:'19-30'}],'ZIP adult plan gains the age default before reaching the plugin');
 await t.api.getVisitPrice(visit.date,visit.slot,{couples:1,youngAdults:1,kids:1});assert.deepEqual(JSON.parse(JSON.stringify(t.calls.at(-1)[1].guests)),[{gender:'Male',age:'19-30'},{gender:'Female',age:'19-30'},{gender:'Male',age:'11-18'},{gender:'Male',age:'Kids 2-10'}],'ZIP partial category plan becomes a complete anonymous quote payload');
 await t.api.getVisitPrice(visit.date,visit.slot,[guest]);assert.equal(t.calls.at(-1)[1].guests.length,1,'typed guests preserved');
 assert.equal((await t.api.createVisit(visit)).Created,123);assert.equal(t.calls.at(-1)[2].SearchDate,visit.date);assert.equal(t.calls.at(-1)[2].agreement,true);
 const stay={type:'glamp-1',checkin:'2027-01-04',checkout:'2027-01-07',nights:3,guests:[guest]};
 const q=await t.api.getStayPrice(stay.type,stay.checkin,stay.checkout,null,1);assert.equal(q.nights[0].count,3);assert.equal(q.nights[0].rate,200);assert.equal(t.calls.at(-1)[1].SearchDateEnd,stay.checkout);
 await t.api.createStay(stay);assert.equal(t.calls.at(-1)[2].SearchDateEnd,stay.checkout);
 const zero=setup();zero.setTotal(0);await assert.rejects(zero.api.getVisitPrice(visit.date,visit.slot,[guest]));assert.equal(zero.calls.filter(x=>x[0]==='create').length,0);
 const changed=setup();await changed.api.getVisitPrice(visit.date,visit.slot,[guest]);changed.setTotal(300);await assert.rejects(changed.api.createVisit(visit),/Price changed/);assert.equal(changed.calls.filter(x=>x[0]==='create').length,0);assert.equal(changed.agree.checked,false);
 const uncertain=setup();await uncertain.api.getVisitPrice(visit.date,visit.slot,[guest]);uncertain.setFail();await assert.rejects(uncertain.api.createVisit(visit),/Timeout/);await assert.rejects(uncertain.api.createVisit(visit),/not confirmed/);assert.equal(uncertain.calls.filter(x=>x[0]==='create').length,1);
 for(const kind of ['visit','stay']){
  const delayed=setup(true,true);
  const first=kind==='visit'?delayed.api.getVisitPrice('2027-01-04','Before6PM',{ladies:1}):delayed.api.getStayPrice('glamp-1','2027-01-04','2027-01-05',null,1);
  const latest=kind==='visit'?delayed.api.getVisitQuoteForGuests('2027-01-05','Before6PM',[guest]):delayed.api.getStayPrice('villa-1','2027-01-05','2027-01-06',null,1);
  assert.equal(delayed.api.reviewed[kind],null);delayed.waiting[1](300);await latest;delayed.waiting[0](230);await first;
  assert.equal(delayed.api.reviewed[kind].totalWithTaxes,300,'late older quote cannot overwrite reviewed '+kind+' price');assert.equal(delayed.calls.filter(c=>c[0]==='create').length,0);
 }
 const previews=setup();await previews.api.getStayPrice('glamp-1','2027-01-04','2027-01-05',null,2);previews.setTotal(400);await previews.api.peekStayPrice('villa-1','2027-01-04','2027-01-05',null,2);assert.equal(previews.api.reviewed.stay.totalWithTaxes,230,'card preview must not change the selected reviewed price');
 await assert.rejects(setup(false).api.createVisit(visit),/not enabled/);
 console.log('Passed: ZIP form payloads, 3-night quote rendering, price-change consent, uncertain submission protection, disabled integration. Mock connector only; no network requests.');
})();
