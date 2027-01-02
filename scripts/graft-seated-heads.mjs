#!/usr/bin/env node
// Gives the seated Rook and Kade the heads of the standing ones, so that each
// is one person in every scene. Both figures were fitted to the same face
// landmarks, so the head, hair, eyes and mouth move over without resizing.
// usage: node scripts/graft-seated-heads.mjs BODIES OUT
//  BODIES  the seated pair to take the bodies from (handover-1.bin)
//  OUT     the file to write (assets/cast/handover-2.bin)
// Then run graft-seated-heads.py for the textures and
// lighten-cast.mjs seated-rook-2 seated-kade-2 for the light figures.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {game} from './game-vm.mjs';

const [bodies,out]=process.argv.slice(2);
if(!out)throw Error('usage: graft-seated-heads.mjs BODIES OUT');
const raw=gunzipSync(readFileSync(bodies)),length=raw.readUInt32LE(0);
const header=JSON.parse(raw.subarray(4,4+length)),run=game(),motor=run('motorCast');
const pair=run('hearthSeated').install(new Uint8Array(raw),b=>new TextDecoder().decode(b)).cast;

// Connected pieces of a figure. Charts that only share a place are one piece.
function pieces(m){
 const p=m.xyz,n=m.finish.length,id=Int32Array.from({length:n},(_,i)=>i),places=new Map();
 const find=i=>{while(id[i]!==i)i=id[i]=id[id[i]];return i};
 for(let i=0;i<n;i++){
  const key=[0,1,2].map(k=>Math.round(p[3*i+k]*2e4)).join()+','+m.finish[i];
  if(places.has(key))id[find(i)]=find(places.get(key));else places.set(key,i);
 }
 const index=m.mesh.castIndex;
 for(let t=0;t<index.length;t+=3)for(const k of [1,2])id[find(index[t])]=find(index[t+k]);
 const all=new Map();
 for(let i=0;i<n;i++){
  const root=find(i);
  if(!all.has(root))all.set(root,{points:[],low:9,high:-9,finish:new Set()});
  const o=all.get(root),y=p[3*i+1];
  o.points.push(i);o.finish.add(m.finish[i]);o.low=Math.min(o.low,y);o.high=Math.max(o.high,y);
 }
 return [...all.values()];
}
// The face with its neck, the hair, ears and eyes, and what is in the mouth.
function head(m){
 const lip=m.meta.joints['face-13'],p=m.xyz,take=new Uint8Array(m.finish.length);
 for(const o of pieces(m)){
  const face=o.finish.has(2)&&o.high>1.6,above=o.low>1.488;
  const mouth=above&&o.points.every(i=>Math.hypot(p[3*i]-lip[0],p[3*i+1]-lip[1],p[3*i+2]-lip[2])<.085);
  const hair=o.finish.has(1)&&o.low>1.48,eye=above&&o.finish.has(3)&&o.high>1.55;
  if(face||mouth||hair||eye||above&&o.finish.has(2))for(const i of o.points)take[i]=1;
 }
 return take;
}
const width={rest:3,expression:3,albedo:3,uv:2};
const chunks=[];
for(const role of ['rook','kade']){
 const file=readFileSync(motor.path(role));
 motor.install(role,new Uint8Array(file[0]===0x1f?gunzipSync(file):file));
 const seat=pair[role],stand=motor.standing(role);
 const gone=head(seat),come=head(stand),p=seat.xyz;
 // His seated skin is one piece from scalp to fingertips. Under the jacket
 // the two necks overlap, so neither leaves a hole at the collar.
 if(role==='rook')for(let i=0;i<gone.length;i++)if(gone[i])
  gone[i]=+(p[3*i+1]>1.49||p[3*i+1]>1.34&&Math.abs(p[3*i])<.108);
 const slot={seat:new Int32Array(gone.length).fill(-1),stand:new Int32Array(come.length).fill(-1)};
 const kept=[],added=[];
 // Whole triangles go, so a point stays while any triangle still needs it.
 const alive=[];
 {const index=seat.mesh.castIndex,need=new Uint8Array(gone.length);
  for(let t=0;t<index.length;t+=3){const ok=!(gone[index[t]]&&gone[index[t+1]]&&gone[index[t+2]]);alive.push(ok);if(ok)for(let k=0;k<3;k++)need[index[t+k]]=1}
  for(let i=0;i<need.length;i++)if(need[i]){slot.seat[i]=kept.length;kept.push(i)}}
 for(let i=0;i<come.length;i++)if(come[i]){slot.stand[i]=kept.length+added.length;added.push(i)}
 const size=kept.length+added.length,index=[];
 seat.mesh.castIndex.forEach((v,k)=>{if(alive[Math.floor(k/3)])index.push(slot.seat[v])});
 const old=stand.mesh.castIndex;
 for(let t=0;t<old.length;t+=3)if(come[old[t]]&&come[old[t+1]]&&come[old[t+2]])for(let k=0;k<3;k++)index.push(slot.stand[old[t+k]]);
 // Runs of triangles that a 16-bit index can reach from one base.
 const batches=[],shorts=[];
 for(let t=0;t<index.length;){
  let low=Infinity,high=-1,stop=t;
  for(;stop<index.length;stop+=3){
   const a=Math.min(low,index[stop],index[stop+1],index[stop+2]),b=Math.max(high,index[stop],index[stop+1],index[stop+2]);
   if(b-a>65535)break;
   low=a;high=b;
  }
  if(stop===t)throw Error('A triangle spans too many points');
  for(let k=t;k<stop;k++)shorts.push(index[k]-low);
  batches.push([low,stop-t]);t=stop;
 }
 const join=(a,b,w)=>{
  const list=new Float64Array(size*w);
  kept.forEach((v,i)=>{for(let k=0;k<w;k++)list[w*i+k]=a[w*v+k]});
  added.forEach((v,i)=>{for(let k=0;k<w;k++)list[w*(i+kept.length)+k]=b[w*v+k]});
  return list;
 };
 const offsets=(list,map)=>Array.from(list).map(j=>map[j/3]<0?-1:3*map[j/3]);
 const pairs=(list,map)=>{const all=offsets(list,map),good=[];for(let i=0;i<all.length;i+=2)if(all[i]>=0&&all[i+1]>=0)good.push(all[i],all[i+1]);return good};
 const values={rest:join(seat.rest,stand.xyz,3),uv:join(seat.mesh.uv,stand.mesh.uv,2),e:join(seat.mesh.e,stand.mesh.e,1),
  seam:pairs(seat.seam,slot.seat).concat(pairs(stand.seam,slot.stand)),
  handPoints:offsets(seat.handPoints,slot.seat).filter(j=>j>=0),castShorts:shorts};
 for(const key of ['first','second','finish','weight','blink','mouth','tongue','expression','albedo'])values[key]=join(seat[key],stand[key],width[key]||1);
 // Shadows need a sample of the new head, as dense as the old one was.
 const body=offsets(seat.shadowPoints,slot.seat).filter(j=>j>=0),lost=seat.shadowPoints.length-body.length;
 const step=Math.max(1,Math.floor(added.length/Math.max(1,lost)));
 values.shadowPoints=body.concat(lost?added.filter((_,i)=>i%step===0).map(v=>3*slot.stand[v]):[]);
 const person=header.cast[role];
 person.meta.vertices=size;person.meta.batches=batches;person.orbits=stand.orbits;
 person.fields=person.fields.map(([name,type,,scale])=>{
  if(name==='e')scale=4096; // The dark inside the mouth is marked with -7.5.
  const Type={Uint8Array,Uint16Array,Int32Array,Uint32Array,Int16Array}[type],list=values[name],data=new Type(list.length);
  for(let i=0;i<data.length;i++){const v=Math.round(list[i]*scale);data[i]=v;if(data[i]!==v)throw Error(role+'.'+name+' overflow '+list[i])}
  const bytes=new Uint8Array(data.buffer),w=Type.BYTES_PER_ELEMENT,plane=Buffer.alloc(bytes.length);
  for(let n=0;n<w;n++)for(let i=0;i<data.length;i++)plane[n*data.length+i]=bytes[i*w+n];
  chunks.push(plane);
  return [name,type,data.length,scale];
 });
 // A new study name, so that an older light figure is refused.
 person.meta.study=createHash('sha256').update(person.meta.study+stand.mesh.study).update(Buffer.from(Uint32Array.from(index).buffer)).digest('hex');
 console.log(role,'kept',kept.length,'of',gone.length,'head',added.length,'triangles',index.length/3,'batches',batches.length,'shadow',body.length,'+',values.shadowPoints.length-body.length);
}
const text=Buffer.from(JSON.stringify(header)),size=Buffer.alloc(4);size.writeUInt32LE(text.length);
const bytes=gzipSync(Buffer.concat([size,text,...chunks]),{level:9});
writeFileSync(out,bytes);
console.log(out,bytes.length,'bytes');
