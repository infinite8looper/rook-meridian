'use strict';
const orbitalMaterials={
 'art/planet-greyhaven.webp':['art/orbital-land.webp',5],
 'art/planet-terran.webp':['art/orbital-land.webp',0],
 'art/planet-ice.webp':['art/orbital-ice.webp',1],
 'art/planet-desert.webp':['art/orbital-stone.webp',2],
 'art/planet-volcanic.webp':['art/orbital-stone.webp',3],
 'art/planet-gas.webp':['art/orbital-weather.webp',4],
 'art/planet-jade.webp':['art/orbital-weather.webp',4],
 'art/planet-iceGas.webp':['art/orbital-weather.webp',4],
 'art/planet-cobalt.webp':['art/orbital-weather.webp',4],
 'art/planet-amethyst.webp':['art/orbital-weather.webp',4]
};
const planetWeatherOpacity={terran:.65,ocean:.66,ice:.35,desert:.24,volcanic:.23,gas:.36,amethyst:.36,jade:.48,cobalt:.41,iceGas:.44};
const worldMaps=new Map(),activeWorldArt=new Set();
function planetSurfacePath(body,system){
 const kind=body.texture||'terran',identity=JSON.stringify([system,body.name]);
 const profile=azureSurfaceProfile(body,system)||copperfieldSurfaceProfile(body,system);
 const root='art/worlds/generated/'+encodeURIComponent(kind)+'/'+encodeURIComponent(identity)+(profile?'/'+profile.id:'');
 const surface=root+'/terrain',airless=['crater','redMoon','blueMoon','whiteStar','redStar','blueStar','yellowStar'].includes(kind),weather=airless?null:root+'/weather';
 if(!worldMaps.has(surface)){
  const material=airless?['art/orbital-stone.webp',6]:orbitalMaterials['art/planet-'+(kind==='dyson'?'volcanic':kind)+'.webp']||orbitalMaterials['art/planet-terran.webp'];
  orbitalMaterials[surface]=[profile?.detail||material[0],material[1],weather,planetWeatherOpacity[kind]??.29,.00008+(hash(identity+'|wind')/4294967296)*.00012];
  worldMaps.set(surface,{identity,kind,profile,weather:false,width:2048,height:1024});
  if(weather)worldMaps.set(weather,{identity,kind,profile,weather:true,width:1024,height:512});
 }
 return surface;
}
function stellarPhotosphere(star,system,color){
 const lon=72,lat=44,mesh=sphereMesh(lon,lat);
 mesh.surfaceAtlas=planetSurfacePath(star,system);mesh.uv=[];
 for(let i=0;i<lon;i++)for(let j=0;j<lat;j++)
  for(const [di,dj] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])mesh.uv.push((i+di)/lon,1-(j+dj)/lat);
 for(let i=0;i<mesh.c.length;i+=3){mesh.c[i]=color[0];mesh.c[i+1]=color[1];mesh.c[i+2]=color[2]}
 return mesh;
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
 const atlas=worldAtlasPainter(spec.identity,spec.kind,spec.weather,spec.width,spec.height,spec.profile);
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
// This first octave is evaluated only for a visible body whose larger bake is
// still pending. Both use identical spherical samples, poles, palette and seed.
const firstOrbitalImages=new Map(),firstOrbitalSuffix='/first';
function firstOrbitalImage(path){
 if(firstOrbitalImages.has(path))return firstOrbitalImages.get(path);
 const source=path.slice(0,-firstOrbitalSuffix.length);
 if(source.endsWith('/layers')){
  // Both preliminary maps share one existing GPU sampler during the blend.
  const base=source.slice(0,-7),air=orbitalMaterials[base]?.[2];
  const tile=orbitalTile(64,64),ctx=tile.getContext('2d');
  ctx.drawImage(firstOrbitalImage(base+firstOrbitalSuffix),0,0);
  if(air)ctx.drawImage(firstOrbitalImage(air+firstOrbitalSuffix),0,32);
  trimOrbitalCache(firstOrbitalImages,path);firstOrbitalImages.set(path,tile);
  return tile;
 }
 const spec=worldMaps.get(source);
 if(!spec)return null;
 const width=64,height=32,atlas=worldAtlasPainter(spec.identity,spec.kind,spec.weather,width,height,spec.profile);
 for(let y=0;y<height;y++)atlas.row(y);
 const tile=orbitalTile(width,height);
 tile.getContext('2d').putImageData(new ImageData(atlas.pixels,width,height),0,0);
 trimOrbitalCache(firstOrbitalImages,path);
 firstOrbitalImages.set(path,tile);
 return tile;
}
// Limit decoded maps in long free-flight sessions and on memory-constrained devices.
function trimOrbitalCache(cache,path,release){
 if(!path.startsWith('art/worlds/'))return;
 const maps=[];
 for(const key of cache.keys())if(key.startsWith('art/worlds/')&&key.endsWith(firstOrbitalSuffix)===path.endsWith(firstOrbitalSuffix))maps.push(key);
 if(maps.length<12)return;
 const first=maps.find(key=>!activeWorldArt.has(key.endsWith(firstOrbitalSuffix)?key.slice(0,-firstOrbitalSuffix.length):key));if(!first)return;release?.(cache.get(first),first);cache.delete(first);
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
function mirroredOrbitalTile(image){
 const tile=orbitalTile(image.width*2,image.height*2),g=tile.getContext('2d');
 for(const x of [0,1])for(const y of [0,1]){
  g.save();g.translate(x*tile.width,y*tile.height);g.scale(x?-1:1,y?-1:1);g.drawImage(image,0,0);g.restore();
 }
 return tile;
}
function orbitalPaint(renderer,path,mirrored){
 if(!renderer.orbitalPaints)renderer.orbitalPaints=new Map();
 if(renderer.orbitalPaints.has(path))return renderer.orbitalPaints.get(path);
 const image=path.endsWith(firstOrbitalSuffix)?firstOrbitalImage(path):Art.image(path);if(!image)return null;
 const tile=mirrored?mirroredOrbitalTile(image):image;
 const paint={pattern:orbitalTilePattern(renderer.ctx,tile),width:image.width,height:image.height};
 if(orbitalMaterials[path]?.[1]===4){
  // A gas giant's haze picks up the colour beneath it. Only broad bands
  // contribute to this low-frequency scattering term.
  const swatch=orbitalTile(64,32).getContext('2d',{willReadFrequently:true});
  swatch.drawImage(image,0,0,64,32);paint.hazeBands=swatch.getImageData(0,0,64,32).data;
 }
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
// Two neutral-grey gain maps let Canvas illuminate a ridge from the current
// star direction. A sample facing the light is compared to a second sample
// 0.022 material periods sunward, as in the flight shader. Both patterns
// are cached per stone/ice material, independent of world, heading or time.
function orbitalRidgePaint(renderer,path,terrain){
 if(terrain.ridge)return terrain.ridge;
 const source=Art.image(path),size=Math.min(256,source.width);
 const scratch=orbitalTile(size,size),ctx=scratch.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(source,0,0,size,size);
 const image=ctx.getImageData(0,0,size,size),heights=new Uint8Array(size*size);
 for(let i=0;i<heights.length;i++){
  const j=i*4;
  heights[i]=Math.round(.25*image.data[j]+.60*image.data[j+1]+.15*image.data[j+2]);
 }
 terrain.ridge=[false,true].map(sunward=>{
  const gains=Uint8ClampedArray.from({length:256},(_,i)=>{
   const h=i/255,slope=Math.exp(1.9*(h-.45));
   return 128*(sunward?clamp(1/slope,.72,1.40):clamp((.52+1.30*(.77*h+.23*.45))*slope,.61,1.8));
  });
  for(let i=0;i<heights.length;i++){
   const j=i*4;image.data[j]=image.data[j+1]=image.data[j+2]=gains[heights[i]];
  }
  ctx.putImageData(image,0,0);
  const tile=mirroredOrbitalTile(scratch);
  return {pattern:orbitalTilePattern(renderer.ctx,tile),width:size,height:size};
 });
 return terrain.ridge;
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
// A nearby sphere occupies a cone about the eye. Project its tangent circle,
// including when the center lies outside the window or behind the camera.
function orbitalLimb(eye,center,radius){
 const delta=V.sub(eye,center),range=V.len(delta),axis=V.mul(delta,1/range);
 const cos=radius/range,ringRadius=radius*Math.sqrt(1-cos*cos);
 const origin=V.add(center,V.mul(axis,radius*cos)),[right,up]=lookAt([0,0,0],axis).basis;
 return Array.from({length:128},(_,i)=>{
  const a=i*Math.PI/64;
  return V.add(origin,V.add(V.mul(right,ringRadius*Math.cos(a)),V.mul(up,ringRadius*Math.sin(a))));
 });
}
// Intersect the sphere's cone of tangent rays with the image plane. Away
// from the optical axis its centre shifts and the radial diameter stretches.
function orbitalLimbEllipse(renderer,obj){
 const {canvas,cam,lens}=renderer,offset=V.sub(obj.pos,cam.eye),r=obj.scale[0];
 const [x,y,z]=cam.basis.map(axis=>V.dot(offset,axis));
 if(z<=r+.21)return null;
 const focal=canvas.height/(2*lens[1]),depth=(z-r)*(z+r);
 const minor=r*focal/Math.sqrt(depth),major=minor*Math.sqrt(1+(x*x+y*y)/depth);
 return {x:canvas.width/2+focal*x*z/depth,y:canvas.height/2-focal*y*z/depth,
  major,minor,angle:Math.atan2(-y,x)};
}
const orbitalHazeColours=[[.25,.58,1],[.47,.72,.88],[.91,.54,.29],[.52,.23,.12],[.6,.58,.52],[.91,.57,.29]];
// Sample the ray/sphere intersection across the visible part of the disc.
// The twin suns colour the opaque surface; atmospheric scattering adds light
// after that pass. Both maps share the clip used by the terrain.
function paintOrbitalLightMap(renderer,o,box){
 const {ctx,canvas,cam,lens}=renderer,w=canvas.width,h=canvas.height;
 const x0=clamp(Math.floor(box[0]),0,w),y0=clamp(Math.floor(box[1]),0,h);
 const width=clamp(Math.ceil(box[2]),0,w)-x0,height=clamp(Math.ceil(box[3]),0,h)-y0;
 const type=orbitalMaterials[o.texture]?.[1],haze=orbitalHazeColours[type];
 const mapped=worldMaps.has(o.texture);
 if(width<=0||height<=0||(!o.lights&&!haze&&!mapped))return;
 const size=96;
 const cols=o.lights?size:Math.min(size,Math.max(4,Math.ceil(width/4)));
 const rows=o.lights?size:Math.min(size,Math.max(4,Math.ceil(height/4)));
 function layer(key){
  const tile=renderer[key+'Tile']??=orbitalTile(size,size),paint=tile.getContext('2d');
  const image=renderer[key+'Pixels']??=paint.createImageData(size,size);
  return {tile,paint,image};
 }
 const surface=(o.lights||mapped)&&layer('orbitalLight'),air=haze&&layer('orbitalHaze');
 const inCamera=vector=>cam.basis.map(axis=>V.dot(axis,vector));
 const center=inCamera(V.sub(o.pos,cam.eye)),radius=o.scale[0],offset=V.dot(center,center)-radius*radius;
 const lights=o.lights?.rays,axes=lights?.map(ray=>inCamera(ray.axis));
 const irradiance=[0,0,0];
 const star=renderer.stellar,pointLight=star&&!star.directional;
 const sun=inCamera(star?V.sub(star.lightPos||star.pos,cam.eye):[-.52,.68,-.49]);
 const gasBands=type===4&&renderer.orbitalPaints?.get(o.texture)?.hazeBands;
 const local=gasBands&&o.basis.map(inCamera);
 const harbour=orbitalMaterials[o.texture]?.[0]===azureTopo&&inCamera(o.basis[1]);
 for(let row=0;row<rows;row++){
  const dy=(1-2*(y0+(row+.5)*height/rows)/h)*lens[1];
  for(let col=0;col<cols;col++){
   const dx=(2*(x0+(col+.5)*width/cols)/w-1)*lens[0];
   const norm=1+dx*dx+dy*dy,dot=dx*center[0]+dy*center[1]+center[2];
   const root=Math.sqrt(Math.max(0,dot*dot-norm*offset));
   const t=(dot-root)/norm,nx=t*dx-center[0],ny=t*dy-center[1],nz=t-center[2];
   const length=Math.sqrt(nx*nx+ny*ny+nz*nz)||1,at=4*(row*size+col);
   if(lights){
    for(let k=0;k<3;k++)irradiance[k]=o.lights.ambient[k];
    for(let i=0;i<lights.length;i++){
     const axis=axes[i],lambert=Math.max(0,(nx*axis[0]+ny*axis[1]+nz*axis[2])/length);
     for(let k=0;k<3;k++)irradiance[k]+=lights[i].rgb[k]*lambert;
    }
   }
   // dot(normal, direction to eye) at the front intersection.
   const rim=(1-clamp(root/(radius*Math.sqrt(norm)),0,1))**3;
   const sx=sun[0]-(pointLight?t*dx:0),sy=sun[1]-(pointLight?t*dy:0),sz=sun[2]-(pointLight?t:0);
   const diffuse=Math.max(0,(nx*sx+ny*sy+nz*sz)/(length*(Math.hypot(sx,sy,sz)||1)));
   const polar=harbour?smoothStep(clamp(((nx*harbour[0]+ny*harbour[1]+nz*harbour[2])/length-.8)/.16,0,1)):0;
   const strength=rim*(type===5?.46:.25+.75*diffuse);
   let band=0;
   if(gasBands){
    const component=axis=>(nx*axis[0]+ny*axis[1]+nz*axis[2])/length;
    const u=.5+Math.atan2(component(local[0]),component(local[2]))/(2*Math.PI);
    const v=.5-Math.asin(clamp(component(local[1]),-1,1))/Math.PI;
    band=4*(Math.min(31,Math.floor(v*32))*64+(Math.floor(u*64)%64));
   }
   for(let k=0;k<3;k++){
    const channel=lights?irradiance[k]:type===5?.22+.89*diffuse:.11+.99*diffuse;
    if(surface)surface.image.data[at+k]=255*channel;
    if(air){
     const colour=gasBands ? .62*haze[k]+.38*gasBands[band+k]/255 : haze[k];
     const dust=type===5?.08*rim+.42*rim**8:0;
     const sky=colour*((lights ? rim*.65*channel : strength)+dust);
     air.image.data[at+k]=255*(sky*(1-polar)+polar*haze[k]*(.08+.78*rim*rim+.72*rim**10));
    }
   }
   if(surface)surface.image.data[at+3]=255;
   if(air)air.image.data[at+3]=255;
  }
 }
 ctx.save();
 for(const [map,blend] of [[surface,'multiply'],[air,'lighter']]){
  if(!map)continue;
  map.paint.putImageData(map.image,0,0,0,0,cols,rows);ctx.globalCompositeOperation=blend;
  ctx.drawImage(map.tile,0,0,cols,rows,x0,y0,width,height);
 }
 ctx.restore();
}
// The centre-to-eye distance can differ by many kilometres from the first
// surface on an oblique ray through the visible limb.
function orbitalCloudPath(fog,ray,sight){
 if(fog.sheet)return Math.min(sight,dustColumn(fog,ray));
 if(!fog.voidRadius)return sight;
 const center=fog.voidOffset,along=V.dot(center,ray);
 const disc=along*along+fog.voidRadius*fog.voidRadius-V.dot(center,center);
 if(disc<=0)return sight;
 const half=Math.sqrt(disc);
 return sight-Math.max(0,Math.min(sight,along+half)-Math.max(0,along-half));
}
// The shelf sky uses this share of the directional light over its base tint.
const orbitalShelfBlend=.83;
function orbitalShelfRange(weather){
 return weather.key?(shelfProfiles.get(weather.key)?.band?.[2]??300):0;
}
function paintOrbitalCloud(renderer,o,bounds){
 const {ctx,canvas,cam,lens,fog,shelfSky}=renderer,w=canvas.width,h=canvas.height;
 const x=clamp(Math.floor(bounds[0]),0,w),y=clamp(Math.floor(bounds[1]),0,h);
 const width=clamp(Math.ceil(bounds[2]),0,w)-x,height=clamp(Math.ceil(bounds[3]),0,h)-y;
 if(width<=0||height<=0)return;
 const size=64,cols=Math.min(size,Math.max(4,Math.ceil(width/4))),rows=Math.min(size,Math.max(4,Math.ceil(height/4)));
 const tile=renderer.orbitalCloudTile??=orbitalTile(size,size),g=tile.getContext('2d');
 const pixels=renderer.orbitalCloudPixels??=g.createImageData(size,size);
 const delta=V.sub(o.pos,cam.eye),center=cam.basis.map(axis=>V.dot(axis,delta));
 const offset=V.dot(delta,delta)-o.scale[0]*o.scale[0],base=rgb(fog.color),scatterRange=orbitalShelfRange(fog.shelfWeather);
 const lerp=(a,b,t)=>a+(b-a)*t;
 const sw=shelfSky.tile.width,sh=shelfSky.tile.height,sky=shelfSky.pixels.data;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const u=(x+(i+.5)*width/cols)/w,v=(y+(j+.5)*height/rows)/h,dx=(2*u-1)*lens[0],dy=(1-2*v)*lens[1];
  const along=(dx*center[0]+dy*center[1]+center[2])/Math.hypot(dx,dy,1);
  const sight=Math.max(0,along-Math.sqrt(Math.max(0,along*along-offset)));
  const ray=sight<scatterRange||fog.sheet||fog.voidRadius?
   V.unit(V.add(cam.basis[2],V.add(V.mul(cam.basis[0],dx),V.mul(cam.basis[1],dy)))):null;
  const path=orbitalCloudPath(fog,ray,sight),at=4*(j*size+i);
  if(sight<scatterRange){
   const scatter=shelfScatter(fog.shelfWeather,cam.eye,ray,sight);
   for(let k=0;k<3;k++)pixels.data[at+k]=255*(base[k]+orbitalShelfBlend*(clamp(base[k]*.65+scatter[k],0,1)-base[k]));
  }else{
   // The sky already evaluated these puffs and lightning in this frame.
   const sx=clamp(u*sw-.5,0,sw-1),sy=clamp(v*sh-.5,0,sh-1),a=Math.floor(sx),b=Math.floor(sy);
   const left=4*(b*sw+a),right=4*(b*sw+Math.min(a+1,sw-1)),down=b<sh-1?4*sw:0;
   for(let k=0;k<3;k++){
    const top=lerp(sky[left+k],sky[right+k],sx-a),bottom=lerp(sky[left+down+k],sky[right+down+k],sx-a);
    pixels.data[at+k]=lerp(255*base[k],lerp(top,bottom,sy-b),orbitalShelfBlend);
   }
  }
  pixels.data[at+3]=255*-Math.expm1(-fog.density*.65*path);
 }
 g.putImageData(pixels,0,0,0,0,cols,rows);
 ctx.drawImage(tile,0,0,cols,rows,x,y,width,height);
}
function drawCanvasGlobe(renderer,o){
 const ctx=renderer.ctx,w=renderer.canvas.width,h=renderer.canvas.height,radius=o.scale[0];
 const eye=renderer.cam.eye,delta=V.sub(o.pos,eye),distance=V.len(delta);
 const x=o.proj.x*w,y=o.proj.y*h,projected=Math.max(.55,radius*h/(2*renderer.lens[1]*Math.max(.2,o.proj.z)));
 if(o.proj.z+radius<=.21)return;
 const ellipse=orbitalLimbEllipse(renderer,o);
 let bounds=[x-projected,y-projected,x+projected,y+projected];
 ctx.save();ctx.beginPath();
 if(ellipse){
  const {x:cx,y:cy,major,minor,angle}=ellipse,cos=Math.cos(angle),sin=Math.sin(angle);
  const dx=Math.hypot(major*cos,minor*sin),dy=Math.hypot(major*sin,minor*cos);
  bounds=[cx-dx,cy-dy,cx+dx,cy+dy];
  ctx.ellipse(cx,cy,major,minor,angle,0,2*Math.PI);
 }else if(distance>radius){
  const limb=orbitalLimb(eye,o.pos,radius);
  const points=renderer.clipFace(limb,limb.map(v=>renderer.project(v).z),.21);
  if(points.length<3){ctx.restore();return}
  bounds=[w,h,0,0];
  points.forEach((v,i)=>{const p=renderer.project(v);bounds[0]=Math.min(bounds[0],p.x*w);bounds[1]=Math.min(bounds[1],p.y*h);bounds[2]=Math.max(bounds[2],p.x*w);bounds[3]=Math.max(bounds[3],p.y*h);ctx[i?'lineTo':'moveTo'](p.x*w,p.y*h)});ctx.closePath();
 }else ctx.arc(x,y,projected,0,2*Math.PI);
 // Follow the projected limb even where the horizon curves out of
 // frame. The opaque surface below will mask the inward half of the glow.
 if(orbitalMaterials[o.texture]?.[1]===5&&distance>radius&&projected>6){
  const span=clamp(h*radius/(2*renderer.lens[1]*Math.sqrt(distance*distance-radius*radius)),1,h*2);
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const [scale,paint] of [[.026,'#ea6e2818'],[.012,'#ff843a29'],[.0035,'#ffbf739b']]){
   ctx.strokeStyle=paint;ctx.lineWidth=Math.max(.65,scale*span);ctx.stroke();
  }
  ctx.restore();
 }
 ctx.clip();
 const haze=renderer.orbitalFogSky;
 // A sightline may pass through a clear pocket on the way to the
 // planet. Even the longest such chord cannot exceed its diameter.
 if(haze&&(distance-radius-2*(renderer.fog.voidRadius||0))*renderer.fog.density*.65>Math.log(510)){
  // Even the closest point transmits less than half a colour level. Paint
  // the sky once to hide farther bodies without leaving a solid-colour rim.
  ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
  ctx.restore();return;
 }
 const cloud=renderer.fog?.density&&renderer.fog.shelfWeather&&renderer.shelfSky;
 if(cloud&&!renderer.fog.sheet&&!renderer.fog.voidRadius&&
   (distance-radius)*renderer.fog.density*.65>Math.log(510)&&distance-radius>=orbitalShelfRange(renderer.fog.shelfWeather)){
  // The nearest point transmits under half an 8-bit level. Reuse the sky's
  // full-depth angular light, occluding farther objects before drawing it.
  ctx.fillStyle=renderer.fog.color;ctx.fillRect(0,0,w,h);
  ctx.globalAlpha=orbitalShelfBlend;ctx.drawImage(renderer.shelfSky.tile,0,0,w,h);
  ctx.restore();return;
 }
 // Paint all layers inside this same silhouette, including the fog at the limb.
 const name=o.texture.split('/').pop().replace('planet-','disc-'),path='art/'+name;
 const im=worldMaps.has(o.texture)||o.texture==='art/planet-greyhaven.webp'?null:Art.image(path),opacity=im?Art.opacity(path):0;
 let fill='#0e1e2b';
 if(o.proj.z>.2){
  fill=ctx.createRadialGradient(x-projected*.45,y-projected*.45,projected*.1,x,y,projected);
  fill.addColorStop(0,o.color);fill.addColorStop(1,'#0e1e2b');
 }
 ctx.fillStyle=fill;ctx.fillRect(0,0,w,h);
 if(im&&opacity>0&&o.proj.z>.2){
  ctx.globalAlpha=opacity;
  if(ellipse){
   ctx.save();ctx.translate(ellipse.x,ellipse.y);ctx.rotate(ellipse.angle);
   ctx.scale(ellipse.major,ellipse.minor);ctx.rotate(-ellipse.angle);
   ctx.drawImage(im,-1,-1,2,2);ctx.restore();
  }else ctx.drawImage(im,x-projected,y-projected,2*projected,2*projected);
  ctx.globalAlpha=1;
 }
 drawCanvasPlanetSurface(renderer,o);
 paintOrbitalLightMap(renderer,o,bounds);
 if(orbitalMaterials[o.texture]?.[0]===azureTopo)paintAzureHarbour(renderer,o);
 if(cloud){
  paintOrbitalCloud(renderer,o,bounds);
 }else if(renderer.fog?.density){
  let pathLength=Math.max(0,distance-radius);
  if(distance>0)pathLength=orbitalCloudPath(renderer.fog,V.mul(delta,1/distance),pathLength);
  const column=Math.min(.65*pathLength,renderer.fog.orbitalColumn??Infinity);
  ctx.fillStyle=haze||renderer.fog.color;ctx.globalAlpha=1-Math.exp(-renderer.fog.density*column);
  ctx.fillRect(0,0,w,h);
 }
 ctx.restore();
}
function drawCanvasPlanetSurface(renderer,o){
 const camera=renderer.cam,delta=V.sub(camera.eye,o.pos),distance=V.len(delta),radius=o.scale[0],ratio=distance/radius;
 const mat=orbitalMaterials[o.texture];if(!mat||ratio<=1||!o.lights&&ratio>=2.65&&mat[1]!==5&&!worldMaps.has(o.texture))return;
 const mapped=worldMaps.has(o.texture),fullAlpha=Art.opacity(o.texture);
 const base=fullAlpha>0?orbitalPaint(renderer,o.texture,false):null;
 const first=mapped&&fullAlpha<1?orbitalPaint(renderer,o.texture+firstOrbitalSuffix,false):null;
 if(!base&&!first)return;
 // At long range the named surface and clouds still move. Only the close
 // detail uses mirrored tiles, which are expensive to build on first sight.
 const detail=smoothStep(clamp((2.65-ratio)/1.05,0,1));
 const terrain=detail>0&&mat[0]!==azureTopo?orbitalPaint(renderer,mat[0],true):null;
 const weather=terrain&&(mat[1]===0||mat[1]===5)?orbitalPaint(renderer,'art/orbital-weather.webp',true):null;
 const repeats=Math.max(10,radius/1050);
 const cloudAlpha=mat[2]?Art.opacity(mat[2]):0;
 const atmosphere=cloudAlpha>0?orbitalPaint(renderer,mat[2],false):null;
 const firstCloud=mat[2]&&cloudAlpha<1?orbitalPaint(renderer,mat[2]+firstOrbitalSuffix,false):null;
 const opacity=mapped?1:o.lights||mat[1]===5?fullAlpha:detail*Art.opacity(mat[0]);
 if(opacity<.005)return;
 const c=renderer.ctx,w=renderer.canvas.width,h=renderer.canvas.height,toward=V.mul(delta,1/distance);
 const [right,up]=lookAt([0,0,0],toward).basis,limb=Math.acos(1/ratio);
 const lamp=renderer.stellar&&(renderer.stellar.lightPos||renderer.stellar.pos);
 const sun=lamp&&renderer.stellar.directional?V.unit(V.sub(lamp,camera.eye)):V.unit([-.52,.68,-.49]);
 const rocky=terrain&&[1,2,3,6].includes(mat[1]);
 const ridges=rocky?orbitalRidgePaint(renderer,mat[0],terrain):null;
 const localSun=o.basis.map(axis=>V.dot(sun,axis));
 const localRays=o.lights?.rays.map(ray=>({axis:o.basis.map(a=>V.dot(a,ray.axis)),power:V.dot(ray.rgb,[.2126,.7152,.0722])}));
 const flow=[.22,.07,-.15],offset=[1.7,.59,-2.82],layers=[[2,1],[0,2],[0,1]];
 const vertex=(angle,azimuth)=>{
  const radial=V.add(V.mul(right,Math.cos(azimuth)),V.mul(up,Math.sin(azimuth)));
  const n=V.add(V.mul(toward,Math.cos(angle)),V.mul(radial,Math.sin(angle)));
  const world=V.add(o.pos,V.mul(n,radius)),p=renderer.project(world),l=o.basis.map(axis=>V.dot(n,axis));
  const lit=mapped?0:clamp(V.dot(n,lamp&&!renderer.stellar.directional?V.unit(V.sub(lamp,world)):sun),0,1);
  return {x:p.x*w,y:p.y*h,z:p.z,l,lit,u:.5+Math.atan2(l[0],l[2])/(2*Math.PI),v:.5-Math.asin(clamp(l[1],-1,1))/Math.PI};
 };
 const draw=(a,b,d)=>{
  const p=[a,b,d];if(p.some(v=>v.z<=.2)||p.every(v=>v.x<0)||p.every(v=>v.x>w)||p.every(v=>v.y<0)||p.every(v=>v.y>h))return;
  const cx=(a.x+b.x+d.x)/3,cy=(a.y+b.y+d.y)/3;
  // Cover half a framebuffer pixel beyond the mathematical edge to suppress
  // hairline gaps from independently antialiased adjacent triangles.
  c.beginPath();p.forEach((v,i)=>{const x=v.x-cx,y=v.y-cy,k=.65/(Math.hypot(x,y)||1);c[i?'lineTo':'moveTo'](v.x+x*k,v.y+y*k)});c.closePath();
  const uv=p.map(v=>[v.u-Math.round(v.u-a.u),v.v]);
  if(first)orbitalTriangle(c,first,p,uv,1);
  if(base)orbitalTriangle(c,base,p,uv,mapped?fullAlpha:opacity);
  if(terrain){
   const n=a.l.map((v,k)=>(v+b.l[k]+d.l[k])/3),weights=n.map(v=>Math.abs(v)**7),sum=weights[0]+weights[1]+weights[2];
   let tangent;
   if(ridges){
    let light=localSun;
    if(localRays){
     light=[0,0,0];
     for(const ray of localRays)light=V.add(light,V.mul(ray.axis,ray.power*Math.max(0,V.dot(n,ray.axis))));
     light=V.unit(light);
    }else if(lamp&&!renderer.stellar.directional){
     const world=mountToWorld(V.mul(n,radius),o.pos,o.basis,1),direction=V.unit(V.sub(lamp,world));
     light=o.basis.map(axis=>V.dot(axis,direction));
    }
    tangent=V.sub(light,V.mul(n,V.dot(n,light)));
   }
   for(let j=0;j<3;j++){
    const weight=weights[j]/(sum||1);if(weight<.03)continue;
    const [u,v]=layers[j],drift=worldClock*.008;
    const coords=(freq,advect,fine=false)=>p.map(s=>[u,v].map(axis=>{
     let x=s.l[axis]*freq*(mat[1]===4&&axis===1?3.4:1)+(advect?flow[axis]*drift:0);
     return fine?3.17*x+offset[axis]:x;
    }));
    if(ridges){
     const field=coords(repeats,false),sunward=field.map(([a,b])=>[a+.022*tangent[u],b+.022*tangent[v]]);
     c.globalCompositeOperation='overlay';
     orbitalTriangle(c,ridges[0],p,field,opacity*detail*weight*.75);
     orbitalTriangle(c,ridges[1],p,sunward,opacity*detail*weight*.75);
     c.globalCompositeOperation='source-over';continue;
    }
    c.globalCompositeOperation=mat[1]===0?'source-over':'soft-light';
    orbitalTriangle(c,terrain,p,coords(repeats,mat[1]===4),opacity*detail*weight*(mat[2] ? .32 : mat[1]===0 ? .65 : .77));
    c.globalCompositeOperation='soft-light';
    orbitalTriangle(c,terrain,p,coords(repeats,mat[1]===4,true),opacity*detail*weight*.36);
    if(weather)orbitalTriangle(c,weather,p,coords(12,true),opacity*detail*weight*.22);
    c.globalCompositeOperation='source-over';
   }
  }
  if(base?.sea&&detail>0)orbitalTriangle(c,base.sea,p,uv,fullAlpha*detail*.91);
  if(atmosphere||firstCloud){
   const phase=(worldClock*mat[4])%1;
   const cloudUV=uv.map(([u,v])=>[u+phase+.014*Math.sin(2*Math.PI*phase+v*11),v]);
   if(firstCloud)orbitalTriangle(c,firstCloud,p,cloudUV,opacity*mat[3]*(1-cloudAlpha));
   if(atmosphere)orbitalTriangle(c,atmosphere,p,cloudUV,opacity*mat[3]*cloudAlpha);
  }
  if(o.lights||mapped)return;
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
 // New meridians and parallels grow out of the existing grid. The old
 // 5 × 20 and 11 × 36 grids put the same coastline at different pixels the
 // instant the pilot crossed three planetary radii.
 const subdivision=smoothStep(clamp((5.5-ratio)/2.5,0,1));
 const rings=subdivision>0?10:5,sectors=rings*4;
 const fraction=(i,count)=>(subdivision>0&&i%2?i-1+subdivision:i)/count;
 c.save();const center=vertex(0,0);let prev=Array(sectors).fill(center);
 for(let row=1;row<=rings;row++){
  const angle=limb*fraction(row,rings)**1.55,ring=Array.from({length:sectors},(_,i)=>vertex(angle,2*Math.PI*fraction(i,sectors)));
  for(let i=0;i<sectors;i++){const j=(i+1)%sectors;draw(prev[i],ring[i],ring[j]);if(row>1)draw(prev[i],ring[j],prev[j]);}
  prev=ring;
 }
 c.restore();
}
