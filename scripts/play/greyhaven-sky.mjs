// Fly from the same chart entry for each observation. Let the ship coast
// to a stop after Go To releases, then check the helm saved at that point.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';

const folder=process.argv[2];
if(folder)mkdirSync(folder,{recursive:true});
for(const name of ['Ashwick','Skep','Bobbin','Leeds']){
 const {run}=game(),tick=code=>run(code,180000);
 tick(`Math.random=seeded('The last whistle');
  mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('Leeds');
  const body=laneRoutePort('${name}'),landing=body.name==='Leeds';
  if(!plotLocalCourse(body,landing))throw Error(body.name);
  const hit=resolveHullImpact;
  let impacts=0,heat=0,closest=Infinity;
  resolveHullImpact=(...args)=>{impacts++;return hit(...args)};
  for(let i=0;i<6800;i++){
   gameClock+=.05;
   if(mode==='flight')updateFlight(.05);
   else if(mode==='approach')approachFrame(.05);
   else break;
   for(const z of hazardZones)if(z.star)closest=Math.min(closest,dist(z.pos,flight.pos)-z.r);
   if(environment.stellarDamage)heat++;
   if(!landing&&!flight.auto&&!transit&&flight.speed<1)break;
  }`);
 console.log(name,tick('JSON.stringify({mode,seconds:simTime,hull:p.hull,heat,impacts,closest,speed:flight.speed})'));
 assert.ok(tick('!impacts&&!heat&&closest>0&&p.hull===100'));
 assert.ok(tick("landing?mode==='station'&&p.port==='Leeds':!flight.auto&&!transit&&flight.speed<1&&dist(body.pos,flight.pos)<body.avoidRadius+1500"));
 const save=tick("save();localStorage.getItem(slotKey(p.slot))");
 if(folder)writeFileSync(join(folder,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(save)})+'\n',{flag:'wx'});
 tick("doAction('slot:'+p.slot)");
 assert.ok(tick("chartedGreyhavenSky()&&(landing?p.port==='Leeds':!p.port&&dist(body.pos,flight.pos)>body.avoidRadius)"));
}
