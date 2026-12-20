import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {png} from './cast-png.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {engineering,stanceServer} from './cast-stance-review.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {patientArt} from './patient-measure.mjs';
import {rounded} from './patient-skin.mjs';
import {preparePatientStance} from './patient-stance.mjs';
import {patientHead} from './patient-stance-audit.mjs';
import {patientShirt} from './patient-shirt.mjs';
import {dyeCoat} from './patient-coat-pigment.mjs';
import {garmentTopology,garmentContacts,garmentClearance,frontButtons} from './patient-shirt-audit.mjs';

const audit=name=>JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/patient-'+name+'.json',import.meta.url)));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function shirtBase(fit,portrait){
 const {model,proof}=patientHead(fit,portrait);
 const stance=audit('stance-04');
 const {vertices,triangles,areas}=fit.skin,torso=[],hands=[];
 if(!same(proof,stance.head)||digest(JSON.stringify([vertices,triangles]))!==stance.surface.geometry)
  throw Error('Changed stance or head');
 const cameras={};
 for(const [id,v] of Object.entries(fit.views)){
  cameras[id]=[v.camera[0],+v.center.toFixed(3),+v.scale.toFixed(7),+v.level.toFixed(3)];
  if(!same(cameras[id],stance.views[id].current))throw Error('Registration changed for '+id);
 }
 for(const t of triangles){
  if(t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<882))hands.push(t);
  else torso.push(t);
 }
 const blue=[torso,hands].map(faces=>rounded(trimPanel({vertices,triangles:faces,kind:'skin'},(_,y)=>1460-y)));
 for(const m of model)if(m.vertices.some(p=>p[1]<1570))blue.push({...m,kind:'skin'});
 return {blue,base:{geometry:stance.surface.geometry,head:proof.page,stance:stance.page,cameras}};
}

// Reverse the open cloth surfaces only during rendering. The reverse has
// its own normals and darker material, with no extra physical panels.
export function lining(parts){
 return parts.filter(m=>['wax','patch','collar','lapel','shadow','placket','cuff','band','calico'].includes(m.kind))
  .map(m=>({...m,name:'Inside '+m.name,kind:'lining',triangles:m.triangles.map(([a,b,c])=>[a,c,b])}));
}

function rotation({model,sheets,colors,views}){
 const w=476,h=612,scale=.72,diagnostics=[];
 let html='<h2>Turn inspection</h2><p>Fixed orthographic camera, one frame every 15°. Check the back gathers, cuff openings and lapel undersides.</p><section>';
 for(let angle=0;angle<360;angle+=15){
  const S=Math.sin(angle*Math.PI/180),C=Math.cos(angle*Math.PI/180);
  const at=([x,y,z])=>[w/2+scale*(z*S-x*C),scale*(1550-y),x*S+z*C];
  const check={angle,fabric:0,lining:0,clipped:0,exposed:0};
  const pixels=shadeConstruction(model,at,colors,w,h,S,C,(m,p,ids,xyz,z,w,h)=>{
   engineering(m,p,ids,xyz,z,w,h);
   dyeCoat(m,p,ids,xyz,z,w,h,sheets,views);
   for(let i=0;i<z.length;i++)if(z[i]){
    const part=m[ids[i]],y=xyz[3*i+1];
    if(part.kind==='skin'){
     // Exclude the open skirts, hands and throat.
     if(y>1020&&y<1340)check.exposed++;
    }else{
     check.fabric++;
     if(part.kind==='lining')check.lining++;
     if(i%w===0||i%w===w-1||i<w||i>=w*(h-1))check.clipped++;
    }
   }
  });
  const frame=png(pixels,w,h);
  diagnostics.push({...check,png:digest(frame)});
  html+='<figure><figcaption>'+angle+'°</figcaption><img style="background:#858385" alt="Coat at '+angle+
   ' degrees" src="data:image/png;base64,'+frame.toString('base64')+'"></figure>';
 }
 return {diagnostics,html:html+'</section>'};
}

export function exportPatientShirt(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh patient folder and report');
 const fit=preparePatientStance(donor),{blue,base}=shirtBase(fit,portrait);
 const parts=patientShirt(),inside=lining(parts);
 const contacts=garmentContacts(fit.skin,parts);
 if(contacts.counts.body||contacts.counts.self)throw Error('Check patient garment crossings');
 const report={actor:'patient',revision:5,base,contacts,clearance:garmentClearance(fit.skin,parts),
  buttons:frontButtons(fit.views['body-1'],parts),lining:inside.length,
  topology:Object.fromEntries(parts.map(m=>[m.name,garmentTopology(m)]))};
 report.sources={};
 for(const name of ['body','rear'])report.sources[name]=digest(readFileSync(join(patientArt,name+'.png')));
 const guide='Each painting is on the left. Compare the worn coat and patterned shirt on the blue mannequin. The open hem reveals the future trouser area. All eight cameras and the neutral stance come from study 04.';
 mkdirSync(site);
 Object.assign(report,garmentSheet({folder:patientArt,actor:'Arrivals patient',data:{...fit.data,views:fit.views},
  parts,model:[...blue,...parts,...inside],path:join(site,'index.html'),crop:[.123,.61],range:[1320,897],
  finishes:[engineering,dyeCoat],title:'Coat and shirt 05',guide,diagnostics:true,turn:params=>{
   report.swatches=Object.fromEntries(Object.entries(params.sheets.patientCoat).map(([id,m])=>[id,m.count]));
   return rotation(params);
  }}));
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}

export function servePatientShirt(site){
 return stanceServer(site,audit('shirt-05'));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [a,b,c,d]=process.argv.slice(2);
 if(a==='serve'&&b&&!c){
  const server=servePatientShirt(b);
  server.listen(9142,'127.0.0.1',()=>console.log('Patient 05',server.address()));
 }else if(d)console.log(exportPatientShirt(a,b,c,d).page);
 else throw Error('Expected DONOR PATIENT_03 NEW_SITE NEW_REPORT or serve SITE');
}
