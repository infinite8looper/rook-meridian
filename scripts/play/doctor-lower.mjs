import {patternRow,trimPanel,panelEdges} from './cast-pattern.mjs';
import {skinSurface} from './tailor-surface.mjs';

// Standing 05 coordinates. Front and back inner and outer trouser
// tangents, then the two profiles' back and front. Remove the lateral
// cargo pockets above the knee. Their flaps lie under the fingertips.
const trousers=[
 [148,63,164,-97,24],[166,62,166,-98,26],[186,56,172,-102,31],
 [215,52,169,-97,25],[256,54,175,-103,21],[294,48,176,-106,26],
 [348,46,175,-111,29],[393,43,170,-110,33],[450,40,166,-101,57],
 [485,36,161,-92,66],[530,31,165,-94,75],[581,24,167,-90,81],
 [624,20,169,-91,86],[675,16,174,-92,91],[717,9,181,-94,97],
 [755,5,184,-96,103],[790,0,186,-102,108],[837,0,186,-116,109],
 [872,0,181,-119,109],[910,0,173,-111,106],[960,0,155,-98,107]
];
const tau=Math.PI*2;
const bell=x=>Math.exp(-x*x);
function smooth(t){
 t=Math.min(1,Math.max(0,t));
 return t*t*(3-2*t);
}
const dirs=Array.from({length:48},(_,i)=>[Math.cos(i*tau/48),Math.sin(i*tau/48)]);

function slices(body){
 const rows=new Map();
 for(const t of body.triangles)for(let i=0;i<3;i++){
  if(body.areas[t[i]].endsWith('arm'))continue;
  let a=body.vertices[t[i]],b=body.vertices[t[(i+1)%3]];
  if(a[1]>b[1])[a,b]=[b,a];
  for(let y=Math.max(132,Math.ceil(a[1]/4)*4);y<=Math.min(976,b[1]);y+=4){
   const f=(y-a[1])/(b[1]-a[1]||1);
   if(!rows.has(y))rows.set(y,[]);
   rows.get(y).push([a[0]+f*(b[0]-a[0]),a[2]+f*(b[2]-a[2])]);
  }
 }
 return rows;
}

