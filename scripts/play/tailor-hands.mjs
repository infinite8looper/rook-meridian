import {skinSurface} from './tailor-surface.mjs';
// Each digit has independent image observations. A hidden profile
// estimate is retained for review, but cannot pull the solve.
const add=(a,b,s=1)=>a.map((x,i)=>x+b[i]*s);
const sub=(a,b)=>add(a,b,-1);
const mix=(a,b,t)=>add(a,sub(b,a),t);
const unit=a=>a.map(v=>v/Math.hypot(...a));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const mean=pts=>pts.reduce((a,p)=>add(a,p,1/pts.length),[0,0,0]);

export function measureHands(pieces,views,hands,locate,heldOut){
 for(const side of ['Right','Left']){
  const {views:names,digits}=hands[side];
  if(names.some(id=>heldOut.has(id)))throw Error('Use only construction views to measure digits');
  const palm=pieces.find(p=>p.name===side+' palm');
  const profile=views[names[1]];
  const sign=side==='Right'?1:-1;
  palm.digits=digits.map(([name,diameter,rows])=>{
   const path=rows.map((row,i)=>{
    const marks={},hidden=new Set();
    for(const [j,id] of names.entries()){
     marks[id]=[Math.abs(row[j*2]),row[2*j+1]];
     if(row[j*2]<0)hidden.add(id);
    }
    return locate(views,side+' '+name+' '+['base','bend','pad'][i],marks,hidden);
   });
   const radius=.5*diameter*(1-sign*path[0].xyz[0]/8000)/profile.scale;
   return {name:side+' '+name,thumb:name==='Thumb',path,radius,sign};
  });
  // Align the lower edge of the palm with the four knuckles. Its
  // longitudinal axis inclines towards the index finger on each hand.
  const roots=palm.digits.filter(d=>!d.thumb).map(d=>d.path[0].xyz);
  const [x,,z]=mean(roots);
  const rake=(roots[0][0]-roots[3][0])/(roots[0][2]-roots[3][2]);
  const end=palm.rings.at(-1);
  end.center[0]=x;end.center[2]=z;
  end.shear=rake*end.depth/end.width;
  if(Math.abs(end.shear)>=.95)throw Error('Check the knuckle directions on '+side);
  const pre=palm.rings.at(-2);
  pre.shear=end.shear*.68;
  pre.center[2]=(pre.center[2]+z)/2;
 }
}

// Interpolate the measured chain using a shared tangent at the bend.
// Radial rows include the two joint pads and a rounded distal end.
function centreline({path,thumb},palm){
 const [a,b,c]=path.map(p=>p.xyz);
 const before=thumb?mix(palm.rings[1].center,a,.23):add(a,unit(sub(a,b)),12);
 const after=mix(b,c,.54);
 if(!thumb)after[0]+=.06*(b[0]-c[0]);
 const points=[before,a,b,after,c];
 const end=unit(sub(c,after));
 return {points,end};
}

function sample(points,t){
 const i=Math.min(points.length-2,Math.floor(t)),s=t-i;
 const a=points[i],b=points[i+1];
 const p=points[Math.max(0,i-1)],q=points[Math.min(points.length-1,i+2)];
 const u=mix(a,b,s*s*(3-2*s));
 return add(add(u,sub(b,p),s*(s-1)*(s-1)/2),sub(q,a),s*s*(s-1)/2);
}

const sat=t=>Math.min(1,Math.max(0,t));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const blend=(a,b,k)=>Math.min(a,b)-.25*k*Math.max(0,1-Math.abs(a-b)/k)**2;

function digitField(d,palm){
 const {points,end}=centreline(d,palm);
 const at=t=>sample(points,t);
 const radii=[[0,1.17],[.6,1.12],[1,1.01],[1.46,.88],[1.84,.91],[2,.96],[2.38,.86],
  [2.77,.81],[3,.86],[3.33,.8],[3.72,.77],[3.92,.72]];
 const arc=radii.map(([t,r])=>[at(t),d.radius*r]);
 const spans=arc.slice(1).map(([b,r],j)=>{
  const [a,q]=arc[j],v=sub(b,a);
  return {a,q,v,s:1/dot(v,v),dr:r-q};
 });
 const bottom=arc.at(-1)[0][1]-d.radius*1.2,top=arc[0][0][1]+d.radius*1.7;
 const nailCenter=at(3.56);
 const across=unit(cross(end,d.thumb?[.1*d.sign,0,1]:[d.sign,0,.36]));
 const normal=unit(cross(across,end));
 return {
  bottom,top,
  field(x,y,z){
   let result=1e3;
   for(const {a,q,v,s,dr} of spans){
    const dx=x-a[0],dy=y-a[1],dz=z-a[2];
    const t=sat((dx*v[0]+dy*v[1]+dz*v[2])*s);
    const u=dx-t*v[0],w=dy-t*v[1],h=dz-t*v[2];
    result=Math.min(result,Math.sqrt(u*u+w*w+h*h)-q-dr*t);
   }
   return result;
  },
  nail(p){
   const r=sub(p,nailCenter);
   return dot(r,normal)>.42*d.radius&&dot(r,normal)<d.radius&&
    (dot(r,end)/(.83*d.radius))**2+(dot(r,across)/(.54*d.radius))**2<=1;
  }
 };
}

