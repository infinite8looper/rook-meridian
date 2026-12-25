import {checkJaw} from './rook-jaw.mjs';

// Final neutral capture only, after painting and rig checks. A pair of
// reflected quads may share all four corners but use different diagonals.
// Split BOTH diagonals at a common point. Keep each side's UV islands.
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const lerp=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
const unit=a=>a.map(v=>v/Math.hypot(...a));
const point=(p,i)=>[p[3*i],p[3*i+1],p[3*i+2]];
const edge=(a,b)=>a<b?a+';'+b:b+';'+a;
const triangle=(i,k)=>i+k%3;

// Closest approach of two 3D segments. The projected intersection must
// be interior to both, away from the four original vertices.
export function crossing(a,b,c,d){
 const u=sub(b,a),v=sub(d,c),w=sub(c,a);
 const uv=dot(u,v),uu=dot(u,u),vv=dot(v,v),uw=dot(u,w),vw=dot(v,w);
 const den=uu*vv-uv*uv;
 const t=(uw*vv-vw*uv)/den,s=(uw*uv-vw*uu)/den;
 if(!(den>0&&Math.min(t,s,1-t,1-s)>.1))throw Error('Invalid reflected crossing');
 const l=lerp(a,b,t),r=lerp(c,d,s);
 const center=lerp(l,r,.5),base=unit(cross(u,w));
 const first=unit(cross(sub(center,a),w)),last=unit(cross(sub(b,center),sub(c,center)));
 const cosine=Math.min(dot(base,first),dot(base,last));
 if(!(cosine>.95))throw Error('Folded lip surface');
 return {center,t,s,cosine,gap:Math.hypot(...sub(l,r))};
}

const fields={p:3,n:3,c:3,e:1,uv:2,panelUV:3};
const position=(p,i,sign)=>point(p,i).map((v,k)=>Math.round(836000*v*(k?1:sign))).join(',');
const key=(p,i,sign)=>[0,1,2].map(k=>position(p,i+k,sign)).sort().join('/');
function unmatched(p,indices){
 const index=new Set(indices.map(i=>key(p,i,1)));
 return indices.filter(i=>!index.has(key(p,i,-1)));
}

// Match only complete triangles in the fully paired skin region from
// reflectSkin. Local Y is measured from 1484 mm, forward from the head.
function centralSkin(p,end){
 const inside=i=>836*p[3*i+2]>=8&&836*p[3*i+1]>=6&&836*p[3*i+1]<=184;
 const skin=[];
 for(let i=0;i<end;i+=3)if(inside(i)&&inside(i+1)&&inside(i+2))skin.push(i);
 return skin;
}

// Independent of the vertex pairing. Reproject the actual skin with
// DeckRaster and compare its visible depth at opposite pixel centres.
export function reflectedDepth(head,end,render){
 const mesh=head.obj.m,indices=centralSkin(mesh.p,end).flatMap(i=>[i,i+1,i+2]);
 const {boothPortrait,faceFit,openCloth,swatch,studioEye}=mesh;
 const trimmed={boothPortrait,faceFit,openCloth,swatch,studioEye,speechShape:[]};
 for(const [name,width] of Object.entries(fields)){
  trimmed[name]=Float64Array.from({length:indices.length*width},(_,k)=>
    mesh[name][indices[Math.floor(k/width)]*width+k%width]);
 }
 const size=1536,field=.233,axis=size/2+head.pos[0]*size/field;
 const draw={...head,obj:{m:trimmed}};
 const {depth}=render([draw],0,size,size,1.579,field,axis,0,0,true);
 if(depth.length!==size*size)throw Error('Missing skin depth');
 let pairs=0,unpaired=0,maxMM=0,overMicron=0;
 for(let y=0;y<size;y++)for(let x=0;x<size/2;x++){
  const a=depth[y*size+x],b=depth[y*size+size-1-x];
  if(a===0||b===0){
   if(a!==b)unpaired++;
   continue;
  }
  const gap=Math.abs(1000/a-1000/b);
  maxMM=Math.max(gap,maxMM);pairs++;
  if(gap>.001)overMicron++;
 }
 if(!pairs||!Number.isFinite(maxMM))throw Error('Invalid skin depth');
 return {pairs,unpaired,maxMM,overMicron};
}

