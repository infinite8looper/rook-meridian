import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Tobin’s front window shares the harbour flight clock and never paints over the rain yard',()=>{
 const {run}=game();
 run(`const visit={plan:{horizon:'art/horizon-industrial.webp',trafficPhase:.35}},cam={},source={};
 let loads=0;
 Art.image=()=>source;
 prepareAtmosphere=(image,profile,seed)=>{
  if(profile!==portAtmospheres.industrial||image!==source||seed!=='Leeds/Leeds')throw Error('wrong harbour');
  loads++;
  // Removing the tug from the base image produces a separate canvas.
  return {base:{}};
 };
 const front=tobinHorizon(cam,visit,0,false);
 const first=cam.atmosphere.surfaceFlight.pos;
 tobinHorizon(cam,visit,2,false);
 const second=cam.atmosphere.surfaceFlight.pos;
 const rear=tobinHorizon(cam,visit,3,true);`);
 assert.equal(run('front'),'art/horizon-industrial.webp');
 assert.equal(run('rear'),'art/greyhaven-rain-sky.webp');
 assert.equal(run('cam.atmosphere'),null);
 assert.equal(run('loads'),1);
 assert.ok(run('dist(first,second)>1'));
 run('tobinHorizon(cam,visit,4,false)');
 assert.equal(run('loads'),1);
 assert.equal(run('dist(cam.atmosphere.surfaceFlight.pos,harborFlightPose(visit.plan,4).pos)'),0);
});
