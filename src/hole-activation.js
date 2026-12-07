'use strict';
// Separate solar one-shot, started by the occupied jump terminal on its HpFX1.
// Two coincident cards flash at startup. On these unanimated phantom solars,
// the two running emitters survive the close event until the solar unloads.
const holeActivationImages=new Map();
function holeActivationImage(path){
 if(holeActivationImages.has(path))return holeActivationImages.get(path);
 const name=path.slice('hole-activation/'.length);
 if(name==='gate-vortex'){const img=gateVortexImage();holeActivationImages.set(path,img);return img}
 if(name.startsWith('exit-')){const img=emergenceCard(name);holeActivationImages.set(path,img);return img}
 if(name==='atlas'){
  const atlas=document.createElement('canvas');atlas.width=256;atlas.height=512;
  const ctx=atlas.getContext('2d');
  ctx.drawImage(holeActivationImage('hole-activation/flash'),0,0);
  ctx.drawImage(holeActivationImage('hole-activation/dyson-0'),64,0);
  ctx.drawImage(holeActivationImage('hole-activation/exit-8'),128,0);
  ctx.drawImage(holeActivationImage('hole-activation/gate-vortex'),0,256);
  holeActivationImages.set(path,atlas);return atlas;
 }
 const lavender=/^dyson-([0-8])$/.exec(name);
 const gate=/^gate-([0-8])$/.exec(name);
 if(!lavender&&!gate&&name!=='flash'&&name!=='ring')return null;
 const img=document.createElement('canvas');img.width=img.height=64;
 const ctx=img.getContext('2d'),pixels=ctx.createImageData(64,64);
 // Measured radial falloff of the two 64-pixel lights. Draw new, irregular
 // diffraction rays and a faint magenta rim around the blue-violet light.
 const levels=lavender?[[248,248,248],[231,213,240],[182,162,222],[117,108,175],[71,75,140],[57,63,121],[27,45,89],[12,28,56],[4,13,26],[0,4,8],[0,0,0]]:
  [[242,247,245],[192,199,205],[125,130,140],[84,87,92],[55,57,61],[38,40,42],[25,26,28],[14,15,16],[7,7,8],[3,3,4],[0,0,0]];
 const tint=gate?[165,165,218].map(c=>(c+(255-c)*Number(gate[1])/8)/255):lavender?[1-.26667*(+lavender[1])/8,1-.26667*(+lavender[1])/8,1]:
  name==='ring'?[245/255,245/255,192/255]:[1,1,1];
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const u=(x-31.5)/32,v=(y-31.5)/32,r=Math.hypot(u,v),angle=Math.atan2(v,u);
  const t=Math.min(10,Math.max(0,(r-.025)*10)),i=Math.min(9,Math.floor(t)),a=t-i;
  const rays=Math.pow(Math.abs(Math.cos(2*angle+.14)),22)*Math.exp(-11*r);
  const rim=lavender?16*Math.exp(-Math.pow((r-.49)/.02,2)):0;
  const at=(y*64+x)*4;
  const color=tint.map((m,c)=>clamp(m*((1-a)*levels[i][c]+a*levels[i+1][c]+35*rays+(c===0?rim:0)),0,255));
  // Factoring the light into alpha and a unit colour gives smooth additive
  // falloff in both rasterizers, including at the square tile's transparent edge.
  const peak=Math.max(...color);
  for(let c=0;c<3;c++)pixels.data[at+c]=peak?255*color[c]/peak:0;
  pixels.data[at+3]=peak;
 }
 ctx.putImageData(pixels,0,0);holeActivationImages.set(path,img);return img;
}

