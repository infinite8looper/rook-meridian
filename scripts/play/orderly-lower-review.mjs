import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {project} from './reference-tailor.mjs';
import {orderlyArt} from './orderly-measure.mjs';
import {prepareOrderlyStance,landmarks} from './orderly-stance.mjs';
import {orderlyShirt} from './orderly-shirt-details.mjs';
import {lining,shirtBase} from './orderly-shirt-review.mjs';
import {orderlyLower,lowerLining} from './orderly-lower-details.mjs';
import {dyeOrderlyShirt} from './orderly-shirt-pigment.mjs';
import {lowerAudit} from './orderly-lower-audit.mjs';
import {dyeOrderlyLower} from './orderly-lower-pigment.mjs';

const audit=name=>JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/orderly-'+name+'.json',import.meta.url)));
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
 for(const [id,v] of Object.entries(views)){
  const painted=landmarks[id].slice(2,4),axis=round(project(v,[0,0,0])[1]);
  const soles=feet.map(pts=>round(Math.max(...pts.map(p=>project(v,p)[1]))));
  const differences=painted.map((mark,j)=>mark==null?null:round(soles[j]-mark));
  rows[id]={painted,axis,soles,differences};
 }
 return {bounds,rows};
}
function figure(title,frame){
 return '<figure><figcaption>'+title+'</figcaption><img style="background:#858385" alt="'+title+
  '" src="data:image/png;base64,'+frame.toString('base64')+'"></figure>';
}
function rotation({model,sheets,colors,views},report){
 const diagnostics=[],faces=model.filter(m=>m.kind!=='reverse');
 let html='<h2>Turn inspection</h2><p>The camera stays level throughout the 24 turns. Blue marks the hands.</p><section>';
 const w=418,h=736,scale=.654;
 const paint=(...args)=>{
  dyeOrderlyShirt(...args,sheets,views);
  dyeOrderlyLower(...args,sheets,views);
 };
 for(let angle=0;angle<360;angle+=15){
  const S=Math.sin(angle*Math.PI/180),C=Math.cos(angle*Math.PI/180);
  const at=([x,y,z])=>[w/2+scale*(z*S-x*C),scale*(1091-y),x*S+z*C];
  const check={angle,fabric:0,reverse:0,extraCoverage:0,clipped:0,exposed:0};
  const single=shadeConstruction(faces,at,colors,w,h,S,C);
  const pixels=shadeConstruction(model,at,colors,w,h,S,C,(m,p,ids,xyz,z,w,h)=>{
   paint(m,p,ids,xyz,z,w,h);
   for(let i=0;i<z.length;i++)if(z[i]){
    const part=m[ids[i]];
    if(ids[i]===0&&xyz[3*i+1]<1020)check.exposed++;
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
  const S=Math.sin(a),C=Math.cos(a),w=bottom?1012:1152,h=bottom?636:525;
  const at=([x,y,z])=>bottom?[w/2-2*x,h/2-2*z,-y]:[w/2+2*(z*S-x*C),2*(245-y),x*S+z*C];
  const pixels=shadeConstruction(bottom?footwear.filter(m=>m.layer==='boots'):footwear,at,colors,w,h,S,C,(...args)=>dyeOrderlyLower(...args,sheets,views));
  const frame=png(pixels,w,h);
  for(let y=0;y<h;y++)for(const x of [0,w-1])if(pixels[4*(w*y+x)+3])
   throw Error('Boot detail clipped at '+angle);
  report.details.push({angle,png:digest(frame)});
  html+=figure(bottom?'Under the soles':'Boots at '+angle+'°',frame);
 }
 return {html:html+'</section>',diagnostics};
}

export function exportOrderlyLower(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh orderly folder and report');
 const fit=prepareOrderlyStance(donor),{blue,base}=shirtBase(fit,portrait);
 const upper=orderlyShirt(),prior=audit('shirt-05');
 if(digest(JSON.stringify(upper))!==prior.mesh||JSON.stringify(base)!==JSON.stringify(prior.base))
  throw Error('Changed orderly 05 geometry or cameras');
 for(const [source,hash] of Object.entries(prior.sources))
  if(digest(readFileSync(join(orderlyArt,source+'.png')))!==hash)throw Error('Changed '+source+' painting');
 const parts=orderlyLower(),reverse=lowerLining(parts);
 const report={actor:'Arrivals orderly',revision:6,base,upper:prior.mesh,sources:prior.sources,
  feet:feetAt(fit.views,parts),...lowerAudit(fit.skin,upper,parts)};
 const {body:exposure,self,between,upper:contact}=report.counts;
 if(exposure||self||between||contact)throw Error('Check lower crossings');
 // This crop stops below the neck, but shirtBase still verifies the full
 // portrait, including the 1478 mm neck cut, before reducing the workload.
 const body=blue[0],hands=[],torso=[];
 for(const tri of body.triangles){
  const arm=tri.every(i=>body.areas[i].endsWith('arm'));
  (arm?hands:torso).push(tri);
 }
 const form=[torso,hands].map(triangles=>({...body,triangles}));
 const coat=[...upper,...lining(upper)].filter(m=>m.vertices.some(p=>p[1]<1160));
 const guide='The painting is on the left. Check both cargo flaps, the knee panels, hems and boot soles. The hands stay blue for this check. The eight cameras and stance follow 04 and the medical uniform is fixed at 05.';
 mkdirSync(site);
 Object.assign(report,garmentSheet({folder:orderlyArt,actor:'Arrivals orderly',data:{...fit.data,views:fit.views},
  parts,model:[...form,...coat,...parts,...reverse],path:join(site,'index.html'),crop:[.407,1],range:[695,46],
  finishes:[dyeOrderlyShirt,dyeOrderlyLower],title:'Trousers and boots 06',guide,diagnostics:true,turn:params=>{
   report.swatches=Object.fromEntries(Object.entries(params.sheets.orderlyLower).map(([id,m])=>[id,m.count]));
   return rotation(params,report);
  }}));
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
export function serveOrderlyLower(site){return stanceServer(site,audit('lower-06'))}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [a,b,c,d]=process.argv.slice(2);
 if(a==='serve'&&b&&!c){
  const server=serveOrderlyLower(b);
  server.listen(9180,'127.0.0.1',()=>console.log('Orderly 06',server.address()));
 }else if(d)console.log(exportOrderlyLower(a,b,c,d).page);
 else throw Error('Expected DONOR ORDERLY_03 NEW_SITE NEW_REPORT or serve SITE');
}
