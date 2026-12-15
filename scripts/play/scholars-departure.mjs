// Launch after the university interview and reload on both sides of the hail.
import {game} from './seed-chapter.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const out=process.argv[2];
if(out)mkdirSync(out,{recursive:true});
const {run}=game(),tick=s=>run(s,180000);
tick(`Math.random=seeded("Reach launch");mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
 p=newPilot('classic');Object.assign(p,{system:'Cambridge',chapter:4,rank:9,tobinGift:true,kadeCheckedIn:true,port:'Cambridge',storyWork:{chapter:4,earned:true}});
 spawnLocal();stationPage('bar');
 const cue=()=>expeditionLines('pub')[p.mission.quillLine||0];
 for(let i=0;i<80&&expeditionRoom()==='pub';i++)expeditionRoomAction(cue()==='offer'?'join':cue()==='empty'?'paper':'next');
 let t=0,dt=1/20,clearance=Infinity;
 const state=()=>JSON.stringify([t.toFixed(1),mode,p.system,p.port,expeditionLeg(),expeditionState()?.route,expeditionObjective()?.name,expeditionState()?.departure?.cleared,flight.pos.map(Math.round),flight.auto!=null?flight.autoMode:null,!!transit,!!warp,flight.sequence?.kind,p.hull,expeditionShip('kade')?.pos.map(Math.round)]);
 function drive(n){for(let i=0;i<n;i++){
 gameClock+=dt;t+=dt;
 if(mode==='approach')approachFrame(dt);else if(mode==='flight')updateFlight(dt);else if(mode==='station')updatePortDeparture(dt);else break;
 if(mode==='flight'&&p.system==='Cambridge')for(const z of hazardZones.filter(z=>z.star)){
  for(const pt of [flight.pos,expeditionShip('kade')?.pos])if(pt)clearance=Math.min(clearance,dist(pt,z.pos)-z.r);
 }
 }}
`);
function record(name){
 const before=tick("state()"),save=tick('save();localStorage.getItem(slotKey(p.slot))');
 if(out)writeFileSync(join(out,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(save)})+'\n',{flag:'wx'});
 console.log(name,before);
 tick("startPilot('classic')");
 const after=tick('state()');
 assert.equal(after,before,name+' changed on Continue');
}
function reach(condition,seconds=95){
 assert.ok(tick(`(()=>{for(let i=0;i<${seconds*20};i++){
  if(${condition})return true;
  drive(1);
 }return false})()`),tick("state()"));
}
record('interview');
tick("doAction('launch')");
for(const lane of ['campus','border']){
 reach("mode==='flight'&&!!expeditionObjective()");
 tick("keyFlight('KeyN',{});keyFlight('F3',{})");
 reach('!!transit&&transit.age>8');
 record(lane);
 reach("!transit");
 if(lane==='campus'){tick('drive(80)');record('hail')}
}
reach("!!expeditionObjective()");
record('gate');
tick("keyFlight('KeyN',{});keyFlight('F3',{})");
reach("p.system==='Omega-3'");
console.log('Arrival',tick('state()'),'minimum clearance',tick('clearance'));
assert.ok(tick("clearance>0&&p.hull===100&&expeditionLeg()==='field'"));
