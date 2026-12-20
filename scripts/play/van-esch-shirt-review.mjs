import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {vanFinish} from './van-esch-pigment.mjs';
import {vanArt} from './van-esch-measure.mjs';
import {prepareVanStance} from './van-esch-stance.mjs';
import {vanHead} from './van-esch-stance-review.mjs';
import {vanCoat} from './van-esch-shirt-model.mjs';
import {vanShirtAtlas,vanShirtFinish} from './van-esch-shirt-pigment.mjs';
import {coatCheck} from './van-esch-shirt-audit.mjs';

const archive=id=>JSON.parse(readFileSync(join(vanArt,'../van-esch-'+id+'.json')));
function paint(atlas,inspect){
 return (meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C)=>{
  const args=[meshes,pixels,ids,xyz,depth,w,h];
  vanFinish(...args,sheets,views,textured,S,C);
  vanShirtFinish(...args,atlas);
  let leak=0;
  for(let i=0;i<ids.length;i++)if(depth[i]&&meshes[ids[i]].kind==='form'){
   const y=xyz[3*i+1];
   if(y>875&&y<1475)leak++;
   pixels[4*i]*=.91;pixels[4*i+1]*=1.31;pixels[4*i+2]*=1.51;
  }
  if(leak)throw Error('Exposed construction surface on '+leak+' samples');
  inspect?.(leak);
 };
}
function turnCards({model,sheets,colors,views},atlas){
 const diagnostics=[],tiles=[],width=600,height=704;
 const html='<h2>Turn inspection</h2><p>Follow the cuffs, profile pockets and scarf returns at 15° intervals. Open a tile to see the collar and instrument detail.</p>';
 const v=views['body-1'];
 for(let yaw=0;yaw<360;yaw+=15){
  const S=Math.sin(yaw*Math.PI/180),C=Math.cos(yaw*Math.PI/180);
  const camera={...v,sin:S,cos:C,center:v.width/2};
  const show=p=>{
   const [x,y]=project(camera,p);
   return [width/2+2*(x-camera.center),2*(y-72),p[0]*S+p[2]*C];
  };
  let exposed;
  const finish=paint(atlas,n=>exposed=n);
  const render=shadeConstruction(model,show,colors,width,height,S,C,
   (...args)=>finish(...args,sheets,views,true,S,C));
  diagnostics.push({yaw,exposed,render:digest(render)});
  const image=png(render,width,height).toString('base64');
  tiles.push('<details><summary>'+yaw+'°<img alt="Turn '+yaw+' degrees" src="data:image/png;base64,'+image+'"></summary></details>');
 }
 return {diagnostics,html:html+'<style>.orbit{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(275px,100%),1fr));gap:1rem}.orbit details{background:#202c39;padding:8px}.orbit details[open]{grid-column:1/-1}.orbit img{display:block;width:100%;max-width:960px;margin:auto}.orbit summary{cursor:zoom-in}.orbit details[open] summary{cursor:zoom-out}</style><div class="orbit">'+tiles.join('')+'</div>'};
}

export function surveyCoat(donor,portrait,stance){
 const fit=prepareVanStance(donor),prior=archive('stance-04');
 const {data,skin}=fit,geometry=digest(JSON.stringify([skin.vertices,skin.triangles]));
 if(geometry!==prior.surface.current.geometry||digest(readFileSync(join(stance,'index.html')))!==prior.page)
  throw Error('Expected Van Esch stance 04');
 const {proof,model:head}=vanHead(fit,portrait);
 if(proof.geometry!==prior.head.geometry)throw Error('The 03 head has changed');
 const form={vertices:skin.vertices,triangles:skin.triangles.filter(t=>t.some(i=>skin.vertices[i][1]<proof.cutMm)),kind:'form'};
 const parts=vanCoat(skin),atlas=vanShirtAtlas();
 const model=[form,{...head[0],kind:'skin'},...head.slice(1),...parts];
 return {skin,parts,atlas,model,data,inputs:{geometry,portrait:proof.page,stance:prior.page}};
}
export function exportVanCoat(donor,portrait,stance,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a fresh folder and report');
 const {skin,parts,atlas,model,data,inputs}=surveyCoat(donor,portrait,stance);
 const clearance=coatCheck(skin,parts);
 mkdirSync(site);
 const report=garmentSheet({
  folder:vanArt,actor:'Van Esch',data,parts,model,path:join(site,'index.html'),
  crop:[.085,.603],range:[1380,898],diagnostics:true,sources:['body','rear','face'],
  finishes:[paint(atlas)],turn:args=>turnCards(args,atlas),
  title:'Field coat and paisley scarf · 05',
  guide:'Compare the shoulder boards, instrument welt, worn canvas and gathered sleeves. Registered to the eight standing paintings with Van Esch’s fixed stance. The hands and lower form remain blue. The rear poses differ slightly.'
 });
 const audit={actor:'Van Esch',revision:5,inputs,pigment:atlas.sampling,clearance,...report};
 writeFileSync(file,JSON.stringify(audit,null,2)+'\n',{flag:'wx'});
 return audit;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,stance,site,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(portrait,archive('shirt-05')).listen(9159,'127.0.0.1',()=>console.log('Van Esch 05 on 9159'));
 else if(file)console.log(exportVanCoat(arg,portrait,stance,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 STANCE_04 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
