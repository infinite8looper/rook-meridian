// Neutral fitting only. Move entire swept cross sections so the two
// sides of every seam, including the last edge, stay together.
import {verifyLocks} from './rook-fringe.mjs';
import {referenceViews} from './solve-neutral.mjs';

export function readSweeps(m){
 const {p,e}=m,offset=3*(e.findLastIndex(tag=>tag!==-10)+1);
 const same=(a,b)=>p[a]===p[b]&&p[a+1]===p[b+1]&&p[a+2]===p[b+2];
 if(!offset||offset>=p.length||offset%9||p.length!==3*e.length)throw Error('Missing terminal hair geometry');
 const locks=[];
 let bed=false;
 for(let i=offset;i<p.length;){
  const start=i;
  let sides=3;
  while(sides<=7&&!same(i,i+18*(sides-1)+3))sides++;
  if(sides>7){
   // boothHair joins 88 open columns over 26 rows with one polar fan.
   // This continuous surface belongs to the scalp and must stay fixed.
   const end=i+88*51*9;
   if(bed||end>p.length||!same(i,i+87*18+3)||!same(i+88*18,i+15))throw Error('Unexpected hair foundation');
   bed=true;i=end;continue;
  }
  const stride=18*sides;
  while(i<p.length&&(i===start||same(i,i-stride+15))){
   for(let k=0;k<sides;k++){
    const a=i+18*k,b=i+18*((k+1)%sides);
    if(a+17>=p.length||!same(a,a+9)||!same(a+6,a+12)||!same(a+3,b)||!same(a+6,b+15)||
       i>start&&!same(a,a-stride+15))throw Error('Broken hair ring');
   }
   i+=stride;
  }
  const steps=(i-start)/stride;
  if(steps<2)throw Error('Short sweep');
  locks.push({start,end:i,sides,steps,stride});
 }
 if(!locks.length)throw Error('No swept locks');
 return locks;
}

// Keep a count per studio subsample. With one lock removed, compare
// alternative bends against the very same occluding hair and head.
// Score at native resolution with a small subpixel term to distinguish
// tied proposals. The full DeckRaster render is still the final test.
// Mode +1 commits a lock, -1 removes it, 0 probes without committing.
export function sweepCoverage(view){
 const {cos,sin,scale,level,rollCos,rollSin,mask,width:w,height:h,center}=view;
 const limit=Math.max(0,Math.min(h,Math.ceil(h/2+(level-1500)*scale)));
 const hits=new Uint16Array(w*limit*4),occupied=new Uint8Array(w*limit);
 const x=[],y=[],touched=[];
 function raster(p,from,to,mode){
  let score=0,area=0;
  for(let i=from;i<to;i+=9){
   for(let j=0;j<3;j++){
    const a=-5+836*p[i+3*j],b=1484+836*p[i+3*j+1],d=16+836*p[i+3*j+2];
    const k=16000/(8000-(a*sin+d*cos));
    const u=center-w/2+scale*(d*sin-a*cos),v=scale*(level-b);
    x[j]=w+k*(u*rollCos-v*rollSin)-.5;
    y[j]=h+k*(v*rollCos+u*rollSin)-.5;
   }
   const left=Math.max(0,Math.ceil(Math.min(x[0],x[1],x[2]))),right=Math.min(2*w-1,Math.floor(Math.max(x[0],x[1],x[2])));
   const top=Math.max(0,Math.ceil(Math.min(y[0],y[1],y[2]))),bottom=Math.min(2*limit-1,Math.floor(Math.max(y[0],y[1],y[2])));
   const u=x[1]-x[0],t=x[2]-x[0],q=y[1]-y[0],r=y[2]-y[0],det=u*r-t*q;
   if(!det)continue;
   for(let l=top;l<=bottom;l++)for(let k=left;k<=right;k++){
    const a=((k-x[0])*r-(l-y[0])*t)/det,b=(u*(l-y[0])-q*(k-x[0]))/det;
    if(a<0||b<0||a+b>1)continue;
    const j=l*2*w+k;
    if(mode===-1){
     if(!hits[j])throw Error('Unbalanced sweep coverage');
     if(--hits[j])continue;
    }else if(mode===1){
     if(hits[j]++)continue;
    }else{
     if(hits[j])continue;
     hits[j]=1;touched.push(j);
    }
    const at=(l>>1)*w+(k>>1);
    const count=mode===-1?--occupied[at]:occupied[at]++;
    // Crossing the two-of-four threshold earns .80, each sample .05.
    score+=(mask[at]?1:-1)*(count===1?.85:.05);
    area++;
   }
  }
  for(const j of touched){
   hits[j]=0;
   occupied[(Math.floor(j/(2*w))>>1)*w+((j%(2*w))>>1)]--;
  }
  touched.length=0;
  return {score,area};
 }
 return raster;
}

