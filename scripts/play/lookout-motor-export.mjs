// Lantern's watchkeeper. Bake her own fitted 08 material passes and pose.
// The bell shot replaces the neutral palms with the two working grips.
import {readStanding} from './lookout-standing-render.mjs';
import {lookoutDisplay,standingHelpers,finishLookoutStanding} from './lookout-standing-material.mjs';
import {armRow,trunkRow,lookoutJacket,splitJacket,draper} from './lookout-shirt.mjs';
import {cord} from './tailor-coat.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';

function group({layer,kind,control,name}){
 if(kind==='lining'||kind==='reverse')return null;
 if(layer==='base')return kind==='eye'?'eyes':kind;
 if(layer==='nails')return 'nail';
 if(layer==='hair')return {mass:'cap',hair:'hair',ends:'wisps',brows:'brows'}[control];
 if(layer==='trousers'||layer==='boots')return layer;
 if(layer==='jacket'){
  if(kind==='flight')return 'coat';
  if(/neck/.test(name))return 'collar';
  if(/cuff|sleeve|shield/i.test(name)||name.startsWith('Elbow darn'))return 'sleeve';
  if(/^(stud|nickel|steel|teeth)$/.test(kind))return 'hardware';
  return 'trim';
 }
}

// Carve a rounded channel between the centreline of the two facing
// surfaces. Each side receives a complete lining down to the elbow,
// while the top remains a single sewn yoke.
function separate(y,original){
 if(y<975||y>1270)return original;
 const centre=(armRow(y)[0]+trunkRow(y)[0])/2;
 const depth=Math.max(0,y-1254,992-y);
 return (x,z)=>{
  const shell=original(x,z);
  const relief=6.5-Math.hypot(Math.abs(x)-centre,depth);
  return Math.max(shell,relief)+Math.max(0,6-Math.abs(shell-relief))**2/24;
 };
}

// Follow the new armhole with the original paired welt and topstitch.
// Each seven-sided cord uses the old mesh's centreline above the cut.
// The original triangle list includes the two caps after the final ring.
function workingJacket(model){
 const shell=lookoutJacket(separate),{front,back}=draper(shell);
 const index=model.findIndex(m=>m.kind==='flight');
 if(index<0)throw Error('Missing 08 flight jacket');
 model[index]=splitJacket(shell)[0];
 for(const m of model.filter(m=>/^(Front|Rear) shoulder (join|stitch)/.test(m.name))){
  const at=m.name.startsWith('Front')?front:back;
  const count=(m.vertices.length-2)/7;
  if(!Number.isInteger(count))throw Error('Changed shoulder binding');
  const row=Array.from({length:count},(_,i)=>{
   const ring=m.vertices.slice(7*i,7*i+7);
   const [x,y,z]=[0,1,2].map(j=>ring.reduce((sum,p)=>sum+p[j],0)/7);
   const t=Math.max(0,Math.min(1,(1300-y)/40));
   return t?at(x-Math.sign(x)*15*t*t*(3-2*t),y,.98):[x,y,z];
  });
  m.vertices=cord(m.name,m.kind,m.layer,row,m.kind==='welt'?1.84:.79).vertices;
  m.vertices.push(row[0],row.at(-1));
 }
}

