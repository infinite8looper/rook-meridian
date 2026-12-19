import {earSection} from './kade-pinna.mjs';
import {earSegments} from './kade-ear.mjs';
import {cord,grid} from './tailor-coat.mjs';

// The two portraits show different amounts of the lower rim. Roll
// it into the lobe, carrying the piercing with the soft tissue.
function turnLobe([x,y,z]){
 const s=Math.sign(x),a=Math.abs(x);
 const near=bell((y-(s>0?1570:1574))/12)*bell((z-5)/14);
 const helix=bell((y-1583)/11)*bell((z+7)/8);
 const free=Math.max(0,Math.min(1,(a-47)/13));
 const attachment=bell((y-1564)/10)*bell((a-55)/6);
 const curl=bell((y-1581)/9)*bell((z+7)/7);
 const lip=bell((y-1589)/19)*bell((z+9)/13);
 const tragus=bell((y-(s>0?1587:1592))/4.1)*bell((z-13)/4.5);
 return [x+s*free*(-.27*near+1.9*curl+1.85*tragus+(s>0?0:.8)*lip),y+2.9*attachment-free*(.41*near+.22*helix),
  z+free*((s>0?.5:-.9)*near+.81*helix)];
}

// Find the posterior surface of the lobe at the end of the post.
// The thickness and angle of the two lobes are different.
export function studBack(ear,stud){
 const side=ear.name.split(' ')[0];
 const p=stud.vertices[0].map((a,i)=>(a+stud.vertices.at(-1)[i])/2);
 const x=p[0]-Math.sign(p[0])*1.65,y=p[1];
 let z=Infinity;
 for(const tri of ear.triangles){
  const [[a,b,c],[d,e,f],[g,h,i]]=tri.map(k=>ear.vertices[k]);
  const det=(d-a)*(h-b)-(e-b)*(g-a);
  if(Math.abs(det)<1e-10)continue;
  const u=((x-a)*(h-b)-(g-a)*(y-b))/det,v=((d-a)*(y-b)-(e-b)*(x-a))/det;
  if(u>=0&&v>=0&&u+v<=1)z=Math.min(z,c+u*(f-c)+v*(i-c));
 }
 if(!Number.isFinite(z)||z>=p[2])throw Error(side+' earring misses lobe');
 const post=cord(side+' stud post','hardware','band',[p,[x,y,z-1.15]],.44);
 function disc(name,r,d,c,finish){
  const part=grid(side+name,'hardware','band',20,12,(u,v)=>{
   const a=u*2*Math.PI,b=v*Math.PI;
   return [x+r*Math.sin(b)*Math.cos(a),y+r*Math.sin(b)*Math.sin(a),c+d*Math.cos(b)];
  },true);
  return {...part,finish};
 }
 return [{...post,finish:'stud'},disc(' stud back',1.84,.84,z-.24,'stud'),
  disc(' clutch',.87,.6,z-1.12,'stud inset')];
}
// Register the return behind the ear to the front and three-quarter
// outlines. The sides have different lengths, tilt and thickness.
// Each row contains height, then x and z in mm on each side.
const edge=[
 [1640,72,-31,-67,-30],[1621,85,-33,-78,-32],
 [1608,91,-32,-84,-31],[1597,87,-30,-82,-29],
 [1585,82,-28,-75,-25],[1578,79,-24,-73,-22],
 [1569,73,-19,-67,-17],[1562,68,-14,-61,-13],
 [1554,60,-11,-55,-10],[1547,49,-10,-45,-11]
];
function trace(t,side){
 const h=(edge.length-1)*t,i=Math.min(Math.floor(h),edge.length-2),u=h-i;
 const p=edge[Math.max(0,i-1)],a=edge[i],b=edge[i+1],q=edge[Math.min(edge.length-1,i+2)];
 return (side>0?[1,0,2]:[3,0,4]).map(k=>a[k]+u*u*(3-2*u)*(b[k]-a[k])+
  .5*u*(1-u)*((1-u)*(b[k]-p[k])-u*(q[k]-a[k])));
}
export function behindEar(side){
 const locks=[];
 for(let j=0;j<48;j++){
  const fine=j>=26,f=(j*.618034)%1,phase=side*4+2.371*j;
  const {cos,sin,PI}=Math,vertices=[],triangles=[];
  for(let i=0;i<=36;i++){
   const t=i/36;
   const [x,y,z]=trace(t,side);
   const drift=sin(phase+t*6.4),fan=sin(PI*t);
   const flare=sin(phase*1.48+10*t)*fan;
   const px=x+side*(2.1*drift+cos(2*phase)-11*f-4+fan*(fine?4:0)+2*flare);
   const py=y+3.45*cos(phase+4*t)+(12*sin(j*2.18)+5)*t*t;
   const pz=z+2.6*sin(2*phase+9*t)+8*(f-.5)-3*fan;
   const width=(fine?.27:.95+.43*sin(phase))*(1-.99*t**3);
   for(let l=-1;l<=1;l++){
    const n=vertices.length;
    vertices.push([px+side*(l*width+(1-l*l)*width*.56),py,pz-width*l*1.16]);
    if(i&&l>-1)triangles.push([n-4,n-3,n],[n-4,n,n-1]);
   }
  }
  if(side>0)for(const face of triangles)face.reverse();
  locks.push({name:'Hair guide return '+side+' '+j,kind:'hair',layer:'hair',
   finish:j%5===2?'umber':'nape',vertices,triangles});
 }
 return locks;
}

