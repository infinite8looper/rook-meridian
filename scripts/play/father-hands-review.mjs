import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {fatherArt} from './father-measure.mjs';
import {prepareFatherStance} from './father-stance-review.mjs';
import {fatherHandsRig,fatherCrops,fatherBoxes,fatherPair,fatherTurn,fatherFingertips} from './father-hands-render.mjs';
import {fatherContacts,fatherSamples,fatherTips,fatherWaist} from './father-hands-audit.mjs';
import {fatherHandsPage} from './father-hands-page.mjs';

const round=v=>+v.toFixed(3);
export function reviewFatherHands(fit,portrait){
 const rig=fatherHandsRig(fit,portrait),crops=fatherCrops(rig),boxes=fatherBoxes(rig.views);
 const report={actor:'father',revision:7,base:rig.base,results:[],collar:[],turns:[],detail:[]};
 const images=new Map();
 function picture(pixels,w,h){
  const bytes=png(pixels,w,h),key=digest(bytes);
  images.set(key,bytes.toString('base64'));
  return key;
 }
 function render(row,draw,throat=false){
  const samples={};
  const {pixels,ref,w,h}=draw(fatherSamples(samples,throat));
  if(samples.blue||samples.gaps)throw Error('Uncovered surface '+JSON.stringify({row,samples}));
  if(ref)row.painting=picture(ref,row.box[2],row.box[3]);
  return {...row,w,h,png:picture(pixels,w,h),samples};
 }
 for(const [id,hands] of Object.entries(boxes.hands))for(const [side,box] of Object.entries(hands)){
  const partial=(id==='rear-1'&&side==='left')||(id==='rear-2'&&side==='right');
  const tips=fatherTips(fit,id,side);
  report.results.push(render({id,side,box,partial,tips},inspect=>fatherPair(rig,crops.hands,id,box,inspect)));
 }
 for(const [id,box] of Object.entries(boxes.neck))
  report.collar.push(render({id,box},inspect=>fatherPair(rig,crops.neck,id,box,inspect)));
 for(const side of ['right','left']){
  const row=render({side},inspect=>fatherFingertips(rig,crops.turns[side],side,inspect));
  if(Object.keys(row.samples.nails).length!==5)throw Error('Hidden nail on '+side);
  report.detail.push(row);
 }
 for(let angle=0;angle<360;angle+=15){
  const waist=fatherWaist(rig,crops.hands,angle);
  if(waist.blue||waist.unexpected)throw Error('Waist '+angle+' '+JSON.stringify(waist));
  const turn={angle,waist};
  for(const side of ['right','left']){
   const frame=render({},inspect=>fatherTurn(rig,crops.turns[side],angle,side,inspect));
   if(frame.samples.edge||!frame.samples.hand||!frame.samples.coat)throw Error('Incomplete '+side+' hand at '+angle);
   turn[side]=frame;
  }
  turn.collar=render({},inspect=>fatherTurn(rig,crops.neck,angle,null,inspect),true);
  report.turns.push(turn);
 }
 report.swatches=Object.fromEntries(Object.entries(rig.sheets.fatherHands).map(([key,{cell,polygon,count,mean}])=>
  [key,{cell,polygon,count,mean:mean.map(round)}]));
 report.nails=rig.nails.map(({bed:{key,w,h,origin},triangles})=>
  ({key,origin,widthMm:round(w*2),lengthMm:round(h*2),triangles:triangles.length}));
 report.contacts=fatherContacts(fit,rig);
 const {cloth,plates}=report.contacts;
 if(cloth.body||cloth.self||cloth.betweenLayers||plates.crossings)throw Error('Contacts '+JSON.stringify(report.contacts));
 report.errors={};
 for(const group of ['body','rear']){
  const tips=report.results.filter(r=>r.id.startsWith(group)).flatMap(r=>r.tips.map(t=>t.px));
  report.errors[group]={tips:tips.length,meanPx:round(tips.reduce((a,b)=>a+b,0)/tips.length),maxPx:Math.max(...tips)};
 }
 const page=fatherHandsPage(report,images);
 report.page=digest(page);
 return {report,page};
}

export function exportFatherHands(donor,portrait,site,json){
 if(existsSync(site)||existsSync(json))throw Error('Use new destinations for the father 07 site and report');
 const {report,page}=reviewFatherHands(prepareFatherStance(donor),portrait);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),page,{flag:'wx'});
 writeFileSync(json,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
export function serveFatherHands(site){
 const report=JSON.parse(readFileSync(join(fatherArt,'../father-hands-07.json')));
 return stanceServer(site,report);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args.length===2&&args[0]==='serve')
  serveFatherHands(args[1]).listen(9146,'127.0.0.1',()=>console.log('http://127.0.0.1:9146/'));
 else if(args.length===4&&args[0]!=='serve')console.log(exportFatherHands(...args).page);
 else throw Error('Expected DONOR PORTRAIT_03 NEW_SITE NEW_JSON or serve SITE');
}
