// Re-render the frozen 07 geometry in the original image coordinates.
// Hair coverage compares raster grids. It cannot measure likeness.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {senetDisplay,finishStanding,standingHelpers} from './review-senet-standing.mjs';
import {visibleHair,resolveCoverage} from './hair-coverage.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {digest} from './reference-set.mjs';
import {serveLayers} from './serve-layers.mjs';
import {shirtMaterials} from './senet-shirt-audit.mjs';
import {image,paint} from './senet-portrait-audit.mjs';
import {senetStandingErrors} from './senet-stance-audit.mjs';
import {intervals} from './cast-wardrobe.mjs';

const figures=['Front','Right oblique','Right profile','Back','Left profile','Left oblique','Rear right','Rear left'];
const hands=[
 ['body-3','right',143,472],['body-5','left',113,470],
 ['rear-1','right',437,766],['rear-2','left',88,765]
];
const hair=[
 ['face-1','full',160,26,'Hairline'],['face-3','ear',166,95,'Right temple'],
 ['face-5','ear',133,95,'Left temple'],['face-4','full',154,8,'High tie']
];
export function readStanding(site){
 const html=readFileSync(join(site,'index.html'),'utf8');
 for(const f of [shadeConstruction,...standingHelpers,finishStanding])
  if(!html.includes(f.toString()))throw Error('Different renderer at '+f.name);
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const palette=Object.fromEntries([...html.matchAll(/(\w+):'#(\w{6})'/g)].map(m=>[m[1],'#'+m[2]]));
 const sources=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/neutral-cast-02.json',import.meta.url))).senet.sources;
 for(const k of ['face','body','rear'])if(digest(readFileSync(join(site,k+'.png')))!==sources[k])throw Error('Changed '+k);
 return {...data,palette,page:digest(html)};
}

export function standingShots(data){
 const {model,views,palette}=data,display=senetDisplay(model),sheets=shirtMaterials(['body','rear','face']);
 return (id,[x,y,w,h],scale=1)=>{
  const view=views[id],{sin:S,cos:C}=view;
  const ref=paint(sheets[id.split('-')[0]],view,[x,y,w,h]);
  const width=w*scale,height=h*scale;
  function render(n,coverage=false){
   const show=p=>{
    const [u,v]=project(view,p);
    return [(u-x)*n*scale,(v-y)*n*scale,p[0]*S+p[2]*C];
   };
   const meshes=display(()=>true,show,width*n,height*n,false);
   let mask;
   const high=shadeConstruction(meshes,show,palette,width*n,height*n,S,C,(...args)=>{
    if(coverage)mask=visibleHair(meshes,args[2],args[4],width,height,n);
    finishStanding(...args,sheets,views,true,S,C);
   });
   return {mask,pixels:resolveCoverage(high,width,height,n)};
  }
  return {render,reference:image(ref,w,h,'Painting'),frame:(pixels,title)=>image(pixels,width,height,title)};
 };
}

export function hairErrors(one,four,reference){
 let area=0,a=0,b=0;
 for(const [i,k] of reference.entries()){
  area+=k;a+=Math.abs(k-one[i]);b+=Math.abs(k-four[i]);
 }
 if(!area)throw Error('No visible hair');
 return {area,one:+(a/area).toFixed(5),four:+(b/area).toFixed(5)};
}

// Hold all other meshes, framing and samples fixed while switching
// the new outer curls. A half-covered pixel counts as foreground.
export function curlOutline({model,views,detections,palette}){
 const display=senetDisplay(model),rows={};
 for(const [id,v] of Object.entries(views)){
  const w=v.width,h=id.startsWith('face')?360:id.startsWith('rear')?236:150;
  const spans=Array.from({length:h},(_,y)=>intervals(detections[id].contours,y+.5));
  const show=p=>{
   const [x,y]=project(v,p);
   return [x*2,y*2,p[0]*v.sin+p[2]*v.cos];
  };
  const meshes=display(()=>true,show,w*2,h*2,false);
  function score(parts){
   const rgba=shadeConstruction(parts,show,palette,w*2,h*2,v.sin,v.cos);
   const pixels=resolveCoverage(rgba,w,h,2);
   let shared=0,total=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const seen=pixels[(y*w+x)*4+3]>=128,art=spans[y].some(([a,b])=>x+.5>=a&&x+.5<b);
    if(seen&&art)shared++;
    if(seen||art)total++;
   }
   return +(shared/total).toFixed(5);
  }
  rows[id]={height:h,off:score(meshes.filter(m=>m.control!=='coils')),on:score(meshes)};
 }
 return rows;
}

