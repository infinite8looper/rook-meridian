// Measure visible hull area through the painted hangar aperture. This samples
// geometry at 20 Hz during 60 Hz play. Use a real browser for frame timings.
// Requires ImageMagick and the booked checkpoint from spare-chair.mjs --payroll.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {game,repoRoot} from './seed-chapter.mjs';

const input=process.argv[2];
assert.ok(input,'node scripts/play/launch-window.mjs booked.json');
const {pilot}=JSON.parse(readFileSync(input,'utf8'));
const {run:tick}=game();
tick(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 const saved=${JSON.stringify(pilot)};
 localStorage.setItem(slotKey(saved.slot),JSON.stringify(saved));
 doAction('slot:'+saved.slot);`);
assert.ok(tick("p.port==='Pueblo Station'&&dockVista"),'Start on the Verdant Reach concourse');
const {plate,mirror,frameScale,frameX}=tick("dockVista.plan");
const alpha=execFileSync('magick',[join(repoRoot,'assets',plate),'-alpha','extract','-depth','8','gray:-'],{maxBuffer:4000000});
assert.equal(alpha.length,1672*941,'Update the aperture mapping for the new plate dimensions');
// Invert the CSS cover, mirror and frame transform, as in hangarDeckOnScreen.
const widths=[16/9,844/390,667/275,32/9],height=180;
const samples=widths.map(ratio=>{
 const w=Math.round(height*ratio),h=height,W=Math.max(1,1672/941/ratio),H=Math.max(1,ratio*941/1672);
 const mask=Uint8Array.from({length:w*h},(_,i)=>{
  const u=(.5+((i%w+.5)/w-.5)/(mirror?-frameScale:frameScale)-(1-W)*frameX)/W;
  const v=(.5+((Math.floor(i/w)+.5)/h-.5)/frameScale-(1-H)*.94)/H;
  return alpha[Math.floor(v*941)*1672+Math.floor(u*1672)]<100?1:0
 });
 return {w,h,mask,area:mask.reduce((a,b)=>a+b,0),peak:0,visible:0};
});
tick(`const probe=world.filter(e=>e.npcPort?.port===dockVista.port.id&&e.npcPort.phase==='launchqueue')
 .sort((a,b)=>a.npcPort.ticket-b.npcPort.ticket)[0],cam=dockVista.camera;
const surf={cam,canvas:{}},vec=p=>cam.basis.map(a=>V.dot(a,p));
// Include the moving exhaust ribbons, even their transparent fringes.
const view={cam,canvas:{height:1080},gl:true,cache:new Map(),glow(){},
 project:SpaceRenderer.prototype.project,lens:[1,Math.tan(cam.fov/2)],
 mesh(key,build){if(!this.cache.has(key))this.cache.set(key,{m:build()})}};
function launchExhaust(){
 const rot=V.basis(probe.yaw,probe.pitch,probe.roll),points=[];
 view.jets=[];
 drawShip(probe.model,probe.pos,probe.scale,rot,skinFor(probe),npcDrivePower(probe),view);
 let gap=Infinity;
 for(const j of view.jets){
  let last;
  for(let i=0;i<exhaustStations.length;i++){
   const {center,width}=exhaustSection(j,i);
   gap=Math.min(gap,dist(center,cam.eye)-width);
   const pair=[-1,1].map(s=>{
    const offset=V.sub(V.add(center,V.mul(j.side,s*width)),probe.pos);
    return rot.map(axis=>V.dot(offset,axis)/probe.scale);
   });
   if(last)points.push(...last[0],...last[1],...pair[0],...pair[0],...last[1],...pair[1]);
   last=pair;
  }
 }
 return {points,gap};
}
const take=(w,h)=>{
 Object.assign(surf.canvas,{clientWidth:w,clientHeight:h});SpaceRenderer.prototype.resize.call(surf);
 const rot=V.basis(probe.yaw,probe.pitch,probe.roll);
 return {o:vec(V.sub(probe.pos,cam.eye)),axes:rot.map(a=>vec(V.mul(a,probe.scale))),lens:surf.lens}
}`);
assert.ok(tick('probe?.deliveryPort===p.port&&probe.model===49'),'Expected a long transport first in line');
const points=Float64Array.from(tick('vesselHullMesh(probe).p'));
let closest=Infinity;
for(let f=0;f<60*8;f+=3){
 tick('for(let j=0;j<3;j++){const prev=worldClock;updatePortDeparture(1/60);updatePortVista(1/60,worldClock===prev)}');
 if(tick('probe.docked||probe.dead'))continue;
 const jets=tick('launchExhaust()');
 closest=Math.min(closest,jets.gap);
 for(const s of samples){
  const {w,h,mask,area}=s;const {o,axes:[a,b,c],lens:[lx,ly]}=tick('take('+w+','+h+')');
  const on=new Uint8Array(w*h);
  const X=[0,0,0],Y=X.slice();let n=0;
  for(const vertices of [points,jets.points])for(let i=0;i<vertices.length;i+=9){
   // Rasterize each triangle once. Count the union so hidden faces never add area.
   let behind=false;
   for(let j=0;j<3;j++){
    const k=i+3*j,x=vertices[k],y=vertices[k+1],z=vertices[k+2],d=o[2]+x*a[2]+y*b[2]+z*c[2];if(d<=0){behind=true;break}
    X[j]=(.5+.5*(o[0]+x*a[0]+y*b[0]+z*c[0])/(d*lx))*w;
    Y[j]=(.5-.5*(o[1]+x*a[1]+y*b[1]+z*c[1])/(d*ly))*h;
   }
   if(behind)continue;
   let r=Math.min(w-1,Math.floor(Math.max(...X))),l=Math.max(0,Math.floor(Math.min(...X)));if(l>r)continue;
   let hi=Math.min(h-1,Math.floor(Math.max(...Y))),lo=Math.max(0,Math.floor(Math.min(...Y)));
   for(let v=lo;v<=hi;v++)for(let u=l;u<=r;u++){
    const index=v*w+u;
    if(!mask[index]||on[index])continue;
    const x=u+.5,y=v+.5;
    const side=(i,j)=>(X[i]-x)*(Y[j]-y)-(X[j]-x)*(Y[i]-y)>=0;
    if(side(0,1)===side(1,2)&&side(0,1)===side(2,0)){n++;on[index]=1}
   }
  }
  const coverage=n/area;
  if(!s.visible&&n>5){
   // A new ship must appear through the side of the opening.
   const edge=on.findIndex(Boolean)%w;
   assert.ok(edge<w*.27||edge>w*.73,'First visible hull appeared in mid-window');
  }
  if(coverage>s.peak){s.peak=coverage;s.at=(f+3)/60}
  if(n>5){s.visible++;s.first??=(f+3)/60;s.last=(f+3)/60}
 }
}
assert.ok(Number.isFinite(closest)&&closest>25,'Expected live exhaust clear of the viewing bay');
console.log('Closest exhaust section · '+closest.toFixed(1)+' m');
for(const s of samples){
 assert.ok(s.first>1&&s.first<2.5,'Watch for an early spawn or a hidden departure');
 assert.equal(s.last,8,'Ship left the aperture before the end of the shot');
 assert.ok(s.peak>.02&&s.peak<.2,'The transport disappeared or obscured the window');
 assert.equal(s.visible,Math.round((s.last-s.first)*20)+1,'Ship blinked out during launch');
 console.log(s.w+' × '+s.h+' · first visible at '+s.first+' s · peak '+(100*s.peak).toFixed(1)+'% at '+s.at+' s');
}
