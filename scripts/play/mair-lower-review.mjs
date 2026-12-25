// Mair Bell 06, registered paintings and the unchanged engineering form.
// No camera, boot or sole is moved to compensate for floor disagreement.
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mairArt} from './mair-measure.mjs';
import {prepareMairStance} from './mair-stance-review.mjs';
import {mairDressed,mairBlue} from './mair-shirt-review.mjs';
import {mairCoatFinish} from './mair-coat-pigment.mjs';
import {mairLower} from './mair-lower.mjs';
import {mairLowerFinish} from './mair-lower-pigment.mjs';
import {mairLowerAudit,mairFloor} from './mair-lower-audit.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {project} from './reference-tailor.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';
import {digest} from './reference-set.mjs';

const saved=id=>JSON.parse(readFileSync(join(mairArt,'../mair-'+id+'.json')));
const finishes=[mairCoatFinish,mairLowerFinish,mairBlue];

export function prepareMairLower(donor,portrait,stance,shirt){
 const fit=prepareMairStance(donor);
 const prior=saved('shirt-05'),upper=mairDressed(fit,portrait,stance);
 if(digest(readFileSync(join(shirt,'index.html')))!==prior.page||
    digest(JSON.stringify(upper.parts))!==prior.mesh||
    JSON.stringify(upper.inputs)!==JSON.stringify(prior.inputs))
  throw Error('Expected the frozen Mair 03, 04 and 05 references');
 return {...upper,coat:upper.parts,parts:mairLower(fit.skin),
  inputs:{...upper.inputs,shirt:prior.page,coat:prior.mesh}};
}

// Keep identical vertex positions. Remove faces above the inspected
// region and distinguish the bare hands from a leak in the trousers.
function inspectModel({skin,coat,parts}){
 const hands=[],body=[];
 for(const t of skin.triangles)if(t.some(i=>skin.vertices[i][1]<960))
  (t.every(i=>skin.areas[i].endsWith('arm'))?hands:body).push(t);
 const model=[body,hands].map(triangles=>({kind:'form',vertices:skin.vertices,triangles}));
 for(const m of coat){
  const triangles=m.triangles.filter(t=>t.some(i=>m.vertices[i][1]<960));
  if(triangles.length)model.push({...m,triangles});
 }
 return [...model,...parts];
}

