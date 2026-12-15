// Follow a platform warrant from the posted job through a second landing.
// Run with second-part.mjs's private car home pilot and an unused output path.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const [input,folder,issuer='dora']=process.argv.slice(2);
assert.ok(input&&folder&&['dora','pell'].includes(issuer),'return-half.mjs pilot.json output-directory [dora|pell]');
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
assert.ok(pilot.port==='Denver'&&!pilot.mission);
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=code=>run(code,120000);
tick(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 const slot=${JSON.stringify(pilot.slot)},issuer='${issuer}',act=doAction,bar=()=>act('dock:bar'),talk=()=>act('talkresident:'+issuer);
 localStorage.setItem(slotKey(slot),${JSON.stringify(JSON.stringify(pilot))});startPilot(slot);
 const report=()=>JSON.stringify([Math.round(sec),mode,p.port,p.mission?.arrest?.phase,p.mission?.arrest?.mailChoice,p.credits,p.shield,p.hull,obj()?.name,p.log[0]]);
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
tick("localStorage.setItem(slotKey(slot),contactSave);startPilot(slot);focusId=obj().id;hail()");
assert.ok(tick("p.mission.arrest.mailAgreed&&p.mission.arrest.phase==='pod'&&radio.speaker===subject"));
record('pod');
tick(`focusId=obj().id;maneuver('goto',obj());fly(60,()=>inTractorRange(obj()));
 collect(true);fly(20,()=>p.mission.arrest.phase==='aboard')`);
record('aboard');
tick(`consoleCommand('intercept');fly(300,()=>!transit&&dist(flight.pos,navigationPoint(obj()))<1150);
 maneuver('dock',obj());fly(100,()=>mode==='station')`);
assert.ok(tick("p.mission.terminalClosing&&p.credits===before&&p.kills===kills"));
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
