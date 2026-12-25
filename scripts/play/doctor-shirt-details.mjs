import {trimPanel} from './cast-pattern.mjs';
import {grid} from './tailor-coat.mjs';
import {clothRay} from './tailor-twill.mjs';
import {depthField} from './cast-strands.mjs';
import {doctorShell,doctorArm,neck,hem,cuff} from './doctor-shirt.mjs';

const tau=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const round=p=>p.map(x=>+x.toFixed(3));

// Share the periodic seam of an annular binding rather than stacking the
// two end columns. Snap faces close over their centre and return edge.
function band(n,m,fn,flip){
 const vertices=[],triangles=[];
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
  const k=vertices.push(fn(i/n,j/m))-1;
  if(j){
   const b=i+1===n?k+1-n:k+1;
   triangles.push([k-n,b-n,b],[k-n,b,k]);
  }
 }
 if(flip)for(const t of triangles)t.reverse();
 return {vertices,triangles};
}

function pressStud(radius,fn,flip){
 const n=20,rows=[[.68,0],[1,.65],[.98,1.85],[.88,2.3],[.75,2.22],[.62,2.64],[.32,3.36]];
 const snap=band(n,rows.length-1,(t,v)=>{
  const [r,h]=rows[Math.round(v*(rows.length-1))];
  return fn(radius*r*Math.cos(t*tau),radius*r*Math.sin(t*tau),h);
 },flip);
 for(const [row,h] of [[0,0],[rows.length-1,3.6]]){
  const center=snap.vertices.push(fn(0,0,h))-1;
  for(let i=0;i<n;i++){
   const t=[row*n+i,row*n+(i+1)%n,center];
   if((row===0)!==flip)t.reverse();
   snap.triangles.push(t);
  }
 }
 return snap;
}

function sew(mesh){
  // The pleated face and three bellows returns share their edges.
  const key=p=>round(p).join(',');
  const edgeIds=new Map(mesh.vertices.map((p,i)=>[key(p),i]));
  return function(w,h,fn,flip=false){
   const strip=grid('return',mesh.kind,'trim',w,h,fn,flip);
   const ids=strip.vertices.map(p=>{
    const id=key(p);
    if(!edgeIds.has(id))edgeIds.set(id,mesh.vertices.push(p)-1);
    return edgeIds.get(id);
   });
   for(const t of strip.triangles)mesh.triangles.push(t.map(j=>ids[j]));
  }
}

