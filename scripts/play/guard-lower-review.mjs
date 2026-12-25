// Station guard 06, registered paintings and the unchanged engineering form.
// No camera, boot or sole is moved to compensate for floor disagreement.
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {guardArt} from './guard-measure.mjs';
import {prepareGuardStance} from './guard-stance-review.mjs';
import {guardDressed} from './guard-shirt-review.mjs';
import {guardUniformFinish} from './guard-shirt-pigment.mjs';
import {guardTrousers} from './guard-lower.mjs';
import {guardPockets} from './guard-lower-details.mjs';
import {guardBoots} from './guard-boots.mjs';
import {guardLowerFinish} from './guard-lower-pigment.mjs';
import {guardLowerAudit,guardFloor} from './guard-lower-audit.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {project} from './reference-tailor.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';
import {digest} from './reference-set.mjs';

const saved=id=>JSON.parse(readFileSync(join(guardArt,'../guard-'+id+'.json')));
const finishes=[guardUniformFinish,guardLowerFinish,(m,p,ids,xyz,depth)=>{
 for(let i=0;i<ids.length;i++)if(depth[i]&&m[ids[i]].kind==='form'){
  const k=i*4;p[k]*=.53;p[k+1]*=1.31;p[k+2]*=1.77;
 }
}];

export function guardLower(){
 const legs=guardTrousers();
 return [legs,...guardPockets(legs),...guardBoots()];
}

export function prepareGuardLower(donor,portrait,stance,shirt){
 const fit=prepareGuardStance(donor);
 const prior=saved('shirt-05'),upper=guardDressed(fit,portrait,stance);
 if(digest(readFileSync(join(shirt,'index.html')))!==prior.page||
    digest(JSON.stringify(upper.parts))!==prior.mesh||
    JSON.stringify(upper.inputs)!==JSON.stringify(prior.inputs))
  throw Error('Expected the frozen Guard 03, 04 and 05 references');
 return {...upper,coat:upper.parts,parts:guardLower(),
  inputs:{...upper.inputs,shirt:prior.page,coat:prior.mesh}};
}

// Keep identical vertex positions. Remove faces above the inspected
// region and distinguish the bare hands from a leak in the trousers.
function inspectModel({skin,coat,parts}){
 const hands=[],body=[];
 for(const t of skin.triangles)if(t.some(i=>skin.vertices[i][1]<1144))
  (t.every(i=>skin.areas[i].endsWith('arm'))?hands:body).push(t);
 const model=[body,hands].map(triangles=>({kind:'form',vertices:skin.vertices,triangles}));
 for(const m of coat){
  const triangles=m.triangles.filter(t=>t.some(i=>m.vertices[i][1]<1144));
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
     if(ids[i]===0&&xyz[3*i+1]<1050)check.exposed++;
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
   const y0=Math.floor(v.height*.813),w=v.width,h=v.height-y0+10;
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
   footPairs.push('<figure><figcaption>'+id+' · near sole '+rows.offsetPx.toFixed(1)+' px (positive is lower)</figcaption><div>'+
    image(art,w,h,'Painted boots '+id)+image(rgba,w*2,h*2,'Registered boots '+id)+'</div></figure>');
  }
  const reverse=model.filter(m=>m.layer==='lower'&&!m.inner).map(m=>({...m,triangles:m.triangles.map(([a,b,c])=>[a,c,b])}));
  for(let yaw=0;yaw<360;yaw+=15){
   const S=Math.sin(yaw*Math.PI/180),C=Math.cos(yaw*Math.PI/180),w=552,h=930;
   const show=([x,y,z])=>[w/2+.837*(z*S-x*C),.837*(1088-y),x*S+z*C];
   const check={yaw,exposed:0,boot:0,pants:0,clipped:0,missing:0,gaps:0};
   const rgba=render(model,show,w,h,S,C,check);
   const inside=shadeConstruction(reverse,show,colors,w,h,S,C);
   for(let i=0;i<w*h;i++)if(!rgba[4*i+3]){
    if(inside[4*i+3])check.missing++;
    if(i>=w*20&&i<w*258&&Math.abs(i%w-w/2)<74)check.gaps++;
   }
   if(check.exposed||check.clipped||check.gaps||check.missing||!check.boot||!check.pants)throw Error('Incomplete cover at '+JSON.stringify(check));
   diagnostics.push({...check,render:digest(rgba)});
   tiles.push(tile(yaw+'°',rgba,w,h));
  }
  for(const [label,yaw,pitch,aim,scale] of [
   ['Cargo flaps and fly',-17,1,[0,796,107],1.38],
   ['Right cargo pocket',75,0,[0,729,8],1.71],
   ['Rear pocket welts',168,0,[0,899,-117],1.57],
   ['Reinforced knees',0,0,[0,473,0],1.55],
   ['Lacing and gathered cuffs',9,13,[0,106,44],1.46],
   ['Right quarter and toe',90,0,[150,105,36],2.41],
   ['Left heel and stack',-139,4,[-150,101,6],2.11],
   ['Tread from below',0,-90,[0,0,42],1.44]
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
  const html=style+'<h2>Heel and sole registration</h2><p>Ten empty rows extend each painting at the foot. The camera and scale stay fixed. Both heels and both forefeet rest at zero millimetres. Oblique and side views show how far the nearer sole projects below its painted position.</p><section>'+footPairs.join('')+
   '</section><h2>Cloth and boot details</h2><p>Open a view to inspect the eyelets and crossed laces. The side profiles show the tread edges. The underside pattern is inferred.</p><div class="wheel">'+details.join('')+
   '</div><h2>Standing turns</h2><p>Check how the cuffs meet the boots and whether the fly meets the waist casing. The hands remain blue.</p><div class="wheel">'+tiles.join('')+'</div>';
  return {html,diagnostics};
 };
}

export function exportGuardLower(donor,portrait,stance,shirt,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a new study folder and report');
 const fit=prepareGuardLower(donor,portrait,stance,shirt);
 const {skin,coat,parts,inputs,data}=fit;
 const clearance=guardLowerAudit(skin,coat,parts),floor=guardFloor(data.views,parts);
 if(Object.values(clearance.hits).some(Boolean)||clearance.degenerate||clearance.bottom!==0||
   clearance.trousers.openings.length!==3||clearance.detached.length||
   clearance.boots.some(b=>b.topology.openings.length!==1||!b.heel||!b.ball))
  throw Error('Guard 06 fit '+JSON.stringify(clearance));
 mkdirSync(site);
 const report=garmentSheet({
  folder:guardArt,actor:'Station guard',data,parts,model:inspectModel(fit),path:join(site,'index.html'),
  crop:[.358,1],range:[964,66],diagnostics:true,sources:['body','rear','face'],
  finishes,turn:inspect(floor),title:'Field trousers and lace-up boots · 06',
  guide:'Painting on the left, frozen 04 stance and 05 station jacket on the right. Check the side pockets against the fingertips, the reinforced knee panels and the ankle gathers. Blue hands await their own pass. See the boot crops for sole alignment.'
 });
 const audit={actor:'Station guard',revision:6,inputs,clearance,floor,...report};
 writeFileSync(file,JSON.stringify(audit,null,2)+'\n',{flag:'wx'});
 return audit;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const args=process.argv.slice(2);
 if(args[0]==='serve'&&args.length===2)
  stanceServer(args[1],saved('lower-06')).listen(9199,'127.0.0.1',()=>console.log('Station guard 06 on 9199'));
 else if(args.length===6)console.log(exportGuardLower(...args).page);
 else throw Error('Expected DONOR GUARD_03 GUARD_04 GUARD_05 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
