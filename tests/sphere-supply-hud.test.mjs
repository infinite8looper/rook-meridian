import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function city(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{kade:{health:710},ward:{health:601}}}});
  spawnLocal();enterFlight();const state=()=>expeditionState().innerFlight;
  const crystal=i=>expeditionShip('crystal'+i),panel=()=>{contactBand='Important';contactsPage();return ui.innerHTML};
  const markedRows=()=>bandContacts('Important').filter(q=>q.innerCrystal!=null&&contactObjective(q)).length;
  updateSphereFlight(2);state().heard.push('innerBearing');updateSphereFlight(.1);
  flight.pos=V.add(innerCity,[0,8500,0]);focusId=expeditionShip('kade').id;updateSphereFlight(.1);
  const controller=()=>new Proxy({dots:[],rects:[],fillRect(){this.dots.push(this.fillStyle)},strokeRect(){this.rects.push(this.strokeStyle)}},{get(o,k){return o[k]??(()=>{})}});
  const radarMarks=()=>{const g=controller();cockpitRadar(g,0,0,30,{round:true});return g.dots.filter(color=>color==='#ffcb7c').length};`);
 return run;
}

test('all five marked supplies reach Contacts and radar while the pilot keeps another selected ship',()=>{
 const run=city();
 // The selected friendly target also has an amber radar pip.
 const prior=run('radarMarks()');assert.equal(run('markedRows()'),0);
 run('updateSphereFlight(60)');
 assert.equal(run('markedRows()'),5);assert.equal(run('radarMarks()'),prior+5);
 assert.equal(run("bandContacts('Important').slice(0,5).every(e=>e.innerCrystal!=null)"),true);
 assert.equal(run("(panel().match(/City power crystal [1-5] <span[^>]*>[^<]* · objective/g)||[]).length"),5);
 assert.equal(run("target()===expeditionShip('kade')"),true);
 run("hurt(crystal(4),1e6);updateSphereFlight(.01);save();startPilot('classic')");
 assert.equal(run('markedRows()'),4);
 run('hurt(crystal(0),1e6);updateSphereFlight(.01)');
 assert.equal(run('markedRows()'),0);assert.equal(run("bandContacts('Important').filter(e=>e.innerCrystal!=null).length"),3);
});

test('a city scan records its eight physical guns, interactive survey model and damaged fitting after reopening',()=>{
 const run=city();
 run(`const platform=()=>expeditionShip('cityGun0'),emitter=sphereTowerGuns.city,scan=()=>scanShip(platform());
  flight.pos=V.add(platform().pos,[0,770,0]);focusId=platform().id;
  flight.notebookCheck=0;updateNotebookSightings();
  const optical=p.notebook[JSON.stringify(['installation',[p.system,platform().name]])];
  const opticalSource=optical?.source,visualOnly=optical&&!optical.emitterScan;
  const solar=bandContacts('Solars').includes(platform()),type=contactClass(platform());
  platform().fittingHealth={t2:0};const ok=scan(),report=platform().scanReport;
  const book=()=>p.notebook[JSON.stringify(['installation',[p.system,platform().name]])];
  const entry=book(),rows=[],collector={mesh:(key,build,pos,size)=>rows.push([key,build(),size])};
  notebookModel(entry,collector).extra();
  const gunEntry=()=>p.notebook[JSON.stringify(['gun',emitter.index])],captured=gunEntry().name;
  doAction('trackgun:'+platform().id+':t3');
  save();const old=JSON.parse(localStorage.getItem('sirius.pilot.3.classic'));
  old.mission.expeditionState.ships.cityGun0.scanReport.weapons.length=2;
  delete old.notebook[JSON.stringify(['gun',emitter.index])];
  localStorage.setItem('sirius.pilot.3.classic',JSON.stringify(old));startPilot('classic');`);
 assert.ok(run("solar&&type==='Installation'&&visualOnly&&opticalSource==='Visual identification'"));
 assert.ok(run("platform().trackedGun==='t3'&&target()===platform()&&notebookNote(book()).includes('7 of 8')&&notebookNote(book()).includes('Emitter 3 lost')"));
 assert.ok(run("ok&&report.ship===platform().name&&report.launchers.length===0&&captured===emitter.name&&gunEntry().name===emitter.name"));
 assert.ok(run("report.weapons.length===8&&report.weapons.every((m,i)=>m.key==='t'+i&&m.name===emitter.name&&m.range===3000)"));
 assert.ok(run("rows.length===17&&rows[0][1]===cityPlatformMesh()&&rows.filter(row=>row[0]==='choir-emitter').length===8"));
 assert.ok(run("platform().scanReport.weapons.length===8&&schematicMounts(platform()).length===8&&schematicMounts(platform())[2].integrity===0"));
 assert.ok(run("notebookModel(gunEntry(),{}).mesh===Landmarks.choirGunEmitter()"));
});

test('a city volley keeps its victim and its damage credit if its platform is lost before reload',()=>{
 const run=city();
 run(`const shooter=expeditionShip('cityGun0'),defender=()=>expeditionShip('ward');
  shooter.pos=[0,10000,0];Math.random=seeded('Ward at the citadel');const rail=defenseBatteryPose(shooter,3);
  defender().pos=V.add(rail.muzzle,V.mul(rail.axis,800));defender().vel=[0,0,0];
  flight.pos=V.add(shooter.pos,[0,4000,0]);
  for(let j=0;j<600&&!bolts.some(b=>b.mount==='t3');j++)updateSphereBattery(shooter,.02,sphereTowerGuns.city);
  const match=b=>b.emitterRole===shooter.expeditionRole&&b.mount==='t3';
  const round=bolts.find(match);updateProjectile(round,.05);
  const age=round.age,pos=round.pos.slice(),vel=round.vel.slice(),owner=round.damageOwner;
  hurt(shooter,1e6);save();startPilot('classic');save();startPilot('classic');
  const hits=bolts.filter(match),restored=hits[0],wardShip=defender(),shield=wardShip.shield;
  const intact=hits.length===1&&!restored.source&&restored.victim===wardShip.id&&restored.damageOwner===owner&&
   restored.gunSpec===sphereTowerGuns.city&&restored.age===age&&dist(restored.pos,pos)===0&&dist(restored.vel,vel)===0;
  updateProjectile(restored,.6);`);
 assert.ok(run('intact&&restored.age===restored.ttl&&shield>wardShip.shield'),run('JSON.stringify([intact,restored.age,restored.ttl,shield,wardShip.shield,dist(wardShip.pos,restored.pos)])'));
});

test('a saved fighter pulse retains its registered emitter alongside the city guns',()=>{
 const run=city();
 run(`const member=expeditionShips().find(e=>e.cityPatrol),spec=U.guns[member.gunIndex];
  launchBolt(V.add(member.pos,[0,15,0]),[0,0,spec.projectileSpeed],
   {source:member.id,who:'enemy',emitterRole:member.expeditionRole,emitterTarget:'pilot',weaponIndex:member.gunIndex,
    weaponKind:spec.kind,damage:spec.damage,shieldDamage:spec.shieldDamage,ttl:spec.range/spec.projectileSpeed});
  save();startPilot('classic');const revived=bolts.find(b=>b.emitterRole===member.expeditionRole);`);
 assert.ok(run("revived.source===expeditionShip(member.expeditionRole).id&&revived.gunSpec===spec&&spec.registry==='Nomad Laser D10'"));
 assert.ok(run("revived.ttl===.8&&revived.damage===spec.damage&&revived.vel[2]===750"));
});

test('guided warheads and mines each damage the city hull and nearby cases once even before the gunners acquire a target',()=>{
 const run=city();
 run(`const e=expeditionShip('cityGun0'),mount=sphereEmitterMount(e,0),limit=npcFittingStrength(mount);
  delete e.sphereGunnery;flight.pos=V.add(e.pos,[0,1800,0]);
  const [first]=guidedFittingSpheres(e,e.pos).values(),center=first.center.slice(),hull=e.health;
  const warhead=U.secondaries.find(w=>w.kind==='torpedo'&&w.blast&&w.munitionHull);
  const rocket={who:'player',warhead,pos:center,vel:[0,0,40],damage:warhead.damage,shieldDamage:warhead.shieldDamage};
  detonateGuidedRound(rocket,{entity:e,point:center,mount},flight.pos,1);
  const firstHull=hull-e.health,firstCase=limit-e.fittingHealth.t0;
  const mine=Hardware.mine.find(m=>m.cartridge),device={owner:'player',mineSpec:mine,pos:center};
  detonateMine(device);const secondHull=hull-firstHull-e.health,secondCase=limit-firstCase-e.fittingHealth.t0;
  const intact=npcWeaponMounts(e,true).filter(m=>e.fittingHealth[m.key]==null).length;`);
 for(const damage of run('[firstCase,firstHull]'))assert.ok(Math.abs(damage-run('warhead.damage'))<1e-8);
 for(const damage of run('[secondCase,secondHull]'))assert.ok(Math.abs(damage-run('mine.damage'))<1e-8);
 assert.ok(run('device.dead&&intact>0'));
});

test('the cockpit traces every fitting but names a slip only once and honours the selected service head',()=>{
 const run=city();
 run(`flight.pos=[0,0,0];focusId=null;objectiveId=null;
  world=[400,300,550,2000].map((z,i)=>({kind:'kesselFrame',mission:true,id:9000+i,pos:[0,0,z],r:15,scale:1,
    name:i===1?'Travelling service head':'Slip service tower',forgeSocket:i===1?'prototype3':null,forgeSlip:i===1?null:i===3?5:4}));
  renderer.cam={eye:flight.pos,basis:V.basis()};renderer.project=p=>({x:.5,y:.5,z:p[2]});
  const read=printed=>{const g=controller(),names=[];g.measureText=t=>({width:t.length*5});g.fillText=t=>names.push(t);
   drawProjectorContacts(g,800,600,()=>1,{contact:()=>[400,300]},g,printed);return {names,marks:g.rects.length}};
  const initial=read()`);
 assert.equal(run('initial.marks'),4);
 assert.equal(run('initial.names.length'),1);
 assert.match(run('initial.names[0]'),/Fitting slip 4.*300/);
 run('focusId=9001');
 assert.match(run('read().names.join()'),/^Travelling service head/);
 assert.equal(run('read(new Set([9001])).names.length'),0);
});

test('the cockpit projector highlights a distant supply but respects its glass mask and planetary occlusion',()=>{
 const run=city();
 run(`updateSphereFlight(60);const testSupply=crystal(2),savedWorld=world;world=[testSupply];
  flight.pos=[0,0,0];testSupply.pos=[0,0,20000];testSupply.r=1;
  renderer.cam={eye:flight.pos,basis:V.basis()};renderer.project=p=>({x:.5,y:.5,z:p[2]});
  const optics={contact:q=>[q.x*800,q.y*600]},read=(allow,printed)=>{const g=controller(),names=[],edges=[];
   g.measureText=t=>({width:t.length*5});g.strokeText=t=>edges.push(t);g.fillText=t=>names.push(t);
   drawProjectorContacts(g,800,600,typeof allow==='function'?allow:()=>allow,optics,g,printed);return {names,edges,marks:g.rects.filter(c=>c==='#e4c98f').length}};`);
 assert.equal(run('read(1).marks'),1);assert.equal(run('read(1).names.length'),1);assert.equal(run('read(0).names.length'),0);
 run('const acrossGlass=read(1,new Set([testSupply.id]))');
 assert.equal(run('acrossGlass.marks'),1);
 assert.equal(run('acrossGlass.names.length'),0);
 run('const onInstrument=read((x,y,caption)=>!caption),onRim=read(1)');
 assert.deepEqual(run('onRim.edges'),run('onRim.names'));
 assert.equal(run('onInstrument.edges.length'),0);
 assert.equal(run('onInstrument.marks'),1);assert.equal(run('onInstrument.names.length'),0);
 assert.equal(run('read((x,y,caption)=>!caption||Math.abs(y-300)>40).names.length'),1);
 run("world.push({kind:'planet',id:700003,pos:[0,0,10000],r:50,name:'Intervening moon'})");
 assert.equal(run('read(1).marks'),0);
 run("world.pop();state().opened=0");assert.equal(run('read(1).marks'),0);
});

test('obscured rocks retain nearby ranges without covering the instruments or repeating a glass tag',()=>{
 const run=city();
 run(`flight.pos=[0,0,0];focusId=objectiveId=null;
  world=[900,400,700,1700,200].map((z,i)=>({id:10001+i,pos:[0,0,z],r:40,kind:'rock',name:'Fragment'}));
  renderer.cam={eye:flight.pos,basis:V.basis()};renderer.lens=[1,1];
  renderer.project=p=>({x:.5,y:(p[2]+200)/1400,z:p[2]});
  const shape={mesh:{p:[0,0,0]},basis:V.basis(),radius:40,scale:[1,1,1]};
  renderer.projectorContacts=new Map(world.slice(0,4).map(e=>[e,shape]));
  const rockTags=(width=800,printed=new Set(),monitor=false)=>{
   const g=controller(),names=[];
   g.measureText=t=>({width:5*t.length});g.fillText=t=>names.push(t);
   drawProjectorContacts(g,width,600,(x,y,caption)=>!(monitor&&caption),{contact:q=>[q.x*width,q.y*600]},g,printed);
   return names.join('|');
  }`);
 assert.match(run('rockTags()'),/^Rock +400 m\|Rock +700 m$/);
 assert.match(run('rockTags(390)'),/^Rock +400 m$/);
 assert.match(run('rockTags(800,new Set([10002]))'),/^Rock +700 m\|Rock +900 m$/);
 assert.equal(run('rockTags(800,new Set(),true)'),'');
});

test('a tight patrol shares its nearest range while split and selected contacts keep their names',()=>{
 const run=city();
 run(`flight.pos=[0,0,0];focusId=objectiveId=null;
  world=[1000,800,1200,900].map((z,i)=>({id:7000+i,kind:'enemy',r:15,mission:true,
   pos:[i===3?-600:0,0,z],innerRaid:0,name:'Interceptor '+i,faction:'Nomads'}));
  renderer.cam={eye:flight.pos,basis:V.basis()};renderer.project=p=>({x:.5+p[0]/2400,y:.5,z:p[2]});
  const patrolLabels=()=>{
   const g=controller(),names=[];
   g.measureText=t=>({width:5*t.length});g.fillText=t=>names.push(t);
   drawProjectorContacts(g,800,600,()=>1,{contact:q=>[q.x*800,q.y*600]});
   return [g.rects.length,names.join('|')];
  }`);
 assert.equal(run('patrolLabels()[0]'),4);
 assert.match(run('patrolLabels()[1]'),/Choir patrol 1 ×3 +800 m.*Interceptor 3/);
 run('focusId=world[1].id');
 assert.match(run('patrolLabels()[1]'),/^Interceptor 1 +800 m.*Choir patrol 1 ×2 +1.0 km/);
});

test('crowded platforms keep all wire returns and reserve a separate caption for the selected one',()=>{
 const run=city();
 run(`flight.pos=[0,0,0];focusId=objectiveId=null;
  world=Array.from({length:5},(_,i)=>Object.assign(expeditionShip('cityGun'+i),{pos:[0,0,900+100*i],r:35}));
  renderer.cam={eye:flight.pos,basis:V.basis()};renderer.project=p=>({x:.5,y:(p[2]-800)/600,z:p[2]});
  const readBattery=()=>{
   const g=controller(),names=[];
   g.measureText=t=>({width:5*t.length});g.fillText=t=>names.push(t);
   drawProjectorContacts(g,800,600,()=>1,{contact:q=>[q.x*800,q.y*600]});
   return [g.rects.length,names.join('|')];
  }`);
 assert.equal(run('readBattery()[0]'),5);
 assert.match(run('readBattery()[1]'),/^Battery 1[^|]*\|Battery 2[^|]*$/);
 run('focusId=world[4].id');
 assert.match(run('readBattery()[1]'),/^Battery 5[^|]*\|Battery 1[^|]*\|Battery 2[^|]*$/);
 run('for(const e of world){e.pos[2]+=9000;e.r=470}renderer.project=p=>({x:.5,y:.5,z:p[2]});');
 assert.equal(run('readBattery()[0]'),5);
 assert.match(run('readBattery()[1]'),/^Battery 5[^|]*$/);
});

test('light from the crystal well reaches both lobes and the seams stay inside the obstacle',()=>{
 const run=city();
 run(`const lights=Array.from({length:5},(_,i)=>{
  const model=sphereGeometry(crystal(i)),count=model.e.length;
  let bright=0,dim=0,extent=0;
  for(let j=0;j<count;j++){
   const [x,y,z]=model.p.slice(3*j,3*j+3);
   extent=Math.max(extent,Math.hypot(x,y,z));
   if(y<0&&model.e[j]>.12)bright++;
   if(y>150&&model.e[j]>0&&model.e[j]<.12)dim++;
  }
  return {bright,dim,extent,solid:extent<crystal(i).r,valid:model.p.length===count*3&&model.e.every(Number.isFinite)};
 });`);
 assert.ok(run('lights.every(a=>a.solid&&a.valid&&a.bright>0&&a.dim>0)'),JSON.stringify(run('lights')));
 assert.equal(run('new Set(lights.map(a=>a.extent)).size'),5);
});

test('the orbital collar has one label across the whole shell until its four quadrants separate',()=>{
 const run=city();
 run(`flight.pos=[0,0,0];focusId=null;objectiveId=null;
  world=[0,1,2,3].map(i=>({kind:'surveyCollar',digQuarter:i,id:9000+i,pos:[0,0,350],r:16,scale:38,
    name:'Golden Anchor orbital collar'}));
  renderer.cam={eye:flight.pos,basis:V.basis()};renderer.project=p=>({x:.5,y:.5,z:p[2]});
  const read=printed=>{const g=controller(),names=[];g.measureText=t=>({width:t.length*5});g.fillText=t=>names.push(t);
   drawProjectorContacts(g,800,600,()=>1,{contact:()=>[400,300]},g,printed);return {names,marks:g.rects.length}};
  const initial=read()`);
 assert.equal(run('initial.marks'),4);
 assert.equal(run('initial.names.length'),1);
 assert.match(run('initial.names[0]'),/Golden Anchor orbital collar.*350/);
 run('focusId=9002');
 assert.equal(run('read().names.length'),1);
 assert.equal(run('read(new Set([9002])).names.length'),0);
 run('p.digRingLost=true');
 assert.match(run('read().names[0]'),/Collar fragment 3/);
 assert.ok(run('read().names.length>1'));
});

test('the glass uses compact city callsigns while Contacts keeps the full names',()=>{
 const run=city();
 assert.equal(run('initialPortDisplay()'),'orders');
 assert.equal(run("pilotSightName(crystal(0))"),'Crystal 1');
 assert.equal(run("crystal(0).name"),'City power crystal 1');
 assert.equal(run("pilotSightName(expeditionShip('cityGun0'))"),'Battery 1');
 assert.equal(run("pilotSightName({innerRaid:0,passSlot:2})"),'Interceptor 1-3');
 assert.equal(run("pilotSightName({name:'Orrel',passSlot:0})"),'Orrel');
});
