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
import {preparePorterStance} from './porter-stance.mjs';
import {porterArt} from './porter-measure.mjs';
import {porterJacket} from './porter-shirt-details.mjs';
import {porterCloth,porterClothAtlas} from './porter-shirt-pigment.mjs';
import {porterUniformLower} from './porter-lower-details.mjs';
import {lowerFinish,lowerAtlas} from './porter-lower-pigment.mjs';
import {lowerCheck} from './porter-lower-audit.mjs';

const proof=id=>JSON.parse(readFileSync(join(porterArt,'../porter-'+id+'.json')));
export function prepareLower(donor,shirt){
 const {skin,data}=preparePorterStance(donor),prior=proof('shirt-05');
 if(digest(readFileSync(join(shirt,'index.html')))!==prior.page)throw Error('Expected Medical porter 05');
 const body=digest(JSON.stringify([skin.vertices,skin.triangles])),coat=porterJacket(skin);
 if(body!==prior.inputs.geometry||digest(JSON.stringify(coat))!==prior.mesh)throw Error('Medical porter fit changed');
 const upper=porterClothAtlas(data);
 if(JSON.stringify(upper.swatches)!==JSON.stringify(prior.pigment))throw Error('Coat pigment changed');
 const atlas=lowerAtlas(data),parts=porterUniformLower(skin);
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
  porterCloth(...args,upper);
  lowerFinish(...args,atlas);
  for(let i=0;i<ids.length;i++)if(d[i]&&m[ids[i]].kind==='body'){
   throw Error('Underlying body visible at '+xyz.slice(i*3,i*3+3));
  }else if(d[i]&&m[ids[i]].kind==='hand'){
   p[4*i]=68;p[4*i+1]=152;p[4*i+2]=216;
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
   // Verify the inside of the trouser and boot openings against a
   // two-sided version of the actual outer panels for this exact camera.
   const reverse=compact.filter(m=>m.layer==='boots'||m.layer==='trousers')
    .filter(m=>m.kind!=='underside').map(m=>({...m,triangles:m.triangles.map(([a,b,c])=>[b,a,c])}));
   const extra=shadeConstruction(reverse,show,colors,w,h,s,c);
   let missing=0;
   for(let i=3;i<rgba.length;i+=4)if(extra[i]&&!rgba[i])missing++;
   const data=png(rgba,w,h).toString('base64');
   diagnostics.push({category,yaw,pitch,w,h,missing,render:digest(rgba)});
   return '<details><summary>'+label+'<img alt="'+label+'" src="data:image/png;base64,'+data+'"></summary></details>';
  }
  for(let a=0;a<360;a+=15)images.push(tile(a+'°',a,0,[0,525,0],.797,544,888,'turn'));
  for(const [name,yaw,pitch,target,scale] of [
   ['Cargo and knee panel',76,5,[136,659,6],1.38],
   ['Rear flaps and waist',185,0,[0,864,-20],1.91],
   ['Eyelets and lacing',34,12,[136,139,14],2.01],
   ['Turn-up and toe cap',90,0,[136,139,12],2.03],
   ['Heel counter',-132,6,[-135,140,2],2.024],
   ['Sole and lugs',90,-90,[136,0,21],2.65]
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
 const report=garmentSheet({folder:porterArt,actor:'Medical porter',data,model,parts,
  path:join(site,'index.html'),crop:[.389,1],range:[939,84],diagnostics:true,
  finishes:[finish],turn:turns(finish),title:'Cargo trousers and service boots · 06',
  guide:'Compare the original paintings and the fixed neutral stance. Inspect the rear pockets, scuffed heels and far toes. The hands remain construction blue.'});
 const footwear={};
 for(const id of Object.keys(report.results)){
  const v=data.views[id],S=v.sin,C=v.cos;
  const show=p=>[...project(v,p),p[0]*S+p[2]*C];
  const boots=parts.filter(m=>m.layer==='boots');
  const palette=Object.fromEntries(boots.map(m=>[m.kind,'#808080']));
  const pixels=shadeConstruction(boots,show,palette,v.width,v.height,S,C);
  const row=y=>Math.round(project(v,[0,y,0])[1]);
  const painted=id.startsWith('rear')?1376:id==='body-5'?713:714;
  let bottom=0;
  for(let j=3;j<pixels.length;j+=4)if(pixels[j]>=128)bottom=Math.floor(j/(4*v.width));
  footwear[id]={painted,bottom,offset:bottom-painted,...shirtEdges(data.detections[id].contours,pixels,v.width,0,row(175),row(34),true)};
 }
 const record={actor:'Medical porter',revision:6,inputs,pigment:atlas.swatches,clearance,footwear,...report};
 writeFileSync(file,JSON.stringify(record,null,2)+'\n',{flag:'wx'});
 return record;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,shirt,site,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(shirt,proof('lower-06')).listen(9179,'127.0.0.1',()=>console.log('Medical porter 06 on 9179'));
 else if(file)console.log(exportLower(arg,shirt,site,file).page);
 else throw Error('Expected DONOR SHIRT_05 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
