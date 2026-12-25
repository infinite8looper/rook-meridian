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
import {medicHead,auditMedicStance} from './medic-stance-audit.mjs';
import {modes,residuals,selectMode,spill} from './cast-stance-audit.mjs';
import {medicArt} from './medic-measure.mjs';
import {neckPlane} from './medic-skin.mjs';
import {landmarks,prepareMedicStance} from './medic-stance.mjs';

// Store one opaque colour per covered pixel. The page blends the
// entire silhouette with the painting at the reviewer's chosen opacity.
export function flatMedic(view,mesh,head){
 const scale=view.height===724?2:1,w=scale*view.width,h=scale*view.height;
 const show=p=>[...project(view,p).map(q=>q*scale),p[0]*view.sin+p[2]*view.cos];
 const parts=[trimPanel(mesh,(_,y)=>neckPlane-y),...head];
 const palette=Object.fromEntries(parts.map(m=>[m.kind,'#419ddd']));
 const pixels=shadeConstruction(parts,show,palette,w,h,view.sin,view.cos);
 const native=Buffer.alloc(4*view.width*view.height);
 for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
  pixels[i-3]=65;pixels[i-2]=157;pixels[i-1]=221;pixels[i]=255;
  const q=(i-3)/4;
  const j=Math.floor(q/w/scale)*view.width+Math.floor(q%w/scale);
  native[4*j+3]=Math.min(255,native[4*j+3]+Math.ceil(255/(scale*scale)));
 }
 return {image:png(pixels,w,h).toString('base64'),native};
}

export function exportMedicStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh medic folder and report');
 const fit=prepareMedicStance(donor);
 const {model,proof}=medicHead(fit,portrait);
 const report=auditMedicStance(fit,proof);
 const sheets={},tiles={};
 for(const id of ['body','rear'])sheets[id]=readFileSync(join(medicArt,id+'.png')).toString('base64');
 for(const mode of modes){
  const {views,skin,joints}=selectMode(fit,mode);
  for(const [id,v] of Object.entries(views)){
   const observation=fit.data.detections[id];
   const hands=Object.fromEntries(Object.entries(observation.hands).filter(([side])=>fit.marks[id][side+'-hand-0']));
   const tile=tiles[id]??={cell:v.cell,hands,images:{}};
   const {image,native}=flatMedic(v,skin,model);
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
  footnote:'The feet leave space above the floor for soles. Some toes and heels extend beyond the painted boots in oblique views. Both models face with the torso. In the rear paintings her head turns farther toward the viewer.'});
 report.page=digest(page);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),page,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
export function serveMedicStance(site){
 const proof=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/medic-stance-04.json',import.meta.url)));
 return stanceServer(site,proof);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args.length===2&&args[0]==='serve'){
  const server=serveMedicStance(args[1]);
  server.listen(9192,'127.0.0.1',()=>console.log('Medic 04',server.address()));
 }else if(args.length===4)console.log(exportMedicStance(...args).page);
 else throw Error('Expected DONOR MEDIC_03 NEW_SITE NEW_REPORT or serve SITE');
}
