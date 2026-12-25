'use strict';
// The lighter version of each person, made by scripts/lighten-cast.mjs. It is a
// shorter list of triangles over the same points, so one skeleton moves both.
const castLight=(()=>{
 // Everybody who has a list so far. The rest stay full everywhere.
 const lists=new Set(['rook-17','kade-19','clerk-8','fitter-8','guard-8','strider-1','seated-rook-1','seated-kade-1']);
 const listed=path=>lists.has(path.replace('assets/cast/','').replace('.bin',''));
 const file=path=>path.replace('assets/cast/','assets/cast/light/');
 // Attach the list to its full figure. A list cut for another study is refused.
 function install(data,bytes){
  const length=new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true),at=4+length;
  const head=JSON.parse(String.fromCharCode(...bytes.subarray(4,at))),{used,triangles}=head,count=used+3*triangles;
  if(head.version!==1||head.study!==data.mesh.study||head.vertices!==data.finish.length||bytes.length!==at+2*count)throw Error('Light figure does not fit '+data.role);
  const points=new Uint32Array(used),index=new Uint16Array(3*triangles);
  const number=i=>bytes[at+i]|bytes[at+count+i]<<8;
  for(let i=0,v=0;i<used;i++)points[i]=v+=number(i);
  for(let i=0;i<index.length;i++)index[i]=number(used+i);
  if(points[used-1]>=head.vertices||index.some(v=>v>=used))throw Error('Invalid light figure '+data.role);
  data.light={points,index};
 }
 // Every field with one, two or three numbers for each point is cut down alike.
 function gather(source,points,size,seen=new Map()){
  if(!ArrayBuffer.isView(source))return source;
  if(seen.has(source))return seen.get(source);
  const width=source.length/size;
  if(![1,2,3].includes(width))return source;
  const out=new source.constructor(points.length*width);
  for(let i=0;i<points.length;i++)for(let k=0;k<width;k++)out[width*i+k]=source[width*points[i]+k];
  seen.set(source,out);return out;
 }
 const made=new WeakMap();
 function figure(data){
  if(!data.light)return null;
  if(made.has(data))return made.get(data);
  const {points,index}=data.light,size=data.finish.length,seen=new Map(),slot=new Map();
  for(let i=0;i<points.length;i++)slot.set(points[i],i);
  const cut=o=>{const out={};for(const key of Object.keys(o))out[key]=gather(o[key],points,size,seen);return out};
  const offsets=list=>list&&Uint32Array.from(Array.from(list).filter(j=>slot.has(j/3)),j=>3*slot.get(j/3));
  const light=cut(data),{mesh}=data;
  // The full figure's own shading keeps the lighter one smooth.
  light.normals=gather(restNormals(data),points,size);
  light.seam=[];
  for(const name of ['handPoints','shadowPoints'])light[name]=offsets(data[name]);
  if(data.support)light.support=cut(data.support);
  if(data.press)light.press={...cut(data.press),pads:data.press.pads&&Array.from(offsets(data.press.pads))};
  light.mesh={...cut(mesh),p:new Float32Array(3*points.length),n:new Float32Array(3*points.length),c:gather(data.albedo,points,size).slice(),
   castIndex:index,castShorts:index,castBatches:[[0,index.length]],castRevision:0,study:mesh.study+' light',expanded:undefined};
  Object.assign(light,{full:data,light:null,device:undefined,actor:null,frames:null});
  made.set(data,light);return light;
 }
 function restNormals(data){
  const p=data.support?.rest||data.xyz,n=new Float32Array(p.length);
  motorCast.accumulateNormals(data,p,n);
  for(let i=0;i<n.length;i+=3){const d=Math.hypot(n[i],n[i+1],n[i+2]);if(d){n[i]/=d;n[i+1]/=d;n[i+2]/=d}else n[i+1]=1}
  return n;
 }
 // Canvas and software WebGL work through every triangle on the processor.
 function slow(r){
  if(!r.gl)return true;
  if(r.softwareGL===undefined){
   const info=r.gl.getExtension('WEBGL_debug_renderer_info');
   r.softwareGL=/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(info?r.gl.getParameter(info.UNMASKED_RENDERER_WEBGL):''));
  }
  return r.softwareGL;
 }
 // On a graphics card a figure is lightened only when a whole body would fill
 // less than three quarters of the height, so a face is under a tenth of it. The choice is made when
 // the camera cuts and kept while the shot is held. Somebody who walks closer
 // goes back to the full figure for the rest of the shot.
 const shots=new WeakMap(),start=.75,stop=.9;
 function pick(data,actor,r){
  if(!data?.light)return data;
  if(slow(r))return figure(data);
  if(!r.cam||!r.lens)return data;
  let shot=shots.get(r);
  const {eye,basis}=r.cam,f=basis[2];
  if(!shot||dist(eye,shot.eye)>.35||V.dot(f,shot.forward)<.985)shots.set(r,shot={chosen:new Map()});
  shot.eye=eye.slice();shot.forward=f.slice();
  const depth=Math.max(.05,V.dot(V.sub(V.add(actor.pos,[0,1,0]),eye),f)),tall=1.75/(2*depth*r.lens[1]);
  const key=actor.role+' '+data.mesh.study;
  if(!shot.chosen.has(key))shot.chosen.set(key,tall<start);
  else if(tall>stop)shot.chosen.set(key,false);
  return shot.chosen.get(key)?figure(data):data;
 }
 async function fetchList(path){
  const response=await fetch(file(path));
  if(!response.ok)throw Error('HTTP '+response.status);
  return new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 }
 // The two downloads start together. Without its list a person stays full.
 const load=path=>!listed(path)?null:fetchList(path).catch(e=>{console.warn('Could not load the light figure for '+path,e);return null});
 const attach=(data,bytes)=>{if(bytes)try{install(data,bytes)}catch(e){console.warn(e)}};
 return {lists,file,install,figure,pick,slow,load,attach};
})();
