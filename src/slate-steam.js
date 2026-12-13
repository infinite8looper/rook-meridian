'use strict';
// Plate coordinates at 920 px wide. Onda's photographed plume bends to the
// left. The nearer bowl is cold on the first visit and reheated on the return.
const slateBowls={
 onda:{x:771,y:316,height:79,spread:19,strength:.83,phase:1.73},
 returned:{x:374,y:304,height:62,spread:16,strength:.67,phase:5.24}
};
const slateChopsticks=[[[318.5,276],[354,307.8]],[[327,271.5],[358.4,307.6]]];
// Same 920-wide plate space. The two tin mugs are at different depths.
const watchMugs=[
 {x:309,y:312,height:52,spread:12,strength:.47,phase:3.8},
 {x:608,y:307,height:46,spread:11,strength:.39,phase:.6}
];

function slateSteamColumns(bowl,rise,t){
 const h=rise/bowl.height,drift=-.24*rise*h;
 const columns=[];
 for(let n=0;n<3;n++){
  // Follow a parcel from the lip. Slightly different rise rates split and
  // rejoin the sheets, while their shared cross-draft carries them left.
  const age=t-rise/(24+3*n),phase=bowl.phase+2.3*n;
  const curl=Math.sin(age*1.65+phase)+.48*Math.sin(age*2.95-phase+.06*rise);
  const x=bowl.x+(n-1)*bowl.spread*.54+drift+(.75+9.5*h)*curl;
  const width=(1.65+4*h)*(1+.18*Math.sin(phase+age*2));
  const pulse=.59+.26*Math.sin(age*2.23+phase)+.15*Math.sin(age*4.1-phase);
  const envelope=Math.min(1,rise/4.5)*(1-h)**.64;
  columns.push({x,width,density:bowl.strength*envelope*pulse});
 }
 return columns;
}
const slateMistProfile=Float32Array.from({length:257},(_,i)=>Math.exp(-i/32));
function slateSteamPatch(bowl){
 const el=document.createElement('canvas'),ctx=el.getContext('2d'),left=Math.floor(bowl.x-bowl.height*.24-38),top=bowl.y-bowl.height;
 const width=Math.ceil(bowl.x+34-left),height=bowl.height,scale=1.5;
 el.width=Math.ceil(width*scale);el.height=Math.ceil(height*scale);
 const sourceHeight=920*941/1672;
 el.style.cssText='position:absolute;left:'+left/920*100+'%;top:'+top/sourceHeight*100+'%;width:'+width/920*100+'%;height:'+height/sourceHeight*100+'%';
 const frame=ctx.createImageData(el.width,el.height);
 for(let i=0;i<frame.data.length;i+=4){frame.data[i]=238;frame.data[i+1]=231;frame.data[i+2]=216}
 return {el,ctx,frame,bowl,left,top,width,height,scale};
}
function paintSlateSteam(p,t){
 const {el,ctx,frame,bowl,left,top,scale}=p,w=el.width;
 for(let y=0;y<el.height;y++){
  const rise=bowl.y-top-(y+.5)/scale,columns=slateSteamColumns(bowl,rise,t);
  for(let x=0;x<w;x++){
   const u=left+(x+.5)/scale;let density=0;
   for(const c of columns){
    const offset=(u-c.x)/c.width,sq=offset*offset;
    if(sq<8)density+=c.density*(slateMistProfile[Math.round(sq*32)]+.24*slateMistProfile[Math.round(sq*7)]);
   }
   frame.data[(y*w+x)*4+3]=Math.min(136,135*density);
  }
 }
 ctx.putImageData(frame,0,0);
 if(bowl===slateBowls.returned){
  ctx.save();ctx.setTransform(scale,0,0,scale,-left*scale,-top*scale);
  ctx.globalCompositeOperation='destination-out';ctx.lineCap='round';ctx.lineWidth=2;
  for(const [start,end] of slateChopsticks){
   ctx.beginPath();ctx.moveTo(...start);ctx.lineTo(...end);ctx.stroke();
  }
  ctx.restore();
 }
}
function drawSlateSteam(s,dt){
 s.t+=dt;const frame=Math.floor(s.t*20);if(frame===s.frame)return;
 if(!s.patches){
  if(!Art.image('art/'+s.art+'.webp'))return;
  const bowls=s.art==='night-ferry-mess'?watchMugs:p.yardDeferred?[slateBowls.onda,slateBowls.returned]:[slateBowls.onda];
  s.patches=bowls.map(slateSteamPatch);for(const patch of s.patches)s.el.appendChild(patch.el);
 }
 s.frame=frame;
 const w=s.camera.clientWidth,h=s.camera.clientHeight,scale=Math.max(w/1672,h/941);
 const focus=w<=h?parseFloat(s.camera.style.getPropertyValue('--portrait-focus')||'50')/100:.5;
 if(s.w!==w||s.h!==h||s.focus!==focus){
  const fullWidth=scale*1672,fullHeight=scale*941;
  s.el.style.width=fullWidth+'px';s.el.style.height=fullHeight+'px';
  // Match CSS background-position even on a speaker change without resize.
  s.el.style.left=focus*100+'%';
  s.el.style.transform='translate('+(-focus*100)+'%,-50%)';
  const visibleLeft=(fullWidth-w)*920*focus/fullWidth,visibleRight=visibleLeft+w*920/fullWidth;
  s.visible=s.patches.filter(patch=>patch.left+patch.width>visibleLeft&&patch.left<visibleRight);
  s.w=w;s.h=h;s.focus=focus;
 }
 for(const patch of s.visible)paintSlateSteam(patch,frame/20);
}
