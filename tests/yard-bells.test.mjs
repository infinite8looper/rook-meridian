import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function yard(storage=new Map(),resume=false){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};ui.querySelector=()=>null;
 const bell=k=>doAction('yardbell:'+k);
 const arlen=()=>{stationPage('bar');doAction('talkresident:arlen')};
 function land(){p.port=laundryYard;spawnLocal();stationPage('concourse');arlen()}
 const fly=()=>{enterFlight();routeEnd=null;objectiveId=null};
 const site=i=>world.find(e=>e.yardCradle===p.yardBells.berths[i]);
 function listen(i,d=340){const e=site(i);flight.pos=V.add(e.pos,[0,d,0]);focusId=e.id;scanTarget()}
 ${resume?"doAction('slot:free')":"p=newPilot('free');p.system='Alaska';land()"}`);
 return run;
}

test('the time clock and the workbench agree on the shirt, without opening during the campaign',()=>{
 const r=yard();
 assert.equal(r('quietOccupants().length'),3);
 assert.equal(r("residentVisit().selected"),'arlen');
 assert.match(r('ui.innerHTML'),/line to the houses/);
 assert.equal(r("p.slot='classic';p.chapter=12;residentRoom()"),null);
 assert.ok(r("bell('start');!p.yardBells"));
 r(`p.chapter=13;p.folioStudy={source:'tape'};p.wardPost={read:true,to:'laundry',reply:'Alaska I',shirt:'ears'};
 p.artifacts={[wardSpool.id]:{system:'Alaska'}};arlen()`);
 assert.match(r('ui.innerHTML'),/finishing that fox/);
 r("p.wardPost.shirt='receipt';arlen()");
 assert.match(r('ui.innerHTML'),/paid the fare/);
 assert.ok(r("doAction('residentleave');bell('start');!p.yardBells"));
});

test('the pickup needs three seconds on a requested frame and loses lock on drift or retargeting',()=>{
 const r=yard();
 assert.ok(r("bell('start');fly();missionTarget();target()===site(0)&&!p.mission"));
 assert.equal(r('listen(0,381);flight.yardPickup'),undefined);
 assert.ok(r('listen(0);updateYardPickup(1.5);listen(0);flight.yardPickup.time===1.5'));
 assert.equal(r("sensorAction(target(),340)[1]"),'Recording beam');
 assert.ok(r("flight.pos[1]+=50;updateYardPickup(2);!flight.yardPickup&&!p.yardBells.samples[0]"));
 assert.ok(r('listen(0);focusId=site(1).id;updateYardPickup(3);!flight.yardPickup'));
 assert.equal(r("yardBellSlot(world.find(e=>e.yardCradle&&!p.yardBells.berths.includes(e.yardCradle)))"),-1);
 assert.ok(r('listen(1);updateYardPickup(3);p.yardBells.samples[1]&&yardBellTarget()===site(0)'));
 assert.ok(r("const entry=Object.values(p.notebook).find(q=>q.name===site(1).name);yardBellRecord(entry).slot===1"));
 assert.match(r('notebookNote(entry)'),/middle note/);
 assert.ok(r('listen(1);!flight.yardPickup'));
 assert.equal(r("routeEnd='New York';yardBellTarget()"),null);
 assert.equal(r("routeEnd=null;p.mission={system:'Alaska'};yardBellTarget()"),null);
});

for(const ending of ['wire','home'])test('Arlen takes a partial or missed tune after Continue and gives a later reply on the '+ending+' ending',()=>{
 const storage=new Map(),r=yard(storage);
 r("bell('start');fly();listen(0);updateYardPickup(3);land();bell('tune')");
 assert.equal(r("p.yardBells.pins.length"),0);
 assert.ok(r("fly();listen(2);updateYardPickup(3);listen(1);updateYardPickup(3);yardBellTarget().name===laundryYard"));
 assert.ok(r("land();bell('wire');!p.yardBells.ending"));
 // Old saves can have any number of pins, including a failed sequence.
 r(`p.yardBells.pins=${ending==='home'?'[0,1,2]':'[1]'};p.yardBells.missed=${ending==='home'};save()`);
 const next=yard(storage,true);
 assert.ok(next("arlen();yardBellStage()==='ready'&&ui.innerHTML.includes('yardbell:tune')&&!ui.innerHTML.includes('yardbell:pin')"));
 assert.ok(next("bell('tune');bell('tune');!p.yardBells.missed&&p.yardBells.pins.join()===p.yardBells.order.join()"));
 assert.equal(next('yardBellStage()'),'right');
 next("bell('"+ending+"');bell('home');bell('wire');bell('lift');bell('start')");
 assert.equal(next('yardBellStage()'),ending);
 assert.match(next('yardBellLog()'),/Play my copy/);
 assert.match(next('ui.innerHTML'),/next visit/);
 next('fly();land()');
 assert.match(next('ui.innerHTML'),ending==='wire'?/kid on the stairs/:/still holding it/);
 assert.ok(next("!p.mission&&yardBellTarget()===null"));
});

test('all bar performances and each possible response have offline takes',()=>{
 const r=yard();
 assert.ok(r(`yardBellRoom.people.every(q=>[q.intro,q.returning,...(q.refusal||[]),
  ...q.rumors.map(([id])=>yardBellRoom.lines[id]),...[q.bribeLines,q.receipts,q.reportLines,q.reportReceipts].flatMap(m=>Object.values(m||{})),
  ...(q.id==='arlen'?Object.values(yardBellLines):[])].every(line=>VoiceBank.clips[VoiceBank.key(line,q.name)]))`));
});

test('the bell scope names the moved approach and scan keys',()=>{
 const run=yard();
 run(`bell('start');fly();swapPilotKey('F2','KeyT');swapPilotKey('KeyO','KeyP');
 const scopeText=[];deckText=(g,text)=>scopeText.push(text);
 const scope=d=>{scopeText.length=0;const e=site(0);flight.pos=V.add(e.pos,[0,d,0]);
  yardBellScope({beginPath(){},moveTo(){},lineTo(){},stroke(){}},e,'#fff');return scopeText.at(-1)}`);
 assert.equal(run('scope(900)'),'[T] · APPROACH 380 M');
 assert.equal(run('scope(340)'),'[P] · RECORD FOR 3 S');
 run('p.yardBells.samples[0]=true');
 assert.equal(run('scope(340)'),'ON FILE · [P] TO REPLAY');
});
