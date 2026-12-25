// Local only. The individual viewers own the models and all user feedback.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {roles,scenes,actorId} from './cast-gallery.mjs';

const host='127.0.0.1';
const cast=['rook',...roles];
const rooms=Object.entries(scenes).map(([room,people])=>[room,people.map(actorId)]);
const template=readFileSync(new URL('cast-desk.html',import.meta.url),'utf8');
const base=row=>'http://'+host+':'+row.port;
const label=s=>s.replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
export function directory({id,stage,revision}){
 if(id==='rook'&&revision===17)return 'rook-layers-13';
 const group=stage==='Portrait'?'portrait':['kade','marr'].includes(id)?'neutral':'standing';
 return [id,group,String(revision).padStart(2,'0')].join('-');
}

export function roster(){
 const list=JSON.parse(readFileSync(new URL('cast-desk.json',import.meta.url)));
 for(const row of list){
  if(!cast.includes(row.id)||!Number.isInteger(row.port)||row.port<1024||row.port>65535||
    !Number.isInteger(row.frame)||row.frame<0||!/^[a-f0-9]{64}$/.test(row.study)||
    !Number.isInteger(row.revision)||!['Portrait','Dressed'].includes(row.stage)||
    !/^[a-zA-Z '-]+$/.test(row.name))throw Error('Invalid cast record');
 }
 for(const key of ['id','study','port']){
  if(new Set(list.map(x=>x[key])).size!==list.length)throw Error('Duplicate '+key);
 }
 return list;
}

// Comparison documents can exceed 50 MB. Decode just the indexed model
// frame, even if the data URI prefix spans chunks. Stop the stream early.
export async function modelFrame(stream,ordinal){
 const marker='data:image/png;base64,';
 let carry='',size=0;
 for await(const bytes of stream){
  size+=bytes.length;
  if(size>96*1024*1024)break;
  carry+=Buffer.from(bytes).toString('latin1');
  while(ordinal>=0){
   const i=carry.indexOf(marker);
   if(i===-1){
    carry=carry.slice(1-marker.length);
    break;
   }
   carry=carry.slice(i+marker.length);
   ordinal--;
  }
  if(ordinal<0){
   const end=carry.search(/[^\w+/=]/);
   if(end<0&&carry.length<8*1024*1024)continue;
   if(end<1)break;
   const png=Buffer.from(carry.slice(0,end),'base64');
   if(png.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&
      png.subarray(-8,-4).toString()==='IEND')return png;
   break;
  }
 }
 throw Error('Model frame unavailable');
}

async function read(row,path,request){
 const response=await request(base(row)+path,{redirect:'error',signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw Error('Viewer unavailable');
 return response;
}
async function status(row,request){
 try{
  const data=await (await read(row,'/notes',request)).json();
  if(data.study===row.study&&Array.isArray(data.notes))return {pins:data.notes.length};
  return {error:'Version changed'};
 }catch{return {error:'Offline'};}
}
const credits={
 rook:'Elias Rook',doctor:'Sima Ilyan',patient:'Silas Lonner',kez:'Kez Marr · Freeport survivor',
 marr:'Arrivals bartender',lookout:'Lantern traffic desk',guard:'Slate escort', 'port-watch':'Slate escort'
};
function card(row,state){
 const {name,id,revision,study,stage}=row;
 const groups=rooms.filter(([,ids])=>ids.includes(id)).map(([room])=>room);
 const tag=String(revision).padStart(2,'0');
 const link=action=>'/'+action+'/'+study;
 const {error,pins}=state;
 return `<article data-stage="${stage}" data-rooms="${groups.join(' ')}">
 <div class="plate">${error?`<strong>${error}</strong>`:`<img alt="${name} model" loading="lazy" src="${link('model')}">`}
 <small>${tag} / ${stage}</small></div>
 <div class="info"><h2>${name}</h2>
 <span>${error?'Check port '+row.port:pins+' pin'+(pins===1?'':'s')}</span></div>
 <div class="credit">${credits[id]||''}</div>
 ${error?'<p>Refresh after restarting this study.</p>':
 `<nav aria-label="${name}"><a href="${link('compare')}">Compare</a><a href="${link('viewer')}">Rotate &amp; pin ↗</a></nav>`}</article>`;
}
function page(list,states){
 const pending=cast.filter(id=>!list.some(x=>x.id===id));
 return template.replace('<!--COUNT-->',states.filter(s=>!s.error).length+' online / '+cast.length+' people')
 .replace('<!--ROOMS-->',rooms.map(([room])=>`<option value="${room}">${label(room)}</option>`).join(''))
 .replace('<!--CARDS-->',list.map((r,i)=>card(r,states[i])).join(''))
 .replace('<!--PENDING-->',pending.length?'First passes only · '+pending.map(label).join(', '):'');
}

export function desk(request=fetch,fronts=new Map()){
 const images=new Map(fronts);
 const server=createServer(async(req,res)=>{
  const send=(code,type,data)=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store',
   'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',
   'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'"});
   res.end(data);};
  if(req.method!=='GET'||req.headers.host!==host+':'+server.address().port)return send(403,'text/plain','Local review only');
  try{
   const list=roster();
   if(req.url==='/'){
    const states=await Promise.all(list.map(row=>status(row,request)));
    for(const key of images.keys())if(!list.some(x=>x.study===key))images.delete(key);
    return send(200,'text/html; charset=utf-8',page(list,states));
   }
   const match=/^\/(model|viewer|compare)\/([0-9a-f]{64})$/.exec(req.url);
   const row=match&&list.find(x=>x.study===match[2]);
   if(!row)return send(404,'text/plain','Unknown study. Refresh the cast desk.');
   const {error}=await status(row,request);
   if(error)return send(409,'text/plain',error+'. Return to the cast desk and reload.');
   if(match[1]==='model'){
    if(!images.has(row.study)){
     images.set(row.study,read(row,'/check.html',request).then(r=>modelFrame(r.body,row.frame))
      .catch(e=>{images.delete(row.study);throw e;}));
    }
    return send(200,'image/png',await images.get(row.study));
   }
   const target=match[1]==='compare'?'/check.html':'/?view=face-1&focus=full&outfit=all&skin';
   res.setHeader('Location',base(row)+target);
   send(302,'text/plain','Opening study');
  }catch(e){console.error(e.message);send(503,'text/plain','Review data unavailable');}
 });
 return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const root=process.argv[2]||join(homedir(),'Library/Application Support/Rook Meridian/Reviews');
 const {dressedFront}=await import('./cast-fronts.mjs');
 const fronts=new Map();
 for(const row of roster()){
  try{
   const png=dressedFront(row,join(root,directory(row)));
   if(png)fronts.set(row.study,png);
  }catch(e){console.warn('Using comparison frame for',row.name,e.message);}
 }
 desk(fetch,fronts).listen(9219,host,()=>console.log('Cast review at http://127.0.0.1:9219/'));
}
