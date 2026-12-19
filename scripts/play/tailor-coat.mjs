// Construct two open fronts from a fitted torso, working in millimetres.
// Coordinates follow the body. +Z faces out of the chest, +Y is up.
import {frontDepth} from './tailor-features.mjs';
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const clamp=x=>Math.max(0,Math.min(1,x));
const norm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)};
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];

function sample(points,t){
 const u=clamp(t)*(points.length-1),k=Math.min(Math.floor(u),points.length-2);
 return mix(points[k],points[k+1],u-k);
}
function at(points,y){
 const i=points.findIndex(p=>p[0]>=y);
 if(i===-1)return points.at(-1)[1];
 if(i===0)return points[0][1];
 const a=points[i-1],b=points[i];
 return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]);
}
export function grid(name,kind,layer,w,h,fn,flip=false){
 const vertices=[],triangles=[];
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
  const k=vertices.length;
  vertices.push(fn(i/w,j/h));
  if(i&&j)triangles.push([k-w-2,k-w-1,k],[k-w-2,k,k-1]);
 }
 if(flip)for(const t of triangles)t.reverse();
 return {name,kind,layer,vertices,triangles};
}
export function cord(name,kind,layer,points,radius){
 const vertices=[],triangles=[],n=7;
 let up=[0,0,1];
 for(const [j,p] of points.entries()){
  const a=points[Math.max(0,j-1)],b=points[Math.min(j+1,points.length-1)];
  const along=norm(b.map((v,k)=>v-a[k]));
  if(Math.abs(up.reduce((t,v,k)=>t+v*along[k],0))>.99)up=Math.abs(along[0])<.8?[1,0,0]:[0,1,0];
  const width=norm(cross(along,up));
  up=cross(width,along);
  for(let i=0;i<n;i++){
   const angle=2*Math.PI*i/n;
   vertices.push(p.map((v,k)=>v+radius*(up[k]*Math.cos(angle)+width[k]*Math.sin(angle))));
   if(j){
    const k=j*n+i,l=j*n+(i+1)%n;
    triangles.push([k-n,l-n,l],[k-n,l,k]);
   }
  }
 }
 return {name,kind,layer,vertices,triangles};
}

// Each half of the original front now stops at a separate cut edge.
// The back and side seams retain their points. No hidden closed cone
// bridges the neck. The centre line meets below the lowest fastening.
function openFront(shell,opening){
 const n=shell.segments,rows=shell.vertices.length/n,half=n/2;
 const vertices=[],triangles=[],edges=[[],[]];
 const length=n+1;
 for(let r=0;r<rows;r++){
  const row=shell.vertices.slice(r*n,(r+1)*n);
  const gap=at(opening,row[n/4][1]);
  const side=(start,step,sign)=>{
   const points=Array.from({length:n/4+1},(_,i)=>row[start+i*step]);
   if(!gap)return points;
   const limit=Math.min(gap+sign*points.at(-1)[0],.96*sign*points[0][0]);
   const j=points.findIndex(p=>p[0]*sign<=limit);
   if(j<1)throw Error('Outside garment cut '+shell.name);
   const a=points[j-1][0],b=points[j][0],end=(j-1+(sign*limit-a)/(b-a))/(points.length-1);
   return points.map((_,i)=>sample(points,end*i/(points.length-1)));
  };
  const right=side(0,1,1),left=side(half,-1,-1);
  const strip=[...left.reverse(),...row.slice(half+1),...right];
  vertices.push(...strip);
  for(const [j,p] of [strip[0],strip.at(-1)].entries())if(gap)edges[j].push(p);
  if(r)for(let i=1;i<length;i++){
   const k=r*length+i;
   triangles.push([k-length-1,k-length,k],[k-length-1,k,k-1]);
  }
 }
 return {mesh:{...shell,vertices,triangles,segments:length},edges};
}

// Smooth the turned fabric through the measured fold sections. Use
// one-sided tangents at the cut edges so the tips retain their shape.
function curve(rows,t){
 const last=rows.length-1,d=clamp(t)*last,i=Math.min(last-1,Math.floor(d));
 const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],e=rows[Math.min(last,i+2)];
 const v=d-i;
 return b.map((n,j)=>{
  const start=(c[j]-a[j])/(i?2:1),end=(e[j]-n)/(i+1<last?2:1);
  return n+(c[j]-n)*v*v*(3-2*v)+v*(1-v)*((1-v)*start-v*end);
 });
}

