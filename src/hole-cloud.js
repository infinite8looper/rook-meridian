'use strict';
// Four particle families emit outward-moving rectangles: two dust emitters, smoke
// and intermittent electrical discharges. Colours, units and envelopes come
// from the five SPACE/wormhole ALE effects. All three images are drawn here.
const holeCloudAtlasPath='hole-cloud/particles';
const holeCloudMaterials={
 standard:[
  [0x910000,0x984b41,0x9f0000,0x400000,.48874,.29777],
  [0x1e1e80,0x5555ff,0x212192,0x00006c,.49196,.21737],
  [0x00009f,0xffffff,0x00009d,0x000066,.40510,.60994],
  [0xcf3030,0xdc6969,0xcf3030,0x840000,.49839,.59503]],
 light:[
  [0xffe6e6,0xdbb3ac,0xffe1e1,0xffcece,.49518,.15485],
  [0xdbdbf7,0xe6e6ff,0xe0e0f8,0xdfdfff,.48552,.16378],
  [0x00009f,0xffffff,0x00009d,0x000066,.39867,.50573],
  [0xfbecec,0xfffdfd,0xe38888,0xffd2d2,.48874,.54144]],
 red:[
  [0x910000,0x984b41,0x9f0000,0x400000,.48231,.23525],
  [0x801e2d,0xff5559,0x932028,0x6c0000,.48874,.22631],
  [0x9f0004,0xffffff,0x9d0000,0x660002,.38258,.52955],
  [0xcf3030,0xdc6969,0xcf3030,0x840000,.48231,.48486]],
 orange:[
  [0x917000,0x9a7a3f,0x9e6001,0x402d00,.48231,.26801],
  [0x82591c,0xffc855,0x95651e,0x6c4600,.48552,.25013],
  [0x9f6000,0xffffff,0x9b5a02,0x664700,.39223,.50871],
  [0xd5842b,0xdcae69,0xd1802e,0x835b01,.48231,.50570]],
 green:[
  [0x129100,0x499841,0x149f00,0x064000,.51448,.61936],
  [0x827c1c,0xfbff55,0x94911f,0x696c00,.49196,.06551],
  [0x9e9a01,0xffffff,0x9c9801,0x666100,.40188,.39853],
  [0x3ed12e,0x7add68,0x37d02f,0x118400,.48874,.40744]]
};