export function formHand(palm){
 const rows=palm.rings;
 const [cx,cy,cz]=rows[0].center;
 const fingers=palm.digits.map(d=>digitField(d,palm));
 const crease=rows.at(-1).center[1];
 function field(x,y,z){
  let distance=1e3;
  if(y>crease-22){
   let i=1;
   while(i<rows.length-1&&y<rows[i].center[1])i++;
   const a=rows[i-1],b=rows[i];
   const t=sat((y-a.center[1])/(b.center[1]-a.center[1]));
   const value=(m,n)=>m+(n-m)*t;
   const u=x-value(a.center[0],b.center[0]),v=z-value(a.center[2],b.center[2]);
   const w=value(a.width,b.width)/2,h=value(a.depth,b.depth)/2;
   const shear=value(a.shear||0,b.shear||0);
   const lateral=u/w,frontal=(v/h-shear*lateral)/Math.sqrt(1-shear*shear);
   // Round off the palm below the knuckles. The upper end seats in
   // the wrist and is hidden by the forearm or jacket cuff.
   const cap=Math.max(0,(crease+11-y)/13,(y-cy+3)/14);
   distance=(Math.sqrt(lateral*lateral+frontal*frontal+cap*cap)-1)*Math.min(w,h);
  }
  for(const d of fingers){
   if(y<d.bottom||y>d.top)continue;
   const k=.2+10*sat((y-crease+7)/23);
   distance=blend(distance,d.field(x,y,z),k);
  }
  return distance;
 }
 const bounds=[[cx-115,cx+115],[Math.min(...fingers.map(d=>d.bottom))-7,cy+25],[cz-70,cz+120]];
 const mesh=skinSurface(bounds,2,field);
 const nailFaces=[];
 for(const [i,tri] of mesh.triangles.entries()){
  const p=mean(tri.map(j=>mesh.vertices[j]));
  if(fingers.some(f=>f.nail(p)))nailFaces.push(i);
 }
 return {...mesh,nailFaces,digits:palm.digits,name:palm.name,kind:'hand',displacement:0};
}

// Different sheets imply slightly different wrist angles. The contour
// lattice may place a hand but must not change the lengths of the digits.
// Fit one rotation and translation to corresponding surface samples below
// the knuckles. The polar factor of their covariance gives the rotation.
export function preserveDigits(rest,out,digits){
 const marks=digits.flatMap(d=>d.path);
 const rays=marks.reduce((sum,m)=>sum+m.used.length,0)/marks.length;
 const bottom=Math.min(...rest.map(p=>p[1]));
 const samples=[],targets=[];
 for(const [i,p] of rest.entries())if(p[1]<bottom+95){
  // Three marked directions usually constrain each point, while the
  // outline contributes one proposed placement. Weight the measured
  // shape by the actual number of usable rays for this hand.
  samples.push(p);targets.push(mix(p,out[i],1/(1+rays)));
 }
 const a=mean(samples),b=mean(targets);
 let rotation=[0,1,2].map(i=>[0,1,2].map(j=>samples.reduce((s,p,k)=>
  s+(p[j]-a[j])*(targets[k][i]-b[i]),0)/samples.length));
 for(let pass=0;pass<16;pass++){
  const cof=rotation.map((_,i)=>cross(rotation[(i+1)%3],rotation[(i+2)%3]));
  const det=dot(cof[0],rotation[0]);
  if(!(det>1e-8))throw Error('Collapsed or reflected hand');
  const next=rotation.map((r,i)=>r.map((x,j)=>(x+cof[i][j]/det)/2));
  const error=Math.max(...next.map((r,i)=>Math.hypot(...sub(r,rotation[i]))));
  rotation=next;
  if(error<1e-9)break;
 }
 const map=(p,q)=>{
  const t=sat((bottom+150-p[1])/57);
  if(!t)return q;
  const v=sub(p,a),target=rotation.map((r,j)=>b[j]+dot(r,v));
  return mix(q,target,t*t*(3-2*t));
 };
 for(const [i,p] of rest.entries())out[i]=map(p,out[i]);
 return map;
}
