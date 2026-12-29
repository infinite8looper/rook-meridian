// Inspect both faces of each shutter with the flight renderer at the
// approach and launch sockets. Run the same cameras with --canvas.
import assert from 'node:assert/strict';
export default async function shutters(play){
 await play.freeFlight();
 await play.waitFor("mode==='flight'");
 await play.stage(()=>{
  arrive('Omega-5');
  p.rep.Corsairs=p.rep['Red Hessians']=0;
  const open=shutterOpening;
  shutterOpening=(port,slot)=>port===window.icePort&&slot===0?window.testOpening:open(port,slot);
  const regular=flightCamera;
  flightCamera=dt=>window.iceCam||regular(dt);
 });
 for(const type of ['cadiz','ronneburg']){
  for(const [label,opening,view] of [['closed',0,'out'],['parting',.46,'out'],['open',1,'out'],['landing',1,'in']]){
   const actual=await play.stage((type,fraction,view)=>{
    const port=window.icePort=world.find(e=>e.rift5Docks===type);
    window.testOpening=fraction;
    const b=cobaltDockFrame(port,0,null),eye=view==='out'?b.mount:V.add(b.mouth,V.mul(b.axis,34));
    flight.pos=eye.slice();flight.vel=[0,0,0];flight.throttle=0;
    window.iceCam=lookAt(eye,view==='out'?b.entry:b.mount,1.2,b.basis[1]);
    return shutterOpening(port,0);
   },type,opening,view);
   assert.equal(actual,opening);
   await play.wait(480);
   await play.shot(type+'-'+label);
  }
 }
 play.assertNoErrors();
}