export function matchSurface(head){
 const m=head.obj.m,{p,n,headFaces}=m;
 if(!head.key.includes('arrival head rook')||!head.scale.every(v=>v===.836)||
    head.jaw||head.rotation?.some((v,i)=>v!==Number(i===3))||!headFaces?.length)
  throw Error('Expected the frozen Rook head');
 const skin=centralSkin(p,headFaces.length);
 const missing=unmatched(p,skin),links=new Map();
 const line=(i,k,s)=>edge(position(p,i+k,s),position(p,triangle(i,k+1),s));
 for(const i of missing)for(let k=0;k<3;k++){
  const id=line(i,k,1);
  if(!links.has(id))links.set(id,[]);
  links.get(id).push([i,k]);
 }
 // Insert the new corners beside the original skin. DeckRaster shades
 // all indices from fineLocks onward as fine hair, regardless of tag.
 const start=headFaces.length,extra=3*missing.length,arrays={};
 const end=p.length/3;
 if(m.fineLocks!==undefined&&!(m.fineLocks>=start&&m.fineLocks<=end))
  throw Error('Invalid fine hair boundary');
 for(const [name,width] of Object.entries(fields)){
  if(m[name].length!==width*end)throw Error('Unexpected head channel '+name);
  const data=new Float64Array((end+extra)*width);
  const at=start*width,src=m[name];
  data.set(src.slice(0,at));
  data.set(src.subarray?src.subarray(at):src.slice(at),(start+extra)*width);
  arrays[name]=data;
 }
 let gapMM=0,minCosine=1;
 for(const [index,i] of missing.entries()){
  const cuts=[0,1,2].filter(k=>!links.has(line(i,k,-1)));
  if(cuts.length!==1)throw Error('Expected one unmatched lip diagonal');
  const [k]=cuts,neighbors=links.get(line(i,k,1));
  if(neighbors.length!==2)throw Error('Open lip diagonal');
  const [j,h]=neighbors.find(([j])=>j!==i);
  const a=i+k,b=triangle(i,k+1),c=triangle(i,k+2),d=triangle(j,h+2);
  const {center,t,s,cosine,gap}=crossing(...[a,b,c,d].map(q=>point(p,q)));
  minCosine=Math.min(minCosine,cosine);gapMM=Math.max(gapMM,836*gap);
  const normal=unit(lerp(lerp(point(n,a),point(n,b),t),lerp(point(n,c),point(n,d),s),.5));
  const tail=start+3*index;
  // Replace a,b,c with a,center,c and append center,b,c. The first
  // copy retains the source ordering and both inherit the same material.
  for(const [name,width] of Object.entries(fields)){
   const source=m[name],out=arrays[name];
   for(let r=0;r<width;r++){
    const u=source[width*a+r],v=source[width*b+r];
    const value=name==='p'?center[r]:name==='n'?normal[r]:u+t*(v-u);
    out[width*b+r]=out[width*tail+r]=value;
    out[width*(tail+1)+r]=v;
    out[width*(tail+2)+r]=source[width*c+r];
   }
  }
  skin.push(tail);
 }
 if(!missing.length||unmatched(arrays.p,skin).length)throw Error('Unpaired facial triangle');
 // This is a frozen render mesh. No donor indices or expression tracks
 // apply to the new corners. DeckRaster uses speechShape to identify eyes.
 const {faceFit,boothPortrait,openCloth,swatch,studioEye}=m;
 head.obj.m={...arrays,faceFit,boothPortrait,openCloth,swatch,studioEye,speechShape:[]};
 if(m.fineLocks!==undefined)head.obj.m.fineLocks=m.fineLocks+extra;
 return {triangles:skin.length,split:missing.length,gapMM,minCosine};
}

const bell=(v,w)=>Math.exp(-((v/w)**2));
function fade(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}

// Ease the cheek into the temple on both sides. The free ear, scar
// texture, eye openings and hair all retain independent detail.
function lateral(x,y,z){
 const u=Math.abs(x);
 const cheek=bell(y-1589,26)*fade(49,74,u)*fade(7,32,z)*fade(72,44,z);
 const hinge=bell(y-1532,19)*fade(41,66,u)*fade(0,27,z)*fade(74,47,z);
 return Math.sign(x)*(-3.6*cheek-.48*hinge)*fade(1490,1508,y)*fade(1668,1645,y);
}
export function shapeCheeks(head){
 const m=head.obj.m,p=m.p.slice(),n=m.n.slice(),end=3*m.headFaces.length;
 if(!head.key.includes('arrival head rook')||!head.scale.every(v=>v===.836)||!end)
  throw Error('Expected neutral Rook');
 for(let i=0;i<end;i+=3){
  const x=836*p[i],y=1484+836*p[i+1],z=836*p[i+2],dx=lateral(x,y,z);
  if(!dx)continue;
  p[i]+=dx/836;
  const a=1+50*(lateral(x+.01,y,z)-lateral(x-.01,y,z));
  const b=50*(lateral(x,y+.01,z)-lateral(x,y-.01,z));
  const c=50*(lateral(x,y,z+.01)-lateral(x,y,z-.01));
  n[i+1]=a*n[i+1]-b*n[i];n[i+2]=a*n[i+2]-c*n[i];
  const length=Math.hypot(n[i],n[i+1],n[i+2]);
  if(!(length>0&&a>0))throw Error('Invalid cheek gradient');
  for(let k=i;k<i+3;k++)n[k]/=length;
 }
 const stats=checkJaw(m.p,p,end);
 head.obj.m={...m,p,n};
 return stats;
}
