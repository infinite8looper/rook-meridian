// Canvas geometry diagnostic. At a fixed instant in the departure, the
// steel sleeve should completely occlude the stone behind it. Draw twice
// without advancing the simulation and compare the actual rendered pixels.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

export default async function lensLiner(play){
 const {pilot}=JSON.parse(await readFile(process.env.AMBER_PILOT,'utf8'));
 assert.equal(pilot.port,'Padua Base');
 for(const [port,label] of [['Padua Base','sable'],['Leiden Base','ivory']]){
  // The comparison pilot uses the same ship at the shorter open collar.
  await play.loadSave({...pilot,port});
  assert.ok(await play.evaluate("!renderer.gl&&ship().mooring==='medium'"),'Use --canvas and the Sable Kestrel');
  await play.clickSelector('[data-action="launch"]');
  await play.waitFor("flight.sequence?.kind==='launch'&&flight.sequence.t>.3",15000);
  const result=await play.stage(()=>{
   const mesh=renderer.mesh,ctx=renderer.ctx,{width:w,height:h}=renderer.canvas;
   const sample=()=>{
    approachFrame(0);
    return ctx.getImageData(0,0,w,Math.floor(h*.55)).data;
   };
   let skipped=0;
   try{
    const original=sample();
    renderer.mesh=function(key,...args){
     if(key==='Lens fragment '+flight.sequence.port.lensDocks){skipped++;return}
     return mesh.call(this,key,...args);
    };
    const exposed=sample();
    let changed=0;
    for(let i=0;i<original.length;i+=4){
     if(Math.abs(original[i]-exposed[i])+Math.abs(original[i+1]-exposed[i+1])+
        Math.abs(original[i+2]-exposed[i+2])>12)changed++;
    }
    return {changed,skipped,pixels:original.length/4};
   }finally{
    renderer.mesh=mesh;approachFrame(0);
   }
  });
  play.note(JSON.stringify({port,...result}));
  await play.shot(label+'-sleeve');
  assert.ok(result.skipped>0&&result.pixels>0);
  assert.equal(result.changed,0,'Buried stone crossed the viewing shaft at '+port);
  await play.waitFor("mode==='flight'",18000);
  assert.ok(await play.evaluate("flight.view==='cockpit'&&!lookingBack()&&V.dot(flight.vel,flight.direction[2])>0"));
 }
 play.assertNoErrors();
}
