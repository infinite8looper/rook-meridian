import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {crossings} from './cast-crossings.mjs';
import {portraitAudit} from './cast-portrait-audit.mjs';
import {watchFinish,watchHelpers} from './port-watch-pigment.mjs';
import {digest} from './reference-set.mjs';

const details=[
 ['Right eye and brow',1,'gaze',154,141,106,91],
 ['Mouth and chin sling',1,'jaw',144,241,247,162],
 ['Helmet edge and hinge',2,'ear',78,84,162,159],
 ['Ear and buckle',3,'ear',159,131,189,209],
 ['Rear webbing',4,'full',93,0,322,236],
 ['Left lobe and strap',5,'ear',158,135,186,200],
 ['Jaw',6,'jaw',66,233,248,174]
];
export function contacts(model){
 const vertices=[],triangles=[],labels=[];
 for(const m of model){
  if(m.kind!=='skin'&&m.layer!=='wardrobe')continue;
  const start=vertices.length;
  for(const p of m.vertices){vertices.push(p);labels.push(m.kind==='skin'?'skin':m.name);}
  for(const t of m.triangles)triangles.push(t.map(i=>start+i));
 }
 const faults={};
 const slab=crossings({vertices,triangles},()=>true,
  (a,b)=>labels[a.t[0]]==='skin'||labels[b.t[0]]==='skin',(a,b)=>{
   const zone=labels[a.t[0]]==='skin'?labels[b.t[0]]:labels[a.t[0]];
   faults[zone]=(faults[zone]||0)+1;
  });
 return {triangles:slab.count,strict:slab.hits.length,faults};
}
export function auditWatch(site,baseline,save=false){
 const proof=portraitAudit(site,baseline,save,{actor:'port-watch',title:'Port watch',finish:watchFinish,helpers:watchHelpers,details,brows:'No eyebrows',turnCrop:[-14,-10,540,447],portraitHeight:434});
 const page=readFileSync(join(site,'index.html'),'utf8');
 const {model}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 proof.contacts=contacts(model);
 proof.parts=Object.fromEntries(['base','hair','wardrobe'].map(layer=>[layer,model.filter(m=>m.layer===layer).length]));
 if(save){
  const path=join(site,'check.html');
  const html=readFileSync(path,'utf8').replaceAll('No loose locks','No webbing or sling')
   .replaceAll('Hair volume','Close crop only').replace('Hair layers','Hair and equipment')
   .replace('Clothing and equipment are still in progress.', 'The helmet and webbing are removable. The uniform follows in a separate study.')
   .replace('Eyes, ears and curls','Eyes, ears and helmet');
  writeFileSync(path,html);
  proof.comparison=digest(html);
 }
 return proof;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const [site,baseline,file]=process.argv.slice(2);
 if(!file||existsSync(file))throw Error('Expected SITE GALLERY NEW_REPORT');
 const proof=auditWatch(site,baseline,true);
 writeFileSync(file,JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
 console.log(proof.study,proof.contacts,proof.parts);
}