// Use the standing fitter's two cross-sections. The shell is continuous
// at the join. Duplicate a shared seam position only to carry its label.
function armhole(a,b,c){
 const x=Math.abs(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3;
 if(y>=1420)return 'coat';
 const [l,r,back,front]=armRow(y),[width,rear,f]=trunkRow(y);
 if(y<1270)return x>(l+width)/2?'sleeve':'coat';
 const sleeve=(Math.hypot((2*x-l-r)/(r-l),(2*z-back-front)/(front-back))-1)*(r-l)/2;
 const core=((Math.abs(x/width)**2.65+Math.abs((2*z-rear-f)/(f-rear))**2.65)**(1/2.65)-1)*width;
 return sleeve<core?'sleeve':'coat';
}

// Keep complete root-to-tip tubes. The triangular cross-sections and the
// colours on them come from the fitted strands, including the outer curls.
function strandFaces(m,step){
 const out=[],last=m.vertices.length-3;
 for(let i=0;i<last;i+=3*step){
  const j=Math.min(last,i+3*step);
  for(let a=0;a<3;a++){
   const b=(a+1)%3;
   out.push([i+a,i+b,j+a],[j+a,i+b,j+b]);
  }
 }
 return out;
}

// A closed support under the curls prevents the silhouette breaking up
// when the view changes. Keep every longitude and the complete hairline.
function foundation(m){
 const columns=196,rows=64;
 if(m.vertices.length!==1+columns*rows)throw Error('Changed lookout curl grid');
 const out=[];
 for(let row=2;row<=rows;row+=2)for(let i=0;i<columns;i++){
  const p=1+(row-1)*columns+i,q=i===columns-1?p-columns+1:p+1;
  if(row===2)out.push([0,p,q]);
  else out.push([p-2*columns,p,q],[p-2*columns,q,q-2*columns]);
 }
 return out;
}
function spacing(label){
 if(label==='skin')return (x,y,z)=>{
  if(Math.abs(x)<30&&Math.abs(y-1552)<14&&z>78)return .22;
  if(Math.abs(Math.abs(x)-29)<21&&Math.abs(y-1615)<15&&z>55)return .64;
  return y>1514&&y<1664&&Math.abs(x)<63&&z>61?1.14:2.3;
 };
 // The leg labels meet the waistband on an arbitrary triangle edge.
 // Preserve the same coordinates on both sides of that split.
 if(label==='trousers'||label.endsWith('-leg'))return (x,y)=>Math.abs(y-669)<13?.2:12;
 const mm={boots:13,trim:4,sleeve:4,hardware:1.5}[label]??3;
 return ()=>mm;
}

export function exportLookout(site,emit,sample,legs){
 const study=readStanding(site);
 workingJacket(study.model);
 study.sheets=readShirtArt(site,['body','rear','face']);
 const finish=Function("'use strict';\n"+[...standingHelpers,finishLookoutStanding].join('\n')+'\nreturn finishLookoutStanding;')();
 const meshes=lookoutDisplay(study.model)(()=>true,()=>[1,1],2,2);
 const chosen=meshes.filter((m,i)=>{
  if(!m.fibre)return true;
  const stride=m.outer?4:m.kind!=='wave'?3:/^(Hairline|Temple|Fringe|Sweep)/.test(m.name)?9:32;
  return i%stride===0;
 });
 // The two crew finishes receive an extra preview switch. The lookout
 // finish takes an optional diagnostics object there, so omit that flag.
 const {parts,pixels}=sample(study,chosen,(...args)=>finish(...args.slice(0,-1)),group);
 for(const {m,label,base} of parts){
  // The working grips include the wrist under each knit cuff.
  if(label==='nail'||label==='hand')continue;
  const leg=label==='trousers'?legs(m):null;
  const faces=m.fibre?strandFaces(m,m.kind==='wave'?4:2):label==='cap'?foundation(m):m.triangles;
  const exact=m.layer==='hair'||['coat','collar','eyes','mouth'].includes(label)||m.kind==='rib';
  const sections=new Map();
  function send(id,t,p,rgb){
   if(!sections.has(id))sections.set(id,{exact,spacing:spacing(id)});
   emit(id,p,rgb,sections.get(id),t);
  }
  for(const [i,t] of faces.entries()){
   const [a,b,c]=t.map(j=>m.vertices[j]);
   if(label==='skin'&&![a,b,c].every(([x,y])=>y>=1470||y>=1392&&Math.abs(x)<80))continue;
   const pigment=(id,corner)=>{
    const start=4*(base+(m.strips?3*i+corner:id));
    return [pixels[start],pixels[start+1],pixels[start+2]];
   };
   const id=leg&&Math.max(a[1],b[1],c[1])<669?leg(t[0]):label==='coat'?armhole(a,b,c):label;
   send(id,t,[...a,...b,...c],t.flatMap(pigment));
  }
 }
 const joints={};
 for(const [key,j]of Object.entries(study.joints))joints[key]=j.surface??j.pupil??j.rest??j.xyz;
 return {joints};
}
