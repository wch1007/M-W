const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const context=vm.createContext({window:{}});
for(const file of ['content.js','memories.js','places.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',file),'utf8'),context);
const {MW_CONTENT:content,MW_MEMORIES:memories,MW_PLACES:atlas}=context.window;
test('Anthology has seven months, 42 unique memories and 205 literal quotes',()=>{
  assert.equal(memories.months.length,7);
  assert.equal(memories.items.length,42);
  assert.equal(new Set(memories.items.map(m=>m.id)).size,42);
  assert.equal(memories.items.reduce((n,m)=>n+m.quotes.length,0),205);
  for(const memory of memories.items){
    assert.ok(memories.months.some(m=>memory.date.startsWith(m.key)));
    assert.ok(memory.quotes.every(q=>['W','M'].includes(q.who)&&q.text&&/^\d{2}:\d{2}$/.test(q.time)));
    assert.ok(!/(wxid_|aeskey|<msg|1[3-9]\d{9}|\d+号楼|\d+单元)/i.test(JSON.stringify(memory)));
    if(memory.relatedEvent)assert.ok(content.events.some(event=>event.id===memory.relatedEvent));
  }
});
const today = '2026-11-30';
const day = md => atlas.dayLocations('2026-' + md, content.events, today);
test('Both locations exist on all 197 diary days and stop at China today',()=>{
  let count = 0, meetings = 0;
  for(let t=Date.parse('2026-05-18');t<=Date.parse(today);t+=86400000){
    const date=new Date(t).toISOString().slice(0,10);
    const result=atlas.dayLocations(date,content.events,today);
    assert.ok(result.W && result.M, date);
    meetings += Number(result.together); count++;
  }
  assert.equal(count,197); assert.equal(meetings,29);
  assert.equal(day('05-17').W,null); assert.equal(day('12-01').M,null);
  assert.equal(atlas.chinaDay(Date.parse('2026-11-30T16:00:00Z')),'2026-12-01');
  assert.equal(atlas.dayLocations('2027-06-17',content.events,'2027-06-17').M.place,'beijing');
});
test('Routes end at the destination while the calendar remembers earlier reunions',()=>{
  const cases=[
    ['05-18','beijing','beijing',false],['05-31','beijing','beijing',true],
    ['06-17','xinjiang','korla',false],['06-18','xinjiang','beijing',false],['06-22','beijing','beijing',true],
    ['07-08','beijing','beijing',false],['07-09','hangzhou','beijing',false],['07-11','hangzhou','innerMongolia',false],['07-12','hangzhou','beijing',false],
    ['07-18','hangzhou','hangzhou',true],['07-19','hangzhou','beijing',false],
    ['08-02','hangzhou','beijing',true],['08-08','hangzhou','jinan',false],['08-09','hangzhou','beijing',false],
    ['08-19','hangzhou','beijing',false],['08-30','hangzhou','beijing',true],
    ['09-06','hangzhou','busan',false],['09-07','hangzhou','seoul',false],['09-08','hangzhou','beijing',false],
    ['09-09','hangzhou','korla',false],['09-24','beijing','xinjiang',false],['09-25','beijing','beijing',true],
    ['09-27','hangzhou','beijing',false],['10-05','jingdezhen','jingdezhen',true],['10-07','hangzhou','hangzhou',true],
    ['10-08','hangzhou','beijing',false],['10-13','hangzhou','xinjiang',false],['10-23','chengdu','chengdu',true],
    ['10-24','chengdu','chengdu',true],['10-25','hangzhou','xinjiang',true],['11-01','hangzhou','xinjiang',false],
    ['11-02','hangzhou','beijing',false],['11-15','shaoxing','beijing',false],['11-16','shaoxing','beijing',false],
    ['11-17','hangzhou','beijing',false],['11-20','beijing','beijing',true],['11-22','hangzhou','beijing',true],['11-30','hangzhou','beijing',false]
  ];
  for(const [md,w,m,together] of cases){
    const d=day(md);
    assert.deepEqual([d.W.place,d.M.place,d.together],[w,m,together],md);
  }
  assert.ok(day('09-06').M.tentative);
  assert.equal(day('09-24').W.tentative,false);
  assert.equal(day('10-25').M.route,'成都 → 新疆');
  for(const place of Object.values(atlas.places)){
    const [x,y]=atlas.project(place.lon,place.lat); assert.ok(x>=0 && x<=720 && y>=0 && y<=400);
  }
});
test('Root and canonical entry load all files locally, in the same order',()=>{
  const root=path.join(__dirname,'..');
  for(const entry of ['index.html','dist/index.html']){
    const html=fs.readFileSync(path.join(root,entry),'utf8');
    const sources=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(sources.length,6);
    for(const source of sources)assert.ok(fs.existsSync(path.resolve(root,path.dirname(entry),source.split('?')[0])));
    const images=[...html.matchAll(/<img src="([^"]+)"/g)].map(match=>match[1]);
    assert.equal(images.filter(src=>src.includes("photos/man-")).length,3);
    assert.equal(images.filter(src=>src.includes("assets/flashback/")).length,14);
    const holds = Array.from(html.matchAll(/data-hold="(\d+)"/g), m => Number(m[1]));
    const photos = holds.slice(0, -1);
    assert.equal(photos.length,14);
    assert.ok(photos.every((ms,i) => !i || ms < photos[i-1]));
    const duration = holds.reduce((sum,ms) => sum+ms,0);
    assert.ok(duration >= 4800 && duration <= 5600);
    for(const photo of images)assert.ok(fs.existsSync(path.resolve(root,path.dirname(entry),photo)));
    assert.ok(html.indexOf('id="calendar"')<html.indexOf('id="stories"'));
  }
});
