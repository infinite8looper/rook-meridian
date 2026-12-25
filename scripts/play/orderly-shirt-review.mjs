import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {orderlyArt} from './orderly-measure.mjs';
import {prepareOrderlyStance} from './orderly-stance.mjs';
import {orderlyHead} from './orderly-stance-audit.mjs';
import {orderlyShirt} from './orderly-shirt-details.mjs';
import {dyeOrderlyShirt} from './orderly-shirt-pigment.mjs';
import {topology,contacts,gaps,fasteners,closedSeams} from './orderly-shirt-audit.mjs';

const audit=name=>JSON.parse(readFileSync(join(orderlyArt,'../orderly-'+name+'.json')));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function shirtBase(fit,portrait){
 const {model,proof}=orderlyHead(fit,portrait),stance=audit('stance-04');
 const {vertices,triangles}=fit.skin;
 const geometry=digest(JSON.stringify([vertices,triangles]));
 if(!same(proof,stance.head)||geometry!==stance.surface.geometry)throw Error('Changed orderly 04');
 const cameras={};
 for(const [id,v] of Object.entries(fit.views)){
  cameras[id]=[v.camera[0],+v.center.toFixed(3),+v.scale.toFixed(7),+v.level.toFixed(3)];
  if(!same(cameras[id],stance.views[id].current))throw Error('Changed camera '+id);
 }
 const form=[fit.skin,...model.slice(1).filter(m=>m.vertices.some(p=>p[1]<1590))];
 return {blue:form.map(m=>({...m,kind:'blue',layer:'blue'})),base:{geometry,head:proof.page,stance:stance.page,cameras}};
}

// Keep only fully opaque flat blue on the fitted form. All publication
// paths embed raster comparisons and keep the measurement mesh offline.
function blue(parts,rgba,ids,xyz,depth){
 for(let i=0;i<depth.length;i++)if(depth[i]&&parts[ids[i]].layer==='blue'){
  const k=4*i;
  rgba[k]=65;rgba[k+1]=154;rgba[k+2]=218;
 }
}
const reverse=m=>({...m,name:m.name+' inside',kind:'lining',triangles:m.triangles.map(([a,b,c])=>[a,c,b])});
export function lining(parts){
 return parts.filter(m=>['linen','rib','stand','patch','cross','burnt','track','olive','slider'].includes(m.kind)).map(reverse);
}

function rotation({model,sheets,colors,views}){
 const w=544,h=668,scale=.84,diagnostics=[];
 const showBoth=model.filter(m=>m.layer==='jacket'&&m.kind!=='lining');
 const twoSided=[...showBoth,...showBoth.map(reverse)];
 let html='<h2>Check the turn</h2><p>Each frame turns 15°. Look for gaps under the collar and cuffs, and follow the olive shoulder fabric around to the back.</p><section>';
 for(let angle=0;angle<360;angle+=15){
  const S=Math.sin(angle*Math.PI/180),C=Math.cos(angle*Math.PI/180);
  const at=([x,y,z])=>[w/2+scale*(z*S-x*C),scale*(1582-y),x*S+z*C];
  const check={angle,fabric:0,lining:0,clipped:0,exposed:0,missing:0};
  const full=shadeConstruction(twoSided,at,colors,w,h,S,C);
  const pixels=shadeConstruction(model,at,colors,w,h,S,C,(m,p,ids,xyz,depth,w,h)=>{
   blue(m,p,ids,xyz,depth);
   dyeOrderlyShirt(m,p,ids,xyz,depth,w,h,sheets,views);
   for(let i=0;i<depth.length;i++){
    if(!depth[i]){
     if(full[i*4+3])check.missing++;
     continue;
    }
    const part=m[ids[i]],y=xyz[3*i+1];
    if(part.layer==='blue'){
     if(y>977&&y<1430)check.exposed++;
    }else{
     check.fabric++;
     if(part.kind==='lining')check.lining++;
     if(i%w===0||i%w===w-1||i<w||i>=w*(h-1))check.clipped++;
    }
   }
  });
  const frame=png(pixels,w,h);
  diagnostics.push({...check,png:digest(frame)});
  html+='<figure><figcaption>'+angle+'°</figcaption><img style="background:#858385" alt="Jacket at '+angle+
   ' degrees" src="data:image/png;base64,'+frame.toString('base64')+'"></figure>';
 }
 return {diagnostics,html:html+'</section>'};
}

export function exportOrderlyShirt(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh orderly folder and report');
 const fit=prepareOrderlyStance(donor),form=shirtBase(fit,portrait);
 const parts=orderlyShirt(),inside=lining(parts);
 const report={actor:'Arrivals orderly',revision:5,base:form.base,lining:inside.length,
  joined:closedSeams(parts),topology:Object.fromEntries(parts.map(m=>[m.name,topology(m)])),
  contacts:contacts(fit.skin,parts),clearance:gaps(fit.skin,parts),hardware:fasteners(parts,fit.views)};
 const {body,self,shell}=report.contacts.counts;
 if(body||self||shell)throw Error('Check orderly garment crossings');
 report.sources={};
 for(const name of ['body','rear'])report.sources[name]=digest(readFileSync(join(orderlyArt,name+'.png')));
 const guide='Each painting is on the left. Compare the fitted uniform on the blue form. Check the collar, two cross patches, pocket trim and gathered sleeves against all eight standing views from 04.';
 mkdirSync(site);
 Object.assign(report,garmentSheet({folder:orderlyArt,actor:'Arrivals orderly',data:{...fit.data,views:fit.views},
  parts,model:[...form.blue,...parts,...inside],path:join(site,'index.html'),crop:[.098,.602],range:[1412,977],
  finishes:[blue,dyeOrderlyShirt],title:'Medical uniform 05',guide,diagnostics:true,turn:params=>{
   report.swatches=Object.fromEntries(Object.entries(params.sheets.orderlyUniform).map(([id,m])=>[id,m.count]));
   return rotation(params);
  }}));
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}

export const serveOrderlyShirt=site=>stanceServer(site,audit('shirt-05'));
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [a,b,c,d]=process.argv.slice(2);
 if(a==='serve'&&b&&!c){
  const server=serveOrderlyShirt(b);
  server.listen(9177,'127.0.0.1',()=>console.log('Orderly 05',server.address()));
 }else if(d)console.log(exportOrderlyShirt(a,b,c,d).page);
 else throw Error('Expected DONOR ORDERLY_03 NEW_SITE NEW_REPORT or serve SITE');
}
