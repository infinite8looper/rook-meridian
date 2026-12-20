import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {guardFinish} from './guard-pigment.mjs';
import {guardArt} from './guard-measure.mjs';
import {prepareGuardStance,guardHead} from './guard-stance-review.mjs';
import {guardUniform} from './guard-uniform.mjs';
import {guardClothAudit,guardStrapFit} from './guard-shirt-audit.mjs';
import {guardUniformFinish} from './guard-shirt-pigment.mjs';
import {guardWaist} from './guard-jacket.mjs';

const archive=id=>JSON.parse(readFileSync(join(guardArt,'../guard-'+id+'.json')));

export function guardDressed(fit,portrait,stance){
 const {proof}=guardHead(fit,portrait);
 const prior=archive('stance-04'),{skin,data}=fit;
 if(digest(readFileSync(join(stance,'index.html')))!==prior.page||proof.page!==prior.head.page||
  prior.head.portraitCut!==fit.fixed||prior.head.lock.hash!==fit.lock.hash)throw Error('Expected the same Guard 03 and 04');
 const html=readFileSync(join(portrait,'index.html'),'utf8');
 const {model:head}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const visible=t=>t.every(i=>skin.vertices[i][1]>=1450);
 const form={...skin,triangles:skin.triangles.filter(t=>!visible(t)),kind:'form'};
 const face={...skin,triangles:skin.triangles.filter(visible)};
 const inputs={portrait:proof.page,stance:prior.page,body:digest(JSON.stringify([skin.vertices,skin.triangles]))};
 const parts=guardUniform();
 return {data,skin,parts,inputs,model:[form,face,...head.slice(1),...parts]};
}

export function guardBlue(meshes,pixels,ids,xyz,depth){
 let exposed=0;
 // The cuff plane slopes away from the viewer. A ray can see the
 // opposite inner wrist up to the highest point of the physical rim.
 const rim=['Right','Left'].map(side=>Math.max(...meshes.find(m=>
  m.name===side+' cuff lip 0').vertices.map(p=>p[1])));
 for(let i=0;i<ids.length;i++)if(depth[i]&&meshes[ids[i]].kind==='form'){
  const x=xyz[3*i],a=Math.abs(x),y=xyz[3*i+1],z=xyz[3*i+2];
  const hem=a>194?rim[+(x<0)]:guardWaist(x,z);
  if(y>hem+2)exposed++;
  const k=4*i;pixels[k]*=.53;pixels[k+1]*=1.31;pixels[k+2]*=1.77;
 }
 return exposed;
}
const finishes=[guardFinish,guardUniformFinish,guardBlue];

export function guardTurns({model,sheets,colors,views}){
 const diagnostics=[],tiles=[],width=602,height=884;
 const reverse=model.filter(m=>m.layer==='coat'&&!m.inner).map(m=>({...m,
  triangles:m.triangles.map(([a,b,c])=>[a,c,b])}));
 for(let yaw=0;yaw<360;yaw+=15){
  const S=Math.sin(yaw*Math.PI/180),C=Math.cos(yaw*Math.PI/180);
  const camera={...views['body-1'],sin:S,cos:C,center:width/4};
  const show=p=>{
   const [x,y]=project(camera,p);
   return [2*x,2*y,p[0]*S+p[2]*C];
  };
  const record={yaw,crop:0,exposed:0,lining:0,lightLeaks:0,throatLeaks:0};
  const render=shadeConstruction(model,show,colors,width,height,S,C,(m,p,ids,xyz,d,w,h)=>{
   for(const finish of finishes)record.exposed=finish(m,p,ids,xyz,d,w,h,sheets,views,true,S,C);
   for(let i=0;i<d.length;i++){
    const col=i%w,row=Math.floor(i/w);
    if(!d[i]){
     if(Math.abs(col-w*.5)<77&&row>=318&&row<=576)record.lightLeaks++;
     if(Math.abs(col-w*.5)<44&&row>=214&&row<318)record.throatLeaks++;
     continue;
    }
    if(col===0||col===w-1||!row)record.crop++;
    if(m[ids[i]].inner)record.lining++;
   }
  });
  const underside=shadeConstruction(reverse,show,colors,width,height,S,C);
  record.missingBackfaces=0;
  for(let k=3;k<render.length;k+=4)if(!render[k]&&underside[k])record.missingBackfaces++;
  diagnostics.push({...record,render:digest(render)});
  const image=png(render,width,height).toString('base64');
  tiles.push('<details><summary>'+yaw+'°<img alt="Guard at '+yaw+' degrees" src="data:image/png;base64,'+image+'"></summary></details>');
 }
 const html='<h2>Turn inspection</h2><p>Open any angle to check the collar facing, elbow patches, chest pouch, webbing and cuff openings.</p>'+
  '<style>.wheel{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:1rem}.wheel details{background:#202c39;padding:8px}.wheel details[open]{grid-column:1/-1}.wheel img{display:block;width:100%;max-width:640px;margin:auto}.wheel summary{cursor:zoom-in}.wheel details[open] summary{cursor:zoom-out}</style><div class="wheel">'+tiles.join('')+'</div>';
 return {html,diagnostics};
}

export function exportGuardShirt(donor,portrait,stance,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a fresh study folder and report');
 const {data,skin,parts,model,inputs}=guardDressed(prepareGuardStance(donor),portrait,stance);
 const clearance=guardClothAudit(skin,parts),top=clearance.topology;
 if(clearance.body||clearance.self||clearance.detached.length||top.components!==1||top.flat||
  top.badFans||top.euler!==-2||top.openings.length!==4)throw Error(JSON.stringify(clearance));
 mkdirSync(site);
 const straps=guardStrapFit(parts);
 const report=garmentSheet({
  folder:guardArt,actor:'Station guard',data,parts,model,path:join(site,'index.html'),
  crop:[0,.612],range:[1400,924],diagnostics:true,sources:['body','rear','face'],
  finishes,turn:guardTurns,title:'Station jacket · 05',
  guide:'The painting is on the left. Blue shows unfinished skin and the lower construction layer. Compare the placket, sleeve reinforcements and the two harness straps. The rear paintings turn his head farther than his torso. All views use the standing cameras.'
 });
 Object.assign(report,{revision:5,inputs,clearance,straps});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,stance,site,file]=process.argv.slice(2);
 if(arg==='serve'&&portrait&&!stance)stanceServer(portrait,archive('shirt-05')).listen(9196,'127.0.0.1',()=>console.log('Guard 05 on 9196'));
 else if(file)console.log(exportGuardShirt(arg,portrait,stance,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 STANCE_04 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
