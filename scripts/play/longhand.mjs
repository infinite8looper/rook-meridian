// Both ways through two gates. Continue with the normal save-slot action.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export function postFlight(home='New London',folder,hz=20){
 const {run}=game(),tick=s=>run(s,180000);
 tick(`Math.random=seeded('Mailboat');mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
 const home='${home}',end=mailEnds[home].other;
 arrive(home);dockAt(laneRoutePort(mailEnds[home].port));
 const shipper=mailShip,dt=1/${hz};let t=0,contacts=[],lanes=new Set();
 const impact=resolveHullImpact,bump=shareTrafficImpulse;
 resolveHullImpact=(...xs)=>{contact('impact');return impact(...xs)};
 function contact(s){if(contacts.length<6)contacts.push([s,t.toFixed(2),p.system])}
 shareTrafficImpulse=(a,b,...xs)=>{if([a,b].includes(shipper()))contact(a.name+' / '+b.name);return bump(a,b,...xs)};
 function beat(){
  gameClock+=dt;t+=dt;
  if(mode==='station')updatePortDeparture(dt);
  else if(mode==='approach')approachFrame(dt);
  else if(mode==='flight')updateFlight(dt);
  else throw Error(mode+status());
  const e=shipper();
  if(e?.npcLane&&transit?.formation===e.id)lanes.add(getE(e.npcLane.entry).laneRoute);
 }
 function inspectMail(){
  const e=shipper(),c=p.mailCrossing;
  return JSON.stringify([p.system,mode,e?.npcPort?.phase,e?.hullBirth,e?.health,e?.cargo,e?.driftRun,e?.npcLane?.age,
   transit?.passagePhase,transit?.age,!!transit?.formation,!!p.mailRejoin,c?.to,!!c?.follow,c?.hull?.hullBirth,
   e?.returnMouth,transit||p.port?null:flight.autoMode,p.glassPost]);
 }
 function fly(until,limit){
  const stop=t+limit;
  while(!until()&&t<stop)beat();
  if(!until())throw Error(t+' '+inspectMail()+' '+JSON.stringify(contacts));
 }
 `);
 function reach(goal,seconds=100){tick('fly(()=>'+goal+','+seconds+')')}
 function record(label){
  const before=tick('inspectMail()'),save=tick('save();localStorage.getItem(slotKey(p.slot))');
  if(folder){
   writeFileSync(join(folder,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(save)})+'\n',{flag:'wx'});
   console.log(label,tick('t.toFixed(2)'),before);
  }
  tick("doAction('slot:'+p.slot)");
  assert.equal(tick('inspectMail()'),before,label);
 }
 function click(action){
  assert.ok(tick("ui.innerHTML.includes("+JSON.stringify(action)+")"),action);
  tick("doAction("+JSON.stringify(action)+")");
 }
 record('desk');
 assert.ok(tick("ui.innerHTML.includes('Room 12')"));
 click('launch');
 reach("mode==='flight'&&!shipper().npcPort&&canScanShip(shipper())");
 record('scan');
 tick("doAction('log')");click('longhand:scan');click('contactwing:'+tick('shipper().id'));
 const id=tick('JSON.stringify(scannedVesselId(shipper()))'),birth=tick('shipper().hullBirth');
 function ride(label){
  reach('transit?.formation===shipper().id&&transit.age>1',135);
  record(label);
  reach('!transit');
 }
 function cross(key){
  reach('shipper()?.returnMouth?.aligned');
  record(key+'-mouth');
  for(const phase of ['out','in']){
   reach("transit?.passagePhase==='"+phase+"'");
   record(key+'-'+phase);
  }
  reach('!transit');
  assert.ok(tick("flight.auto===shipper().id&&flight.autoMode==='formation'"));
  assert.equal(tick("JSON.stringify(scannedVesselId(shipper()))"),id);
  assert.equal(tick('shipper().hullBirth'),birth);
  assert.ok(tick('shipper().scanReport.cargo[mailEnds[home].goods]===mailEnds[home].quantity'));
 }
 ride('origin');cross('first');
 for(let i=1;i<=3;i++){
  ride('stamp'+i);assert.equal(tick('p.glassPost?.marks.length'),i);
 }
 cross('second');ride('last');
 reach("shipper()?.npcPort?.phase==='approach'");
 record('approach');
 reach("shipper()?.npcPort?.phase==='docked'");
 assert.ok(tick('p.glassPost.desk===mailEnds[end].port&&p.asterWaybills[0].hullBirth===shipper().hullBirth'));
 tick("doAction('log')");click('contactdock:'+tick('laneRoutePort(p.glassPost.desk).id'));
 reach("mode==='station'&&p.port===p.glassPost.desk");
 record('letter');
 const credits=tick('p.credits'),choice=home==='New London'?'table':'door';
 click('longhand:'+choice);
 tick("doAction('longhand:table');doAction('slot:'+p.slot)");
 assert.equal(tick('p.credits'),credits+4800);
 assert.equal(tick('p.glassPost.choice'),choice);
 assert.equal(tick('lanes.size'),5);
 assert.equal(tick('JSON.stringify(contacts)'),'[]');
 return JSON.parse(tick('JSON.stringify({t,hull:p.hull,choice:p.glassPost.choice,lanes:[...lanes]})'));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const folder=process.argv[2];assert.ok(folder,'Supply a fresh pilot directory');
 mkdirSync(folder,{recursive:true});
 console.log(postFlight(process.argv[3]||'New London',folder,+(process.argv[4]||20)));
}