// Support the underside on the actual cut cloth. Use an oblique
// projection so the top of the shoulder and chest share one chart.
function collarSupport(shell){
 const sy=.68,cz=Math.sqrt(1-sy*sy);
 const front={vertices:shell.vertices.map(([x,y,z])=>[x,y*cz-z*sy,y*sy+z*cz]),
  triangles:shell.triangles.filter(t=>t.some(i=>shell.vertices[i][1]>1330))};
 // Extend the two lip tangents into the opening for sampling only.
 // A turn crossing that boundary must not drop through the neckline.
 const n=shell.segments;
 for(let i=0;i<14;i++){
  const k=i*n;
  front.triangles.push([k,k+n-1,k+n],[k+n,k+n-1,k+2*n-1]);
 }
 return (p,gap)=>{
  const [x,y,z]=p;
  const depth=frontDepth(front,x,y*cz-z*sy);
  const delta=Math.max(0,depth+gap-y*sy-z*cz);
  return [x,y+sy*delta,z+cz*delta];
 };
}

function collars(out,pattern,layer,shell){
 const support=collarSupport(shell);
 const shirt=layer==='shirt';
 const kind=shirt?'cotton':'facing',edge=shirt?'buttonhole':'binding';
 const {back,fold}=pattern;
 const rear=(u,v)=>{
  const a=Math.PI*u,[x,y,z]=curve(back,v),[sx,sy]=curve(fold[0],v);
  const t=Math.sin(a);
  return [(sx+(x-sx)*t)*Math.cos(a),sy+(y-sy)*t,z*t];
 };
 const stand=grid(layer+' collar stand',kind,layer,48,12,rear,true);
 out.push(stand,{...stand,name:layer+' collar lining',kind:shirt?'cottonShade':'liningDark',
  triangles:stand.triangles.map(t=>t.slice().reverse()),vertices:stand.vertices.map(([x,y,z])=>[x*.991,y-.5,z*.99])});
 out.push(cord(layer+' collar rim',edge,layer,Array.from({length:49},(_,i)=>rear(i/48,1)),1.9));
 for(const sign of [-1,1]){
  const name=(sign===1?'Right ':'Left ')+layer;
  const side=sign>0?shell.segments-1:0;
  const opening=shell.vertices.filter((_,i)=>i%shell.segments===side);
  function draped(u,v){
   const p=curve(fold.map(row=>curve(row,u)),v);
   const roll=Math.sin(Math.PI*v/2)*Math.sin(Math.PI*u);
   if(shirt){
    p[2]+=roll*5+v*v*(sign>0?3:1);
    p[1]+=roll*(sign>0?3:1)+1.6*Math.sin(11*u)*v;
   }else{
    p[0]+=4*roll;
    p[1]+=roll*(5*Math.sin(5*v+u)+sign*1.5);
    p[2]+=roll*(7+1.8*Math.sin(12*u-3*v));
   }
   p[0]*=sign;p[2]+=Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*5;
   const seam=sample(opening,v*(shirt?7.6:9.85)/(opening.length-1));
   const fall=clamp(v*6)*(1-u);
   const start=curve(fold.map(row=>row[0]),v);
   const target=p.map((x,i)=>x+(seam[i]-start[i]*(i===0?sign:1))*fall);
   if(shirt){
    // The open button strip starts 37% down the shirt opening.
    const placket=clamp((v-.37)/.12)*(1-clamp(u/.24));
    target[2]+=3.6*placket+v**4*(11*roll-10*u*u);
    target[1]-=v**4*6*roll;
   }
   const lift=clamp(6*u)*clamp(v*6);
   return support(target,lift*(shirt?6.4:4.4)+2.4*roll);
  }
  // Join the cut edge exactly to the rear stand at the shoulder.
  function point(u,v){
   const top=shirt?.28:.15;
   if(v>=top)return draped(u,v);
   const t=v/top;
   const a=rear(sign===1?0:1,u),b=draped(u,top);
   const p=mix(a,b,t);
   p[1]+=Math.sin(t*Math.PI)*(shirt?5.2:4);
   p[2]+=Math.sin(t*Math.PI)*(shirt?4:1.5);
   return p;
  }
  const front=grid(name+' turn',kind,layer,24,30,point,sign===1);
  // A turned collar has a lining and a rolled lip visible in profile.
  out.push(front,{...front,name:name+' underside',kind:shirt?'cottonShade':'liningDark',
   triangles:front.triangles.map(t=>t.slice().reverse()),vertices:front.vertices.map(([x,y,z])=>[x,y-1,z-1.5])});
  // The crease parallel to the outside edge is a second stitched fold.
  if(!shirt){
   const seam=Array.from({length:32},(_,i)=>{
    const [x,y,z]=point(.785,i/31);
    return [x+sign*1.2,y+.7,z+1];
   });
   out.push(cord(name+' fold seam','binding',layer,seam,1.4));
   out.push(cord(name+' fold thread','waxed',layer,seam.map(([x,y,z])=>[x+sign*.6,y+.6,z+.8]),.55));
  }
  const rim=(s,t)=>[...Array.from({length:20},(_,i)=>point(s,t*i/20)),
   ...Array.from({length:13},(_,i)=>point(s*(1-i/12),t))];
  out.push(cord(name+' rolled edge',edge,layer,rim(1,1),shirt?1.6:2.8));
  out.push(cord(name+' topstitch',shirt?'thread':'waxed',layer,rim(.91,.947).map(([x,y,z])=>[x,y+1,z+1]),.75));
 }
}

