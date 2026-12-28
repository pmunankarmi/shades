const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const themeRoot=fs.existsSync('shades-v66')?'shades-v66':'wordpress-theme/shades-v66';
const source=fs.readFileSync(themeRoot+'/assets/js/wordpress-bridge.js','utf8');
function setup({fail=false,enabled=true,lang='en',preview=false}={}) {
 const calls=[],storage={},agree={checked:true};let price=999;
 const window={SHADES_DATA:{lang,i18n:{agree:'Agree',priceChanged:'Price changed'},timeslots:[],memberships:{packages:[{package:1,price:12000,tier:'solo',months:12},{package:11,price:16500,tier:'solo',months:12}]}},ShadesThemeBooking:{enabled},SHADES_API:{},ShadesBooking:{newKey:()=> 'membership-key-stable-123',membership:async(action,payload,key)=>{
  calls.push({action,payload,key});if(fail)throw new Error('Price endpoint missing');
  if(action==='prices')return {currency:'SAR',packages:[{package:1,price,months:12,members:1}],readOnly:preview,applicationEnabled:!preview,priceKind:preview?'published':'service'};
  if(action==='create')return {Created:777};
  return {ok:true,user:{email:payload.Username}};
 }},SHADES:{toAscii:x=>x,fmtMoney:x=>'SAR '+x}};
 const document={querySelector:s=>s==='#join-flow,.mcard'?{}:null,querySelectorAll:()=>[],getElementById:()=>agree};
 vm.runInNewContext(source,{window,document,FormData,sessionStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}});
 return {window,api:window.SHADES_API,calls,agree,storage,setPrice:n=>price=n};
}
(async()=>{
 const t=setup();await t.api.ready;
 assert.equal(t.window.SHADES_DATA.memberships.packages.length,1,'unsupported package11 removed');
 assert.equal(t.window.SHADES_DATA.memberships.packages[0].price,999,'static rate replaced');
 assert.deepEqual(t.calls.map(c=>c.action),['prices'],'page initialization reads prices only');
 await t.api.login('fixture@example.invalid','mock-password');await t.api.register('fixture@example.invalid','mock-password');
 assert.equal(t.calls.at(-1).payload.PasswordConfirm,'mock-password');
 const person={title:'Miss',first:'Fixture',last:'Test',dob:'1990-01-01',gender:'Female',phone:'0500000000',email:'fixture@example.invalid',id:'test-id',idtype:'Passport',nat:'Saudi Arabia',res:'Jeddah',addr:'Fixture',job:'Fixture',co:'Fixture',other:'No'};
 const p={package:1,people:[person],photos:[new Blob(['mock-photo'],{type:'image/png'})],hear:'Other'};
 assert.equal((await t.api.createMembership(p)).Created,777,'mock reference normalized');
 const create=t.calls.at(-1);assert.equal(create.action,'create');assert.equal(create.payload.get('agreement'),'true');assert.equal(create.payload.get('ReviewedPrice'),'999');
 assert.equal(JSON.parse(create.payload.get('Guests'))[0].Relationship,'Primary');assert.ok(create.payload.get('PrimaryPicture'));assert.equal(create.key,'membership-key-stable-123');
 assert.doesNotMatch(JSON.stringify(t.storage),/test-id|mock-password|Fixture/,'browser attempt storage has no identity/password');
 const changed=setup();await changed.api.ready;changed.setPrice(1100);await assert.rejects(changed.api.createMembership(p),/Price changed/);assert.equal(changed.agree.checked,false);assert.equal(changed.calls.filter(c=>c.action==='create').length,0);
 const preview=setup({preview:true});await preview.api.ready;assert.equal(preview.window.SHADES_DATA.memberships.packages[0].price,999);await assert.rejects(preview.api.login('fixture@example.invalid','not-sent'),/read-only/);await assert.rejects(preview.api.register('fixture@example.invalid','not-sent'),/read-only/);await assert.rejects(preview.api.createMembership(p),/paused/);assert.deepEqual(preview.calls.map(c=>c.action),['prices'],'read-only preview never sends account/application actions');
 const missing=setup({fail:true});await missing.api.ready;assert.equal(missing.window.SHADES_DATA.memberships.packages.length,0);assert.match(missing.api.membershipError,/currently unavailable/);
 const disabled=setup({enabled:false});await disabled.api.ready;assert.equal(disabled.window.SHADES_DATA.memberships.packages.length,0);assert.equal(disabled.calls.length,0);
 const arabic=setup({lang:'ar'});await arabic.api.ready;assert.equal(arabic.window.SHADES_DATA.memberships.packages[0].price,999);
 for(const lang of ['en','ar']){
  const html=fs.readFileSync(`${themeRoot}/content/${lang}/memberships.html`,'utf8');
  assert.equal((html.match(/data-membership-price=/g)||[]).length,14,'cards and comparison prices bound');
  assert.equal((html.match(/data-membership-package=/g)||[]).length,7,'V7.1 card CTAs bound; duplicate comparison CTAs removed in the source design');
 }
 console.log('Passed membership bridge: read-only startup, service pricing, supported packages, account mapping, photos, consent, price changes and disabled/missing-service states. All service calls mocked.');
})().catch(e=>{console.error(e);process.exitCode=1});
