// Follow a platform warrant from the posted job through a second landing.
// Run with second-part.mjs's private car home pilot and an unused output path.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const [input,folder,issuer='dora',work,decision='take']=process.argv.slice(2);
assert.ok(input&&folder&&(!work||['kitchen','line'].includes(work))&&['take','leave','timeout'].includes(decision)&&['dora','pell'].includes(issuer),'return-half.mjs pilot.json output-directory [dora|pell] [kitchen|line] [take|leave|timeout]');
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
assert.ok(pilot.port==='Denver'&&!pilot.mission);
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=code=>run(code,120000);
tick(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 const slot=${JSON.stringify(pilot.slot)},issuer='${issuer}',act=doAction,bar=()=>act('dock:bar'),talk=()=>act('talkresident:'+issuer);
 localStorage.setItem(slotKey(slot),${JSON.stringify(JSON.stringify(pilot))});startPilot(slot);
 const report=()=>JSON.stringify([Math.round(sec),mode,p.port,p.mission?.arrest?.phase||p.mission?.escortRun?.phase,p.mission?.arrest?.mailChoice??p.mission?.escortRun?.charge,p.credits,p.shield,p.hull,obj()?.name,p.log[0]]);
 let sec=0;
 function fly(max,check){
  for(let i=0;i<max*20;i++){
   if(check())return;
   gameClock+=.05;sec+=.05;
   if(mode==='station'){updatePortDeparture(.05);updateTerminalClosing(.05)}
   else if(mode==='approach')approachFrame(.05);
   else if(mode==='flight'){
    if(!transit&&p.bats&&p.shield<maxShield()*.35&&!shieldCaseOffline())useSupply('bat');
    if(!transit&&p.bots&&p.hull<maxHull()*.65)useSupply('bot');
    updateFlight(.05);
   }else throw Error(report());
  }
  if(!check())throw Error(report());
 }
 const choose=i=>{openPage('log');act('mailcheck:'+i);act('back')};
 const go=port=>{act('launch');fly(60,()=>mode==='flight');
  if(!plotLocalCourse(laneRoutePort(port),true))throw Error(report());
  fly(300,()=>mode==='station')};
 const seat=()=>residentVisit().regulars.find(q=>q.id===issuer);
 const before=p.credits,kills=p.kills;
 bar();talk()`);
function record(name){
 const snap=JSON.parse(tick("save();localStorage.getItem(slotKey(slot))"));
 writeFileSync(join(folder,name+'.json'),JSON.stringify({format:portableFormat,pilot:snap}),{flag:'wx'});
 console.log(name,tick('report()'));
 tick('startPilot(slot)');
}
assert.ok(tick("ui.innerHTML.includes('mailcheck:ask')"),'Choose a pilot with a live return posting');
record('offer');
tick(`bar();talk();act('mailcheck:ask');
 const fee=seat().offer.job.reward,subject=seat().offer.job.steps[0].pilot;
 act('residentaccept:'+issuer);fly(60,()=>mode==='flight');
 consoleCommand('intercept');fly(300,()=>!transit&&dist(flight.pos,obj().pos)<620)`);
record('buoy');
tick("focusId=obj().id;scanTarget()");
assert.ok(tick("p.mission.arrest.phase==='travel'&&p.mission.def.platformSlip"));
record('receipts');
tick(`const stub=p.mission.def.platformSlip,match=platformReports(stub).findIndex(q=>q.car===stub.car&&q.weight===stub.weight);
 choose(match)`);
assert.ok(tick("match>=0&&p.mission.arrest.mailChoice===match"));
record('match');
tick(`consoleCommand('intercept');fly(300,()=>p.mission.arrest.phase==='contact');
 focusId=obj().id;maneuver('goto',obj());fly(80,()=>dist(flight.pos,obj().pos)<650)`);
record('contact');
tick(`const contactSave=localStorage.getItem(slotKey(slot));
 choose((match+1)%3);focusId=obj().id;hail();save();startPilot(slot);choose(match)`);
assert.ok(tick("p.mission.arrest.mailDeclined&&p.mission.arrest.phase==='contact'&&!platformHailReady()&&p.credits===before"));
tick("localStorage.setItem(slotKey(slot),contactSave);startPilot(slot);focusId=obj().id;const paint=JSON.stringify(npcHullFinish(obj()));hail()");
assert.ok(tick("p.mission.arrest.mailAgreed&&p.mission.arrest.phase==='pod'&&radio.speaker===subject"));
record('pod');
tick(`focusId=obj().id;maneuver('goto',obj());fly(60,()=>inTractorRange(obj()));
 collect(true);fly(20,()=>p.mission.arrest.phase==='aboard')`);
record('aboard');
tick(`consoleCommand('intercept');fly(300,()=>!transit&&dist(flight.pos,navigationPoint(obj()))<1150);
 maneuver('dock',obj());fly(100,()=>mode==='station')`);
assert.ok(tick("p.mission.terminalClosing&&p.credits===before&&p.kills===kills"));
tick('const parked=p.mission.arrest.ships.subject.pos.slice()');
record('payment');
tick("fly(10,()=>!p.mission);bar();talk()");
assert.ok(tick("p.credits===before+fee&&p.platformHearing.pilot===subject&&ui.innerHTML.includes(platformLines[issuer].filed)"));
record('filed');
tick("bar();talk();go('Pueblo Station')");
assert.ok(tick("p.platformHearing.away&&!p.platformHearing.closed"));
record('away');
tick("go('Denver');bar();talk()");
assert.ok(tick("p.platformHearing.closed&&p.credits===before+fee&&ui.innerHTML.includes(platformLines[issuer].after)"));
record('hearing');
assert.ok(tick("platformLog().includes('dismissed')&&p.credits===before+fee"));

// Optional second job starts from the actual acquittal and empty vessel.
if(work){
 tick(`bar();talk();act('mailcheck:meet');const work='${work}',cost=work==='kitchen'?1:0;
 const route=reliefOffers[work],stock=p.bots;act('mailcheck:'+work);fly(60,()=>mode==='flight')`);
 assert.ok(tick("p.mission?.def.relief===work&&obj().name.includes(subject)&&dist(obj().pos,parked)<.001&&JSON.stringify(npcHullFinish(obj()))===paint"));
 tick("fly(45,()=>p.mission.escortRun.story)");
 record('seat');
 tick("const reply=work==='kitchen'?'punch':'flight';openPage('log');act('mailcheck:'+reply)");
 assert.ok(tick("ui.innerHTML.includes(seatScript[reply])"));
 tick("act('back')");
 tick("consoleCommand('intercept');fly(400,()=>!transit&&dist(flight.pos,obj().pos)<430)");
 record('stranded');
 tick("focusId=obj().id;scanTarget();maneuver('formation',obj());fly(45,()=>p.mission.escortRun.charge>2.8)");
 record('power');
 tick("fly(35,()=>p.mission.escortRun.phase==='inbound')");
 assert.ok(tick("p.bots===stock-cost&&obj().name===subject"));
 record('crossed');
 tick("fly(140,()=>p.mission.escortRun.phase==='case')");
 record('case');
 if(decision==='take'){
  tick("fly(5,()=>p.mission.escortRun.box.left<=57);focusId=obj().id;collect(true);fly(2,()=>!!obj()?.tractor?.haul)");
  record('beam');
 }else if(decision==='leave')tick("focusId=escortHauler().id;hail()");
 tick("fly(65,()=>p.mission.escortRun.phase==='hold')");
 assert.equal(tick("p.mission.escortRun.tool"),decision==='take'?'saved':'lost');
 record('return');
 tick("focusId=obj().id;maneuver('formation',obj());fly(390,()=>step()?.kind==='dock')");
 assert.ok(tick("p.credits===before+fee&&obj().name===route.port"));
 record('docked');
 tick("maneuver('dock',obj());fly(90,()=>mode==='station');bar();const host=work==='line'?'nessa':'kit';act('talkresident:'+host)");
 assert.ok(tick("!p.mission&&p.credits===before+fee+route.pay&&p.platformHearing.outcome===work&&ui.innerHTML.includes(reliefLines[host][work])"));
 record('pay');
 tick(`if(p.port!=='Denver')go('Denver');bar();
  for(let i=0;i<24&&!quietOccupants().some(q=>q.id==='ora');i++){act('dock:market');bar()}
  act('talkresident:ora')`);
 assert.ok(tick("ui.innerHTML.includes(reliefLines.ora[p.platformHearing.tool])&&p.credits===before+fee+route.pay"));
 record('cuff');
}
