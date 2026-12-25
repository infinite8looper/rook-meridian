import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareTobinStance} from './tobin-stance-review.mjs';
import {tobinArt} from './tobin-measure.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {tobinTailoring} from './tobin-tailoring.mjs';
import {finishTobinShirt} from './tobin-denim.mjs';
import {tobinLegwear} from './tobin-lower-details.mjs';
import {tobinBoots} from './tobin-boots.mjs';
import {finishTobinLower} from './tobin-lower-pigment.mjs';
import {turnControls} from './tobin-shirt-audit.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';
import {digest} from './reference-set.mjs';
import {stanceServer} from './cast-stance-review.mjs';

export const roundedParts=parts=>parts.map(m=>({...m,vertices:m.vertices.map(p=>p.map(x=>+x.toFixed(3)))}));
export function tobinLower(){
 const trousers=roundedParts(tobinLegwear()),boots=roundedParts(tobinBoots());
 return {trousers,boots,parts:[...trousers,...boots]};
}

function turn({model,sheets,colors,views}){
 const frames=[],diagnostics=[];
 const width=464,height=766;
 const back=model.filter(m=>m.layer==='lower').map(m=>({...m,triangles:m.triangles.map(([a,b,c])=>[a,c,b])}));
 for(let yaw=0;yaw<360;yaw+=15){
  const theta=yaw*Math.PI/180,S=Math.sin(theta),C=Math.cos(theta);
  const show=([x,y,z])=>[232+.8*(z*S-x*C),.8*(940-y),x*S+z*C];
  let covered=0,exposed=0,missing=0;
  const rgba=shadeConstruction(model,show,colors,width,height,S,C,(m,p,ids,xyz,depth,w,h)=>{
   finishTobinShirt(m,p,ids,xyz,depth,w,h,sheets,views,true);
   finishTobinLower(m,p,ids,xyz,depth,w,h,sheets,views,true);
   for(let i=0;i<depth.length;i++){
    if(!depth[i])continue;
    if(m[ids[i]].layer==='lower')covered++;
    // Hold out only the hands. Test the actual leg and boot region,
    // including the ground, with a second pass for missing undersides.
    if(!ids[i]&&xyz[3*i+1]<701&&Math.abs(xyz[3*i])<194)exposed++;
   }
  });
  const guard=shadeConstruction(back,show,colors,width,height,S,C);
  for(let i=3;i<guard.length;i+=4)if(guard[i]&&!rgba[i])missing++;
  diagnostics.push({yaw,covered,exposed,missing,render:digest(rgba)});
  frames.push('<img '+(yaw?'hidden ':'')+'alt="Trousers and boots at '+yaw+'°" src="data:image/png;base64,'+
   png(rgba,width,height).toString('base64')+'">');
 }
 return {html:turnControls(frames),diagnostics};
}

export function tobinLowerAudit({data,skin,original},path){
 const {parts}=tobinLower(),shirt=roundedParts(tobinTailoring());
 const body={...skin,triangles:skin.triangles.filter(t=>t.some(i=>skin.vertices[i][1]<1080))};
 const visible=shirt.filter(m=>m.vertices.some(p=>p[1]<1080));
 return garmentSheet({folder:tobinArt,actor:'Tobin',data,parts,model:[body,...visible,...parts],path,crop:[.44,.996],
  turn,range:[652,30],diagnostics:true,sources:['body','rear','face'],compare:original,
  finishes:[finishTobinShirt,finishTobinLower],title:'Trousers and work boots · 06',
  guide:'Check the knees, rolled hems, heels and position of the toes in both profiles. The painting on the left includes the apron. On the right the trousers sit under the shirt, with the hands still in blue. The apron and its tools come next. <a href="#angles">Turn the garment</a>.'});
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,json,page]=process.argv.slice(2);
 if(donor==='serve'){
  const proof=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/tobin-lower-06.json',import.meta.url)));
  stanceServer(json,proof).listen(9124,'127.0.0.1',()=>console.log('Tobin 06 on 9124'));
 }else if(!json||existsSync(json)||page&&existsSync(page))throw Error('Expected DONOR NEW_REPORT [NEW_HTML]');
 else writeFileSync(json,JSON.stringify(tobinLowerAudit(prepareTobinStance(donor),page),null,2)+'\n',{flag:'wx'});
}
