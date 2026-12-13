import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(storage=new Map(),resume=false){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 const act=doAction,ask=id=>act('talkresident:'+id),order=id=>act('winter:'+id);
 function cedar(){
  p.system='Kepler';p.port='Ames Research Station';spawnLocal();stationPage('bar');
 }
 function findGuest(id){
  for(let i=0;i<100;i++){
   if(quietOccupants().some(q=>q.id===id)){ask(id);return}
   stationPage('concourse');stationPage('bar');
  }
  throw Error('No guest '+id);
 }
 function fly(){arrive('Kepler');flight.sequence=null;mode='flight';p.port=null;}
 const relay=n=>world.find(e=>e.kind==='brokenRelay'&&e.sparIndex===n-1);
 function aim(n,d=350){
  const e=relay(n);focusId=e.id;flight.pos=V.add(e.pos,[0,0,d]);flight.vel=[0,0,0];
 }
 function readSleeve(n){aim(n);scanTarget();updateWinterScan(1.5);updateWinterScan(1.5)}
 ${resume?"act('slot:free')":"p=newPilot('free');p.rep.Zoners=5;p.credits=160000;cedar()"}`);
 return run;
}

test('the offer, scanning envelope, contact filters and interruption do not reveal other broken relays',()=>{
 const r=setup();
 r("ask('uli');order('take');findGuest('orla');p.rep.Zoners=-10;order('take')");
 assert.ok(r("!winterOrder()&&!sensorVisible(relay(8))"));
 r("p.rep.Zoners=5;p.slot='classic';p.chapter=11;order('take')");
 assert.ok(r('!winterOrder()'));
 r("p.chapter=13;p.pardonGranted=true;order('take');fly()");
 assert.deepEqual(Array.from(r("world.filter(e=>e.kind==='brokenRelay'&&sensorVisible(e)).map(e=>e.sparIndex+1)")),[6,7,8]);
 r("aim(8,601);scanTarget()");
 assert.ok(r('!flight.winterScan'));
 r("aim(8);flight.vel=[0,0,41];scanTarget()");
 assert.ok(r('!flight.winterScan'));
 r('aim(8);scanTarget();updateWinterScan(2.95);focusId=null;updateWinterScan(.2)');
 assert.ok(r('!flight.winterScan&&!winterOrder().scans'));
 r("readSleeve(8);order('take');scanTarget()");
 assert.ok(r('!flight.winterScan&&winterOrder().scans===4&&!winterRelay(relay(9))'));
 r("cedar();ask('uli');order('pick8');order('school')");
 assert.ok(r("!winterOrder().chosen&&!winterOrder().use&&winterLog().includes('Relay 6')"));
});

for(const use of ['school','solid'])test('three readings survive a restart and earn the '+use+' sample only once',()=>{
 const storage=new Map(),r=setup(storage);
 r("findGuest('orla');order('take');fly();readSleeve(7);readSleeve(6);save()");
 const b=setup(storage,true);
 assert.ok(b("winterOrder().scans===3&&winterLog().includes('0.25 A')"));
 b("readSleeve(8);cedar();ask('uli');order('pick6')");
 assert.ok(b("winterOrder().retry==='fracture'&&ui.innerHTML.includes(winterLines.uli.fracture)"));
 b("order('pick7')");
 assert.ok(b("winterOrder().retry==='pulse'&&ui.innerHTML.includes(winterLines.uli.pulse)"));
 b("order('pick8');save()");
 const c=setup(storage,true);
 assert.ok(c('winterOrder().chosen&&ui.innerHTML.includes(winterLines.uli.choose)'));
 c("order('"+use+"');order('"+(use==='school'?'solid':'school')+"');save()");
 const d=setup(storage,true);
 assert.equal(d('winterOrder().use'),use);
 assert.ok(d(`!winterLog()&&!sensorVisible(relay(8))&&p.credits===160000&&!p.mission&&
   p.log.filter(s=>s.includes('Two more winters')).length===5`));
 assert.ok(d(`(()=>{
  const ring=Object.values(p.notebook).find(e=>e.id==='winter-ring'),view=notebookModel(ring);
  return validNotebookEntry(ring)&&view.mesh.p.every(Number.isFinite)&&view.mesh.p.length>60000&&
   view.mesh===Landmarks.winterRing(winterOrder().use==='school')&&view.mesh!==Landmarks.winterRing(winterOrder().use!=='school');
 })()`));
 d("act('residentleave');findGuest('orla')");
 assert.ok(d("ui.innerHTML.includes(winterLines.orla."+use+")"));
 d(`act('residentleave');const ren=spindleRoom.byId.get('ren');
  p.rep[ren.faction]=-61.25;findGuest('ren');
  const returnLine=winterLines.ren[winterOrder().use];`);
 assert.ok(d("ui.innerHTML.includes(ren.refusal[0])&&!ui.innerHTML.includes(returnLine)&&!anchorSpeech(ren).length"));
 d("act('residentleave');p.rep[ren.faction]=0;ask('ren')");
 assert.ok(d("ui.innerHTML.includes(returnLine)&&anchorSpeech(ren).includes(returnLine)&&p.credits===160000"));
});

test('Orla retires the spindle rumor even if the pilot heard it through the commission only',()=>{
 const r=setup();
 r(`findGuest('orla');
  const orla=spindleRoom.byId.get('orla'),seat=quietOccupants().find(s=>s.id==='orla');
  // Model the earlier save in which the introduction occupied the rumor slot.
  if(p.residentHeard)delete p.residentHeard.spindleScrap;
  const rumor={kind:'rumor',id:'spindleScrap'};
  const logBefore=JSON.stringify(p.log);
  p.cedarWinter={scans:0};`);
 for(const phase of ['{scans:0}','{scans:7,chosen:true,use:"school"}','{scans:7,chosen:true,use:"solid"}']){
  r(`p.cedarWinter=${phase};seat.offer=rumor;ask('orla')`);
  assert.ok(r(`residentVisit().reply===orla.returning&&!ui.innerHTML.includes(spindleRoom.lines.spindleScrap)&&
   !p.residentHeard?.spindleScrap&&JSON.stringify(p.log)===logBefore`));
  assert.ok(r(`quietAssignOffer(orla,()=>.999,'orla')?.kind!=='rumor'`));
 }
 r('delete p.cedarWinter;ask("orla")');
 assert.ok(r('residentVisit().reply===spindleRoom.lines.spindleScrap&&p.residentHeard.spindleScrap'));
});

test('the two Anchor shifts provide distinct recorded sales, receipts and reactions',()=>{
 const r=setup();
 assert.ok(r(`[tankRoom,spindleRoom].every(room=>room.people.every(person=>{
  const spoken=[person.intro,person.returning,...(person.refusal||[]),...person.rumors.map(([id])=>room.lines[id]),
   ...Object.values(person.bribeLines||{}),...Object.values(person.receipts||{}),...Object.values(winterLines[person.id]||{}),
   ...Object.values(person.reportLines||{}),...Object.values(person.reportReceipts||{})];
  return spoken.every(s=>!!VoiceBank.clips[VoiceBank.key(s,person.name)]);
 }))`));
 r(`findGuest('sol');const seller=spindleRoom.byId.get('sol'),seat=quietOccupants().find(q=>q.id==='sol');
 seat.offer={kind:'knowledge',id:'spindleSlate',price:650};const speech=[];AudioDeck.playConversation=(speaker,lines)=>speech.push(...lines);
 ask('sol');act('residentaccept:sol');act('residentreplay:sol');act('residentaccept:sol')`);
 assert.ok(r('speech.includes(seller.reportLines.spindleSlate)&&speech.at(-1)===seller.reportReceipts.spindleSlate&&p.credits===159350&&p.residentHeard.spindleSlate'));
});

test('the visible sleeves and collision meshes agree, and the scan follows only the selected sleeve',()=>{
 const r=setup();
 r(`findGuest('orla');order('take');fly();aim(7);
 const cam={eye:flight.pos},beams=[],lights=[];
 const penTest={cam,beam:(...b)=>beams.push(b),glow:(...g)=>lights.push(g)};
 const show=n=>{const e=relay(n);drawWinterPickup(penTest,e,V.basis(e.yaw,e.pitch,e.roll),1)};
 show(7);show(6);`);
 assert.ok(r(`lights.length===1&&beams.length===0&&winterTests.every(t=>{
  const e=relay(t.n),mesh=navigationFrameMesh(e);
  return e.sleeve===t.n&&mesh===Landmarks.brokenOreCoil(true,t.n)&&
   Math.abs(contactTree(mesh).radius*e.scale-e.r)<.0001;
 })`));
 r("scanTarget();updateWinterScan(1.5);show(6)");
 assert.ok(r("!beams.length&&sensorAction(relay(7),350)[1]==='Sampling 50%'"));
 r("show(7)");
 assert.ok(r("beams.length>1&&beams.every(([a,b])=>[...a,...b].every(Number.isFinite))"));
 r("flight.vel=[0,0,40];updateWinterScan(1.6)");
 assert.ok(r('!flight.winterScan&&!winterOrder().scans'));
});

test('Uli keeps the two family stories separate and recognises a completed visit to Edda',()=>{
 const r=setup();
 r(`p.cedarWinter={scans:7,chosen:'false'};ask('uli');order('school')`);
 assert.ok(r("!winterOrder()"));
 r(`p.sornCall={call:'home',taps:'s'};p.cedarWinter={scans:7};ask('uli');order('pick8')`);
 assert.ok(r("ui.innerHTML.indexOf('Two more winters')<ui.innerHTML.indexOf('Through the floor')&&ui.innerHTML.includes('Through the floor')"));
 r("order('school')");
 assert.ok(r("p.sornCall.taps==='s'&&!ui.innerHTML.includes(winterLines.uli.kin)"));
 r("p.sornCall.done=true;ask('uli')");
 assert.ok(r("ui.innerHTML.includes(winterLines.uli.kin)&&anchorSpeech(spindleRoom.byId.get('uli')).includes(winterLines.uli.kin)"));
});
