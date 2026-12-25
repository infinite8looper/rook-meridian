// Mara Senet 07. Compose the fitted neutral layers. Freeze a complete
// local copy of the viewer and its shaders for this set of pins.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {fineViewer} from './cast-fine-viewer.mjs';
import {prepareSenet,senetArt} from './senet-measure.mjs';
import {helpers,senetPalette,senetPortrait} from './review-senet.mjs';
import {senetFinish} from './senet-pigment.mjs';
import {senetOuterCurls} from './senet-hair.mjs';
import {senetStance} from './senet-stance.mjs';
import {roundedSenet} from './senet-stance-audit.mjs';
import {senetHands,senetFingers} from './senet-hands.mjs';
import {senetPalms,handPigment,handGroups,finishSenetHands} from './senet-palms.mjs';
import {senetTailoring} from './senet-tailoring.mjs';
import {swatchSampler,senetTwill,senetWeave,finishSenetShirt} from './senet-twill.mjs';
import {senetLegwear} from './senet-trousers.mjs';
import {senetBoots} from './senet-boots.mjs';
import {senetWorkwear,senetScuff,finishSenetWorkwear} from './senet-drill.mjs';
import {senetHarness} from './senet-harness.mjs';
import {senetLeather,gearContact,wornLeather,clothRelief,finishSenetHarness} from './senet-leather.mjs';
import {gearViews} from './senet-registration.mjs';

export function dressedSenet(data,weights){
 const [, ...portrait]=senetPortrait(data);
 const [form]=senetStance(data,weights);
 const {areas,...skin}=roundedSenet(senetHands(form,data.joints));
 const kit=[...senetTailoring(),...senetLegwear(),...senetBoots(),...senetHarness()].map(roundedSenet);
 const model=[skin,...portrait,...senetOuterCurls().map(roundedSenet),...kit];
 const views=gearViews(data.views);
 for(const [id,v] of Object.entries(views)){
  const old=data.views[id];
  if(v.camera[0]!==old.camera[0]||v.center!==old.center){
   v.previous={camera:old.camera,center:old.center,sin:old.sin,cos:old.cos};
   v.fitNote='Compare the buckle centres and the outside edges of the sleeves using Previous cameras.';
  }
  if(id==='face-3'||id==='face-5'){
   v.picks=Object.values(data.joints).map(j=>j.marks?.[id]).filter(Boolean);
  }
 }
 data.views=views;
 for(const part of model){
  if(!part.vertices.every(p=>p.every(Number.isFinite)))throw Error('Invalid '+part.name);
 }
 return model;
}

export function finishStanding(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const args=[meshes,pixels,ids,xyz,depth,w,h,sheets,views,true];
 senetFinish(...args,S,C);
 finishSenetHands(...args);
 finishSenetShirt(...args);
 finishSenetWorkwear(...args);
 finishSenetHarness(...args);
 // Exposed construction surfaces under removable clothes stay blue.
 // Hands have their own material and stop inside the cuff.
 const relief=!meshes.some(m=>m.layer==='harness');
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  const n=i*4;
  if(relief&&m.layer==='shirt'){
   const light=clothRelief(xyz[3*i],xyz[3*i+1],xyz[3*i+2]);
   for(let j=0;j<3;j++)pixels[n+j]*=light;
  }
  if(xyz[i*3+1]>=1310||m.kind!=='skin')continue;
  pixels[n]*=.63;pixels[n+1]*=1.33;pixels[n+2]*=2.16;
 }
}

// Reject entire off-screen pieces using all eight corners of their
// world-space bounds. Preserve normals, overlaps and pin coordinates.
export function senetDisplay(model){
 const [body,...others]=model;
 const prepared=[...handGroups(body),...others].map(m=>{
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  for(const p of m.vertices)for(let i=0;i<3;i++){
   if(p[i]<lo[i])lo[i]=p[i];
   if(p[i]>hi[i])hi[i]=p[i];
  }
  const corners=Array.from({length:8},(_,n)=>lo.map((x,j)=>n&(1<<j)?hi[j]:x));
  return {m,corners};
 });
 return (enabled,show,w,h,drag)=>{
  const meshes=[];
  for(const [i,{m,corners}] of prepared.entries()){
   if(!enabled(m.control||m.layer))continue;
   if(drag&&((m.fibre&&m.control!=='ends'&&m.control!=='brows'&&i%8!==0)||
    ['linen','thread','piping'].includes(m.kind)))continue;
   // Cache shadows from complete occluders even when the first frame
   // is cropped. Hiding a layer still removes its shadow.
   if(m.layer!=='harness'&&!m.section){
    const screen=corners.map(show);
    if(screen.every(p=>p[0]<0)||screen.every(p=>p[0]>w)||
       screen.every(p=>p[1]<0)||screen.every(p=>p[1]>h))continue;
   }
   meshes.push(m);
  }
  return meshes;
 };
}

