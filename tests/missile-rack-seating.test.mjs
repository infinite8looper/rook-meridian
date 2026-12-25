import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('single and paired guided rails keep a supported foot and a clear projectile corridor on every flyable hull',()=>{
 const {run}=game();
 const report=run(`(()=>{
  const cases=[],bad=[];
  const modes=[[2.25,true,.36,.22,true],...[.9,1.3,3].flatMap(scale=>[true,'starboard'].map(side=>[scale,side,.39,.26,false]))];
  const specs=[U.secondaries.find(s=>s.registry==='Javelin'),U.secondaries.find(s=>s.registry==='Sunslayer')];
  const origin=[11,203,49],bank=V.basis(.72,.31,-.65);
  for(const h of U.ships)for(const [scale,side,size,roundSize,player] of modes)for(const spec of specs){
   const mesh=shipMesh(h.model),rack=portableRackFrame(h.model,origin,bank,scale,side,size,spec,roundSize,player);
   const up=rack.basis[1],forward=rack.basis[2],at=(p,s=1)=>mountToWorld(p,rack.pos,rack.basis,s);
   const contact=(p,aim,reach)=>orientedMeshContact(mesh,origin,bank,scale,p,aim,reach);
   const failures=new Set();
   if(!rack.feet.length||V.dot(forward,bank[2])<.999999||Math.abs(V.dot(rack.basis[0],forward))>1e-8)failures.add('seat');
   for(const foot of rack.feet){
    const center=V.mul(foot.reduce((sum,v)=>V.add(sum,v),[0,0,0]),1/foot.length);
    for(const v of [...foot,center,...foot.map((p,i)=>V.mix(p,foot[(i+1)%foot.length],.5))]){
     const hit=contact(V.add(at(v,size),V.mul(up,.10)),V.mul(up,-1),.101);
     if(!hit||hit.distance>.09105)failures.add('unsupported');
    }
   }
   const round=contactTree(Items.projectile(spec)),slots=player&&spec.kind!=='torpedo'?[[-.115,0],[.115,0],[-.115,rack.rowHeight],[.115,rack.rowHeight]]:[[0,0]];
   for(const [x,y] of slots)for(const dx of [round.lo[0],0,round.hi[0]])for(const dy of [round.lo[1],0,round.hi[1]]){
    const from=at([x+dx*roundSize,y+dy*roundSize,round.lo[2]*roundSize-(player?.85:.72)]);
    if(contact(from,forward,200))failures.add('obstructed');
   }
   if(failures.size)bad.push([h.name,scale,side,spec.registry,[...failures]]);cases.push(1);
  }
  return {count:cases.length,bad};
 })()`,180000);
 assert.equal(report.count,826);
 assert.equal(report.bad.length,0,JSON.stringify(report.bad.slice(0,12)));
});

test('every round clears the launcher itself and stays between guides throughout the feed stroke',()=>{
 const {run}=game();
 const failures=run(`(()=>{
  const blocked=[],mesh=shipMesh(44),socket=fixedSocket(44,0,true,mesh);
  for(const spec of U.secondaries)for(const player of [false,true]){
   const size=player?.36:.39,roundSize=player?.22:.26,stroke=player?.85:.72;
   const fit=fitPortableRack(mesh,socket,2.25,size,spec,roundSize,player);
   const rail=fit.model(),round=Items.projectile(spec),bounds=contactTree(round);
   const slots=fit.rowHeight?[[-.115,0],[.115,0],[-.115,fit.rowHeight],[.115,fit.rowHeight]]:[[0,0]];
   // Project the case, bell and fin vertices along the entire travel path.
   // A hull-clear ray alone misses intrusions from the rack's own metalwork.
   const outline=new Map();
   for(let i=0;i<round.p.length;i+=3){
    const x=round.p[i]*roundSize,y=round.p[i+1]*roundSize;
    outline.set(x+','+y,[x,y]);
   }
   for(const [x,y] of slots){
    const start=(bounds.lo[2]*roundSize-stroke)/size;
    for(const [dx,dy] of outline.values()){
     if(!meshContact(rail,[(x+dx)/size,(y+dy)/size,start],[0,0,1],2-start))continue;
     blocked.push([spec.registry,player,x,y,'contact']);break;
    }
    for(const z of [-stroke,-stroke/2,0]){
     const guide=meshContact(rail,[x/size,y/size,z/size],[Math.sign(x)||1,0,0],bounds.hi[0]*roundSize/size);
     if(!guide)blocked.push([spec.registry,player,x,y,z,'missing runner']);
    }
   }
  }
  return blocked;
 })()`,30000);
 assert.equal(failures.length,0,JSON.stringify(failures.slice(0,8)));
});

