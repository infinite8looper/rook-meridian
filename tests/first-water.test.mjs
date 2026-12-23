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

test('the cork float recedes toward the far coping and a quick second pull starts at the moving eye',()=>{
 const r=setup();
 r(`const stages=Array.from({length:7},(_,i)=>tankLane(i));
 const firstTug={step:1,from:0,start:8},handoff=tankStroke(firstTug,8.41);
 const next={step:2,from:handoff,start:8.41};`);
 assert.ok(r('stages.every(({x,y,scale},i)=>x>980&&x<1500&&y-13*scale>453-(x-693)*49/757&&y<525&&(!i||scale<stages[i-1].scale))'));
 assert.ok(r('stages[0].x-stages[1].x>stages[5].x-stages[6].x'));
 assert.ok(r('handoff>0&&handoff<1&&tankStroke(next,8.41)===handoff&&tankStroke(next,10)===2'));
 assert.equal(r('tankStroke({step:5,from:5,start:10},10.1)'),5);
});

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
 r("notebookGroup='station';notebookChoice=JSON.stringify(['station',['Hudson','Dawson Base']]);notebookPage()");
 assert.match(r('ui.innerHTML'),/Sell Water at Indigo Rest/);
 assert.doesNotMatch(r('ui.innerHTML'),/running lights|modelViewer/);
 assert.ok(r("!chartBaseEntries().some(([,b])=>b.name==='Padua Base')"));
 r("p.basis={Water:15};counter.selected.goods=U.goods.findIndex(g=>g.name==='Water');counter.stock='dealer'");
 assert.doesNotMatch(r("counterBody('goods')"),/Average paid/);
 assert.match(r("counterBody('goods')"),/102 cr per unit/);
 assert.ok(r("trade('Water',1,false)&&trade('Water')&&!p.swimSchool.water"));
 r("p.system='Hudson';p.port=null;spawnLocal()");
 assert.ok(r("!dockingAllowed(world.find(e=>e.name==='Dawson Base'))"));
 r("observeContact(world.find(e=>e.name==='Dawson Base'),'Visual identification');notebookPage()");
 assert.match(r('ui.innerHTML'),/running lights/);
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
  assert.match(r("swimBody('bar')"),/Help a beginner swim one length.*Far rail.*Signal 1 of 6.*3 pulls.*Pay out/s);
  r("choose('0/0');choose('1/0')");
  assert.match(r("swimBody('bar')"),/Try again. Pay out to give the swimmer more rope/);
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

for(const [bell,answer,partner,rent] of [
 ['min','crew','Min Rell',60],['rook','crew','Paz Orren',60],
 [null,'crew','Slate Anchor freight office',60],['min','quiet',undefined,120]
]){
 test('freight mail to '+(partner||'Tavi alone')+' survives a restart and changes the actual booking cost',()=>{
  const storage=new Map(),r=setup(storage);
  r(`choose('address');p.rep['Liberty Rogues']=60;
   p.anchorBell=${JSON.stringify(bell)};if(p.anchorBell)p.anchorBreakfast='send';
   trade('Water',1,false);launch();finishApproach();radio=null;
   flight.cruise=false;updateSwimMail(30);
   flight.cruise=true;flight.lastHit=simTime;updateSwimMail(30);
   flight.lastHit=simTime-30;updateSwimMail(11);choose('crew')`);
  assert.ok(r("!swimMailAvailable()&&!p.swimSchool.mail"));
  r("updateSwimMail(1);choose('crew')");
  assert.ok(r("p.swimSchool.mail==='new'&&consoleMarkup('Nav').includes('console:School')"));
  r("doAction('console:School');choose('"+answer+"');choose('quiet');choose('crew')");
  assert.equal(r('p.swimSchool.mail'),answer);
  assert.equal(r('p.swimSchool.partner'),partner);
  assert.equal(r('swimRent()'),rent);
  const cold=setup(storage,true);
  cold("land('indigo');trade('Water')");
  assert.match(cold("swimBody('bar')"),new RegExp('Book after hours · '+rent));
  cold("choose('night');choose('night')");
  assert.ok(cold('!swimMailAvailable()&&p.swimSchool.class==="night"'));
  assert.equal(cold('p.credits'),2102-rent);
 });
}

for(const [port,cost,margin] of [['cedar',525,825],['silver',345,1005]]){
 test('the '+port+' run pays the ordinary price and earns a workshop hour for the school',()=>{
  const storage=new Map(),r=setup(storage);
  r(`p.swimSchool={water:true,class:'night',floats:true,stroke:5};land('sable');
    const engine=U.goods.find(g=>g.name==='Engine Components');
     save();const charts=JSON.stringify([p.visited,p.charted,p.notebook]);`);
  assert.equal(r('swimReturnOffers()'),'');
  r("choose('5/1')");
  assert.match(r("swimBody('bar')"),/1,350.*525.*345/);
  assert.match(r("swimLog()"),/Both routes/);
  assert.ok(r("!p.mission&&charts===JSON.stringify([p.visited,p.charted,p.notebook])"));
  r("p.rep['Bounty Hunters Guild']=-80");
  assert.match(r("swimReturnOffers()"),/will refuse/);
  r("p.rep['Bounty Hunters Guild']=0;land('"+port+"')");
  assert.ok(r("swimQuote(engine).includes(num("+margin+")+' cr per unit')"));
  assert.ok(r("trade(engine.name,2,false)&&p.credits===2000-2*"+cost));
  r("land('slate')");
  assert.ok(r("!trade(engine.name,3)&&!p.swimSchool.motor"));
  assert.match(r("swimBody('bar')"),/cover the winch repair/);
  assert.ok(r("trade(engine.name,2)&&p.credits===2000+2*"+margin));
  assert.match(r("swimBody('bar')"),/forty minutes/);
  r("choose('tell');save()");
  const cold=setup(storage,true);
  assert.ok(cold("p.swimSchool.motor&&p.swimSchool.told&&!swimLog()&&!swimReturnOffers()"));
  assert.match(cold("swimBody('bar')"),/old bearing/);
  assert.ok(cold("!p.mission&&p.log.filter(l=>l.includes('motor shop')).length===1"));
 });
}

test('the instructor can finish a lesson after a missed signal without changing freight or pay',()=>{
 const r=setup();
 r(`p.swimSchool={water:true,class:'night',floats:true,stroke:2,retry:true};land('sable');
 const before=JSON.stringify([p.credits,p.cargo]);`);
 assert.match(r("swimBody('bar')"),/swim:instructor/);
 r("choose('instructor');choose('instructor')");
 assert.ok(r("p.swimSchool.crossed&&p.swimSchool.stroke===6&&desk()==='finish'&&before===JSON.stringify([p.credits,p.cargo])"));
 assert.equal(r("p.log.filter(s=>s.includes('instructor took the line')).length"),1);
});
