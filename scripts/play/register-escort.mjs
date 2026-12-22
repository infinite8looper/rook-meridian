// Run a staged Kingfisher from the assembly beacon to the final berth.
// Steering follows the pilot's projected lead point, like escort-check.
// The VM advances real shield, hull, equipment and mission handlers.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';

function pilot(){
 mountViewer=renderPortVista=()=>{};
 Math.random=seeded('register-crossing');
 renderer.project=SpaceRenderer.prototype.project;
 const rows=[],tap=k=>keyFlight(k,{});
 let index=0,seconds=0,detour=false,last='',paid=0;
 const capture=event=>rows.push({flightSeconds:Math.round(seconds),event,system:DisplayNames.text(p.system),
  chapter:p.mission?p.chapter+1:null,port:DisplayNames.text(p.port),projector:Math.round(100*projectorIntegrity()),
  step:p.mission?.step,kind:step()?.kind,hull:Math.floor(p.hull),shield:Math.floor(p.shield),bats:p.bats,bots:p.bots,kills:p.kills,credits:p.credits});
 function stage(){
  p=newPilot('register');p.chapter=11;p.system=Story[11].system;p.port=null;
  p.ship=U.ships.findIndex(h=>h.name==='Kingfisher');
  p.up.armor=3;p.up.shield=3;p.up.reactor=2;
  p.gun=U.guns.findIndex(g=>g.name==='Tuned Hooktooth');p.mounts=Array(4).fill(p.gun);
  p.gunStock={[p.gun]:4};p.credits=67389;p.bats=p.bots=ship().repairCapacity;
  p.hull=maxHull();p.shield=maxShield();p.visited.push(p.system);
  spawnLocal();enterFlight();startMission('story',11);advanceScene(true);capture('staged');
 }
 const contact=e=>e&&!e.dead&&e.kind==='enemy'&&e.mission&&isHostile(e)&&sensorVisible(e);
 function engage(){
  if(!flight.mouseFlight)tap('Space');
  if(!contact(target()))tap('KeyR');
  const e=target();if(!contact(e))return;
  const g=gun(),d=dist(e.pos,flight.pos);
  renderer.cam=flightCamera(1/30);const h=Math.tan(renderer.cam.fov/2);renderer.lens=[1.6*h,h];
  const point=aimSolution(e,g.projectileSpeed||600,flight.pos,!!g.beam)||e.pos;
  const q=renderer.project(point);
  const [x,y,z]=flight.direction.map(v=>V.dot(v,V.sub(point,flight.pos)));
  const inside=q.z>0&&q.x>0&&q.y>0&&q.x<1&&q.y<1;
  const limit=n=>clamp(3*n,-.94,.94);
  Object.assign(mouse,{inside:true,x:inside?2*q.x-1:limit(Math.atan2(x,z)),y:inside?2*q.y-1:-limit(Math.atan2(y,Math.hypot(x,z)))});
  if(inside&&d<g.range*.97&&flight.energy>6)keys.add('KeyJ');
  if(inside&&index%45===0&&p.missiles&&d<1400)tap('KeyQ');
  if(d>710)keys.add('KeyW');
  if(d>1500&&z>0)keys.add('Tab');
  if(d<480||z<0)keys.add('KeyS');
  if(d<950)keys.add(Math.floor(index/48)%2?'KeyA':'KeyD');
 }
 function tick(service){
  keys.clear();index++;
  const st=step();
  const phase=[mode,p.chapter,p.system,p.mission?.step].join('.');
  if(phase!==last){
   capture(mode);last=phase;
   if(mode==='flight'&&p.system===p.mission?.system&&st){
    save();exportStage((p.chapter+1)+'-'+st.kind,localStorage.getItem(slotKey('register')));
   }
  }
  if(mode==='cine'){advanceScene(true);return}
  if(mode==='approach'){finishApproach();return}
  if(mode==='station'){
   if(flight.portRequest)return updatePortDeparture(.1);
   if(!service||paid||p.chapter!==12)throw Error('Unexpected berth '+p.port);
   const before=p.credits;
   doAction('service');doAction('supply:repair');
   for(const kind of ['bots','bats'])for(let i=0;i<8&&p[kind]<ship().repairCapacity;i++)doAction('supply:'+kind);
   paid=before-p.credits;capture('paid');
   save();startPilot('register');capture('restored');doAction('launch');return;
  }
  if(mode!=='flight')return;
  if(index%15===0&&!transit&&!warp){
   if(p.bats&&p.shield<.45*maxShield())tap('KeyF');
   if(p.bots&&p.hull<.79*maxHull())tap('KeyG');
  }
  if(st?.kind==='kill'&&p.system===p.mission.system)engage();
  else{
   if(flight.mouseFlight)tap('Space');
   if(!transit&&!warp&&index%5===0&&(!detour||paid)){
    const stop=service&&!paid&&valeServiceOffer(),next=stop||valeHelmControl();
    if(stop){detour=true;capture('detour')}
    if(next)doAction(next.action);
   }
  }
  if(mode==='flight'){
   // Accelerate only the sampling interval between systems. The
   // simulation still owns the flight, lane and crossing clocks.
   const dt=p.system===p.mission?.system?1/30:.1;
   const lead=st?.kind==='escort'?obj():null;
   updateFlight(dt);seconds+=dt;
   if(lead?.kind==='escort'){
    if(lead.dead||lead.health<=0)throw Error('Convoy lost at '+seconds+' seconds');
    if(step()!==st)rows.at(-1).leadHullAtExit=Math.floor(lead.health);
   }
  }
 }
 return {stage,capture,rows,tick};
}

