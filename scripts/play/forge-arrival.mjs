// Start from the inspector's actual release, kettle-clear.json.
import assert from 'node:assert/strict';

export default async function forgeArrival(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("expeditionLeg()==='kesselPapers'&&target()===kesselPortal()"));
 await play.tap('F3');
 await play.waitFor("transit?.e===kesselPortal()",25000);
 await play.waitFor("jumpArrival&&p.system==='Frankfurt'&&!transit",20000,20);
 const sample=await read(`(()=>{
  const marta=expeditionShip('marta'),ink=canopyProjection.layer;
  const q=renderer.project(marta.pos),x=Math.round(q.x*ink.width),y=Math.round(q.y*ink.height);
  const data=ink.getContext('2d').getImageData(x-60,y-60,120,120).data;
  let green=0;
  for(let i=0;i<data.length;i+=4){
   if(data[i+3]>200&&data[i+1]-data[i]>40&&data[i+1]-data[i+2]>15)green++;
  }
  return {age:jumpArrival?.age,target:target()?.name,green,line:radio?.line||'',
   tag:projectorSample.glass.split(',').includes(String(marta.id))};
 })()`);
 play.note(JSON.stringify(sample));await play.shot('release');
 assert.match(sample.target,/Marta Seifert/);
 assert.doesNotMatch(sample.line,/Travel to|Line up on the blue lights/);
 assert.ok(sample.age<.55&&sample.tag&&sample.green>20,'Marta’s sight must be readable before the mist clears');
 await play.waitFor("radio?.speaker==='Marta Seifert'&&target()===kesselLane()",12000);
 await play.shot('first-lane');play.assertNoErrors();
}
