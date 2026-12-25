// Local Rook 17 converter. Pass join(reviews, directory(rook)) from cast-desk.mjs.
// Requires Node 22 and ffmpeg on PATH. Reads the study without serving or editing it.
// Coordinates and joints use the archive’s millimetres.
// +X Rook's right, +Y up from the boots, +Z forward. Preserve its winding.
import {lowerWorkSleeve} from './rook-work-sleeve.mjs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {clothFinish} from './tailor-finish.mjs';
import {fibres,fibreSource} from './rook-fringe.mjs';
import {complexion} from './rook-complexion.mjs';
import {roster} from './cast-desk.mjs';
import {pngInfo} from './reference-set.mjs';

const study='775fefadd85a56bd4058e58aab3f462cc685eaf52344f4063e44a79aa47440dc';
function approved(site){
 const row=roster().find(r=>r.id==='rook'&&r.revision===17&&r.stage==='Dressed');
 // Match the hash order in serve-layers.mjs. The on-disk index has
 // an empty data-study attribute until it is served.
 const hash=createHash('sha256');
 const read=name=>{
  const bytes=readFileSync(join(site,name));hash.update(bytes);return bytes;
 };
 const index=read('index.html'),sheet=read('face.png');
 for(const path of ['rear.png','body.png','body.obj','wardrobe.obj','joints.json','hair.obj'])read(path);
 if(row?.study!==study||study!==hash.digest('hex'))throw Error('Expected the approved Rook 17 study');
 const {width:w,height:h}=pngInfo(sheet);
 const pixels=execFileSync('ffmpeg',['-v','error','-nostdin','-i',join(site,'face.png'),'-frames:v','1','-pix_fmt','rgba','-f','rawvideo','pipe:1'],
  {maxBuffer:w*h*4+65536});
 if(pixels.length!==w*h*4)throw Error('Incomplete Rook portrait sheet');
 const page=index.toString();
 // Verify the imported material functions against the archived source.
 for(const source of [clothFinish.toString(),complexion.toString(),fibreSource()])
  if(!page.includes(source))throw Error('Rook 17 viewer material changed');
 const data='const {model,views,detections,joints}=';
 const {model,views,joints}=JSON.parse(page.slice(page.indexOf(data)+data.length,page.indexOf(';\nconst colors=')));
 const palette=page.slice(page.indexOf('const colors='),page.indexOf('const el=k=>'));
 const colors=Object.fromEntries([...palette.matchAll(/(\w+):'(#[0-9a-f]{6})'/gi)].map(m=>[m[1],m[2]]));
 // Same as ?outfit=all&skin. In particular, keep the base under both
 // sleeves, the rolled lining, the admission band and every hair pass.
 const visible=new Set(['base','shirt','jacket','trousers','boots','band','hair']);
 if(model.some(m=>!visible.has(m.layer))||model[0].kind!=='body')throw Error('Unexpected Rook wardrobe');
 const face={w,pixels},tone=complexion(face,views,model[0]);
 const hair=fibres(face,Array.from({length:6},(_,i)=>views['face-'+(i+1)].camera));
 return {model,colors,joints,hair,tone};
}

