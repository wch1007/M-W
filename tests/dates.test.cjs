const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const scope=vm.createContext({window:{}});
for(const name of ['dates.js','content.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',name),'utf8'),scope);
const {MW_CONTENT:data,MW_DATES:dates}=scope.window;
test('All supplied stories are present, with only confirmed meeting days counted',()=>{
  assert.equal(data.events.length,28);
  assert.match(data.events.find(e=>e.startDate==='2026-09-24').title,/朋友的婚礼/);
  const days=dates.expandDays(data.events.filter(e=>e.kind==='meeting'));
  assert.equal(days.size,29);
  for(const key of ['2026-07-31','2026-08-01','2026-08-02','2026-09-25','2026-09-26'])assert.ok(days.has(key));
  for(const key of ['2026-10-05','2026-10-06','2026-10-07','2026-10-23','2026-10-24','2026-10-25','2026-11-20','2026-11-21','2026-11-22'])assert.ok(days.has(key));
  for(const key of ['2026-05-18','2026-07-19','2026-10-08','2026-09-24','2026-08-05','2026-08-19','2026-09-09','2026-09-27','2026-10-02','2026-10-04','2026-10-26'])assert.ok(!days.has(key));
});
test('The Beijing weekend is one illustrated story with distinct daily diary entries',()=>{
  const weekend=data.events.filter(e=>e.startDate<='2026-11-22' && e.endDate>='2026-11-20');
  assert.equal(weekend.length,1);
  const [visit]=weekend;
  assert.equal(visit.startDate,'2026-11-20');
  assert.equal(visit.endDate,'2026-11-22');
  assert.match(visit.dayNotes['2026-11-21'],/掼蛋/);
  assert.doesNotMatch(visit.dayNotes['2026-11-21'],/麻将/);
  assert.match(visit.dayNotes['2026-11-22'],/聚餐.*吃完饭.*麻将/);
  assert.ok(data.photos.some(p=>p.eventId===visit.id && p.src.endsWith('family-dinner-november.webp')));
});
test('Overlapping date ranges count a day only once',()=>{
  assert.equal(dates.expandDays([{startDate:'2026-07-31',endDate:'2026-08-02'},{startDate:'2026-08-01',endDate:'2026-08-03'}]).size,4);
});
test('Together clock uses China midnight, rolls over correctly, and never goes negative',()=>{
  const elapsed=now=>JSON.parse(JSON.stringify(dates.elapsed('2026-05-18',Date.parse(now))));
  assert.deepEqual(elapsed('2026-05-18T00:00:00+08:00'),{days:0,hours:0,minutes:0,seconds:0});
  assert.deepEqual(elapsed('2026-09-29T00:00:00+08:00'),{days:134,hours:0,minutes:0,seconds:0});
  assert.deepEqual(elapsed('2026-09-28T15:59:59Z'),{days:133,hours:23,minutes:59,seconds:59});
  assert.deepEqual(elapsed('2026-09-29T16:00:00Z'),{days:135,hours:0,minutes:0,seconds:0});
  assert.deepEqual(elapsed('2026-05-17T00:00:00+08:00'),{days:0,hours:0,minutes:0,seconds:0});
});
