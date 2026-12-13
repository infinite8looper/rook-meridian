// A comparison camera for contact-hauler.webp. Follow the real post circuit
// from the Waylark. Only the observer is staged, never the tender or lighting.
import assert from 'node:assert/strict';

export default async function inspectMailboat(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&!!hearthPacket()&&!!projectorSample");
 for(const [name,x,y,z] of [['beam',-1,.06,0],['bow',-.75,.35,.67],['stern',.64,.22,-.8],['keel',.5,-.8,-.26]]){
  await play.stage((x,y,z)=>{
   const e=hearthPacket();
   flight.speed=flight.throttle=flight.controlBank=flight.roll=0;flight.auto=null;flight.vel=[0,0,0];
   focusId=null;
   const start=simTime,token=window.hullTake=(window.hullTake||0)+1;
   function place(){
    if(token!==window.hullTake||simTime-start>4)return;
    const u=V.basis(e.yaw,e.pitch,e.roll),n=V.unit(mountToWorld([-x,-y,-z],[0,0,0],u,1));
    flight.yaw=Math.atan2(n[0],n[2]);flight.pitch=Math.asin(n[1])-.17;
    const [right,up]=V.basis(flight.yaw,flight.pitch);
    flight.roll=Math.atan2(V.dot(V.mul(u[1],-1),right),V.dot(up,u[1]));
    flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
    flight.pos=V.sub(e.pos,V.mul(n,29));
    requestAnimationFrame(place);
   }
   place();
  },x,y,z);
  await play.wait(600);
  const state=await play.evaluate('({q:renderer.project(hearthPacket().pos),triangles:renderer.projectorContacts.get(hearthPacket())?.mesh.p.length/9})');
  play.note(JSON.stringify({name,...state}));
  await play.shot(name);
  assert.ok(state.q.z>15&&state.q.x>.4&&state.q.x<.6&&state.triangles>0);
 }
 play.assertNoErrors();
}
