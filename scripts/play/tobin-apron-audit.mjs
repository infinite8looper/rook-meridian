import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tobinArt} from './tobin-measure.mjs';
import {prepareTobinStance} from './tobin-stance-review.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {tobinTailoring} from './tobin-tailoring.mjs';
import {finishTobinShirt} from './tobin-denim.mjs';
import {tobinLegwear} from './tobin-lower-details.mjs';
import {roundedParts} from './tobin-lower-audit.mjs';
import {finishTobinLower} from './tobin-lower-pigment.mjs';
import {turnControls} from './tobin-shirt-audit.mjs';
import {tobinGear} from './tobin-apron-details.mjs';
import {finishTobinLeather} from './tobin-leather.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';
import {digest} from './reference-set.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {project} from './reference-tailor.mjs';

const finishes=[finishTobinShirt,finishTobinLower,finishTobinLeather];
const round=x=>+x.toFixed(3);
const centre=vertices=>[0,1,2].map(k=>{
 const values=vertices.map(p=>p[k]);
 return (Math.min(...values)+Math.max(...values))*.5;
});

// Cell-local observations made before tailoring. Use actual fastener
// bounds and the upper loop of the tool, not a point on the pocket.
export function apronMarks(parts,views){
 const marks=[
  ['body-1','Right buckle',193,173],['body-1','Left buckle',273,173],
  ['body-1','Calipers • spring bow',261,212],['body-1','Central rivet',232,317],
  ['body-4','Cross keeper',169,202],['body-4','Bow knot wrap',169,300],
  ['rear-1','Cross keeper',214,374],['rear-1','Bow knot wrap',220,551],
  ['rear-1','Right waist rivet',285,540],['rear-1','Left waist rivet',175,540]
 ];
 return marks.map(([id,name,u,v])=>{
  let {vertices}=parts.find(m=>m.name===name);
  if(name.startsWith('Calipers'))vertices=vertices.filter(p=>p[1]>1216);
  const point=centre(vertices),[x,y]=project(views[id],point);
  return {id,name,observed:[u,v],point:point.map(round),projected:[x,y].map(round),error:round(Math.hypot(x-u,y-v))};
 });
}

function turn({model,sheets,colors,views}){
 const frames=[],diagnostics=[],width=448,height=820;
 const back=model.filter(m=>m.layer==='apron').map(m=>({...m,triangles:m.triangles.map(([a,b,c])=>[a,c,b])}));
 for(let yaw=0;yaw<360;yaw+=15){
  const theta=yaw*Math.PI/180,S=Math.sin(theta),C=Math.cos(theta);
  const show=([x,y,z])=>[width/2+.78*(z*S-x*C),.78*(1525-y),x*S+z*C];
  let covered=0,missing=0;
  const rgba=shadeConstruction(model,show,colors,width,height,S,C,(m,p,ids,xyz,depth,w,h)=>{
   for(const fn of finishes)fn(m,p,ids,xyz,depth,w,h,sheets,views,true);
   for(let i=0;i<depth.length;i++)if(depth[i]&&m[ids[i]].layer==='apron')covered++;
  });
  const guard=shadeConstruction(back,show,colors,width,height,S,C);
  for(let i=3;i<guard.length;i+=4)if(guard[i]&&!rgba[i])missing++;
  diagnostics.push({yaw,covered,missing,render:digest(rgba)});
  frames.push('<img '+(yaw?'hidden ':'')+'alt="Apron at '+yaw+'°" src="data:image/png;base64,'+
   png(rgba,width,height).toString('base64')+'">');
 }
 return {html:turnControls(frames),diagnostics};
}

export function tobinApronAudit({data,skin,original},path){
 const parts=roundedParts(tobinGear()),shirt=roundedParts(tobinTailoring()),legs=roundedParts(tobinLegwear());
 const result=garmentSheet({folder:tobinArt,actor:'Tobin',data,parts,model:[skin,...shirt,...legs,...parts],path,
  crop:[.117,.726],turn,range:[1290,520],diagnostics:true,sources:['body','rear','face'],compare:original,
  finishes,title:'Shipwright’s apron · 07',
  guide:'Compare the buckles, calipers and pocket openings in front, then the brace crossing and tied bow behind. Blue shows exposed areas of the fixed form. Use Enlarge to inspect the edge stitching. <a href="#angles">Turn the apron</a>.'});
 return {...result,marks:apronMarks(parts,data.views)};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,json,page]=process.argv.slice(2);
 if(donor==='serve'){
  const proof=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/tobin-apron-07.json',import.meta.url)));
  stanceServer(json,proof).listen(9127,'127.0.0.1',()=>console.log('Tobin 07 on 9127'));
 }else if(!json||existsSync(json)||page&&existsSync(page))throw Error('Expected DONOR NEW_REPORT [NEW_HTML]');
 else writeFileSync(json,JSON.stringify(tobinApronAudit(prepareTobinStance(donor),page),null,2)+'\n',{flag:'wx'});
}
