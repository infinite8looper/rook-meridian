import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {prepareMedicStance} from './medic-stance.mjs';
import {medicHead} from './medic-stance-audit.mjs';
import {medicShirt} from './medic-shirt-details.mjs';
import {medicLower} from './medic-lower-details.mjs';
import {medicArt} from './medic-measure.mjs';
import {medicNails} from './medic-nails.mjs';
import {nailChecks,handMeasurements} from './medic-hand-audit.mjs';
import {handBox,neckBox,palmRig,handTurn,cropView} from './medic-hand-render.mjs';
import {picture,pair,handPage} from './medic-hand-page.mjs';

const audit=id=>JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/medic-'+id+'.json',import.meta.url)));
const hash=m=>digest(JSON.stringify(m));
export function handBase(fit,portrait){
 const {model:head,proof}=medicHead(fit,portrait);
 const upper=medicShirt(),lower=medicLower();
 const prior=audit('lower-06'),stance=audit('stance-04');
 if(hash(proof)!==hash(stance.head)||hash([fit.skin.vertices,fit.skin.triangles])!==prior.base.geometry
   ||hash(upper)!==prior.upper||hash(lower)!==prior.mesh)throw Error('Expected the frozen medic 03 through 06');
 for(const [id,v] of Object.entries(fit.views)){
  const frame=[v.camera[0],+v.center.toFixed(3),+v.scale.toFixed(7),+v.level.toFixed(3)];
  if(hash(frame)!==hash(prior.base.cameras[id]))throw Error('Camera changed '+id);
 }
 const sources={};
 for(const name of ['body','rear','face']){
  sources[name]=digest(readFileSync(join(medicArt,name+'.png')));
  if(prior.sources[name]&&sources[name]!==prior.sources[name])throw Error('Painting changed '+name);
 }
 return {head,upper,lower,base:{...prior.base,upper:prior.upper,lower:prior.mesh,sources}};
}
function inspect(stats,view,beds,sheet){
 return (m,p,ids,xyz,z,w,h)=>{
  const nails={},sum=[0,0,0];
  const channelError=[0,0,0],bias=[0,0,0];
  let samples=0;
  // Four central samples are averaged at the native pixel centre for
  // the registered colour comparison. Exclude cooler pocket and cuff.
  const scale=sheet?w/stats.box[2]:0;
  let hand=0,blue=0,sleeve=0,clipped=0,neck=0;
  for(let j=0;j<z.length;j++)if(z[j]){
   const {kind,layer,bed}=m[ids[j]];
   if(kind==='nail')nails[bed.key]=(nails[bed.key]??0)+1;
   if(kind==='blue')blue++;
   if(kind==='skin'&&xyz[3*j+1]<1547)neck++;
   if(layer==='jacket')sleeve++;
   if(kind==='hand'){
    if(j%w===0||j%w===w-1||j>=w*(h-1))clipped++;
    hand++;
    for(let i=0;i<3;i++)sum[i]+=p[4*j+i];
   }
  }
  if(sheet){
   const [x0,y0,width,height]=stats.box,center=scale/2;
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const j=w*(y*scale+center-1)+x*scale+center-1;
    const target=((view.cell[1]+y+y0)*sheet.w+view.cell[0]+x0+x)*4;
    const r=sheet.pixels[target],g=sheet.pixels[target+1],b=sheet.pixels[target+2];
    if(r<59||r<g+25||g<b+6||r-g>69)continue;
    const taps=[j,j+1,j+w,j+w+1];
    if(!taps.every(i=>z[i]&&m[ids[i]].kind==='hand'))continue;
    samples++;
    for(let c=0;c<3;c++){
     const delta=taps.reduce((v,i)=>v+p[4*i+c],0)*.25-sheet.pixels[target+c];
     bias[c]+=delta;channelError[c]+=Math.abs(delta);
    }
   }
   const mean=n=>samples?+(n/samples).toFixed(2):null;
   stats.overlap={samples,bias:bias.map(mean),error:channelError.map(mean)};
  }
  if(view)for(const tip of stats.tips){
   const digit=['thumb','index','middle','ring','pinky'][tip[0]/4-1];
   const [x,,d]=beds[digit].tipMm;
   const [x0,y0]=stats.box;
   const col=Math.floor((tip[3]-x0)*scale),row=Math.floor((tip[4]-y0)*scale);
   const depth=z[row*w+col];
   // Raster depth at the nearest sample can differ by a fraction of
   // a millimetre at a grazing edge. It may also miss the digit and
   // hit cloth behind it. Flag large discrepancies in either direction.
   const gap=depth?8000-1/depth-x*view.sin-d*view.cos:null;
   tip.push(gap===null?null:+gap.toFixed(3));
  }
  Object.assign(stats,{hand,blue,sleeve,clipped,nails,neck,meanRGB:hand?sum.map(n=>+(n/hand).toFixed(2)):null});
 };
}
const two=(label,images)=>'<figure><figcaption>'+label+'</figcaption><div class="two">'+images.join('')+'</div></figure>';
function detail(rig,side,report){
 const result=report.detail[side]={},images=[];
 const handFrame=Object.fromEntries(Object.entries(rig.sheets.handFrame).map(([s,v])=>[s,{...v,beds:[]}]));
 const bareRig={...rig,sheets:{...rig.sheets,handFrame}};
 for(const bare of [true,false]){
  const key=bare?'base':'nails',stats=result[key]={};
  const {pixels,w,h}=handTurn(bare?bareRig:rig,side,side==='right'?18:-18,inspect(stats),true,bare);
  images.push(picture(pixels,w,h,side+' '+key));
  stats.image=digest(pixels);
 }
 return two(side+' · base and nails',images);
}
export function exportMedicHands(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh medic folder and report');
 const fit=prepareMedicStance(donor),{head,upper,lower,base}=handBase(fit,portrait);
 const nails=medicNails(fit.skin),checks=nailChecks(fit.skin,nails,upper,lower);
 if(Object.values(checks.failures).some(Boolean)||Object.values(checks.report).some(n=>!n.bedCrossings))
  throw Error('Check medic nail mounts');
 const rig=palmRig(fit,head,upper,lower,nails);
 const {results,summary}=handMeasurements(fit,checks);
 const report={actor:'Slate medic',revision:7,base,checks,summary,results,collar:{},turns:[],detail:{}};
 const pairs=[],collars=[],turns=[];
 for(const [id,hands] of Object.entries(results)){
  for(const [side,stats] of Object.entries(hands)){
   stats.box=handBox(fit,id,side);
   const digits=Object.fromEntries(nails.filter(m=>m.bed.key.startsWith(side))
    .map(m=>[m.bed.key.split('-')[1],checks.report[m.bed.key]]));
   const crop=cropView(rig,id,stats.box,false,inspect(stats,fit.views[id],digits,rig.sheets[id.split('-')[0]]));
   stats.image=digest(crop.pixels);
   const label=id+' · '+side+(stats.partial?' · partial palm':' · tip mean '+stats.surfaceMean.toFixed(1)+' px');
   pairs.push(pair(label,stats.box,crop,stats.tips));
  }
  const box=neckBox(fit,id),stats=report.collar[id]={box};
  const crop=cropView(rig,id,box,true,inspect(stats));
  stats.image=digest(crop.pixels);
  collars.push(pair(id+' · collar',box,crop));
 }
 for(let angle=0;angle<360;angle+=15){
  const row={angle},images=[];
  for(const side of ['right','left']){
   const stats=row[side]={};
   const {pixels,w,h}=handTurn(rig,side,angle,inspect(stats));
   stats.image=digest(pixels);
   images.push(picture(pixels,w,h,side+' '+angle+'°'));
  }
  report.turns.push(row);
  turns.push(two(angle+'° · right and left',images));
 }
 const zoom=['right','left'].map(side=>detail(rig,side,report));
 const html=handPage(pairs,collars,turns,zoom);
 report.swatches=Object.fromEntries(Object.entries(rig.sheets.medicHands).map(([id,m])=>[id,m.count]));
 report.page=digest(html);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
export function serveMedicHands(site){return stanceServer(site,audit('hands-07'))}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [a,b,c,d]=process.argv.slice(2);
 if(a==='serve'&&b&&!c){
  const server=serveMedicHands(b);
  server.listen(9201,'127.0.0.1',()=>console.log('Medic 07',server.address()));
 }else if(d)console.log(exportMedicHands(a,b,c,d).page);
 else throw Error('Expected DONOR MEDIC_03 NEW_SITE NEW_REPORT or serve SITE');
}
