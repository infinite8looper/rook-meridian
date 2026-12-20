import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {serveLayers} from './serve-layers.mjs';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {standingResiduals} from './rook-skeleton.mjs';
import {crossings} from './cast-crossings.mjs';
import {topology,panelGap} from './lookout-shirt-audit.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {paint} from './cast-portrait-audit.mjs';
import {png} from './cast-png.mjs';
import {rounded} from './lookout-stance.mjs';
import {handBox} from './lookout-hand-render.mjs';
import {previous} from './lookout-standing.mjs';
import {readStanding,standingRenderer,lookoutAngle} from './lookout-standing-render.mjs';
import {lookoutPairs} from './lookout-standing-page.mjs';

const hash=x=>digest(JSON.stringify(x)),surface=m=>hash([m.vertices,m.triangles]);
const round=x=>+x.toFixed(4);

export function verifyLookout(model,views){
 const body=model[0],upper=model.filter(m=>m.layer==='jacket'&&!m.roll);
 const stance=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/lookout-stance-04.json',import.meta.url)));
 const {head}=stance;
 const cut=rounded(trimPanel(body,(_,y)=>y-head.cutMm));
 const original={vertices:cut.vertices,triangles:cut.triangles,kind:body.kind,name:body.name,layer:body.layer,eyes:body.eyes};
 const features=model.slice(1,model.indexOf(upper[0])).filter(m=>!m.outer);
 const frozen={body:surface(body),cut:surface(cut),portrait:hash([original,...features]),
  upper:hash(upper),lower:hash(model.filter(m=>['trousers','boots'].includes(m.layer))),
  nails:hash(model.filter(m=>m.layer==='nails'))};
 const expected={body:previous.base.geometry,cut:head.cut,portrait:head.geometry,
  upper:previous.base.upper,lower:previous.base.lower,nails:previous.checks.geometry};
 for(const key of Object.keys(frozen))if(frozen[key]!==expected[key])throw Error('Lookout changed '+key);
 const camera=v=>[v.camera[0],+v.center.toFixed(3),+v.scale.toFixed(7),+v.level.toFixed(3)];
 for(const [id,m] of Object.entries(stance.views)){
  if(hash(camera(views[id]))!==hash(m.current)||hash(camera(views[id].previous))!==hash(m.prior))
   throw Error('Changed camera '+id);
 }
 const additions=model.filter(m=>m.outer),hair=model.filter(m=>m.layer==='hair');
 const rolls=model.filter(m=>m.roll);
 const extent=(parts,init,choose)=>parts.reduce((d,m)=>m.vertices.reduce((v,p)=>choose(v,p[1]),d),init);
 const low=extent(hair,Infinity,Math.min),high=extent(rolls,-Infinity,Math.max);
 if(extent(hair,-Infinity,Math.max)!==head.crownMm)throw Error('Lookout curl bounds');
 const collar={geometry:hash(rolls),lowHair:low,top:high,self:0,skin:0,sewn:{},
  pieces:Object.fromEntries(rolls.map(m=>[m.name,topology(m)]))};
 // Loose curl ends and the rolled collar overlap in height. Test
 // their actual triangles, including any point within 12 mm.
 const near=hair.filter(m=>m.vertices.some(p=>p[1]<high+12));
 const faces=(pieces,pick)=>pieces.flatMap(m=>m.triangles.map(t=>t.map(i=>m.vertices[i])).filter(t=>t.some(p=>pick(p[1]))));
 const band=faces(rolls,y=>y>low-12),fibres=faces(near,y=>y<high+12);
 let gap=12;
 for(const f of fibres){
  const intervals=[0,1,2].map(j=>[Math.min(...f.map(p=>p[j])),Math.max(...f.map(p=>p[j]))]);
  for(const b of band){
   if(intervals.some(([l,h],j)=>b.every(p=>p[j]<l-gap)||b.every(p=>p[j]>h+gap)))continue;
   gap=Math.min(gap,panelGap(f,b));
  }
 }
 collar.curlGap={tested:near.length,mm:round(gap),capped:gap===12};
 const vertices=[],triangles=[],source=[];
 for(const mesh of [body,...upper,...rolls,...near]){
  const offset=vertices.length;
  for(const p of mesh.vertices){source.push(mesh);vertices.push(p)}
  for(const t of mesh.triangles)triangles.push(t.map(i=>i+offset));
 }
 const owner=t=>source[t.t[0]];
 crossings({vertices,triangles},t=>t.hi[1]>1380&&t.lo[1]<high+1,(a,b)=>owner(a).roll||owner(b).roll,(a,b)=>{
  const m=owner(a),n=owner(b);
  if(m.layer==='hair'||n.layer==='hair')throw Error('Curl crosses the collar');
  if(m===n)collar.self++;
  else if(m===body||n===body)collar.skin++;
  else{
   const key=[m.name,n.name].sort().join(' / ');
   collar.sewn[key]=(collar.sewn[key]??0)+1;
  }
 });
 const connected=new Set(upper.map(m=>m.name)),pairs=Object.keys(collar.sewn).map(k=>k.split(' / '));
 for(const name of connected)for(const pair of pairs)if(pair.includes(name))for(const k of pair)connected.add(k);
 if(collar.self||collar.skin||rolls.some(m=>!connected.has(m.name)))throw Error('Check folded collar');
 return {frozen,collar,curls:{pieces:additions.length,geometry:hash(additions)},
  nominalMm:head.nominalMm,scaleToNominal:head.scaleToNominal};
}

