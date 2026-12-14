// Use the same Kestrel as sable-launch.mjs. Measure the light in the final
// layer twice in one animation frame, with and without the casting response.
import assert from 'node:assert/strict';

function sampleCasting(){
 const w=innerWidth,h=innerHeight,layout=w<h?'portrait':false;
 const frame=pilotPlateFrame(w,h),mask=projectorMask(frame,layout),metal=mask.metal;
 const blank=document.createElement('canvas');
 blank.width=metal.width;blank.height=metal.height;
 const {width,height}=projectorLayer;
 const draw=()=>{
  drawCockpitProjector(w,h,frame,layout);
  return projectorLayer.getContext('2d').getImageData(0,0,width,height).data;
 };
 let dark;
 try{mask.metal=blank;dark=draw()}finally{mask.metal=metal}
 const lit=draw(),cs=Math.cos(frame.roll),sn=Math.sin(frame.roll);
 let count=0,xSum=0,ySum=0,offMetal=0,peak=0;
 for(let i=3;i<lit.length;i+=4){
  const gain=lit[i]-dark[i];
  if(gain<24)continue;
  const k=i>>2,x=((k%width+.5)/width-.5)*w,y=((Math.floor(k/width)+.5)/height-.5)*h;
  const u=Math.floor((x*cs+y*sn-frame.left)*metal.width/frame.width);
  const v=Math.floor((-x*sn+y*cs-frame.top)*metal.height/frame.height);
  const j=v*metal.width+u;
  // The plate is bilinearly filtered into a differently sized canvas.
  const onMetal=index=>mask.coverage[4*index+3]&&!mask.displays[index];
  if(!onMetal(j)&&![-1,0,1].some(dy=>[-1,0,1].some(dx=>onMetal(j+dy*metal.width+dx))))offMetal++;
  count++;peak=Math.max(peak,gain);xSum+=x;ySum+=y;
 }
 return {time:flight.sequence.t,count,offMetal,peak,x:xSum/(count||1),y:ySum/(count||1)};
}

export default async function reflection(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.clickSelector('[data-action="launch"]');
 const readings=[];
 await play.waitFor("mode==='approach'&&flight.sequence.kind==='launch'",12000);
 // Portrait routes the pulse through NAV. It crosses the roof earlier
 // and has already gone behind the pilot at the desktop sample time.
 const portrait=await play.evaluate('innerWidth<innerHeight');
 for(const t of [.58,portrait?.82:.91,1.91,2.7]){
  const row=await play.evaluate(`new Promise((resolve,reject)=>{
   function tick(){
    if(!flight.sequence)return reject(Error('Departure ended during the probe'));
    if(flight.sequence.t<${t})return requestAnimationFrame(tick);
    try{resolve((${sampleCasting})())}catch(e){reject(e)}
   }
   tick();
  })`);
  play.note(JSON.stringify(row));readings.push(row);
 }
 const [start,across,back,locked]=readings;
 assert.ok([start,across,back].every(row=>row.count>30&&row.peak>40));
 assert.ok(Math.hypot(start.x-across.x,start.y-across.y)>50,'Highlight did not move');
 assert.ok(readings.every(row=>!row.offMetal),'Reflection reached the glass or lettering');
 assert.equal(locked.count,0,'Reflection persisted into the caption pass');
 play.assertNoErrors();
}