function shift(lock,source,dest,weight,dx,dy,dz){
 const {stride,start,end}=lock;
 for(let i=start,row=0;i<end;i+=stride,row++){
  for(let a=i;a<i+stride;a+=18)for(let k=0;k<6;k++){
   const w=weight[row+Number(k===2||k>=4)]/836,j=a+3*k;
   dest[j]=source[j]+dx*w;
   dest[j+1]=source[j+1]+dy*w;
   dest[j+2]=source[j+2]+dz*w;
  }
 }
}

export function alignSweeps(head,original,setup,source){
 if(head.pos.some((x,i)=>x!==[-.005,1.484,.016][i])||head.scale.some(x=>x!==.836)||
    head.basis.some((row,i)=>row.some((x,j)=>x!==Number(i===j))))
  throw Error('Expected the standing Rook head frame');
 const m=head.obj.m,locks=readSweeps(m);
 const p=m.p.slice(),scratch=p.slice();
 for(const lock of locks)combEnds(lock,p);
 const targets=referenceViews(original,setup,source);
 const views=targets.map(sweepCoverage);
 for(const draw of views)draw(p,0,p.length,1);
 // Body 6 has a smaller scale than its near-matching three-quarter
 // portrait. Give it enough weight to retain the short side of the part.
 const weights=targets.map(view=>view.name==='body-6'?1.9:1);
 const sums=views.map(()=>0);
 let moved=0;
 for(const [step,centre] of [[2.5,.61],[1.6,.33],[1.25,.81],[1,.5],[.65,.76],[1.35,.48]]){
  for(const lock of locks){
   const {start,end,steps}=lock;
   let exposed=0;
   const baseline=views.map(draw=>{
    const {area,score}=draw(p,start,end,-1);
    exposed+=area;
    return score;
   });
   if(exposed>12){
    const weight=Array.from({length:steps+1},(_,i)=>{
     const t=i/steps;
     return Math.min(1,t*3)*Math.exp(-(((t-centre)/.31)**2));
    });
    // Anchor the root, charge for motion, and penalize regressions
    // more than equal gains in a different view.
    let best=1.25+step*.62,choice;
    for(const [dx,dy,dz] of [[step,0,0],[-step,0,0],[0,step,0],[0,-step,0],[0,0,step],[0,0,-step]]){
     shift(lock,p,scratch,weight,dx,dy,dz);
     let score=0;
     for(let k=0;k<views.length;k++){
      const gain=views[k](scratch,start,end,0).score-baseline[k];
      score+=gain*(gain<0?1.3:1)*weights[k];
     }
     if(score<=best)continue;
     try{verifyLocks(m.p.subarray(start,end),scratch.subarray(start,end),0)}
     catch(error){if(!error.message.startsWith('Reversed hair triangle'))throw error;continue}
     best=score;choice=[dx,dy,dz];
    }
    if(choice){shift(lock,p,p,weight,...choice);moved++}
   }
   views.forEach((draw,k)=>{sums[k]+=draw(p,start,end,1).score-baseline[k]});
  }
  console.log('Sweeps',moved,sums.map(Math.round).join(' '));
 }
 verifyLocks(m.p,p,locks[0].start);
 head.obj.m={...m,p,n:followBend(m,p,locks)};
 return moved;
}

