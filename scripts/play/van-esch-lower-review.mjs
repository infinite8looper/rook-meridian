import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {project} from './reference-tailor.mjs';
import {shirtEdges} from './cast-garment-sheet.mjs';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {prepareVanStance} from './van-esch-stance.mjs';
import {vanArt} from './van-esch-measure.mjs';
import {vanCoat} from './van-esch-shirt-model.mjs';
import {vanShirtFinish,vanShirtAtlas} from './van-esch-shirt-pigment.mjs';
import {surveyClothing} from './van-esch-lower-model.mjs';
import {vanLowerFinish,vanLowerAtlas} from './van-esch-lower-pigment.mjs';
import {lowerCheck} from './van-esch-lower-audit.mjs';

const proof=id=>JSON.parse(readFileSync(join(vanArt,'../van-esch-'+id+'.json')));
export function prepareLower(donor,shirt){
 const {skin,data}=prepareVanStance(donor),prior=proof('shirt-05');
 if(digest(readFileSync(join(shirt,'index.html')))!==prior.page)throw Error('Expected Van Esch 05');
 const body=digest(JSON.stringify([skin.vertices,skin.triangles])),coat=vanCoat(skin);
 if(body!==prior.inputs.geometry||digest(JSON.stringify(coat))!==prior.mesh)throw Error('Van Esch fit changed');
 const upper=vanShirtAtlas();
 if(JSON.stringify(upper.sampling)!==JSON.stringify(prior.pigment))throw Error('Coat pigment changed');
 const atlas=vanLowerAtlas(),parts=surveyClothing(skin);
 return {data,skin,coat,parts,upper,atlas,inputs:{body,shirt:prior.page,coat:prior.mesh,stance:prior.inputs.stance,portrait:prior.inputs.portrait}};
}

function renderSet({skin,coat,parts,atlas,upper}){
 const hands=[],form=[];
 for(const t of skin.triangles)if(t.some(i=>skin.vertices[i][1]<1080)){
  const selected=t.every(i=>skin.areas[i].endsWith('arm'));
  (selected?hands:form).push(t);
 }
 const model=[{kind:'body',triangles:form,vertices:skin.vertices},
  {kind:'hand',triangles:hands,vertices:skin.vertices},...coat.filter(m=>m.vertices.some(p=>p[1]<1080)),...parts];
 function finish(m,p,ids,xyz,d,w,h){
  const args=[m,p,ids,xyz,d,w,h];
  vanShirtFinish(...args,upper);
  vanLowerFinish(...args,atlas);
  for(let i=0;i<ids.length;i++)if(d[i]&&m[ids[i]].kind==='body'){
   throw Error('Underlying body visible at '+xyz.slice(i*3,i*3+3));
  }else if(d[i]&&m[ids[i]].kind==='hand'){
   p[4*i]*=.91;p[4*i+1]*=1.31;p[4*i+2]*=1.51;
  }
 }
 return {model,finish};
}

function turns(finish){
 return ({model,colors})=>{
  const diagnostics=[],images=[],closer=[];
  function tile(label,yaw,pitch,target,scale,w,h,category){
   const s=Math.sin(yaw*Math.PI/180),c=Math.cos(yaw*Math.PI/180);
   const f=Math.cos(pitch*Math.PI/180),b=Math.sin(pitch*Math.PI/180);
   const show=([x,y,z])=>{
    x-=target[0];y-=target[1];z-=target[2];
    const q=x*s+z*c,a=q*f+y*b,k=scale*8000/(8000-a);
    return [w/2+(z*s-x*c)*k,h/2+(q*b-y*f)*k,a];
   };
   // Isolate the boots in the underside detail. A projection up
   // the entire standing model superimposes the torso on the tread.
   const compact=pitch===-90?model.filter(m=>m.layer==='boots'):model;
   const rgba=shadeConstruction(compact,show,colors,w,h,s,c,finish);
   const data=png(rgba,w,h).toString('base64');
   diagnostics.push({category,yaw,pitch,w,h,render:digest(rgba)});
   return '<details><summary>'+label+'<img alt="'+label+'" src="data:image/png;base64,'+data+'"></summary></details>';
  }
  for(let a=0;a<360;a+=15)images.push(tile(a+'°',a,0,[0,432,0],.84,556,768,'turn'));
  for(const [name,yaw,pitch,target,scale] of [
   ['Eyelets and lacing',34,12,[132,100,14],2.55],
   ['Turn-up and toe cap',90,0,[139,110,12],2.56],
   ['Heel counter',-132,6,[-135,100,2],2.46],
   ['Sole and lugs',90,-90,[125,0,21],2.58]
  ])closer.push(tile(name,yaw,pitch,target,scale,860,596,'detail'));
  const css='<style>.turns{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(265px,100%),1fr));background:transparent;gap:14px}.turns details{background:#293136;padding:10px}.turns summary{cursor:zoom-in}.turns details[open]{grid-column:1/-1}.turns img{width:100%;max-width:850px;margin:auto}.turns details[open] summary{cursor:zoom-out}</style>';
  return {diagnostics,html:css+'<h2>Full turn</h2><p>Select a tile to enlarge. Check cuff depth, tread contact and the clearance of each hand.</p><div class="turns">'+images.join('')+'</div><h2>Boot details</h2><p>Side and rear paintings inform the welt, the heel and the lacing. The underside is inferred from the visible lugs.</p><div class="turns">'+closer.join('')+'</div>'};
 };
}
export function exportLower(donor,shirt,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh folder and report');
 const fit=prepareLower(donor,shirt),{data,skin,coat,parts,inputs,atlas}=fit;
 const clearance=lowerCheck(skin,coat,parts);
 const {model,finish}=renderSet(fit);
 mkdirSync(site);
 const report=garmentSheet({folder:vanArt,actor:'Van Esch',data,model,parts,
  path:join(site,'index.html'),crop:[.466,1],range:[687,78],diagnostics:true,
  finishes:[finish],turn:turns(finish),title:'Work trousers and walking boots · 06',
  guide:'Compare the original paintings and the fixed neutral stance. Inspect the rear pockets, scuffed heels and far toes. The hands remain construction blue.'});
 const footwear={};
 for(const id of Object.keys(report.results)){
  const v=data.views[id],S=v.sin,C=v.cos;
  const show=p=>[...project(v,p),p[0]*S+p[2]*C];
  const boots=parts.filter(m=>m.layer==='boots');
  const palette=Object.fromEntries(boots.map(m=>[m.kind,'#808080']));
  const pixels=shadeConstruction(boots,show,palette,v.width,v.height,S,C);
  const row=y=>Math.round(project(v,[0,y,0])[1]);
  footwear[id]=shirtEdges(data.detections[id].contours,pixels,v.width,0,row(93),row(35),true);
 }
 const record={actor:'Van Esch',revision:6,inputs,pigment:atlas.sampling,clearance,footwear,...report};
 writeFileSync(file,JSON.stringify(record,null,2)+'\n',{flag:'wx'});
 return record;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,shirt,site,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(shirt,proof('lower-06')).listen(9162,'127.0.0.1',()=>console.log('Van Esch 06 on 9162'));
 else if(file)console.log(exportLower(arg,shirt,site,file).page);
 else throw Error('Expected DONOR SHIRT_05 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