test('player and NPC launch from the fitted rails while banked and moving',()=>{
 const {run}=game();
 const report=run(`(()=>{
  world=[];bolts=[];p.port=null;mode='flight';p.ship=U.ships.findIndex(s=>s.name==='Courser');
  const spec=U.secondaries.find(s=>s.registry==='Javelin');p.secondary=U.secondaries.indexOf(spec);p.missiles=4;
  flight.direction=V.basis(.4,-.1,.72);flight.pos=[0,310,0];flight.vel=[8,2,-4];flight.missileCD=0;
  const e=makeEnemy(V.add(flight.pos,V.mul(flight.direction[2],390)),false,0);focusId=e.id;
  const pos=missileLaunchPosition();secondary();const round=bolts.at(-1),pilotError=dist(round.pos,pos);
  const pilotAxis=V.dot(V.unit(V.sub(round.vel,flight.vel)),flight.direction[2]);
  e.model=U.ships.find(s=>s.name==='Nightjar').model;e.scale=.9;e.pos=[120,220,50];e.yaw=.7;e.pitch=-.32;e.roll=.6;e.vel=[1,2,5];
  e.launcherIndex=p.secondary;e.missileStock=2;e.fire=0;delete e.weaponBank;Math.random=()=>0;
  const rack=npcLauncherRack(e,'launcher');flight.pos=V.add(rack.pos,V.mul(rack.basis[2],160));fireCombatSalvo(e,flight.pos,null,.05);
  const npc=bolts.at(-1);return [pilotError,pilotAxis,p.missiles,dist(npc.pos,rack.pos),V.dot(V.unit(V.sub(npc.vel,e.vel)),rack.basis[2]),e.missileStock,npc.source===e.id];
 })()`);
 assert.deepEqual([report[0],report[2],report[3],report[5],report[6]],[0,3,0,1,true]);
 assert.ok(report[1]>.999999&&report[4]>.999999);
});

test('a narrow replacement wing supports both portable rack sizes and preserves their independent cache',()=>{
 const {run}=game();
 const checks=run(`(()=>{
  const mesh={p:[],c:[],n:[],e:[]};
  for(const side of [-1,1])for(let face=0;face<3;face++)for(const end of [-1,1]){
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
    const point=[0,0,0];point[face]=end;point[(face+1)%3]=a;point[(face+2)%3]=b;
    return [side*.55+point[0]*.05,point[1]*.03,point[2]*.95];
   });
   for(const i of [0,1,2,0,2,3])mesh.p.push(...corners[i]);
  }
  const original=missileRackFrame();imported={meshes:new Map([[Models.names[ship().model].toLowerCase(),mesh]])};
  const pilot=missileRackFrame(),npc=makeEnemy([0,0,0],false,0,{model:ship().model});
  npc.scale=.9;npc.launcherIndex=p.secondary;
  const small=npcLauncherRack(npc,'launcher'),restored=()=>{imported=null;return missileRackFrame()};
  return [pilot.key!==original.key,small.key!==pilot.key,pilot.feet.length,small.feet.length,
   npcLauncherRack(npc,'launcher').key===small.key,restored().key===original.key];
 })()`);
 assert.ok(checks.every(Boolean));
});
