// Fixed inspection cameras in the actual Juniper sky. Use gate-wing for timing
// and aft-ink for a pilot's view with the glass, labels and formation intact.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export default async function choirHousing(play){
 await play.loadSave(process.env.AMBER_PILOT);
 const view=(eye,aim)=>play.evaluate(`(()=>{
  const e=evacGate();
  if(!e?.choirGate)throw Error('Expected the open Juniper evacuation gate');
  const b=V.basis(e.yaw,e.pitch,e.roll),point=p=>mountToWorld(p,e.pos,b,e.scale);
  renderWorld(lookAt(point(${JSON.stringify(eye)}),point(${JSON.stringify(aim)}),.95,b[1]),true);
  return renderer.canvas.toDataURL('image/png').split(',')[1];
 })()`);
 await view([0,0,7],[0,0,0]);
 await play.wait(550);
 for(const [name,eye,aim] of [
  ['front',[0,0,7],[0,0,0]],['return',[4,1,-5],[0,0,0]],
  ['well',[1,-1.1,1.7],[.25,-1.93,0]]
 ]){
  const data=await view(eye,aim);
  await writeFile(join(play.output,name+'.png'),Buffer.from(data,'base64'));
 }
}
