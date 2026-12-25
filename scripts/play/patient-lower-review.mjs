import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {engineering,stanceServer} from './cast-stance-review.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {project} from './reference-tailor.mjs';
import {patientArt} from './patient-measure.mjs';
import {preparePatientStance,limits} from './patient-stance.mjs';
import {patientShirt} from './patient-shirt.mjs';
import {lining,shirtBase} from './patient-shirt-review.mjs';
import {patientLower,lowerLining} from './patient-lower.mjs';
import {lowerAudit} from './patient-lower-audit.mjs';
import {dyeLower} from './patient-lower-pigment.mjs';

const audit=name=>JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/patient-'+name+'.json',import.meta.url)));
const round=x=>+x.toFixed(3);

export function feetAt(views,parts){
 const boots=parts.filter(m=>m.layer==='boots');
 const feet=[1,-1].map(s=>boots.filter(m=>s*m.vertices[0][0]>0).flatMap(m=>m.vertices));
 const bounds=feet.map(pts=>({
  mm:[0,1,2].map(i=>[Math.min(...pts.map(p=>p[i])),Math.max(...pts.map(p=>p[i]))]),
  heel:pts.filter(([,y,z])=>y===0&&z< -60).length,
  forefoot:pts.filter(([,y,z])=>y===0&&z>20).length
 }));
 const rows={};
 for(const [i,[id,v]] of Object.entries(views).entries()){
  const painted=limits[i][1],axis=round(project(v,[0,0,0])[1]);
  const soles=feet.map(pts=>round(Math.max(...pts.map(p=>project(v,p)[1]))));
  rows[id]={painted,axis,soles,difference:round(Math.max(...soles)-painted)};
 }
 return {bounds,rows};
}
function figure(title,frame){
 return '<figure><figcaption>'+title+'</figcaption><img style="background:#858385" alt="'+title+
  '" src="data:image/png;base64,'+frame.toString('base64')+'"></figure>';
}
function rotation({model,sheets,colors,views},report){
 const diagnostics=[],faces=model.filter(m=>m.kind!=='reverse');
 let html='<h2>Turn inspection</h2><p>Every 15° in one standing frame. Blue marks the hands.</p><section>';
 const w=418,h=736,scale=.642;
 const paint=(...args)=>{
  engineering(...args);
  dyeLower(...args,sheets,views);
 };
 for(let angle=0;angle<360;angle+=15){
  const S=Math.sin(angle*Math.PI/180),C=Math.cos(angle*Math.PI/180);
  const at=([x,y,z])=>[w/2+scale*(z*S-x*C),scale*(1113-y),x*S+z*C];
  const check={angle,fabric:0,reverse:0,extraCoverage:0,clipped:0,exposed:0};
  const single=shadeConstruction(faces,at,colors,w,h,S,C);
  const pixels=shadeConstruction(model,at,colors,w,h,S,C,(m,p,ids,xyz,z,w,h)=>{
   paint(m,p,ids,xyz,z,w,h);
   for(let i=0;i<z.length;i++)if(z[i]){
    const part=m[ids[i]];
    if(ids[i]===0&&xyz[3*i+1]<1015)check.exposed++;
    if(part.layer!=='boots'&&part.layer!=='trousers')continue;
    check.fabric++;
    if(part.kind==='reverse')check.reverse++;
    if(!single[4*i+3])check.extraCoverage++;
    if(i%w===0||i%w===w-1||i<w||i>=w*(h-1))check.clipped++;
   }
  });
  const frame=png(pixels,w,h);
  diagnostics.push({...check,png:digest(frame)});
  html+=figure(angle+'°',frame);
 }
 html+='</section><h2>Boot construction</h2><p>Inspect the tongue under the hem, the heel block and the tread blocks. The final view looks up from the floor.</p><section>';
 const footwear=model.filter(m=>['boots','trousers'].includes(m.layer));
 report.details=[];
 for(const angle of [0,45,90,180,270,'floor']){
  const bottom=angle==='floor',a=bottom?0:angle*Math.PI/180;
  const S=Math.sin(a),C=Math.cos(a),w=bottom?873:976,h=bottom?604:450;
  const at=([x,y,z])=>bottom?[w/2-2*x,h/2-2*z,-y]:[w/2+2*(z*S-x*C),2*(204-y),x*S+z*C];
  const pixels=shadeConstruction(bottom?footwear.filter(m=>m.layer==='boots'):footwear,at,colors,w,h,S,C,(...args)=>dyeLower(...args,sheets,views));
  const frame=png(pixels,w,h);
  for(let y=0;y<h;y++)for(const x of [0,w-1])if(pixels[4*(w*y+x)+3])
   throw Error('Boot detail clipped at '+angle);
  report.details.push({angle,png:digest(frame)});
  html+=figure(bottom?'Under the soles':'Boots at '+angle+'°',frame);
 }
 return {html:html+'</section>',diagnostics};
}

export function exportPatientLower(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh patient folder and report');
 const fit=preparePatientStance(donor),{blue,base}=shirtBase(fit,portrait);
 const upper=patientShirt(),prior=audit('shirt-05');
 if(digest(JSON.stringify(upper))!==prior.mesh||JSON.stringify(base)!==JSON.stringify(prior.base))
  throw Error('Changed patient 05 geometry or cameras');
 for(const [source,hash] of Object.entries(prior.sources))
  if(digest(readFileSync(join(patientArt,source+'.png')))!==hash)throw Error('Changed '+source+' painting');
 const parts=patientLower(),reverse=lowerLining(parts);
 const report={actor:'patient',revision:6,base,upper:prior.mesh,sources:prior.sources,
  feet:feetAt(fit.views,parts),...lowerAudit(fit.skin,upper,parts)};
 const {body,self,between,upper:contact}=report.counts;
 if(body||self||between||contact)throw Error('Check lower crossings');
 // This crop stops below the neck, but shirtBase still verifies the full
 // portrait, including the 1460 mm neck cut, before reducing the workload.
 const coat=[...upper,...lining(upper)].filter(m=>m.vertices.some(p=>p[1]<1160));
 const guide='The painting is on the left. Compare the rear pockets, frayed left knee, folded hems and boot stance. The blue hands follow study 04. The coat and shirt are fixed at 05.';
 mkdirSync(site);
 Object.assign(report,garmentSheet({folder:patientArt,actor:'Arrivals patient',data:{...fit.data,views:fit.views},
  parts,model:[...blue.slice(0,2),...coat,...parts,...reverse],path:join(site,'index.html'),crop:[.377,.99],range:[673,47],
  finishes:[engineering,dyeLower],title:'Trousers and boots 06',guide,diagnostics:true,turn:params=>{
   report.swatches=Object.fromEntries(Object.entries(params.sheets.patientLower).map(([id,m])=>[id,m.count]));
   return rotation(params,report);
  }}));
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
export function servePatientLower(site){return stanceServer(site,audit('lower-06'))}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [a,b,c,d]=process.argv.slice(2);
 if(a==='serve'&&b&&!c){
  const server=servePatientLower(b);
  server.listen(9145,'127.0.0.1',()=>console.log('Patient 06',server.address()));
 }else if(d)console.log(exportPatientLower(a,b,c,d).page);
 else throw Error('Expected DONOR PATIENT_03 NEW_SITE NEW_REPORT or serve SITE');
}