// Sewn-on recessed buttons. Use the same placement function as the
// underlying placket, including where the open sides turn outwards.
function button(out,name,[x,y,z],radius){
 const profile=[[.02,1.8],[.57,1.8],[.72,2.8],[.88,3.2],[1,2.2],[1,-.7]];
 out.push(grid(name,'fastener','shirt',24,5,(u,v)=>{
  const a=-u*Math.PI*2,[r,h]=sample(profile,v);
  return [x+radius*r*Math.cos(a),y+radius*r*Math.sin(a),z+h];
 }));
 for(const sign of [-1,1]){
  const axis=[x+1.6*sign,y+.6*sign,z+1.9];
  out.push(grid(name+' hole '+sign,'binding','shirt',10,1,(u,v)=>{
   const a=-u*Math.PI*2;
   return [axis[0]+(.02+1.05*v)*Math.cos(a),axis[1]+(.02+1.05*v)*Math.sin(a),axis[2]];
  }));
 }
 out.push(cord(name+' thread','thread','shirt',[[x-1.6,y-.6,z+2],[x,y,z+2.6],[x+1.6,y+.6,z+2]],.5));
}

function shirtOpening(out,path,sign){
 const label=sign>0?'Right':'Left';
 const point=(u,v)=>{
  const [x,y,z]=curve(path,.37+.63*v);
  const roll=Math.sin(u*Math.PI);
  const fold=clamp((v-.64)/.36)**2;
  return [x+sign*u*(14+5*v)-sign*fold*(6+8*u),
   y-5*u-fold*14,z+1.8+3*roll+3*v+fold*(4+1.5*roll)];
 };
 out.push(grid(label+' open placket','buttonhole','shirt',10,24,point,sign>0));
 for(const u of [.13,.88]){
  const seam=Array.from({length:25},(_,i)=>point(u,i/24));
  out.push(cord(label+' placket stitch '+u,'thread','shirt',seam,.64));
 }
 if(sign>0)button(out,'Open shirt button',point(.55,.51),5.9);
 else out.push(cord('Open shirt buttonhole','binding','shirt',[point(.48,.43),point(.48,.57)],1.14));
}

// Work in a top-down frame to drape each leather tab over the actual
// sleeve cap and jacket seam. The raised edge lies on the same surface.
export function shoulderTabs(jacket,sleeves){
 const out=[];
 const top=m=>({vertices:m.vertices.map(([x,y,z])=>[x,z,y]),
  triangles:m.triangles.filter(t=>t.some(i=>m.vertices[i][1]>1390))});
 const chest=top(jacket);
 for(const m of sleeves){
  const right=m.name==='Right sleeve',sign=right?1:-1;
  const sleeve=top(m),name=(right?'Right':'Left')+' shoulder tab';
  function point(u,v){
   const x=sign*(93+92*u-4*(2*v-1)**2),z=-41+46*v-3*u;
   const y=Math.max(frontDepth(chest,x,z),frontDepth(sleeve,x,z));
   if(!Number.isFinite(y))throw Error('Unseated '+name);
   return [x,y+2+2.35*Math.sin(v*Math.PI),z];
  }
  out.push(grid(name,'facing','jacket',30,12,point,right));
  for(const [inset,kind,r] of [[0,'binding',1.9],[.095,'waxed',.63]]){
   const path=[];
   const along=t=>inset+(1-2*inset)*t;
   for(let i=0;i<30;i++)path.push(point((1-inset/2)*i/30,inset));
   for(let i=0;i<12;i++)path.push(point(1-inset/2,along(i/12)));
   for(let i=30;i>=0;i--)path.push(point((1-inset/2)*i/30,1-inset));
   out.push(cord(name+' '+kind,kind,'jacket',path.map(([x,y,z])=>[x,y+.5,z]),r));
  }
 }
 return out;
}

