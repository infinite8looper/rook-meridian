import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {prepareTobinStance} from './tobin-stance-review.mjs';
import {tobinArt} from './tobin-measure.mjs';
import {tobinHandStudy,renderTobinHand} from './tobin-hands-render.mjs';
import {fingerMarks,fingerOffset,pigmentOverlap,tobinPigments,tobinPlates} from './tobin-hands-audit.mjs';
import {tobinHandPage} from './tobin-hands-page.mjs';

export function turnView(fit,yaw){
 const a=yaw*Math.PI/180;
 return {...fit.views['body-1'],sin:Math.sin(a),cos:Math.cos(a)};
}

export function exportTobinHands(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Expected fresh output paths');
 const fit=prepareTobinStance(donor),s=tobinHandStudy(fit,portrait);
 const report={actor:'Tobin',revision:8,fixed:s.fixed,pigment:tobinPigments(s.maps),
  plates:tobinPlates(s),hands:{},neck:{},turns:[]};
 const tiles=[],spins=[];
 function pair(v,side){
  const tile=renderTobinHand(s,v,side);
  const {frame,stats,image,plain}=tile;
  const entry={camera:v.camera,...stats};
  const marks=side==='neck'?[]:fingerMarks(fit,v,side);
  if(side==='neck')report.neck[v.name]=entry;
  else{
   entry.markers=fingerOffset(marks);
   entry.colour=pigmentOverlap(s.maps,v,side,tile);
   report.hands[v.name+'-'+side]=entry;
  }
  tiles.push({frame,image,plain,v,side,marks,markers:entry.markers});
 }
 for(const v of Object.values(fit.views)){
  for(const side of Object.keys(fit.data.detections[v.name].hands))pair(v,side);
  pair(v,'neck');
 }
 for(const key of Object.keys(fit.data.views))if(key.startsWith('face-'))pair(fit.data.views[key],'neck');
 for(let yaw=0;yaw<360;yaw+=15){
  const side=yaw<180?'right':'left';
  const {image,stats}=renderTobinHand(s,turnView(fit,yaw),side,true);
  spins.push({image,yaw,side});
  report.turns.push({yaw,side,...stats});
 }
 const art=Object.fromEntries(['body','rear','face'].map(k=>[k,readFileSync(join(tobinArt,k+'.png')).toString('base64')]));
 const html=tobinHandPage(tiles,spins,art);
 report.page=digest(html);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,site,file]=process.argv.slice(2);
 if(arg==='serve'){
  const report=JSON.parse(readFileSync(join(tobinArt,'../tobin-hands-08.json')));
  const server=stanceServer(portrait,report);
  server.listen(9130,'127.0.0.1',()=>console.log('Tobin 08',server.address()));
 }else if(file)console.log(exportTobinHands(arg,portrait,site,file).page);
 else throw Error('Expected DONOR TOBIN_03 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
