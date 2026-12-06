import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const [system,type,hull] of [['Magellan','ice',657.344],['Tau-23','ore',1231.78864]]){
 test(system+' rock batteries expose two opposing independent firing positions in flight and the notebook',()=>{
  const {run}=game();
  run(`arrive('${system}');const posts=world.filter(e=>e.rockPlatform),rows=[];
   for(const e of posts){
    const entry=Landmarks.rockEmplacement(e.rockPlatform,e.rockSerial);
    flight.pos=V.add(e.pos,[0,0,150]);focusId=e.id;scanTarget();
    const obs=Object.values(p.notebook).find(o=>o.name===e.name&&o.type==='installation');
    const bookParts=[];const viewer=notebookModel(obs,{mesh:(key,build)=>bookParts.push(build())});viewer.extra();
    for(const i of [0,1]){
     const {anchor,b}=defenseMount(e,i),opposite=defenseMount(e,1-i);
     flight.pos=V.add(anchor,V.mul(b[1],500));flight.vel=[0,0,0];e.fire=0;e.batteries=[];e.batteryReload=[];bolts=[];
     for(let n=0;n<120;n++){simTime+=1/60;updateDefenseBattery(e,flight,1/60)}
     const shot=bolts[0];
     rows.push({type:e.rockPlatform,hp:e.maxHealth,shield:e.shield,count:e.scanReport.weapons.length,
      opposed:V.dot(b[1],opposite.b[1]),book:bookParts.includes(entry.skin)&&bookParts.includes(entry.works),
      fire:bolts.length,correctGun:bolts.every(b=>b.mount==='t'+i),damage:shot?.damage,shieldDamage:shot?.shieldDamage,
      speed:shot&&V.len(shot.vel),life:shot?.ttl});
    }
   }`);
  const rows=JSON.parse(run('JSON.stringify(rows)'));assert.equal(rows.length,6);
  for(const row of rows){
   assert.equal(row.type,type);assert.ok(Math.abs(row.hp-hull)<.0001);assert.equal(row.shield,0);
   assert.equal(row.count,2);assert.ok(row.opposed<-.98);assert.ok(row.book);
   assert.ok(row.fire>=2&&row.correctGun);assert.ok(Math.abs(row.damage-19.77)<.001);
   assert.ok(Math.abs(row.shieldDamage-9.885)<.001);assert.ok(Math.abs(row.speed-1222.199951)<.001);
   assert.ok(Math.abs(row.life-.9)<.001);
  }
 });
}
test('old rock battery records keep absolute hull and destroyed stations stay absent across a pilot reload',()=>{
 const {run}=game();
 run(`p.lanternBatteries={0:{down:true},1:{health:312,shield:17}};arrive('Magellan');const post=()=>world.find(e=>e.iceBattery===1);
 const old=post().health===312&&post().shield===0&&!world.some(e=>e.iceBattery===0);
 hurt(post(),5,5,'laser',false);const hp=post().health;save();startPilot('free');
 const loaded=post().health===hp&&post().shield===0&&!world.some(e=>e.iceBattery===0);
 hurt(post(),1e6,1e6,'laser',false);save();startPilot('free');`);
 for(const expression of ['old','loaded','!post()'])assert.ok(run(expression),expression);
});

test('story emplacements retain direct surface hits without taking the independent free-flight blast twice',()=>{
 const {run}=game();
 run(`arrive('Tau-23');const e=world.find(e=>e.rockPlatform);const before=guidedBlastObjectHandled(e);
 p.mission={source:'story'};const hit=strikeContact(e,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,V.add(e.pos,[0,80,0]),[0,-1,0],160));`);
 assert.ok(run('before&&!guidedBlastObjectHandled(e)&&hit?.distance>0'));
});

for(const system of ['Magellan','Tau-23']){
 test(system+' scan pins target real breeches, disable them independently and retain case damage after reload',()=>{
  const {run}=game();
  run(`arrive('${system}');const findPost=()=>world.find(q=>q.rockPlatform);
   let e=findPost();const initial=e.health,hits=[],survivors=[],caseHP=23076*.15;
   const manualScan=()=>{flight.pos=V.add(e.pos,[0,90,0]);focusId=e.id;scanTarget()};
   manualScan();const labels=schematicMounts(e).map(m=>m.label);
   function track(slot){
    const mount=rockGunMounts[slot];doAction('trackgun:'+e.id+':'+mount.key);
    const aim=aimSolution(e,900,flight.pos,true),up=defenseMount(e,slot).b[1];
    const origin=V.add(aim,V.mul(up,110)),axis=V.unit(V.sub(aim,origin));
    return {origin,axis,aim};
   }
   function shoot(slot,damage){
    const {origin,axis,aim}=track(slot);
    const hit=projectileImpact({who:'player'},origin,V.add(aim,V.mul(axis,3)));
    hits.push(hit?.entity===e&&hit.mount?.key==='t'+slot);
    resolveProjectileContact({who:'player',weaponKind:'laser',damage,vel:axis},hit);
   }
   shoot(0,caseHP*.25);const ventral=track(1);
   const laser=U.guns.find(g=>g.beam);
   fireBeam(ventral.origin,ventral.axis,laser,0);const beamDamage=caseHP-e.fittingHealth.t1;
   save();startPilot('free');e=findPost();manualScan();
   const restored=schematicMounts(e).map(m=>m.integrity);
   shoot(0,caseHP*.75);const lockCleared=e.trackedGun==null,gunGone=npcWeaponMounts(e).length===1;
   const pieces=[];visitRockEmplacement(e,{mesh:key=>pieces.push(key),glow(){}},V.basis(),0);
   const sockets=pieces.filter(key=>key==='cruiser-gun-cradle').length;
   const guns=pieces.filter(key=>key==='fragment watch turret').length;
   for(const slot of [0,1]){
    const {anchor,b}=defenseMount(e,slot);flight.pos=V.add(anchor,V.mul(b[1],300));
    e.fire=0;e.batteries=[];e.batteryReload=[];bolts=[];
    for(let i=0;i<180;i++){simTime+=1/90;updateDefenseBattery(e,flight,1/90)}
    survivors.push(bolts.map(shot=>shot.mount));
   }
   save();startPilot('free');e=findPost();manualScan();const afterReload=schematicMounts(e);
   const whole=e.health===initial,lootCount=()=>world.filter(o=>o.kind==='salvage').length;
   const before=lootCount();hurt(e,2*initial,2*initial,'laser',true);const newLoot=lootCount()-before;
  `);
  assert.deepEqual(JSON.parse(run('JSON.stringify(labels)')),['Dorsal turret','Ventral turret']);
  assert.ok(run('hits.every(Boolean)&&Math.abs(beamDamage-laser.damage)<1e-8'));
  assert.ok(run('restored[0]===75&&restored[1]===ceilCaseReading(100*(caseHP-laser.damage)/caseHP)'));
  assert.ok(run('lockCleared&&gunGone&&guns===1&&sockets===2&&whole&&newLoot===0'));
  assert.ok(run('survivors[0].length===0&&survivors[1].length>0&&survivors[1].every(id=>id==="t1")'));
  assert.ok(run('afterReload[0].integrity===0&&afterReload[1].integrity===restored[1]'));
 });
}
