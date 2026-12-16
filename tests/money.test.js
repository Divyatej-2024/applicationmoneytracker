const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('script.js', 'utf8').replace(/\binit\(\);\s*$/, '');
function context() {
  const elements = new Map();
  const ctx = vm.createContext({
    document: { getElementById: id => { if (!elements.has(id)) elements.set(id, {}); return elements.get(id); } },
    window: { addEventListener() {} }, console
  });
  vm.runInContext(source, ctx);
  return { ctx, elements, run: code => vm.runInContext(code, ctx) };
}
test('negative balance and chart widths remain bounded', () => {
  const { run, elements } = context();
  run("transactions = [{type:'income',amount:100,date:'2026-01-02'},{type:'expense',amount:500,date:'2026-02-02'}]");
  assert.equal(run('buildSummary().balance'), -400);
  assert.equal(run('buildSummary().progress'), 0);
  run('renderMonthlyBreakdown()');
  const widths = [...elements.get('monthly-list').innerHTML.matchAll(/width: ([\d.]+)%/g)].map(m => Number(m[1]));
  assert.deepEqual(widths, [100, 20]);
});
test('transaction markup treats user input as plain text', () => {
  const { run, elements } = context();
  run("transactions = [{type:'expense',amount:10,date:'2026-01-01',id:'id',category:'other',description:'<img src=x onerror=alert(1)>'}]; renderTransactions()");
  assert.ok(elements.get('transactions-body').innerHTML.includes('&lt;img'));
  assert.ok(!elements.get('transactions-body').innerHTML.includes('<img'));
});
test('weekly reminders can run exactly seven days later', () => {
  const { run } = context();
  run("const now = new Date(); settings.notificationsEnabled = true; settings.notificationFrequency = 'weekly'; settings.notificationTime = now.getHours()+':'+now.getMinutes(); settings.lastAlert = new Date(now.getTime()-7*24*60*60*1000).toISOString();");
  assert.equal(run('shouldSendAlert()'), true);
});
