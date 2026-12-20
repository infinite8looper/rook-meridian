import {doctorTrousers,doctorBoots,band} from './doctor-lower.mjs';
import {grid,cord} from './tailor-coat.mjs';
import {clothRay} from './tailor-twill.mjs';
import {depthField} from './cast-strands.mjs';

const tau=Math.PI*2;
const bell=t=>Math.exp(-t*t);
const round=p=>p.map(x=>+x.toFixed(3));

// Fold all four sides of a raised panel back against the support.
// The face and edge returns share vertices down to the underside.
function fold(name,kind,w,h,fn,flip,layer='trouserTrim'){
 const mesh=grid(name,kind,layer,w,h,(u,v)=>fn(u,v,1),flip);
 const ids=new Map(mesh.vertices.map((p,i)=>[round(p).join(),i]));
 function join(strip){
  const map=strip.vertices.map(p=>{
   const key=round(p).join();
   if(!ids.has(key))ids.set(key,mesh.vertices.push(p)-1);
   return ids.get(key);
  });
  for(const t of strip.triangles)mesh.triangles.push(t.map(i=>map[i]));
 }
 for(const u of [0,1])join(grid(name,kind,layer,1,h,(k,v)=>fn(u,v,k),flip!==(u===1)));
 for(const v of [0,1])join(grid(name,kind,layer,w,1,(u,k)=>fn(u,v,k),flip!==(v===1)));
 return mesh;
}

function pockets(pants){
 const ray=clothRay(pants);
 const front=depthField(pants,p=>p[1]>796);
 const back=depthField({...pants,vertices:pants.vertices.map(([x,y,z])=>[x,y,-z])},p=>p[1]>796);
 const parts=[];
 const seam=(name,w,h,fn,flip)=>parts.push(grid(name,'seam','trouserTrim',w,h,fn,flip));
 // The fly veers towards the wearer's left. The rear join follows the seat.
 for(const rear of [true,false]){
  function placket(u,v,d){
   const x=rear?6*u-3:-2-u*(8+20*Math.sqrt(v)),y=(rear?817:829)+(rear?95:83)*v;
   return [x,y,rear?-back(x,y)-d:front(x,y)+d];
  }
  const label=rear?'Seat seam':'Fly';
  parts.push(fold(label,'facing07',12,36,(u,v,k)=>placket(u,v,.37+1.32*k),true));
  for(const i of [.1,.78])seam(label+' thread '+i,1,36,(u,v)=>placket(i+.09*u,v,2.27),true);
 }
 for(const side of [1,-1]){
  const label=side>0?'Right ':'Left ';
  const leg=(a,y,d)=>{
   const knee=.5+.5*Math.tanh((y-481)/58);
   return ray(side*(113-19*knee),y,35*knee-30,side*Math.cos(a),Math.sin(a),d);
  };
  // Cargo measured at body-3 x707–778 and y480–573. The vertical
  // pleat is on the pouch. Its flap spans both folds below the wrist.
  for(const flap of [false,true]){
   const name=label+'cargo '+(flap?'flap':'pouch');
   function cargo(u,v,k,stitch=0){
    const angle=(u-.5)*(flap?2.03:1.96)+.031;
    const y=flap?744+48*v:605+138*v;
    const pleat=1.35*bell((u-.5)/.17)-1.45*(bell((u-.34)/.022)+bell((u-.66)/.022));
    const d=flap?7.55-4.1*v:4.1+pleat+.89*Math.sin(Math.PI*v);
    return leg(angle,y,.37+k*(d-.37)+stitch);
   }
   const flip=side>0;
   parts.push(fold(name,flap?'flap07':'cargo',40,flap?16:44,cargo,flip));
   for(const i of flap?[.023,.965]:[.021,.31,.673,.968])seam(name+' edge '+i,1,36,(u,v)=>cargo(i+.011*u,.05+.9*v,1,.78),flip);
   for(const i of (flap?[.075,.916]:[.021]))seam(name+' hem '+i,40,1,(u,v)=>cargo(.04+.92*u,i+v*(flap?.03:.011),1,1.04),flip);
  }

  // Rear-1 and rear-2 show clipped corners and two inset topstitch rows.
  function seat(u,v,k,d=0){
   const x=side*(94+(u-.5)*(101-39*Math.max(0,1-v*5))+6*v);
   const y=835+79*v+14*Math.abs(2*u-1)*(1-v);
   return [x,y,-back(x,y)-.35-2.76*k-d];
  }
  parts.push(fold(label+'seat pocket','cargo',32,26,seat,side>0));
  for(const i of [.04,.082,.898,.94])seam(label+'seat line '+i,1,26,(u,v)=>seat(i+.015*u,.14+.85*v,1,.74),side>0);
  for(const i of [.055,.112])seam(label+'seat hem '+i,32,1,(u,v)=>seat(.04+.92*u,i+v*.019,1,.74),side>0);
  const slash=(u,v,k)=>leg(.45+.55*v+.09*u,814+97*v,.46+1.9*k);
  parts.push(fold(label+'slant pocket','facing07',4,44,slash,side>0));
  for(const i of [.11,.74])seam(label+'slant edge '+i,1,44,(u,v)=>slash(i+.14*u,v,1.49),side>0);

  // Double-stitched outer seam and a transverse seam on the front knee.
  for(const cross of [false,true]){
   const name=label+(cross?'knee':'outside');
   const fn=(u,v,k)=>cross?leg(.16+2.8*u,570+13*v+6*Math.cos(tau*u),.52+1.36*k):
    leg(.14*(u-.5)-.059*Math.sin(v*tau),183+419*v,.56+1.3*k);
   const flip=side>0;
   parts.push(fold(name,'facing07',cross?65:4,cross?5:144,fn,flip));
   for(const i of [.17,.69])seam(name+' thread '+i,cross?65:1,cross?1:144,
    (u,v)=>cross?fn(u,i+.11*v,1.51):fn(i+.11*u,v,1.51),flip);
  }
  const ankle=(u,v,d)=>leg(u*tau,171+9*v+2*side,d);
  parts.push(band(label+'trouser hem','facing07','trouserTrim',92,5,(u,v)=>ankle(u,v,1.45),side>0));
  parts.push(band(label+'trouser stitching','seam','trouserTrim',92,1,(u,v)=>ankle(u,.56+v*.16,2.16),side>0));
 }
 return parts;
}

