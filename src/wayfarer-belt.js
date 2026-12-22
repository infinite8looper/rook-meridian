'use strict';

// The broken tail crosses above the transfer corridor. Fix it to the
// survey ring. The same ice is there when the pilot turns back or mines it.
function wayfarerTailFrame(){
 const gate=laneRoutePort('gate:New York'),axes=V.basis(gate.yaw,0);
 return (across,rise,along)=>mountToWorld([across,rise,along],gate.pos,axes,1);
}
function wayfarerShelfFrame(){
 // Long axis along the lead ship's outbound run. The second bank
 // thins out before the warrant pilots take up their combat positions.
 const origin=[-7720,0,-10790],axes=V.basis(.81,0);
 return (across,rise,along)=>mountToWorld([across,rise,along],origin,axes,1);
}
function populateWayfarerTail(){
 const point=wayfarerTailFrame(),rand=seeded('Lantern / meltwater');
 // Local metres measured from the ring. The chamfered shelf over the
 // left rail and a pair of smaller fragments bracket the clear exit.
 const slabs=[
  [-339,76,870,194,3,3.37],[-512,30,834,52,0,2.6],[-208,-8,1180,46,2,.1],
  [-234,132,1670,64,8,3.9],[-152,219,1430,29,5,5.2],
  [-368,-44,995,32,7,-.4],[-497,189,1080,43,4,2.7],[-201,-86,895,21,6,-1.32],
  [436,-26,810,57,1,5.9],[603,123,1002,69,10,3.6],[695,244,1510,66,9,2.2]
 ];
 for(let i=0;i<25;i++){
  const x=rand()*3800-1710;
  slabs.push([x,245+x*.31+(rand()-.5)*220,1850+rand()*960,16+30*rand()**2,i%12,rand()*6.28]);
 }
 const shelf=wayfarerShelfFrame();
 const bank=Array.from({length:34},(_,i)=>{
  const along=840+rand()*3260,side=i%2?-1:1;
  return [side*(510+rand()*620),side*(230+rand()*320),along,34+rand()**2*97,i%12,rand()*6.28];
 });
 let index=0;
 for(const [group,frame] of [[slabs,point],[bank,shelf]])for(const [x,y,z,r,model,yaw] of group){
  const pos=frame(x,y,z);
  if(Math.hypot(x,y)<r+150||world.some(e=>['station','planet','gate','hole','rock'].includes(e.kind)&&dist(e.pos,pos)<r+e.r+60))continue;
  add('rock','Lantern floe '+(++index),pos,{fieldRock:true,ice:true,wayfarerIce:index===1?'shelf':'fragment',wayfarerTail:true,model,
   r,scale:r,yaw,spin:index===1?0:(rand()-.5)*.54/r,shelfPitch:index===1?-.55:undefined,good:'Water',ore:r>80?3:1});
 }
}

// Rasterise eight tiny views of the actual fractured surfaces once. Only
// powder too far away to resolve its depth uses the shared billboard pass.
// Each chip has a fixed world position. Banking rotates the view, not the ice.
function wayfarerGrains(){
 const size=48,canvas=document.createElement('canvas');canvas.width=canvas.height=8*size;
 const ctx=canvas.getContext('2d'),light=V.unit([-.55,.79,-.21]);
 for(let i=0;i<8;i++){
  const {p,n,c}=wayfarerIceMesh({wayfarerIce:'fragment',model:i});
  const axes=V.basis(i*1.37,.42+i*.06,.7*i),faces=[];
  const project=(v,j)=>V.add(V.add(V.mul(axes[0],v[j]),V.mul(axes[1],v[j+1])),V.mul(axes[2],v[j+2]));
  for(let j=0;j<p.length;j+=9){
   const normal=project(n,j);if(normal[2]>0)continue;
   const a=project(p,j),b=project(p,j+3),d=project(p,j+6);
   const lum=Math.max(0,V.dot(normal,light));
   const color=[0,1,2].map(k=>Math.round(255*(.29+2.87*lum)*(.17+.98*c[j+k])*(.74+.15*k)));
   faces.push({a,b,d,color:'rgb('+color.join(',')+')',z:a[2]+b[2]+d[2]});
  }
  ctx.save();ctx.translate((i+.5)*size,size*.5);ctx.scale(.46*size,-.46*size);
  ctx.lineWidth=.025;
  for(const {a,b,d,color} of faces.sort((a,b)=>b.z-a.z)){
   ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(d[0],d[1]);ctx.closePath();
   ctx.strokeStyle=ctx.fillStyle=color;ctx.fill();ctx.stroke();
  }
  ctx.restore();
 }
 return canvas;
}