function measure(camera,mark,joints,art,pixels){
 const {width:w,height:h}=camera;
 let intersection=0,union=0,sum=0,border=0;
 for(let y=0;y<h;y++){
  const spans=intervals(mark.contours,y+.5);
  for(let x=0;x<w;x++){
   const i=4*(y*w+x),inside=spans.some(([l,r])=>l<=x+.5&&x+.5<r),visible=pixels[i+3]>=128;
   if(visible&&(!x||!y||x===w-1||y===h-1))border++;
   if(inside||visible)union++;
   if(!inside||!visible)continue;
   intersection++;
   for(let c=0;c<3;c++)sum+=Math.abs(pixels[i+c]-art[i+c]);
  }
 }
 if(!intersection)throw Error('Empty frame '+camera.name);
 const marks=mark.body?standingResiduals(camera,mark.body,joints,project):[];
 const metrics={camera:camera.camera,overlap:round(intersection/union),rgb:round(sum/(3*intersection)),border};
 if(marks.length)Object.assign(metrics,{meanJoint:round(marks.reduce((s,r)=>s+r.error,0)/marks.length),
  largest:marks[0].name,maxJoint:round(marks[0].error)});
 return metrics;
}

const details=[
 ['face-1','gaze'],['face-2','jaw'],['face-3','ear'],['face-5','ear'],
 ['face-1','collar'],['face-2','collar'],['face-6','collar'],['face-4','collar'],
 ['body-1','right'],['body-1','left'],['body-2','right'],['body-6','left'],
 ['body-3','right'],['body-5','left'],['body-4','right'],['body-4','left'],
 ['rear-1','right'],['rear-2','left'],['body-1','torso'],['body-4','hips'],
 ['body-1','feet'],['body-3','feet'],['body-4','feet'],['rear-2','feet']
];
function detailFrame(data,id,focus){
 const v=data.views[id];
 if(focus==='left'||focus==='right'){
  const [x,y,w,h]=handBox(data,id,focus);
  return {x,y,w,h,scale:id.startsWith('rear')?3:5};
 }
 const settings={feet:[[0,100,38],528,263],hips:[[0,780,0],581,476],torso:[[0,1163,4],562,641],
  ear:[v.ear,98,127],gaze:[v.gaze,139,72],jaw:[v.jaw,149,109],collar:[v.collar,219,124]};
 const [pivot,width,height]=settings[focus];
 const [u,t]=project(v,pivot),w=Math.min(v.width,Math.round(width*v.scale)),h=Math.min(v.height,Math.round(height*v.scale));
 const x=Math.max(0,Math.min(v.width-w,Math.round(u-w/2)));
 const y=Math.max(0,Math.min(v.height-h,Math.round(t-h/2)));
 return {x,y,w,h,scale:Math.max(2,Math.round(595/w))};
}

export function standingAudit(site,path){
 const page=join(site,'check.html');
 if(existsSync(page)||existsSync(path))throw Error('Choose a fresh study and report');
 const data=readStanding(site),{model,views,detections,joints}=data;
 const {study,server}=serveLayers(site);
 server.close();
 const report={actor:'lookout',revision:8,study,page:data.page,prior:previous.page,
  geometry:hash(model),parts:model.length,triangles:model.reduce((n,m)=>n+m.triangles.length,0),
  body:model[0].triangles.length,handFaces:model[0].handFaces.length,...verifyLookout(model,views),views:{},details:{},turns:[]};
 const draw=standingRenderer(site,data),sheets=readShirtArt(site,['face','body','rear']);
 const frames=[],crops=[],turns=[];
 for(const [id,v] of Object.entries(views)){
  const {width:w,height:h}=v;
  const art=paint(sheets[id.split('-')[0]],v,[0,0,w,h]);
  const {image,pixels,stats}=draw(v);
  const entry=report.views[id]={...measure(v,detections[id],joints,art,pixels),...stats};
  const pair={id,focus:'full',title:'full',frame:image,art:png(art,w,h)};
  if(v.previous){
   const camera={...v,...v.previous},early=draw(camera);
   entry.previous={...measure(camera,detections[id],joints,art,early.pixels),blue:early.stats.blue};
   pair.old=early.image;
  }
  frames.push(pair);
 }
 for(const [id,focus] of details){
  const crop=detailFrame(data,id,focus),{x,y,w,h}=crop,v=views[id];
  const art=paint(sheets[id.split('-')[0]],v,[x,y,w,h]);
  const {image,stats}=draw(v,crop);
  report.details[id+'-'+focus]={...crop,...stats};
  crops.push({id,focus,title:['left','right'].includes(focus)?focus+' hand':focus,art:png(art,w,h),frame:image});
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const v=lookoutAngle(yaw),{image,pixels,stats}=draw(v);
  let border=0;
  for(let i=0;i<v.width*v.height;i++){
   const x=i%v.width,y=Math.floor(i/v.width);
   if((!x||!y||x===v.width-1||y===v.height-1)&&pixels[4*i+3])border++;
  }
  report.turns.push({yaw,...stats,border});
  turns.push({yaw,frame:image});
 }
 if(digest(readFileSync(join(site,'index.html')))!==data.page)throw Error('Viewer changed during export');
 const html=lookoutPairs(frames,crops,turns);
 report.comparison=digest(html);
 writeFileSync(page,html,{flag:'wx'});
 writeFileSync(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected LOOKOUT_08 NEW_REPORT');
 console.log(standingAudit(...process.argv.slice(2)).study);
}
