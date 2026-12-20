import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';

import {modes,residuals,selectMode,spill} from './cast-stance-audit.mjs';
import {stancePage} from './cast-stance-page.mjs';

const blue={body:'#77bce9',hair:'#275d93',eye:'#bedff8',pupil:'#15385f',iris:'#467db9',
 irisCore:'#265385',limbus:'#1d466d'};

// Keep a flat engineering silhouette from the neck down. Reveal only
// the hands in relief. Do not publish a body mesh or a skin material.
export function engineering(meshes,rgba,ids,xyz,depth,w,h){

 for(let p=0;p<w*h;p++){
  if(!depth[p])continue;
  const y=xyz[3*p+1];
  const mix=ids[p]===0?1:ids[p]===1?(y-808)/39:ids[p]===2?(1495-y)/31:0;
  if(mix<=0)continue;
  const t=Math.min(1,mix);
  const edge=!depth[p-1]||!depth[p+1]||!depth[p-w]||!depth[p+w];
  rgba[4*p]+=((edge?157:55)-rgba[4*p])*t;
  rgba[4*p+1]+=((edge?226:154)-rgba[4*p+1])*t;
  rgba[4*p+2]+=((edge?255:220)-rgba[4*p+2])*t;
 }
}

function draw(v,body,head){
 const scale=v.height===724?2:1,w=v.width*scale,h=v.height*scale;
 const show=p=>[...project(v,p).map(t=>t*scale),p[0]*v.sin+p[2]*v.cos];
 const pixels=shadeConstruction([...body,...head],show,blue,w,h,v.sin,v.cos,engineering);
 const native=scale===1?pixels:Buffer.alloc(v.width*v.height*4);
 if(scale!==1)for(let y=0;y<v.height;y++)for(let x=0;x<v.width;x++){
  const i=(2*y*w+2*x)*4+3;
  native[(y*v.width+x)*4+3]=Math.round((pixels[i]+pixels[i+4]+pixels[i+w*4]+pixels[i+w*4+4])/4);
 }
 return {image:png(pixels,w,h).toString('base64'),native};
}

export function writeStance({fit,model,report,art,site,file,lower,clothing,footnote}){
 const sheets={};
 for(const k of ['body','rear'])sheets[k]=readFileSync(join(art,k+'.png')).toString('base64');
 const tiles={};
 const parts=new Map([fit.baseline,fit.skin].map(m=>[m,lower(m)]));
 for(const mode of modes){
  const {views,skin,joints}=selectMode(fit,mode);
  for(const [id,v] of Object.entries(views)){
   const tile=tiles[id]??={cell:v.cell,hands:fit.data.detections[id].hands,images:{}};
   const {image,native}=draw(v,parts.get(skin),model);
   const stats=report.views[id];
   if(mode==='initial'||mode==='current'){
    (stats.spill??={})[mode]=spill(v,fit.data.detections[id].contours,native);
   }
   const pairs=residuals(v,fit.marks[id],joints).map(({name,observed,point})=>
    [name,...observed,...point.map(t=>+t.toFixed(2))]);
   tile.images[mode]={image,pairs,yaw:v.camera[0]};
  }
 }
 const html=stancePage({sheets,tiles,report,clothing,footnote});
 report.page=digest(html);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}

export function stanceServer(site,proof){
 const page=readFileSync(join(site,'index.html'));
 if(digest(page)!==proof.page)throw Error('Unexpected '+proof.actor+' stance sheet');
 const server=createServer((req,res)=>{
  const host='127.0.0.1:'+server.address().port;
  if(req.headers.host!==host||!['GET','HEAD'].includes(req.method))return res.writeHead(403).end();
  if(!['/','/index.html'].includes(req.url))return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
   'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'}).end(page);
 });
 return server;
}
