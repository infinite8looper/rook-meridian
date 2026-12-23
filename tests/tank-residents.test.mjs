import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const [question,call,reply] of [['home','lsl','sls'],['awake','ssl','lss']]){
 test('Rook can deliver both halves of '+question+' after a partial or missed rhythm',()=>{
  const storage=new Map(),r=setup(storage);
  r(`meet('edda');tap('${question}');stopAt('cedar');meet('uli');tap('out0s');save()`);
  const back=setup(storage,true);
  back(`const heard=[];AudioDeck.cue=(id,pan,d)=>{if(id==='pipe-knock')heard.push(d.pattern)};
   const unchanged=JSON.stringify([p.cargo,p.credits,p.mission]);
   const before=text();tap('deliverReply');tap('deliverCall');tap('deliverCall')`);
  assert.ok(back("before.includes('sorn:deliverCall')&&p.sornCall.reply&&!p.sornCall.done&&!p.sornCall.taps"));
  back(`stopAt('sable');meet('edda');p.sornCall.miss=true;
   const returning=text();tap('deliverCall');tap('deliverReply');tap('deliverReply')`);
  assert.ok(back("returning.includes('sorn:deliverReply')&&p.sornCall.done&&!p.sornCall.miss&&!knockLog()"));
  assert.ok(back("unchanged===JSON.stringify([p.cargo,p.credits,p.mission])"));
  assert.deepEqual(Array.from(back('heard')),[call,reply]);
 });
}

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

function museumPilot(storage=new Map(),resume=false){
 const r=setup(storage,resume);
 r(`function findSeat(id,wantJob=false){
  for(let turns=0;turns<120;turns++){
   const seat=quietOccupants().find(row=>row.id===id);
   if(seat&&(!wantJob||seat.offer?.job?.terminalFighter&&seat.offer.job.steps[0].criticalId!==57)){
    meet(id);return seat;
   }
   stationPage('concourse');stationPage('bar');
  }
  throw Error('Missing '+id);
 }
 const choose=k=>act('blackout:'+k),desk=()=>quietOccupants().find(row=>row.id==='pad');
 const pad=()=>p.residentHistory['Padua Base'].pad;
 const order={barPatron:{base:'Padua Base',id:'pad'},terminalType:'recover',steps:[{criticalId:57}],title:'Recover '+criticalFreight[57][0]};
 const outcome=result=>residentMissionOutcome(order,result);`);
 return r;
}

test('Padra can offer a specific manifest on the reserved site without rerolling the ordinary assignment',()=>{
 const storage=new Map(),r=museumPilot(storage);
 r(`const seat=findSeat('pad',true),original=JSON.stringify(seat.offer.job),board=JSON.stringify(terminalJobs());
  choose('museum');const special=JSON.stringify(seat.offer.job);choose('museum');`);
 assert.ok(r(`seat.offer.job.terminalType==='recover'&&seat.offer.job.steps[0].criticalId===57&&
  seat.offer.job.reward===seat.originalOrder.reward&&seat.offer.job.terminalZone.id===seat.originalOrder.terminalZone.id&&
  board===JSON.stringify(terminalJobs())&&special===JSON.stringify(seat.offer.job)`));
 r("choose('ordinary')");
 assert.ok(r("JSON.stringify(seat.offer.job)===original"));
 r("choose('museum');save()");
 const continued=setup(storage,true);
 assert.ok(continued("text().includes('Recover Artifact custody reports')&&text().includes('See the other assignment')"));
 continued("act('residentaccept:pad')");
 assert.ok(continued("p.mission.def.steps[0].criticalId===57&&!blackoutStage()&&p.mission.def.barPatron.id==='pad'"));
});

test('every recorded Anchor story line has a clip and absent or unfriendly people cannot give evidence',()=>{
 const r=museumPilot();
 r(`const heard=[];AudioDeck.playConversation=(speaker,lines)=>heard.push(...lines);
  outcome('success');findSeat('pad');choose('line');leave();findSeat('fen');
  const witness=tankRoom.byId.get('fen');`);
 assert.ok(r("heard.includes(blackoutLines.pad.report)&&heard.includes(blackoutLines.pad.line)&&heard.includes(blackoutLines.fen.line)"));
 r("leave();heard.length=0;act('residentreplay:fen');p.rep[witness.faction]=-35;meet('fen');choose('seal');act('residentreplay:fen')");
 assert.ok(r("blackoutStage()==='line'&&!heard.includes(blackoutLines.fen.line)&&!text().includes(blackoutLines.fen.line)"));
 for(const [key,id] of [['coat','san'],['coat','jen'],['blackout','pad'],['blackout','fen']]){
  assert.ok(r(`Object.values(${key}Lines.${id}).every(line=>VoiceBank.clips[VoiceBank.key(line,(tankRoom.byId.get('${id}')||spindleRoom.byId.get('${id}')).name)])`),id);
 }
});

for(const [choice,submit,mark,after] of [['seal','match','rubbing','new seal'],['name','file','statement','summons']]){
 test('The third case keeps the '+mark+' across shifts, other work and Continue',()=>{
  const storage=new Map(),r=museumPilot(storage);
  r(`outcome('success');findSeat('pad');choose('name');choose('file')`);
  assert.ok(r("blackoutStage()==='report'&&text().includes('good list')"));
  r("choose('line');choose('seal');leave();findSeat('fen');choose('line')");
  assert.equal(r("blackoutStage()"),'line');
  assert.ok(!r("text().includes('Brass Spire')"));
  r("p.yardSlip='copy';stationPage('bar')");
  assert.ok(r("text().includes('Kade sent Hasumi a rubbing')"));
  r("p.yardSlip='lend';stationPage('bar')");
  assert.ok(r("text().includes('I sent the original')&&!text().includes('Kade sent Hasumi')"));
  r("choose('"+choice+"');choose('"+(choice==='seal'?'name':'seal')+"');save()");
  const next=museumPilot(storage,true);
  assert.match(next('blackoutLog()'),new RegExp(mark));
  next("leave();findSeat('pad')");
  assert.match(next('text()'),choice==='seal'?/matching gaps/:/Signed by Fen Osei/);
  next("choose('"+submit+"');choose('"+submit+"');leave();findSeat('fen')");
  assert.match(next('text()'),new RegExp(after));
  assert.ok(next("!blackoutLog()&&p.log.filter(l=>l.includes('The third case')).length===3&&!p.mission&&p.credits===230000"));
  next("outcome('success')");
  assert.equal(next('blackoutLog()'),'');
 });
}

test('only paid custody reports unlock the lead, including prior saves with a title alone',()=>{
 const r=museumPilot();
 r("outcome('active');findSeat('pad');choose('museum')");
 assert.ok(r("!blackoutLog()&&text().includes('berth clear')&&pad().pendingResult==='active'"));
 r("outcome('abandoned');leave();meet('pad')");
 assert.ok(r("!blackoutLog()&&text().includes('volunteer')&&!pad().pendingResult"));
 r("outcome('failed');leave();meet('pad')");
 assert.ok(r("!blackoutLog()&&text().includes('breathe')"));
 r(`residentMissionOutcome({...order,steps:[{criticalId:55}],title:'Recover '+criticalFreight[55][0]},'success')`);
 assert.equal(r("blackoutLog()"),'');
 r("pad().missionTitle=order.title;leave();meet('pad')");
 assert.ok(r("!pad().blackout&&text().includes('Look at the mark')"));
 r("residentMissionOutcome({...order,title:'Patrol'},'active')");
 assert.equal(r('pad().blackout'),'report');
});
