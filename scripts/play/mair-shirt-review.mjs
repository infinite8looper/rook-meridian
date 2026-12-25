import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {mairFinish} from './mair-pigment.mjs';
import {mairArt} from './mair-measure.mjs';
import {prepareMairStance,mairHead} from './mair-stance-review.mjs';
import {mairCoat,mairCoatAudit} from './mair-shirt.mjs';
import {mairCoatFinish} from './mair-coat-pigment.mjs';

const archive=id=>JSON.parse(readFileSync(join(mairArt,'../mair-'+id+'.json')));
export function mairDressed(fit,portrait,stance){
 const {proof}=mairHead(fit,portrait);
 const prior=archive('stance-04'),{skin,data}=fit;
 if(digest(readFileSync(join(stance,'index.html')))!==prior.page||proof.page!==prior.head.page)
  throw Error('Expected the same Mair 03 and 04');
 const html=readFileSync(join(portrait,'index.html'),'utf8');
 const {model:[head,...details]}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const parts=mairCoat(skin);
 const form={...skin,triangles:skin.triangles.filter(t=>t.some(i=>skin.vertices[i][1]<proof.cutMm)),kind:'form'};
 const model=[form,{...head,kind:'skin'},...details,...parts];
 const inputs={portrait:proof.page,stance:prior.page,body:digest(JSON.stringify([skin.vertices,skin.triangles]))};
 return {data,skin,model,parts,inputs};
}
export function mairBlue(meshes,pixels,ids,xyz,depth){
 let leak=0;
 for(let i=0;i<ids.length;i++)if(depth[i]&&meshes[ids[i]].kind==='form'){
  const x=Math.abs(xyz[3*i]),y=xyz[3*i+1],z=xyz[3*i+2];
  if(y>496&&!(y<955&&x>175)&&!(y>1370&&x<86&&z>0))leak++;
  pixels[4*i]*=.7;pixels[4*i+1]*=1.36;pixels[4*i+2]*=1.75;
 }
 return leak;
}
const finishes=[mairFinish,mairCoatFinish,mairBlue];
function turns({model,sheets,colors,views}){
 const diagnostics=[],tiles=[],width=580,height=1090;
 for(let yaw=0;yaw<360;yaw+=15){
  const S=Math.sin(yaw*Math.PI/180),C=Math.cos(yaw*Math.PI/180);
  const camera={...views['body-1'],sin:S,cos:C,center:width/4};
  const show=p=>{
   const [x,y]=project(camera,p);
   return [2*x,2*(y-4),p[0]*S+p[2]*C];
  };
  let exposed;
  const render=shadeConstruction(model,show,colors,width,height,S,C,(...args)=>{
   for(const finish of finishes)exposed=finish(...args,sheets,views,true,S,C);
  });
  diagnostics.push({yaw,exposed,render:digest(render)});
  const image=png(render,width,height).toString('base64');
  tiles.push('<details><summary>'+yaw+'°<img alt="Mair Bell at '+yaw+' degrees" src="data:image/png;base64,'+image+'"></summary></details>');
 }
 const html='<h2>Turn inspection</h2><p>Open a tile to check the folded shirt collar, shoulder straps, cuff overlap, tools and the space between the apron panels.</p>'+
  '<style>.wheel{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:1rem}.wheel details{background:#202c39;padding:8px}.wheel details[open]{grid-column:1/-1}.wheel img{display:block;width:100%;max-width:640px;margin:auto}.wheel summary{cursor:zoom-in}.wheel details[open] summary{cursor:zoom-out}</style><div class="wheel">'+tiles.join('')+'</div>';
 return {html,diagnostics};
}
export function exportMairCoat(donor,portrait,stance,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a new study folder and report');
 const fit=prepareMairStance(donor);
 const {data,skin,parts,model,inputs}=mairDressed(fit,portrait,stance);
 const clearance=mairCoatAudit(skin,parts);
 if(clearance.crossings||clearance.joined!==128||clearance.openings.length!==4)
  throw Error(JSON.stringify(clearance));
 mkdirSync(site);
 const report=garmentSheet({
  folder:mairArt,actor:'Mair Bell',data,parts,model,path:join(site,'index.html'),
  crop:[.005,.767],range:[1415,478],diagnostics:true,sources:['body','rear','face'],
  finishes,turn:turns,title:'Workshop apron and cardigan · 05',
  guide:'The painting is on the left. Check the roll of the knit, brass fasteners, pencil, towel and split apron. Blue marks the underlying form at the hands, throat and legs. The pencil appears farther out in the angled views. The rear paintings turn the head separately.'
 });
 const audit={actor:'Mair Bell',revision:5,inputs,clearance,...report};
 writeFileSync(file,JSON.stringify(audit,null,2)+'\n',{flag:'wx'});
 return audit;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,stance,site,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(portrait,archive('shirt-05')).listen(9158,'127.0.0.1',()=>console.log('Mair Bell 05 on 9158'));
 else if(file)console.log(exportMairCoat(arg,portrait,stance,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 STANCE_04 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
