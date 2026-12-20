import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {porterFinish} from './porter-pigment.mjs';
import {porterArt} from './porter-measure.mjs';
import {preparePorterStance} from './porter-stance.mjs';
import {porterHeadCut} from './porter-stance-review.mjs';
import {porterJacket} from './porter-shirt-details.mjs';
import {porterClothAtlas,porterCloth} from './porter-shirt-pigment.mjs';
import {jacketCheck} from './porter-shirt-audit.mjs';

const archive=id=>JSON.parse(readFileSync(join(porterArt,'../porter-'+id+'.json')));
export function uniformFit(donor,portrait,stance){
 const fit=preparePorterStance(donor),prior=archive('stance-04');
 const {data,skin}=fit,geometry=digest(JSON.stringify([skin.vertices,skin.triangles]));
 if(geometry!==prior.surface.current.geometry||digest(readFileSync(join(stance,'index.html')))!==prior.page)
  throw Error('Expected medical porter stance 04');
 const {proof,model:head}=porterHeadCut(fit,portrait);
 if(proof.geometry!==prior.head.geometry)throw Error('The 03 head has changed');
 const form={vertices:skin.vertices,triangles:skin.triangles.filter(t=>t.some(i=>skin.vertices[i][1]<proof.cutMm)),kind:'form'};
 const parts=porterJacket(skin),atlas=porterClothAtlas(data);
 // The plates extend just above her lips. Retain nape and loose hairs
 // projecting there. Omit only details entirely above the crop.
 const model=[{...head[0],kind:'skin'},form,...head.slice(1).filter(m=>m.vertices.some(p=>p[1]<1590)),...parts];
 return {skin,parts,atlas,model,data,inputs:{geometry,portrait:proof.page,stance:prior.page}};
}

export function blueForm(m,p,ids,xyz,depth,w,h,inspect){
 let exposed=0;
 for(let i=0;i<w*h;i++)if(depth[i]&&m[ids[i]].kind==='form'){
  const a=Math.abs(xyz[i*3]),y=xyz[i*3+1];
  if(y>1021||a>189&&y>924)exposed++;
  const k=4*i;
  p[k]=68;p[k+1]=152;p[k+2]=216;
 }
 if(exposed)throw Error('Uncovered form at '+exposed+' samples');
 inspect?.(exposed);
}
function paint(atlas,inspect){
 return (m,p,ids,xyz,depth,w,h,sheets,views,textured,S,C)=>{
  porterFinish(m,p,ids,xyz,depth,w,h,sheets,views,textured,S,C);
  porterCloth(m,p,ids,xyz,depth,w,h,atlas);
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
   return [width/2+2.42*(x-camera.center),2.42*(y-75),p[0]*S+p[2]*C];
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
 return turnGrid(tiles,diagnostics,'Open any tile to check the zipper, raised medical patch, contrasting yoke, turned collar and gathered cuffs.');
}

export function exportPorterCoat(donor,portrait,stance,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a fresh folder and report');
 const {skin,parts,atlas,model,data,inputs}=uniformFit(donor,portrait,stance);
 const clearance=jacketCheck(skin,parts);
 mkdirSync(site);
 const report=garmentSheet({
  folder:porterArt,actor:'Medical porter',data,parts,model,path:join(site,'index.html'),
  crop:[.105,.572],range:[1410,945],diagnostics:true,sources:['body','rear','face'],
  finishes:[paint(atlas)],turn:args=>turnCards(args,atlas,parts),
  title:'Medical jacket · 05',
  guide:'Painting and fitted uniform in the same standing cameras. Compare the cream drill, olive yoke and sides, left breast welt, back patch and two turned cuffs. The trousers and hands still use blue construction material. Head turn and wrist placement differ in the two rear paintings.'
 });
 const audit={actor:'Medical porter',revision:5,inputs,pigment:atlas.swatches,clearance,...report};
 writeFileSync(file,JSON.stringify(audit,null,2)+'\n',{flag:'wx'});
 return audit;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,stance,site,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(portrait,archive('shirt-05')).listen(9176,'127.0.0.1',()=>console.log('Medical porter 05 on 9176'));
 else if(file)console.log(exportPorterCoat(arg,portrait,stance,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 STANCE_04 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
