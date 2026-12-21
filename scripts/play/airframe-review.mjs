// Local fitting desk. Bake once from the checkout, then serve that exact
// revision. Each version has its own note log outside the game and Git tree.
import {game} from '../game-vm.mjs';
import {studyAssets} from './hearth-study-assets.mjs';
import {readFileSync,writeFileSync,appendFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {raster} from './model-fit-raster.mjs';

const source=file=>fileURLToPath(new URL(file,import.meta.url));
const digest=data=>createHash('sha256').update(data).digest('hex');
const fields=['p','n','c','e','uv'];
export function objects(run=game()){
 return run(`(()=>{
  p=newPilot('classic');
  const hull=shipMesh(ship().model),gun=Items.weapon(U.guns[0]),tag=Landmarks.loanerTag();
  let start=0;
  const parts={};
  for(const name of ['base','yoke','cradle','barrel']){
   const end=start+WaylarkWeapon[name]().p.length/9;
   parts[name]=[[start,end]];start=end;
  }
  const tagGroups=Object.fromEntries(Object.entries(tag.layers).map(([key,{start,count}])=>[key,[[start/3,(start+count)/3]]]));
  return {waylark:hull,writ:{...gun,layers:parts},tag:{...tag,layers:tagGroups}};
 })()`);
}
export const views={
 waylark:[
  {name:'Plan',rect:[0,0,768,620],scale:1/.0065,pitch:90,offset:[0,10.15]},
  {name:'Keel',rect:[768,0,768,620],scale:1/.0065,pitch:-90,yaw:180,offset:[0,10.15]},
  {name:'Profile',rect:[0,620,768,340],scale:1.171/.0065,yaw:-90,offset:[34.51,55]},
  {name:'Chase',source:'art/hero-starflier.webp',rect:[0,0,1604,1034],pitch:35,scale:400,distance:10,offset:[0,-54]},
  {name:'Bank',source:'art/hero-starflier-turn.webp',rect:[0,0,1604,1034],pitch:35,yaw:7.6,scale:386,distance:12,offset:[37,-42]},
  {name:'Bow',study:'bow-02.png',rect:[0,0,1536,440],pitch:3.5,yaw:180,scale:325,offset:[0,95]},
  {name:'Approach',study:'bow-02.png',rect:[0,440,1536,584],pitch:15.44,yaw:-155.56,scale:317.5,distance:8.84,offset:[-38,65]}
 ],
 writ:[
  {name:'Port',rect:[0,0,999,533],yaw:90,scale:222,offset:[-3,9]},
  {name:'Muzzle',rect:[1000,0,536,533],yaw:180,scale:270,offset:[-9,8]},
  {name:'Plan',rect:[0,533,923,491],yaw:90,pitch:90,scale:198,offset:[-16,-16]},
  {name:'Breech',rect:[923,533,613,491],yaw:55,pitch:22,scale:142}
 ],
 tag:[{name:'Handover',rect:[733,706,352,134],yaw:109.97,pitch:29.9,scale:1348.1,
  pivot:[-.02,.0088,-.0044],offset:[-55.58,1.08]}]
};
export function pack(m){
 const arrays=fields.map(k=>Float32Array.from(m[k]));
 if(arrays.some((a,i)=>a.length!==m.e.length*[3,3,3,1,2][i]||!a.every(Number.isFinite)))throw Error('Malformed vertex data');
 return Buffer.concat(arrays.map(a=>Buffer.from(a.buffer)));
}
function png(pixels,w,h){
 return execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,'-i','pipe:0','-frames:v','1','-c:v','png','-f','image2pipe','pipe:1'],{input:pixels,maxBuffer:12e6});
}
export function benchRenderer(run,decode,w,h,{adjust,wardrobe,illuminate,optics}={}){
 const cast=run('motorCast'),actors={};
 for(const role of Object.keys(cast.revisions))actors[role]=cast.install(role,
  readFileSync(wardrobe?.[role]||source('../../'+cast.path(role))));
 return run(`(texture,width,height,adjust,illuminate,optics)=>{
  p=newPilot('classic');spawnLocal();p.hearthConcern='yes';
  p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:'bench'};
  Object.assign(renderer,{canvas:{width,height},mesh:SpaceRenderer.prototype.mesh,
   project:SpaceRenderer.prototype.project,prepareMesh:SpaceRenderer.prototype.prepareMesh,
   begin(cam,horizon){this.sky=horizon;this.cam=cam;const lens=Math.tan(cam.fov/2);this.lens=[lens*width/height,lens];this.faces=[]}});
  const joints=new WeakMap(),blocks=new WeakMap();
  return (name,age,clock=6)=>{
   p.hearthConcern=name==='clerk'?null:'yes';
   p.recruitment.bayView=name==='clerk'?'bench':name;
   // Reproduce the same spoken line as the preview. Even a silent
   // film needs the voice cues to move the lips on the right frames.
   const room=motorPoolParty(p.recruitment,{clock,age,speaker:'Kade',line:hearthConcerns.lonner.returnLine});
   // The fitter has an extra inspection angle on the motion desk.
   if(name==='fitter')room.camera=lookAt(V.add(room.battery,[-1.04,1.71,1.73]),V.add(room.battery,[.96,1.08,0]),.767);
   if(adjust)adjust(room);
   room.camera.closeupDetail=true;
   for(const actor of room.cast)actor.eye=room.camera.eye;
   Art.image=()=>null;
   renderHearthArrival(hearthArrivalEnd,room);
   if(illuminate)illuminate(room,renderer.faces);
   Art.image=x=>x;
   const f=height/(2*renderer.lens[1]);
   const r=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,
    workLights:!!renderer.cam.workLamps,frame:{data:new Uint8ClampedArray(width*height*4)},
    depth:new Float32Array(width*height),joints,blocks,texture,
    vertices:Array.from({length:3},()=>new Float64Array(9))});
   // Same surface crop as SpaceRenderer.begin. Show the base sky and
   // all visible apron geometry. No simulated atmosphere in this snapshot.
   const sky=texture(renderer.sky)[0],cam=renderer.cam;
   const aspect=width/height,photo=sky.w/sky.h;
   const u=Math.min(1,aspect/photo)*(cam.surfaceZoom||1),v=u*photo/aspect;
   const left=(1-u)*cam.surfacePan,top=(1-v)*(cam.surfaceTilt??.54);
   const dest=new Uint32Array(r.frame.data.buffer);
   const plate=new Uint32Array(sky.pixels.buffer,sky.pixels.byteOffset,sky.w*sky.h);
   for(let y=0;y<height;y++){
    const row=Math.floor((top+(y+.5)*v/height)*sky.h)*sky.w;
    for(let x=0;x<width;x++)dest[y*width+x]=plate[row+Math.floor((left+(x+.5)*u/width)*sky.w)];
   }
   for(const draw of renderer.faces.sort((a,b)=>a.proj.z-b.proj.z))if(draw.obj)r.mesh(draw,renderer.cam);
   if(optics)optics(room,r);
   return r.frame.data;
  }
 }`)(file=>file?.startsWith('art/')?decode(file):null,w,h,adjust?room=>adjust(room,actors):null,illuminate?(room,faces)=>illuminate(room,actors,faces):null,optics);
}
function bench(run,decode){
 const w=1672,h=941,get=benchRenderer(run,decode,w,h);
 const shots=[];
 for(const [name,mode,age] of [['Offer','bench',1.58],['Pass','bench',2.57],['Receipt','bench',3.55],['Grip','tag',1.58],['Release','tag',3.55],['Berth','airframe',1.97],['Gun','gun',1.97],['Portraits','pair',.32],['Clerk','clerk',1.58],['Fitter','fitter',1.58],['Fold','bench',4.37],['Reaction','pair',5.86]]){
  shots.push({name,age,mode,image:png(get(mode,age),w,h)});
 }
 return shots;
}
// IoU tests the traced outside shape. Material matches against the sheet
// used as an atlas are not independent. Chase and Bank use held-out alpha.
export function compare(mesh,camera,reference,texture){
 const [left,top,width,height]=camera.rect;
 const {frame}=raster(mesh,texture,{...camera,width,height},null,false);
 let union=0,common=0,error=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=4*(y*width+x),j=4*((y+top)*reference.w+x+left),p=reference.pixels;
  const on=camera.source?p[j+3]>128:!(p[j]>=79&&p[j]<116&&p[j+1]-p[j]>8&&p[j+2]-p[j+1]>10);
  if(on||frame[i+3])union++;
  if(on&&frame[i+3]){
   common++;
   for(let k=0;k<3;k++)error+=Math.abs(p[j+k]-frame[i+k]);
  }
 }
 return {iou:+(common/union).toFixed(4),rgb:+(error/(3*common)).toFixed(2)};
}
export function bowSheet(){
 const file=source('../../docs/art-reference/waylark/bow-02.png');
 const pixels=execFileSync('ffmpeg',['-v','error','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:8e6});
 if(pixels.length!==1536*1024*4)throw Error('Unexpected bow sheet size');
 return {w:1536,h:1024,pixels};
}
export function bake(root,withBench=true){
 const bow=bowSheet();
 const run=game(),meshes=objects(run);
 const assets=studyAssets(root,{fromSource:true}),cache=new Map();
 const decode=file=>{if(!cache.has(file))cache.set(file,assets.decode(file));return cache.get(file)};
 const files=new Map(),rows=[];
 function put(name,data){files.set(name,data);return name}
 function art(file){return put(file.split('/').pop(),readFileSync(assets.asset(file)))}
 for(const [id,m] of Object.entries(meshes)){
  const atlas=art(m.surfaceAtlas);
  const cameras=views[id].map(v=>{
   const study=v.study&&source('../../docs/art-reference/waylark/'+v.study);
   const reference=study?put(v.study,readFileSync(study)):v.source?art(v.source):atlas;
   const sample=study?bow:decode(v.source||m.surfaceAtlas)[0];
   const score=id==='waylark'?compare(m,v,sample,decode(m.surfaceAtlas)[0]):null;
   return {...v,reference,score};
  });
  const name={waylark:'Waylark',writ:'Writ Mk I',tag:'Ignition tag'}[id];
  rows.push({id,name,atlas,cameras,layers:m.layers,points:m.e.length,file:put(id+'.bin',pack(m))});
 }
 if(withBench){
  const cameras=bench(run,decode).map(({name,mode,age,image},i)=>({name,mode,age,
   reference:'hearth-handover.webp',rect:[0,0,1672,941],frame:put('shot-'+i+'.png',image)}));
  rows.push({id:'bench',name:'Motor pool',cameras,cast:run('motorCast.revisions')});
 }
 put('index.html',readFileSync(source('airframe-review.html')));
 for(const name of ['model-fit-raster.mjs','airframe-desk.mjs'])put(name,readFileSync(source(name)));
 const key=digest(JSON.stringify([rows,[...files].map(([name,data])=>[name,digest(data)]).sort()]));
 put('models.json',Buffer.from(JSON.stringify({key,rows})));
 const site=join(root,'hearth-objects-'+key.slice(0,16));
 mkdirSync(site,{recursive:true});
 for(const [name,data] of files){
  const path=join(site,name);
  if(!existsSync(path))writeFileSync(path,data,{flag:'wx'});
  else if(!readFileSync(path).equals(data))throw Error('Archive mismatch '+name);
 }
 return site;
}
export function reviewServer(site){
 const manifest=readFileSync(join(site,'models.json'));
 const {key,rows}=JSON.parse(manifest);
 const names=['index.html','model-fit-raster.mjs','airframe-desk.mjs'];
 for(const r of rows){
  if(r.file)names.push(r.atlas,r.file);
  for(const c of r.cameras){names.push(c.reference);if(c.frame)names.push(c.frame)}
 }
 const files=new Map([...new Set(names)].map(name=>[name,readFileSync(join(site,name))]));
 const expected=digest(JSON.stringify([rows,[...files].map(([name,data])=>[name,digest(data)]).sort()]));
 // Hash a stable inventory independent of discovery order.
 if(expected!==key)throw Error('Review files do not match the original study');
 files.set('models.json',manifest);
 const log=join(site,'..','object-pins-'+key+'.jsonl');
 const server=createServer(async(req,res)=>{
  const reply=(code,data,type='text/plain')=>{
   res.writeHead(code,{'content-type':type,'cache-control':'no-store','x-content-type-options':'nosniff',
    'content-security-policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"});
   res.end(data);
  };
  const host='127.0.0.1:'+server.address().port;
  if(req.headers.host!==host)return reply(403,'Local only');
  const name=req.url==='/'?'index.html':req.url.slice(1);
  try{
   if(name==='notes'){
    if(req.method==='POST'){
     if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return reply(403,'Local only');
     let body='';
     for await(const chunk of req.setEncoding('utf8')){body+=chunk;if(body.length>12000)return reply(413,'Too long')}
     const n=JSON.parse(body),r=rows.find(x=>x.id===n.id);
     if(n.key!==key)return reply(409,'Study changed');
     if(!r||!Number.isInteger(n.view)||!r.cameras[n.view]||typeof n.text!=='string'||!n.text.trim()||
       n.text.length>1800||![n.x,n.y,n.mix].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||
       ![n.pitch,n.yaw].every(x=>Number.isFinite(x)&&Math.abs(x)<=360)||
       !Number.isFinite(n.zoom)||n.zoom<.45||n.zoom>4||
       ![n.dx,n.dy].every(x=>Number.isFinite(x)&&Math.abs(x)<=5)||
       typeof n.lit!=='boolean'||typeof n.mapped!=='boolean'||
       !(n.layer===''||Object.hasOwn(r.layers||{},n.layer)))return reply(400,'Invalid note');
     appendFileSync(log,JSON.stringify({...n,time:new Date().toISOString()})+'\n',{mode:0o600});
    }else if(req.method!=='GET')return reply(405,'Unsupported');
    const notes=existsSync(log)?readFileSync(log,'utf8').trim().split('\n').map(s=>JSON.parse(s)):[];
    return reply(200,JSON.stringify({key,notes}),'application/json');
   }
   if(req.method!=='GET'||!files.has(name))return reply(404,'Not found');
   const types={html:'text/html; charset=utf-8',mjs:'text/javascript',json:'application/json',png:'image/png',webp:'image/webp'};
   reply(200,files.get(name),types[name.split('.').pop()]||'application/octet-stream');
  }catch{reply(400,'Could not read or save this note')}
 });
 return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const root=process.argv[2];
 if(!root)throw Error('Give the Reviews directory or an existing object study directory.');
 const site=existsSync(join(root,'models.json'))?resolve(root):bake(resolve(root));
 console.log(site);
 const server=reviewServer(site);
 server.listen(9220,'127.0.0.1',()=>console.log('Object review at http://127.0.0.1:9220/'));
}