const bell=x=>Math.exp(-x*x);
// Contours in the oblique portraits bulge at the zygomatic arch
// and pull in sharply just above the jaw. Change the shared section
// through both cheeks. Keep the lip surface and the orbits fixed.
export function malar([x,y,z]){
 const u=x-1.687,a=Math.abs(u),s=Math.sign(u);
 if(y<1500||y>1610||z<40||a<12)return [x,y,z];
 const cut=bell((a-52)/16)*bell((y-1575)/14.5)*bell((z-91)/17);
 const lower=bell((a-37)/11)*bell((y-1542)/13)*bell((z-88)/13);
 const turn=bell((a-28)/11)*bell((y-1519)/11)*bell((z-89)/13);
 const ease=Math.min(1,(a-12)/14,(1610-y)/14,(y-1500)/8,(z-40)/20);
 return [x+s*ease*(-3.6*cut+1.9*lower-1.2*turn),y,z+ease*(-1.35*cut+.48*lower)];
}
export function refineHead(model){
 const head=model.find(m=>m.name==='Kade head and hands');
 if(head)head.vertices=head.vertices.map(malar);
 for(const ear of model.filter(m=>m.finish==='ear')){
  const side=ear.name.split(' ')[0];
  const stud=model.find(m=>m.name===side+' silver stud');
  const inset=model.find(m=>m.name===side+' stud centre');
  ear.vertices=ear.vertices.map(turnLobe);
  // Smooth around the free edge, wrapping across the duplicated
  // seam. Keep the concave structures in the bowl above it intact.
  const w=earSegments+1;
  for(let n=0;n<6;n++){
   const row=ear.vertices;
   ear.vertices=row.map((v,i)=>{
    if(i<w||i>=row.length-w||v[1]>1590)return v;
    const k=i%w,prev=row[k?i-1:i+w-2],next=row[k===w-1?i-w+2:i+1];
    const weight=.2*Math.min(1,(1590-v[1])/13);
    return v.map((x,j)=>x+weight*(prev[j]+next[j]+row[i-w][j]+row[i+w][j]-4*x));
   });
  }
  ear.vertices=ear.vertices.map(earSection);
  const p=stud.vertices[0],q=turnLobe(p);
  for(const m of [stud,inset])m.vertices=m.vertices.map(v=>v.map((x,k)=>x+q[k]-p[k]));
  model.push(...studBack(ear,stud));
 }
 for(const m of model)if(m.layer==='hair'){
  for(const p of m.vertices){
   const [x,y,z]=p;
   const t=bell((y-1549)/16)*bell((z+56)/19)*bell((Math.abs(x)-41)/18);
   p[0]+=(x>0?-4:10)*t;
  }
 }
 model.push(...behindEar(1),...behindEar(-1));
 for(const m of model)if(m.layer==='hair'){
  for(const p of m.vertices){
   const [x,y,z]=p,s=Math.sign(x);
   const back=Math.min(1,Math.max(0,(-z-5)/11));
   const tuck=bell((y-(s>0?1573:1576))/15)*bell((Math.abs(x)-68)/18);
   p[0]-=s*back*tuck*5.35;
   // Brush the ends of the sideburns forward, clearing the tragus.
   const tip=bell((y-1585)/15)*bell((Math.abs(x)-61)/14)*bell((z-19)/12);
   p[2]+=(s>0?5.7:8)*tip;
   p[1]+=(s>0?2.2:4)*tip;
  }
 }
 return model;
}
