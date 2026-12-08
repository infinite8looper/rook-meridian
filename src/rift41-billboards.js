'use strict';

const riftFragmentAtlas='art/rift41-fragments.webp';
const riftDebrisRegions=[
 {name:rift41GlobalGrid.name,pos:rift41Fragments.pos,r:rift41Fragments.radius,cuts:rift41Cuts.slice(0,9)},
 ...rift41Fields.map(field=>({name:field.name,pos:rift41Point(field.pos),r:8000,cuts:[]}))
];
function riftDebrisQuality(quality,{ice=false}={}){
 const detail=quality==='native'?1:clamp((quality-.6)/.4,0,1);
 const count=Math.round((ice?600:400)*(.25+.75*detail)),start=(ice?1000:1200)*(.75+.25*detail*detail);
 const tan=Math.tan(35*Math.PI/180),radius=start*tan/(1-tan),near=1400*(.65+.35*detail);
 return {ice,count,radius,offset:start+radius,near,far:near+500,fillScale:near/1400,fade:ice ? .35 : .5};
}
function inRiftDebrisRegion(region,pos){
 if(region.worldContains)return region.worldContains(pos);
 if(region.contains)return region.contains(V.sub(pos,nativeWreckCharts['Omega-5'].offset));
 return dist(region.pos,pos)<region.r&&!region.cuts.some(cut=>dist(pos,cut.pos)<cut.r);
}
function placeRiftCard(card,pool,center,radius,scatter){
 const rand=pool.random,angle=rand()*Math.PI*2,y=rand()*2-1,w=Math.sqrt(1-y*y);
 const length=radius*(scatter?Math.cbrt(rand()):1);
 card.pos=[center[0]+length*w*Math.cos(angle),center[1]+length*y,center[2]+length*w*Math.sin(angle)];
 card.visible=inRiftDebrisRegion(pool.region,card.pos);
}
function riftCardAlpha(depth,squared,settings,near=settings.near){
 const {radius,offset,fade}=settings;
 const band=radius*(fade+(1-fade)*.5*clamp((depth-offset)/radius,0,1));
 const radial=clamp((radius*radius-squared)/(band*band),0,1);
 return radial*clamp((depth-near)/500,0,1);
}
function visitRiftCards(pools,camera,settings,visit){
 const {count,radius,offset}=settings,center=V.add(camera.eye,V.mul(camera.basis[2],offset));
 for(const region of settings.regions||(settings.ice?rift5DebrisRegions:riftDebrisRegions)){
  const near=region.fill?region.fill*settings.fillScale:settings.near;
  const excess=region.excess?region.excess(camera.eye):dist(region.pos,camera.eye)-region.r;
  if(excess>(offset+radius)*1.25){pools.delete(region);continue}
  let pool=pools.get(region);
  const scatter=!pool||pool.cards.length!==count||dist(center,pool.center)>2*radius;
  if(scatter){
   const random=seeded(region.name+'/'+center.map(n=>Math.floor(n/400)).join('/'));
   const [minWidth,maxWidth]=settings.widths||(settings.ice?[90,110]:[40,110]);
   const cards=Array.from({length:count},()=>({width:minWidth+(maxWidth-minWidth)*random(),tile:Math.floor(64*random()),flip:random()<.5?-1:1}));
   pool={region,cards,random};pools.set(region,pool);
  }
  pool.center=center;
  for(const card of pool.cards){
   if(scatter)placeRiftCard(card,pool,center,radius,true);
   const delta=V.sub(card.pos,center),squared=V.dot(delta,delta);
   if(squared>radius*radius+10){placeRiftCard(card,pool,center,radius,false);continue}
   if(!card.visible)continue;
   const depth=offset+V.dot(delta,camera.basis[2]),alpha=riftCardAlpha(depth,squared,settings,near);
   if(alpha>=.02)visit(card,alpha);
  }
 }
}
// Keep the fixed cube scene continuous past the simulation's 1,400 m neighbourhood.
// These outer pieces share its generator but never enter the contact or collision lists.
function drawRiftCubeShell(r,camera,settings){
 const offset=nativeWreckCharts[settings.ice?'Omega-5':'Omega-41'].offset,eye=V.sub(camera.eye,offset),far=settings.near,margin=320;
 const corners=[eye];
 for(const x of [-1,1])for(const y of [-1,1]){
  corners.push(mountToWorld([x*r.lens[0]*far,y*r.lens[1]*far,far],eye,camera.basis,1));
 }
 const lo=eye.map((_,k)=>Math.floor((Math.min(...corners.map(c=>c[k]))-margin)/400));
 const hi=eye.map((_,k)=>Math.floor((Math.max(...corners.map(c=>c[k]))+margin)/400));
 if(r.riftShellIce!==settings.ice){r.riftOuterCubes=new Map();r.riftShellIce=settings.ice}
 const cache=r.riftOuterCubes,active=new Set();
 for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){
  const local=[x,y,z].map(v=>(v+.5)*400),key=local.join('/');
  if(flight.riftCells?.has(key))continue;
  const center=V.add(offset,local),rel=V.sub(center,camera.eye),depth=V.dot(rel,camera.basis[2]);
  if(depth< -margin||depth>=far||Math.abs(V.dot(rel,camera.basis[0]))>depth*r.lens[0]+margin||
   Math.abs(V.dot(rel,camera.basis[1]))>depth*r.lens[1]+margin)continue;
  active.add(key);
  let rows=cache.get(key);
  if(!rows){
   const field=settings.ice?rift5Fields.find(f=>f.contains(local)):
    rift41Fields.find(f=>dist(f.pos,local)<8000)||(dist(rift41GlobalGrid.pos,local)<rift41Fragments.radius&&!rift41Fragments.excluded(center,0)?rift41GlobalGrid:null);
   const cube=field&&rift41Cube(local,field.global ? .5 : .2);
   rows=cube?field.sizes.map((_,i)=>riftFixedPiece(field,cube,center,key,i)):[];cache.set(key,rows);
  }
  for(const row of rows)drawRiftFixedRock(row,r,camera,settings);
 }
 for(const key of cache.keys())if(!active.has(key))cache.delete(key);
}
function drawRiftFixedRock(e,r,camera,settings){
 const depth=V.dot(V.sub(e.riftCubeCenter,camera.eye),camera.basis[2]);
 // Retail measures its cube plane from a point 500 m behind the eye.
 const fill=e.riftFill?e.riftFill*settings.fillScale:settings.near;
 const opacity=clamp((fill-depth)/200,0,1);
 if(opacity<=0)return;
 if(!r.gl&&drawPrisonIceCard(e,r,dist(camera.eye,e.pos),opacity))return;
 // Dither only the outer half-cube so background stars and more distant cards
 // pass the same depth test in the spaces between fading mesh pixels.
 if(opacity<1&&r.gl)r.gl.uniform1f(r.loc(r.geo,'meshDissolve'),1-opacity);
 if(e.riftSpike)r.mesh(e.mineField===newgateField?'custody perimeter spike':'rift mine spike',()=>asteroidTemplate(e),e.pos,e.scale,e.riftAxes,17);
 else if(e.ice)r.mesh('ice'+e.model,()=>asteroidTemplate(e),e.pos,e.scale,e.riftAxes,10,'#ffffff','art/orbital-ice.webp');
 else r.mesh('r'+e.model,()=>asteroidTemplate(e),e.pos,e.scale,e.riftAxes,3);
 if(opacity<1&&r.gl)r.gl.uniform1f(r.loc(r.geo,'meshDissolve'),0);
}
function drawRiftDebris(r,camera){
 const settings=r.riftDetail;
 drawRiftCubeShell(r,camera,settings);
 if(settings.ice)drawRift5Bands(r,camera);
 const path=settings.ice?riftIceAtlas:riftFragmentAtlas,atlas=Art.image(path);
 if(!atlas)return;
 if(r.riftPoolIce!==settings.ice){r.riftCardPools=new Map();r.riftPoolIce=settings.ice}
 const pools=r.riftCardPools;
 visitRiftCards(pools,camera,settings,(card,alpha)=>{
  const proj=r.project(card.pos),pad=card.width/proj.z;
  if(Math.abs(proj.x-.5)>.5+pad/r.lens[0]||Math.abs(proj.y-.5)>.5+pad/r.lens[1])return;
  const sun=settings.ice?rift5LightAxis:V.sub(rift41Star.pos,card.pos);
  const angle=Math.atan2(V.dot(sun,camera.basis[1]),V.dot(sun,camera.basis[0]))+(card.flip<0?Math.PI:0);
  const sprite={card:true,img:atlas,path,riftTile:card.tile,pos:card.pos,proj,width:card.width,angle,flip:card.flip,intensity:alpha};
  if(r.gl)(r.riftBatch??=[]).push(sprite);else r.faces.push(sprite);
 });
}
function riftCardProgram(program,common){
 return program(common+`attribute vec3 point;attribute vec2 offset,uv;attribute float opacity;
 varying vec2 tileUV;varying float fade;
 void main(){gl_Position=project(point+vr*offset.x+vu*offset.y);tileUV=uv;fade=opacity;}`,
 `precision mediump float;uniform sampler2D tex;varying vec2 tileUV;varying float fade;
 void main(){vec4 chip=texture2D(tex,tileUV);gl_FragColor=vec4(chip.rgb,chip.a*fade);}`);
}
const riftQuadCorners=[[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]];
function paintRiftCardBatch(r,cards=r.riftBatch){
 if(!cards?.length)return;
 const gl=r.gl,atlas=r.tex(cards[0].path);
 if(!atlas){cards.length=0;return}
 cards.sort((a,b)=>b.proj.z-a.proj.z);
 const count=cards.length*6,values=count*8;
 if(!r.riftVertices||r.riftVertices.length<values)r.riftVertices=new Float32Array(2**Math.ceil(Math.log2(values)));
 const data=r.riftVertices;let i=0;
 for(const card of cards){
  const half=card.width*.5,cs=half*Math.cos(card.angle),sn=half*Math.sin(card.angle),tile=card.riftTile;
  for(const [x,y] of riftQuadCorners){
   data[i++]=card.pos[0];data[i++]=card.pos[1];data[i++]=card.pos[2];
   data[i++]=cs*x-sn*y;data[i++]=sn*x+cs*y;
   data[i++]=(tile%8+(x*card.flip+1)*.5)/8;data[i++]=(Math.floor(tile/8)+(1-y)*.5)/8;data[i++]=card.intensity;
  }
 }
 cards.length=0;
 const shader=r.riftBill??=r.makeRiftBill();r.use(shader);
 gl.bindBuffer(gl.ARRAY_BUFFER,r.riftCardBuffer??=gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,values),gl.DYNAMIC_DRAW);
 r.attr(shader,'point',3,32,0);r.attr(shader,'offset',2,32,12);r.attr(shader,'uv',2,32,20);r.attr(shader,'opacity',1,32,28);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 gl.drawArrays(gl.TRIANGLES,0,count);gl.depthMask(true);gl.disable(gl.BLEND);
}
