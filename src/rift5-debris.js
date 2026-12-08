'use strict';

const riftIceAtlas='art/rift5-ice.webp',riftIceBelt='art/rift5-icebelt.webp';
const rift5LightAxis=V.unit([-.259161,.431934,-.863868]);
const rift5SkyAmbient=[20/255,50/255,60/255],rift5SkyLight=[80/255,88/255,135/255];
const rift5DebrisRegions=rift5Fields.map((field,i)=>({name:field.name,pos:rift5Point(field.pos),r:field.r,fill:field.fill,excess:i===1?rift5MineExcess:null,
 contains:i===1?field.contains:local=>{
  if(dist(local,rift5IceCenter)>=90000||rift5InMineBoundary(local))return false;
  const [x,y,z]=V.sub(local,[-7863,100,10593]);
  if(Math.hypot(x/1500,y/1000,z/1000)<1)return false;
  return !rift5IcePockets.slice(0,6).some(pocket=>dist(local,pocket)<pocket[3]);
 }}));

function rift5Band(pos,radius,height,offset,parts,fade,tint,ambient){
 const count=2*Math.round(2*radius*Math.PI/(1.15*height)),r=radius-offset;
 const spokes=Array.from({length:count},(_,i)=>{
  const angle=i*2*Math.PI/count,normal=[Math.cos(angle),0,Math.sin(angle)];
  return {pos:V.add(pos,V.mul(normal,r)),normal};
 });
 // The native builder limits render_parts to half the spoke count.
 const batches=Math.min(parts,count/2),sections=Array.from({length:batches},(_,i)=>
  [Math.floor(i*count/batches),Math.floor((i+1)*count/batches)]);
 return {spokes,sections,height,pos,fadeSq:fade.map(n=>(n*height)**2),tint,ambient};
}
const rift5IceBands=[
 rift5Band(rift5Point(rift5IceCenter),90000,10000,5000,16,[1,1.35,15,17],[.7,.8,1],.5),
 rift5Band(rift5Point(rift5Clearing),6000,3000,-500,12,[1,1.5,15,18],[.5,.5,.5],1.5)
];
function rift5MineExcess(eye){
 const delta=V.sub(eye,rift5Point(rift5MineCenter)),length=V.len(delta);
 if(!length)return -9000;
 const normalized=Math.hypot(V.dot(delta,rift5MineAxes[0])/16000,delta[1]/10000,V.dot(delta,rift5MineAxes[2])/9000);
 return length-length/normalized;
}
function rift5MineBandFraction(eye){
 return clamp(1-rift5MineExcess(eye)/1000,0,1);
}
function rift5SpokeAppearance(band,spoke,eye,maximum){
 const d=V.sub(eye,spoke.pos),squared=V.dot(d,d),[a,b,c,z]=band.fadeSq;
 const facing=squared?V.dot(spoke.normal,d)/Math.sqrt(squared):0;
 const distanceFade=clamp(Math.min((squared-a)/(b-a),(z-squared)/(z-c)),0,1);
 const alpha=Math.min(maximum,distanceFade*clamp((Math.abs(facing)-.3)*5,0,1));
 // The reverse side of each plane is lit by the opposite normal.
 const direct=clamp((.75+V.dot(spoke.normal,band.lightAxis||rift5LightAxis)*(facing>0?1:-1))/1.75,0,1);
 const rgb=band.tint.map((v,k)=>v*((band.skyAmbient||rift5SkyAmbient)[k]*band.ambient+(band.skyLight||rift5SkyLight)[k]*direct));
 return {alpha,rgb,direct,outside:facing>0};
}

