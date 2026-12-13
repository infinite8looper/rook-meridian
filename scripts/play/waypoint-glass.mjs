// Framing check from the Veil-13 arrival. Aim the nose to move the same
// selected waypoint from the windshield onto the radio console.
import assert from 'node:assert/strict';

export default async function waypointGlass(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&flight.view==='cockpit'&&projectorSample");
 await play.stage(()=>{
  const e=obj();if(e?.kind!=='waypoint')throw Error('Expected an approach waypoint');
  focusId=e.id;flight.auto=null;flight.throttle=flight.speed=0;flight.vel=[0,0,0];
 });
 for(const [area,y] of [['window',.36],['radio',.755]]){
  await play.stage(y=>{
   const view=V.unit(V.sub(contactFix(target()),flight.pos));
   flight.yaw=Math.atan2(view[0],view[2]);flight.roll=0;
   flight.pitch=Math.asin(view[1])+Math.atan((2*y-1)*renderer.lens[1]);
   flight.direction=V.basis(flight.yaw,flight.pitch);
  },y);
  await play.wait(800);
  const sample=await play.evaluate(`(()=>{
   const e=target(),q=renderer.project(contactFix(e));
   const purple=layer=>{
    const data=layer.getContext('2d').getImageData(q.x*layer.width-15,q.y*layer.height-15,31,31).data;
    let n=0;
    for(let i=0;i<data.length;i+=4)if(data[i+3]>48&&data[i+2]-data[i]>23&&data[i]-data[i+1]>20)n++;
    return n;
   };
   return {name:e.name,y:q.y,glass:purple(canopyProjection.layer),shell:purple(projectorLayer),
    label:projectorSample.glass.split(',').includes(String(e.id))};
  })()`);
  play.note(JSON.stringify(sample));await play.shot(area);
  assert.ok(Math.abs(y-sample.y)<.025);
  assert.ok(sample.glass>=12&&sample.label,'Missing waypoint or caption on '+area);
  if(area==='radio')assert.ok(sample.shell>8,'Hidden diamond missing from the projection');
  else assert.equal(sample.shell,0);
 }
 play.assertNoErrors();
}
