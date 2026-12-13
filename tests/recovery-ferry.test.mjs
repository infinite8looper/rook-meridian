import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};openPortVista=()=>{};p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,
  prisonSurvey:1,hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,downriverBoats:{escaped:[],lost:[]}});
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,prisonWing:{kade:{},ward:{}},ferryOrigin:'Texas'};
 spawnLocal();enterFlight();flight.pos=slateSurveyPoint(...recoveryMouthFix);
 const tick=()=>{worldClock+=.1;updateRadio(.1);updateRescueFlight(.1)};tick();
 for(let i=0;i<2000&&expeditionState().phase!=='berth';i++)tick();
 const ferry=()=>laneRoutePort(ferryName),bay=()=>berthFrame(ferry()),point=(v)=>mountToWorld(v,ferry().pos,V.basis(ferry().yaw,ferry().pitch,ferry().roll),1);
 if(!ferry()?.recoveryFerry)throw Error('Missing returning carrier');
 `);
 return run;
}

test('successive rounds skip remote recovery hulls and still make the same first contact',()=>{
 const run=setup();
 run(`const port=ferry(),cap=expeditionShip('helmstead'),gate=world.find(e=>e.kind==='gate');
 const targets=[port,cap,gate],shot={who:'player'};
 const trace=e=>{
  const from=V.add(e.pos,[0,0,-600]),to=V.add(e.pos,[0,0,600]);
  const h=projectileImpact(shot,from,to);
  return [h?.entity.id,h?.fraction];
 };
 const expected=targets.map(trace);
 const precise=weaponRayContact;let visits=0;
 weaponRayContact=(from,axis,e,...args)=>{if(targets.includes(e))visits++;return precise(from,axis,e,...args)};
 volleyBounds=new Map();
 const far=()=>projectileImpact(shot,[1e6,1e6,1e6],[1e6,1e6,1e6+10]);
 far();far();`);
 assert.equal(run('visits'),3);
 assert.ok(run('expected[0][0]===port.id&&expected[1][0]===cap.id'));
 assert.ok(run('JSON.stringify(expected)===JSON.stringify(targets.map(trace))'));
});

test('Night Ferry shutters stow on six tracks per side with room for the lamps and roller plates',()=>{
 const run=setup();
 run(`const port=ferry(),b=bay(),leaves=[];
 reserveShutters(port,60);worldClock+=shutterTravelTime;
 recoveryFerryShutters(port,b,(mesh,pos,basis)=>{
  const {lo,hi}=contactTree(mesh),[x,,z]=localWeaponAxis(V.sub(pos,b.mouth),b.basis);
  leaves.push({mesh,x,min:z+lo[2],max:z+hi[2],inward:V.dot(basis[0],b.basis[0])*x>0});
 });`);
 assert.equal(run('leaves.length'),12);
 assert.equal(run('new Set(leaves.map(l=>l.mesh.doorKey)).size'),6);
 assert.ok(run('leaves.every(l=>Math.abs(l.x)>18.79&&l.inward)'));
 assert.ok(run('leaves.every((l,i)=>i%6===0||l.max<leaves[i-1].min)'));
 assert.ok(run('leaves.slice(0,6).every((l,i)=>l.mesh===leaves[i+6].mesh)'));
});

test('recovery carrier matches its measured compound and both sides of its operating hatch',()=>{
 const run=setup();
 const report=JSON.parse(run(`JSON.stringify((()=>{
 const port=ferry(),b=bay(),hull=contactTree(vesselHullMesh(port));
 const ray=(off,a,dir,limit)=>berthSurface(port,mountToWorld(off,a,b.basis,1),dir,limit)?.distance??null;
 const down=b.axis,up=V.mul(down,-1);
 const closedOut=ray([0,0,0],b.exit,up,80),closedIn=ray([0,0,0],b.inside,down,60);
 reserveShutters(port,60);worldClock+=shutterTravelTime+.01;
 const openings=[];
 for(const x of [-9,0,9])for(const y of [-8,0,8])openings.push(ray([x,y,0],b.exit,up,dist(b.inside,b.exit)+2));
 const craft={...flight,pos:b.inside,direction:[V.mul(b.basis[0],-1),b.basis[1],up]};
 const sweep=fittedPilotSweep(b.exit,b.inside,craft),blocked=berthPilotContact(port,b.exit,b.inside,dist(b.exit,b.inside),sweep);
 const inner=ray([0,0,0],b.inside,down,180),wall=ray([0,0,0],b.inside,b.basis[0],30);
 observeContact(port,'Visual identification');const note=p.notebook[JSON.stringify(['station',[p.system,port.name]])];
 const layers=[];const book=notebookModel(note,{mesh:key=>layers.push(key)});book.extra();
 return {lo:hull.lo,hi:hull.hi,closedOut,closedIn,openings,inner,wall,blocked:!!blocked,note:note.recoveryFerry,
  headingDot:V.dot(V.basis(port.yaw,port.pitch,port.roll)[2],V.unit(V.sub(slateSurveyPoint(64810-119/169,235,18400-120/169),frostlineRecovery()))),
  hatch:layers.includes('recovery-ferry-bay')&&Array.from({length:6},(_,i)=>layers.filter(key=>key==='recovery-ferry-door-'+i).length).every(n=>n===2),book:book.mesh===vesselHullMesh(port),
 local:[b.inside,b.entry,b.exit].map(pos=>localWeaponAxis(V.sub(pos,port.pos),V.basis(port.yaw,port.pitch,port.roll)))};
 })())`));
 const close=(v,w)=>assert.ok(Math.abs(v-w)<.015,`${v} expected ${w}`);
 [[-35.274,-47.814,-232.574],[34.757,53.602,194.004]].forEach((v,i)=>v.forEach((n,j)=>close([report.lo,report.hi][i][j],n)));
 [[.006,-10.709,63.299],[.006,-61.464,63.170],[.006,-91.309,63.196]].forEach((v,i)=>v.forEach((n,j)=>close(report.local[i][j],n)));
 assert.ok(report.closedOut>40&&report.closedOut<53&&report.closedIn>28&&report.closedIn<40);
 assert.ok(report.openings.every(hit=>hit===null));assert.equal(report.inner,null);
 assert.ok(report.wall>14&&report.wall<17);assert.ok(report.note&&report.book&&report.hatch);assert.ok(report.headingDot>1-1e-9);assert.equal(report.blocked,false);
});

test('F3 uses both ventral lights and preserves the physical shutter and pilot through Continue',()=>{
 const run=setup();
 run(`const b=bay();Object.assign(flight,{view:'cockpit',pos:mountToWorld([11,-6,8],b.exit,b.basis,1),vel:[0,0,0]});
 focusId=ferry().id;keyFlight('F3',{});
 if(!flight.sequence)throw Error('Denied clearance');
 const original=flight.sequence;const route=original.berthRoute;
 const t=route.brake+route.hold+route.outerLeg.duration+route.final.duration;
 const edge=dist(dockingRoutePose(route,t).pos,b.entry),end=dist(dockingRoutePose(route,route.duration).pos,b.inside);
 const attitude=dockingAttitude(route,route.duration,original.yaw,original.pitch,original.roll);
 const clearance=V.dot(attitude.basis[2],V.mul(b.axis,-1));
 original.t=.75;worldClock+=.75;approachPose(original,original.t/original.duration);
 const last=flight.pos.slice(),opening=shutterOpening(ferry());save();startPilot('classic');
 `);
 assert.ok(run("mode==='approach'&&flight.sequence.port===ferry()&&Math.abs(shutterOpening(ferry())-opening)<1e-8&&dist(last,flight.pos)<.001&&flight.sequence.t===.75"));
 assert.ok(run('edge<.0001&&end<.0001&&clearance>.9999'));
 run(`finishApproach();`);
 assert.ok(run("p.port===ferryName&&step().rescueRoom==='report'"));
 run(`save();startPilot('classic')`);
 assert.ok(run("p.port===ferryName&&ferry().recoveryFerry&&dist(bay().inside,point(recoveryFerryDock.inside))<.001"));
});

test('a prior recovery save beside the stern retains that visit and another mission gets the legacy hull',()=>{
 const run=setup();
 run(`const record=p.campaignPorts.find(q=>q.system===p.system&&q.name===ferryName);
 const s=p.mission.expeditionState.prisonReturn;delete s.ferryDeck;delete record.recoveryFerry;
 flight.pos=point([0,-19,-77]);const prior=flight.pos.slice();save();startPilot('classic');
 const restored=p.mission.expeditionState.prisonReturn,stern=bay();
 const old=!ferry().recoveryFerry&&restored.ferryDeck==='stern'&&stern.key==='carrier-hangar'&&dist(prior,flight.pos)<.001;
 delete restored.ferryDeck;delete p.campaignPorts.find(q=>q.system===p.system&&q.name===ferryName).recoveryFerry;
 const q=[.85,0,.35,0],bearing=surveyFormation([64810,235,18400],q.map(v=>v/Math.hypot(...q))).yaw;
 const before=V.basis(ferry().yaw),after=V.basis(bearing);
 const edge=[-48,48].map(x=>mountToWorld([x,-22,-207],ferry().pos,after,1)).find(pos=>Math.abs(localWeaponAxis(V.sub(pos,ferry().pos),before)[0])>60);
 flight.pos=edge.slice();save();startPilot('classic');
 const huggedNewHull=!ferry().recoveryFerry&&dist(flight.pos,edge)<.001;
 delete p.mission.expeditionState.prisonReturn.ferryDeck;delete p.campaignPorts.find(q=>q.system===p.system&&q.name===ferryName).recoveryFerry;
 flight.pos=point([0,-800,-77]);save();startPilot('classic');
 const clear=ferry().recoveryFerry&&expeditionState().prisonReturn.ferryDeck==='ventral';
 const elsewhere={...ferry(),recoveryFerry:false,scale:43,r:88};`);
 assert.ok(run("old&&huggedNewHull&&clear&&berthFrame(elsewhere).key==='carrier-hangar'"));
});

test('crossing and return carriers keep their own fitted gun foundations in one renderer cache',()=>{
 const run=setup();
 const result=JSON.parse(run(`JSON.stringify((()=>{
 const returned=ferry(),old={...returned,recoveryFerry:false,scale:43,r:88,pos:[0,0,0],yaw:0,pitch:0,roll:0,tidalGuns:true};
 const cache=new Map(),seen=[];let mount,actor;
 const r={fitting:m=>{mount=m},mesh:(key,build)=>{
  const fresh=build(),fromCache=cache.get(key)||fresh;
  cache.set(key,fromCache);
  if(mount&&fresh===tidalFoundation(actor,mount).model)seen.push({key,correct:fromCache===fresh});
 }};
 actor=old;visitTidalGuns(old,r);const legacy=seen.splice(0);
 actor=returned;visitTidalGuns(returned,r);const rebuilt=seen.splice(0);
 actor=old;visitTidalGuns(old,r);const back=seen.splice(0);
 const oldFrame=berthFrame(old),oldRoute=dockingRoute(old,{...flight,pos:oldFrame.exit,vel:[0,0,0]});
 return {legacy,rebuilt,back,approach:dist(dockingRoutePose(oldRoute,oldRoute.duration).pos,oldFrame.inside),legacyBerth:oldFrame.key};
 })())`));
 assert.equal(result.legacyBerth,'carrier-hangar');assert.ok(result.approach<.001);
 for(const pass of [result.legacy,result.rebuilt,result.back]){assert.equal(pass.length,8);assert.ok(pass.every(m=>m.correct))}
 assert.equal(new Set([...result.legacy,...result.rebuilt].map(m=>m.key)).size,16);
});

test('the physical stem stays deep, and a ray passes under and between the four dorsal frames',()=>{
 const {run}=game({startFree:false});
 const data=JSON.parse(run(`const m=Models.recoveryFerry();
 const hit=(point,axis)=>meshContact(m,point,axis,200)?.distance??null;
 const height=(x,z)=>100-hit([x,100,z],[0,-1,0]);
 const stem=[148,177,190,192].map(z=>[height(0,z),hit([0,-100,z],[0,1,0])-100,50-hit([50,-9,z],[-1,0,0])]);
 const openings=[-30.30,-20.25,-10.36,-.18].map(z=>[height(0,z),hit([0,38,z],[0,1,0])]);
 const between=hit([0,38,-15],[0,1,0]),foreAndAft=meshContact(m,[0,41,4],[0,0,-1],38)??null;
 JSON.stringify({stem,openings,between,foreAndAft,fittedRib:height(8,12)-height(6,12),material:m.surfaceAtlas,
 mappedFaces:m.uv.filter(Number.isFinite).length/6})`));
 const close=(a,b,tolerance)=>assert.ok(Math.abs(a-b)<tolerance,`${a} expected ${b} ± ${tolerance}`);
 [[26.19,-45.22,14.1],[26.19,-45.22,6.3],[19.24,-35.97,2.5],[12.39,-27.67,1.28]].forEach((levels,i)=>
  levels.forEach((expected,j)=>close(data.stem[i][j],expected,.15)));
 for(const [crown,under] of data.openings){close(crown,53.602,.01);close(under,9.1,.01)}
 assert.equal(data.between,null);assert.equal(data.foreAndAft,null);assert.ok(data.fittedRib>.2);
 assert.equal(data.material,'art/deck-bay-materials.webp');assert.ok(data.mappedFaces>300);
});

test('the forward gun occupies the surveyed spine and shoulder armour clears the seven surrounding gun foundations',()=>{
 const run=setup();
 const found=JSON.parse(run(`JSON.stringify(cedarBatteryMounts(ferry()).map(m=>[m.key,tidalFoundation(ferry(),m).anchor]))`));
 // O2 has the surveyed raised socket. The other anchors retain their local
 // positions from the returning carrier before its bow was revised.
 const prior={o101:[-.039,-47.937,100.237],o201:[.008,26.147,68.958],o301:[.011,-42.570,-121.7],
  o302:[.011,32.57,-125.210],o401:[28.237,-7.429,99.846],o402:[-10.098,-34.795,-5.177],
  o403:[10.044,-34.795,-5.179],o404:[-28.747,-7.429,99.954]};
 assert.equal(found.length,8);
 for(const [id,anchor] of found)assert.ok(Math.hypot(...anchor.map((x,i)=>x-prior[id][i]))<.003,id);
});

test('the returning carrier can traverse and fire through every fitted barrel as the surviving hostile changes bearing',()=>{
 const run=setup();
 const report=JSON.parse(run(`JSON.stringify((()=>{
  const ship=ferry(),s=expeditionState(),r=s.prisonReturn,result=[];
  // Put the last blockade contact at eight successive bearings. The normal
  // M11 encounter picks a live target and fires only after its own scan and aim.
  const cruisers=recoveryCapitals.slice(1).map(([id])=>expeditionShip(id)).filter(e=>e&&r.breaches?.[e.expeditionRole]==null);
  const foe=cruisers[0]||expeditionShip('helmstead');
  for(const other of cruisers.slice(1))other.pos=V.add(ship.pos,[0,10000,0]);
  for(const m of cedarBatteryMounts(ship)){
   const initial=tidalGunPose(ship,m),dir=V.unit(mountToWorld([.20,.65,1],[0,0,0],initial.base,1));
   foe.pos=V.add(initial.center,V.mul(dir,440));foe.vel=[0,0,0];
   let shots=[];
   for(let i=0;i<160&&!shots.length;i++){
    bolts=[];worldClock+=.04;updateFrostlineRecovery(s,.04);
    shots=bolts.filter(b=>b.mount===m.key&&b.victim===foe.id);
   }
   const aimed=tidalGunPose(ship,m);
   result.push([m.key,shots.length,shots.every(b=>aimed.muzzles.some(tip=>dist(tip,b.pos)<1e-6)&&
    V.dot(V.unit(b.vel),V.unit(V.sub(foe.pos,b.pos)))>.9999),ship.cedarGunStates[m.key]?.pitch]);
  }
  return result;
 })())`));
 assert.equal(report.length,8);
 for(const [id,n,aligned,pitch] of report){
  assert.equal(n,id.startsWith('o4')?2:1,id);assert.ok(aligned&&pitch>.1,id);
 }
});