function drawRift5Bands(r,camera,bands=rift5IceBands){
 const panels=[];
 for(const [i,band] of bands.entries()){
  const path=band.atlas||riftIceBelt,img=Art.image(path);if(!img)continue;
  const cap=band===rift5IceBands[1]?rift5MineBandFraction(camera.eye):1;
  if(cap<.01)continue;
  const values=band.spokes.map(spoke=>rift5SpokeAppearance(band,spoke,camera.eye,cap));
  for(const [begin,end] of band.sections)for(let k=begin;k<end;k++){
   const j=(k+1)%band.spokes.length,left=values[k],right=values[j];
   if(Math.max(left.alpha,right.alpha)<.01)continue;
   const a=band.spokes[k].pos,b=band.spokes[j].pos,h=band.height/2;
   const ea=V.sub(a,camera.eye),eb=V.sub(b,camera.eye);
   const qa=camera.basis.map(axis=>V.dot(ea,axis)),qb=camera.basis.map(axis=>V.dot(eb,axis));
   if(Math.max(qa[2],qb[2])+h*Math.abs(camera.basis[2][1])<=0)continue;
   // Test both vertical endpoints against the four planes before touching
   // either material. A pitched camera can see the top before its equator.
   let offscreen=false;
   for(let k=0;k<2&&!offscreen;k++)for(const sign of [-1,1]){
    const reach=h*Math.abs(r.lens[k]*camera.basis[2][1]+sign*camera.basis[k][1]);
    if(Math.max(qa[2]*r.lens[k]+sign*qa[k],qb[2]*r.lens[k]+sign*qb[k])+reach<0)offscreen=true;
   }
   if(offscreen)continue;
   // The source restarts the texture counter at each render-part boundary.
   const passOffset=left.outside&&right.outside?end-begin:0;
   const u=((k-begin+passOffset)%2)*.5;
   const panel={riftBand:true,path,band:i,material:band,a,b,left,right,h,u,img,proj:{z:(qa[2]+qb[2])/2}};
   if(r.gl)panels.push(panel);else r.faces.push(panel);
  }
 }
 if(r.gl)r.riftBands=panels;
}
function riftBandProgram(program,common){
 return program(common+`attribute vec3 point,color;attribute vec2 uv;attribute float alpha;
 varying vec2 tc;varying vec4 light;
 void main(){gl_Position=project(point);tc=uv;light=vec4(color,alpha);}`,
 `precision mediump float;varying vec2 tc;varying vec4 light;uniform sampler2D tex;
 void main(){gl_FragColor=texture2D(tex,tc)*light;}`);
}
const riftPanelCorners=[[0,0],[0,1],[1,1],[1,1],[1,0],[0,0]];
function paintRift5Layers(r){
 const layers=[...r.riftBands,...(r.riftBatch||[])].sort((a,b)=>b.proj.z-a.proj.z);
 r.riftBands=null;r.riftBatch=[];
 for(let i=0;i<layers.length;){
  const band=!!layers[i].riftBand;let end=i+1;
  while(end<layers.length&&!!layers[end].riftBand===band&&layers[end].path===layers[i].path)end++;
  const group=layers.slice(i,end);
  if(band)paintRiftBandBatch(r,group);else paintRiftCardBatch(r,group);
  i=end;
 }
}
function paintRiftBandBatch(r,panels){
 const atlas=r.tex(panels[0].path||riftIceBelt);if(!atlas)return;
 const gl=r.gl,shader=r.riftBandShader??=r.makeRiftBand(),vertices=panels.length*6;
 if(!r.riftBandData||r.riftBandData.length<vertices*9)r.riftBandData=new Float32Array(Math.max(120*6,vertices)*9);let j=0;
 for(const panel of panels){
  for(const [x,v] of riftPanelCorners){
   const pos=x?panel.b:panel.a,lit=x?panel.right:panel.left;
   const d=r.riftBandData;
   d[j++]=pos[0];d[j++]=pos[1]+(1-v*2)*panel.h;d[j++]=pos[2];d[j++]=panel.u+x*.5;d[j++]=v;
   d[j++]=lit.rgb[0];d[j++]=lit.rgb[1];d[j++]=lit.rgb[2];d[j++]=lit.alpha;
  }
 }
 r.use(shader);gl.bindBuffer(gl.ARRAY_BUFFER,r.riftBandBuffer??=gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,r.riftBandData.subarray(0,j),gl.DYNAMIC_DRAW);
 r.attr(shader,'point',3,36,0);r.attr(shader,'uv',2,36,12);r.attr(shader,'color',3,36,20);r.attr(shader,'alpha',1,36,32);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 gl.drawArrays(gl.TRIANGLES,0,vertices);gl.depthMask(true);gl.disable(gl.BLEND);
}
function riftBandCanvasMaterial(r,panel,direct){
 // Cache a few light levels for each face of a band. Preserve the gaps in the
 // dust texture when applying the two source colours.
 const level=Math.round(15*direct),key=(panel.material?.key||panel.band)+'/'+level,tones=r.riftBandTones??=new Map();
 if(tones.has(key))return tones.get(key);
 const band=panel.material||rift5IceBands[panel.band],rgb=band.tint.map((v,k)=>v*((band.skyAmbient||rift5SkyAmbient)[k]*band.ambient+(band.skyLight||rift5SkyLight)[k]*level/15));
 const sheet=document.createElement('canvas');sheet.width=sheet.height=256;
 const g=sheet.getContext('2d');g.drawImage(panel.img,0,0,256,256);
 g.globalCompositeOperation='multiply';g.fillStyle='rgb('+rgb.map(n=>Math.round(255*n)).join(',')+')';g.fillRect(0,0,256,256);
 g.globalCompositeOperation='destination-in';g.drawImage(panel.img,0,0,256,256);
 const material={image:sheet,pattern:r.ctx.createPattern(sheet,'no-repeat')};tones.set(key,material);return material;
}
function paintRiftBandPanel(r,panel){
 const g=r.ctx,camera=r.cam,w=r.canvas.width,h=r.canvas.height;
 const baseA=V.sub(panel.a,camera.eye),baseB=V.sub(panel.b,camera.eye);
 const qa=camera.basis.map(v=>V.dot(baseA,v)),qb=camera.basis.map(v=>V.dot(baseB,v));
 const corner=(x,y)=>{
  const height=(1-2*y)*panel.h;
  return [0,1,2].map(k=>qa[k]+(qb[k]-qa[k])*x+height*camera.basis[k][1]).concat(panel.u+x*.5,y);
 };
 // Perspective subdivision keeps a tilted ribbon curved on the Canvas path.
 for(let col=0;col<4;col++){
  const x=(col+.5)/4,opacity=panel.left.alpha*(1-x)+panel.right.alpha*x;
  if(opacity<.01)continue;
  const material=riftBandCanvasMaterial(r,panel,panel.left.direct*(1-x)+panel.right.direct*x);
  for(let row=0;row<2;row++){
   const corners=[corner(col/4,row/2),corner(col/4,(row+1)/2),corner((col+1)/4,(row+1)/2),corner((col+1)/4,row/2)];
   for(const indices of [[0,1,2],[2,3,0]]){
    let polygon=indices.map(i=>corners[i]);
    for(const plane of [v=>v[2]-.3,v=>v[2]*r.lens[0]+v[0],v=>v[2]*r.lens[0]-v[0],
     v=>v[2]*r.lens[1]+v[1],v=>v[2]*r.lens[1]-v[1]]){
     if(!polygon.length)break;
     const clipped=[];
     for(let j=0;j<polygon.length;j++){
      const first=polygon[j],second=polygon[(j+1)%polygon.length],a=plane(first),b=plane(second);
      if(a>=0)clipped.push(first);
      if((a>=0)!==(b>=0))clipped.push(first.map((n,k)=>n+(second[k]-n)*a/(a-b)));
     }
     polygon=clipped;
    }
    if(polygon.length<3)continue;
    g.save();g.globalAlpha=opacity;
    for(let i=1;i<polygon.length-1;i++){
     const tri=[polygon[0],polygon[i],polygon[i+1]],xy=tri.flatMap(v=>[(.5+.5*v[0]/(v[2]*r.lens[0]))*w,(.5-.5*v[1]/(v[2]*r.lens[1]))*h]);
     g.beginPath();g.moveTo(xy[0],xy[1]);g.lineTo(xy[2],xy[3]);g.lineTo(xy[4],xy[5]);g.closePath();
     r.paintCanvasMaterial(g,material,xy,tri.flatMap(v=>v.slice(3)),0,1,null);
    }
    g.restore();
   }
  }
 }
}