const holeActivationCurves=[
 {yaw:[[.528,-3.18],[1.526,54.03],[2.102,-60.97],[3.465,18.78],[3.792,-22.83],[4.675,49.41],[5.731,-52.30],[6.499,45.94],[6.806,-11.27]],
  roll:[[-.004,-1.24],[2.105,40.40],[4.041,-48],[6.052,21.66],[8.032,-41.93],[10.154,55],[11.840,-39.95],[14.024,39.85],[16.059,.635]],
  frequency:55,life:4.013096,shrinkEnd:.073566,small:4.843766,endSize:4.895038},
 {yaw:[[-.060,.85],[.885,-36.05],[1.090,26.32],[3.222,-5.20],[4.696,31.46],[5.922,-28.22],[6.496,11.56],[7.578,-13.10],[9.695,33.62],[10.290,-35.67],[11.700,12.39]],
  roll:[[-.004,-1.24],[2.105,-40.63],[3.906,85.53],[6.097,-32.03],[8.122,40.84],[9.929,-35.30],[12.336,43.56],[14.024,-30.24],[16.059,-1.35]],
  frequency:90,life:2.41860,shrinkEnd:.080,small:3.049247,endSize:3.100519}
];
function holeActivationAngle(keys,t){
 t%=keys.at(-1)[0];
 let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
 const [a,x]=keys[i],[b,y]=keys[i+1],s=smoothStep(clamp((t-a)/(b-a),0,1));
 return (x+(y-x)*s)*Math.PI/180;
}
function activationAxes(stream,t){
 return V.basis(holeActivationAngle(stream.yaw,t),0,holeActivationAngle(stream.roll,t));
}
const holeActivationSeeds=new WeakMap();
function renderHoleActivation(r,e,f){
 const time=f.holeActivationAge;
 if(!Number.isFinite(time)||time<0||!r.card)return;
 const scale=e.scale/25,bound=400*scale;
 // EFT_JUMP_GATE_EFFECTS has a 400 m bound and a 3–4 km performance bubble.
 // The viewer can come back into range while the solar clock keeps running.
 if(r.cam){
  const offset=V.sub(f.pos,r.cam.eye),z=V.dot(offset,r.cam.basis[2]);
  const detail=prefs.quality==='native'?1:clamp((prefs.quality-.6)/.4,0,1);
  if(z+bound<=.15||z-bound>=(3000+1000*detail)*scale)return;
  if(r.lens&&z>bound&&[0,1].some(i=>
   Math.abs(V.dot(offset,r.cam.basis[i]))>z*r.lens[i]+bound*Math.hypot(1,r.lens[i])))return;
 }
 if(time<.199004){
  const age=time/.199004,width=2*scale*(1+603.66455*age),alpha=.699251*(1-smoothStep(age));
  for(let i=0;i<2;i++)submitHoleActivationCard(r,'flash',f.pos,width,alpha);
 }
 // The active effect inherits the station's rotation. Only the socket's
 // position is inherited; the resting attachment also inherits its rotation.
 const solar=V.basis(e.yaw,e.pitch,e.roll);
 let cache=holeActivationSeeds.get(e);
 if(!cache){
  let seed=31;
  for(const ch of (e.name||e.destination||''))seed=Math.imul(seed,31)+ch.charCodeAt(0)|0;
  cache={seed,particles:[[],[]]};holeActivationSeeds.set(e,cache);
 }
 for(let j=0;j<holeActivationCurves.length;j++){
  const stream=holeActivationCurves[j],axes=activationAxes(stream,time),old=cache.particles[j];
  const count=Math.ceil(stream.life*stream.frequency)+2,last=Math.floor(time*stream.frequency);
  for(let i=Math.max(1,Math.floor((time-stream.life)*stream.frequency)+1);i<=last;i++){
   const birth=i/stream.frequency,age=time-birth,t=age/stream.life,slot=i%count;
   let p=old[slot];
   if(!p||p.i!==i){
    const id=cache.seed+Math.imul(i,1907)+j*8192,angle=holeHash(id)*Math.PI*2;
    // Emitter particles are born in its plane; the appearance thereafter
    // rocks relative to its pose at birth, including the particle velocity.
    const born=activationAxes(stream,birth),dir=[Math.cos(angle),Math.sin(angle),0];
    p=old[slot]={i,local:born.map(axis=>V.dot(axis,dir)),radius:59.77178+holeHash(id+1)*.29766};
   }
   const radius=(p.radius+10*age)*scale;
   const direction=V.add(V.add(V.mul(axes[0],p.local[0]),V.mul(axes[1],p.local[1])),V.mul(axes[2],p.local[2]));
   const pos=mountToWorld(direction,f.pos,solar,radius);
   const start=10.044312,shrink=stream.shrinkEnd,size=t<shrink?
    start+(stream.small-start)*smoothStep(clamp((t-.002397)/(shrink-.002397),0,1)):
    stream.small+(stream.endSize-stream.small)*smoothStep(clamp((t-shrink)/(.99-shrink),0,1));
   const mix=smoothStep(clamp(t/.367816,0,1)),tile=j?'dyson-'+Math.round(8*mix):'ring';
   const alpha=j?(t<.199196?1+(.483622-1)*t/.199196:.483622*(1-t)/(1-.199196)):1-t;
   submitHoleActivationCard(r,tile,pos,2*size*scale,alpha);
  }
 }
}