export const standingHelpers=[...helpers,senetFinish,senetFingers,handGroups,senetPalms,handPigment,
 finishSenetHands,swatchSampler,senetTwill,senetWeave,finishSenetShirt,senetWorkwear,senetScuff,
 finishSenetWorkwear,senetLeather,gearContact,wornLeather,clothRelief,finishSenetHarness,senetDisplay];

export function exportSenetStanding(donor,out){
 if(existsSync(out))throw Error('Choose a new study folder');
 const data=prepareSenet(donor);
 const weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
 const model=dressedSenet(data,weights);
 const colors={...senetPalette,palm:'#80a7b7',nail:'#80a7b7'};
 for(const m of model)colors[m.kind]??='#808080';
 const palette=Object.entries(colors).map(([k,v])=>k+":'"+v+"'").join(',');
 exportStudy(senetArt,out,data,model,finishStanding,'Mara Senet · Standing 07',standingHelpers);
 const path=join(out,'index.html');
 const html=readFileSync(path,'utf8')
  .replace(/const colors=\{.*?\};/,'const colors={'+palette+'};\nconst display=senetDisplay(model);')
  .replace(/const layers=\{.*?\};/,"const layers={shirt:'Field shirt',trousers:'Trousers',boots:'Boots',harness:'Harness & case',mass:'Hair volume',hair:'Curls & strands',coils:'Outer curls',ends:'Loose locks',brows:'Brows & lashes'};")
  .replace('data-flags="11"','data-flags="16"')
  .replace('>Skin</label>','>Materials</label>')
  .replace('>Match camera</button>','>Match camera</button><label><input type="checkbox" id="previous">Previous cameras</label>')
  .replace("const portraits={","if(!Object.hasOwn(views,query.get('view')))el('view').value='body-1';\nconst portraits={")
  .replace("v=views[id],d=detections[id]","v=enabled('previous')&&views[id].previous?{...views[id],...views[id].previous}:views[id],d=detections[id]")
  .replace("v.camera[0]+'°',key","v.camera[0]+'°'+(v.previous?' / '+v.previous.camera[0]+'°':''),key")
  .replace("start?.length?1:2","start ? .62 : 2")
  .replace("joints[focus+'-hand-9'].xyz","joints[focus+'-hand-9'].rest")
  .replace('hand?[260,340]','hand?[163,214]')
  .replace("if(k!=='rear'){","{")
  .replace("if(!W||!H)return;","if(!W||!H||enabled('skin')&&!['face','body','rear'].every(k=>images[k]?.ready))return;")
  .replace("  refresh();\n };\n im.src=",`  im.ready=true;refresh();
 };
 im.onerror=()=>{im.ready=true;el('info').textContent='Unable to load '+k+' reference.';refresh()};
 im.src=`)
  .replace("outfit(query.get('outfit')==='all');el('skin').checked=query.has('skin');",
   "outfit(query.get('outfit')!=='bare');el('skin').checked=!query.has('plain');el('fine').checked=!query.has('fast');el('previous').checked=query.has('previous');el('previous').oninput=refresh;")
  .replace("'trace','marks','edge','skin'];","'trace','marks','edge','skin','previous','fine'];")
  .replace("}else if(d.face?.length){","}else if(v.picks){path(v.picks,false,true);\n  }else if(d.face?.length){")
  .replace("if(v.fitNote)note=v.fitNote;","if(!hand&&v.fitNote)note=v.fitNote;")
  .replace("const meshes=model.filter(m=>enabled(m.layer));","const meshes=display(enabled,show,W,H,!!start);")
  .replace('Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
   'Toggle Materials to inspect the surfaces. Use the hand frames for the nails and cuffs. Previous cameras changes the four oblique standing views.')
  .replace('Clothing OBJ','Clothing & equipment OBJ');
 for(const marker of ['const display=senetDisplay(model)','id="previous"','display(enabled,show','data-flags="16"',
  "'skin','previous','fine'","el('previous').oninput","path(v.picks","im.ready=true"])if(!html.includes(marker))throw Error('Viewer template changed at '+marker);
 writeFileSync(path,fineViewer(html,{finish:finishStanding,portrait:true,tailored:true,locks:true}));
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected MPFB_FOLDER NEW_REVIEW_FOLDER');
 exportSenetStanding(...process.argv.slice(2));
}
