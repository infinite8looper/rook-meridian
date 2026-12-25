import {roundLobe,initialBody,fittedZip} from './medic-standing-trim.mjs';
import {medicShirt} from './medic-shirt-details.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {serveLayers} from './serve-layers.mjs';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {standingResiduals} from './rook-skeleton.mjs';
import {crossings} from './cast-crossings.mjs';
import {panelGap} from './medic-shirt-audit.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {paint} from './cast-portrait-audit.mjs';
import {png} from './cast-png.mjs';
import {rounded} from './medic-stance.mjs';
import {handBox} from './medic-hand-render.mjs';
import {previous} from './medic-standing.mjs';
import {readStanding,standingRenderer,medicAngle} from './medic-standing-render.mjs';
import {medicPairs} from './medic-standing-page.mjs';

const hash=x=>digest(JSON.stringify(x)),surface=m=>hash([m.vertices,m.triangles]);
const round=x=>+x.toFixed(4);

// Restore only the archived cut's duplicate numbering for the hash.
// 04 welded the three coincident entries into 18073. Four triangles
// collapsed and three more referred to the removed duplicates.
function restoreBoundary(head){
 const slots=[18074,18088,18089],{vertices,triangles}=head;
 if(vertices[18073][1]!==1472)throw Error('Changed neck boundary');
 for(const index of slots)vertices.splice(index,0,vertices[18073]);
 for(const t of triangles)for(const index of slots)for(let j=0;j<3;j++)if(t[j]>=index)t[j]++;
 triangles.splice(32673,0,[18071,18073,18074]);
 triangles[32674][1]=18074;
 triangles[32675][1]=18074;
 triangles.splice(32699,0,[17929,18074,18088]);
 triangles[32700][1]=18088;
 triangles.splice(32701,0,[18074,18073,18089],[18074,18089,18088]);
}
export function verifyMedic(model,views){
 const body=model[0],upper=model.filter(m=>m.layer==='jacket');
 const stance=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/medic-stance-04.json',import.meta.url)));
 const {head}=stance;
 const base=initialBody(body),uniform=medicShirt();
 if(hash(roundLobe(base))!==hash(body))throw Error('Changed lobe');
 if(hash(fittedZip(uniform))!==hash(upper))throw Error('Changed zip');
 const cut=rounded(trimPanel(base,(_,y)=>y-head.cutMm));
 const original={vertices:[...cut.vertices],triangles:cut.triangles.map(t=>[...t]),kind:body.kind,name:body.name,layer:body.layer,eyes:body.eyes,anchors:body.anchors};
 restoreBoundary(original);
 const features=model.slice(1,model.indexOf(upper[0]));
 const frozen={body:surface(base),cut:surface(cut),portrait:hash([original,...features]),
  upper:hash(uniform),lower:hash(model.filter(m=>['trousers','boots'].includes(m.layer))),
  nails:hash(model.filter(m=>m.layer==='nails'))};
 const expected={body:previous.base.geometry,cut:head.cut,portrait:head.geometry,
  upper:previous.base.upper,lower:previous.base.lower,nails:previous.checks.geometry};
 for(const key of Object.keys(frozen))if(frozen[key]!==expected[key])throw Error('Medic changed '+key);
 const camera=v=>[v.camera[0],+v.center.toFixed(3),+v.scale.toFixed(7),+v.level.toFixed(3)];
 for(const [id,m] of Object.entries(stance.views)){
  if(hash(camera(views[id]))!==hash(m.current)||hash(camera(views[id].previous))!==hash(m.prior))
   throw Error('Changed camera '+id);
 }
 const hair=model.filter(m=>m.layer==='hair');
 const extent=(parts,init,choose)=>parts.reduce((d,m)=>m.vertices.reduce((v,p)=>choose(v,p[1]),d),init);
 const low=extent(hair,Infinity,Math.min),high=extent(upper,-Infinity,Math.max);
 if(extent(hair,-Infinity,Math.max)!==head.crownMm)throw Error('Medic crop bounds');
 const binding=upper.filter(m=>m.kind==='under');
 if(binding.length!==1)throw Error('Missing turned rib');
 const changed=new Set(upper.filter((m,i)=>hash(m)!==hash(uniform[i])));
 const collar={lowHair:low,top:high,skin:0,hair:0,insert:hash(binding[0]),seams:{},self:0,changed:changed.size,
  lobe:body.lobe.length,upper:hash(upper),body:surface(body)};
 // The rear collar and nape are close in height. Check actual
 // triangles before measuring the closest approach of the two layers.
 const near=hair.filter(m=>m.vertices.some(p=>p[1]<high+12));
 const faces=(pieces,pick)=>pieces.flatMap(m=>m.triangles.map(t=>t.map(i=>m.vertices[i])).filter(t=>t.some(p=>pick(p[1]))));
 // Short nape hairs are dense. Build a tree only on the jacket and
 // query it with each fibre to avoid comparing fibres to one another.
 const limits=pts=>[0,1,2].map(k=>{
  let l=Infinity,h=-Infinity;
  for(const p of pts){l=Math.min(l,p[k]);h=Math.max(h,p[k])}
  return [l,h];
 });
 const tree=tris=>{
  const bounds=limits(tris.flat());
  if(tris.length<6)return {bounds,tris};
  const width=bounds.map(([l,h])=>h-l),k=width.indexOf(Math.max(...width));
  const center=t=>t[0][k]+t[1][k]+t[2][k];
  tris.sort((a,b)=>center(a)-center(b));
  const m=Math.floor(tris.length/2);
  return {bounds,left:tree(tris.slice(0,m)),right:tree(tris.slice(m))};
 };
 const band=tree(faces(upper,y=>y>low-12));
 let gap=12;
 function trace(f,box,node){
  let d=0;
  for(let j=0;j<3;j++){
   const [l,h]=box[j],[x,y]=node.bounds[j];
   d+=Math.max(x-h,l-y,0)**2;
  }
  if(d>gap*gap)return;
  if(node.tris)for(const b of node.tris){
   if(b.every(p=>p[2]>box[2][1]+gap)||b.every(p=>p[2]<box[2][0]-gap))continue;
   const hit=box.every(([l,h],i)=>b.some(p=>p[i]>=l)&&b.some(p=>p[i]<=h));
   if(hit)collar.hair+=crossings({vertices:[...b,...f],triangles:[[0,1,2],[3,4,5]]},()=>true).hits.length;
   gap=Math.min(gap,panelGap(f,b));
  }
  else{trace(f,box,node.left);trace(f,box,node.right)}
 }
 for(const f of faces(near,y=>y<high+12))trace(f,limits(f),band);
 collar.hairGap={tested:near.length,mm:round(gap),capped:gap===12};
 const vertices=[],triangles=[],source=[];
 for(const mesh of [body,...upper]){
  const offset=vertices.length;
  for(const p of mesh.vertices){source.push(mesh);vertices.push(p)}
  for(const t of mesh.triangles)triangles.push(t.map(i=>i+offset));
 }
 const owner=t=>source[t.t[0]];
 crossings({vertices,triangles},t=>t.hi[1]>1305&&t.lo[1]<high+1,
  (a,b)=>owner(a)===body&&owner(b)!==body||owner(b)===body&&owner(a)!==body||changed.has(owner(a))||changed.has(owner(b)),(a,b)=>{
   const m=owner(a),n=owner(b);
   if(m===body||n===body)collar.skin++;
   else if(m===n)collar.self++;
   else{
    const key=[m.name,n.name].sort().join(' / ');
    collar.seams[key]=(collar.seams[key]??0)+1;
   }
  });
 if(collar.self||!Object.keys(collar.seams).length)throw Error('Check rib anchors '+JSON.stringify(collar));
 if(collar.skin||collar.hair)throw Error('Check folded collar '+JSON.stringify(collar));
 return {frozen,collar,fibres:hair.filter(m=>m.fibre).length,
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
 const settings={feet:[[0,125,21],535,307],hips:[[0,821,0],573,478],torso:[[0,1227,14],591,644],
  ear:[v.ear,103,131],gaze:[v.gaze,139,73],jaw:[v.jaw,158,111],collar:[v.collar,215,145]};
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
 const report={actor:'medic',revision:8,study,page:data.page,prior:previous.page,
  geometry:hash(model),parts:model.length,triangles:model.reduce((n,m)=>n+m.triangles.length,0),
  body:model[0].triangles.length,handFaces:model[0].handFaces.length,...verifyMedic(model,views),views:{},details:{},turns:[]};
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
  const v=medicAngle(yaw),{image,pixels,stats}=draw(v);
  let border=0;
  for(let i=0;i<v.width*v.height;i++){
   const x=i%v.width,y=Math.floor(i/v.width);
   if((!x||!y||x===v.width-1||y===v.height-1)&&pixels[4*i+3])border++;
  }
  report.turns.push({yaw,...stats,border});
  turns.push({yaw,frame:image});
 }
 if(digest(readFileSync(join(site,'index.html')))!==data.page)throw Error('Viewer changed during export');
 const html=medicPairs(frames,crops,turns);
 report.comparison=digest(html);
 writeFileSync(page,html,{flag:'wx'});
 writeFileSync(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected MEDIC_08 NEW_REPORT');
 console.log(standingAudit(...process.argv.slice(2)).study);
}
