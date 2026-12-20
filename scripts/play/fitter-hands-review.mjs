import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {fitterArt} from './fitter-measure.mjs';
import {prepareFitterStance} from './fitter-stance-review.mjs';
import {fitterHandContact,fitterHandTips,fitterInspect} from './fitter-hand-audit.mjs';
import {fitterHandsRig,fitterBoxes,fitterBands,fitterPair,fitterTurn,fitterManicure} from './fitter-hand-render.mjs';

const proof=id=>JSON.parse(readFileSync(join(fitterArt,'../fitter-'+id+'.json')));
const round=x=>+x.toFixed(3);

function fitterPage(report,images){
 function card(label,row){
  const photo=row.painting?'<img alt="Reference for '+label+'" src="data:image/png;base64,'+images.get(row.painting)+'">':'';
  return '<figure><figcaption>'+label+'</figcaption><div>'+photo+
   '<img alt="Model for '+label+'" src="data:image/png;base64,'+images.get(row.png)+'"></div></figure>';
 }
 const pairs=rows=>rows.map(r=>card(r.id+(r.side?' · '+r.side+' hand':''),r)).join('');
 const turn=report.turns.map(({yaw,right,left,collar})=>'<article>'+card(yaw+'° · right',right)+card(yaw+'° · left',left)+card(yaw+'° · collar',collar)+'</article>').join('');
 return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Motor pool fitter · Hands and collar</title>
<style>
*{box-sizing:border-box}body{background:#0d151e;color:#e7f0fa;font:16px/1.5 system-ui;margin:0 auto;padding:3vw;max-width:1550px}
header, p{max-width:74ch}h1,h2{line-height:1.12;margin:.55em 0}h1{font-size:clamp(29px,4vw,46px)}
p{color:#b8ccd6}small,figcaption{letter-spacing:.09em;color:#a5c7db;text-transform:uppercase}
nav{position:sticky;top:0;padding:.75rem;background:#192838fa;display:flex;gap:1em;flex-wrap:wrap;z-index:2}
a{color:#95e7d4}section,article{display:grid;gap:1rem;grid-template-columns:repeat(2,minmax(0,1fr));margin:1.25rem 0}
article{grid-template-columns:1fr 1fr 1.58fr}figure{background:#1b2937;overflow:hidden;border-radius:8px;margin:0}figcaption{font-size:13px;padding:.75rem}
div{display:flex;background:#7d7b7d}img{display:block;width:50%;height:auto;min-width:0;object-fit:contain}img:only-child{width:100%}
h2{scroll-margin:6rem;margin-top:2rem}
body:has(#mix:checked) .pairs div{display:grid}body:has(#mix:checked) .pairs img{grid-area:1/1;width:100%}body:has(#mix:checked) .pairs img+img{opacity:var(--mix,.5)}
body:has(#large:checked) section{grid-template-columns:1fr}
@media(max-width:780px){section{grid-template-columns:1fr}article{grid-template-columns:1fr 1fr}article figure:last-child{grid-column:1/-1}h2{scroll-margin:10rem}}
</style>
<header><small>Rook Meridian / Pattern room · 07</small><h1>Motor pool fitter</h1>
<p>Compare the workshop hands, turned cuffs and throat with the paintings. The model is on the right. Watch the far thumb where the coveralls hides part of the hand. The rear paintings lift the fingertips and turn the head separately.</p></header>
<nav><a href="#hands">Hands</a><a href="#collar">Collar</a><a href="#nails">Nails</a><a href="#turns">Turns</a>
<label><input id="mix" type="checkbox"> Overlay pairs</label><input aria-label="Model opacity" type="range" value="50" oninput="document.body.style.setProperty('--mix',this.value/100)">
<label><input id="large" type="checkbox"> Larger pairs</label></nav>
<h2 id="hands">Wrists and fingertips</h2><p>Both hands at the same standing angles. The two profiles show the near hand only.</p>
<section class="pairs">${pairs(report.hands)}</section>
<h2 id="collar">Collar and throat</h2><p>Inspect the neck where it meets the ribbed inset, folded lapels and the raised stand.</p>
<section class="pairs">${pairs(report.neck)}</section>
<h2 id="nails">Nails</h2><p>Looking up toward the fingertips. The thumbnails are nearly edge-on. The exact shape of each free edge is inferred.</p>
<section>${report.detail.map(r=>card(r.side+' hand',r)).join('')}</section>
<h2 id="turns">24 turns</h2><p>The hands and cuffs are isolated here so the trousers cannot obscure the palms. The camera circles the same neutral pose.</p>${turn}</html>`;
}

export function fitterReviewHands(fit,portrait,stance){
 const rig=fitterHandsRig(fit,portrait,stance),prior=proof('lower-06');
 if(rig.base.lower!==prior.mesh||prior.inputs.coat!==rig.base.coat||prior.inputs.body!==rig.base.body)
  throw Error('Fitter 06 changed');
 const bands=fitterBands(rig.model),boxes=fitterBoxes(rig.views);
 const report={actor:'Motor pool fitter',revision:7,base:rig.base,prior:prior.page,hands:[],neck:[],detail:[],turns:[]};
 report.contact=fitterHandContact(fit,rig);
 if(report.contact.crossings)throw Error(JSON.stringify(report.contact));
 const images=new Map();
 function save(bytes,w,h){
  const buffer=png(bytes,w,h),hash=digest(buffer);
  images.set(hash,buffer.toString('base64'));
  return hash;
 }
 function picture(row,draw){
  const stats={};
  const {w,h,pixels,ref}=draw(fitterInspect(stats));
  if(stats.blue)throw Error('Visible form '+JSON.stringify({row,stats}));
  if(ref)row.painting=save(ref,row.box[2],row.box[3]);
  return {...row,w,h,png:save(pixels,w,h),stats};
 }
 for(const key of ['hands','neck'])for(const row of boxes[key]){
  if(row.side)row.tips=fitterHandTips(fit,row.id,row.side);
  report[key].push(picture(row,f=>fitterPair(rig,bands[key],row,f)));
 }
 for(const side of ['right','left']){
  const result=picture({side},f=>fitterManicure(rig,bands[side],side,f));
  if(Object.keys(result.stats.nails).length!==5)throw Error('Incomplete nail frame on '+side);
  report.detail.push(result);
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const turn={yaw};
  for(const key of ['right','left','collar']){
   const side=key==='collar'?null:key;
   const frame=picture({yaw,side},f=>fitterTurn(rig,bands[side||'neck'],side,yaw,f));
   if(side&&(!frame.stats.hand||frame.stats.edge))throw Error('Hand bounds '+JSON.stringify(frame));
   turn[key]=frame;
  }
  report.turns.push(turn);
 }
 report.nails=rig.nails.map(({bed:{id,u,v,origin},vertices,triangles})=>{
  const extent=axis=>{
   const positions=vertices.map(p=>p.reduce((d,x,i)=>d+x*axis[i],0));
   return round(Math.max(...positions)-Math.min(...positions));
  };
  return {id,widthMm:extent(u),lengthMm:extent(v),origin,triangles:triangles.length};
 });
 report.swatches=Object.fromEntries(Object.entries(rig.sheets.fitterHands).map(([k,{id,poly,count,mean}])=>[k,{id,poly,count,mean:mean.map(round)}]));
 const page=fitterPage(report,images);
 report.page=digest(page);
 return {report,page};
}
export function exportFitterHands(donor,portrait,stance,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a fresh folder and report');
 const {report,page}=fitterReviewHands(prepareFitterStance(donor),portrait,stance);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),page,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,stance,site,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(portrait,proof('hands-07')).listen(9184,'127.0.0.1',()=>console.log('Motor pool fitter 07 on 9184'));
 else if(file)console.log(exportFitterHands(arg,portrait,stance,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 STANCE_04 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
