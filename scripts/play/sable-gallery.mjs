// Framing study using the Sable save. Only the parked fighter and its
// assigned berth are staged. Launch drives the camera, shutter and HUD.
import assert from 'node:assert/strict';
import {giveShip} from './staging.mjs';
import {traceLaunch,checkTrace} from './sable-launch.mjs';

export default async function gallery(play){
 const slot=Number(process.env.SABLE_SLOT||0);
 assert.ok(slot===0||slot===1);
 await play.loadSave(process.env.AMBER_PILOT);
 await giveShip(play,0);
 await play.stage(i=>{p.cobaltBay=i},slot);
 await play.evaluate('('+traceLaunch+')()');
 await play.clickSelector('[data-action="launch"]');
 await play.waitFor("flight.sequence?.kind==='launch'");
 for(const [name,fraction] of [['shutter',.08],['guides',.45],['lip',.8],['release',1]]){
  await play.waitFor('!flight.sequence||flight.sequence.t>=flight.sequence.duration*'+fraction,18000);
  const status=await play.evaluate(`(()=>{
   const b=cobaltDockFrame(target(),${slot});
   return [flight.view,V.dot(b.axis,renderer.cam.basis[2]),V.dot(b.axis,flight.vel),
    V.dot(b.axis,V.sub(flight.pos,b.mount)),flight.sequence?.t,projectorIgnition()?.labels];
  })()`);
  play.note(name+' '+JSON.stringify(status));
  assert.ok(status[0]==='cockpit'&&status[1]>.999&&status[2]>=0);
  await play.shot(name);
 }
 await play.waitFor("mode==='flight'&&!projectorIgnition()",12000);
 await checkTrace(play);
 await play.wait(1200);
 await play.keyDown('KeyV');await play.wait(450);await play.shot('wake');
 await play.keyUp('KeyV');
 play.assertNoErrors();
}
