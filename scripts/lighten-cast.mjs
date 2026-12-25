#!/usr/bin/env node
// Makes the lighter version of each person for Canvas, for software WebGL and
// for people who are small on the screen: assets/cast/light/NAME.bin.
// A light figure is a shorter list of triangles over the vertices the full
// figure already has, so its joints, seams, pigment and speech stay the same.
// usage: node scripts/lighten-cast.mjs [NAME ...]   (all of them by default)
// Needs the meshoptimizer version pinned in package.json: npm install --no-package-lock
// The game itself never loads it.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
import {game} from './game-vm.mjs';

const root=new URL('../',import.meta.url),read=path=>readFileSync(new URL(path,root));
const {MeshoptSimplifier:simplifier}=createRequire(process.env.MESHOPT_FROM||import.meta.url)('meshoptimizer');
await simplifier.ready;
const open=bytes=>bytes[0]===0x1f&&bytes[1]===0x8b?gunzipSync(bytes):bytes;

// Triangles for each part of the body. The face, hands and outline get most of them.
// Collars are thin layers one over another, and come through each other first.
const usual={face:13000,eyes:3000,hands:7000,hair:26000,collar:20000,cloth:20000,leather:10000,metal:900};
// Rook's sideburns, when he stands, are a few fine strands over bare skin. They
// disappear among the rest of his hair unless they are counted apart.
const own={'rook-17':{hair:28000,temples:12000}};
const part=(finish,y)=>finish===1?'hair':finish===2?(y>1.32?'face':'hands'):finish===3?(y>1.32?'eyes':'metal'):
 y>1.34?'collar':finish===4?'leather':'cloth';

// One draw can reach 65,535 points, so a figure of many small pieces gets less.
export function lighten(data,name,share=1){
 // The simplifier wants arrays made here, not in the game's own realm.
 const {finish,mesh:{uv}}=data,size=finish.length,xyz=new Float32Array(data.xyz),castIndex=new Uint32Array(data.mesh.castIndex);
 const budget={...usual,...own[name]};
 const temple=i=>budget.temples&&finish[i]===1&&Math.abs(xyz[3*i])>.05&&xyz[3*i+1]>1.56&&xyz[3*i+1]<1.69&&xyz[3*i+2]>-.01&&xyz[3*i+2]<.07;
 const parts=Array.from({length:size},(_,i)=>temple(i)?'temples':part(finish[i],xyz[3*i+1]));
 // Points shared by two parts stay, or the parts would come away from each other.
 const lock=new Uint8Array(size),places=new Map();
 const place=i=>xyz[3*i]+','+xyz[3*i+1]+','+xyz[3*i+2];
 for(let i=0;i<size;i++){
  const key=place(i),other=places.get(key);
  if(other===undefined)places.set(key,parts[i]);else if(other!==parts[i])places.set(key,'edge');
 }
 for(let i=0;i<castIndex.length;i+=3){
  const [a,b,c]=castIndex.subarray(i,i+3);
  if(parts[a]===parts[b]&&parts[b]===parts[c])continue;
  for(const v of [a,b,c])places.set(place(v),'edge');
 }
 for(let i=0;i<size;i++)if(places.get(place(i))==='edge')lock[i]=1;
 // Creases, pigment and the way a point follows its joints all cost something to lose.
 const n=new Float32Array(3*size),p=xyz;
 for(let i=0;i<castIndex.length;i+=3){
  const [a,b,c]=[3*castIndex[i],3*castIndex[i+1],3*castIndex[i+2]];
  const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
  for(const j of [a,b,c]){n[j]+=y*w-z*v;n[j+1]+=z*u-x*w;n[j+2]+=x*v-y*u}
 }
 const values=[0,1,2].map(k=>i=>n[3*i+k]/(Math.hypot(n[3*i],n[3*i+1],n[3*i+2])||1));
 const weights=[.25,.25,.25];
 if(uv){values.push(i=>uv[2*i],i=>uv[2*i+1]);weights.push(4,4)}
 values.push(i=>data.mouth[i],i=>data.blink[i]);weights.push(1.5,1.5);
 // Hair and armour carry their pattern in the points. Cloth needs its triangles
 // for zips and for collars that lie one over another.
 for(let k=0;k<3;k++){values.push(i=>finish[i]===1||finish[i]===4?data.albedo[3*i+k]:0);weights.push(1)}
 const stride=values.length,attributes=new Float32Array(stride*size);
 for(let i=0;i<size;i++)for(let k=0;k<stride;k++)attributes[stride*i+k]=values[k](i);
 const lists=Object.fromEntries(Object.keys(budget).map(name=>[name,[]]));
 for(let i=0;i<castIndex.length;i+=3)lists[parts[castIndex[i]]].push(castIndex[i],castIndex[i+1],castIndex[i+2]);
 const light=[],counts={};
 for(const [name,list] of Object.entries(lists)){
  if(!list.length)continue;
  const want=3*Math.round(share*budget[name]);
  const kept=list.length<=want?list:
   simplifier.simplifyWithAttributes(Uint32Array.from(list),xyz,3,attributes,stride,weights,lock,want,1,['Sparse'])[0];
  counts[name]=[list.length/3,kept.length/3];for(const v of kept)light.push(v);
 }
 if(new Set(light).size>65535)return lighten(data,name,share*.92);
 return {light,counts};
}

