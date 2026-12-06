import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

// Ew03.ini 1750–1790 and SOLAR_loadouts.ini 5098–5103.
const outposts=[[-12274,-10000,4802,-90],[-9302,-10000,4732,-100],[-7242,-10000,4732,-90]];
test('the three deep Corsair posts carry one scannable case on the measured fragment crown',()=>{
 const {run}=game();run("arrive('Omega-41')");
 const rows=JSON.parse(run(`JSON.stringify(world.filter(e=>e.rift41Lookout).map(e=>{
  flight.pos=V.add(e.pos,[0,90,0]);focusId=e.id;keyFlight('KeyO',{});
  const pose=rockGunPose(e,rockGunMounts[0]),normal=pose.b[1],start=V.add(pose.targetPoint,V.mul(normal,28));
  const hit=weaponRayContact(start,V.mul(normal,-1),e,37);
  const book=Object.values(p.notebook).find(n=>n.name===e.name),meshes=[];
  notebookModel(book,{mesh:(key,make)=>meshes.push(make())}).extra();
  return {pos:e.pos,yaw:e.yaw,owner:e.faction,level:e.pilotLevel,health:e.health,shield:e.shield,
   scan:e.scanReport.weapons.map(w=>w.key),key:hit?.mount?.key,pins:schematicMounts(e).length,
   anchor:V.sub(pose.anchor,e.pos),normal,face:pose.b[2],book:meshes.includes(Landmarks.rockEmplacement('planetFrag',e.rockSerial).skin)};
 }))`));assert.equal(rows.length,3);
 for(const [i,row] of rows.entries()){
  const [x,y,z,degrees]=outposts[i],yaw=degrees*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const rotate=([x,y,z])=>[x*c+z*s,y,-x*s+z*c];
  assert.deepEqual(row.pos,[x-10913,y+50,z-5422]);assert.equal(row.yaw,yaw);assert.equal(row.owner,'Corsairs');assert.equal(row.level,16);
  assert.ok(Math.abs(row.health-2308.23296)<1e-7);assert.equal(row.shield,0);
  assert.deepEqual(row.scan,['t0']);assert.equal(row.key,'t0');assert.equal(row.pins,1);assert.ok(row.book);
  for(const [actual,expected] of [[row.anchor,[-7.784468,3.957385,5.200524]],[row.normal,[-.026171582,.999568343,.013348929]],[row.face,[-.999657452,-.026169250,-.000349438]]])
   assert.ok(Math.hypot(...rotate(expected).map((v,k)=>actual[k]-v))<2e-6);
 }
});
test('a neutral deep-watch crew holds fire, retaliates for a physical gun strike and cannot shoot through its fragment',()=>{
 const {run}=game();run(`arrive('Omega-41');p.rep.Corsairs=0;p.hull=p.shield=3000;
  const post=world.find(e=>e.rift41Lookout===2),caseMount=rockGunMounts[0],pose=rockGunPose(post,caseMount),up=pose.b[1];
  flight.pos=V.add(pose.anchor,V.mul(up,350));flight.speed=flight.throttle=0;flight.vel=[0,0,0];
  const advance=n=>{for(let j=0;j<n;j++)updateFlight(.02)};
  const fired=[],launchRound=launchBolt;launchBolt=(at,v,opts)=>{if(opts.source===post.id)fired.push([simTime,opts.mount,at]);return launchRound(at,v,opts)};
  advance(60);const quiet=fired.length===0&&!isHostile(post);
  const from=V.add(pose.targetPoint,V.mul(up,25)),axis=V.mul(up,-1),impact=projectileImpact({who:'player'},from,V.add(pose.targetPoint,V.mul(axis,3)));
  resolveProjectileContact({who:'player',damage:35,weaponKind:'laser',vel:axis},impact);advance(90);
  const pair=fired.slice(0,2),before=fired.length,angle=-15*Math.PI/180,down=V.add(V.mul(pose.b[2],Math.cos(angle)),V.mul(up,Math.sin(angle)));
  flight.pos=V.add(pose.anchor,V.mul(down,310));flight.vel=[0,0,0];post.batteries=[down];advance(65);
  const masked=fired.length===before,muzzles=defenseBatteryPose(post,0,0,0).muzzles;
  const occluded=muzzles.some(pt=>!shelfCanTrain(post,pt,V.unit(V.sub(flight.pos,pt))));
  focusId=post.id;keyFlight('KeyO',{});doAction('trackgun:'+post.id+':t0');const amount=post.fittingHealth.t0;
  const friend=add('traffic','Corsair patrol',V.add(post.pos,[0,80,0]),{model:0,faction:'Corsairs'});
  const rival=add('traffic','Hessian patrol',V.add(post.pos,[0,110,0]),{model:0,faction:'Red Hessians'});
  const opponent=regionalLookoutOpponent(post)===rival;friend.dead=rival.dead=true;
  const third=world.find(e=>e.rift41Lookout===3);hurt(third,99999,0,'laser',true);save();startPilot('free');
  const reload=world.find(e=>e.rift41Lookout===2);
  const persisted=reload.retaliating&&reload.trackedGun==='t0'&&reload.fittingHealth.t0===amount&&reload.scanned&&p.rift41Lookouts[3].down;
  const capacity=npcFittingStrength(caseMount);hitNpcFitting(reload,caseMount,capacity,rockGunPose(reload,caseMount).targetPoint,true);
  const deadCase=reload.fittingHealth.t0===0&&schematicMounts(reload)[0]?.integrity===0&&npcWeaponMounts(reload).length===0;
  launchBolt=launchRound;save();arrive('Omega-11');arrive('Omega-41');
  const remaining=world.filter(e=>e.rift41Lookout),noneOther=remaining.length===2&&remaining.find(e=>e.rift41Lookout===2)?.fittingHealth?.t0===0&&remaining.some(e=>e.rift41Lookout===1&&!e.retaliating);
 `);
 for(const condition of ['quiet','opponent','impact.mount.key==="t0"','Math.abs(amount-3426.4)<1e-8','pair.length===2&&pair[0][0]===pair[1][0]&&pair.every(o=>o[1]==="t0")','masked&&occluded','persisted','deadCase','noneOther'])assert.ok(run(condition),condition);
});
test('an existing Rift-41 flight keeps its original chart until a surveyed return',()=>{
 const {run}=game();
 run(`p=newPilot('free');p.system='Omega-41';p.outerWreckSurveys={'Omega-41':true};p.port=null;p.loc={pos:[465,70,310]};spawnLocal(true);
  const count=()=>world.filter(e=>e.rift41Lookout).length,old=count();save();startPilot('free');const restored=count();
  arrive('Omega-11');arrive('Omega-41');const surveyed=count();save();startPilot('free');`);
 assert.ok(run('old===0&&restored===0&&surveyed===3&&count()===3'));
});