// The hip cut takes over gradually from the two leg sections. Support
// in 48 directions preserves clearance over the calves and bent knees.
// Leave the upper 25 units inside the tight jacket, clear of its binding.
function cut(y,skin){
 const [inside,outside,back,front]=patternRow(trousers,y);
 const cx=(inside+outside)/2,cz=(back+front)/2;
 const hip=smooth((y-760)/88),belt=smooth((y-865)/49);
 const ease=5.9-2.1*smooth((y-603)/118)-1.45*belt-1.32*bell((y-855)/24);
 function supports(core){
  const x0=core?0:cx,r=outside-x0,s=(front-back)/2;
  return dirs.map(([a,b])=>{
   let h=-Infinity;
   for(const [x,z] of skin)if(core||x>=0)h=Math.max(h,(x-x0)*a+(z-cz)*b);
   if(!core)for(const [x,z] of skin)if(x<0)h=Math.max(h,(-x-x0)*a+(z-cz)*b);
   if(!core&&a<-.88&&y>691){
    const pinch=smooth((y-691)/47)*smooth((-a-.88)/.09);
    return h+ease*(1-pinch)+pinch*1.38;
   }
   const base=Math.hypot(r*a,s*b);
   return h+ease+(1-belt)*Math.max(0,base-h-ease);
  });
 }
 const leg=hip<1?supports(false):null,waist=hip>0?supports(true):null;
 function field(x,z,planes){
  let d=-Infinity;
  for(let i=0;i<planes.length;i++)d=Math.max(d,dirs[i][0]*x+dirs[i][1]*z-planes[i]);
  return d;
 }
 return (x,z)=>{
  const u=Math.abs(x)-cx,v=z-cz;
  let d=leg?field(u,v,leg):0;
  if(waist)d=(1-hip)*d+hip*field(x,v,waist);
  if(d>15||d< -16)return d;
  const side=Math.sign(x),a=Math.atan2(v,u),knee=y-470,hem=y-202;
  const gathers=bell(hem/47)*(4.3*Math.sin(.155*hem+2.3*Math.sin(2*a)+side)+2.2*Math.sin(.29*hem-2*a));
  const bend=bell(knee/83)*(2.75*Math.sin(.097*knee+side+4*Math.cos(a))+1.35*Math.cos(.177*knee+a*3));
  const press=bell((y-777)/60)*bell((u+32)/50)*Math.sin(.117*y+.086*u+side);
  const slack=(1-hip)*(.9*Math.sin(5*a+.014*y)+.77*Math.cos(3*a-.021*y));
  const diagonal=bell((y-316)/110)*(2.32*Math.cos(.049*y+3*Math.sin(a)+side)+1.29*Math.sin(.11*y+1.8*a));
  const pull=bell((y-659)/100)*Math.sin(.076*y+3*Math.sin(a)+.012*x);
  // Bias the diagonal wrinkles outwards where the underlying skin
  // is already close. Alternate pulls on the back of the thigh.
  const thigh=smooth((y-513)/97)*smooth((849-y)/84)*smooth((40-u)/40);
  const bias=.42*Math.abs(x)+.16*v+.73*Math.abs(74-Math.abs(x));
  const crease=6.3*bell((y-710+bias-25*side)/14)+5.6*bell((y-777-bias*.43)/11)
   +4.5*bell((y-655-1.07*u)/12)+3.8*bell((y-617+.36*u)/9);
  const folds=smooth((y-178)/48)*smooth((570-y)/70);
  const ridge=5.7*bell((y-410-.68*u-12*side)/12)+6.1*bell((y-350+.91*u)/14)
   +5.4*bell((y-288-.81*u)/13)+5.3*bell((y-473+.43*u)/11);
  return d-1.26*gathers-1.08*bend-(slack+2.1*press+diagonal+1.7*pull+1.49*thigh*crease+1.36*folds*ridge)*smooth(Math.abs(x)/32);
 };
}

export function doctorTrousers(body){
 const skin=slices(body),rows=new Map();
 const field=(x,y,z)=>{
  if(y<140||y>968)return 12;
  if(!rows.has(y))rows.set(y,cut(y,skin.get(y)));
  return rows.get(y)(x,z);
 };
 let mesh=skinSurface([[-216,216],[128,980],[-144,144]],4,field);
 const adj=mesh.vertices.map(()=>new Set());
 for(const t of mesh.triangles)for(const i of t)for(const j of t)if(i!==j)adj[i].add(j);
 for(let pass=0;pass<6;pass++)mesh.vertices=mesh.vertices.map((p,i)=>{
  const q=[0,0,0];
  for(const j of adj[i])for(let k=0;k<3;k++)q[k]+=mesh.vertices[j][k];
  return p.map((x,k)=>x*.58+.42*q[k]/adj[i].size);
 });
 mesh=trimPanel(mesh,(x,y,z)=>y-164-2*Math.sign(x)-.04*(z+38));
 mesh=trimPanel(mesh,(x,y)=>946-y);
 // Turn the low cut edge inward where the trousers lie over
 // each shaft. Reuse every cut vertex in the folded return.
 const ids=new Map(mesh.vertices.map((p,i)=>[p,i]));
 for(const ring of panelEdges(mesh)){
  if(ring[0][1]>200)continue;
  const outer=ring.map(p=>ids.get(p));
  const inner=ring.map(([x,y,z])=>{
   const dx=x-115*Math.sign(x),dz=z+36;
   const scale=3.3/Math.hypot(dx,dz);
   return mesh.vertices.push([x-dx*scale,y+1.1,z-dz*scale])-1;
  });
  for(let i=0;i<ring.length;i++){
   const j=(i+1)%ring.length;
   mesh.triangles.push([outer[j],outer[i],inner[i]],[outer[j],inner[i],inner[j]]);
  }
 }
 return {...mesh,name:'Duty trousers',kind:'twill',layer:'pants'};
}