const smooth=(a,b,t)=>{
 const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
 return x*x*(3-2*x);
};
function centers(lock,p){
 const {start,end,steps,stride,sides}=lock;
 return Array.from({length:steps+1},(_,i)=>{
  const q=[0,0,0],a=i===steps?end-stride+15:start+i*stride;
  for(let j=0;j<sides;j++)for(let k=0;k<3;k++)q[k]+=p[a+18*j+k]/sides;
  return q;
 });
}
function eachCorner(lock,fn){
 const {stride,start,end}=lock;
 for(let i=start,row=0;i<end;i+=stride,row++){
  for(let a=i;a<i+stride;a+=18)for(let k=0;k<6;k++)fn(a+3*k,row+Number(k===2||k>=4));
 }
}

// The last few broad cross sections fan out across the collar. Ease
// those sections toward the neck and curl under the visible hairline.
export function combEnds(lock,p){
 const {sides,steps,start,end}=lock;
 if(sides<5)return;
 const path=centers(lock,p);
 const [x,y,z]=path[steps].map((v,j)=>836*v+[0,1484,16][j]);
 const low=smooth(1557,1518,y)*smooth(9,-19,z)*smooth(-75,-35,z)*.43;
 const temple=smooth(-74,-99,x)*smooth(1562,1587,y)*smooth(1621,1599,y)*smooth(8,-12,z);
 if(!low&&!temple)return;
 const span=p.subarray(start,end),old=span.slice();
 const delta=path.map(([u,v,w],i)=>{
  const t=i/steps;
  const tuck=low*smooth(.73,1,t);
  const arc=temple*smooth(.30,.70,t);
  const round=low*smooth(.4,.8,t)*smooth(1,.9,t)*.34;
  const pull=temple*Math.exp(-(((w*836+12)/20)**2))*arc;
  const offset=[-u*.065*tuck+arc*.004,(tuck*3.8+pull*6.7)/836,(-w-.035)*.125*tuck-arc*.003];
  if(i&&i<steps)for(let k=0;k<3;k++)offset[k]+=round*((path[i-1][k]+path[i+1][k])*.5-path[i][k]);
  return [...offset,.46*tuck+.29*arc];
 });
 for(let gain=1;gain>.1;gain*=.5){
  eachCorner(lock,(j,i)=>{
   for(let k=0;k<3;k++){
    const v=old[j-start+k];
    p[j+k]=v+gain*(delta[i][k]+delta[i][3]*(path[i][k]-v));
   }
  });
  try{verifyLocks(old,span,0);return gain}
  catch(error){if(!error.message.startsWith('Reversed hair triangle'))throw error}
 }
 span.set(old);
 return 0;
}

// Rotate softened normals by the change of tangent, retaining the
// original highlight across each elliptical section.
export function followBend(m,p,locks){
 const n=m.n.slice();
 function tangent(path,i){
  const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
  const d=b.map((x,j)=>x-a[j]),length=Math.hypot(...d);
  if(!(length>0))throw Error('Missing sweep tangent');
  return d.map(x=>x/length);
 }
 for(const lock of locks){
  let same=true;
  for(let j=lock.start;j<lock.end;j++)if(m.p[j]!==p[j]){same=false;break}
  if(same)continue;
  const old=centers(lock,m.p),next=centers(lock,p);
  const turns=old.map((_,i)=>{
   const a=tangent(old,i),b=tangent(next,i);
   const v=a.map((_,k)=>a[(k+1)%3]*b[(k+2)%3]-a[(k+2)%3]*b[(k+1)%3]);
   const cos=a.reduce((t,x,k)=>t+x*b[k],0);
   if(!(cos>0))throw Error('Excessive sweep rotation');
   return [...v,cos];
  });
  eachCorner(lock,(j,i)=>{
   const [a,b,c,d]=turns[i],x=m.n[j],y=m.n[j+1],z=m.n[j+2];
   const dot=(a*x+b*y+c*z)/(1+d);
   n[j]=d*x+b*z-c*y+dot*a;
   n[j+1]=d*y+c*x-a*z+dot*b;
   n[j+2]=d*z+a*y-b*x+dot*c;
  });
 }
 return n;
}
