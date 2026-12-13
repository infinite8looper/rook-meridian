// Observe the first call to showHUD. The next frame is too late to detect
// an instrument panel initialized without the saved ignition clock.
import assert from 'node:assert/strict';

export default async function resumeLaunch(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.clickSelector('[data-action="launch"]');
 const saves=[];
 for(const t of [.45,1.57,2.65,3.98,5.8]){
  await play.waitFor("flight.sequence?.kind==='launch'&&flight.sequence.t>="+t);
  const pilot=await read("save();JSON.parse(localStorage.getItem(slotKey(p.slot)))");
  assert.equal(pilot.cobaltClearance?.sequence.kind,'launch');
  saves.push(pilot);
 }
 for(const [index,pilot] of saves.entries()){
  await read(`(()=>{
   const original=showHUD;
   window.__firstPanel=null;
   showHUD=function(){
    if(mode==='approach'){
     showHUD=original;
     const s=flight.sequence,b=projectorIgnition();
     window.__firstPanel={view:flight.view,back:lookingBack(),at:s.t,
      phase:b?[b.focus,b.minor,b.labels,b.wires].findIndex(f=>f>0&&f<1):4,
      facing:V.dot(flight.direction[2],V.unit(V.sub(s.end,s.start)))};
    }
    return original();
   };
   return true;
  })()`);
  await play.loadSave(pilot);
  const first=await read('window.__firstPanel');
  play.note(JSON.stringify(first));
  assert.equal(first.at,pilot.cobaltClearance.sequence.t);
  assert.equal(first.phase,index);
  assert.ok(first.view==='cockpit'&&!first.back&&first.facing>.9999);
  assert.ok(await read("flight.view==='cockpit'&&V.dot(renderer.cam.basis[2],flight.direction[2])>.9999&&!lookingBack()"));
  await play.shot('resume-'+index);
 }
 await play.waitFor("mode==='flight'");
 assert.ok(await read("flight.view==='cockpit'&&V.dot(flight.vel,flight.direction[2])>0"));
 play.assertNoErrors();
}
