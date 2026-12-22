const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('shades-v66/assets/js/flows.js', 'utf8');
const note = source.match(/  function sentNote\(\) \{[\s\S]*?\n  \}/)[0];
const confirmation = source.match(/  function confirmation\([^\n]+\) \{[\s\S]*?\n  \}/)[0];
let checks = 0;
for (const isAr of [false, true]) {
  for (const mode of ['wordpress', 'live', 'test', 'local', 'demo']) {
    const text = vm.runInNewContext(`(${note})()`, {API: {mode}, isAr});
    assert.ok(text.length);
    if (mode === 'wordpress') {
      assert.match(text, isAr ? /أُرسل طلبك/ : /request was sent/);
      assert.doesNotMatch(text, /Prototype|نموذج أولي/);
    } else if (mode === 'demo') {
      assert.match(text, isAr ? /نموذج أولي/ : /Prototype/);
    } else if (mode === 'test' || mode === 'local') {
      assert.match(text, isAr ? /لم يُرسل|لم يصل/ : /not sent|did not reach/);
    }
    checks++;
  }
  const root = {innerHTML: '', closest: () => ({})};
  const context = {
    API: {mode: 'wordpress'}, isAr, root,
    refText: id => '#' + id, waLink: () => '#', ico: () => '', kv: () => '',
    esc: value => String(value), scrollTop: () => {},
    $: () => ({addEventListener: () => {}}), S: {},
    D: {routes: {home: '/'}}, I: {ref: 'Request', reqSentSub: 'Awaiting review', addToCalendar: 'Calendar', whatsapp: 'WhatsApp'},
    fetch: () => {throw new Error('No service calls permitted');}
  };
  vm.runInNewContext(`${note}\n${confirmation}\nconfirmation(root, 3, [], [], '', '');`, context);
  assert.match(root.innerHTML, /#3/);
  assert.match(root.innerHTML, /data-sent-note/);
  assert.match(root.innerHTML, isAr ? /أُرسل طلبك/ : /request was sent/);
  assert.doesNotMatch(root.innerHTML, /Prototype|نموذج أولي/);
  checks++;
}
console.log(`Passed ${checks} confirmation checks in English/Arabic; no service or booking requests.`);
