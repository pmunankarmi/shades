const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('shades-v66/assets/js/wordpress-bridge.js','utf8');
function setup({missing=false,enabled=true}={}){
 const calls=[],saved={},agree={checked:true};let fail=false,failStatus=503;
 const connector={newKey:()=> 'stable-hotel-key-123',hotelRequest:async(p,key)=>{calls.push({p,key});if(fail)throw Object.assign(Error('Temporary local save error'),{status:failStatus});return {HotelRequest:12,status:'pending_confirmation',destination:'wordpress'};}};
 if(missing)delete connector.hotelRequest;
 const window={SHADES_API:{},SHADES_DATA:{lang:'en',timeslots:[],i18n:{agree:'Accept terms'}},ShadesThemeBooking:{enabled},ShadesBooking:connector};
 const document={getElementById:()=>agree,querySelector:()=>null};
 vm.runInNewContext(source,{window,document,sessionStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v}});
 return {api:window.SHADES_API,calls,saved,agree,set fail(v){fail=v;},set status(v){failStatus=v;}};
}
(async()=>{
 const payload={type:'hotel-2',checkin:'2027-01-04',checkout:'2027-01-05',guests:[{forename:'Fixture',surname:'Guest',phone:'0500000000',email:'hotel@example.invalid',ID:'DO-NOT-SEND',gender:'Male'}]};
 const t=setup();t.agree.checked=false;await assert.rejects(t.api.createHotelRequest(payload),/Accept terms/);assert.equal(t.calls.length,0);
 t.agree.checked=true;t.fail=true;await assert.rejects(t.api.createHotelRequest(payload),/Temporary/);t.fail=false;const r=await t.api.createHotelRequest(payload);
 assert.equal(r.HotelRequest,12);assert.equal(t.calls[0].key,t.calls[1].key,'retry same local key');assert.equal(t.calls[1].p.agreement,true);
 assert.equal(t.calls[1].p.SearchType,'hotel-2');assert.doesNotMatch(JSON.stringify(t.calls),/DO-NOT-SEND|gender/,'no identity fields forwarded');assert.doesNotMatch(JSON.stringify(t.saved),/Fixture|example.invalid|0500000000/,'no guest fields in key storage');
 const disabled=setup({enabled:false});await assert.rejects(disabled.api.createHotelRequest(payload),/not enabled/);assert.equal(disabled.calls.length,0);
 const limited=setup();limited.fail=true;limited.status=429;await assert.rejects(limited.api.createHotelRequest(payload));limited.fail=false;await limited.api.createHotelRequest(payload);assert.equal(limited.calls[0].key,limited.calls[1].key,'rate-limited retries preserve key');
 const old=setup({missing:true});await assert.rejects(old.api.createHotelRequest(payload),/Update the booking connector/);assert.equal(old.calls.length,0,'no service/WhatsApp fallback');
 console.log('Passed hotel bridge: consent, WordPress-only endpoint, minimal payload, stable retry key and old-plugin handling. No network or service requests.');
})().catch(e=>{console.error(e);process.exitCode=1;});