function holeHash(n){
 n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);
 return ((n^(n>>>15))>>>0)/4294967296;
}
function holeNoise(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=smoothStep(x-i),v=smoothStep(y-j);
 const h=i+Math.imul(j,7193);
 return (1-v)*((1-u)*holeHash(h)+u*holeHash(h+1))+v*((1-u)*holeHash(h+7193)+u*holeHash(h+7194));
}
function holeCloudGrain(x,y){
 return .51*holeNoise(x,y)+.27*holeNoise(2*x+15,2*y-7)+.14*holeNoise(4*x,4*y+31)+.08*holeNoise(8*x-9,8*y);
}
const holeCloudTiles=[[0,0,128],[128,0,128],...Array.from({length:16},(_,i)=>[256+(i%4)*64,Math.floor(i/4)*64,64]),[0,128,128],[128,128,128]];
let holeCloudAtlas;
const holeTintedTiles=new Map();
function holeCloudImage(path){
 if(path!==holeCloudAtlasPath)return null;
 if(holeCloudAtlas)return holeCloudAtlas;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const g=canvas.getContext('2d'),pixels=g.createImageData(256,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const u=(x-63.5)/63,v=(y-63.5)/63,r=Math.hypot(u,v);
  const grain=holeCloudGrain(5.6*u+7,5.6*v+15),billow=holeCloudGrain(2.4*u+5,2.4*v+2);
  // The amber dust has an asymmetric shoulder and a dark, porous lower edge.
  const edge=smoothStep(clamp((1.06-r)*4,0,1));
  const ridge=.16*Math.sin(u*4+1)-.17,body=Math.max(0,1-Math.hypot(u*.99,(v-ridge)*1.45));
  const dust=edge*clamp((body+.72*billow+.44*grain-.55)*(.18+1.50*grain),0,1);
  let k=(y*256+x)*4;
  pixels.data[k]=198*dust;pixels.data[k+1]=187*dust*(.55+.45*dust);pixels.data[k+2]=131*dust*(.38+.62*dust);pixels.data[k+3]=255;
  const cloud=clamp(1-r+1.0*(billow-.5)+.48*(grain-.5),0,1)*edge;
  k+=128*4;pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=140+106*grain;pixels.data[k+3]=205*cloud*cloud;
 }
 g.putImageData(pixels,0,0);
 for(let frame=0;frame<16;frame++){
  const [ox,oy]=holeCloudTiles[frame+2];
  g.save();g.translate(ox+32,oy+32);g.beginPath();g.rect(-31,-31,62,62);g.clip();
  for(let arc=0;arc<6;arc++){
   const seed=frame*109+arc*751+1,angle=holeHash(arc*17)*Math.PI*2+.6*holeHash(seed);
   let x=(holeHash(seed+3)-.5)*20,y=(holeHash(seed+4)-.5)*20,heading=angle;
   for(let j=0;j<10;j++){
    const bend=angle*.35+heading*.65+2.8*(holeHash(seed*29+j)-.5);
    const length=1.3+holeHash(seed*71+j)*2.5;
    const nx=x+Math.cos(bend)*length,ny=y+Math.sin(bend)*length;
    // Short blue traces break into bright knots and finer forks as the frame changes.
    g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);
    const energy=holeHash(seed*97+j);
    g.strokeStyle='rgba(75,128,199,'+(.10+.42*energy)+')';g.lineWidth=1.3;g.stroke();
    if(energy>.4){
     g.strokeStyle='rgba(205,229,252,'+(.25+.57*energy)+')';g.lineWidth=.60;g.stroke();
     if(j===4||j===7){
      g.beginPath();g.moveTo(nx,ny);g.lineTo(nx+2*Math.cos(bend+1.1),ny+2*Math.sin(bend+1.1));g.stroke();
     }
    }
    x=nx;y=ny;heading=bend;
   }
  }
  g.restore();
 }
 paintCarrierFlareTiles(g);
 holeCloudAtlas=canvas;return canvas;
}

