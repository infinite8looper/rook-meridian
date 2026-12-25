import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {clerkFinish} from './clerk-pigment.mjs';
import {clerkArt} from './clerk-measure.mjs';
import {prepareClerkStance} from './clerk-stance.mjs';
import {clerkHeadCut} from './clerk-stance-review.mjs';
import {clerkJacket} from './clerk-shirt-details.mjs';
import {clerkClothAtlas,clerkCloth} from './clerk-shirt-pigment.mjs';
import {jacketCheck} from './clerk-shirt-audit.mjs';

const archive=id=>JSON.parse(readFileSync(join(clerkArt,'../clerk-'+id+'.json')));
export function uniformFit(donor,portrait,stance){
 const fit=prepareClerkStance(donor),prior=archive('stance-04');
 const {data,skin}=fit,geometry=digest(JSON.stringify([skin.vertices,skin.triangles]));
 if(geometry!==prior.surface.current.geometry||digest(readFileSync(join(stance,'index.html')))!==prior.page)
  throw Error('Expected motor pool clerk stance 04');
 const {proof,model:head}=clerkHeadCut(fit,portrait);
 if(proof.geometry!==prior.head.geometry)throw Error('The 03 head has changed');
 const high=t=>t.every(i=>skin.vertices[i][1]>1430&&Math.abs(skin.vertices[i][0])<115);
 const form={vertices:skin.vertices,triangles:skin.triangles.filter(t=>!high(t)),kind:'form'};
 const neck={...head[0],vertices:skin.vertices,kind:'skin',
  triangles:skin.triangles.filter(high)};
 const parts=clerkJacket(skin),atlas=clerkClothAtlas(data);
 // The plates include the lower lip, nape and short beard. Retain the hairs
 // projecting there. Omit only details entirely above the crop.
 const model=[neck,form,...head.slice(1).filter(m=>m.vertices.some(p=>p[1]<1590)),...parts];
 return {skin,parts,atlas,model,data,inputs:{geometry,portrait:proof.page,stance:prior.page}};
}

export function blueForm(m,p,ids,xyz,depth,w,h,inspect){
 let exposed=0;
 for(let i=0;i<w*h;i++)if(depth[i]&&m[ids[i]].kind==='form'){
  const a=Math.abs(xyz[i*3]),y=xyz[i*3+1];
  if(y>989||a>192&&y>883)exposed++;
  const k=4*i;
  p[k]=68;p[k+1]=152;p[k+2]=216;
 }
 if(exposed)throw Error('Uncovered form at '+exposed+' samples');
 inspect?.(exposed);
}
function paint(atlas,inspect){
 return (m,p,ids,xyz,depth,w,h,sheets,views,textured,S,C)=>{
  // The comparison renderer uses neutral grey for unlisted materials.
  // Restore the luminance scale from the frozen 03 hair palette.
  for(let i=0;i<depth.length;i++)if(depth[i]&&m[ids[i]].layer==='hair')p[i*4]*=56/128;
  clerkFinish(m,p,ids,xyz,depth,w,h,sheets,views,textured,S,C);
  clerkCloth(m,p,ids,xyz,depth,w,h,atlas);
  blueForm(m,p,ids,xyz,depth,w,h,inspect);
 };
}

export function turnGrid(tiles,diagnostics,caption){
 const html='<h2>Turn inspection</h2><p>'+caption+'</p>';
 return {diagnostics,html:html+'<style>.orbit{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(275px,100%),1fr));gap:1rem}.orbit details{background:#202c39;padding:8px}.orbit details[open]{grid-column:1/-1}.orbit img{display:block;width:100%;max-width:960px;margin:auto}.orbit summary{cursor:zoom-in}.orbit details[open] summary{cursor:zoom-out}</style><div class="orbit">'+tiles.join('')+'</div>'};
}
export function frameCard(yaw,render,width,height){
 const image=png(render,width,height).toString('base64');
 return '<details><summary>'+yaw+'°<img alt="Turn '+yaw+' degrees" src="data:image/png;base64,'+image+'"></summary></details>';
}

function turnCards({model,sheets,colors,views},atlas,parts){
 const diagnostics=[],tiles=[],width=632,height=744;
 const v=views['body-1'];
 const twoSided=parts.filter(p=>p.kind!=='lining').map(p=>({...p,triangles:p.triangles.concat(p.triangles.map(([a,b,c])=>[a,c,b]))}));
 for(let yaw=0;yaw<360;yaw+=15){
  const S=Math.sin(yaw*Math.PI/180),C=Math.cos(yaw*Math.PI/180);
  const camera={...v,sin:S,cos:C,center:v.width/2};
  const show=p=>{
   const [x,y]=project(camera,p);
   return [width/2+2.32*(x-camera.center),2.32*(y-69),p[0]*S+p[2]*C];
  };
  let exposed;
  const finish=paint(atlas,n=>exposed=n);
  const render=shadeConstruction(model,show,colors,width,height,S,C,
   (...args)=>finish(...args,sheets,views,true,S,C));
  const mask=shadeConstruction(twoSided,show,colors,width,height,S,C);
  let missing=0,holes=0;
  for(let i=3;i<mask.length;i+=4)if(mask[i]&&!render[i])missing++;
  for(let y=168;y<528;y++)for(let x=width/2-56;x<width/2+56;x++)if(!render[4*(y*width+x)+3])holes++;
  diagnostics.push({yaw,exposed,missing,holes,render:digest(render)});
  tiles.push(frameCard(yaw,render,width,height));
 }
 return turnGrid(tiles,diagnostics,'Open any tile to check the cream braid, zipper teeth, quilt seams, pointed pocket flaps, elbow shields and waist adjusters.');
}

export function exportClerkCoat(donor,portrait,stance,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a fresh folder and report');
 const {skin,parts,atlas,model,data,inputs}=uniformFit(donor,portrait,stance);
 const clearance=jacketCheck(skin,parts);
 mkdirSync(site);
 const report=garmentSheet({
  folder:clerkArt,actor:'Motor pool clerk',data,parts,model,path:join(site,'index.html'),
  crop:[.097,.586],range:[1421,901],diagnostics:true,sources:['body','rear','face'],
  finishes:[paint(atlas)],turn:args=>turnCards(args,atlas,parts),
  title:'Deck jacket · 05',
  guide:'Painting and fitted uniform in the same standing cameras. Compare the cream collar braid, inset zip, quilt rows, paired chest and hip pockets, sleeve shields and button tabs. The trousers and hands still use blue construction material. Head turn and wrist placement differ in the two rear paintings.'
 });
 const audit={actor:'Motor pool clerk',revision:5,inputs,pigment:atlas.swatches,clearance,...report};
 writeFileSync(file,JSON.stringify(audit,null,2)+'\n',{flag:'wx'});
 return audit;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,stance,site,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(portrait,archive('shirt-05')).listen(9194,'127.0.0.1',()=>console.log('Motor pool clerk 05 on 9194'));
 else if(file)console.log(exportClerkCoat(arg,portrait,stance,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 STANCE_04 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