export function standingAudit(site){
 const path=join(site,'check.html');
 if(existsSync(path))throw Error('Choose a new review folder');
 const {server,study}=serveLayers(site);server.close();
 const data=readStanding(site),{model,views,page}=data,shot=standingShots(data);
 const report={study,page,triangles:model.reduce((s,m)=>s+m.triangles.length,0),
  errors:senetStandingErrors(data,model[0],views),frames:{},hair:{},outerCurls:curlOutline(data)};
 function card(id,title,focus,crop,zoom){
  const {reference,render,frame}=shot(id,crop,zoom);
  const {pixels}=render(2);
  report.frames[id+'-'+focus]=digest(pixels);
  return '<a href="/?view='+id+'&amp;focus='+focus+'"><h3>'+title+'</h3><div>'+reference+
   frame(pixels,'Standing study')+'</div></a>';
 }
 const full=figures.map((title,i)=>{
  const id=i<6?'body-'+(i+1):'rear-'+(i-5),v=views[id];
  return card(id,title,'full',[0,0,v.width,v.height],1);
 }).join('');
 const details=hands.map(([id,focus,u,v],i)=>{
  const w=i<2?88:144,h=i<2?124:202;
  return card(id,(i<2?'Profile':'Rear')+' · '+focus+' hand',focus,[u-w/2,v-h/2,w,h],i<2?4:2);
 }).join('');
 const locks=hair.map(([id,focus,x,y,title])=>{
  const {reference,render,frame}=shot(id,[x,y,212,154]);
  const [one,four,ref]=[1,2,4].map(n=>render(n,true));
  report.hair[id]=hairErrors(one.mask,four.mask,ref.mask);
  return '<a href="/?view='+id+'&amp;focus='+focus+'"><h3>'+title+'</h3><div>'+reference+
   [one,four,ref].map((v,i)=>frame(v.pixels,[1,4,16][i]+' samples per pixel')).join('')+'</div></a>';
 }).join('');
 writeFileSync(path,standingPage(full,details,locks),{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,out]=process.argv.slice(2);
 if(!out||existsSync(out))throw Error('Expected REVIEW_DIR NEW_REPORT.json');
 writeFileSync(out,JSON.stringify(standingAudit(site),null,2)+'\n',{flag:'wx'});
}

function standingPage(full,hands,hair){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mara Senet · Standing study 07</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1280px;background:#0c141c;color:#e1e6e9;font:16px/1.5 system-ui;padding:0 18px 60px}
h1,h2,h3{line-height:1.2}h3{font-size:1rem;margin:2px 0 10px}a{color:#9de6e4;text-underline-offset:4px}
nav{position:sticky;top:0;z-index:2;display:flex;align-items:center;flex-wrap:wrap;gap:10px 18px;padding:12px 0;background:#0c141cfa;border-bottom:1px solid #33404b}
input{accent-color:#ecb774;vertical-align:middle}h2{scroll-margin-top:116px;color:#efc08c}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:16px}
section a{background:#14202c;padding:14px;text-decoration:none;border:1px solid #33404b;border-radius:10px}
section a:hover,section a:focus{border-color:#9de6e4}
section div{display:grid;grid-template-columns:1fr 1fr;gap:2px}img{display:block;width:100%}
.overlay .pair div{grid-template-columns:1fr}.overlay .pair img{grid-area:1/1}.overlay .pair img+img{opacity:var(--mix,.5)}
.locks{display:block}.locks a{display:block;margin:1em 0}.locks div{grid-template-columns:repeat(4,1fr)}
@media(max-width:650px){.locks div{grid-template-columns:repeat(2,1fr)}}
</style><body><h1>Mara Senet · Standing study 07</h1>
<nav><a href="/">Pin a view</a><a href="#stance">Figure</a><a href="#hands">Hands</a><a href="#hair">Hair</a>
<label><input type="checkbox" id="overlay"> Overlay pairs</label>
<label>Model opacity <input type="range" min="0" max="100" value="50" id="mix"></label></nav>
<p>The painting is on the left and the model on the right. Open any pair to rotate the model or leave a pin.</p>
<h2 id="stance">Standing fit</h2><p>Check the sleeve outline and boot spacing from behind. In the viewer, Previous cameras restores the earlier alignment of the four angled views.</p>
<section class="pair">${full}</section>
<h2 id="hands">Hands and cuffs</h2><p>Look for contact at the pocket and the cuff. The enlarged paintings have less detail than the fitted hands. The rear fingers still sit off their marks.</p>
<section class="pair">${hands}</section>
<h2 id="hair">Hair coverage</h2><p>Each row shows the painting, then one, four and sixteen samples per pixel. The last three use the same curls and light. Four is the default for settled, moderate-size frames. Switch off Outer curls in the viewer to compare the tighter shape from study 03.</p>
<section class="locks">${hair}</section>
<script>
const el=k=>document.getElementById(k);
function refresh(){
 document.body.classList.toggle('overlay',el('overlay').checked);
 document.body.style.setProperty('--mix',el('mix').value/100);
}
el('overlay').oninput=refresh;
el('mix').oninput=()=>{el('overlay').checked=true;refresh()};
refresh();
</script></body></html>`;
}
