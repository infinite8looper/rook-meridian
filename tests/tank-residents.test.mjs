import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(storage=new Map(),resume=false){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 function stopAt(key){
  [p.system,p.port]=swimPorts[key];spawnLocal();stationPage('bar');
 }
 const act=doAction,visit=residentVisit,meet=id=>act('talkresident:'+id),tap=id=>act('sorn:'+id);
 const send=(dir,code)=>[...code].forEach((ch,i)=>tap(dir+i+ch));
 const leave=()=>act('residentleave'),text=()=>ui.innerHTML;
 ${resume?"act('slot:free')":"p=newPilot('free');p.rep['Liberty Rogues']=60;p.credits=230000;stopAt('sable')"}`);
 return run;
}

for(const [call,out,reply,meaning,ending] of [
 ['home','lsl','sls','Save me the top bunk','folded quilt'],['awake','ssl','lss','I am now','two spoons']
]){
 test(call+' goes through a missed rhythm and a restart at each counter without using a job slot',()=>{
  const storage=new Map(),r=setup(storage);
  r(`p.swimSchool={water:true,class:'night',floats:true,stroke:2};stationPage('bar');
   tap('home');const charts=JSON.stringify([p.knownPassages,p.charted]);meet('edda');act('swim:2/-1')`);
  assert.ok(r("!p.sornCall&&p.swimSchool.stroke===2&&!text().includes('swim-relay')"));
  r("tap('"+call+"');tap('awake');tap('home');tap('out0l');leave()");
  assert.ok(r("!p.sornCall.taps&&p.sornCall.call==='"+call+"'&&text().includes('swim-relay')"));
  assert.ok(r("charts===JSON.stringify([p.knownPassages,p.charted])&&knockLog().includes('Uli Sorn')"));
  r("stopAt('cedar');meet('uli');send('out','sss')");
  assert.ok(r("p.sornCall.miss&&!p.sornCall.reply&&text().includes('Try again')"));
  r("tap('out0s');tap('out1x');tap('out0"+out[0]+"');tap('out0s')");
  const second=setup(storage,true);
  assert.ok(second("visit().selected==='uli'&&p.sornCall.taps==='"+out[0]+"'"));
  second("tap('out1"+out[1]+"');tap('out2"+out[2]+"')");
  assert.match(second('knockLog()'),new RegExp(meaning));
  second("stopAt('sable');meet('edda');tap('back0"+reply[0]+"');save()");
  const third=setup(storage,true);
  third("tap('back1"+reply[1]+"');tap('back2"+reply[2]+"');tap('back2"+reply[2]+"')");
  assert.match(third('text()'),new RegExp(ending));
  assert.ok(third("p.sornCall.done&&!knockLog()&&p.swimSchool.stroke===2&&!p.mission&&p.credits===230000"));
  assert.equal(third("p.log.filter(s=>s.includes('Through the floor')).length"),3);
 });
}

test('a damaged imported call can be replaced, and a pre-pardon visitor cannot start one',()=>{
 const r=setup();
 r("p.sornCall={call:'constructor'};meet('edda');act('log');act('back')");
 assert.equal(r('knockLog()'),'');
 r("p.sornCall={call:'awake',taps:42};tap('home')");
 assert.equal(r('p.sornCall.call'),'home');
 r("delete p.sornCall;p.slot='classic';p.chapter=12;tap('awake')");
 assert.equal(r('p.sornCall'),undefined);
});

for(const [where,counter,count] of [['sable','edda',2],['cedar','uli',3]]){
 test(where+' keeps the free wreck leads, public services and private introductions distinct',()=>{
  const r=setup();
  r(`stopAt('${where}');const room=residentRoom(),arrivals=JSON.stringify(quietOccupants()),seen=new Set();
   const union=new Set(room.people.flatMap(q=>q.bribes||[]));
   for(let i=0;i<6;i++){seen.add(discoveryRumor());act('rumor')}`);
  assert.equal(r('seen.size'),count);
  assert.ok(r("p.credits===230000&&text().includes('Hear another lead')&&text().includes('Survey broker')"));
  assert.ok(r('brokerOffers().every(f=>union.has(f))&&JSON.stringify(quietOccupants())===arrivals'));
  r("act('round');act('round');meet('"+counter+"');const i=barIndex;act('rumor')");
  assert.ok(r("p.credits===229910&&barIndex===i&&visit().selected==='"+counter+"'"));
  assert.equal(r("new Set(quietOccupants().map(q=>q.id)).size"),4);
  assert.ok(r("quietOccupants().every(q=>room.seatNames[q.seat])"));
 });
}
