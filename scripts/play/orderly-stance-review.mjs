import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {stancePage} from './cast-stance-page.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {orderlyHead,auditOrderlyStance} from './orderly-stance-audit.mjs';
import {modes,residuals,selectMode,spill} from './cast-stance-audit.mjs';
import {orderlyArt} from './orderly-measure.mjs';
import {neckPlane} from './orderly-skin.mjs';
import {landmarks,prepareOrderlyStance} from './orderly-stance.mjs';

// Store one opaque colour per covered pixel. The page blends the
// entire silhouette with the painting at the reviewer's chosen opacity.
export function flatOrderly(view,mesh,head){
 const scale=view.height===724?2:1,w=scale*view.width,h=scale*view.height;
 const show=p=>[...project(view,p).map(q=>q*scale),p[0]*view.sin+p[2]*view.cos];
 const parts=[trimPanel(mesh,(_,y)=>neckPlane-y),...head];
 const palette=Object.fromEntries(parts.map(m=>[m.kind,'#419ada']));
 const pixels=shadeConstruction(parts,show,palette,w,h,view.sin,view.cos);
 const native=Buffer.alloc(4*view.width*view.height);
 for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
  pixels[i-3]=65;pixels[i-2]=154;pixels[i-1]=218;pixels[i]=255;
  const q=(i-3)/4;
  const j=Math.floor(q/w/scale)*view.width+Math.floor(q%w/scale);
  native[4*j+3]=Math.min(255,native[4*j+3]+Math.ceil(255/(scale*scale)));
 }
 return {image:png(pixels,w,h).toString('base64'),native};
}

export function exportOrderlyStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh orderly folder and report');
 const fit=prepareOrderlyStance(donor);
 const {model,proof}=orderlyHead(fit,portrait);
 const report=auditOrderlyStance(fit,proof);
 const sheets={},tiles={};
 for(const id of ['body','rear'])sheets[id]=readFileSync(join(orderlyArt,id+'.png')).toString('base64');
 for(const mode of modes){
  const {views,skin,joints}=selectMode(fit,mode);
  for(const [id,v] of Object.entries(views)){
   const observation=fit.data.detections[id];
   const hands=Object.fromEntries(Object.entries(observation.hands).filter(([side])=>fit.marks[id][side+'-hand-0']));
   const tile=tiles[id]??={cell:v.cell,hands,images:{}};
   const {image,native}=flatOrderly(v,skin,model);
   const row=report.views[id];
   (row.overlays??={})[mode]=digest(Buffer.from(image,'base64'));
   if(mode==='initial'||mode==='current'){
    (row.spill??={})[mode]=spill(v,observation.contours,native);
    (row.crown??={})[mode]={painted:landmarks[id][1],projectedTop:
     Math.floor(native.findIndex((b,i)=>i%4===3&&b>=128)/4/v.width)};
   }
   const pairs=residuals(v,fit.marks[id],joints).map(({name,observed,point})=>
    [name,...observed,...point.map(x=>+x.toFixed(2))]);
   tile.images[mode]={image,pairs,yaw:v.camera[0]};
  }
 }
 const page=stancePage({sheets,tiles,report,clothing:'medical jacket',
  footnote:'The feet leave room for soles. Some toes and heels extend beyond the painted boot outlines in the rear views. His painted head turns farther than the torso there. Both overlays keep the portrait head facing with the torso.'});
 report.page=digest(page);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),page,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
export function serveOrderlyStance(site){
 const proof=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/orderly-stance-04.json',import.meta.url)));
 return stanceServer(site,proof);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args.length===2&&args[0]==='serve'){
  const server=serveOrderlyStance(args[1]);
  server.listen(9174,'127.0.0.1',()=>console.log('Orderly 04',server.address()));
 }else if(args.length===4)console.log(exportOrderlyStance(...args).page);
 else throw Error('Expected DONOR ORDERLY_03 NEW_SITE NEW_REPORT or serve SITE');
}
