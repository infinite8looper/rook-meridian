import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function docked(){
 const r=game().run;
 r("p=newPilot('free');p.system='Stuttgart';p.port='Freiburg Station';spawnLocal()");
 return r;
}

test('Copperfield keeps both source ring positions and headings, four station fixes, both moons and 48 clear relays',()=>{
 const r=docked();
 r(`const ring1=laneRoutePort('Stuttgart'),ring2=laneRoutePort('Baden-Baden');
 const point=(x,z)=>[x+41203,50,z+37199];
 const ringFits=(body,x,z,yaw,radius)=>{
  const b=berthFrame(body),localSun=V.unit(V.sub(copperfieldSun.pos,b.mouth)),normal=V.unit(V.sub(b.mouth,body.pos));
  return body.r===radius&&dist(b.ringCenter,point(x,z))<1e-6&&dist(b.axis,V.basis(yaw*Math.PI/180)[2])<1e-7&&
   V.dot(localSun,normal)>.45&&dist(body.pos,b.inside)>body.r+60;
 };
 const planets=world.filter(e=>e.kind==='planet'),relays=world.filter(e=>e.kind==='lane'),routes=new Set(relays.map(r=>r.laneRoute));
 const clear=planets.every(b=>world.filter(e=>e!==b&&['planet','lane','station','gate','hole','rock','wreck'].includes(e.kind)).every(e=>dist(b.pos,e.pos)>b.r+e.r));
 const clearPaths=copperfieldLanes.every(l=>l.rings.slice(1).every(([x,z],i)=>planets.every(b=>segmentGap(point(...l.rings[i]),point(x,z),b.pos)>b.r+160)));`);
 assert.ok(r("ringFits(ring1,20991,-40651,7,39000)&&ringFits(ring2,31336,44753,-115,26000)"));
 assert.ok(r("planets.length===4&&clear&&clearPaths&&relays.length===48&&routes.size===5"));
 assert.ok(r(`[['Freiburg Station',-41377,-36579],['Ulm Border Station',-90448,-12679],['Konstanz Border Station',-32562,87865],['Darmstadt Depot',60215,-16859],
 ['Rimeglass',-40278,-40000],['Lampwick',27367,-35501]].every(([n,x,z])=>dist(laneRoutePort(n).pos,point(x,z))<1e-7)`));
 assert.ok(r("dist(laneRoutePort('Rimeglass').pos,laneRoutePort('Freiburg Station').pos)>3000&&!hasFixedBerth(laneRoutePort('Lampwick'))"));
});

test('an old airborne pilot and a signed contract retain their local routes until a clean visit',()=>{
 const r=game().run;
 r(`p=newPilot('free');p.system='Stuttgart';p.port=null;p.outerWreckSurveys={Stuttgart:true};p.loc={pos:[30,100,-300]};
 spawnLocal(true);const old=!p.copperfieldSurvey&&laneRoutePort('Stuttgart').r===198&&dist(flight.pos,p.loc.pos)===0;
 p.port='Freiburg Station';p.mission={source:'job',system:p.system,step:0,def:{steps:[{kind:'scan'}]}};spawnLocal(true);
 const signed=!p.copperfieldSurvey&&laneRoutePort('Baden-Baden').r===1140;
 p.mission=null;spawnLocal(true);`);
 assert.ok(r("old&&signed&&p.copperfieldSurvey&&laneRoutePort('Baden-Baden').r===26000"));
});

test('freight and survey sites remain clear of both globes and the moons',()=>{
 const r=docked();
 assert.ok(r(`(()=>{
  const worlds=world.filter(e=>e.kind==='planet'),clear=(pos,limit)=>worlds.every(b=>dist(b.pos,pos)-b.r>=limit-.001);
  for(const [id,pos,radius] of dispatchObjectiveRows.Stuttgart){
   const zone={id,pos,radius},fix=terminalSiteFix(zone,'Stuttgart');
   if(fix&&(!clear(copperfieldPoint(fix),1500)||dist(fix,pos)>radius+.001))return false;
  }
  for(const port of ['Baden-Baden','Stuttgart','Darmstadt Depot']){
   for(let seed=0;seed<12;seed++){
    const survey=fieldSurveyLayout({def:{fieldSeed:seed,steps:[{targetName:port}]}});
    if(![...Object.values(survey.sites),...contractFlightSites(port,seed,3)].every(pos=>clear(pos,1300)))return false;
   }
  }
  return true;
 })()`));
});

test('Continue restores a pilot inside the physical resort lane and keeps the destination through release',()=>{
 const r=docked();
 r(`p.port=null;enterFlight();const entry=gridRing(['Stuttgart → Baden-Baden',0]),axis=V.unit(V.sub(getE(entry.mate).pos,entry.pos));
 flight.pos=V.sub(entry.pos,V.mul(axis,80));flight.vel=V.mul(axis,70);
 flight.localCourse={destination:laneRoutePort('Baden-Baden').id,used:[],itinerary:[entry.id],nextLane:entry.id};
 transitStart(entry);updateTransit(4);focusId=laneRoutePort('Lampwick').id;const before=JSON.stringify([flight.pos,flight.vel,transit.age,transit.duration]);
 save();startPilot('free');const held=JSON.stringify([flight.pos,flight.vel,transit?.age,transit?.duration]);
 const sameCourse=target()?.name==='Lampwick'&&transit.e.laneRoute==='Stuttgart → Baden-Baden'&&getE(flight.localCourse.destination).name==='Baden-Baden';
 updateTransit(transit.duration);save();const released=p.copperfieldFlight?.ride==null;`);
 assert.ok(r('before===held&&sameCourse&&released'));
});

test('a flyby of the far hemisphere reveals each globe and its field note at the local optical range',()=>{
 const r=docked();
 const results=JSON.parse(r(`p.port=null;enterFlight();p.notebook={};environment.sensorRange=420;
 JSON.stringify([...copperfieldWorlds,...copperfieldSatellites].map(def=>{
  const body=laneRoutePort(def.name),key=JSON.stringify(['planet',[p.system,body.name]]);
  const outward=body.landingRing?V.unit(V.sub(body.pos,body.landingRing)):[0,1,0];
  const look=height=>{flight.pos=V.add(body.pos,V.mul(outward,body.r+height));worldClock+=2;updateNotebookSightings()};
  delete p.notebook[key];look(421);const beyond=!p.notebook[key];look(419);const e=p.notebook[key];
  const view=e&&notebookModel(e,{sphere:sphereMesh(12,8)});
  return [beyond,e?.source,e&&notebookNote(e)===def.note,view?.texture===planetSurfacePath(body,p.system)];
 }))`));
 for(const row of results)assert.deepEqual(row,[true,'Visual identification',true,true]);
});