// On the continuous body, cut below the armpits to isolate both arms
// by topology. A lateral threshold alone catches the thighs and thumb web.
function skinLabels(body,joints){
 const {vertices,triangles}=body;
 const links=vertices.map(()=>[]);
 for(const [a,b,c] of triangles){
  links[a].push(b,c);links[b].push(c,a);links[c].push(a,b);
 }
 const arms=new Set();
 for(const side of ['right','left']){
  const [x,y,z]=joints[side+'-wrist'].xyz;
  let seed,dist=Infinity;
  for(const [i,p] of vertices.entries()){
   const d=(p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2;
   if(d<dist){seed=i;dist=d}
  }
  const stack=[seed];
  while(stack.length){
   const i=stack.pop();
   if(arms.has(i)||vertices[i][1]>=1300)continue;
   arms.add(i);stack.push(...links[i]);
  }
 }
 return ([a,b,c])=>{
  const A=vertices[a],B=vertices[b],C=vertices[c];
  const x=(A[0]+B[0]+C[0])/3,y=(A[1]+B[1]+C[1])/3;
  const side=x>0?'right':'left';
  if(arms.has(a)||arms.has(b)||arms.has(c))
   return y<joints[side+'-wrist'].xyz[1]?'hand':'arm';
  if(y>=1300&&Math.abs(x)>Math.abs(joints[side+'-shoulder'].xyz[0]))return 'arm';
  if(y>=1470)return 'head';
  if(y>1320&&Math.abs(x)<98)return 'neck';
  return 'body';
 };
}
function label({layer,kind,name}){
 if(layer==='base')return kind;
 if(layer==='hair')return name==='Hair roots'?'hair':name.endsWith(' locks')?'locks':'wisps';
 if((layer==='shirt'||layer==='jacket')&&/sleeve|armhole|cuff|turned seam|turned lining|lining fold/i.test(name))return 'sleeve';
 return layer;
}

// Batch one sample per (mesh vertex, paint). Preserve hard colour changes
// at shared strip vertices, notably the limbus, iris and boot trim.
function samples(m,meshIndex,{model,colors,hair,tone}){
 const count=m.vertices.length;
 const colour=kind=>parseInt((colors[kind]??colors[m.kind]).slice(1),16);
 const base=colour(m.kind),strips=m.strips?.map(colour);
 const rows=new Map(),offsets=new Uint32Array(m.triangles.length);
 const coords=[],rgba=[];
 for(const [i,t] of m.triangles.entries()){
  const paint=strips?strips[Math.floor((i+(m.stripOffset||0))/(2*m.segments))]:base;
  if(!Number.isFinite(paint))throw Error('Missing material '+m.name);
  let row=rows.get(paint);
  if(row===undefined){row=rows.size*count;rows.set(paint,row)}
  offsets[i]=row;
  for(const v of t){
   const at=row+v;
   if(coords[at]!==undefined)continue;
   coords[at]=rgba.length/4;
   rgba.push(paint>>16,paint>>8&255,paint&255,255);
  }
 }
 const n=rgba.length/4,xyz=new Float32Array(n*3),pixels=new Uint8ClampedArray(rgba);
 for(let k=0;k<coords.length;k++)if(coords[k]!==undefined)xyz.set(m.vertices[k%count],coords[k]*3);
 // A single row with unit incident light removes camera-dependent
 // neighbour shadows. The same portrait masks, nail painting, leather
 // grain, scuffs, curls and hairline occlusion still run in rest space.
 clothFinish(model,pixels,new Uint16Array(n).fill(meshIndex),xyz,new Float32Array(n).fill(1/8000),n,1,hair,tone);
 return {pixels,at:(i,v)=>4*coords[offsets[i]+v]};
}

// Subdivide only the exposed pigment charts. Each selected edge gets
// exactly one new vertex, shared by both incident faces. Do not smooth
// positions, move the fitted outline or cut across label boundaries.
function refine(body,labels,parents){
 const {vertices}=body;
 function target(label,[x,y,z]){
  if(label==='hand'&&y<859)return 4.8;
  if(label!=='head'||z<45||y>1681||y<1490)return Infinity;
  // The scar on his right cheek is much narrower than a cheek quad.
  if(x>23&&x<74&&y>1525&&y<1594)return 1.6;
  if(z>82&&y>1522&&y<1626)return 2.25;
  return 3.6;
 }
 for(let pass=0;pass<5;pass++){
  const n=vertices.length,edges=new Map();
  const key=(a,b)=>Math.min(a,b)*n+Math.max(a,b);
  const dist=(a,b)=>vertices[a].reduce((d,x,k)=>d+(x-vertices[b][k])**2,0);
  for(const [i,t] of body.triangles.entries()){
   const label=labels[i];
   if(label!=='head'&&label!=='hand')continue;
   // First encounter stores a candidate point. Only the second eligible
   // incident face promotes it to a vertex index, leaving seams uncut.
   for(let j=0;j<3;j++){
    const a=t[j],b=t[(j+1)%3],k=key(a,b);
    if(edges.has(k)){
     const p=edges.get(k);
     if(p){
      const id=vertices.push(p)-1;
      edges.set(k,id);
      if(parents&&label==='head')parents.push(id,a,b);
     }
    }else{
     const p=vertices[a].map((v,k)=>(v+vertices[b][k])/2);
     edges.set(k,dist(a,b)>target(label,p)**2?p:null);
    }
   }
  }
  if(vertices.length===n)break;
  const triangles=[],tags=[];
  for(const [i,t] of body.triangles.entries()){
   const m=t.map((v,j)=>edges.get(key(v,t[(j+1)%3])));
   const count=m.filter(Number.isInteger).length;
   const push=(...faces)=>{for(const f of faces){triangles.push(f);tags.push(labels[i])}};
   if(!count){push(t);continue}
   // Rotate the face so a--b is the only split in a two-way
   // subdivision, or b--c is the untouched edge in a three-way split.
   const j=count===1?m.findIndex(Number.isInteger):count===2?(m.findIndex(x=>!Number.isInteger(x))+2)%3:0;
   const a=t[j],b=t[(j+1)%3],c=t[(j+2)%3],p=m[j],q=m[(j+1)%3],r=m[(j+2)%3];
   if(count===1)push([a,p,c],[p,b,c]);
   else if(count===2){
    push([a,p,r]);
    if(dist(b,r)<dist(c,p))push([p,b,r],[r,b,c]);
    else push([p,b,c],[p,c,r]);
   }else push([a,p,r],[b,q,p],[c,r,q],[p,q,r]);
  }
  body.triangles=triangles;labels=tags;
 }
 return labels;
}

// Calls emit(label, xyz, rgb) synchronously with three XYZ and three RGB
// triples (0–255) per triangle. {detail:true} samples additional rest-space
// positions inside the original head and hand triangles before compression.
// Both modes return the 72 observation points, eye centres and ten fitted
// digit chains. The latter describe the neutral mesh's actual finger bends.
export function exportRook(site,emit,{detail=false,workSleeve=false}={}){
 const asset=approved(site);
 if(workSleeve)lowerWorkSleeve(asset);
 const {model,joints}=asset;
 const body=model[0];
 let skin=body.triangles.map(skinLabels(body,joints));
 const shading=detail&&process.env.MOTOR_CLOSEUP==='1'?{
  surface:body.triangles.filter((_,i)=>skin[i]==='head').flat(),parents:[]
 }:null;
 if(detail)skin=refine(body,skin,shading?.parents);
 for(const [i,m] of model.entries()){
  const name=label(m),{at,pixels}=samples(m,i,asset);
  // The admission band and the turned lining now sit inside the coat.
  const light=!workSleeve?1:m.name==='Cuff gusset'?.18:m.layer==='band'?.45:1;
  for(const [j,t] of m.triangles.entries()){
   const xyz=[],rgb=[];
   for(const v of t){
    const q=at(j,v);
    xyz.push(...m.vertices[v]);rgb.push(pixels[q]*light,pixels[q+1]*light,pixels[q+2]*light);
   }
   emit(m===body?skin[j]:name,xyz,rgb,m,t);
  }
 }
 return {shading,joints:Object.fromEntries(Object.entries(joints).map(([k,v])=>[k,v.xyz])),eyes:body.eyes,digits:body.digits};
}

export {approved as loadMotorStudy};
