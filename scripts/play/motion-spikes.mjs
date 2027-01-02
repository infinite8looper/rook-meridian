#!/usr/bin/env node
// Read motion-reel telemetry and list movement no ship could make: jumps in
// position, instant changes of speed and heading snaps.
//   node scripts/play/motion-spikes.mjs <reel.json> [...]
import {readFileSync} from 'node:fs';
import path from 'node:path';
const sub=(a,b)=>a.map((x,i)=>x-b[i]),len=a=>Math.hypot(...a);
const nose=([yaw,pitch])=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
const limits={push:170,turn:2.6,roll:5};
for(const file of process.argv.slice(2)){
 const {rows,fps}=JSON.parse(readFileSync(file)),tracks=new Map();
 for(const [frame,row] of rows.entries()){
  const all=[...(row.pos?[['pilot','Player',row.pos,row.angles]]:[]),...(row.ships||[])];
  for(const [id,name,pos,angles] of all){
   if(!tracks.has(id))tracks.set(id,{name,list:[]});
   tracks.get(id).list.push({frame,t:row.t,pos,angles:angles.map(x=>x||0),lane:row.lane});
  }
 }
 const found=[];
 for(const {name,list} of tracks.values()){
  const worst={push:[0],turn:[0],roll:[0]};
  for(let i=2;i<list.length;i++){
   const [a,b,c]=list.slice(i-2,i+1);
   if(c.frame-a.frame!==2||c.t-b.t<1e-4||b.t-a.t<1e-4)continue;
   const d0=b.t-a.t,d1=c.t-b.t,v0=sub(b.pos,a.pos).map(x=>x/d0),v1=sub(c.pos,b.pos).map(x=>x/d1);
   const n0=nose(b.angles),n1=nose(c.angles),dot=Math.min(1,Math.max(-1,n0.reduce((s,x,k)=>s+x*n1[k],0)));
   let r=c.angles[2]-b.angles[2];r=Math.abs(Math.atan2(Math.sin(r),Math.cos(r)));
   const at=(c.frame/fps).toFixed(2);
   for(const [k,v] of [['push',len(sub(v1,v0))/d1],['turn',Math.acos(dot)/d1],['roll',r/d1]])
    if(v>worst[k][0])worst[k]=[v,at];
  }
  for(const k of Object.keys(limits))if(worst[k][0]>limits[k])found.push([k,worst[k][0].toFixed(1),'at '+worst[k][1]+' s',name]);
 }
 console.log(path.basename(file)+' '+tracks.size+' craft'+(found.length?'':' · nothing over the limits'));
 for(const row of found.sort((a,b)=>b[1]-a[1]).slice(0,12))console.log('  '+row.join(' · '));
}