// Optional exports use new names only. No browser slots are opened.
export function flyRegisterEscort(service=false,out){
 const {run,context}=game();
 const route=service?'service':'direct';
 context.exportStage=(name,json)=>{
  if(out)writeFileSync(join(out,route+'-'+name+'.json'),json,{flag:'wx'});
 };
 run('const helm=('+pilot.toString()+')();helm.stage()');
 function flyThrough(n){
  for(let i=0;i<15&&run('p.chapter')<n&&run('mode')!=='dead';i++)
   run(`for(let i=0;i<2400&&mode!=='dead'&&p.chapter<${n};i++)helm.tick(${!!service})`,120000);
  if(run('p.chapter')!==n)throw Error(route+' interrupted: '+run('JSON.stringify({mode,orders:assignmentText(),rows:helm.rows})'));
  run("advanceScene(true);helm.capture('complete')");
 }
 flyThrough(12);
 run("save();startPilot('register')");
 assert.equal(run('valeHelmControl()?.key'),'radio');
 flyThrough(13);
 assert.ok(run("!p.mission&&p.port===Story[12].steps.at(-1).targetName"));
 const rows=JSON.parse(run('JSON.stringify(helm.rows)'));
 const escorts=rows.filter(e=>e.kind==='escort');
 assert.deepEqual(escorts.map(e=>e.chapter),[12,13]);
 assert.ok(escorts.every(e=>e.leadHullAtExit>0),'each convoy lead must survive');
 assert.equal(rows.at(-1).kills,10);
 assert.ok(rows.some(e=>e.hull<rows[0].hull),'expected live damage');
 const paid=rows.findIndex(e=>e.event==='paid');
 assert.equal(paid>0,service);
 if(service){
  const receipt=rows[paid],restored=rows[paid+1];
  assert.equal(restored.event,'restored');
  assert.ok(receipt.credits<rows[paid-1].credits&&receipt.bats>rows[paid-1].bats);
  assert.equal(receipt.projector,100);
  for(const field of ['port','credits','hull','bots','bats','projector','step','chapter'])assert.equal(restored[field],receipt[field],field);
 }
 return {route,rows};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(!['direct','service'].includes(process.argv[2]))throw Error('Use direct or service, optionally followed by an empty pilot directory');
 console.log(JSON.stringify(flyRegisterEscort(process.argv[2]==='service',process.argv[3]),null,2));
}