function holeAnimatedEmissions(layer){
 // Both flash frequencies repeat in just under twelve seconds, with smooth
 // tangents at their rate keys. Build the birth times once, independently of FPS.
 const offset=layer===2?0:-.03819,rateOffset=layer===2?0:-.52549;
 const keys=[[.03449,3.88094],[1.37293,1.10743],[3.68486,5.33865],[4.35917,1.01340],[6.57477,.98004],[8.662,4.869],[9.561,1.954],[10.589,6.9371],[11.070,1.860],[11.905,2.518]];
 const period=keys.at(-1)[0]+offset,times=[];
 let accumulated=0,index=0;
 for(let t=0;t<period;t+=1/120){
  while(index+1<keys.length-1&&t>keys[index+1][0]+offset)index++;
  const [a,v]=keys[index],[b,w]=keys[index+1];
  const blend=smoothStep(clamp((t-a-offset)/(b-a),0,1)),rate=v+(w-v)*blend+rateOffset;
  accumulated+=rate/120;
  if(accumulated>=1){accumulated--;times.push(t+(1-accumulated)/120)}
 }
 return {times,period};
}
let holeFlashEmissions;
function visitHoleBirths(layer,time,visit){
 const life=[3,4,.48635,.30174][layer];
 if(layer<2){
  const rate=layer===0?9.96275:15;
  for(let i=Math.ceil((time-life)*rate);i<=Math.floor(time*rate);i++)visit(i,time-i/rate,life);
 }else{
  holeFlashEmissions??=[holeAnimatedEmissions(2),holeAnimatedEmissions(3)];
  const {times,period}=holeFlashEmissions[layer-2];
  for(let cycle=Math.floor((time-life)/period);cycle<=Math.floor(time/period);cycle++){
   for(let i=0;i<times.length;i++){
    const age=time-cycle*period-times[i];
    if(age>=0&&age<life)visit(cycle*times.length+i,age,life);
   }
  }
 }
}
function holeHue(layer,variant,age,material){
 const times=[0,[.2069,.1954,.22414,variant==='light'?.2356:.22414][layer],
  [variant==='orange'?.3333:.36207,.36207,.33908,.32184][layer],.50575,.77586,1];
 let i=0;while(i<4&&times[i+1]<age)i++;
 const first=i===0?0:material[i-1],second=i===4?0:material[i];
 return {first,second,mix:smoothStep(clamp((age-times[i])/(times[i+1]-times[i]),0,1))};
}
function renderHoleCloud(r,e,f){
 if(!r.gl&&!r.faces)return;
 const basis=f.holeOrientation||f.basis,unit=e.scale/25,view=V.sub(r.cam.eye,f.pos);
 const distance=V.len(view),cutoff=unit*20000;
 if(distance>cutoff)return;
 const variant=f.holeVariant||'standard',materials=holeCloudMaterials[variant]||holeCloudMaterials.standard;
 const fade=1-smoothStep(clamp((distance/cutoff-.82)/.18,0,1));
 let seed=17;
 for(const ch of (e.name||e.destination||''))seed=Math.imul(seed,31)+ch.charCodeAt(0)|0;
 for(let layer=0;layer<4;layer++){
  const material=materials[layer];
  visitHoleBirths(layer,f.phase,(i,age,lifetime)=>{
   const t=age/lifetime,alphaT=material[4],alpha=fade*material[5]*smoothStep(t<=alphaT?t/alphaT:(1-t)/(1-alphaT));
   if(alpha<=0)return;
   const n=seed+Math.imul(layer+1,103981)+Math.imul(i,1907);
   const angle=holeHash(n)*Math.PI*2,dir=V.add(V.mul(basis[0],Math.cos(angle)),V.mul(basis[1],Math.sin(angle)));
   const radius=[0,2.5644,2.5644,2.5644][layer]+holeHash(n+1)*[2.9499,12.7303,57.1527,22.4906][layer]+age*(layer<2?1.97767:5);
   let scale,length;
   if(layer===0){scale=158.3762+50.5425*smoothStep(Math.min(1,t/.961394));length=1.0114-.01219*smoothStep(t)}
   else if(layer===1){scale=50+50.5424*smoothStep(t);length=1+.65871*smoothStep(t)}
   else{scale=layer===2?120:150;length=1}
   // The footprint starts at its emission point. The shader uses the velocity
   // for its long axis and the camera cross velocity for its transverse axis.
   const along=V.mul(dir,scale*length*unit);
   const pos=V.add(f.pos,V.mul(dir,(radius+scale*length)*unit));
   const across=V.mul(V.cross(V.unit(V.sub(r.cam.eye,pos)),dir),scale*unit);
   const proj=r.project(pos),reach=(scale*unit+V.len(along));
   if(proj.z+reach<=.15)return;
   if(proj.z>reach&&(Math.abs(proj.x-.5)>.5+reach/(r.lens[0]*(proj.z-reach))||Math.abs(proj.y-.5)>.5+reach/(r.lens[1]*(proj.z-reach))))return;
   const tile=layer===0||layer===3?0:layer===1?1:2+Math.min(15,Math.floor(t*16));
   const quad={card:true,holeCloud:true,pos,proj,along,across,tile,alpha,hue:holeHue(layer,variant,t,material)};
   if(r.gl)(r.holeCloudQuads??=[]).push(quad);else r.faces.push(quad);
  });
 }
}

