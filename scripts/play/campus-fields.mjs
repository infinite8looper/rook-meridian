// Trace actual courses from the system arrival, then exercise the ordinary
// impact and tractor handlers on a rich drifter. No position overrides.
import {game} from './seed-chapter.mjs';
import assert from 'node:assert/strict';
const {run}=game(),tick=code=>run(code,180000);
tick(`Math.random=seeded("Scholars Reach");mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};`);
for(const name of ['Proctor seam','South campus ice','Rift border ice']){
 const result=JSON.parse(tick(`(()=>{
  arrive('Cambridge');
  const f=liveMining.find(e=>e.field===${JSON.stringify(name)}),dest=createWaypoint(f.pos);
  if(!dest||!plotLocalCourse(dest,false))throw Error('No course for '+f.field);
  const step=()=>{gameClock+=.05;updateFlight(.05)};
  for(let i=0;i<4900&&mode==='flight';i++){
   step();
   const rock=world.find(e=>e.miningDrifter===f.field&&!e.dead&&e.ore>0);
   if(!rock||!knownMiningFields().some(q=>q.field===f.field))continue;
   manualFlight(false);flight.throttle=0;
   const before=p.cargo[f.good]||0;
   applyProjectileImpact({who:'player',damage:90,ttl:1,vel:[0,0,100]},{entity:rock,point:rock.pos});
   const drop=world.find(e=>!e.dead&&e.kind==='salvage'&&dist(e.pos,rock.pos)<80&&inTractorRange(e));
   if(!drop)throw Error('Missing ore near '+f.field);
   focusId=drop.id;collect(true);
   for(let t=0;t<80&&(p.cargo[f.good]||0)===before;t++)step();
   return JSON.stringify({field:f.field,seconds:(i+1)/20,good:f.good,received:(p.cargo[f.good]||0)-before});
  }
  throw Error('No drifter at '+f.field);
 })()`));
 console.log(result);
 assert.equal(result.good,name==='Proctor seam'?'Beryllium':'Water');
 assert.ok(result.received>0);
}