function submitHoleActivationCard(r,tile,pos,width,alpha,axes=null){
 if(!r.gl){r.card('hole-activation/'+tile,pos,width,0,1,alpha,'lighter',axes);return}
 if(V.dot(V.sub(pos,r.cam.eye),r.cam.basis[2])<=0)return;
 (r.holeActivationQuads??=[]).push({tile,pos,width,alpha,axes});
}

// The solar and receiving-ship lights share one atlas. Colour and opacity vary by vertex so a
// fully developed pair of rings needs just one additive draw across all holes.
function paintHoleActivationQuads(r){
 const cards=r.holeActivationQuads,gl=r.gl,atlas=r.tex('hole-activation/atlas');
 if(!atlas){cards.length=0;return}
 const shader=r.holeCloudShader??=r.makeHoleCloudProgram(),count=cards.length*6,size=count*9;
 if(!r.holeActivationVertices||r.holeActivationVertices.length<size)
  r.holeActivationVertices=new Float32Array(2**Math.ceil(Math.log2(size)));
 const data=r.holeActivationVertices,[right,up]=r.cam.basis;
 let cursor=0;
 for(const {tile,pos,width,alpha,axes} of cards){
  const dyson=tile.startsWith('dyson-'),tint=dyson?1-(68/255)*Number(tile.slice(6))/8:1;
  const exit=tile.startsWith('exit-');
  const vortex=tile==='gate-vortex',gate=tile.startsWith('gate-')&&!vortex,fade=gate?Number(tile.slice(5))/8:0;
  const red=gate?(165+90*fade)/255:exit ? .4902+.5098*Number(tile.slice(5))/8 : tile==='ring'?245/255:tint;
  const blue=gate?(218+37*fade)/255:tile==='ring'?192/255:1;
  const origin=exit?128:dyson?64:0,top=vortex?256:0,extent=vortex?255:exit?127:63;
  const horizontal=axes?axes[0]:right,vertical=axes?axes[1]:up;
  for(const [x,y] of holeCloudCorners){
   for(let axis=0;axis<3;axis++)data[cursor++]=pos[axis]+.5*width*(x*horizontal[axis]+y*vertical[axis]);
   data[cursor++]=(origin+.5+(x+1)*extent/2)/256;
   data[cursor++]=(top+.5+(1-y)*extent/2)/512;
   data[cursor++]=red;data[cursor++]=red;data[cursor++]=blue;data[cursor++]=alpha;
  }
 }
 cards.length=0;
 r.use(shader);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);
 gl.bindBuffer(gl.ARRAY_BUFFER,r.holeActivationBuffer??=gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,size),gl.DYNAMIC_DRAW);
 r.attr(shader,'point',3,36,0);r.attr(shader,'uv',2,36,12);r.attr(shader,'tint',4,36,20);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
 gl.drawArrays(gl.TRIANGLES,0,count);gl.depthMask(true);gl.disable(gl.BLEND);
}