const image=(data,w,h,label)=>'<img alt="'+label+'" src="data:image/png;base64,'+png(data,w,h).toString('base64')+'">';
function inspect(floor){
 return ({model,sheets,colors,views})=>{
  const diagnostics=[],tiles=[],details=[],footPairs=[];
  const boots=model.filter(m=>m.kind.startsWith('boot'));
  function render(meshes,show,W,H,S,C,check){
   return shadeConstruction(meshes,show,colors,W,H,S,C,(m,p,ids,xyz,d,w,h)=>{
    for(const fn of finishes)fn(m,p,ids,xyz,d,w,h,sheets,views,true,S,C);
    if(!check)return;
    for(let i=0;i<ids.length;i++)if(d[i]){
     const part=m[ids[i]];
     if(ids[i]===0&&xyz[3*i+1]<862)check.exposed++;
     if(part.layer!=='lower')continue;
     if(part.kind.startsWith('boot'))check.boot++;
     else check.pants++;
     if(i%w===0||i%w===w-1||i<w||i>=w*(h-1))check.clipped++;
    }
   });
  }
  function tile(label,rgba,w,h){
   return '<details><summary>'+label+image(rgba,w,h,label)+'</summary></details>';
  }
  // Extend the image window downward without altering the native
  // principal point, projection or zoom. Leave the extra art rows empty.
  for(const [id,rows] of Object.entries(floor)){
   const v=views[id],S=v.sin,C=v.cos;
   const y0=Math.floor(v.height*.868),w=v.width,h=v.height-y0+10;
   const source=sheets[id.split('-')[0]],art=Buffer.alloc(4*w*h);
   for(let y=y0;y<v.height;y++){
    const k=4*(v.cell[0]+(v.cell[1]+y)*source.w);
    source.pixels.copy(art,(y-y0)*w*4,k,k+4*w);
   }
   const show=p=>{
    const [x,y]=project(v,p);
    return [x*2,(y-y0)*2,p[0]*S+p[2]*C];
   };
   const rgba=render(model,show,w*2,h*2,S,C);
   rows.detail=digest(rgba);
   footPairs.push('<figure><figcaption>'+id+' · near sole '+rows.offsetPx.toFixed(1)+' px low</figcaption><div>'+
    image(art,w,h,'Painted boots '+id)+image(rgba,w*2,h*2,'Registered boots '+id)+'</div></figure>');
  }
  for(let yaw=0;yaw<360;yaw+=15){
   const S=Math.sin(yaw*Math.PI/180),C=Math.cos(yaw*Math.PI/180),w=558,h=758;
   const show=([x,y,z])=>[w/2+.807*(z*S-x*C),.807*(914-y),x*S+z*C];
   const check={yaw,exposed:0,boot:0,pants:0,clipped:0};
   const rgba=render(model,show,w,h,S,C,check);
   if(check.exposed||check.clipped||!check.boot||!check.pants)throw Error('Incomplete cover at '+JSON.stringify(check));
   diagnostics.push({...check,render:digest(rgba)});
   tiles.push(tile(yaw+'°',rgba,w,h));
  }
  for(const [label,yaw,pitch,aim,scale] of [
   ['Lacing and turned cuffs',9,13,[0,106,44],1.56],
   ['Right quarter and toe',90,0,[150,105,36],2.63],
   ['Left heel and stack',-139,4,[-150,101,6],2.53],
   ['Tread from below',0,-90,[0,0,42],1.65]
  ]){
   const S=Math.sin(yaw*Math.PI/180),C=Math.cos(yaw*Math.PI/180);
   const B=Math.sin(pitch*Math.PI/180),F=Math.cos(pitch*Math.PI/180);
   const show=p=>{
    const [x,y,z]=p.map((v,i)=>v-aim[i]),d=x*S+z*C;
    return [400+scale*(z*S-x*C),290+scale*(d*B-y*F),d*F+y*B];
   };
   // Isolate the featured side in the quarter and heel details.
   const side=aim[0]===0?0:Math.sign(aim[0]);
   const detail=side?model.filter(m=>m.layer==='lower').map(m=>({...m,triangles:m.triangles.filter(t=>
    t.every(i=>side*m.vertices[i][0]>0))})).filter(m=>m.triangles.length):pitch===-90?boots:model;
   const rgba=render(detail,show,800,580,S,C);
   details.push(tile(label,rgba,800,580));
  }
  const style='<style>.wheel{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:1rem}.wheel details{background:#202c39;padding:9px}.wheel details[open]{grid-column:1/-1}.wheel summary{cursor:zoom-in}.wheel img{display:block;width:100%;max-width:800px;margin:auto;background:#817f81}.wheel details[open] summary{cursor:zoom-out}</style>';
  const html=style+'<h2>Heel and sole registration</h2><p>Ten empty rows extend each painting at the foot. The camera and scale stay fixed. The near sole projects below the painted floor, although both heels and both forefeet rest at zero millimetres.</p><section>'+footPairs.join('')+
   '</section><h2>Boot details</h2><p>Open a view to inspect the eyelets and crossed laces. The side profiles show the tread edges. The underside pattern is inferred.</p><div class="wheel">'+details.join('')+
   '</div><h2>Standing turns</h2><p>Check how the cuffs meet the boots and how the legs sit between the split apron panels. The hands remain blue.</p><div class="wheel">'+tiles.join('')+'</div>';
  return {html,diagnostics};
 };
}

export function exportMairLower(donor,portrait,stance,shirt,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a new study folder and report');
 const fit=prepareMairLower(donor,portrait,stance,shirt);
 const {skin,coat,parts,inputs,data}=fit;
 const clearance=mairLowerAudit(skin,coat,parts),floor=mairFloor(data.views,parts);
 if(Object.values(clearance.hits).some(Boolean)||clearance.degenerate||clearance.bottom!==0||
   clearance.openings.length!==3||clearance.boots.some(b=>b.openings.length!==1||!b.collar||!b.heel||!b.ball))
  throw Error('Mair 06 fit '+JSON.stringify(clearance));
 mkdirSync(site);
 const report=garmentSheet({
  folder:mairArt,actor:'Mair Bell',data,parts,model:inspectModel(fit),path:join(site,'index.html'),
  crop:[.545,1],range:[610,46],diagnostics:true,sources:['body','rear','face'],
  finishes,turn:inspect(floor),title:'Work trousers and lace-up boots · 06',
  guide:'Painting on the left, frozen 04 stance and 05 apron on the right. Compare the leg folds and rolled cuffs. A few near soles reach past the bottom edge of the painting. See the uncropped views below.'
 });
 const audit={actor:'Mair Bell',revision:6,inputs,clearance,floor,...report};
 writeFileSync(file,JSON.stringify(audit,null,2)+'\n',{flag:'wx'});
 return audit;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const args=process.argv.slice(2);
 if(args[0]==='serve'&&args.length===2)
  stanceServer(args[1],saved('lower-06')).listen(9161,'127.0.0.1',()=>console.log('Mair Bell 06 on 9161'));
 else if(args.length===6)console.log(exportMairLower(...args).page);
 else throw Error('Expected DONOR MAIR_03 MAIR_04 MAIR_05 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
