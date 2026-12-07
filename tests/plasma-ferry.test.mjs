import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function atDeck(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};openPortVista=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName});
 stationFerry(p.system);spawnLocal();stationPage('bar');
 while(!p.mission)lairAction(lairLine('offer')==='offer'?'sign':'next');
 while(p.system!=='Omicron Beta')lairAction('next');
 const ferry=()=>laneRoutePort(ferryName),frame=()=>berthFrame(ferry());
 const note=()=>p.notebook?.[JSON.stringify(['station',['Omicron Beta',ferryName]])];
 const tick=dt=>{updateRadio(dt);updateLairFlight(dt)};`);
 return run;
}

test('the signed lair sortie launches through its carrier well at the original facing and resumes in the opening hatch',()=>{
 const run=atDeck();
 assert.ok(run("p.port===ferryName&&p.system==='Omicron Beta'&&ferry().recoveryFerry&&cedarBatteryMounts(ferry()).length===8"));
 assert.ok(run('dist(V.basis(ferry().yaw)[2],[-40/41,0,-9/41])<1e-10&&dist(cellDrop(),ferry().pos)<.001&&vesselHullMesh(ferry())===Models.recoveryFerry()'));
 run("stationPage('concourse');doAction('launch');const begin=dist(flight.pos,frame().inside);flight.sequence.t=.63;worldClock+=.63;approachPose(flight.sequence,.63/flight.sequence.duration);const door=shutterOpening(ferry()),point=flight.pos.slice();save();startPilot('classic');");
 assert.ok(run("mode==='approach'&&flight.sequence.kind==='launch'&&flight.sequence.port===ferry()&&begin<.001&&door>.4&&door<.6&&shutterOpening(ferry())===door&&dist(point,flight.pos)<.001"));
 run("finishApproach();const away=frame().axis;");
 assert.ok(run("mode==='flight'&&dist(flight.pos,frame().exit)<.001&&V.dot(away,flight.direction[2])>.999&&dist(flight.pos,cellDrop())>100"));
 run("focusId=ferry().id;keyFlight('F3',{})");
 assert.ok(run("mode==='flight'&&!flight.sequence&&p.port===null&&lairState().phase==='start'"));
});

test('a damaged physical turret stays missing after Continue, scanning and the post-cloak notebook remember the last fit',()=>{
 const run=atDeck();
 run(`doAction('launch');finishApproach();const m=tidalCarrierLayout.mounts[1];
 const seat=tidalGunPose(ferry(),m),from=V.add(seat.center,V.mul(seat.base[1],30)),axis=V.mul(seat.base[1],-1);
 const impact=weaponRayContact(from,axis,ferry(),70);
 if(impact?.mount?.key!==m.key)throw Error('Round missed turret '+impact?.mount?.key);
 hitNpcFitting(ferry(),impact.mount,npcFittingStrength(m)+1,V.add(from,V.mul(axis,impact.distance)),true);
 focusId=ferry().id;scanShip(ferry());const partial=note()?.ferryCases?.[m.key];save();startPilot('classic');
 const report=lairState().plasmaWatch;for(let i=0;i<2000&&report.foldAt==null;i++)tick(.1);
 tick(1);const frac=ferryCloakPlane(ferry()).fraction;save();startPilot('classic');
 const working=cedarBatteryMounts(ferry()).length,restoredFrac=ferryCloakPlane(ferry()).fraction;
 for(let i=0;i<60&&!p.mission.ferryClear;i++)tick(.1);
 save();startPilot('classic');const layers=[];const model=notebookModel(note(),{mesh:key=>layers.push(key)});model.extra();
 const written=notebookNote(note());`);
 assert.ok(run("partial===0&&working===7&&frac>0&&frac<1&&frac===restoredFrac"));
 assert.ok(run("!ferry()&&p.mission.ferryClear&&note().plasmaDeparture&&written.includes('7 working')&&p.campaignPorts.filter(q=>q.name===ferryName).map(q=>q.system).join()==='Omicron Minor'"));
 assert.ok(run("model.mesh===Models.recoveryFerry()&&layers.filter(key=>key.startsWith('recovery ferry foundation')).length===7"));
});

test('an earlier airborne save next to the old launch route finishes that visit safely',()=>{
 const run=atDeck();
 run(`doAction('launch');finishApproach();delete p.mission.plasmaDeck;
 const oldBasis=V.basis(tidehavenBearing([.75,0,.6,0]).yaw),newBasis=V.basis(tidehavenBearing(plasmaFerryQuaternion).yaw);
 const oldPos=mountToWorld([48,-22,-207],cellDrop(),oldBasis,1);
 const outsideNew=localWeaponAxis(V.sub(oldPos,cellDrop()),newBasis)[0];
 flight.pos=oldPos.slice();save();startPilot('classic');const kept=p.mission.plasmaDeck==='stern'&&!ferry().recoveryFerry&&dist(flight.pos,oldPos)<.001;
 save();startPilot('classic');const twice=p.mission.plasmaDeck==='stern'&&!ferry().recoveryFerry;
 delete p.mission.plasmaDeck;flight.pos=V.add(cellDrop(),[0,500,0]);save();startPilot('classic');
 const upgraded=p.mission.plasmaDeck==='ventral'&&ferry().recoveryFerry;
 delete p.mission.lairChart;spawnLocal();const oldUncharted=!ferry().recoveryFerry;`);
 assert.ok(run('outsideNew>64&&kept&&twice&&upgraded&&oldUncharted'));
});
