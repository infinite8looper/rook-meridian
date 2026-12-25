// Senet's load-bearing leather, fitted over the finished 04 field shirt.
// The strap chart runs from the front belt, over the shoulder, through
// the rear keeper and down to the opposite side of the belt.
import {patternRow} from './cast-pattern.mjs';
import {grid} from './tailor-coat.mjs';
import {strip,seam,binding} from './senet-stitch.mjs';
const {PI,abs,sin,cos,exp,hypot,max}=Math;
const tau=2*PI;
const mix=(a,b,t)=>a+(b-a)*t;
const bell=t=>exp(-t*t);
const unit=p=>p.map(x=>x/hypot(...p));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const delta=(a,b)=>a.map((x,i)=>x-b[i]);
const move=(p,q,t)=>p.map((x,i)=>x+q[i]*t);

// Longitudinal station, inner edge XYZ, outer edge XYZ. Across the
// shoulder the two edges turn at different heights. Down the back the
// diagonal cut offsets their heights to preserve the strap width.
const route=[
 [0,83,1093,111,109,1093,91],
 [37,85,1130,110,112,1130,89],
 [91,89,1183,114,118,1183,93],
 [135,92,1221,133,122,1221,111],
 [173,93,1259,145,124,1259,122],
 [214,95,1298,131,127,1298,107],
 [247,96,1326,108,131,1326,95],
 [292,96,1368,86,133,1368,82],
 [327,97,1399,65,133,1399,64],
 [356,97,1425,50,132,1420,47],
 [378,96,1443,37,131,1436,34],
 [404,96,1454,15,131,1446,12],
 [440,95,1457,-20,131,1449,-23],
 [478,92,1455,-58,128,1447,-59],
 [502,88,1447,-79,124,1437,-78],
 [523,81,1430,-94,116,1418,-91],
 [565,62,1395,-102,93,1378,-101],
 [612,35,1356,-112,64,1336,-107],
 [661,8,1314,-113,37,1294,-111],
 [702,-14,1279,-113,14,1259,-112],
 [747,-41,1242,-106,-13,1222,-106],
 [798,-69,1199,-94,-42,1179,-96],
 [849,-97,1157,-72,-70,1138,-85],
 [882,-110,1128,-56,-85,1113,-71],
 [903,-113,1106,-47,-89,1096,-68]
];
function strap(s,u,t){
 const [a,b,c,d,e,f]=patternRow(route,t);
 const y=mix(b,e,u);
 const front=t<330;
 const pocket=front&&s<0?10.3*bell((y-1278)/45)*(1-u):0;
 const yoke=3.7*bell((t-577)/39);
 const crossOver=!front&&s>0?6*bell((t-702)/60):0;
 const camber=sin(PI*u)*(front?3.55:-1.36);
 return [s*(mix(a,d,u)+3.4*bell((t-316)/46)),y,mix(c,f,u)+pocket-crossOver+camber-yoke];
}
function belt(a,v,h=0){
 const x=sin(a),z=cos(a),y=1089+(v-.5)*37-3*cos(a*2)+1.9*sin(a)+5*max(0,-z)**2;
 const r=(abs(x/132)**2.44+abs(z/106)**2.44)**(-1/2.44);
 const depth=r+h+1.7*(2*v-1)**2+1.3*cos(a)+3.7*max(0,-z)**9;
 return [x*depth,y,19+z*depth];
}

