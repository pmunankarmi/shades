const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('shades-v66/assets/js/flows.js','utf8');
const reasons=source.match(/  function reasons\(r\) \{[\s\S]*?\n  \}/)[0];
const render=source.match(/  function showReasons\(pane, r\) \{[\s\S]*?\n  \}/)[0];
let checks=0;
for(const isAr of [false,true]){
 const API={mode:'wordpress',errors:r=>r?.Error||[]},I={priceChanged:'Review changed price',fullDay:'Sold out'},context={API,I,isAr};
 const reason=vm.runInNewContext('('+reasons+')',context);
 assert.deepEqual(Array.from(reason(Object.assign(Error('Each guest needs a 10-character ID.'),{status:400}))),['Each guest needs a 10-character ID.']);checks++;
 assert.match(reason(Object.assign(Error('raw failure'),{Changed:true}))[0],/Review changed price/);checks++;
 assert.match(reason(Object.assign(Error('raw failure'),{Unsure:true}))[0],isAr?/قد يكون طلبك قد وصل/:/may have arrived/);checks++;
 assert.match(reason(Object.assign(Error('raw failure'),{Busy:true}))[0],isAr?/المحاولات/:/Too many attempts/);checks++;
 assert.match(reason({Error:['There are not enough slots remaining']})[0],/Sold out/);checks++;
 let html='';const box={className:'',style:{},setAttribute(){},scrollIntoView(){},set innerHTML(v){html=v;}};
 const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 vm.runInNewContext(reasons+'\n'+render+'\nshowReasons({}, failure);',{...context,document:{createElement:()=>box},$:s=>s==='[data-why]'?null:{parentNode:{insertBefore(){}}},ico:()=>'',esc,failure:Error('<script>untrusted response</script>')});
 assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);checks++;
}
console.log('Passed '+checks+' booking error checks: WordPress field errors, changed/uncertain/busy priority, legacy errors and escaped output. No service calls.');
