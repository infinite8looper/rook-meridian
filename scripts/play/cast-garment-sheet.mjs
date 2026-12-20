// Development plates before adding webbing or replacing the blue
// construction material on the hands. One optical frame per painting.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {pngInfo,digest} from './reference-set.mjs';
import {intervals} from './cast-wardrobe.mjs';
const palette={skin:'#80a7b7',ochre:'#808080',facing:'#808080',pocket:'#808080',welt:'#808080',
 thread:'#808080',brass:'#808080',rim:'#808080',shadow:'#808080',lining:'#808080'};

export function readShirtArt(folder,names=['body','rear']){
 const sheets={};
 for(const name of names){
  const file=join(folder,name+'.png'),w=pngInfo(readFileSync(file)).width;
  sheets[name]={w,pixels:execFileSync('ffmpeg',['-v','error','-i',file,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:1e7})};
 }
 return sheets;
}

// Compare only the two outside edges at the same image heights. Exclude
// neck and cuff transitions. Gear visible in the art can move either edge.
export function shirtEdges(contours,pixels,width,top,start,end,diagnostics=false){
 const values=[];
 for(let row=start;row<=end;row++){
  const spans=intervals(contours,row+.5);
  if(!spans.length)throw Error('No painting edge at '+row);
  let left=0,right=width;
  const covered=x=>pixels[4*((row-top)*width+x)+3]>=128;
  while(left<width&&!covered(left))left++;
  while(right>0&&!covered(right-1))right--;
  if(right<=left)throw Error('No model edge at '+row);
  values.push(left-spans[0][0],right-spans.at(-1)[1]);
 }
 // Preserve the signed displacement of the entire stance separately
 // from differences in span. Never recenter a camera to hide a residual.
 const extra={};
 if(diagnostics){
  let centre=0,span=0;
  for(let i=0;i<values.length;i+=2){
   centre+=(values[i]+values[i+1])*.5;
   span+=Math.abs(values[i+1]-values[i]);
  }
  const mean=v=>+(v/(values.length/2)).toFixed(3);
  extra.meanCentreShiftPx=mean(centre);
  extra.meanAbsoluteWidthErrorPx=mean(span);
 }
 const abs=values.map(Math.abs).sort((x,y)=>x-y);
 return {rows:[start,end],samples:abs.length,meanPx:+(abs.reduce((a,b)=>a+b)/abs.length).toFixed(3),
  p95Px:+abs[Math.floor(abs.length*.95)].toFixed(3),maxPx:+abs.at(-1).toFixed(3),...extra};
}

function png(buffer,width,height,label){
 const data=execFileSync('ffmpeg',['-v','error','-s',width+'x'+height,'-pix_fmt','rgba','-f','rawvideo','-i','pipe:0',
  '-frames:v','1','-c:v','png','-f','image2pipe','pipe:1'],{input:buffer,maxBuffer:5e6});
 return '<img alt="'+label+'" src="data:image/png;base64,'+data.toString('base64')+'">';
}

