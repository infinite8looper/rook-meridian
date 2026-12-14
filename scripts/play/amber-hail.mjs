// Use a real hail.json so the approach heading, hull, crew and voice queue
// survive. Measure projected geometry in the unmodified simulation.
import assert from 'node:assert/strict';
export default async function review(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor('vollHailCameraActive()');
 const inspect=async label=>{
  const boxes=await read(`(()=>{
   const r=renderer,s=expeditionState();
   const ships=[expeditionShip('defector0'),expeditionShip('defector1'),null].map(e=>{
    const axes=e?V.basis(e.yaw,e.pitch,e.roll):flight.direction,pos=e?e.pos:flight.pos;
    const scale=e?e.scale:pilotHullScale;
    const points=(e?shipMesh(e.model,skinFor(e)):shipMesh(ship().model,ship().livery)).p;
    let left=1,right=0,top=1,bottom=0;
    for(let i=0;i<points.length;i+=3){
     const q=r.project(mountToWorld(points.slice(i,i+3),pos,axes,scale));
     left=Math.min(left,q.x);right=Math.max(right,q.x);top=Math.min(top,q.y);bottom=Math.max(bottom,q.y);
    }
    const eye=V.unit(V.sub(r.cam.eye,pos));
    return {box:[left,top,right,bottom],sight:axes.map(a=>V.dot(a,eye))};
   });
   return {ships,age:s.age-s.wickReturn.closeAt};
  })()`);
  play.note(label+' '+JSON.stringify(boxes,(k,v)=>typeof v==='number'?+v.toFixed(3):v));
  await play.shot(label);
  for(const {box:[x,y,u,v]} of boxes.ships)assert.ok(x>0&&y>0&&u<1&&v<1,'Clipped hull during '+label);
 };
 for(const [age,name] of [[9,'arrival'],[14,'doubt'],[26,'record'],[40,'agreement']]){
  await play.waitFor('expeditionState().age-expeditionState().wickReturn.closeAt>='+age,40000);
  if(!await read('vollHailCameraActive()')){
   assert.ok(age>14,'Camera left before the reference frame');
   break;
  }
  await inspect(name);
 }
 play.assertNoErrors();
}
