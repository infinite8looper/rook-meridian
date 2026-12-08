import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Crete keeps its docking ring and 42 km globe while all four previously enclosed original sites can take flights',()=>{
 const {run}=game();
 run(`p=newPilot('free');delete p.planetRingSurvey;p.system='Omicron Gamma';p.port='Crete';spawnLocal();
 const body=()=>laneRoutePort('Crete'),ring=berthFrame(body()),survey=dispatchObjectiveSites(p.system);
 const source=berthFrame(ordinaryPrimaryOrbit);
 const former=survey.filter(s=>/^zone_hi02_destroy_vignette_[1-4]$/i.test(s.id));
 const clear=former.every(s=>dist(chartJumpHolePoint(s.pos),body().pos)>body().r+1500&&dist(terminalSiteFix(s,p.system),s.pos)<.001);
 p.rep.Corsairs=60;const offered=new Set();
 for(p.dispatchVisit=0;p.dispatchVisit<100&&offered.size<4;p.dispatchVisit++){
  for(const job of terminalJobs())if(former.some(site=>site.id===job.terminalZone.id))offered.add(job.terminalZone.id);
 }
 const globe=body().pos.slice();p.system='Omicron Theta';
 const remote=terminalSiteBodies('Omicron Gamma').find(b=>b.r===42000);`);
 assert.ok(run('former.length===4&&clear&&offered.size===4'));
 assert.ok(run('dist(ring.mouth,source.mouth)<1e-7&&dist(ring.axis,source.axis)<1e-7&&Math.abs(dist(globe,ring.mouth)-42080)<1e-7'));
 assert.ok(run('dist(remote.pos,globe)<1e-7'));
});

test('an airborne pilot retains the previous orbit on Continue and adopts the new chart when returning independently',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('free');delete p.gammaOrbitSurvey;delete p.planetRingSurvey;p.system='Omicron Gamma';p.port=null;spawnLocal();enterFlight();
 const oldBody=laneRoutePort('Crete'),old=oldBody.pos.slice(),oldRing=berthFrame(oldBody).mouth.slice();
 flight.pos=V.add(oldRing,[0,250,0]);const pose=flight.pos.slice();save();startPilot('free');
 const retained=!p.gammaOrbitSurvey&&dist(laneRoutePort('Crete').pos,old)<.001&&dist(flight.pos,pose)<.001;
 arrive('Omicron Theta');arrive('Omicron Gamma');const moved=laneRoutePort('Crete');`);
 assert.ok(run('retained&&p.gammaOrbitSurvey&&moved.r===42000&&dist(moved.pos,old)>10000&&dist(berthFrame(moved).mouth,oldRing)<1e-7'));
});