export function garmentSheet({folder,actor,data,parts,model,path,crop,range,finishes,title,guide,diagnostics=false,sources,compare,turn}){
 const sheets=readShirtArt(folder,sources);
 const colors={...palette};
 for(const part of model)colors[part.kind]??='#808080';
 const report={role:data.role,parts:parts.length,triangles:parts.reduce((n,m)=>n+m.triangles.length,0),
  mesh:digest(JSON.stringify(parts)),results:{}};
 const figures=[];
 const cameras=['body-1','body-4','body-3','body-5','body-2','body-6','rear-1','rear-2'];
 for(const id of cameras){
  const v=data.views[id],top=Math.floor(v.height*crop[0]),height=Math.floor(v.height*crop[1])-top;
  const {width}=v,ss=2;
  function renderAt(v){
   const {sin:S,cos:C}=v;
   const at=p=>{
    const [x,y]=project(v,p);
    return [x*ss,(y-top)*ss,p[0]*S+p[2]*C];
   };

   const render=shadeConstruction(model,at,colors,width*ss,height*ss,S,C,(m,p,ids,xyz,depth,w,h)=>{
    for(const finish of finishes)finish(m,p,ids,xyz,depth,w,h,sheets,data.views,true,S,C);
   });
   const native=resolveCoverage(render,width,height,ss);
   const row=y=>Math.round(project(v,[0,y,0])[1]);
   const metric=shirtEdges(data.detections[id].contours,native,width,top,row(range[0]),row(range[1]),diagnostics);
   return {render,metric:{...metric,render:digest(render)}};
  }
  const {render,metric}=renderAt(v);
  report.results[id]=metric;
  const old=compare?.[id];
  const prior=old&&(old.camera[0]!==v.camera[0]||old.center!==v.center)?renderAt(old):null;
  if(prior)metric.before=prior.metric;
  if(!path)continue;
  const source=sheets[id.split('-')[0]],art=Buffer.alloc(width*height*4);
  for(let y=0;y<height;y++){
   const i=4*(v.cell[0]+source.w*(y+top+v.cell[1]));
   source.pixels.copy(art,y*width*4,i,i+4*width);
  }
  const label=id+' · '+v.camera[0]+'°';
  const caption=prior?'<span class="after">'+label+' · updated</span>'+
   '<span class="before">'+id+' · '+old.camera[0]+'° · previous</span>':label;
  let image=png(render,width*ss,height*ss,title+' fit '+id);
  if(prior)image=image.replace('<img ','<img class="after" ')+
   png(prior.render,width*ss,height*ss,'Previous camera '+id).replace('<img ','<img class="before" ');
  figures.push('<figure><figcaption>'+caption+'</figcaption><div>'+png(art,width,height,'Painting '+id)+
   image+'</div></figure>');
 }
 const rotation=turn?.({model,sheets,colors,views:data.views});
 if(rotation)report.turns=rotation.diagnostics;
 if(path){
  const html=fittingPage(figures.join(''),title,guide,compare,actor,rotation?.html);
  if(rotation)report.page=digest(html);
  writeFileSync(path,html,{flag:'wx'});
 }
 return report;
}

function fittingPage(cards,title,guide,compare,actor,rotation=''){
 const garment=title==='Shirt'?'Field shirt':title;
 return `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>${actor.split(" ").at(-1)} · ${garment}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}body{background:#0c1219;color:#e8edf0;font:16px/1.55 system-ui;max-width:1550px;margin:auto;padding:2vw}
h1{font-size:clamp(25px,4vw,38px);margin:4px 0}p{max-width:78ch;color:#beccd7;margin-top:6px}
small,figcaption{color:#aed3e0;letter-spacing:.07em;text-transform:uppercase}a{color:#86ebdc}
nav{padding:12px 15px;position:sticky;top:0;z-index:2;background:#152433fa;display:flex;gap:1.45em;flex-wrap:wrap}
label{display:flex;align-items:center;gap:6px}input{accent-color:#80e2d2}section{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:20px auto}
figure{margin:0;border-radius:8px;overflow:hidden;background:#1a2937}figcaption{font-size:13px;padding:10px 16px}
div{display:grid;grid-template-columns:1fr 1fr;background:#858385}img{width:100%;display:block}
.overlay div{grid-template-columns:1fr}.overlay img{grid-area:1/1}.overlay img+img{opacity:var(--amount)}
.large section{grid-template-columns:1fr}@media(max-width:850px){section{grid-template-columns:1fr}}
${compare?'.before,.original .after{display:none}.original .before{display:block}':''}</style><small>Rook Meridian / pattern room</small><h1>${actor} · ${garment}</h1>
<p>${guide??'The painting is on the left. On the right, check where the sleeves end, how the collar turns and where the shirt curves above the hip. Blue marks the underlying mannequin. Webbing, belt, pouch and trousers are separate work in progress.'}</p>
<nav><label><input id="overlay" type="checkbox">Overlay</label><label>Model <input id="mix" type="range" min="0" max="100" value="50"><output>50%</output></label>
<label><input type="checkbox" id="large">Enlarge</label>${compare?'<label><input id="camera" type="checkbox">Previous cameras</label>':''}</nav>
<section>${cards}</section>${rotation}
<script>
const el=id=>document.getElementById(id);
function draw(){
 const f=el('mix').value;
 document.querySelector('output').textContent=f+'%';
 document.body.style.setProperty('--amount',f/100);
 for(const k of ['overlay','large'])document.body.classList.toggle(k,el(k).checked);
}
el('overlay').oninput=el('large').oninput=draw;
el('mix').oninput=()=>{el('overlay').checked=true;draw()};
draw();${compare?"\nel('camera').oninput=()=>document.body.classList.toggle('original',el('camera').checked);":""}
</script></html>`;
}
