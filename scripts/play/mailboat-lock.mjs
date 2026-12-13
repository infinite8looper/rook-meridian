// Select the actual Hearth mailboat and place only the observer abeam.
// Night Sort keeps its circuit, speed and helm. From here steer with the mouse.
// Measure the finished shell against this frame's hull vertices, independent
// of whether the background emitter happened to refresh on that frame.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export default async function mailboatLock(play,{onApproach}={}){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&!!hearthPacket()&&!!projectorSample");
 const [w,h]=await play.evaluate('[innerWidth,innerHeight]');
 await play.stage(()=>{
  const e=hearthPacket(),yaw=Math.atan2(-e.vel[2],e.vel[0]);
  const [right,up,nose]=V.basis(yaw);
  flight.pos=V.sub(e.pos,V.add(V.mul(nose,230),V.add(V.mul(right,-32),V.mul(up,28))));
  flight.yaw=yaw;flight.pitch=flight.roll=flight.controlBank=0;
  flight.direction=V.basis(yaw);flight.auto=null;flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  focusId=e.id;
 });
 await play.wait(300);
 const pilot=await play.evaluate("(()=>{save();return JSON.parse(localStorage.getItem(slotKey('classic')))})()");
 await writeFile(join(play.output,'abeam.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 // Begin the live take only after the observer has reached the starting mark.
 if(onApproach)await onApproach();
 await play.stage(()=>{
  const rows=window.mailboatRows=[],e=target(),start=e.pos.slice(),t0=simTime;
  let prev;
  function measure(){
   const w=overlay.clientWidth,h=overlay.clientHeight;
   const q=renderer.project(e.pos),shape=renderer.projectorContacts.get(e),optics=cockpitOptics(w,h,{aft:false});
   // The Waylark's lower housing spans the middle of this band, even
   // at full bank. No calls to the seat animation from the observer.
   const solid=q.x>.11&&q.x<.89&&q.y>.62&&q.y<.85;
   const row={x:q.x,y:q.y,bank:flight.controlBank,travel:dist(e.pos,start),cached:prev===projectorSample,
    tag:projectorSample.glass.split(',').includes(String(e.id)),solid};
   prev=projectorSample;
   if(shape&&solid&&q.z>0){
    const layer=projectorLayer,sw=layer.width,sh=layer.height;
    const x=Math.floor(q.x*sw)-56,y=Math.floor(q.y*sh)-56;
    const data=layer.getContext('2d').getImageData(x,y,112,112).data;
    const points=hullWireSections(shape.mesh).flat().map(v=>{
     const worldPoint=mountToWorld(v.map((n,i)=>n*shape.scale[i]),e.pos,shape.basis,1);
     const [a,b]=optics.contact(renderer.project(worldPoint));
     return [Math.round(a*sw/w)-x,Math.round(b*sh/h)-y];
    });
    // Night Sort has a gold wireframe. Neither the green lock corners
    // nor the muted teal grid may count as the ship itself.
    const hit=([a,b])=>{
     for(let j=b-2;j<=b+2;j++)for(let i=a-2;i<=a+2;i++){
      if(i<0||i>=112||j<0||j>=112)continue;
      const p=(j*112+i)*4;
      if(data[p+3]>33&&data[p]-data[p+2]>40&&data[p+1]>130)return true;
     }
     return false;
    };
    row.share=points.filter(hit).length/points.length;
   }
   rows.push(row);
   if(simTime<t0+5&&rows.length<400)requestAnimationFrame(measure);
  }
  measure();
 });
 await play.shot('glass');
 await play.mouseMove(w*.5,h*.5);
 if(!await play.evaluate('flight.mouseFlight'))await play.tap('Space');
 await play.mouseMove(w*.65,h*.31);
 await play.waitFor("renderer.project(target().pos).y>.68",2500,10);
 await play.mouseMove(w*.5,h*.5);
 await play.shot('turn');await play.wait(480);await play.shot('sill');
 await play.mouseMove(w*.48,h*.77);
 await play.waitFor("renderer.project(target().pos).y<.41",2000,10);
 await play.mouseMove(w*.5,h*.5);
 await play.shot('return');
 const rows=await play.evaluate('mailboatRows');
 const masked=rows.filter(r=>r.share!=null);
 const scores=masked.map(r=>r.share).sort((a,b)=>a-b);
 const result={frames:rows.length,missingTags:rows.filter(r=>!r.tag).length,measured:masked.length,
  cached:masked.filter(r=>r.cached).length,travel:rows.at(-1).travel,min:scores[0],p10:scores[Math.floor(scores.length*.1)],
  median:scores[Math.floor(scores.length*.5)],sample:rows.filter((r,i)=>i%16===0)};
 play.note(JSON.stringify(result));
 assert.ok(result.travel>30&&rows.some(r=>Math.abs(r.bank)>.04));
 assert.ok(rows[0].y<.45&&rows.at(-1).y<.45&&masked.length>=5);
 assert.equal(result.missingTags,0);
 assert.ok(result.min>.65&&result.p10>.92,'The gold wireframe fell behind the mailboat');
 await play.tap('Space');
 await play.tap('KeyP');
 await play.waitFor("radio?.speaker?.includes('Ira Noll')",4000);
 await play.tap('F4');
 await play.waitFor("flight.auto===hearthPacket().id&&flight.autoMode==='formation'",3000);
 await play.wait(3600);
 await play.shot('formation');
 assert.ok(await play.evaluate('target()===hearthPacket()&&flight.auto===focusId'));
 play.assertNoErrors();
}
