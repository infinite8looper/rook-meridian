import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {prepareKezStance} from './kez-stance.mjs';
import {kezArt} from './kez-measure.mjs';
import {prepareHands,renderHands} from './kez-hands-render.mjs';
import {patches} from './kez-hands-pigment.mjs';
import {handResidual,colourCheck,nailAudit,fixedGeometry} from './kez-hands-audit.mjs';
import {handsSheet} from './kez-hands-page.mjs';

export function angleView(fit,yaw){
 const a=yaw*Math.PI/180;
 return {...fit.views['body-1'],sin:Math.sin(a),cos:Math.cos(a)};
}
export function exportHands(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Expected fresh output paths');
 const fit=prepareKezStance(donor),s=prepareHands(fit,portrait);
 const report={actor:'Kez',revision:8,fixed:fixedGeometry(s),
  pigment:{source:s.charts.source,patches,mean:s.charts.mean},
  plates:nailAudit(s),hands:{},neck:{},turns:[]};
 const tiles=[],spins=[];
 function pair(v,side){
  const tile=renderHands(s,v,side);
  const {frame,stats,image,plain}=tile;
  const entry={camera:v.camera,...stats};
  if(side==='neck')report.neck[v.name]=entry;
  else{
   entry.markers=handResidual(fit,v.name,side);
   entry.colour=colourCheck(s,v,tile,2);
   report.hands[v.name+'-'+side]=entry;
  }
  tiles.push({frame,image,plain,v,side,markers:entry.markers});
 }
 for(const v of Object.values(fit.views)){
  for(const side of Object.keys(fit.data.detections[v.name].hands))pair(v,side);
  pair(v,'neck');
 }
 for(const key of ['face-1','face-3','face-5'])pair(fit.data.views[key],'neck');
 for(let yaw=0;yaw<360;yaw+=15){
  const side=yaw<180?'right':'left';
  const {image,stats}=renderHands(s,angleView(fit,yaw),side,true,1);
  spins.push({image,yaw,side});
  report.turns.push({yaw,side,...stats});
 }
 const art=Object.fromEntries(['body','rear','face'].map(k=>[k,readFileSync(join(kezArt,k+'.png')).toString('base64')]));
 const html=handsSheet(fit,tiles,spins,art);
 report.page=digest(html);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,site,file]=process.argv.slice(2);
 if(arg==='serve'){
  const report=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/kez-hands-08.json',import.meta.url)));
  const server=stanceServer(portrait,report);
  server.listen(9128,'127.0.0.1',()=>console.log('Kez 08',server.address()));
 }else if(file)console.log(exportHands(arg,portrait,site,file).page);
 else throw Error('Expected DONOR KEZ_04 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