// Vertices in use, as steps from one to the next, then the triangles among them.
// The two bytes of each number compress better apart.
export function pack(data,light){
 const used=[...new Set(light)].sort((a,b)=>a-b),slot=new Map(used.map((v,i)=>[v,i]));
 if(used.length>65535)throw Error('Too many points for one light figure');
 const numbers=Uint16Array.from([...used.map((v,i)=>{const step=v-(i?used[i-1]:0);if(step>65535)throw Error('Step too long');return step}),...light.map(v=>slot.get(v))]);
 const head=Buffer.from(JSON.stringify({version:1,study:data.mesh.study,vertices:data.finish.length,used:used.length,triangles:light.length/3}));
 const bytes=Buffer.alloc(4+head.length+2*numbers.length);
 bytes.writeUInt32LE(head.length,0);head.copy(bytes,4);
 numbers.forEach((v,i)=>{bytes[4+head.length+i]=v&255;bytes[4+head.length+numbers.length+i]=v>>8});
 return gzipSync(bytes,{level:9});
}

// Everybody who can stand in a room, by the name of their light file.
export function people(run,only){
 const all={},wanted=name=>!only?.length||only.includes(name);
 const motor=run('motorCast'),story=run('storyCast'),seated=run('hearthSeated');
 for(const role of Array.from(motor.roles)){const name=motor.path(role).match(/([^/]+)\.bin$/)[1];if(wanted(name)||wanted(role))all[name]=motor.install(role,read(motor.path(role)))}
 for(const role of Array.from(story.roles)){const name=story.path(role).match(/([^/]+)\.bin$/)[1];if(wanted(name)||wanted(role))all[name]=story.install(role,open(read(story.path(role))))}
 if(wanted('seated')){
  const take=seated.install(open(read(seated.path)),head=>new TextDecoder().decode(head));
  for(const role of ['rook','kade'])all[seated.lightName(role)]=take.cast[role];
 }
 return all;
}

if(process.argv[1]===new URL(import.meta.url).pathname){
 const folder=new URL('assets/cast/light/',root);mkdirSync(folder,{recursive:true});
 let total=0;
 for(const [name,data] of Object.entries(people(game(),process.argv.slice(2)))){
  const {light,counts}=lighten(data,name),bytes=pack(data,light);
  writeFileSync(new URL(name+'.bin',folder),bytes);total+=bytes.length;
  console.log(name,data.mesh.castIndex.length/3,'to',light.length/3,'triangles',(bytes.length/1024).toFixed(0)+' KB',
   Object.entries(counts).map(([k,[a,b]])=>k+' '+a+'>'+b).join(', '));
 }
 console.log((total/1e6).toFixed(2)+' MB');
}
