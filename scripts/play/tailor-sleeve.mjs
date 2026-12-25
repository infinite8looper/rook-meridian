// Refine the actual sleeve surface after the pattern has been cut and
// eased over the body. Measurements and offsets are in millimetres.
import {project} from './reference-tailor.mjs';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const falloff=(a,b,x)=>{
 const t=clamp((x-a)/(b-a),0,1);
 return t*t*(3-2*t);
};

function edges(view,y){
 const row=view.mask.subarray(y*view.width,(y+1)*view.width);
 const lo=row.indexOf(1);
 return lo<0?null:[lo,row.lastIndexOf(1)+1];
}

// A row can intersect a sleeve, a hand and the torso. An outline
// constrains the outside edge only, and only where the arm is visible.
// Don't tighten the forearm towards a hip or a view of the far sleeve.
export function cutSleeve(m,views){
 const right=m.name==='Right sleeve'||m.name==='Turned cuff';
 const cuff=m.name.endsWith('cuff');
 const {vertices,segments:n}=m;
 const count=vertices.length/n,band=cuff?4:8;
 const targets=['body-1','body-2','body-4','body-6','rear-1','rear-2'].map(id=>views[id]);
 const offsets=new Float64Array(vertices.length);
 const section=Array.from({length:count},(_,j)=>{
  const ring=vertices.slice(j*n,(j+1)*n);
  const [cx,cz]=ring.reduce(([a,b],[x,,z])=>[a+x/n,b+z/n],[0,0]);
  return ring.map(([x,,z])=>{
   const len=Math.hypot(x-cx,z-cz);
   return [(x-cx)/len,(z-cz)/len];
  });
 });
 const initial=vertices.map(p=>p.slice());
 for(let pass=0;pass<band;pass++){
  const sum=new Float64Array(vertices.length),weights=new Float64Array(vertices.length);
  for(let j=0;j<count;j++){
   const start=j*n;
   if(vertices[start][1]>1390)continue;
   for(const v of targets){
    const sign=right===(v.cos>0)?-1:1;
    let at,tip=-Infinity,row;
    for(let k=0;k<n;k++){
     const [x,y]=project(v,vertices[start+k]);
     if(x*sign>tip){tip=x*sign;at=k;row=Math.floor(y)}
    }
    const limits=edges(v,row);
    if(!limits)continue;
    const error=(sign*limits[sign>0?1:0]-tip)/v.scale;
    if(Math.abs(error)>55)continue;
    const [dx,dz]=section[j][at];
    const slope=sign*(dz*v.sin-dx*v.cos);
    if(slope<.4)continue;
    const delta=clamp(error/slope,-15,8);
    for(let k=0;k<n;k++){
     const gap=Math.abs(k-at),arc=Math.min(gap,n-gap);
     if(arc>6)continue;
     const w=Math.exp(-((arc/2.8)**2));
     sum[start+k]+=w*delta;
     weights[start+k]+=w;
    }
   }
  }
  const next=offsets.map((a,i)=>{
   const y=initial[i][1];
   return clamp(a+.48*sum[i]/(.36+weights[i]),-22,7)*falloff(1410,1340,y);
  });
  for(let j=0;j<count;j++)for(let k=0;k<n;k++){
   const i=j*n+k;
   const prev=next[j*n+(k+n-1)%n],after=next[j*n+(k+1)%n];
   const d=.42*next[i]+.16*(prev+after)+.13*((next[i-n]??next[i])+(next[i+n]??next[i]));
   offsets[i]=d;
   vertices[i][0]=initial[i][0]+d*section[j][k][0];
   vertices[i][2]=initial[i][2]+d*section[j][k][1];
  }
 }
}

// Seat the sleeve under the angled turn-up. Follow each column on the
// real folded rim, including its height, rather than cutting horizontally.
export function seatSleeve(sleeve,cuff){
 const n=sleeve.segments,v=sleeve.vertices,w=cuff.vertices;
 if(n!==cuff.segments||w.length<4*n||v.length<11*n)throw Error('Unmatched cuff');
 for(let k=0;k<n;k++){
  const angle=2*Math.PI*k/n;
  const edge=w[k],inside=w[k+2*n];
  const top=v[v.length-11*n+k][1];
  if(top<=edge[1])throw Error('No room for the sleeve above '+cuff.name);
  for(let j=1;j<=10;j++){
   const p=v[v.length-(11-j)*n+k];
   // The last two sections follow the cuff a little way inside.
   const t=Math.max(0,(j-8)/2);
   const level=j<=8?top+(edge[1]-top)*j/8:edge[1]+(inside[1]-edge[1])*t;
   const fit=falloff(36,3,level-edge[1]);
   const inset=5+2*t;
   p[0]+=fit*(edge[0]+(inside[0]-edge[0])*t-inset*Math.cos(angle)-p[0]);
   p[1]=level;
   p[2]+=fit*(edge[2]+(inside[2]-edge[2])*t-inset*Math.sin(angle)-p[2]);
  }
 }
}

// Subdivide only along the length. Keep the same columns so the seam
// can follow the folds all the way from the armhole to the wrist.
export function pleatSleeve(m){
 const n=m.segments,source=m.vertices,rows=source.length/n;
 const vertices=[],triangles=[];
 const rolled=m.name==='Right sleeve',sign=rolled?1:-1;
 const bell=t=>Math.exp(-t*t);
 const ridge=(t,w)=>bell(t/w)-.48*bell((t+1.32*w)/(.8*w));
 for(let j=0;j<=3*(rows-1);j++){
  const h=j/3,i=Math.min(rows-2,Math.floor(h)),t=h-i;
  const row=[];
  for(let k=0;k<n;k++){
   const point=s=>source[clamp(i+s,0,rows-1)*n+k];
   const a=point(-1),b=point(0),c=point(1),d=point(2);
   row.push(b.map((v,l)=>v+.5*t*(c[l]-a[l]+t*(2*a[l]-5*v+4*c[l]-d[l]+t*(3*(v-c[l])+d[l]-a[l])))));
  }
  const [cx,cz]=row.reduce(([a,b],[x,,z])=>[a+x/n,b+z/n],[0,0]);
  for(const [k,p] of row.entries()){
   const x=p[0]-cx,z=p[2]-cz,y=p[1],len=Math.hypot(x,z);
   const a=Math.atan2(z,sign*x),front=z/len,outside=sign*x/len;
   const edge=source[(rows-3)*n+k][1];
   const end=y-edge;
   const tension=.62+.38*outside;
   const elbow=y-1115+16*front-8*Math.cos(2*a);
   let amount=2.1*bell((y-1190)/175)+.96*Math.sin(3*a+y/49)+.76*Math.sin(5*a-y/37);
   if(rolled){
    amount+=tension*(7*ridge(end-13+5*Math.cos(2*a),7)+
     8*ridge(end-38+11*front-6*Math.sin(a*3),9)+
     6*ridge(end-76-22*front+4*Math.sin(a*3),12));
   }else{
    amount+=tension*(6*ridge(elbow-60-22*front,14)+6*ridge(elbow-11+17*front,11)+
     5*ridge(elbow+36-12*front,12)+4*ridge(elbow+83-26*front,16)+
     6*ridge(end-29+15*front,12));
   }
   const r=amount*falloff(1385,1300,y)*falloff(0,12,end);
   vertices.push([p[0]+r*x/len,y,p[2]+r*z/len]);
   if(j){
    const l=j*n+k,b=j*n+(k+1)%n;
    triangles.push([l-n,b-n,b],[l-n,b,l]);
   }
  }
 }
 m.vertices=vertices;m.triangles=triangles;
}
