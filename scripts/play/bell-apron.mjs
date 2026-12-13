// Fly from campaign-driver --bell-approach's mine-clear.json. Stand in
// the weighhouse after docking so both sides of the structure get checked.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeFlightReview} from './flight-review.mjs';
export default async function review(play){
 const frames=[],read=play.evaluate;
 const shot=async label=>{
  const state=await read("({mode,range:Math.round(dist(flight.pos,bellPort().pos)),tab:lastPortTab,view:flight.view,fps:Math.round(fps)})");
  play.note(label+' '+JSON.stringify(state));
  frames.push({label,file:await play.shot(label),note:state.mode==='station'?state.tab:state.view+' · '+state.range+' m'});
 };
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&!!bellPort()");
 await play.tap('KeyN');await play.waitFor("target()===bellPort()");
 await play.tap('F3');
 for(const [gap,label] of [[223,'Ore apron'],[179,'Boom and portal'],[150,'Receiving frame'],[107,'Inside the lock']]){
  await play.waitFor('dist(flight.pos,bellPort().pos)<'+gap,25000);
  await shot(label);
 }
 await play.waitFor("mode==='station'&&lastPortTab==='bell'",25000);
 await play.wait(1700);
 const camera=await read(`(()=>{
  const el=backdrop.querySelector('.story-camera'),r=el.getBoundingClientRect(),s=getComputedStyle(el);
  if(!s.backgroundImage.includes('bellwether-mine.webp')||s.backgroundSize!=='cover')return null;
  return {x:100*r.x/innerWidth,y:100*r.y/innerHeight,width:100*r.width/innerWidth,height:100*r.height/innerHeight,
    focusX:parseFloat(s.backgroundPositionX),focusY:parseFloat(s.backgroundPositionY)};
 })()`);
 assert.ok(camera,'Missing apron camera');
 await shot('At the rail');
 await play.clickSelector('[data-action="dock:bellWindow-hoist"]');
 await play.wait(1050);await shot('Ore hoist');
 assert.equal(await read('lastPortTab'),'bellWindow-hoist');
 await play.wait(2100);await shot('Returning skip');
 if(process.env.BELL_CYCLE==='1'){
  // Watch in real time. Collect the four turning points in the order the
  // crew reaches them, without setting the clock or moving the camera.
  const phase='worldClock*.21+.4',quarter=Math.PI/2;
  const start=Math.ceil(await read(phase)/quarter);
  for(let i=start;i<start+4;i++){
   await play.waitFor(phase+'>='+i*quarter,20000);
   const stop=['Lowered outbound','Far buffer','Lowered inbound','Near buffer'][i%4];
   const [travel,height]=await read("bellHoistPose(bellPort(),V.basis(),1).deck");
   assert.ok(Math.abs(height-(i%2?.41:.20))<.006,stop+' lift');
   assert.ok(Math.abs(travel-(.76+.89*Math.sin(i*quarter)))<.08,stop+' travel');
   await shot(stop);
  }
  for(const view of ['channel','berth','hoist']){
   await play.clickSelector('[data-action="dock:bellWindow-'+view+'"]');
   await play.waitFor("lastPortTab==='bellWindow-"+view+"'");
   await play.wait(450);await shot('View '+view);
  }
  await play.clickSelector('[data-action="dock:bell"]');
  await play.waitFor("lastPortTab==='bell'&&mode==='station'");
  await play.wait(900);await shot('Back at the rail');
 }
 const reference=fileURLToPath(new URL('../../assets/art/bellwether-mine.webp',import.meta.url));
 writeFlightReview(path.dirname(frames[0].file),frames,'Bellwether Mine',[
  {title:'Painted conversation · check framing and overlays',label:'At the rail',reference,camera},
  {title:'3D lock · compare materials and lighting from a different angle',label:'Receiving frame',reference},
  {title:'3D hoist · compare depth and wear from a different angle',label:'Ore hoist',reference}
 ]);
}