// Body-3 and body-5 show the boot shafts under the trouser hems.
// Depth shrinks sharply from the toe to the instep. The fixed toes
// splay farther sideways than the painted toe caps, so widen the last
// around the ball without changing either foot or its angle.
// Columns are height, heel, toe, centre, heel and forefoot half widths.
const last=[
 [13,-96,156,118,44,54],[27,-97,157,119,45,54],
 [36,-98,155,119,45,54],[45,-98,150,119,45,53],
 [53,-97,136,119,44,51],[61,-96,101,119,44,48],
 [76,-93,67,117,42,44],[93,-91,43,115,41,42],
 [120,-89,21,114,39,39],[148,-88,14,114,38,38],
 [181,-88,11,115,38,38],[193,-88,11,115,38,38]
];
function leather(side,a,y){
 const [heel,toe,cx,heelWidth,ball]=patternRow(last,y);
 const v=Math.sin(a),z=(heel+toe+v*(toe-heel))/2;
 const t=smooth((z+14)/69);
 const w=heelWidth+(ball-heelWidth)*t;
 const f=1-smooth((y-49)/72);
 const mid=cx+(5+2*side)*t*f-8*f*smooth((z-91)/60);
 const r=w*(1-Math.abs(v)**2.68)**(1/2.68);
 const ripple=(.57*Math.sin(.16*y+3*a)+.48*Math.cos(.21*y-2*a))*bell((y-117)/32);
 return [side*(mid+Math.sign(Math.cos(a))*r+ripple*Math.cos(a)),y,z+ripple*v];
}
export function band(name,kind,layer,n,m,fn,flip){
 const vertices=[],triangles=[];
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
  const a=vertices.push(fn(i/n,j/m))-1;
  if(j){
   const b=a+(i===n-1?1-n:1);
   triangles.push([a-n,b,a],[a-n,b-n,b]);
  }
 }
 if(flip)for(const t of triangles)t.reverse();
 return {name,kind,layer,vertices,triangles};
}
function sole(side,label){
 // Drop the low block heel to the ground, retain a relieved arch
 // and curve the front of the outsole up under the toe cap.
 const n=128;
 const sole=band(label+' sole','rubber','sole',n,22,(u,v)=>{
  const [x,y,z]=leather(side,tau*u,13);
  const k=Math.round(v*22);
  const soleZ=k<18?30+(z-30)*k/18:z;
  const arch=9*smooth((soleZ+23)/6)*(1-smooth((soleZ+15)/69));
  const toe=9*smooth((soleZ-93)/72);
  const groove=2.65*Math.max(0,1-3*Math.abs(soleZ/16-Math.round(soleZ/16)));
  const thickness=arch+toe+groove;
  if(k===22)return [x,y,z];
  if(k<18){
   const t=k/18;
   return [side*119+(x-side*119)*t,thickness,soleZ];
  }
  const lip=[4,5,5,2,0][k-18],h=[0,.38,.82,.94,1][k-18];
  return [x+side*lip*Math.cos(tau*u),thickness+(y-thickness)*h,z+lip*Math.sin(tau*u)];
 },side>0);
 // Collapse the innermost ring to the centre of the sole.
 sole.vertices.splice(0,n-1);
 sole.triangles=sole.triangles.map(t=>t.map(i=>Math.max(0,i-n+1))).filter(t=>new Set(t).size===3);
 return sole;
}
export function doctorBoots(){
 const parts=[];
 for(const side of [1,-1]){
  const label=side>0?'Right':'Left';
  parts.push(band(label+' boot','hide','boot',128,60,(u,v)=>leather(side,tau*u,13+180*v),side>0));
  parts.push(sole(side,label));
 }
 return parts;
}