// A rigid fitting takes its plane from the two tangents at the centre,
// never by projecting each corner independently onto the soft webbing.
function frame(p,right,up){
 const r=unit(delta(right,p)),n=unit(cross(r,delta(up,p))),v=cross(n,r);
 return (x,y,h=0)=>move(move(move(p,r,x),v,y),n,h);
}
function rectangle(a,b,r){
 // Round corners at a fixed radius. The longer runs need more than a
 // single chord so a loop can turn with a cover or lie over a seam.
 const points=[];
 for(let i=0;i<4;i++){
  const sx=i===0||i===3?1:-1,sy=i<2?1:-1;
  for(let j=0;j<=5;j++){
   const t=(i+j/5)*PI/2;
   points.push([sx*(a-r)+r*cos(t),sy*(b-r)+r*sin(t)]);
  }
  const steps=Math.ceil(((i%2?b:a)-r)/4);
  const [x,y]=points.at(-1);
  for(let j=1;j<steps;j++)points.push(i%2?[x,y*(1-2*j/steps)]:[x*(1-2*j/steps),y]);
 }
 points.push(points[0]);
 return points;
}
function fittings(out){
 const line=(name,kind,n,f,r)=>out.push(seam(name,kind,'harness',n,f,r));
 const wire=(name,kind,points,r)=>out.push(binding(name,kind,'harness',points,r));
 const patch=(name,kind,w,h,f,flip=false)=>out.push(grid(name,kind,'harness',w,h,f,flip));
 const clasp=(label,at,w,h,prong=true)=>{
  const trace=rectangle(w/2,h/2,3.8);
  wire(label+' frame','metal',trace.map(([x,y])=>at(x,y,4.5)),2.26);
  if(prong){
   // Two folds wrap around the axle with a slot in the middle for the pin.
   for(const k of [-1,1]){
    const fold=(u,v)=>{
     const [y,z]=patternRow([[0,-5,-2.2],[.27,-2.42,4.6],[.5,0,6.19],[.73,2.42,4.6],[1,5,-2.2]],v);
     return at(k*mix(2.8,w*.34,u),y,z);
    };
    patch(label+' wrap '+k,'strap',5,16,fold,k<0);
    line(label+' turn '+k,'edge',16,t=>fold(1,t),.75);
   }
   line(label+' spindle','iron',12,u=>at(w*(u-.5),0,4.8),1.62);
   line(label+' pin','metal',9,t=>at(.6*sin(t*PI),t*(h*.5+1),5.3+1.4*t),1.39);
  }
 };
 const stud=(label,at,size=3.4)=>{
  const rows=[[1,-1.6],[1,.4],[.83,1.2],[.64,1.25],[.52,.67],[.27,.36],[0,.38]];
  out.push(strip(label,'metal','harness',18,rows.length-1,(u,v)=>{
   const [r,h]=rows[Math.round(v*(rows.length-1))];
   return at(size*r*cos(tau*u),size*r*sin(tau*u),h);
  },false,true));
 };
 return {line,wire,patch,clasp,stud};
}

function adjusters(tools,label,s,at){
 const {line,patch,clasp,stud}=tools;
 for(const [id,t,width,height] of [['lower',102,36,16],['chest',199,41,19],
  ['shoulder',316,40,20],['rear',572,40,19],['back',808,37,15]]){
  const offset=id==='shoulder'?1.65:.32;
  const p=at(.5,t,offset);
  const local=frame(p,at(.5+.1*s,t,offset),at(.5,t+4,offset));
  clasp(label+' '+id,local,width,height);
  if(id==='lower'||id==='back')continue;
  const keeper=(u,v,h=0)=>at(u,t-39+v*14,1.48+1.3*sin(v*PI)+h);
  patch(label+' '+id+' keeper','strap',16,6,keeper,s<0);
  for(const v of [0,1])line(label+' '+id+' binding '+v,'edge',20,u=>keeper(u,v),1);
  const hole=(y,r)=>at(.5+s*.054*cos(tau*r),y+2*sin(tau*r),.47);
  for(const n of [-1,1])line(label+' '+id+' punch '+n,'iron',14,r=>hole(t+n*18,r),.81);
 }
 for(const [id,t] of [['front',21],['rear',877]]){
  stud(label+' anchor '+id,frame(at(.5,t,.6),at(.5+s*.08,t,.6),at(.5,t+4,.6)),3.87);
 }
 // The inner fork is joined under the lower slider and tucked behind
 // the waist belt, leaving a small triangular opening over the shirt.
 const fork=(u,v,h=0)=>{
  const [x,y,z]=patternRow([[0,53,1095,126],[.32,68,1124,123],[.71,85,1154,116],[1,100,1181,106]],v);
  return [s*(x+(u-.5)*22),y-(u-.5)*10,z-(u-.5)*12+h+1.8*sin(u*PI)-8*bell(v/.184)];
 };
 patch(label+' fork','strap',12,32,fork,s<0);
 for(const i of [0,1]){
  line(label+' fork edge '+i,'edge',32,t=>fork(i,t),1.4);
  line(label+' fork seam '+i,'linen',32,t=>fork(.15+.7*i,t,.41),.46);
 }
}
function backKeeper({patch,line}){
 const at=(u,v,h=0)=>{
  const y=1264+46*(v-.5);
  const width=23+7*(2*v-1)**2;
  return [-width*(2*u-1),y,-119.2-.145*(y-1268)-1.7*sin(PI*u)-h];
 };
 patch('Back reinforcement','strap',20,14,at);
 for(const i of [0,1]){
  line('Keeper side '+i,'edge',16,t=>at(i,t),1.49);
  line('Keeper edge '+i,'edge',22,t=>at(t,i),1.52);
  line('Keeper stitch '+i,'linen',24,t=>at(.05+t*.9,.083+i*.83,.55),.56);
  line('Cross reinforcement '+i,'linen',28,t=>at(.08+.84*t,.08+.84*(i?1-t:t),.55),.62);
 }
}
function beltHardware({patch,line,clasp,stud}){
 const local=(a,v=.5,h=1)=>frame(belt(a,v,h),belt(a+.017,v,h),belt(a,v+.15,h));
 clasp('Front belt buckle',local(.045),33,39,false);
 line('Buckle tongue','metal',14,t=>local(.045)(17-36*t,2.2,4.4+1.7*sin(PI*t)),1.58);
 clasp('Rear belt slider',local(PI),14,39,false);
 for(const s of [-1,1]){
  const label=s>0?'Right':'Left';
  const tail=(u,v,h=0)=>{
   const t=abs(2*v-1);
   return belt(s*mix(.09,.54-.04*t**4,u),.055+.89*v,2.4+h);
  };
  patch(label+' belt tongue','strap',20,10,tail,s<0);
  line(label+' tongue binding','edge',18,t=>tail(1,t),1.11);
  for(const v of [0,1])line(label+' tongue seam '+v,'linen',24,t=>tail(t,.085+.83*v,.44),.51);
  for(const [id,a,r] of [['front',.267,.051],['hip',.949,.092],['back',2.21,.103],['rear',2.87,.046]]){
   const back=id==='back',height=back?1.48:1.09;
   const loop=(u,v,h=0)=>belt(s*a+r*(2*u-1),.5+(v-.5)*height,4.3+1.4*sin(PI*u)+h);
   patch(label+' '+id+' belt loop','strap',10,14,loop);
   for(const i of [0,1])line(label+' '+id+' loop side '+i,'edge',16,t=>loop(i,t),1.27);
   // Double the ends over the edge of the belt. Sink the tips into
   // the belt leather so the return also holds the underside of the bail.
   for(const v of [0,1]){
    patch(label+' '+id+' return '+v,'edge',10,6,(u,t)=>{
     const y=mix(.5+(v-.5)*height,.04+.92*v,t**3);
     const h=mix(4.3+1.4*sin(PI*u),-1.32,t);
     return belt(s*a+r*(2*u-1),y,h);
    },v===0);
   }
   if(id==='hip'||back){
    for(const i of [0,1])stud(label+' '+id+' loop rivet '+i,local(s*a,.5+height*(i-.5)*.59,6));
    if(back)clasp(label+' rear belt bail',local(s*a,-.162,3.2),28,13,false);
   }
  }
  for(let i=0;i<4;i++){
   const a=s*(2.44+.096*i);
   line(label+' belt punch '+i,'iron',14,t=>belt(a+.018*cos(tau*t),.5+.06*sin(tau*t),.54),.94);
  }
 }
}

