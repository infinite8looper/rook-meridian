import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function survey(){
 const {run}=game();run(`arrive('Sigma-19');p.rep['Gas Miners Guild']=0;
 renderer.card=()=>{};mountViewer=()=>{};const field=()=>laneRoutePort(veil19RigName(13)),terminal=()=>laneRoutePort('Gas Miner Ogashawa');
 const choose=role=>{p.ship=role?U.ships.findIndex(s=>s.mooring===role):0};
 const near=(a,b)=>dist(a,b)<.001;`);return run;
}
test('all surveyed refinery sites and their orbital and stellar approach shells clear the expanded planet',()=>{
 const run=survey();
 assert.ok(run(`world.filter(e=>e.veil19Miner!=null).length===17&&veil19MinerFixes.every(([x,y,z,yaw],i)=>{
  const e=laneRoutePort(veil19RigName(i+1));return near(e.pos,veil19Point([x,y,z]))&&Math.abs(e.yaw-yaw*Math.PI/180)<1e-9&&e.r===248.356
 })`));
 assert.ok(run(`(()=>{const h=laneRoutePort('Hiran'),gap=(q,r)=>dist(h.pos,q)-h.r-100-r;
  return world.filter(e=>e.veil19Miner!=null||e.destination==='Sigma-17').every(e=>gap(e.pos,e.veil19Miner!=null?350:e.r)>1000)&&
  veil19Suns.every(s=>gap(s.pos,s.atmosphere+1350)>1000)})()`));
 assert.ok(run(`world.filter(e=>e.veil19Star!=null).every(e=>{flight.pos=V.add(e.pos,[0,0,14500]);focusId=e.id;keyFlight('F2',{});
  const fix=navigationPoint(e);return flight.auto===e.id&&flight.autoMode==='goto'&&!environmentAt(fix).stellarDamage&&dist(fix,e.pos)<=e.surveyRange})`));
});
test('four measured medium couplings per installation, two fighter berths at Ogashawa, and a single fuel export',()=>{
 const run=survey();
 assert.ok(run(`(()=>{const e=field();choose(null);focusId=e.id;keyFlight('F3',{});return !flight.auto&&!flight.sequence&&!dockingAllowed(e)&&dockingAllowed(terminal())&&!queueNpcBerth({pos:flight.pos,mooring:null},e)})()`));
 assert.ok(run(`choose('large');!dockingAllowed(field())&&!dockingAllowed(terminal())`));
 assert.ok(run(`choose('medium');[field(),terminal()].every(e=>[2,3,4,5].every(i=>{
  const b=cobaltDockFrame(e,i),h=veil19MinerDocks[i];flight.pos=b.exit.slice();assignCobaltBay(e,flight);
  return cobaltBaySlot(flight,e)===i&&dockingAllowed(e)&&near(b.mount,mountToWorld(h.mount,e.pos,V.basis(e.yaw),1))&&b.trigger===2.5
 }))`));
 assert.ok(run(`choose(null);[0,1].every(i=>{const e=terminal(),b=cobaltDockFrame(e,i,null);flight.pos=b.exit.slice();assignCobaltBay(e,flight);
  const dir=V.unit(V.sub(b.mount,b.entry)),closed=!!berthSurface(e,b.entry,dir,dist(b.entry,b.mount)-.3);
  reserveShutters(e,20,i);worldClock+=fragmentShutterTime(e);return cobaltBaySlot(flight,e)===i&&closed&&!berthSurface(e,b.entry,dir,dist(b.entry,b.mount)-.3)
 })`));
 assert.ok(run(`CommodityMarkets.stock(p.system,field().name).join()==='H-Fuel'&&Regions.dealer(sys(),field().name).goods.map(i=>U.goods[i].name).join()==='H-Fuel'&&CommodityMarkets.price(p.system,field().name,'H-Fuel')===Math.round(U.goods.find(g=>g.name==='H-Fuel').base*.02)`));
});
test('the public shell, attached fittings and scan correspond to the same physical field refinery',()=>{
 const run=survey();assert.ok(run(`(()=>{const e=field();flight.pos=V.add(e.pos,[0,60,400]);focusId=e.id;keyFlight('KeyO',{});
  return e.scanReport?.weapons.length===8&&e.scanReport?.weapons.every(w=>w.name==='Quarry turret Mk III'&&w.range===1200)&&
  !!p.notebook[JSON.stringify(['installation',[p.system,e.name]])]})()`));
 assert.ok(run(`(()=>{const e=field(),m=npcWeaponMounts(e);return m.length===8&&m.every(m=>{
  const q=rift5StationGunPose(e,m),forward=V.add(q.muzzle,V.mul(q.axis,5)),ray=weaponRayContact(forward,V.mul(q.axis,-1),e,8);
  return ray?.mount?.key===m.key
 })})()`));
 assert.ok(run(`(()=>{const e=field();const rec=p.notebook[JSON.stringify(['installation',[p.system,e.name]])],keys=[],ports=notebookModel(rec,{mesh:(key)=>keys.push(key)});
  ports.extra();return ports.fieldOnly&&keys.filter(k=>k==='Lens station gun').length===8&&keys.includes('Veil-19 refinery true')&&notebookNote(rec).includes('four freight couplings')})()`));
});
test('a physical field moor resumes the correct coupling and fuel counter on the same pilot and launches clear',()=>{
 const run=survey();run(`choose('medium');let port=field();p.cobaltBay=5;flight.pos=cobaltDockFrame(port,5).exit.slice();focusId=port.id;keyFlight('F3',{});
  if(!flight.sequence)throw Error('Failed to acquire forward coupling');approachFrame(.1);const before=JSON.stringify([flight.sequence.t,flight.pos,p.cobaltBay]);
  save();startPilot('free');port=field();`);
 assert.ok(run(`mode==='approach'&&flight.sequence.port===port&&JSON.stringify([flight.sequence.t,flight.pos,p.cobaltBay])===before`));
 assert.ok(run(`for(let i=0;i<500&&mode==='approach';i++)approachFrame(.1);mode==='station'&&p.port===port.name&&lastPortTab==='market'&&ui.innerHTML.includes('Medium freight moor')`));
 assert.ok(run(`save();startPilot('free');mode==='station'&&dockedVeil19Field()===field()&&p.cobaltBay===5&&ui.innerHTML.includes('H-fuel transfer')`));
 assert.ok(run(`doAction('launch');for(let i=0;i<160&&mode==='approach';i++)approachFrame(.1);mode==='flight'&&!p.port&&dist(field().pos,flight.pos)>350`));
});
test('every refinery emplacement fires from its own bore when clear and a damaged barrel survives Continue',()=>{
 const run=survey();run(`Math.random=()=>.5;let station=field();station.aggressed=true;const liveBores=[];
 for(const m of npcWeaponMounts(station)){
  bolts=[];delete station.riftGunState;station.iceGunScan=0;const q=rift5StationGunPose(station,m);
  const outward=V.unit(V.add(q.axis,V.mul(q.base[1],.42)));
  flight.pos=V.add(q.muzzle,V.mul(outward,430));flight.vel=[0,0,0];flight.throttle=0;
  for(let n=0;n<68;n++)updateRift5StationGuns(station,.1);
  const b=bolts.find(b=>b.mount===m.key&&b.source===station.id);
  if(b)liveBores.push([m.key,b.ttl,V.len(b.vel),b.damage])}
 `);
 const bores=JSON.parse(run('JSON.stringify(liveBores)'));
 assert.deepEqual(bores.map(r=>r[0]),Array.from({length:8},(_,i)=>'t'+i));
 assert.ok(bores.every(([,ttl,v,damage])=>ttl===1.2&&Math.abs(v-1000)<.001&&damage===39.525));
 assert.ok(run(`(()=>{const m=npcWeaponMounts(station)[7],q=rift5StationGunPose(station,m),start=V.add(q.muzzle,V.mul(q.axis,6)),
 end=V.sub(q.muzzle,V.mul(q.axis,2)),shot={who:'player',vel:V.mul(q.axis,-1000),pos:start,age:0,ttl:1,damage:31,shieldDamage:0};
 const hit=projectileImpact(shot,start,end);if(hit?.mount!==m)return false;resolveProjectileContact(shot,hit);return station.fittingHealth.t7===npcFittingStrength(m)-31})()`));
 assert.ok(run(`save();startPilot('free');station=field();isHostile(station)&&station.fittingHealth.t7===npcFittingStrength(npcWeaponMounts(station)[7])-31&&bolts.some(b=>b.source===station.id&&b.iceGunSource===station.name)`));
});
test('an older pilot inside a newly surveyed installation can fly clear and take the new chart on returning',()=>{
 const run=survey();assert.ok(run(`const archived=field().pos.slice();flight.pos=archived.slice();save();const archive=readStore(slotKey('free'),null);
 delete archive.veil19MinerSurvey;localStorage.setItem(slotKey('free'),JSON.stringify(archive));startPilot('free');
 !p.veil19MinerSurvey&&near(flight.pos,archived)&&!field()&&p.veil19CloudSurvey`));
 assert.ok(run(`save();startPilot('free');!field()&&near(flight.pos,archived)`));
 assert.ok(run(`arrive('Sigma-17');arrive('Sigma-19');p.veil19MinerSurvey&&near(field().pos,archived)`));
});
test('service skids, fitted pipes and seeded plates preserve every original berth and weapon seat',()=>{
 const run=survey();assert.ok(run(`(()=>{const e=field(),rows=[];
 visitVeil19Miner(e,{mesh:(k,builder,pos,scale,axes,mat)=>rows.push({k,mat,m:builder()})},V.basis(e.yaw));
 const shell=rows.find(x=>x.k==='Veil-19 refinery true'),pipes=rows.find(x=>x.k==='Refinery pipework true'),skids=rows.filter(x=>x.k.startsWith('Refinery process skid'));
 return shell.mat.mode===31&&shell.m.wearFaces.length>2000&&pipes.mat.refinery[1]===2&&skids.length===2&&skids.every(s=>s.m.p.length>4000)&&
 shell.mat.hullFinish===hullFinishForRefinery(13)&&hullFinishForRefinery(2).join()!==hullFinishForRefinery(13).join()&&
 Landmarks.refineryWorkshop(2,0,true).p.some((v,i)=>v!==skids[0].m.p[i])})()`));
 assert.ok(run(`(()=>{for(const e of world.filter(e=>e.veil19Miner!=null)){
  for(const m of npcWeaponMounts(e)){
   const q=rift5StationGunPose(e,m);
   if(weaponRayContact(V.add(q.muzzle,V.mul(q.axis,5)),V.mul(q.axis,-1),e,8)?.mount!==m)return false;
  }
  for(const i of [2,3,4,5]){
   const b=cobaltDockFrame(e,i,null),axis=V.unit(V.sub(b.mount,b.entry));
   // The free approach ends at the coupling; the latch jaws surround its axis.
   if(berthSurface(e,b.entry,axis,dist(b.entry,b.mount)-2.5))return false;
  }
 }return true})()`));
});
test('near pressure heads have continuously changing normals, with a flat machined rim and a cheaper far mesh',()=>{
 const run=survey();
 const samples=JSON.parse(run(`(()=>{const data=Landmarks.refineryWorkshop(13,0,true),far=Landmarks.refineryWorkshop(13,0,false);
  // The first vessel on this skid is centred at (-6,-14), with a 6 m radius.
  const latitudes=new Set(),azimuths=new Set(),barrelNormals=new Set();let hardRim=false,minAlignment=1;
  for(let i=0;i<data.p.length;i+=3){
   const x=data.p[i]+6,z=data.p[i+2]+14,y=data.p[i+1],r=Math.hypot(x,z),ny=data.n[i+1];
   if(Math.abs(y-25)<1e-6&&Math.abs(r-6)<1e-6){
    if(Math.abs(ny)>.999)hardRim=true;
    if(Math.abs(ny)<.001)barrelNormals.add(Math.atan2(data.n[i+2],data.n[i]).toFixed(4));
   }
   const dy=y-46;if(dy<=.1||dy>=4.35||Math.abs((r/6)**2+(dy/4.5)**2-1)>1e-6)continue;
   const expected=V.unit([x/36,dy/20.25,z/36]);
   minAlignment=Math.min(minAlignment,V.dot(expected,data.n.slice(i,i+3)));
   latitudes.add(y.toFixed(4));azimuths.add(Math.atan2(z,x).toFixed(4));
  }
  return JSON.stringify([latitudes.size,azimuths.size,barrelNormals.size,hardRim,minAlignment,far.p.length/data.p.length]);
 })()`));
 assert.ok(samples[0]>=6&&samples[1]>=40&&samples[2]>=40);
 assert.ok(samples[3]&&samples[4]>.99999&&samples[5]<.22);
});