export function doctorShirt(body){
 const shell=doctorShell(body),parts=[shell];
 const add=(mesh,name,kind,layer='trim')=>{
  mesh.name=name;mesh.kind=kind;mesh.layer=layer;
  if(!mesh.vertices.every(p=>p.every(Number.isFinite)))throw Error('Missed doctor shirt at '+name);
  parts.push(mesh);
 };
 function panel(name,kind,w,h,fn,flip=false){
  add(grid(name,kind,'trim',w,h,fn,flip),name,kind);
 }
 // Give each long raised seam a return to the cloth on both sides.
 function ridge(name,w,h,fn,flip){
  const mesh=grid(name,'facing','trim',w,h,(u,v)=>fn(u,v,1),flip);
  const turn=sew(mesh);
  for(const u of [0,1])turn(1,h,(k,v)=>fn(u,v,k),flip!==(u===1));
  for(const v of [0,1])turn(w,1,(u,k)=>fn(u,v,k),flip!==(v===1));
  add(mesh,name,'facing');
 }
 const depth=map=>depthField({...shell,vertices:shell.vertices.map(map)});
 const front=depthField(shell),back=depth(([x,y,z])=>[x,y,-z]),top=depth(([x,y,z])=>[x,z,y]);
 const diagonal=depth(([x,y,z])=>[x,y+z,y-z]);
 const fore=(x,y,d)=>[x,y,front(x,y)+d],rear=(x,y,d)=>[x,y,-back(x,y)-d];
 const ray=clothRay(shell);
 const snap=(name,r,fn,flip=false)=>add(pressStud(r,fn,flip),name,'bronze','hardware');
 const edge=(name,fn,kind='thread')=>panel(name,kind,48,1,fn);

 // The double-folded front has its stud line four pixels to the
 // viewer's right of the centre of body-1. Seven domes from rows
 // 181, 214, 254, 299, 343, 387 and 406, including both bindings.
 const facing=(u,v)=>{
  const y=923+488*v;
  // Put a row just above the binding so the facing turns inward there.
  return fore(-32+41*u,y+Math.max(0,1-Math.abs(y-957)),3.5+1.3*Math.sin(Math.PI*u));
 };
 const stand=grid('Front facing','facing','trim',9,244,facing);
 const turn=sew(stand);
 function wall(u,v,k){
  const [x,y,z]=facing(u,v);
  // The bottom of the button stand rides on the bound hem.
  return [x,y,mix(front(x,y)+(y<=958?2.11:.16),z,k)];
 }
 for(const u of [0,1])turn(2,244,(k,v)=>wall(u,v,k),u===1);
 for(const v of [0,1])turn(9,2,(u,k)=>wall(u,v,k),v===1);
 add(stand,'Front facing','facing');
 for(const x of [-29,6])panel('Facing line '+x,'thread',1,145,(u,v)=>fore(x+1.8*u,926+483*v,4.42));
 panel('Front collar cleft','shadow',2,26,(u,v)=>fore(-3.5+7*u,1412+57*v,2.95));
 for(const side of [-1,1])panel('Collar edge '+side,'thread',1,26,(u,v)=>fore(side*(4.1+1.35*u),1413+55*v,3.1),side<0);
 for(const [i,h] of [1398,1328,1248,1159,1072,982,942].entries()){
  snap('Main stud '+(i+1),7.1,(a,b,d)=>fore((i===0?-5:-9)+a,h+b,4.86+d));
 }

 // Front pockets have clipped lower corners, vertical box pleats
 // and a central stud through each flap. Local height on the fitted
 // shell carries the pouch, fold and every stitch through a turn.
 for(const side of [1,-1]){
  const label=side>0?'Right':'Left',cx=side>0?79:-97;
  // A patch pocket hangs across the strongest chest curvature.
  // The bellows returns carry its outer edges back to the shell.
  function chest(x,y,d){
   const z=front(x,y),h=y-1261;
   const drape=front(x,1261)-.0025*h*h-.106*h;
   const lift=(drape-z+Math.hypot(drape-z,3))*.5;
   return [x,y,z+lift+d];
  }
  function pocket(u,v,d=0){
   const half=45-8*Math.max(0,1-10*v);
   const x=cx+(side<0?6*(1-v):0)+(2*u-1)*half,y=1207+122*v-3*(u-.5)*side;
   const fold=1.3*Math.cos((u-.5)*Math.PI);
   return chest(x,y,4.25+fold+2.4*Math.sin(v*Math.PI)+d);
  }
  const pouch=grid(label+' pocket','pocket','trim',25,33,pocket);
  const gusset=sew(pouch);
  function returnEdge(u,v,k){
   const [x,y,z]=pocket(u,v);
   return [x,y,mix(front(x,y)+.26,z,k)];
  }
  for(const u of [0,1])gusset(2,33,(k,v)=>returnEdge(u,v,k),u===1);
  gusset(25,2,(u,k)=>returnEdge(u,0,k));
  add(pouch,label+' pocket','pocket');
  panel(label+' pocket pleat','facing',8,32,(u,v)=>pocket(.41+.18*u,.072+.928*v,1+1.4*Math.sin(u*Math.PI)));
  for(const i of [.042,.38,.606,.945])panel(label+' pocket vertical '+i,'thread',1,27,(u,v)=>pocket(i+.016*u,.068+(.525+.107*Math.abs(2*i-1))*v,1.05));
  edge(label+' pocket lip',(u,v)=>pocket(.04+.92*u,.037+.014*v,1.2));
  function flap(u,v,d=0){
   const y=1284+11*Math.abs(2*u-1)+v*(42-11*Math.abs(2*u-1));
   return chest(cx+(u-.5)*96,y,d+10.2+2.8*(1-v)+Math.sin(Math.PI*u));
  }
  // Turn the thick edge back under the flap, including a folded
  // hinge above the pouch where a profile can see its underside.
  const transverse=u=>u===0||u===1?u:.009+.982*(30*u-1)/28;
  const flapMesh=grid(label+' flap','flap','trim',30,11,(u,v)=>flap(transverse(u),v));
  const bind=sew(flapMesh);
  function fold(u,v,k){
   const [x,y,z]=flap(u,v);
   return [x,y,mix(front(x,y)+.26,z,k)];
  }
  for(const u of [0,1])bind(3,11,(k,v)=>fold(u,v,k),u===1);
  bind(30,3,(u,k)=>{
   u=transverse(u);
   if(u===0||u===1)return fold(u,0,k);
   const [x,y,z]=flap(u,0);
   const lip=6.52+1.75*Math.sin(Math.PI*u)+2.85*Math.exp(-((u-.5)**2)/.008);
   return [x,y,mix(chest(x,y,lip)[2],z,k)];
  });
  function hinge(u,k){
   const [x,y,z]=flap(u,1);
   return [x,y+11*k,mix(z,front(x,y+11)+.42,k**3)];
  }
  bind(30,4,(u,k)=>hinge(transverse(u),k));
  for(const u of [0,1])bind(3,4,(k,v)=>{
   const [x,y,z]=hinge(u,v);
   return [x,y,mix(front(x,y)+.26,z,k)];
  },u===1);
  add(flapMesh,label+' flap','flap');
  for(const i of [.062,.88])edge(label+' flap edge '+i,(u,v)=>flap(.014+.972*u,i+.04*v,1));
  snap(label+' flap stud',5.7,(a,b,d)=>flap(.5+a/95,.38+b/42,d+.32));
  // Curved darts are interrupted at the cargo pockets.
  for(const behind of [false,true]){
   const high=behind?1404:1203.8;
   const dart=(u,v,offset)=>{
    const y=mix(928,high,v),x=side*(111-19*Math.sin(v*Math.PI)+9*v+u+(behind?0:side>0?11:12.5)*v**6);
    return (behind?rear:fore)(x,y,offset);
   };
   panel(label+(behind?' rear':' front')+' dart','facing',4,90,(u,v)=>dart(10*u-5,v,1.6),(side<0)!==behind);
   for(const k of [-3.4,2.1])panel(label+(behind?' rear':' front')+' dart stitch '+k,'thread',1,90,(u,v)=>dart(k+1.3*u,v,2.5),(side<0)!==behind);
  }
  const armhole=(u,v,d)=>{
   const y=1204+190*v;
   const x=side*(159-(side>0?32:27)*(1-v)**(side>0?2:3)+7*Math.sin(v*Math.PI)+u);
   return fore(x,y,d);
  };
  ridge(label+' armhole',6,78,(u,v,k)=>armhole(8*u,v,mix(v<.2?1:.3,2.4,k)),side<0);
  for(const k of [1,6])panel(label+' armhole thread '+k,'thread',1,78,(u,v)=>armhole(k+1.25*u,v,v<.2?3.85:3.15),side<0);
  const shoulder=(u,v,d)=>{
   const x=side*(57+100*u),y=1431-34*u-7*Math.sin(Math.PI*u)+v;
   return fore(x,y,d);
  };
  ridge(label+' shoulder seam',37,3,(u,v,k)=>shoulder(u,v*8,mix(.35,1.7,k)),side<0);
  panel(label+' shoulder thread','thread',37,1,(u,v)=>shoulder(u,v*1.5+2,2.25),side<0);
  const tape=(u,v,d)=>{
   const x=side*(84+86*u),z=-48+78*v-14*u;
   return [x,top(x,z)+d+.85*Math.max(0,1-5*v),z];
  };
  panel(label+' pale shoulder tape','tape',36,18,(u,v)=>tape(u,v,1.1),side>0);
  for(const v of [.06,.91])panel(label+' shoulder stitch '+v,'lightThread',36,1,(u,k)=>tape(u,v+.032*k,1.74),side>0);
 }
 const stripe=(u,v,d)=>{
  const x=(u-.5)*310,y=1424-37*(x/159)**2+21*v;
  return rear(x,y,d);
 };
 panel('Back identification band','tape',102,8,(u,v)=>stripe(u,v,1.8),true);
 for(const v of [.085,.86])panel('Back tape stitch '+v,'lightThread',102,1,(u,k)=>stripe(u,v+.07*k,2.7),true);

 // Wrap the rear yoke over the shoulder in an oblique chart.
 // Preserve the two finished edges at the ends of the back band.
 for(const side of [1,-1]){
  const wrap=(u,v,d)=>{
   const border=stripe(side>0?1:0,v,d-.55);
   const [,sy,sz]=border;
   const end=1-v*8/36;
   const tipX=side*(84+86*end),tipZ=-48-14*end;
   const tip=[tipX,top(tipX,tipZ)+d-.4,tipZ];
   if(u===0)return border;
   if(u===1)return tip;
   const curve=(a,b,c,e)=>(1-u)**3*a+3*u*(1-u)**2*b+3*u*u*(1-u)*c+u**3*e;
   const x=side*curve(155,168-7*v,171-13*v,side*tipX);

   const t=curve(sy+sz,sy+sz+2,1343,tip[1]+tipZ);
   const q=diagonal(x,t)+d*1.5;
   return [x,(q+t)/2,(t-q)/2];
  };
  panel('Yoke return '+side,'tape',36,8,(u,v)=>wrap(u,v,2.35),side===1);
  for(const v of [.085,.86])panel('Yoke stitch '+side+' '+v,'lightThread',36,1,(u,k)=>wrap(u,v+.07*k,3.3),side===1);
 }
 // Small curved badge above her left pocket. The cross is sewn in
 // two strokes inside the cream border, separate from the sleeve tape.
 const badge=(u,v,d,rx,ry)=>{
  const y=(v-.5)*2;
  return fore(-93+rx*(2*u-1)*Math.pow(1-.87*y**4,.25),1360+ry*y,d);
 };
 panel('Badge border','tape',15,18,(u,v)=>badge(u,v,2.5,21,18));
 panel('Badge field','facing',15,18,(u,v)=>badge(u,v,3.2,19,16));
 panel('Cross upright','cross',4,10,(u,v)=>fore(-97+8*u,1349+22*v,4.15));
 panel('Cross arms','cross',10,4,(u,v)=>fore(-105+24*u,1356+8*v,4.2));

 // Follow the actual fitted surface around each sleeve and through the
 // turns of the hem. Each press stud faces out and slightly backwards.
 function binding(name,n,m,fn,flip){
  add(band(n,m,(u,v)=>fn(u,v,1.85),flip),name,'facing');
  for(const v of [.08,.87]){
   let stitch=band(n,1,(u,k)=>fn(u,v+k*.04,name==='Waist binding'?2.9:2.54),flip);
   if(name==='Waist binding')stitch=trimPanel(stitch,(x,y,z)=>Math.max(-z,-32.2-x,x-9.2));
   add(stitch,name+' seam '+v,'thread');
  }
 }
 binding('Waist binding',224,12,(u,v,d)=>{
  const angle=tau*u,a=Math.cos(angle),b=Math.sin(angle);
  const y=hem(176*a,122*b)+2+37*v;
  return ray(0,y,0,a,b,d);
 },true);
 for(const side of [1,-1]){
  const label=side>0?'Right':'Left';
  function arm(a,y,d){
   return ray(...doctorArm(y,side),side*Math.cos(a),Math.sin(a),d);
  }
  function wrist(a,v,d){
   const y=cuff(side,doctorArm(855,side)[2]+36*Math.sin(a))+3+54*v;
   return arm(a,y,d);
  }
  binding(label+' wrist binding',76,16,(u,v,d)=>wrist(tau*u,v,d),side>0);
  panel(label+' cuff tab','flap',16,14,(u,v)=>wrist(-1.16+u*1.05,.04+.91*v,3.3),side>0);
  for(const v of [.18,.55])snap(label+' cuff stud '+v,5.95,(x,y,d)=>wrist(-.69+x/34,v+y/54,3.71+d),side>0);
  const piping=(u,v,d)=>arm(-1.06+.16*Math.sin(Math.PI*v)+u*.19,910+469*v,d);
  ridge(label+' sleeve seam',4,159,(u,v,k)=>piping(u,v,mix(.58,1.5,k)),side>0);
  for(const k of [.13,.76])panel(label+' sleeve stitch '+k,'thread',1,159,(u,v)=>piping(k+.12*u,v,2.05),side>0);
 }
 binding('Stand collar',164,16,(u,v,d)=>{
  const a=u*tau,x=Math.cos(a),z=Math.sin(a);
  const y=neck(61*x,64*z-9)-4-(42-20*x*x)*(1-v);
  return ray(0,y,-12,x,z,d);
 },true);
 for(const m of parts)m.vertices=m.vertices.map(round);
 return parts;
}
