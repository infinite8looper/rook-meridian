import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

// These checks stage arrivals. The browser driver flies the actual passages.
function setup(storage=new Map(),resume=false){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 function land(key){
  [p.system,p.port]=swimPorts[key];spawnLocal();stationPage('bar');
 }
 const choose=k=>doAction('swim:'+k);
 const trade=(name,n=1,sell=true)=>tradeCommodity(U.goods.findIndex(g=>g.name===name),n,sell);
 const names=()=>pilotAddresses().people.map(e=>e.person.name).join(',');
 const desk=()=>swimDesk();
 ${resume?"doAction('slot:free');doAction('dock:bar')":"p=newPilot('free');p.credits=2000;land('slate')"}`);
 return run;
}

test('the address reveals only one counter and leaves docking and contract eligibility alone',()=>{
 const r=setup();
 r("p.slot='classic';p.chapter=12;choose('address')");
 assert.ok(r('!p.swimSchool&&!desk()'));
 r("p.chapter=13;p.pardonGranted=true;p.rep['Liberty Rogues']=-65");
 assert.match(r("swimBody('bar')"),/Broken Oath will refuse/);
 r("doAction('dock:market');choose('address')");
 assert.ok(r('!p.swimSchool'));
 r("doAction('dock:bar');choose('address');const address=()=>chartBaseEntries().find(([,b])=>b.name==='Dawson Base')[1]");
 assert.equal(r('names()'),'Ora Pell');
 assert.ok(r("knownSystems().has('Hudson')&&!address().marketReport&&!address().landed&&!p.mission"));
 assert.ok(r("!chartBaseEntries().some(([,b])=>b.name==='Padua Base')"));
 r("p.basis={Water:15};counter.selected.goods=U.goods.findIndex(g=>g.name==='Water');counter.stock='dealer'");
 assert.doesNotMatch(r("counterBody('goods')"),/Average paid/);
 assert.match(r("counterBody('goods')"),/102 cr per unit/);
 assert.ok(r("trade('Water',1,false)&&trade('Water')&&!p.swimSchool.water"));
 r("p.system='Hudson';p.port=null;spawnLocal()");
 assert.ok(r("!dockingAllowed(world.find(e=>e.name==='Dawson Base'))"));
 assert.equal(r('p.credits'),2000);
});

for(const [lesson,fee,moves] of [['open',0,[1,1,0,-1,1,0]],['night',120,[1,0,-1,0,1,1]]]){
 test(lesson+' lesson tracks two real trades, a missed signal, Continue and a distinct return to Ora',()=>{
  const storage=new Map(),r=setup(storage);
  r("p.rep['Liberty Rogues']=60;choose('address');trade('Water',2,false);land('indigo');choose('night')");
  assert.equal(r('desk()'),'water');
  assert.ok(r("!trade('Water',3)&&trade('Water',1)&&desk()==='class'"));
  assert.ok(r("chartBaseEntries().some(([,b])=>b.name==='Dawson Base'&&b.landed&&b.model!=null)"));
  r("const funds=p.credits;p.credits=119;choose('night')");
  assert.ok(r('!p.swimSchool.class&&p.credits===119'));
  r("p.credits=funds;choose('"+lesson+"');choose('night');choose('open')");
  assert.equal(r('p.credits'),2084-fee);
  assert.equal(r('p.swimSchool.class'),lesson);
  assert.match(r('names()'),/Tavi Sess/);
  assert.match(r("swimQuote(U.goods.find(g=>g.name==='Diamonds'))"),/286 cr per unit/);
  r("land('home');trade('Consumer Goods',2,false);trade('Consumer Goods');land('sable');choose('0/1')");
  assert.equal(r('desk()'),'floats');
  assert.ok(r("trade('Consumer Goods')&&desk()==='line'"));
  r("choose('0/0');choose('1/0')");
  assert.ok(r('p.swimSchool.retry&&p.swimSchool.stroke===0'));
  r("choose('0/1');choose('0/1');save()");
  const cold=setup(storage,true);
  assert.equal(cold('p.swimSchool.stroke'),1);
  for(let i=1;i<moves.length;i++){
   assert.match(cold("swimBody('bar')"),new RegExp('>'+ (moves[i]+2)+' pull'));
   cold("choose('"+i+"/"+moves[i]+"')");
  }
  assert.equal(cold('desk()'),'finish');
  assert.match(cold("swimBody('bar')"),fee?/yellow enamel/:/grandchildren/);
  cold("choose('tell');land('slate')");
  assert.ok(cold('!p.swimSchool.told'));
  cold("choose('tell');choose('tell')");
  assert.ok(cold("p.swimSchool.told&&!swimLog()&&!p.mission&&p.log.filter(l=>l.includes('First water · Ora ')).length===2"));
  assert.equal(cold('p.credits'),2216-fee);
  assert.match(cold("swimBody('bar')"),fee?/second lesson/:/small letters/);
 });
}