// A leather tablet sleeve and a smaller paper notebook, carried in a
// gusseted case. Local X runs along the belt. +Z faces out from her hip.
function notebook(out,{patch,wire,line,clasp,stud}){
 const a=.485,c=cos(a),s=sin(a);
 const place=(x,y,z=0)=>{
  const d=z-.065*y;
  return [-110+x*c-d*s,1063+y+.065*z,131+x*s+d*c];
 };
 function volume(name,kind,x,y,z,w,h,d,r,bevel){
  const order=rectangle(w/2,h/2,r),n=order.length-1;
  const ring=(u,k,b)=>{
   const [i,j]=order[Math.round(u*n)];
   return place(x+i*(1-2*b/w),y+j*(1-2*b/h),z+k);
  };
  const rows=[[-d/2,bevel],[-d/2+.3*bevel,.33*bevel],[-d/2+bevel,0],
   [d/2-bevel,0],[d/2-.3*bevel,.33*bevel],[d/2,bevel]];
  out.push(strip(name,kind,'harness',n,5,(u,v)=>ring(u,...rows[Math.round(v*5)])));
  for(const side of [-1,1])out.push(strip(name+(side===1?' face':' back'),kind,'harness',n,1,(u,v)=>
   v?place(x,y,z+side*d/2):ring(u,side*d/2,bevel),side<0,true));
 }
 function around(label,kind,y,z,w,h,r,size){
  wire(label,kind,rectangle(w/2,h/2,r).map(([i,j])=>place(i,y+j,z)),size);
 }
 volume('Case back','case',0,0,-16,84,130,9,9,2.2);
 around('Case rolled lip','edge',0,-12,79,124,8,1.8);
 around('Case back seam','linen',0,-11,73,119,7,.57);
 volume('Slate','slate',0,-1,-6,73,107,10,5,1.6);
 volume('Book rear board','cover',-1,2,1,66,113,4,4,1.25);
 volume('Book signatures','paper',-1,2,10,63,109,15,3,1.5);
 volume('Book front board','cover',-1,-1,19,67,106,4,4,1.3);
 volume('Book spine','tab',-32,2,10,7,111,22,3,1.68);
 for(const k of [5,8,11,14]){
  line('Endpaper '+k,'leaf',16,t=>place(-29+57*t,56.55,k+.31*sin(PI*t)),.29);
  line('Page edge '+k,'leaf',20,t=>place(30.51,8+44*t,k-.35*t),.23);
 }
 around('Cover tooling','edge',-1,21,59,98,4,.85);
 around('Cover inlay','tab',-1,21,55,94,3,.6);
 for(const k of [-1,1]){
  const flap=(u,v)=>place(k*(36+3*u-2.3*sin(PI*u)),mix(-51,14,v),mix(-13,27,u));
  patch('Folded gusset '+k,'case',16,22,flap,k>0);
  line('Case mouth '+k,'edge',20,t=>flap(t,1),1.25);
  line('Folded seam '+k,'edge',22,t=>flap(.57,t),1.22);
 }
 volume('Satchel foot','case',0,-52,6,76,9,42,4,2.3);
 volume('Pocket face','case',0,-20,24.5,79,70,6,6,1.48);
 around('Pocket edge','edge',-20,27.5,76,68,6,1.35);
 around('Pocket stitches','linen',-20,27.8,69,61,5,.61);
 volume('Rim reinforcement','strap',0,5,29,81,19,4,3,1.3);
 for(const v of [-1,1])line('Rim sewing '+v,'linen',20,t=>place(76*(t-.5),5+v*6.5,31),.47);
 const on=(x,y,z)=>(i,j,k)=>place(x+i,y+j,z+k);
 for(const x of [-33,-17,17,33])stud('Case rivet '+x,on(x,4,31.4),1.95);
 volume('Stamped latch','tab',-2,-18,32.4,18,68,4.3,7,1.47);
 clasp('Case hasp',on(-2,-21,32.9),21,18);
 stud('Latch button',on(-2,-21,37.6),3.2);
 // The case hangs on a broad folded loop around the left belt slide.
 for(const x of [-18,15]){
  const hitch=(u,v)=>{
   const [y,z]=patternRow([[0,3,-18],[.2,11,-31],[.55,31,-38],[.8,48,-26],[1,55,-17]],v);
   return place(x+16*(u-.5),y,z+u*3+(x>0?4:0)*sin(PI*v));
  };
  patch('Case hitch '+x,'edge',6,20,hitch,true);
  for(const side of [0,1])line('Hitch binding '+x+' '+side,'edge',24,t=>hitch(side,t),1.4);
 }
}

