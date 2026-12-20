import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareTobinStance} from './tobin-stance-review.mjs';
import {tobinArt} from './tobin-measure.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {tobinTailoring} from './tobin-tailoring.mjs';
import {finishTobinShirt} from './tobin-denim.mjs';

import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';
import {digest} from './reference-set.mjs';
import {stanceServer} from './cast-stance-review.mjs';


// Scan the full turn, including views without a corresponding painting.
// Evaluate the skin only between the highest cuff, side vents and
// lowest neck point. A second, two-sided pass detects missing inner
// cloth at openings where there may be no skin behind the visible gap.
export function inspectTurn({model,sheets,colors,views}){
 const frames=[],diagnostics=[];
 const shell=model[1],both={...shell,triangles:shell.triangles.concat(
  shell.triangles.map(([a,b,c])=>[a,c,b]))};
 const width=483,height=660;
 for(let yaw=0;yaw<360;yaw+=15){
  const theta=yaw*Math.PI/180,S=Math.sin(theta),C=Math.cos(theta);
  const show=([x,y,z])=>[241.5+.8*(z*S-x*C),.8*(1530-y),x*S+z*C];
  let covered=0,exposed=0;
  const rgba=shadeConstruction(model,show,colors,width,height,S,C,(m,p,ids,xyz,depth,w,h)=>{
   finishTobinShirt(m,p,ids,xyz,depth,w,h,sheets,views,true);
   for(let i=0;i<depth.length;i++){
    if(!depth[i])continue;
    if(ids[i]){covered++;continue}
    const x=xyz[3*i],y=xyz[3*i+1];
    if(y>=1370)continue;
    if(y>1096||Math.abs(x)<155&&y>836)exposed++;
   }
  });
  const guard=shadeConstruction([both],show,colors,width,height,S,C);
  let missing=0;
  for(let i=3;i<guard.length;i+=4)if(guard[i]&&!rgba[i])missing++;
  diagnostics.push({yaw,covered,exposed,missing,render:digest(rgba)});
  frames.push('<img '+(yaw?'hidden ':'')+'alt="Shirt at '+yaw+'°" src="data:image/png;base64,'+
   png(rgba,width,height).toString('base64')+'">');
 }
 const html=turnControls(frames);
 return {html,diagnostics};
}

export function turnControls(frames){
 return `<aside id="angles" style="scroll-margin-top:110px;text-align:center">
 <h2>Turn the garment</h2>
 <label style="justify-content:center">Angle <input type="range" id="turn" min="0" max="23" value="0">
 <output id="yaw">0°</output></label>
 <style>#angles img{max-width:100%;width:auto;margin:1rem auto;background:#737174}#angles img[hidden]{display:none}</style>
 ${frames.join('')}</aside><script>
 const turn=document.getElementById('turn');
 turn.oninput=()=>{
  const index=Number(turn.value);
  document.querySelectorAll('#angles img').forEach((image,i)=>image.hidden=i!==index);
  document.getElementById('yaw').textContent=index*15+'°';
 };
 turn.oninput();
 </script>`;
}

export function tobinShirtAudit({data,skin,original},path){
 const parts=tobinTailoring().map(m=>({...m,vertices:m.vertices.map(p=>p.map(x=>+x.toFixed(3)))}));
 return garmentSheet({folder:tobinArt,actor:'Tobin',data,parts,model:[skin,...parts],path,crop:[.124,.59],
  turn:inspectTurn,range:[1385,1089],diagnostics:true,sources:['body','rear','face'],compare:original,
  finishes:[finishTobinShirt],title:'Indigo work shirt · 05',
  guide:'Painting on the left, cut and sewn shirt on the right. Check the turned collar, shoulder slope, rolled cuffs and back hem. Blue marks the fixed standing form. The apron, tools and trousers will be fitted separately. Buttons and pockets under the bib are inferred. <a href="#angles">Turn the garment</a>.'});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,json,page]=process.argv.slice(2);
 if(donor==='serve'){
  const proof=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/tobin-shirt-05.json',import.meta.url)));
  stanceServer(json,proof).listen(9121,'127.0.0.1',()=>console.log('Tobin 05 on 9121'));
 }else if(!json||existsSync(json)||page&&existsSync(page))throw Error('Expected DONOR NEW_REPORT [NEW_HTML]');
 else writeFileSync(json,JSON.stringify(tobinShirtAudit(prepareTobinStance(donor),page),null,2)+'\n',{flag:'wx'});
}
