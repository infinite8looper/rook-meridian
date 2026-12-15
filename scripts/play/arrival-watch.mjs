// Start at a departure mouth. Use the normal receiving roster, chart
// action and pilot saves, then fly or wait under the same patrol.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const [dir,side,choice='queue',step='0.05']=process.argv.slice(2);
const passages={
 cut:['Tau-31','hole','Shinkaku Station'],oxygen:['Tau-23','hole','Tau-29 I'],
 jade:['Kyushu','gate','Nago Station'],west:['Tau-31','gate','Freeport 6']
};
assert.ok(dir&&Object.hasOwn(passages,side)&&['queue','wait','peace'].includes(choice)&&
 +step>=.01&&+step<=.1,'node scripts/play/arrival-watch.mjs output-directory cut|oxygen|jade|west [queue|wait|peace] [tick]');
const [from,kind,destination]=passages[side];
mkdirSync(dir,{recursive:true});
const {run}=game(),tick=code=>run(code,120000);
tick(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('watch');
 arrive('${from}');
 p.rep['${kind==='gate'?'Bounty Hunters Guild':'Outcasts'}']=${choice==='peace'?20:-90};
 const mouth=world.find(e=>e.kind==='${kind}'&&e.destination==='Tau-29');
 flight.pos=V.add(mouth.pos,[0,0,10]);transitStart(mouth);
 while(transit&&transit.passagePhase!=='in')updateTransit(transit.duration-transit.age);
 updateTransit(1.65);
 const report=()=>watchReport(passageObservation(transit.e));
 const state=()=>JSON.stringify([p.system,transit.e.name,transit.age,report(),transit.arrivalOrder?.target.name]);
 const dt=${+step},collision=resolveHullImpact;
 let elapsed=0,impacts=0,lowHull=p.hull,lowShield=p.shield,approachSave;
 resolveHullImpact=(...args)=>{impacts++;return collision(...args)};
 function fly(){
  for(let i=0;i*dt<10;i++){
   if(mode!=='flight'&&mode!=='approach')break;
   elapsed+=dt;gameClock+=dt;
   if(mode==='flight')updateFlight(dt);else approachFrame(dt);
   if(mode==='flight'&&!transit&&!approachSave&&flight.autoMode==='dock'){
    const target=getE(flight.auto);
    if(target?.kind==='station'&&dist(flight.pos,berthFrame(target).mouth)<1100){
     save();approachSave=localStorage.getItem(slotKey(p.slot));
    }
   }
   lowHull=Math.min(lowHull,p.hull);lowShield=Math.min(lowShield,p.shield);
  }
  return JSON.stringify({elapsed:+elapsed.toFixed(2),mode,port:p.port,lowHull,lowShield,impacts});
 }`);
function writePilot(label,record){
 writeFileSync(join(dir,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(record)}),{flag:'wx'});
}
function checkpoint(label){
 const before=tick('state()');
 console.log(label,before);
 writePilot(label,tick('save();localStorage.getItem(slotKey(p.slot))'));
 tick("doAction('slot:'+p.slot)");
 assert.equal(tick('state()'),before);
}
assert.equal(tick('transit?.passagePhase'),'in');
checkpoint('receiving');
if(choice==='queue'){
 const panel=tick("openPage('map');ui.innerHTML.match(/<section class=\"arrival-watch\">.*?<\\/section>/)?.[0]");
 const action=panel?.match(/data-action="(lanedock:\d+)"/)?.[1];
 assert.ok(action,panel);
 tick('doAction('+JSON.stringify(action)+')');
 assert.equal(tick('transit.arrivalOrder?.target.name'),destination);
 checkpoint('queued');
}else if(choice==='peace')assert.equal(tick('arrivalWatchPanel()'),'');
else assert.ok(tick('arrivalWatchCount(report())>0'));
let result;
for(let i=0;i<(choice==='queue'?20:3);i++){
 result=JSON.parse(tick('fly()'));
 if(!['flight','approach'].includes(result.mode))break;
}
console.log(side,choice,result);
if(choice==='queue'){
 assert.equal(result.mode,'station');
 assert.equal(result.port,destination);
 assert.equal(result.impacts,0);
 if(tick('!!approachSave'))writePilot('approach',tick('approachSave'));
 writePilot('docked',tick('save();localStorage.getItem(slotKey(p.slot))'));
}
