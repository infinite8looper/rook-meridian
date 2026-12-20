import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {roundPart} from './kez-skin.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {png} from './cast-png.mjs';
import {engineering,stanceServer} from './cast-stance-review.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {prepareKezStance} from './kez-stance.mjs';
import {head04} from './kez-stance-audit.mjs';
import {kezArt} from './kez-measure.mjs';
import {kezShirt} from './kez-shirt-detail.mjs';
import {checkShirt,coverage,frontStuds,boundaries,shirtSkin} from './kez-shirt-audit.mjs';
import {kezCanvas,dyeCanvas,canvasColors} from './kez-shirt-pigment.mjs';
import {shirtSheet} from './kez-shirt-page.mjs';

const blue={body:'#77bce9',hair:'#275d93',eye:'#bedff8',pupil:'#15385f',
 iris:'#467db9',irisCore:'#265385',limbus:'#1d466d'};
const encode=(pixels,w,h)=>png(pixels,w,h).toString('base64');
const ref=name=>JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/kez-'+name+'.json',import.meta.url)));

// Render the unchanged mannequin once per view. Keep a z buffer so
// the exposed wrists stay in front of their own cuffs in oblique views.
export function renderJacket(v,skin,parts,dye,turn=false){
 const scale=turn?1:v.height===724?2:1;
 const w=v.width*scale,h=turn?346:734;
 const top=turn?0:v.height*82/724;
 const show=p=>{
  const [u,t]=project(v,p);
  return [u*scale,(t-top)*scale,p[0]*v.sin+p[2]*v.cos];
 };
 let depth;
 const base=shadeConstruction(skin,show,blue,w,h,v.sin,v.cos,(...args)=>{
  depth=args[4];
  engineering(...args);
 });
 let plain;
 const jacket=shadeConstruction(parts,show,canvasColors,w,h,v.sin,v.cos,(meshes,rgba,ids,xyz,z)=>{
  if(!turn)plain=Buffer.from(rgba);
  for(let p=0;p<z.length;p++){
   if(!z[p])continue;
   if(depth[p]>z[p]){
    rgba[p*4+3]=0;
    if(!turn)plain[p*4+3]=0;
   }else{
    dye(meshes[ids[p]].kind,xyz[3*p],xyz[3*p+1],xyz[3*p+2],rgba[4*p]/150,rgba,p*4);
   }
  }
 });
 if(turn){
  for(let i=0;i<base.length;i+=4)if(jacket[i+3])base.set(jacket.subarray(i,i+4),i);
  return encode(base,w,h);
 }
 return {w,h,top,scale,jacket,base:encode(base,w,h),plain:encode(plain,w,h),colour:encode(jacket,w,h)};
}

export function exportKezShirt(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh Kez 06 folder and report');
 const fit=prepareKezStance(donor),{model,proof}=head04(fit,portrait);
 const skin=shirtSkin(fit,model),parts=kezShirt();
 const maps=kezCanvas(fit.views),dye=dyeCanvas(maps);
 const frozen=ref('stance-05');
 if(frozen.head.geometry!==proof.geometry)throw Error('Expected the 05 head interface');
 const report={actor:'Kez',revision:6,stance:frozen.page,head:proof,
  mesh:digest(JSON.stringify(parts)),body:digest(JSON.stringify(skin[0])),
  pigment:{body:maps.source,rear:maps.rearSource,
   samples:Object.fromEntries(['front','rear','left','right','pocket'].map(k=>[k,maps[k].count]))},
  geometry:checkShirt(skin,parts),studs:frontStuds(fit.views['body-1'],parts),
  exposed:coverage(skin[0],parts),views:{}};
 const {vertices,triangles,kind,areas}=fit.skin;
 const hands=[],body=[];
 for(const t of triangles){
  const wrist=t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<875);
  (wrist?hands:body).push(t);
 }
 const lower=[body,hands].map(faces=>roundPart(trimPanel({vertices,triangles:faces,kind},(_,y)=>1464-y)));
 // Match the 05 split by original donor area before trimming the neck.
 const tiles=[];
 for(const [name,v] of Object.entries(fit.views)){
  const {w,h,top,scale,jacket,...images}=renderJacket(v,[...lower,...model],parts,dye);
  const edge=boundaries(v,fit.data.detections[name].contours,jacket,w,scale,top);
  report.views[name]={camera:v.camera,...edge};
  tiles.push({name,cell:v.cell,w,h,top,scale,images,edge});
 }
 const turns=[];
 for(let yaw=0;yaw<360;yaw+=15){
  const angle=yaw*Math.PI/180;
  const v={...fit.views['body-1'],width:340,height:346,scale:.49,center:170,level:1145,
   sin:Math.sin(angle),cos:Math.cos(angle)};
  turns.push(renderJacket(v,[...lower,model[0]],parts,dye,true));
 }
 const art=['body','rear'].map(k=>readFileSync(join(kezArt,k+'.png')).toString('base64'));
 const html=shirtSheet(tiles,turns,art);
 report.page=digest(html);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,site,out,file]=process.argv.slice(2);
 if(arg==='serve'){
  const server=stanceServer(site,ref('shirt-06'));
  server.listen(9122,'127.0.0.1',()=>console.log('Kez 06',server.address()));
 }else if(file)console.log(exportKezShirt(arg,site,out,file).page);
 else throw Error('Expected DONOR KEZ_04 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