export function senetHarness(){
 const out=[],tools=fittings(out);
 const {patch:panel,line}=tools;
 const loop=(name,kind,w,h,fn,flip=false,pole=false)=>out.push(strip(name,kind,'harness',w,h,fn,flip,pole));
 loop('Waist belt','saddle',152,12,(u,v)=>belt(tau*u,v));
 loop('Belt inside','edge',152,8,(u,v)=>belt(tau*u,v,-3),true);
 for(const v of [0,1]){
  loop('Turned belt edge '+v,'edge',152,3,(u,t)=>belt(tau*u,v,-3*t),v===0);
  line('Belt binding '+v,'edge',166,u=>belt(tau*u,v),1.21);
  line('Belt stitching '+v,'linen',222,u=>belt(tau*u,.105+.79*v,.4),.53);
 }
 for(const s of [1,-1]){
  const label=s>0?'Right':'Left';
  const at=(u,t,h=0)=>{
   const p=strap(s,u,t);
   if(!h)return p;
   const across=delta(strap(s,u+.001,t),p);
   const along=delta(strap(s,u,t+.1),strap(s,u,t-.1));
   return move(p,unit(cross(across,along)),s*h);
  };
  adjusters(tools,label,s,at);
  const point=(u,v,h)=>at(u,903*v,h);
  panel(label+' shoulder strap','saddle',12,256,(u,v)=>point(u,v,0),s<0);
  panel(label+' strap underside','edge',12,256,(u,v)=>point(u,v,-2.8),s>0);
  for(const u of [0,1]){
   panel(label+' strap return '+u,'edge',3,256,(k,v)=>point(u,v,-2.8*k),(s>0)!==!!u);
   line(label+' raw edge '+u,'edge',256,v=>point(u,v,0),1.14);
   line(label+' harness stitch '+u,'linen',310,v=>point(.11+.78*u,v,.38),.51);
  }
 }
 backKeeper(tools);
 beltHardware(tools);
 notebook(out,tools);
 return out;
}