function wayfarerDustTrail(point){
 const rand=seeded('Lantern / ice dust'),grains=[];
 for(let i=0;i<2210;i++){
  const s=rand()*2-1,x=s*4850,spread=(rand()+rand()+rand()-1.5)*(rand()<.84?140:430);
  const z=3430+740*s+spread*.62+(rand()-.5)*460;
  const y=378+x*.31+spread+55*Math.sin(s*6.3);
  const width=6+rand()**3*47;
  grains.push({pos:point(x,y,z),width,tile:i%8,flip:rand()<.5?-1:1,angle:(rand()-.5)*1.4});
 }
 const shelf=wayfarerShelfFrame();
 // A pair of beds separated by the excavated transit cut. Keep all
 // of the fine powder out of the aperture and the centre of the turn.
 for(let i=0;i<1650;i++){
  const side=i%2?1:-1,z=800+rand()*5300;
  const x=side*(670+rand()*560+(z-2250)*.24);
  const y=side*(370+Math.sin(.0013*z)*145+(rand()+rand()-1)*210);
  grains.push({pos:shelf(x,y,z),width:6+rand()**4*44,tile:(i>>1)%8,flip:side,angle:rand()*1.8});
 }
 return grains;
}
function drawWayfarerTail(r,camera){
 const gate=laneRoutePort('gate:New York');
 if(!gate||!r.lens||!r.project||dist(camera.eye,gate.pos)>14500)return;
 const path='wayfarer/grains',atlas=Art.image(path);if(!atlas)return;
 // A few drifting sheets of vapour separate the nearest rocks from
 // the dusty wake. Their source positions stay in the survey frame.
 if(r.card){
  const source=gate.tailMist??=wayfarerMist();
  for(const {pos,phase,width} of source){
   const d=dist(camera.eye,pos);
   if(d<350||d>6500)continue;
   const opacity=smoothStep(clamp((d-350)/690,0,1))*smoothStep(clamp((6500-d)/2400,0,1));
   const t=worldClock*.027+phase;
   r.card('vent-smoke/'+(phase%3),V.add(pos,[Math.sin(t)*25,Math.cos(t)*14,0]),width,
    Math.sin(t)*.06+phase,phase%2?1:-1,.040*opacity,true);
  }
 }
 const grains=gate.tailDust??=wayfarerDustTrail(wayfarerTailFrame());
 const light=V.unit([.14,.88,.47]),angle=Math.atan2(V.dot(light,camera.basis[1]),V.dot(light,camera.basis[0]))-2.15;
 const stride=r.gl?1:3;
 for(let i=0;i<grains.length;i+=stride){
  const grain=grains[i],pos=grain.pos,proj=r.project(pos);
  if(proj.z<=0||Math.abs(proj.x-.5)>.535||Math.abs(proj.y-.5)>.535)continue;
  const range=dist(camera.eye,pos),near=Math.max(350,grain.width*37);
  const fade=smoothStep(clamp((range-near)/540,0,1))*smoothStep(clamp((8100-range)/3000,0,1));
  if(!fade)continue;
  const sprite={card:true,img:atlas,path,riftTile:grain.tile,pos,proj,width:grain.width,
   angle:angle+grain.angle,flip:grain.flip,intensity:fade*Math.exp(-range*r.fog.density*.26)};
  if(r.gl)(r.riftBatch??=[]).push(sprite);else r.faces.push(sprite);
 }
}

function wayfarerMist(){
 const rim=wayfarerTailFrame(),shelf=wayfarerShelfFrame(),rand=seeded('Lantern / spindrift');
 return Array.from({length:28},(_,i)=>{
  const x=rand()*2640-1320,side=i%2?-1:1;
  const pos=i<12?rim(x,x*.32+rand()*340,1300+rand()*1100):
   shelf(side*(700+rand()*800),side*(290+rand()*380),440+rand()*4600);
  return {pos,width:680+rand()*1260,phase:i};
 });
}
