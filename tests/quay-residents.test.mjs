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
});
