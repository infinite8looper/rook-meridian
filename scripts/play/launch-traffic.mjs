// Replay docked saves through clearance and the end of the launch. Track the
// whole viewing cone, including ships whose destination is somewhere else.
// This checks motion in the simulation. Use the browser to check presentation.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from './seed-chapter.mjs';

const [rate,...files]=process.argv.slice(2),hz=Number(rate);
const watch=files[0]==='--watch';
if(watch)files.shift();
assert.ok(hz>=15&&hz<=240&&files.length,'node scripts/play/launch-traffic.mjs 60 [--watch] booked.json [other-port.json ...]');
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
  const watch=${watch},track=new Map();
  if(watch)doAction('apron');
  let peakStep=0,peakChange=0,fastest,skipped=0;
  const port=DisplayNames.text(p.port),gaps={},seen=new Set();
  let frames=0,clearance=Infinity,nearestShip;
  const moving=e=>isFlightVessel(e)&&e.kind==='traffic'&&!e.mission;
  for(let i=0;i<65*hz&&mode!=='flight';i++){
   // Let other ships get underway before requesting a launch.
   if(!watch&&i===Math.round(5.5*hz))doAction('launch');
   const before=world.filter(moving).map(e=>[e,e.pos.slice(),V.len(e.vel)]);
   camera=null;
   if(mode==='station'){
    const t=worldClock;
    updatePortDeparture(dt);
    if(mode==='station')updatePortVista(dt,t===worldClock);
   }else if(mode==='approach')approachFrame(dt);
   else throw Error('Unexpected mode '+mode);
   const presented=!!camera;
   if(camera)frames++;
   else if(watch)camera=dockVista.camera;
   else continue;
   for(const [e,prev,speed] of before){
    if(!moving(e))continue;
    const rel=V.sub(e.pos,camera.eye),gap=V.len(rel)-e.r;
    if(gap<clearance){clearance=gap;nearestShip=e.name}
    const [x,y,z]=camera.basis.map(axis=>V.dot(axis,rel));
    if(z<0||Math.abs(x)>z*1.22+e.r||Math.abs(y)>z*.62+e.r)continue;
    seen.add(e.id);
    // A bounding sphere can enter the cone long before the hull centre.
    // Only measure projected motion when the centre is actually on screen.
    if(watch&&z>0&&Math.abs(x)<z*1.22&&Math.abs(y)<z*Math.tan(camera.fov/2)){
     const focal=540/Math.tan(camera.fov/2),old=track.get(e);
     const q={frame:i,x:focal*x/z,y:focal*y/z};
     if(old?.frame===i-1){
      q.dx=q.x-old.x;q.dy=q.y-old.y;
      const step=Math.hypot(q.dx,q.dy);
      if(step>peakStep){peakStep=step;fastest=e.name}
      if(old.dx!=null)peakChange=Math.max(peakChange,Math.hypot(q.dx-old.dx,q.dy-old.dy));
      if(step>.5&&!presented)skipped++;
     }
     track.set(e,q);
    }
    if(speed>3&&V.len(e.vel)>3&&dist(e.pos,prev)<1e-6){
     const name=e.id+' '+e.name;
     gaps[name]=(gaps[name]||0)+1;
    }
   }
  }
  return {port,mode,frames,count:seen.size,clearance,nearestShip,gaps,peakStep,peakChange,fastest,skipped};
 })()`,120000);
 const {port,mode,frames,count,clearance,nearestShip,gaps}=result;
 console.log(port,hz+' Hz',frames+' draws',count+' in cone',nearestShip?clearance.toFixed(1)+' m to '+nearestShip:'no traffic',JSON.stringify(gaps));
 if(watch){
  console.log('1080p peak',result.peakStep.toFixed(2),'px per frame for',result.fastest||'no crossings',
   '· largest change',result.peakChange.toFixed(2),'px per frame²');
  assert.equal(result.skipped,0,'Visible motion skipped a redraw at '+port);
 }
 assert.equal(mode,watch?'station':'flight','Unexpected final mode at '+port);
 assert.ok(frames>=hz,'Too few views to measure');
 assert.ok(clearance>0,'Traffic entered the camera at '+port);
 assert.equal(Object.keys(gaps).length,0,'Moving traffic stalled at '+port);
}
