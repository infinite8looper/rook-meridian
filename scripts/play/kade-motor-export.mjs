// Offline Kade 19 -> motor pool. No server or rebuild. Requires Node 22 and
// ffmpeg on PATH. The cast-desk "Rotate & pin" link uses outfit=all&skin.
import {dressCoat} from './kade-bench-coat.mjs';
import {rolledSleeve} from './kade-bench-sleeve.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {roster} from './cast-desk.mjs';
import {pngInfo} from './reference-set.mjs';
import {kadeAtlas} from './kade-atlas.mjs';
import {kadeLandmarks} from './kade-portrait.mjs';
import {jawHeight} from './kade-jaw.mjs';
import {kadeFinish} from './kade-material.mjs';
import {shadeConstruction} from './tailor-render.mjs';

const study='51bd01a0069981ce63625f79ace5ea0d72b76b331f5ef9d9f14b962d570597e1';

function decode(png,file){
 const {width:w,height:h}=pngInfo(png);
 const pixels=execFileSync('ffmpeg',['-v','error','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1'],
  {maxBuffer:4*w*h+1024});
 if(pixels.length!==4*w*h)throw Error('Incomplete Kade sheet');
 return {w,pixels};
}

function load(site){
 const row=roster().find(r=>r.id==='kade');
 if(row?.revision!==19||row.stage!=='Dressed'||row.study!==study)throw Error('Expected dressed Kade 19 on the cast desk');
 // Same order as serveLayers. Keep just the actual viewer and its two
 // pigment sheets. rear.png is a comparison view and never a paint source.
 const hash=createHash('sha256'),keep={};
 for(const key of ['index.html','face.png','rear.png','body.png','body.obj','wardrobe.obj','joints.json','hair.obj']){
  const bytes=readFileSync(join(site,key));
  hash.update(bytes);
  if(['index.html','face.png','body.png'].includes(key))keep[key]=bytes;
 }
 if(hash.digest('hex')!==study)throw Error('Kade 19 archive mismatch');
 const page=keep['index.html'].toString();
 // Verify the imported material functions against this exact archive.
 // No page scripts, user notes or network requests are evaluated.
 for(const fn of [shadeConstruction,kadeAtlas,kadeLandmarks,jawHeight,kadeFinish]){
  if(!page.includes(fn.toString()))throw Error('Kade 19 viewer differs from '+fn.name);
 }
 const json=page.match(/^const \{model,views,detections,joints\}=(.+);$/m);
 const palette=page.match(/^const colors=\{(.+)\};$/m);
 if(!json||!palette)throw Error('Missing Kade model or palette');
 const colors=Object.fromEntries([...palette[1].matchAll(/(\w+):'#([0-9a-f]{6})'/gi)].map(([,k,v])=>[k,parseInt(v,16)]));
 const sheets={face:decode(keep['face.png'],join(site,'face.png')),body:decode(keep['body.png'],join(site,'body.png'))};
 const studyData=JSON.parse(json[1]);
 // The tiny reflected hand sample contains baked highlights and a
 // dark edge that repeats as a cross on the flattened knuckles.
 // De-light only the export atlas. Retain the reference's local colour
 // variation and let the measured nail beds and creases shade separately.
 const {pixels,w}=kadeAtlas(sheets,studyData.views).regions.skin['body-1'];
 const taps=[];
 for(let y=358;y<=378;y++)for(let x=146;x<=160;x++)taps.push(4*(y*w+x));
 for(const [c,tone] of [135,84,61].entries()){
  const median=taps.map(i=>pixels[i+c]).sort((a,b)=>a-b)[taps.length>>1];
  for(const i of taps)pixels[i+c]=tone+12*Math.tanh((pixels[i+c]-median)/32);
 }
 return {...studyData,colors,sheets};
}

function labelOf({name,layer,kind,finish}){
 switch(layer){
 case 'base':
  if(name==='Right forearm')return 'arm';
  if(kind==='eye')return 'eye';
  if(finish==='ear')return 'ear';
  if(finish==='oral')return 'mouth';
  if(finish==='liner')return 'liner';
  if(name==='Kade head and hands')return 'head'; // disjoint hands split by height below
  break;
 case 'hair':
  if(name==='Swept crop'||name==='Tapered roots')return 'hair';
  return finish==='wisp'||/^(Loose strand|Kade flyaway) /.test(name)?'wisps':'locks';
 case 'band':
  if(finish==='stud'||finish==='stud inset')return 'stud';
  if(name.includes('diagonal guard'))return 'sleeve';
  return /pauldron|plate |shell join|unit |retaining washer/.test(name)?'pauldron':'equipment';
 case 'jacket':return /sleeve|utility pocket|cuff/.test(name)?'sleeve':'jacket';
 case 'shirt':case 'boots':case 'trousers':return layer;
 }
 throw Error('Unclassified Kade mesh '+name);
}

