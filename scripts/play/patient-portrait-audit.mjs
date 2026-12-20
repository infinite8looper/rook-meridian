import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {portraitAudit} from './cast-portrait-audit.mjs';
import {depthField,radialField} from './cast-strands.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {png} from './cast-png.mjs';
import {patientHelpers,patientColors,patientFinish} from './patient-material.mjs';

// Signed depth of the first centreline point against its own chart.
// The skin includes folds and cavities. This check detects loose roots
// on the chart side and cannot establish watertight containment.
export function patientRoots([skin,...parts]){
 const radial=radialField(skin,[-1,1627,13],[68,88,88]),front=depthField(skin);
 const sides=[-1,1].map(s=>depthField({vertices:skin.vertices.map(([x,y,z])=>[z,y,s*x]),triangles:skin.triangles}));
 const stats={};
 for(const m of parts)if(m.fibre){
  const [x,y,z]=[0,1,2].map(j=>m.vertices.slice(0,3).reduce((a,p)=>a+p[j]/3,0));
  const row=stats[m.name]??={count:0,minimum:Infinity,maximum:-Infinity,outside:0};
  let margin;
  if(m.control==='hair'&&m.name!=='Temple wisp'){
   const rho=radial([(x+1)/68,(y-1627)/88,(z-13)/88]);
   margin=(rho-1)*Math.hypot(x+1,y-1627,z-13);
  }else if(m.name==='Cheek stubble')margin=sides[x>0?1:0](z,y)-Math.abs(x);
  else margin=front(x,y)-z;
  if(!Number.isFinite(margin))throw Error('Missing patient root at '+m.name);
  row.count++;row.minimum=Math.min(row.minimum,margin);row.maximum=Math.max(row.maximum,margin);
  if(margin<=0)row.outside++;
 }
 for(const row of Object.values(stats)){
  row.minimum=+row.minimum.toFixed(3);row.maximum=+row.maximum.toFixed(3);
 }
 return stats;
}
// A separate low-resolution contact sheet includes both sides of
// every quarter turn. Keep the eight finer original review angles.
export function patientTurns({model,views},site){
 const sheets=readShirtArt(site,['face']),turns=[],cards=[];
 for(let yaw=0;yaw<360;yaw+=15){
  const a=yaw*Math.PI/180,S=Math.sin(a),C=Math.cos(a);
  const v={width:360,height:330,level:1605,scale:1.14,center:180,sin:S,cos:C,rollCos:1,rollSin:0};
  const show=p=>[...project(v,p),p[0]*S+p[2]*C];
  const row={yaw,skin:0,eyes:0,beard:0,hair:0,boundary:0};
  const raw=shadeConstruction(model,show,patientColors,360,330,S,C,(m,p,ids,q,d,w,h)=>{
   for(let i=0;i<d.length;i++)if(d[i]){
    const mesh=m[ids[i]];
    if(mesh.control==='ends')row.beard++;
    else if(mesh.layer==='hair')row.hair++;
    else if(mesh.kind==='eye')row.eyes++;
    else row.skin++;
    if(i<w||i%w===0||i%w===w-1)row.boundary++;
   }
   patientFinish(m,p,ids,q,d,w,h,sheets,views,true,S,C);
  });
  const image=png(raw,360,330);
  turns.push(row);
  cards.push('<figure><img alt="'+yaw+' degrees" src="data:image/png;base64,'+image.toString('base64')+'"><figcaption>'+yaw+'°</figcaption></figure>');
 }
 const contact='<details><summary>Full turn in 15° steps · native samples</summary><aside>'+cards.join('')+'</aside></details>';
 return {turns,contact};
}

export function auditPatient(site,baseline,file){
 if(!file||existsSync(file)||existsSync(join(site,'check.html')))throw Error('Choose a fresh study and report path');
 const details=[['Gaze and lids',1,'gaze',180,136,204,94],
  ['Moustache and lip',1,'jaw',188,217,187,157],['Right ear',3,'ear',155,142,153,149],
  ['Left ear',5,'ear',211,133,151,153],['Right temple',2,'ear',114,66,172,174],
  ['Nape',4,'full',150,212,239,143]];
 const report=portraitAudit(site,baseline,true,{actor:'patient',title:'Arrivals patient',finish:patientFinish,helpers:patientHelpers,details});
 const page=join(site,'check.html');
 const data=JSON.parse(readFileSync(join(site,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 const {turns,contact}=patientTurns(data,site);
 const html=readFileSync(page,'utf8').replace('No loose locks','No beard or moustache')
  .replace('Eyes, ears and curls','Eyes, ears, beard and hair')
  .replace('<h2 id="layers">',()=>contact+'<h2 id="layers">');
 writeFileSync(page,html);
 const form=readFileSync(new URL('../../docs/art-reference/hearth/patient-form-03.json',import.meta.url));
 if(JSON.parse(form).gallery!==report.previous)throw Error('Wrong gallery');
 const result={actor:'Patient',revision:3,form:digest(form),...report,
  comparison:digest(html),roots:patientRoots(data.model),turns};
 writeFileSync(file,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Expected STUDY BASELINE NEW_REPORT');
 console.log(auditPatient(...process.argv.slice(2)).study);
}
