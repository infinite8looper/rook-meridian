// Local review only. Each actor gets a distinct study hash and pin log.
// Exports live outside the deployed game. Keep site directories immutable.
import {createServer} from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {exportCast} from './review-cast.mjs';
import {serveLayers} from './serve-layers.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {castFinish} from './cast-material.mjs';
import {project} from './reference-tailor.mjs';

export const scenes={
 'hearth-arrival':['rook','doctor','kez','father','daughter','patient','porter','orderly'],
 'hearth-bar-room':['kade','bartender','rook','kez','father','daughter'],
 'hearth-motor-pool':['rook','fitter','clerk','kade'],
 'tobin-workshop':['tobin','rook','senet','kade'],
 'lantern-workshop':['mair','lookout','rook','kade'],
 'beckford-lab':['van-esch','rook','kade'],
 'ashby-custody':['medic','guard','port watch']
};
export const actorId=role=>role==='bartender'?'marr':role.replaceAll(' ','-');
export const roles=[...new Set(['kade','marr',...Object.values(scenes).flat().map(actorId)])].filter(id=>id!=='rook');
const art=fileURLToPath(new URL('../../docs/art-reference/hearth/',import.meta.url));
const host='127.0.0.1';
const template=readFileSync(new URL('rook-layers-page.html',import.meta.url),'utf8');
const palette=Object.fromEntries([...template.matchAll(/(\w+):'#(\w{6})'/g)].map(m=>[m[1],'#'+m[2]]));

// The thumbnails are rendered from the same neutral mesh and materials
// used for inspection. Never substitute a detail of the reference sheet.
export function preview(dir,model,views){
 const sheets={};
 for(const k of ['body','face']){
  const path=join(dir,k+'.png');
  sheets[k]={w:readFileSync(path).readUInt32BE(16),
   pixels:execFileSync('ffmpeg',['-v','error','-i',path,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:1e7})};
 }
 const v=views['face-1'],{sin,cos,width,height}=v;
 const show=p=>[...project(v,p),p[0]*sin+p[2]*cos];
 const pixels=shadeConstruction(model,show,palette,width,height,sin,cos,(...args)=>castFinish(...args,sheets,views,true));
 execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,'-i','pipe:0',
  '-frames:v','1',join(dir,'preview.png')],{input:pixels});
}

export function build(root,donor){
 mkdirSync(root);
 for(const role of roles){
  const target=join(root,role);
  const {model,views}=exportCast(join(art,role+'-01'),donor,target);
  preview(target,model,views);
  console.log(role,model.length,'surfaces');
 }
}
export function gallery(root,port){
 const cards=[],files=new Map(),servers=[];
 for(const [i,id] of roles.entries()){
  const dir=join(root,id),{title}=JSON.parse(readFileSync(join(art,id+'-01','reference.json')));
  const {server,study}=serveLayers(dir),url='http://'+host+':'+(port+i+1)+'/';
  const link=(caption,view,focus='full')=>'<a href="'+url+'?view='+view+'&amp;focus='+focus+'&amp;outfit=all&amp;skin">'+caption+'</a>';
  files.set('/'+id+'.png',readFileSync(join(dir,'preview.png')));
  cards.push('<article>'+link('<img alt="'+title+'" src="/'+id+'.png">','face-1')+
   '<h2>'+title+'</h2><nav>'+link('Face','face-1')+link('Body','body-1')+link('Profile','face-3')+
   link('Rear','rear-1')+link('Hands','body-1','right')+'</nav></article>');
  servers.push(server);
  server.listen(port+i+1,host,()=>console.log(id,study.slice(0,16),url));
 }
 const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rook Meridian · Neutral cast</title><style>
body{background:#10161d;color:#eff5f4;margin:4vw auto;padding:0 4vw;max-width:1260px;font:16px/1.5 system-ui}
small{letter-spacing:.17em;color:#d8b47e}h1{font-size:clamp(2rem,5vw,3.8rem);letter-spacing:-.05em;margin:.15em 0}
p{color:#c6d2d7;max-width:77ch}main{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(265px,100%),1fr));margin-top:32px}
article{border:1px solid #324250;background:#17212c;border-radius:12px;overflow:hidden}
img{width:100%;display:block;background:radial-gradient(ellipse at 50% 35%,#636364,#30373c 80%)}
nav{display:flex;flex-wrap:wrap;gap:.8em;padding:0 16px 18px;font-size:14px}
h2{font-size:19px;margin:.7em 16px .45em}a{color:#96dfeb;text-underline-offset:.24em}a:hover{color:#ffcf89}
</style><small>ROOK MERIDIAN &nbsp; / &nbsp; CHARACTER STUDIES</small><h1>Neutral cast</h1>
<p>These portraits come from the 3D models. Open a study to compare the painting on the left with the model on the right. Drag to rotate and use <b>Match camera</b> to reset. Choose <b>Place pin</b>, click either view and save your note. Notes stay with that exact build on this machine.</p>
<p>First pass for review. Please flag facial proportions, hair, clothing fit, fingers and visible seams. The figures are standing still so you can judge their shape before posing.</p>
<main>${cards.join('')}</main>`;
 const index=createServer((req,res)=>{
  if(req.headers.host!==host+':'+port||!['GET','HEAD'].includes(req.method))return res.writeHead(403).end();
  const key=req.url.split('?')[0];
  if(key!=='/'&&!files.has(key))return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':key==='/'?'text/html; charset=utf-8':'image/png','Cache-Control':'no-store'}).end(key==='/'?html:files.get(key));
 });
 index.listen(port,host,()=>console.log('Gallery http://'+host+':'+port+'/'));
 return [index,...servers];
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [command,root,arg]=process.argv.slice(2);
 if(command==='build'&&root&&arg)build(resolve(root),resolve(arg));
 else if(command==='serve'&&root)gallery(resolve(root),Number(arg||9030));
 else throw Error('Use build NEW_FOLDER MPFB_FOLDER or serve FOLDER [PORT]');
}
