import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {prepareKezStance} from './kez-stance.mjs';
import {roundPart} from './kez-skin.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {kezArt} from './kez-measure.mjs';
import {assemble,turn,renderLower} from './kez-lower-render.mjs';
import {lowerEdges,auditLower} from './kez-lower-audit.mjs';
import {lowerSheet} from './kez-lower-page.mjs';

const ref=name=>JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/kez-'+name+'.json',import.meta.url)));
export function verifyLower(fit,s){
 const shirt=ref('shirt-06');
 const {vertices,triangles,kind}=fit.skin;
 const body=roundPart(trimPanel({vertices,triangles,kind},(_,y)=>1464-y));
 if(digest(JSON.stringify(body))!==shirt.body||
  digest(JSON.stringify(s.coat))!==shirt.mesh)throw Error('Expected the 05 body and 06 jacket');
 for(const [id,v] of Object.entries(fit.views)){
  if(JSON.stringify(v.camera)!==JSON.stringify(shirt.views[id].camera))throw Error('05 camera mismatch');
 }
 return {stance:shirt.stance,body:shirt.body,jacket:shirt.mesh,shirt:shirt.page};
}
export function exportLower(donor,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Expected fresh output paths');
 const fit=prepareKezStance(donor),s=assemble(fit);
 const report={actor:'Kez',revision:7,...verifyLower(fit,s),
  mesh:digest(JSON.stringify(s.lower)),pigment:{body:s.charts.body,rear:s.charts.rear,
   samples:Object.fromEntries(Object.entries(s.charts.maps).map(([k,v])=>[k,v.count]))},
  geometry:auditLower(s),views:{},turns:[]};
 const tiles=[];
 for(const [name,v] of Object.entries(fit.views)){
  const result=renderLower(v,s);
  const edge=lowerEdges(v,fit.data.detections[name].contours,result);
  report.views[name]={camera:v.camera,...edge,exposed:result.leaks};
  tiles.push({...result,name,cell:v.cell,edge});
 }
 const turns=[];
 for(let yaw=0;yaw<360;yaw+=15){
  const {image,leaks,open}=renderLower(turn(yaw),s,true);
  report.turns.push({yaw,exposed:leaks,backFaceOnly:open});
  turns.push(image);
 }
 const art=['body','rear'].map(k=>readFileSync(join(kezArt,k+'.png')).toString('base64'));
 const html=lowerSheet(tiles,turns,art);
 report.page=digest(html);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,site,file]=process.argv.slice(2);
 if(arg==='serve'){
  const server=stanceServer(site,ref('lower-07'));
  server.listen(9125,'127.0.0.1',()=>console.log('Kez 07',server.address()));
 }else if(file)console.log(exportLower(arg,site,file).page);
 else throw Error('Expected DONOR NEW_FOLDER NEW_REPORT or serve FOLDER');
}