export function doctorLower(body){
 const pants=doctorTrousers(body),boots=doctorBoots();
 const lower=[pants,...boots,...pockets(pants),...footwear(boots)];
 for(const m of lower){
  if(!m.vertices.every(p=>p.every(Number.isFinite)))throw Error('Missing surface on '+m.name);
  m.vertices=m.vertices.map(round);
 }
 return lower;
}

// The profiles show the curved heel counter, the inset vamp seam and
// the two rows of eyelets. The front sheet supplies the cross lacing.
function footwear(boots){
 const parts=[];
 for(const side of [1,-1]){
  const label=side>0?'Right ':'Left ';
  const boot=boots.find(m=>m.name===label+'boot');
  const ray=clothRay(boot),front=depthField(boot);
  const upper=(a,y,d)=>ray(side*116,y,-29,side*Math.cos(a),Math.sin(a),d);
  const patch=(name,kind,w,h,fn,flip=side>0)=>parts.push(fold(label+name,kind,w,h,fn,flip,'bootTrim'));
  const stitch=(name,w,h,fn,flip=side>0)=>parts.push(grid(label+name,'wax','bootTrim',w,h,fn,flip));
  // The welt wraps completely around the base and meets the high heel.
  const welt=(u,v,d)=>upper(u*tau,13.7+v*(8+7*Math.max(0,-Math.sin(tau*u))),d);
  parts.push(band(label+'welt','welt','bootTrim',144,4,(u,v)=>welt(u,v,1.9),side>0));
  parts.push(band(label+'welt stitching','wax','bootTrim',144,1,(u,v)=>welt(u,.61+.13*v,2.66),side>0));
  const counter=(u,v,k)=>{
   const a=-Math.PI-.46+u*(Math.PI+.92),r=Math.max(0,-Math.sin(a));
   return upper(a,23+7*r+(14+26*r**.8)*v,.51+1.69*k);
  };
  patch('heel counter','cap',84,16,counter);
  stitch('heel piping',84,1,(u,v)=>counter(u,.853+.064*v,1.54));
  const spine=(u,v,k)=>upper(-Math.PI*.5+.38*(u-.5),72+87*v,.44+k*1.77);
  patch('heel tab','cap',10,27,spine);
  for(const i of [.09,.81])stitch('heel tab thread '+i,1,27,(u,v)=>spine(i+.09*u,v,1.49));
  const top=depthField({...boot,vertices:boot.vertices.map(([x,y,z])=>[x,z,y])});
  const toe=(u,v,k)=>{
   const x=side*(124+(u-.5)*78),z=104-4*Math.cos(u*tau)+4*v;
   return [x,top(x,z)+.55+1.36*k,z];
  };
  patch('toe cap seam','cap',32,2,toe);
  stitch('toe thread',32,1,(u,v)=>toe(u,v*.34+.42,1.42));

  const center=y=>114+4*bell((y-65)/42);
  function throat(x,y,d){
   const u=side*(center(y)+x);
   return [u,y,front(u,y)+d];
  }
  patch('tongue','tongue',22,52,(u,v,k)=>throat((u-.5)*31,65+93*v,.76+2.0*k),side<0);
  const heights=[72,81,94,108,122,136,150];
  for(const j of [-1,1]){
   patch('facing '+j,'cap',8,52,(u,v,k)=>throat(j*(16+11*u),66+92*v,.55+2.42*k),side*j<0);
   stitch('facing seam '+j,1,52,(u,v)=>throat(j*(25.1+u),67+90*v,3.91),side*j<0);
   for(let i=0;i<heights.length;i++){
    const y=heights[i];
    const ring=band(label+'eyelet '+i+' '+j,'stud07','bootTrim',16,4,(u,v)=>{
     const r=3.75-2.1*v;
     return throat(j*20.65+r*Math.cos(tau*u),y+r*Math.sin(tau*u),3.56+1.23*Math.sin(v*Math.PI));
    },side<0);
    parts.push(ring);
    if(!i)continue;
    const path=Array.from({length:23},(_,k)=>{
     const t=k/22,level=heights[i-1]+t*(y-heights[i-1]);
     const cross=Math.sin(Math.PI*t),instep=bell((level-72)/17);
     const lift=6.98-1.86*cross+2.84*instep+(j===1?4.41+3.86*instep:0)*cross**.74;
     return throat(j*18.8*(1-2*t),level+1.82*(1-2*t),lift);
    });
    const lace=cord(label+'lace '+i+' '+j,'cord','laces',path,1.46);
    for(const k of [0,path.length-1]){
     const id=lace.vertices.push(path[k])-1;
     for(let t=0;t<7;t++){
      const end=[id,k*7+t,k*7+(t+1)%7];
      lace.triangles.push(k?end:end.reverse());
     }
    }
    parts.push(lace);
   }
  }
 }
 return parts;
}
