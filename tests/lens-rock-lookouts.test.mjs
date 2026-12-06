import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const placements=[
 [-43030,-35193],[-41688,-33484],[-42997,-32399],
 [-19109,23312],[-18669,21049],[-21107,20393]
];
test('six Galileo defenses retain both factions, measured weapon seats and a separate physical rock model',()=>{
 const {run}=game();
 run(`arrive('Galileo');const posts=world.filter(e=>e.lensLookout),receipt=[];
  for(const e of posts){
   const fort=Landmarks.rockEmplacement(e.rockPlatform,e.rockSerial),pieces=[];
   flight.pos=V.add(e.pos,[0,0,-110]);focusId=e.id;keyFlight('KeyO',{});
   const record=Object.values(p.notebook).find(n=>n.name===e.name),meshes=[];
   notebookModel(record,{mesh:(key,build)=>meshes.push(build())}).extra();
   visitRockEmplacement(e,{mesh:(key,build,at,scale,b,mode,tint,map)=>pieces.push({key,map}),glow(){}},V.basis(),0);
   const cases=rockGunMounts.map(m=>{
    const pose=rockGunPose(e,m),start=V.add(pose.targetPoint,V.mul(pose.b[1],25));
    const hit=weaponRayContact(start,V.mul(pose.b[1],-1),e,30);
    return [V.sub(pose.anchor,e.pos),pose.b[1],hit?.mount?.key];
   });
   receipt.push({position:V.sub(e.pos,[43073,50,34281]),faction:e.faction,grade:e.pilotLevel,health:e.health,shield:e.shield,
    scan:e.scanReport.weapons.length,pins:schematicMounts(e).length,rock:record.rockPlatform,book:meshes.includes(fort.skin),
    material:pieces[0].map,cases});
  }`);
 const rows=JSON.parse(run('JSON.stringify(receipt)'));assert.equal(rows.length,6);
 for(const [i,r] of rows.entries()){
  assert.deepEqual(r.position,[placements[i][0],0,placements[i][1]]);assert.equal(r.faction,i<3?'Lane Hackers':'Liberty Rogues');
  assert.equal(r.grade,9);assert.ok(Math.abs(r.health-657.344)<1e-7);assert.equal(r.shield,0);
  assert.equal(r.scan,2);assert.equal(r.pins,2);assert.equal(r.rock,'rock2');assert.ok(r.book);
  assert.equal(r.material,'art/material-rock.webp');
  for(const [j,[p,normal,key]] of r.cases.entries()){
   const point=j?[-3.277431,-13.325207,5.298275]:[-10.569943,11.208299,-.068456];
   assert.ok(Math.hypot(...point.map((v,k)=>p[k]-v))<1e-7);assert.ok(j?normal[1]===-1:normal[1]>.999);
   assert.equal(key,'t'+j);
  }
 }
});
test('pilot and NPC hostility route through the Galileo mount that can see them; reload keeps damaged and destroyed posts',()=>{
 const {run}=game();
 run(`arrive('Galileo');const getPost=id=>world.find(e=>e.lensLookout===id);let post=getPost(1);
  p.rep['Lane Hackers']=70;p.rep['Liberty Rogues']=0;
  const mount=rockGunMounts[0],pose=rockGunPose(post,mount),up=pose.b[1],axis=V.mul(up,-1);
  flight.pos=V.add(post.pos,V.mul(up,410));flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  const neutral=regionalLookoutOpponent(post)!==flight&&isFriendly(post);
  const friendly=add('traffic','Friendly freighter',V.add(post.pos,V.mul(up,180)),{faction:'Lane Hackers',model:0});
  const foe=add('traffic','Opposing patrol',V.add(post.pos,V.mul(up,190)),{faction:'Liberty Navy',model:0});
  const npc=regionalLookoutOpponent(post)===foe;foe.dead=true;friendly.dead=true;
  const from=V.add(pose.targetPoint,V.mul(up,20));
  const impact=projectileImpact({who:'player'},from,V.add(pose.targetPoint,V.mul(axis,3)));
  resolveProjectileContact({who:'player',weaponKind:'laser',damage:30,vel:axis},impact);
  const attacked=regionalLookoutOpponent(post)===flight;
  const cap=npcFittingStrength(mount),condition=post.fittingHealth.t0,originalHull=post.health;
  const news=[];const emit=launchBolt;
  launchBolt=(at,vel,shot)=>{if(shot.source===post.id)news.push([shot.mount,simTime,...at]);return emit(at,vel,shot)};
  p.hull=3000;p.shield=3000;
  for(let i=0;i<120;i++)updateFlight(.02);
  launchBolt=emit;
  focusId=post.id;keyFlight('KeyO',{});doAction('trackgun:'+post.id+':t0');
  hurt(getPost(4),10000,0,'laser',true);save();startPilot('free');post=getPost(1);
  const restored=post.fittingHealth.t0===condition&&post.health===originalHull&&post.trackedGun==='t0'&&post.scanned&&post.retaliating;
  const receipt=p.lensLookouts[4]?.down;arrive('Colorado');arrive('Galileo');
  const returned=getPost(1)?.fittingHealth?.t0===condition&&!getPost(4)&&!!getPost(5)&&!getPost(5).retaliating;`);
 for(const key of ['neutral','npc','attacked','restored','receipt','returned'])assert.ok(run(key),key);
 assert.ok(run('impact.mount.key==="t0"&&Math.abs(cap-condition-30)<1e-8'));
 assert.ok(run('news.length>=2&&news[0][0]==="t0"&&news[0][1]===news[1][1]'));
});

test('old in-flight and active-contract layouts acquire the six lookouts on the next surveyed arrival',()=>{
 const {run}=game();
 run(`p=newPilot('free');p.system='Galileo';p.port=null;p.loc={pos:[300,0,600]};spawnLocal(true);
  const count=()=>world.filter(e=>e.lensLookout).length,old=count();
  p.mission={source:'job'};p.loc=null;placeOuterWrecks(false,null);const contract=count();
  p.mission=null;arrive('Galileo');const newly=count();save();startPilot('free');`);
 assert.ok(run('old===0&&contract===0&&newly===6&&count()===6'));
});