// shadeConstruction feeds the finish shader a base colour scaled by a
// camera-dependent light term. Use unit light and equal depth to retain
// rest-space pigment without baking a screen-space pose or shadow. Kade
// 19 has one palette entry per mesh, so each vertex needs sampling once.
function paint(model,views,colors,sheets){
 const size=model.reduce((n,m)=>n+m.vertices.length,0);
 const rgba=new Uint8ClampedArray(4*size),ids=new Uint16Array(size);
 const xyz=new Float32Array(3*size),depth=new Float32Array(size).fill(1);
 // The archive's dark underlayer starts at a jagged paint boundary.
 // The seated neckline exposes the uppermost part of that mesh. Sample
 // the same skin at those coordinates, retaining all its original IDs.
 const head=model.findIndex(m=>m.name==='Kade head and hands');
 let index=0;
 for(const [id,m] of model.entries()){
  const color=colors[m.kind];
  if(!Number.isInteger(color)||m.strips||m.nailFaces)throw Error('Unexpected Kade palette for '+m.name);
  for(const v of m.vertices){
   const neck=process.env.MOTOR_CLOSEUP==='1'&&m.finish==='liner'&&v[1]>1420&&Math.abs(v[0])<78;
   ids[index]=neck?head:id;
   xyz.set(v,index*3);
   const pigment=neck?colors.body:color;
   rgba[4*index]=pigment>>16;
   rgba[4*index+1]=(pigment>>8)&255;
   rgba[4*index+2]=pigment&255;
   rgba[4*index+3]=255;
   index++;
  }
 }
 kadeFinish(model,rgba,ids,xyz,depth,size,1,sheets,views,true);
 return rgba;
}

// The study's turned facing closes behind a hanging hand. Fold that
// fabric up inside the opening so the hand can flex without passing
// through the annulus. Preserve the cuff seams and their thread.
function turnFacings(model){
 for(const m of model){
  if(labelOf(m)!=='sleeve'||!/(sleeve|cuff)/.test(m.name))continue;
  const right=m.name.startsWith('Right'),cx=right?221:-227,cz=37;
  const facing=m.name.endsWith('cuff facing');
  for(const [i,p] of m.vertices.entries()){
   const t=Math.min(1,Math.max(0,(960-p[1])/73)),shift=t*t*(3-2*t);
   if(facing){
    // First ring stays on the binding. Fit the rest to the maximum
    // wrist cross section sampled in the final forearm frame.
    const f=Math.floor(i/65)/5,a=2*Math.PI*(i%65)/64;
    const dx=(right?1:-1)*Math.cos(a),dz=Math.sin(a);
    p[0]+=f*(cx+(right?7:-3)+dx*25-p[0]);
    p[2]+=f*(cz-(right?13:21)+dz*31-p[2]);
    p[1]+=f*13;
   }
   p[0]+=shift*(right?4:-1);
   p[1]+=shift*(right?10:9);
   p[2]-=shift*(right?5:10);
  }
 }
}

// Emit fresh flat xyz and RGB arrays in archive order. Units are mm.
// +X is Kade's anatomical right, +Y up, +Z forward. Keep native winding.
// The layer viewer uses the embedded joint set after the standing fit.
// joints.json predates the scale correction. Use digits for the painted
// four-point chains (root, middle, end, tip) and eyes for globe centres.
export function exportKade(site,emit,{workSleeve=false}={}){
 const {model,views,joints,colors,sheets}=load(site);
 if(workSleeve)turnFacings(model);
 const forearm=process.env.KADE_TURNED_CUFF==='1'?rolledSleeve(model):null;
 if(process.env.MOTOR_CLOSEUP==='1')dressCoat(model);
 const rgba=paint(model,views,colors,sheets),counts={};
 let offset=0;
 for(const m of model){
  const group=labelOf(m);
  if(m.tone&&group==='pauldron'){
   for(let i=0;i<m.vertices.length;i++){
    const [x,y,z]=m.vertices[i],wear=.97+.056*Math.sin(2*x+7*z-y);
    for(let k=0;k<3;k++)rgba[offset+4*i+k]=wear*m.tone[k];
   }
  }
  if(m===forearm){
   // Pigment stays on the arm even as the sleeve and hand articulate.
   for(const i of new Set(m.triangles.flat())){
    const [x,y,z]=m.vertices[i],t=(y-916)/100;
    const grain=3*Math.sin(x*1.1+y*2.7-z*1.6)+2*Math.cos(4.5*z-y);
    const shade=1-.23*Math.max(0,Math.min(1,(t-.74)*4));
    for(const [c,tone] of [156,102,79].entries())rgba[offset+4*i+c]=(tone+grain)*shade;
   }
  }
  if(m.name.startsWith('Right turned cuff')&&forearm){
   for(let i=0;i<m.vertices.length;i++)for(let c=0;c<3;c++)rgba[offset+4*i+c]=rgba[offset+4*i+c]*1.14+22;
  }
  for(const [i,j,k] of m.triangles){
   const a=m.vertices[i],b=m.vertices[j],c=m.vertices[k];
   const label=group==='head'&&a[1]<1410?'hand':group;
   const u=offset+4*i,v=offset+4*j,w=offset+4*k;
   emit(label,[a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]],
    [rgba[u],rgba[u+1],rgba[u+2],rgba[v],rgba[v+1],rgba[v+2],rgba[w],rgba[w+1],rgba[w+2]],m,[i,j,k]);
   counts[label]=(counts[label]||0)+1;
  }
  offset+=4*m.vertices.length;
 }
 return {study,counts,joints:Object.fromEntries(Object.entries(joints).map(([id,j])=>[id,j.xyz])),
  eyes:model[0].eyes,digits:model[0].digits};
}

export {load as loadMotorStudy};
