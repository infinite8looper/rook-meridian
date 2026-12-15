// Replay docked saves through clearance and the end of the launch. Track the
// whole viewing cone, including ships whose destination is somewhere else.
// This checks motion in the simulation. Use the browser to check presentation.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from './seed-chapter.mjs';

const [rate,...files]=process.argv.slice(2),hz=Number(rate);
const watch=files[0]==='--watch';
if(watch)files.shift();
const height=watch&&files[0]==='--4k'?2160:1080;
if(height===2160)files.shift();
const seed=files[0]?.startsWith('--seed=')?files.shift().slice(7):null;
assert.ok(hz>=15&&hz<=240&&files.length,'node scripts/play/launch-traffic.mjs 60 [--watch [--4k]] [--seed=name] booked.json [other-port.json ...]');
for(const file of files){
 const {pilot}=JSON.parse(readFileSync(file,'utf8'));
 const {run}=game();
 const result=run(`(()=>{
  let camera;
  const replaySeed=${JSON.stringify(seed)};
  if(replaySeed)Math.random=seeded(replaySeed);
  renderWorld=cam=>{camera=cam};
  mountViewer=overlayFlight=resizeOverlay=()=>{};
  renderPortVista=()=>{camera=dockVista.camera};
  const saved=${JSON.stringify(pilot)},hz=${hz},dt=1/hz;
  localStorage.setItem(slotKey(saved.slot),JSON.stringify(saved));
  doAction('slot:'+saved.slot);
  const watch=${watch},track=new Map(),rig=mode==='station'&&dockedWalkerRig();
  if(mode==='station'&&!dockVista&&!rig)doAction('dock:concourse');
  if(!rig&&(!dockVista||dockVista.plan.surface))throw Error('Expected a docked pilot at a space station');
  const halfHeight=${height}/2;
  if(watch){
   doAction(rig?'dock:skidWindow':'apron');
   renderer={canvas:{height:halfHeight*2}};
  }
  let peakStep=0,peakChange=0,fastest,skipped=0;
  let tipStep=0,tipChange=0;
  const ends=new Map();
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
    if(mode==='station'&&rig){
     if(t===worldClock){worldClock+=dt;advanceDockedClaimTraffic(dt)}
     renderWalkerTransfer(rig,dt);
    }else if(mode==='station')updatePortVista(dt,t===worldClock);
   }else if(mode==='approach')approachFrame(dt);
   else throw Error('Unexpected mode '+mode);
   const presented=!!camera;
   if(camera)frames++;
   else if(watch&&rig)throw Error('Missed a loading rail frame');
   else if(watch)camera=dockVista.camera;
   else continue;
   for(const [e,prev,speed] of before){
    if(!moving(e))continue;
    const rel=V.sub(e.pos,camera.eye),gap=V.len(rel)-e.r;
    if(gap<clearance){clearance=gap;nearestShip=e.name}
    const [x,y,z]=camera.basis.map(axis=>V.dot(axis,rel));
    if(z<0||Math.abs(x)>z*1.22+e.r||Math.abs(y)>z*.62+e.r)continue;
    seen.add(e.id);
    // Follow the bow and stern at the hull's bounding radius too. A fast
    // reversal of the helm can be completely invisible at the centre.
    if(watch){
     const axis=V.basis(e.yaw,e.pitch,e.roll)[2],lens=Math.tan(camera.fov/2);
     for(const end of [-1,1]){
      const point=V.add(rel,V.mul(axis,end*e.r));
      const [u,v,w]=camera.basis.map(a=>V.dot(a,point));
      if(w<=0||Math.abs(u)>w*1.22||Math.abs(v)>w*lens)continue;
      const key=e.id+'/'+end,old=ends.get(key),q={frame:i,x:halfHeight*u/(w*lens),y:halfHeight*v/(w*lens)};
      if(old?.frame===i-1){
       q.dx=q.x-old.x;q.dy=q.y-old.y;
       const step=Math.hypot(q.dx,q.dy);
       tipStep=Math.max(tipStep,step);
       if(step>.5&&!presented)skipped++;
       if(old.dx!=null)tipChange=Math.max(tipChange,Math.hypot(q.dx-old.dx,q.dy-old.dy));
      }
      ends.set(key,q);
     }
    }
    // A bounding sphere can enter the cone long before the hull centre.
    // Only measure projected motion when the centre is actually on screen.
    if(watch&&z>0&&Math.abs(x)<z*1.22&&Math.abs(y)<z*Math.tan(camera.fov/2)){
     const focal=halfHeight/Math.tan(camera.fov/2),old=track.get(e);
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
  return {port,mode,frames,count:seen.size,clearance,nearestShip,gaps,peakStep,peakChange,fastest,skipped,tipStep,tipChange};
 })()`,120000);
 const {port,mode,frames,count,clearance,nearestShip,gaps}=result;
 console.log(port,hz+' Hz',frames+' draws',count+' in cone',nearestShip?clearance.toFixed(1)+' m to '+nearestShip:'no traffic',JSON.stringify(gaps));
 if(watch){
  console.log(height+'p peak',result.peakStep.toFixed(2),'px per frame for',result.fastest||'no crossings',
   '· largest change',result.peakChange.toFixed(2),'px per frame²');
  console.log('Bow and stern peak',result.tipStep.toFixed(2),'px per frame · largest change',result.tipChange.toFixed(2),'px per frame²');
  assert.equal(result.skipped,0,'Visible motion skipped a redraw at '+port);
 }
 assert.equal(mode,watch?'station':'flight','Unexpected final mode at '+port);
 assert.ok(frames>=hz,'Too few views to measure');
 assert.ok(clearance>0,'Traffic entered the camera at '+port);
 assert.equal(Object.keys(gaps).length,0,'Moving traffic stalled at '+port);
}
