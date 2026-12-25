import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {watchColors,watchFinish} from './port-watch-pigment.mjs';
import {watchArt} from './port-watch-measure.mjs';
import {prepareWatchStance} from './port-watch-stance-review.mjs';
import {watchJacket} from './port-watch-shirt-details.mjs';
import {watchAtlas,watchCloth} from './port-watch-shirt-pigment.mjs';
import {jacketCheck} from './port-watch-shirt-audit.mjs';

const archive=id=>JSON.parse(readFileSync(join(watchArt,'../port-watch-'+id+'.json')));
export function uniformFit(donor,portrait,stance){
 const fit=prepareWatchStance(donor),prior=archive('stance-04');
 const {data,skin}=fit,geometry=digest(JSON.stringify([skin.vertices,skin.triangles]));
 if(geometry!=='95b8c11632b3195bacd42b10085260bc0804763f673fe60487118de0c48d61ce'||digest(readFileSync(join(stance,'index.html')))!==prior.page)
  throw Error('Expected port watch stance 04');
 const html=readFileSync(join(portrait,'index.html'),'utf8');
 if(digest(html)!==prior.head.page||fit.fixed!==prior.head.portraitCut)throw Error('The 03 portrait has changed');
 const {model:head}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const high=t=>t.every(i=>skin.vertices[i][1]>1386&&Math.abs(skin.vertices[i][0])<124);
 const form={vertices:skin.vertices,triangles:skin.triangles.filter(t=>!high(t)),kind:'form'};
 const neck={...head[0],vertices:skin.vertices,kind:'skin',
  triangles:skin.triangles.filter(high)};
 const parts=watchJacket(skin),atlas=watchAtlas(data);
 // Include the sling and lower helmet where they overlap the collar.
 const model=[neck,form,...head.slice(1).filter(m=>m.vertices.some(p=>p[1]<1590)),...parts];
 return {skin,parts,atlas,model,data,inputs:{geometry,portrait:prior.head.page,stance:prior.page}};
}

export function blueForm(m,p,ids,xyz,depth,w,h,inspect){
 let exposed=0;
 for(let i=0;i<w*h;i++)if(depth[i]&&m[ids[i]].kind==='form'){
  const a=Math.abs(xyz[i*3]),y=xyz[i*3+1];
  if(y>991||a>189&&y>875)exposed++;
  const k=4*i;
  p[k]=68;p[k+1]=152;p[k+2]=216;
 }
 if(exposed)throw Error('Uncovered form at '+exposed+' samples');
 inspect?.(exposed);
}
function paint(atlas,inspect){
 return (m,p,ids,xyz,depth,w,h,sheets,views,textured,S,C)=>{
  for(let i=0;i<depth.length;i++)if(depth[i]){
   const k=m[ids[i]].kind,c=watchColors[k];
   if(!c||k==='skin')continue;
   for(let j=0;j<3;j++)p[i*4+j]*=parseInt(c.slice(1+2*j,3+2*j),16)/128;
  }
  watchFinish(m,p,ids,xyz,depth,w,h,sheets,views,textured,S,C);
  watchCloth(m,p,ids,xyz,depth,w,h,atlas);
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
 return turnGrid(tiles,diagnostics,'Open any tile to check the shoulder straps, radio, side buckles, elbow shields and cuff fasteners.');
}

export function exportWatchCoat(donor,portrait,stance,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a fresh folder and report');
 const {skin,parts,atlas,model,data,inputs}=uniformFit(donor,portrait,stance);
 const clearance=jacketCheck(skin,parts);
 mkdirSync(site);
 const report=garmentSheet({
  folder:watchArt,actor:'Port watch',data,parts,model,path:join(site,'index.html'),
  crop:[.091,.58],range:[1430,895],diagnostics:true,sources:['body','rear','face'],
  finishes:[paint(atlas)],turn:args=>turnCards(args,atlas,parts),
  title:'Port watch vest and webbing · 05',
  guide:'Painting and fitted uniform in the same standing cameras. Compare the raised collar, shoulder loops, padded rows, hook-and-loop patches, radio and hip straps. The trousers and hands still use blue construction material. Head turn and wrist placement differ in the two rear paintings.'
 });
 const audit={actor:'Port watch',revision:5,inputs,pigment:atlas.swatches,clearance,...report};
 writeFileSync(file,JSON.stringify(audit,null,2)+'\n',{flag:'wx'});
 return audit;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,stance,site,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(portrait,archive('shirt-05')).listen(9208,'127.0.0.1',()=>console.log('Port watch 05 on 9208'));
 else if(file)console.log(exportWatchCoat(arg,portrait,stance,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 STANCE_04 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