function holeCloudProgram(program,common){
 return program(common+`attribute vec3 point;attribute vec2 uv;attribute vec4 tint;
 varying vec2 coord;varying vec4 color;
 void main(){gl_Position=project(point);coord=uv;color=tint;}`,
 `precision mediump float;uniform sampler2D tex;varying vec2 coord;varying vec4 color;
 void main(){gl_FragColor=texture2D(tex,coord)*color;}`);
}
const holeCloudCorners=[[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]];
function paintHoleCloudQuads(r){
 const quads=r.holeCloudQuads,gl=r.gl,tex=r.tex(holeCloudAtlasPath);
 if(!tex){quads.length=0;return}
 const shader=r.holeCloudShader??=r.makeHoleCloudProgram();
 const count=quads.length*6,size=count*9;
 if(!r.holeCloudVertices||r.holeCloudVertices.length<size)
  r.holeCloudVertices=new Float32Array(2**Math.ceil(Math.log2(size)));
 const data=r.holeCloudVertices;
 let i=0;
 for(const q of quads){
  const [x,y,w]=holeCloudTiles[q.tile],{first,second,mix}=q.hue;
  const red=((first>>16)*(1-mix)+(second>>16)*mix)/255;
  const green=(((first>>8)&255)*(1-mix)+((second>>8)&255)*mix)/255;
  const blue=((first&255)*(1-mix)+(second&255)*mix)/255;
  for(const [s,t] of holeCloudCorners){
   for(let axis=0;axis<3;axis++)data[i++]=q.pos[axis]+q.across[axis]*s+q.along[axis]*t;
   data[i++]=(x+.5+(s+1)*.5*(w-1))/512;data[i++]=(y+.5+(t+1)*.5*(w-1))/256;
   data[i++]=red;data[i++]=green;data[i++]=blue;data[i++]=q.alpha;
  }
 }
 quads.length=0;
 r.use(shader);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.bindBuffer(gl.ARRAY_BUFFER,r.holeCloudBuffer??=gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,size),gl.DYNAMIC_DRAW);
 r.attr(shader,'point',3,36,0);r.attr(shader,'uv',2,36,12);r.attr(shader,'tint',4,36,20);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
 gl.drawArrays(gl.TRIANGLES,0,count);gl.depthMask(true);gl.disable(gl.BLEND);
}
function holeTintedTile(tile,color){
 const key=tile*0x1000000+color;
 if(holeTintedTiles.has(key))return holeTintedTiles.get(key);
 const [x,y,w]=holeCloudTiles[tile],img=document.createElement('canvas');
 img.width=img.height=w;
 const g=img.getContext('2d');g.drawImage(holeCloudImage(holeCloudAtlasPath),x,y,w,w,0,0,w,w);
 const pixels=g.getImageData(0,0,w,w),data=pixels.data;
 for(let i=0;i<data.length;i+=4){
  data[i]*=(color>>16)/255;data[i+1]*=((color>>8)&255)/255;data[i+2]*=(color&255)/255;
 }
 g.putImageData(pixels,0,0);holeTintedTiles.set(key,img);return img;
}
// Clip in camera space. At close range an off-axis transverse edge can cross
// the eye plane even when both ends of the particle's long axis remain behind.
function clipHolePolygon(points,axis,sign,slope){
 const result=[];
 let a=points.at(-1),da=axis===2?a[2]-.15:slope*a[2]+sign*a[axis];
 for(const b of points){
  const db=axis===2?b[2]-.15:slope*b[2]+sign*b[axis];
  if((da>=0)!==(db>=0)){
   const f=da/(da-db);result.push(a.map((v,i)=>v+(b[i]-v)*f));
  }
  if(db>=0)result.push(b);
  a=b;da=db;
 }
 return result;
}
function paintClippedHole(r,q,layers){
 const cam=r.cam,W=r.canvas.width,H=r.canvas.height,g=r.ctx;
 const local=v=>cam.basis.map(axis=>V.dot(v,axis));
 const center=local(V.sub(q.pos,cam.eye)),across=local(q.across),along=local(q.along);
 const planes=[[2,1,0],[0,1,r.lens[0]],[0,-1,r.lens[0]],[1,1,r.lens[1]],[1,-1,r.lens[1]]];
 for(const [axis,sign,slope] of planes.slice(1)){
  if(slope*center[2]+sign*center[axis]+Math.abs(slope*along[2]+sign*along[axis])+Math.abs(slope*across[2]+sign*across[axis])<0)return;
 }
 const vertex=(u,v)=>[...center.map((c,i)=>c+(2*u-1)*across[i]+(2*v-1)*along[i]),u,v];
 const columns=Math.ceil(clamp(4*Math.abs(across[2])/Math.max(1,center[2]),1,6));
 const rows=Math.ceil(clamp(4*Math.abs(along[2])/Math.max(1,center[2]),1,6));
 g.save();g.globalCompositeOperation='lighter';
 for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
  let poly=[vertex(x/columns,y/rows),vertex((x+1)/columns,y/rows),vertex((x+1)/columns,(y+1)/rows),vertex(x/columns,(y+1)/rows)];
  for(const [axis,sign,slope] of planes){
   poly=clipHolePolygon(poly,axis,sign,slope);if(poly.length<3)break;
  }
  if(poly.length<3)continue;
  const pts=poly.map(([a,b,z,u,v])=>[(.5+.5*a/(z*r.lens[0]))*W,(.5-.5*b/(z*r.lens[1]))*H,u,v]);
  for(let j=1;j<pts.length-1;j++){
   const [a,b,c]=[pts[0],pts[j],pts[j+1]];
   const du=b[2]-a[2],dv=b[3]-a[3],eu=c[2]-a[2],ev=c[3]-a[3],det=du*ev-dv*eu;
   if(Math.abs(det)<1e-9)continue;
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1];
   if(Math.abs(dx*ey-dy*ex)<.2)continue;
   const ax=(dx*ev-ex*dv)/det,ay=(dy*ev-ey*dv)/det,bx=(ex*du-dx*eu)/det,by=(ey*du-dy*eu)/det;
   g.save();g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.closePath();g.clip();
   g.setTransform(ax,ay,bx,by,a[0]-ax*a[2]-bx*a[3],a[1]-ay*a[2]-by*a[3]);
   for(const [img,alpha] of layers){g.globalAlpha=clamp(alpha,0,1);g.drawImage(img,0,0,1,1)}
   g.restore();
  }
 }
 g.restore();
}
function paintCanvasHoleCloud(r,q){
 const g=r.ctx,depth=q.proj.z,zAlong=V.dot(q.along,r.cam.basis[2]);
 const zAcross=V.dot(q.across,r.cam.basis[2]),depthSpan=Math.abs(zAlong)+Math.abs(zAcross);
 if(depth+depthSpan<=.15)return;
 // Subdivide receding cards along the long axis so close, oblique approaches
 // retain perspective. Each strip is anchored at its own true depth.
 const steps=Math.ceil(clamp(Math.abs(zAlong)*12/Math.max(1,depth),1,10));
 const {first,second,mix}=q.hue,[,,w]=holeCloudTiles[q.tile];
 const layers=[];
 if(first&&1-mix>.001)layers.push([holeTintedTile(q.tile,first),q.alpha*(1-mix)]);
 if(second&&mix>.001)layers.push([holeTintedTile(q.tile,second),q.alpha*mix]);
 if(!layers.length)return;
 if(depth-depthSpan<=.16||Math.abs(zAcross)>depth*.25){paintClippedHole(r,q,layers);return}
 const W=r.canvas.width,H=r.canvas.height;
 g.save();g.globalCompositeOperation='lighter';
 for(let j=0;j<steps;j++){
  let lo=2*j/steps-1,hi=2*(j+1)/steps-1;
  if(depth+zAlong*lo<.16&&depth+zAlong*hi<.16)continue;
  if(depth+zAlong*lo<.16)lo=(.16-depth)/zAlong;
  if(depth+zAlong*hi<.16)hi=(.16-depth)/zAlong;
  const start=r.project(V.add(q.pos,V.mul(q.along,lo))),stop=r.project(V.add(q.pos,V.mul(q.along,hi)));
  const mid=V.add(q.pos,V.mul(q.along,(lo+hi)*.5));
  const left=r.project(V.sub(mid,q.across)),right=r.project(V.add(mid,q.across));
  if(Math.min(left.z,right.z)<=.15)continue;
  const dx=(right.x-left.x)*W,dy=(right.y-left.y)*H;
  const sx=(stop.x-start.x)*W,sy=(stop.y-start.y)*H;
  const crop=(hi-lo)*w/2;
  if(Math.abs(dx*sy-dy*sx)<.12||crop<=0)continue;
  g.setTransform(dx/w,dy/w,sx/crop,sy/crop,start.x*W-dx*.5,start.y*H-dy*.5);
  for(const [img,alpha] of layers){
   g.globalAlpha=clamp(alpha,0,1);
   g.drawImage(img,0,(lo+1)*w/2,w,crop,0,0,w,crop);
  }
 }
 g.restore();
}