export function fronts(jacket,pattern){
 const out=[];
 // Offset the cotton towards the body along each horizontal radius.
 // Axial bulk stays within the clearance reserved during draping.
 const shirt={...jacket,name:'Work shirt',kind:'cotton',layer:'shirt',vertices:jacket.vertices.map(([x,y,z])=>{
  const r=Math.max(1,Math.hypot(x,z));
  // Keep extra room over the rear deltoid. The shirt and sleeve
  // interpolate between different cut lines over this convex seam.
  const inset=4-2.85*clamp((-z-8)/22)*clamp((y-1390)/50)*clamp((Math.abs(x)-79)/30);
  return [x*(1-inset/r),y,z*(1-inset/r)];
 })};
 for(const [mesh,key,layer] of [[shirt,'cotton','shirt'],[jacket,'leather','jacket']]){
  const {mesh:cut,edges}=openFront(mesh,pattern[key].opening);
  out.push(cut);
  for(const [i,path] of edges.entries()){
   const name=(i?'Right ':'Left ')+layer;
   out.push(cord(name+' opening',key==='cotton'?'buttonhole':'binding',layer,path,key==='cotton'?2.2:4.4));
   if(key==='cotton')shirtOpening(out,path,i?1:-1);
   if(key==='leather')out.push(cord(name+' zip seam','waxed',layer,path.map(([x,y,z])=>[x+(i?7:-7),y,z+.7]),.95));
  }
  collars(out,pattern[key],layer,cut);
  if(key==='cotton'){
   // Fold a placket over the meeting edges. Follow the shirt's centre
   // line down to the zip so removing the jacket reveals a full shirt.
   const centre=[];
   for(let i=0;i<mesh.vertices.length;i+=mesh.segments){
    const p=mesh.vertices[i+mesh.segments/4];
    if(p[1]<1382)centre.push(p);
   }
   const point=(u,t)=>{
    const [x,y,z]=sample(centre,t);
    return [x+11-22*u,y,z+2+Math.sin(u*Math.PI)];
   };
   out.push(grid('Shirt placket','buttonhole',layer,5,36,point));
   for(const u of [.12,.88])out.push(cord('Shirt stitching '+u,'thread',layer,centre.map((_,i)=>point(u,i/(centre.length-1))),.85));
   for(let j=0;j<5;j++){
    const [x,y,z]=point(.5,.045+j*.213);
    button(out,'Shirt button '+(j+1),[x,y,z],5.5);
   }
  }
 }
 return out;
}

// Compress cloth at the elbow. Heights vary around the sleeve, keeping
// folds on the inner bend shorter than the outer folds.
export function sleeveFold(m){
 const n=m.segments,rolled=m.name==='Turned cuff',right=m.name.startsWith('Right')||rolled;
 const sign=right?1:-1;
 for(let start=0;start<m.vertices.length;start+=n){
  const row=m.vertices.slice(start,start+n);
  const [cx,cz]=row.reduce(([x,z],p)=>[x+p[0]/n,z+p[2]/n],[0,0]);
  for(const p of row){
   const x=p[0]-cx,z=p[2]-cz,a=Math.atan2(z,x*sign),d=Math.hypot(x,z);
   const t=p[1]-(right?1130:1110);
   const pull=rolled?1:Math.exp(-((t/128)**2))+.36*Math.exp(-(((t+192)/98)**2));
   const crease=(t+17*Math.sin(a+.7+t/65)+10*Math.cos(2*a+t/98)-.09*x)*.153;
   const f=pull*(2.1+2.9*Math.sin(crease)+2.2*Math.sin(1.69*crease+a)+1.9*Math.sin(2*a+t/42));
   p[0]+=x*f/d;p[2]+=z*f/d;
  }
 }
}

