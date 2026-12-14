import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function quay(slot='classic',storage=new Map(),resume=false){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 const act=doAction,ask=id=>act('talkresident:'+id),tin=k=>act('quay:'+k);
 function land(port){
  delete p.regionalBar;p.port=port;spawnLocal();stationPage('concourse');
 }
 function bakery(){act('dock:bar');ask('wynn')}
 ${resume?"act('slot:"+slot+"')":`p=newPilot('${slot}');Object.assign(p,{system:'Leeds',hullRegistry:12,credits:40000});
 if(p.slot==='classic')Object.assign(p,{chapter:5,storyWork:{chapter:5,target:95737},senetSheltered:true,senetPanels:'delivered',greyhavenSurvey:1});
 land('Leeds')`}`);
 return run;
}

test('the quay rotates five seats while preserving the counter, paid services and public postings',()=>{
 const run=quay('free');
 run(`const board=JSON.stringify(terminalJobs()),fixedSeat=JSON.stringify(residentVisit().counter);
 const seen=new Set(),employers=new Set(),kinds=new Set();
 for(let i=0;i<48;i++){
  quietEnterRoom('bar');
  const v=quietOccupants(),positions=new Set(v.map(r=>r.seat)),ids=new Set(v.map(r=>r.id));
  if(positions.size!==6||ids.size!==6||v[0].id!=='wynn')throw Error('seats');
  const used=new Set(terminalJobs().map(j=>j.terminalZone.id));
  for(const r of v){
   seen.add(r.id);const offer=r.offer;
   if(!offer)continue;
   kinds.add(offer.kind);
   if(offer.job){
    employers.add(r.id);
    if(used.has(offer.job.terminalZone.id)||offer.job.barPatron.id!==r.id)throw Error('reservation');
    used.add(offer.job.terminalZone.id);
   }
  }
  quietEnterRoom('concourse');
 }
 stationPage('bar')`);
 assert.ok(run('seen.size===8&&employers.size===5&&kinds.size===4'));
 assert.ok(run('JSON.stringify(terminalJobs())===board&&JSON.stringify(residentVisit().counter)===fixedSeat'));
 assert.ok(run("['dock:dispatch','dock:news','rumor','round'].every(a=>ui.innerHTML.includes(a))"));
 assert.ok(run("quayRoom.people.every(q=>q.rumors.every(([key])=>quayRoom.lines[key])&&(q.knowledge||[]).every(([key])=>q.reportLines[key]&&quayRoom.reports[key])&&(q.bribes||[]).every(f=>q.bribeLines[f]))"));
 run("act('round');act('round');bakery();tin('take')");
 assert.ok(run('p.credits===39910&&!p.quayPair'));
});

test('Wynn remembers each breakfast choice and cannot spend the bill twice',()=>{
 for(const choice of ['hold','baker','tobin']){
  const run=quay();
  run(`p.cargo['Food Rations']=1;bakery();tin('take')`);
  assert.ok(run("!p.quayPair&&ui.innerHTML.includes('Eight pies')"));
  run(`act('dock:concourse');act('pantry:${choice}');bakery();const purse=p.credits,food=p.cargo['Food Rations'];
  const lead=ui.innerHTML.includes(quayTinReplies['${choice}']);tin('take');tin('take');tin('sign')`);
  assert.ok(run("lead&&p.quayPair.kind==='lamps'&&!p.quayPair.sponsor&&p.credits===purse&&p.cargo['Food Rations']===food"));
  run("act('log');tin('file');tin('hand');tin('locate')");
  assert.ok(run("page==='log'&&ui.innerHTML.includes('One hook')&&!p.quayPair.returned&&!p.quayPair.filed"));
 }
});

test('the landscape pit office updates in place and keeps the corrected pair across Continue',()=>{
 const storage=new Map(),run=quay('classic',storage);
 run(`act('pantry:baker');bakery();tin('take');land(quayPit);p.quayPair.run=2;
 const statusNode={},fileButton={},buttons=['wire0','wire1','wire2','lens0','lens1','lens2'].map(key=>({
  dataset:{action:'quay:'+key},setAttribute(k,v){this[k]=v}
 }));
 let scrolls=0;
 const form={querySelectorAll:()=>buttons,querySelector:sel=>sel==='[role=status]'?statusNode:fileButton,
  scrollIntoView(options){if(options.block==='nearest')scrolls++}};
 const find=ui.querySelector;
 ui.querySelector=sel=>sel==='.quay-form'?form:find(sel);
 stationPage=()=>{throw Error('replaced the active clocks')};
 tin('wire1');tin('lens0');`);
 assert.ok(run("fileButton.disabled&&statusNode.textContent.includes('different shafts')"));
 run("tin('lens1')");
 assert.equal(run("buttons.filter(b=>b['aria-pressed']==='true').map(b=>b.dataset.action).join()"),'quay:wire1,quay:lens1');
 assert.ok(run("!fileButton.disabled&&scrolls===3&&statusNode.textContent.includes('Ready to file')"));
 const resume=quay('classic',storage,true);
 assert.ok(resume("quayMatch(p.quayPair)==='together'&&!p.quayPair.filed"));
});

test('the two lists have a unique matching shift, even over midnight',()=>{
 const run=quay();
 run(`let midnight=false;
 for(let run=0;run<18;run++){
  const s={run},r=quayRoster(s);
  let pairs=0;
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   const a=r.wire[i],b=r.lens[j],ok=a.shaft===b.shaft&&b.time-a.time===10;
   if(ok){pairs++;if(a.time<1440&&b.time>=1440)midnight=true}
   if((quayMatch({...s,wire:i,lens:j})==='together')!==ok)throw Error('wrong pairing');
  }
  if(pairs!==1)throw Error('ambiguous rota');
 }`);
 assert.ok(run("midnight&&quayClock(1445)==='00:05'&&quayMatch({run:0})===''"));
});

test('the pair keeps both signatures through Continue and leaves the pilot’s signed work alone',()=>{
 const storage=new Map(),run=quay('classic',storage);
 run(`act('pantry:tobin');bakery();tin('take');
 tin('wire1');const forged=p.quayPair.wire;
 act('residentleave');tin('hand');launch();finishApproach();act('log');tin('locate')`);
 assert.ok(run("forged===undefined&&page==='map'&&getE(chart.selected).name===quayPit"));
 run(`land(quayPit);receiveTobinPost(quayPit);const reply=p.quayBreakfast.reply;
 p.quayPair.run=2;tin('wire1');tin('lens0');tin('file')`);
 assert.ok(run("quayMatch(p.quayPair)==='split'&&!p.quayPair.filed&&ui.innerHTML.includes('different shafts')"));
 run("tin('lens2');tin('file');save()");
 assert.ok(run("quayMatch(p.quayPair)==='late'&&!p.quayPair.filed"));
 const after=quay('classic',storage,true);
 assert.ok(after("p.quayPair.wire===1&&p.quayPair.lens===2&&p.quayBreakfast.reply"));
 after(`tin('lens1');tin('file');tin('wire0');tin('hand')`);
 assert.ok(after("p.quayPair.filed&&!p.quayPair.returned&&p.quayPair.wire===1"));
 after(`land('Leeds');bakery();const purse=p.credits;
 const signed=p.mission={source:'job',def:terminalJobs()[0],step:0};
 tin('hand');const history=p.log.length;tin('hand');`);
 assert.ok(after("p.mission===signed&&p.quayPair.returned&&!p.quayPair.sponsor&&p.log.length===history&&p.credits===purse"));
 assert.ok(after("pilotAddresses().people.some(e=>e.person.id==='wynn'&&e.note===quayNote()&&e.note.includes('trial'))"));
 after(`act('dock:concourse');bakery();save();act('slot:classic');bakery()`);
 assert.ok(after("!p.quayPair.letter&&ui.innerHTML.includes(quayLines.receipt)&&!quayNote().includes('finished')"));
 after("land(quayPit);land('Leeds');bakery()");
 assert.ok(after("p.quayPair.letter&&ui.innerHTML.includes(quayLines.trial)&&quayNote().includes('finished')"));
 assert.ok(after("quayMail().includes('two envelopes')&&!quayMail().includes('boots')"));
 after("const entries=p.log.length;land('Leeds');bakery()");
 assert.equal(after("p.log.length"),after("entries"));
});

test('only successful personal work earns a named reference and later work cannot erase it',()=>{
 const run=quay('free');
 run(`stationPage('bar');
 const seat=residentVisit().regulars.find(r=>r.offer?.kind==='mission'),job=seat.offer.job;
 ask(seat.id);act('residentaccept:'+seat.id);finishApproach();save();act('slot:free');
 const original=p.mission.def.key===job.key&&p.mission.def.barPatron.id===seat.id;
 abandonContract();land('Leeds');bakery();tin('take');`);
 assert.ok(run('original&&!quayReferee()&&!p.quayPair'));
 run(`act('residentleave');p.credits=120000;
 const works='Bretonia Mining and Manufacturing';
 if(factionStanding(works)>=0||!reconcileFaction(works))throw Error('Missing repair to standing after abandonment');
 let hired;
 for(let i=0;i<60&&!hired;i++){
  stationPage('concourse');stationPage('bar');
  hired=residentVisit().regulars.find(r=>r.offer?.job?.terminalType==='ships'&&!residentMissionRestriction(r.offer.job));
 }
 const signed=hired.offer.job,owed=p.credits;
 ask(hired.id);act('residentaccept:'+hired.id);finishApproach();
 flight.pos=obj().pos.slice();updateBounty(.01);
 for(let i=0;i<40&&!p.mission.terminalClosing;i++){
  const e=world.find(e=>!e.dead&&e.bountySlot!=null);
  if(!e)throw Error('missing opponent');hurt(e,1e6,1e6,'laser',true);
 }
 updateRadio(5.002)`);
 assert.ok(run("!p.mission&&p.credits===owed+signed.reward&&quayReferee().id===hired.id"));
 run(`residentMissionOutcome(signed,'failed');land('Leeds');bakery();tin('take');tin('sign');save();act('slot:free')`);
 assert.ok(run("p.quayPair.kind==='apprentices'&&p.quayPair.sponsor===hired.id&&quayLog().includes(signed.barPatron.name)"));
 run(`land(quayPit);p.quayPair.run=0;tin('wire0');tin('lens1');tin('file');land('Leeds');bakery();tin('hand')`);
 assert.ok(run("!p.quayPair.letter&&quayNote().includes('full wages')&&ui.innerHTML.includes(quayLines.receipt)"));
 run("land(quayPit);land('Leeds');bakery()");
 assert.ok(run("p.quayPair.letter&&ui.innerHTML.includes(quayLines.wages)&&quayNote().includes('boots')"));
 assert.ok(run("quayMail().includes('boots')&&!quayMail().includes('envelopes')"));
});

test('the stamped brass check has a through hole and keeps the selected times on both sides of midnight',()=>{
 const run=quay();
 run(`const checkKey=JSON.stringify(['artifact',quayCheckId]);
 act('pantry:baker');bakery();tin('take');land(quayPit);
 p.quayPair.run=2;tin('wire1');tin('lens1');
 if(p.notebook[checkKey])throw Error('issued before filing');
 tin('file');const brass=p.notebook[checkKey];`);
 assert.ok(run("brass.shaft==='West'&&brass.evi==='23:55'&&brass.sol==='00:05'&&!quayMail()"));
 run(`save();act('slot:classic');act('log');tin('inspect');
 const saved=p.notebook[checkKey],model=notebookModel(saved),metal=model.mesh;`);
 assert.ok(run("page==='notebook'&&notebookChoice===checkKey&&ui.innerHTML.includes('quay:turn')&&notebookNote(saved).includes('00:05')"));
 assert.ok(run("model.depthTest&&model.fitOrbit&&metal.p.length>40000&&metal.p.length===metal.n.length&&metal.c.every(Number.isFinite)"));
 assert.ok(run(`metal.p.every((x,i,arr)=>i%3||Math.hypot(x,arr[i+1]-.686)>.104)`));
 run("counter.view=model;counter.heading=.08;tin('turn')");
 assert.ok(run('counter.view.turn.back&&Math.abs(counter.view.turn.delta)>3'));
 run("tin('turn')");
 assert.ok(run('!counter.view.turn.back'));
 run(`const marks=new Set();
 for(let run=0;run<18;run++){
  const s=p.quayPair={run,filed:true};
  const board=quayRoster(s);
  s.wire=board.wire.findIndex(a=>a.shaft===(run%2?'East':'West')&&a.time<1440);
  s.lens=board.lens.findIndex(b=>b.shaft===board.wire[s.wire].shaft&&b.time===board.wire[s.wire].time+10);
  const stamp=quayStamp(),m=Landmarks.quayCheck(stamp);
  if(!m.p.every(Number.isFinite)||m!==Landmarks.quayCheck(stamp))throw Error('invalid or unstable casting');
  marks.add(m);
 }`);
 assert.equal(run('marks.size'),6);
});

test('the parcel and both answers provide chart directions without exposing an undiscovered hole',()=>{
 const run=quay('free');
 run(`p.quayPair={filed:true,returned:true,letter:true,arrival:1};
  act('launch');finishApproach();
  const invite=quayDestination()?.name;
  const homeGate=world.find(e=>e.kind==='hole'&&e.destination==='Dublin');
  const hidden=homeGate&&!chartContactVisible(homeGate);
  if(homeGate)rememberLocation(homeGate);
  const shortcut=quayDestination()?.kind;
  arrive('Dublin');const berth=quayDestination()?.name;
  p.quayPair.lamps={trace:[2,0,1],course:'Founders’ circuit'};
  const pending=!quayDestination();
  const exitHole=world.find(e=>e.kind==='hole'&&e.destination==='Leeds');
  rememberLocation(exitHole);
  act('log');tin('keep');tin('locate');
  const mapped=page==='map'&&chart.selected===exitHole.id;
  act('back');p.quayPair.lamps.vote='strip';
  const shared=quayDestination()?.id===exitHole.id;
  p.mission={source:'job'};const busy=!quayDestination();p.mission=null;
  arrive('Leeds');const bakeryPort=quayDestination()?.name;
  p.quayPair.lamps.reply=true;`);
 assert.ok(run("hidden&&invite==='New London jump gate'&&shortcut==='hole'"),run('JSON.stringify([hidden,invite,shortcut])'));
 assert.equal(run('berth'),'Battleship Wager');
 assert.ok(run("pending&&mapped&&shared&&busy&&bakeryPort==='Leeds'&&!quayDestination()"));
});

test('a short screen opens Sol’s latest letter at the counter and leaves both letters folded in the log',()=>{
 const run=quay('free');
 run(`p.quayPair={returned:true,letter:true,lamps:{vote:'keep',reply:true,trace:[1,2,3]}};
  globalThis.innerHeight=275;
  let scrolled='';
  const select=ui.querySelector.bind(ui);
  ui.querySelector=k=>k.includes('quay-letter')?{scrollIntoView(opts){scrolled=opts.block}}:select(k);
  bakery();`);
 assert.equal(run('scrolled'),'start');
 assert.ok(run("ui.innerHTML.includes('open><summary>Sol’s reply')&&quayMail().includes('his daughter')&&!quayMail().includes('open><summary>')"));
});
