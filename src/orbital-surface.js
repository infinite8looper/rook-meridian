'use strict';
const orbitalMaterials={
 'art/planet-greyhaven.webp':['art/orbital-land.webp',5],
 'art/planet-terran.webp':['art/orbital-land.webp',0],
 'art/planet-ice.webp':['art/orbital-ice.webp',1],
 'art/planet-desert.webp':['art/orbital-stone.webp',2],
 'art/planet-volcanic.webp':['art/orbital-stone.webp',3],
 'art/planet-gas.webp':['art/orbital-weather.webp',4],
 'art/planet-jade.webp':['art/orbital-weather.webp',4],
 'art/planet-cobalt.webp':['art/orbital-weather.webp',4],
 'art/planet-amethyst.webp':['art/orbital-weather.webp',4]
};
const planetWeatherOpacity={terran:.65,ocean:.66,ice:.35,desert:.24,volcanic:.23,gas:.36,amethyst:.36,jade:.48,cobalt:.41};
const worldMaps=new Map(),activeWorldArt=new Set();
function planetSurfacePath(body,system){
 const kind=body.texture||'terran',identity=JSON.stringify([system,body.name]);
 const root='art/worlds/generated/'+encodeURIComponent(kind)+'/'+encodeURIComponent(identity);
 const surface=root+'/terrain',weather=kind==='crater'?null:root+'/weather';
 if(!worldMaps.has(surface)){
  const material=kind==='crater'?['art/orbital-stone.webp',6]:orbitalMaterials['art/planet-'+(kind==='dyson'?'volcanic':kind)+'.webp']||orbitalMaterials['art/planet-terran.webp'];
  orbitalMaterials[surface]=[...material,weather,planetWeatherOpacity[kind]??.29,.00008+(hash(identity+'|wind')/4294967296)*.00012];
  worldMaps.set(surface,{identity,kind,weather:false,width:2048,height:1024});
  if(weather)worldMaps.set(weather,{identity,kind,weather:true,width:1024,height:512});
 }
 return surface;
}
let worldWorker=null,worldWorkerUnavailable=false,worldJob=0;
const worldJobs=new Map();
async function bakeWorldPixels(spec){
 if(!worldWorkerUnavailable&&typeof Worker!=='undefined'){
  try{
   if(!worldWorker){
    worldWorker=new Worker(new URL('src/world-atlas-worker.js',document.baseURI));
    worldWorker.onmessage=({data})=>{
     const job=worldJobs.get(data.id);if(!job)return;
     worldJobs.delete(data.id);if(data.error)job.reject(Error(data.error));else job.resolve(data.pixels);
    };
    worldWorker.onerror=()=>{
     worldWorkerUnavailable=true;worldWorker.terminate();worldWorker=null;
     for(const job of worldJobs.values())job.reject(Error('Planet worker unavailable'));
     worldJobs.clear();
    };
   }
   return await new Promise((resolve,reject)=>{
    const id=++worldJob;worldWorker.postMessage({id,...spec});worldJobs.set(id,{resolve,reject});
   });
  }catch{worldWorkerUnavailable=true}
 }
 // Keep controls responsive on browsers that cannot start a worker.
 const atlas=worldAtlasPainter(spec.identity,spec.kind,spec.weather,spec.width,spec.height);
 for(let y=0;y<spec.height;){
  if(globalThis.scheduler?.yield)await scheduler.yield();
  else await new Promise(resolve=>setTimeout(resolve,0));
  const until=performance.now()+5;
  do{atlas.row(y++)}while(y<spec.height&&performance.now()<until);
 }
 return atlas.pixels;
}
function generatedWorldImage(path,spec){
 const canvas=document.createElement('canvas');
 // The same decode contract as an image also lets documentation captures wait
 // for a newly discovered world's real geography before recording it.
 const ready=new Promise(resolve=>setTimeout(resolve,0)).then(async()=>{
  const pixels=await bakeWorldPixels(spec);
  canvas.width=spec.width;canvas.height=spec.height;
  const g=canvas.getContext('2d');
  g.putImageData(new ImageData(pixels,spec.width,spec.height),0,0);
  if(!spec.weather&&spec.kind==='greyhaven'){
   const district='art/planet-greyhaven.webp';Art.cache(district);
   const industry=Art.images.get(district);await industry.decode();
   g.globalAlpha=.65;g.drawImage(industry,0,0,spec.width,spec.height);g.globalAlpha=1;
  }
  canvas.complete=true;canvas.naturalWidth=spec.width;
  if(Art.images.get(path)===canvas)Art.readyAt.set(path,Date.now());
 });
 canvas.decode=()=>ready;
 ready.catch(()=>{if(Art.images.get(path)===canvas)Art.faults.add(path)});
 return canvas;
}
// Limit decoded maps in long free-flight sessions and on memory-constrained devices.
function trimOrbitalCache(cache,path,release){
 if(!path.startsWith('art/worlds/'))return;
 const maps=[];
 for(const key of cache.keys())if(key.startsWith('art/worlds/'))maps.push(key);
 if(maps.length<12)return;
 const first=maps.find(key=>!activeWorldArt.has(key));if(!first)return;release?.(cache.get(first),first);cache.delete(first);
}
// Retain full image resolution when the software renderer looks down through
// an orbital ring. Subdivide the visible spherical cap around the observer,
// then project longitude and local material coordinates onto each triangle.
function orbitalTile(width,height){
 if(typeof OffscreenCanvas!=='undefined'&&OffscreenCanvas.prototype.transferToImageBitmap)return new OffscreenCanvas(width,height);
 const tile=document.createElement('canvas');tile.width=width;tile.height=height;return tile;
}
function orbitalTilePattern(ctx,tile){
 // The pixels are final. A pattern backed by a mutable canvas can snapshot
 // the entire tile again for every projection triangle during presentation.
 return ctx.createPattern(tile.transferToImageBitmap?.()||tile,'repeat');
}
function orbitalPaint(renderer,path,mirrored){
 if(!renderer.orbitalPaints)renderer.orbitalPaints=new Map();
 if(renderer.orbitalPaints.has(path))return renderer.orbitalPaints.get(path);
 const image=Art.image(path);if(!image)return null;
 let tile=image;
 if(mirrored){
  tile=orbitalTile(image.width*2,image.height*2);
  const g=tile.getContext('2d',{willReadFrequently:true});
  for(const x of [0,1])for(const y of [0,1]){
   g.save();g.translate(x*tile.width,y*tile.height);g.scale(x?-1:1,y?-1:1);g.drawImage(image,0,0);g.restore();
  }
 }
 const paint={pattern:orbitalTilePattern(renderer.ctx,tile),width:image.width,height:image.height};
 if(orbitalMaterials[path]?.[1]===0){
  // Project the sea mask with the map itself, so the shoreline stays smooth
  // even where a single projection triangle contains both land and ocean.
  const sea=orbitalTile(1024,512);
  const g=sea.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,sea.width,sea.height);
  const pixels=g.getImageData(0,0,sea.width,sea.height),data=pixels.data;
  for(let i=0;i<data.length;i+=4){
   const water=smoothStep(clamp((data[i+2]-data[i+1]+3)/20,0,1));
   const cloud=smoothStep(clamp((Math.min(data[i],data[i+1],data[i+2])-101)/101,0,1));
   data[i+3]=Math.round(255*Math.max(water,cloud*.64));
  }
  g.putImageData(pixels,0,0);
  paint.sea={pattern:orbitalTilePattern(renderer.ctx,sea),width:sea.width,height:sea.height};
 }
 trimOrbitalCache(renderer.orbitalPaints,path);renderer.orbitalPaints.set(path,paint);return paint;
}
function orbitalTriangle(ctx,paint,points,coords,alpha){
 if(alpha<.005)return;
 const [a,b,c]=points,[[u,v],[ub,vb],[uc,vc]]=coords;
 const du=(ub-u)*paint.width,dv=(vb-v)*paint.height,eu=(uc-u)*paint.width,ev=(vc-v)*paint.height,det=du*ev-eu*dv;
 if(Math.abs(det)<1e-6)return;
 const xx=((b.x-a.x)*ev-(c.x-a.x)*dv)/det,yx=((b.y-a.y)*ev-(c.y-a.y)*dv)/det;
 const xy=((c.x-a.x)*du-(b.x-a.x)*eu)/det,yy=((c.y-a.y)*du-(b.y-a.y)*eu)/det;
 paint.pattern.setTransform(new DOMMatrix([xx,yx,xy,yy,a.x-xx*u*paint.width-xy*v*paint.height,a.y-yx*u*paint.width-yy*v*paint.height]));
 ctx.globalAlpha=alpha;ctx.fillStyle=paint.pattern;ctx.fill();
}
function drawCanvasPlanetSurface(renderer,o){
 const camera=renderer.cam,delta=V.sub(camera.eye,o.pos),distance=V.len(delta),radius=o.scale[0],ratio=distance/radius;
 const mat=orbitalMaterials[o.texture];if(!mat||ratio<=1||ratio>=2.65&&mat[1]!==5&&!worldMaps.has(o.texture))return;
 const base=orbitalPaint(renderer,o.texture,false),terrain=orbitalPaint(renderer,mat[0],true);
 if(!base)return;
 const weather=mat[1]===0||mat[1]===5?orbitalPaint(renderer,'art/orbital-weather.webp',true):null;
 const repeats=Math.max(10,radius/1050);
 const detail=smoothStep(clamp((2.65-ratio)/1.05,0,1));
 const atmosphere=mat[2]?orbitalPaint(renderer,mat[2],false):null;
 const opacity=worldMaps.has(o.texture)||mat[1]===5?Art.opacity(o.texture):detail*Art.opacity(mat[0]);
 if(opacity<.005)return;
 const c=renderer.ctx,w=renderer.canvas.width,h=renderer.canvas.height,toward=V.mul(delta,1/distance);
 const [right,up]=lookAt([0,0,0],toward).basis,limb=Math.acos(1/ratio);
 const lamp=renderer.stellar&&(renderer.stellar.lightPos||renderer.stellar.pos);
 const sun=lamp&&renderer.stellar.directional?V.unit(V.sub(lamp,camera.eye)):V.unit([-.52,.68,-.49]);
 const vertex=(angle,azimuth)=>{
  const radial=V.add(V.mul(right,Math.cos(azimuth)),V.mul(up,Math.sin(azimuth)));
  const n=V.add(V.mul(toward,Math.cos(angle)),V.mul(radial,Math.sin(angle)));
  const world=V.add(o.pos,V.mul(n,radius)),p=renderer.project(world),l=o.basis.map(axis=>V.dot(n,axis));
  const lit=clamp(V.dot(n,lamp&&!renderer.stellar.directional?V.unit(V.sub(lamp,world)):sun),0,1);
  return {x:p.x*w,y:p.y*h,z:p.z,l,lit,u:.5+Math.atan2(l[0],l[2])/(2*Math.PI),v:.5-Math.asin(clamp(l[1],-1,1))/Math.PI};
 };
 const draw=(a,b,d)=>{
  const p=[a,b,d];if(p.some(v=>v.z<=.2)||p.every(v=>v.x<0)||p.every(v=>v.x>w)||p.every(v=>v.y<0)||p.every(v=>v.y>h))return;
  const cx=(a.x+b.x+d.x)/3,cy=(a.y+b.y+d.y)/3;
  // Cover half a framebuffer pixel beyond the mathematical edge to suppress
  // hairline gaps from independently antialiased adjacent triangles.
  c.beginPath();p.forEach((v,i)=>{const x=v.x-cx,y=v.y-cy,k=.65/(Math.hypot(x,y)||1);c[i?'lineTo':'moveTo'](v.x+x*k,v.y+y*k)});c.closePath();
  const uv=p.map(v=>[v.u-Math.round(v.u-a.u),v.v]);
  orbitalTriangle(c,base,p,uv,opacity);
  const n=a.l.map((v,k)=>(v+b.l[k]+d.l[k])/3),weights=n.map(v=>Math.abs(v)**7),sum=weights[0]+weights[1]+weights[2];
  const layers=[[2,1],[0,2],[0,1]];
  for(let j=0;j<3&&detail>0&&terrain;j++){
   const weight=weights[j]/(sum||1);if(weight<.03)continue;
   const [u,v]=layers[j],drift=worldClock*.008;
   const coords=(freq,advect)=>p.map(s=>[s.l[u]*freq+(advect ? .22*drift : 0),s.l[v]*freq+(advect ? .07*drift : 0)]);
   c.globalCompositeOperation=mat[1]===0?'source-over':'soft-light';
   orbitalTriangle(c,terrain,p,coords(repeats,mat[1]===4),opacity*detail*weight*(mat[2] ? .32 : mat[1]===0 ? .65 : .77));
   c.globalCompositeOperation='soft-light';
   orbitalTriangle(c,terrain,p,coords(repeats*3.17,mat[1]===4),opacity*detail*weight*.36);
   if(weather)orbitalTriangle(c,weather,p,coords(12,true),opacity*detail*weight*.22);
   c.globalCompositeOperation='source-over';
  }
  if(base.sea&&detail>0)orbitalTriangle(c,base.sea,p,uv,opacity*detail*.91);
  if(atmosphere){
   const phase=(worldClock*mat[4])%1;
   const cloudUV=uv.map(([u,v])=>[u+phase+.014*Math.sin(2*Math.PI*phase+v*11),v]);
   orbitalTriangle(c,atmosphere,p,cloudUV,opacity*mat[3]);
  }
  // Interpolate light through the triangle for a continuous terminator.
  const light=p.map(v=>v.lit),dx=b.x-a.x,dy=b.y-a.y,ex=d.x-a.x,ey=d.y-a.y,area=dx*ey-ex*dy;
  if(Math.abs(area)<.01)return;
  const gx=((light[1]-light[0])*ey-(light[2]-light[0])*dy)/area,gy=(dx*(light[2]-light[0])-ex*(light[1]-light[0]))/area,grad=gx*gx+gy*gy;
  c.globalAlpha=opacity*.7;
  if(grad<1e-10){c.fillStyle='rgb(7 18 31 / '+(1-light[0])+')';}
  else{
   const x=a.x-gx*light[0]/grad,y=a.y-gy*light[0]/grad,shade=c.createLinearGradient(x,y,x+gx/grad,y+gy/grad);
   shade.addColorStop(0,'#07121f');shade.addColorStop(1,'#07121f00');c.fillStyle=shade;
  }
  c.fill();
 };
 c.save();const rings=ratio>3?5:11,sectors=ratio>3?20:36,center=vertex(0,0);let prev=Array(sectors).fill(center);
 for(let row=1;row<=rings;row++){
  const angle=limb*(row/rings)**1.55,ring=Array.from({length:sectors},(_,i)=>vertex(angle,2*Math.PI*i/sectors));
  for(let i=0;i<sectors;i++){const j=(i+1)%sectors;draw(prev[i],ring[i],ring[j]);if(row>1)draw(prev[i],ring[j],prev[j]);}
  prev=ring;
 }
 c.restore();
}