export function shirtSleeve(m){
 const vertices=[];
 const n=m.segments;
 for(let start=0;start<m.vertices.length;start+=n){
  const row=m.vertices.slice(start,start+n);
  if(row.every(p=>p[1]<1190))break;
  const [cx,cz]=row.reduce(([x,z],p)=>[x+p[0]/n,z+p[2]/n],[0,0]);
  for(const [x,y,z] of row)vertices.push([cx+(x-cx)*.954,y-1.7,cz+(z-cz)*.954]);
 }
 return {...m,name:m.name.replace('sleeve','shirt sleeve'),vertices,layer:'shirt',kind:'cotton',
  triangles:m.triangles.filter(tri=>tri.every(i=>i<vertices.length))};
}

export function pocketSeams(attachments){
 const out=[];
 for(const mesh of attachments.filter(m=>m.kind==='pocket'||m.kind==='flap'&&m.name.endsWith('flap'))){
  const v=mesh.vertices,n=mesh.grid,rows=v.length/n;
  const path=[];
  for(let i=0;i<rows;i++)path.push(v[i*n]);
  path.push(...v.slice(1-n));
  for(let i=rows-2;i>=0;i--)path.push(v[i*n+n-1]);
  out.push(cord(mesh.name+' welt','binding','jacket',path,1.9));
  const inside=path.map(([x,y,z])=>[x+.067*(v[Math.floor(v.length/2)][0]-x),y+3,z+1.5]);
  out.push(cord(mesh.name+' thread','waxed','jacket',inside,.7));
 }
 return out;
}

// Follow the actual measured zip tape, including the change of depth
// over the hem. Split the pull into rails so its slot is a real opening.
export function fasteners(details,hem){
 const list=details.filter(m=>!['Zipper teeth','Zipper pull'].includes(m.name));
 const tape=list.find(m=>m.name==='Zipper tape');
 const centre=tape.vertices.filter((p,i)=>i%tape.grid===2);
 const point=(x,t,d)=>{
  const p=sample(centre,t);
  return [p[0]+x,p[1],p[2]+d];
 };
 for(const side of [-1,1]){
  list.push(cord('Zip border '+side,'binding','jacket',centre.map(([x,y,z])=>[x+side*8,y,z+1]),1.75));
  list.push(cord('Zip stitch '+side,'waxed','jacket',centre.map(([x,y,z])=>[x+side*11,y,z-.8]),.8));
 }
 const teeth={name:'Zipper teeth',kind:'brass',vertices:[],triangles:[]};
 for(let i=0;i<78;i++){
  const width=i%2?4.1:3.5;
  const tooth=grid('Tooth','brass','jacket',4,3,(u,v)=>
   point(width*(1-2*u)+(i%2?1:-1),(i+.78*v)/78,1.2+1.8*Math.sin(Math.PI*v)+.4*Math.sin(Math.PI*u)));
  const start=teeth.vertices.length;
  teeth.vertices.push(...tooth.vertices);
  teeth.triangles.push(...tooth.triangles.map(t=>t.map(id=>start+id)));
 }
 list.push(teeth);
 list.push(grid('Zipper slider','brass','jacket',9,6,(u,v)=>
  point((1-2*u)*(8-2*v),.042*v,3+3*Math.sin(u*Math.PI))));
 const pull=[[0,.014,7],[-4,.02,8],[-5,.072,11],[-4,.083,11],[4,.083,11],[5,.072,11],[4,.02,8],[0,.014,7]];
 list.push(cord('Zipper pull','hardware','jacket',pull.map(p=>point(...p)),1.8));
 const line=(mesh,rise)=>{
  const n=mesh.segments,p=[];
  for(let j=0;j<=n;j++){
   const column=mesh.vertices.filter((_,i)=>i%n===j%n);
   const [x,y,z]=sample(column,rise+.014*Math.cos(4*Math.PI*j/n));
   p.push([x*1.007,y,z*1.009]);
  }
  return p;
 };
 for(const row of [.08,.91]){
  list.push(cord('Hem welt '+row,'binding','jacket',line(hem,row),1.8));
  list.push(cord('Hem thread '+row,'waxed','jacket',line(hem,row>.5?row-.07:row+.07),.86));
 }
 return list;
}
