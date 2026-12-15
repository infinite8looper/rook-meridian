// Replay docked saves through clearance and the end of the launch. Track the
// whole viewing cone, including ships whose destination is somewhere else.
// This checks motion in the simulation. Use the browser to check presentation.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from './seed-chapter.mjs';

const [rate,...files]=process.argv.slice(2),hz=Number(rate);
assert.ok(hz>=15&&hz<=240&&files.length,'node scripts/play/launch-traffic.mjs 60 booked.json [other-port.json ...]');
for(const file of files){
 const {pilot}=JSON.parse(readFileSync(file,'utf8'));
 const {run}=game();
 const result=run(`(()=>{
  let camera;
  renderWorld=cam=>{camera=cam};
  mountViewer=overlayFlight=resizeOverlay=()=>{};
  renderPortVista=()=>{camera=dockVista.camera};
  const saved=${JSON.stringify(pilot)},hz=${hz},dt=1/hz;
  localStorage.setItem(slotKey(saved.slot),JSON.stringify(saved));
  doAction('slot:'+saved.slot);
  if(mode==='station'&&!dockVista)doAction('dock:concourse');
  if(!dockVista||dockVista.plan.surface)throw Error('Expected a docked pilot at a space station');
  const port=DisplayNames.text(p.port),gaps={},seen=new Set();
  let frames=0,clearance=Infinity,nearestShip;
  const moving=e=>isFlightVessel(e)&&e.kind==='traffic'&&!e.mission;
  for(let i=0;i<65*hz&&mode!=='flight';i++){
   // Let other ships get underway before requesting a launch.
   if(i===Math.round(5.5*hz))doAction('launch');
   const before=world.filter(moving).map(e=>[e,e.pos.slice(),V.len(e.vel)]);
   camera=null;
   if(mode==='station'){
    const t=worldClock;
    updatePortDeparture(dt);
    if(mode==='station')updatePortVista(dt,t===worldClock);
   }else if(mode==='approach')approachFrame(dt);
   else throw Error('Unexpected mode '+mode);
   if(!camera)continue;
   frames++;
   for(const [e,prev,speed] of before){
    if(!moving(e))continue;
    const rel=V.sub(e.pos,camera.eye),gap=V.len(rel)-e.r;
    if(gap<clearance){clearance=gap;nearestShip=e.name}
    const [x,y,z]=camera.basis.map(axis=>V.dot(axis,rel));
    if(z<0||Math.abs(x)>z*1.22+e.r||Math.abs(y)>z*.62+e.r)continue;
    seen.add(e.id);
    if(speed>3&&V.len(e.vel)>3&&dist(e.pos,prev)<1e-6){
     const name=e.id+' '+e.name;
     gaps[name]=(gaps[name]||0)+1;
    }
   }
  }
  return {port,mode,frames,count:seen.size,clearance,nearestShip,gaps};
 })()`,120000);
 const {port,mode,frames,count,clearance,nearestShip,gaps}=result;
 console.log(port,hz+' Hz',frames+' draws',count+' in cone',nearestShip?clearance.toFixed(1)+' m to '+nearestShip:'no traffic',JSON.stringify(gaps));
 assert.equal(mode,'flight','Launch did not finish at '+port);
 assert.ok(frames>=hz,'Too few views to measure');
 assert.ok(clearance>0,'Traffic entered the camera at '+port);
 assert.equal(Object.keys(gaps).length,0,'Moving traffic stalled at '+port);
}
