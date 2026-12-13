// Rear-view counterpart of mailboat-lock. Turn only the observer away
// from the working boat. All motion while holding V belongs to the pilot AI.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export default async function mailboatAft(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&!!hearthPacket()&&!!projectorSample");
 await play.stage(()=>{
  const e=hearthPacket(),yaw=Math.atan2(-e.vel[2],e.vel[0])+Math.PI;
  const [right,up,nose]=V.basis(yaw);
  flight.pos=V.add(e.pos,V.add(V.mul(nose,370),V.add(V.mul(right,-60),V.mul(up,-12))));
  flight.yaw=yaw;flight.pitch=flight.roll=flight.controlBank=0;
  flight.direction=V.basis(yaw);flight.auto=null;flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  focusId=e.id;
 });
 const pilot=await play.evaluate("(()=>{save();return JSON.parse(localStorage.getItem(slotKey('classic')))})()");
 await writeFile(join(play.output,'astern.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 await play.keyDown('KeyV');
 await play.waitFor("ui.hasAttribute('data-aft')&&projectorSample?.aft&&target()===hearthPacket()");
 const rows=[];
 try{
  for(let i=0;i<9;i++){
   await play.wait(145);
   const row=await play.stage(()=>{
    const e=target(),q=renderer.project(e.pos),s=projectorScale(overlay.clientWidth,overlay.clientHeight);
    const w=overlay.clientWidth*s,h=overlay.clientHeight*s;
    const [rx,ry]=shipLockExtent(e,q.x*w,q.y*h,w,h,10);
    const corners=ctx=>[-1,1].flatMap(dx=>[-1,1].map(dy=>{
     const x=(q.x+dx*(rx-3)/w)*ctx.canvas.width,y=(q.y+dy*(ry-3)/h)*ctx.canvas.height;
     const pixels=ctx.getImageData(x-7,y-7,15,15).data;
     let ink=0;
     for(let j=0;j<pixels.length;j+=4){
      if(pixels[j+3]>40&&pixels[j+1]-pixels[j]>40&&pixels[j+1]-pixels[j+2]>15)ink++;
     }
     return ink;
    }));
    const shell=corners(projectorLayer.getContext('2d'));
    return {x:q.x,y:q.y,depth:q.z,ink:corners(pen).map((v,k)=>v+shell[k]),
     name:projectorSample?.glass.split(',').includes(String(e.id)),aft:lookingBack()};
   });
   rows.push(row);
   if(i%4===0)await play.shot('aft-'+i);
  }
 }finally{await play.keyUp('KeyV')}
 play.note(JSON.stringify(rows));
 assert.ok(rows.every(r=>r.depth>0&&r.aft&&r.name&&r.ink.every(n=>n>6)));
 assert.ok(Math.abs(rows.at(-1).x-rows[0].x)>.05);
 await play.waitFor("!lookingBack()&&!projectorSample?.aft&&target()===hearthPacket()");
 await play.shot('forward');
 play.assertNoErrors();
}
