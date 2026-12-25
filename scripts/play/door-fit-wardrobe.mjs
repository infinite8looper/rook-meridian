// Pattern pieces for the camera-side shoulder. All construction is in the
// standing model's millimetres. The scene camera never enters the fit.
import {grid} from './tailor-coat.mjs';
import {patternRow} from './cast-pattern.mjs';
import {binding,seam} from './senet-stitch.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {tailor} from './door-fit-light.mjs';

const {PI,cos,sin,hypot,max,min,exp}=Math;
const bell=v=>exp(-v*v);
const blend=(a,b,t)=>a+(b-a)*t;
const add=(a,b,t)=>a.map((x,i)=>x+t*b[i]);
const delta=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=v=>v.map(x=>x/hypot(...v));

// Two local fitting charts. One is the lateral extent of the upper arm.
// The other wraps from the back up over the shoulder and down the chest.
// Record the first cloth hit, never the anatomy underneath the shirt.
function support(meshes,palette,wrap){
 const w=wrap?1040:580,h=wrap?1520:770;
 const project=wrap?([x,y,z])=>{
  const d=hypot(y-1310,z)||1;
  return [260+(x-95)*300/d,760+244*Math.atan2(z,y-1310),7600+d];
 }:([x,y,z])=>[290+2*z,2*(1480-y),7600+x];
 let depth;
 const chart=meshes.map(m=>({...m,triangles:m.triangles.flatMap(t=>{
  if(wrap&&t.some(i=>m.vertices[i][1]<1310)&&t.some(i=>m.vertices[i][2]<0)&&t.some(i=>m.vertices[i][2]>0))return [];
  return [t,t.toReversed()];
 })}));
 shadeConstruction(chart,project,palette,w,h,0,1,(_m,_p,_i,_x,d)=>depth=d);
 return (a,b)=>{
  const col=Math.round(wrap?260+a*300:290+2*b);
  const row=Math.round(wrap?760+244*radians(b):2*(1480-a));
  let sum=0,n=0;
  for(let y=row-2;y<=row+1;y++)for(let x=col-2;x<=col+1;x++){
   const d=depth[y*w+x];
   if(d){sum+=400-1/d;n++}
  }
  if(!n)throw Error('Missing cloth at '+[a,b]);
  return sum/n;
 };
}
const radians=b=>b*PI/180;

function sleeve(items,outer){
 // The shoulder seam arcs around the deltoid. Leave the upper arm free
 // of the vest below that seam. Draw folds up from the underarm and
 // compress the cloth at the roll.
 function piece(u,v,lift=0){
  const s=u*2-1,z=-9+s*(64-13*v+4*bell((v-.53)/.17));
  const cap=1400+20*s-47*s*s-27*s**4;
  const y=blend(cap,1137+7*s,v);
  // Below the shoulder, the near and far cloth layers part at the
  // armpit. Stop the fitting ray at the upper arm instead of picking
  // up the ribs when the sleeve edge passes the arm silhouette.
  const mid=outer(y,-9);
  const r=max(mid-36*s*s,outer(y,z));
  const t=y-.72*z+.003*z*z,low=y-.25*z;
  const fold=5.2*sin(.073*t+.5*sin(.085*z))+2.1*cos(.147*t)+
   4.4*sin(.118*low+.44*cos(.06*z))*bell((y-1234)/54);
  const puff=(1-s**4)*(14+1.27*fold+6*bell((y-1220)/22));

  return [r+2+lift+puff*(1-bell(v/.054)),y,z];
 }
 items.push(grid('Gathered upper sleeve','ochre','shirt',106,176,piece));
 for(const u of [0,1]){
  items.push(seam('Underarm return','lining','shirt',130,t=>piece(u,t,.2),1.75));
  for(const [name,f,n] of [['Underarm gusset',piece,176],['Turned cuff end',cuff,36]]){
   items.push(grid(name,'lining','shirt',6,n,(t,v)=>{
    const [x,y,z]=f(u,v);
    return [blend(x,outer(y,z)-1,t),y,z+(u?1:-1)*3*sin(PI*t)];
   },name==='Underarm gusset'?!u:!!u));
  }
 }
 for(const [v,kind,r] of [[.005,'lining',1.1],[.018,'welt',1.25],[.035,'thread',.48],[.072,'thread',.5]]){
  items.push(seam('Sleeve head',kind,'shirt',128,t=>piece(t,v,.3),r));
 }
 function cuff(u,v){
  const s=u*2-1,z=-8+53*s,y=1199+6*s-13*s*s+v*27+1.6*sin(z*.08);
  const b=max(outer(y,-9)-36*s*s,outer(y,z));
  return [b+9+(1-s**6)*(22+7*sin(PI*v)+4*cos(.19*z+.12*y))+6*sin(PI*v),y,z];
 }
 for(const edge of [0,1]){
  items.push(grid('Turned cuff','facing','shirt',108,9,(u,t)=>{
   const [x,y,z]=cuff(u,edge);
   return [blend(x,outer(y,z),t),y+(edge?1:-1)*6*sin(PI*t),z];
  },!edge));
 }
 items.push(grid('Rolled sleeve','facing','shirt',108,36,cuff,true));
 for(const [v,kind,r] of [[0,'shadow',3.2],[.05,'welt',1.5],[.14,'thread',.53],[1,'welt',1.45]])
  items.push(seam('Cuff binding',kind,'shirt',108,t=>cuff(t,v),r));
}

// Intersect the roller axis samples with the actual triangles of the
// leather keeper. Barycentric tests in the rigid frame discard coplanar
// triangles beyond the contact patch.
export function buckleContact(roller,backing,wide,along,normal){
 const ring=roller.vertices.length/2;
 function centre(offset){
  return [0,1,2].map(i=>roller.vertices.slice(offset,offset+ring).reduce((n,p)=>n+p[i],0)/ring);
 }
 const a=centre(0),b=centre(ring);
 const radius=hypot(...delta(roller.vertices[0],a));
 const gaps=[];
 for(const t of [.1,.3,.5,.7,.9]){
  const p=add(a,delta(b,a),t);
  let gap=Infinity;
  for(const tri of backing.triangles){
   const [u,v,w]=tri.map(i=>delta(backing.vertices[i],p));
   const cross=(r,s)=>dot(r,wide)*dot(s,along)-dot(r,along)*dot(s,wide);
   const ca=cross(v,w),cb=cross(w,u),cc=cross(u,v),sum=ca+cb+cc;
   if(Math.abs(sum)<1e-9||min(ca/sum,cb/sum,cc/sum)<-1e-7)continue;
   const d=(ca*dot(u,normal)+cb*dot(v,normal)+cc*dot(w,normal))/sum;
   gap=min(gap,-d-radius);
  }
  if(!Number.isFinite(gap))throw Error('Buckle missing backing');
  gaps.push(gap);
 }
 return {minGap:min(...gaps),maxGap:max(...gaps)};
}
function rigging(items,outer,record){
 // Angle around the shoulder, medial and lateral slopes from the
 // shoulder support axis. Keep the leather out of the elbow crease.
 const route=[[-152,-.30,.11],[-133,-.31,.16],[-111,-.24,.23],[-90,-.21,.44],
  [-67,.03,.84],[-48,.14,1.07],[-26,.18,.98],[0,.16,.81],[25,.21,.85],
  [44,.13,.88],[61,.06,.68],[77,.08,.44],[96,.03,.36],[112,-.03,.29],
  [132,-.14,.2],[150,-.16,.13]];
 function band(u,v,lift=0){
  const theta=blend(-152,150,v),[left,right]=patternRow(route,theta);
  const slope=blend(left,right,u),a=radians(theta);
  const d=outer(slope,theta)+lift+3.7+.55*sin(PI*u)+.6*bell((theta+42)/69);
  return [95+d*slope,1310+d*cos(a),d*sin(a)];
 }
 // A narrow bib covers the ribs behind the front strap.
 items.push(grid('Oilskin bib','case','harness',52,114,(u,v)=>{
  const angle=blend(66,148,v),slope=blend(-.18,.64,u),a=radians(angle);
  const d=outer(slope,angle)+2.1+.45*sin(28*v+3*u);
  return [95+d*slope,1310+d*cos(a),d*sin(a)];
 },true));
 items.push(grid('Service sling','strap','harness',26,426,band,true));
 for(const side of [0,1]){
  items.push(grid('Turned edge','edge','harness',4,426,(u,v)=>band(side,v,-u*4.4),!!side));
  items.push(seam('Worn beading','tab','harness',440,t=>band(side,t,.25),1.7));
  items.push(seam('Lock stitch','linen','harness',440,t=>band(side?.93:.07,t,.4),.41));
 }
 for(const deg of [-130,-102,-33,87,114]){
  const v=(deg+152)/302;
  const mid=band(.5,v),along=unit(delta(band(.5,v+.01),band(.5,v-.01)));
  const across=delta(band(1,v),band(0,v)),wide=unit(add(across,along,-dot(across,along)));
  const out=unit(delta(band(.5,v,1),mid));
  const normal=unit(add(add(out,wide,-dot(out,wide)),along,-dot(out,along)));
  const half=min(23,hypot(...across)*.5+1.5);
  const anchors=[];
  for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)
   anchors.push(dot(delta(band(.5+x*.45,v+y*.011),mid),normal));
  const height=max(...anchors)+1.75;
  const p=(x,y,k=0)=>add(add(add(mid,wide,x),along,y),normal,height+k);
  // A saddle cut to the curved strap carries the straight roller.
  // Turn all four sides back into the leather instead of spanning air.
  const span=min(.47,half/hypot(...across));
  const bed=(u,t)=>band(.5+(2*u-1)*span,v+(t-.5)*.029,-.65);
  const plate=(u,t)=>p((2*u-1)*(half-2),(2*t-1)*15,-1.84);
  const backing=grid('Buckle backing','saddle','harness',14,18,plate,true);
  items.push(backing);
  for(const edge of [0,1]){
   for(const cross of [false,true]){
    const run=(u,t)=>{
     const uv=cross?[u,edge]:[edge,u];
     const pos=bed(...uv);
     return add(pos,delta(plate(...uv),pos),t);
    };
    items.push(grid('Backing return','edge','harness',18,4,run,cross?!!edge:!edge));
   }
  }
  const frame=[];
  for(const [sx,sy,j] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])
   for(let i=0;i<6;i++){
    const a=(j+i/5)*PI/2;
    frame.push(p(sx*(half-4)+4*cos(a),sy*10+4*sin(a)));
   }
  items.push(binding('Brass frame '+deg,'metal','harness',[...frame,frame[0]],1.95));
  const roller=binding('Buckle roller','iron','harness',[p(-half,0),p(half,0)],2.8);
  items.push(roller);
  items.push(binding('Buckle pin','metal','harness',[p(0,-14,.9),p(0,0,1.9)],1.4));
  const supportDepth=height-min(...anchors)-1.45;
  const contact=buckleContact(roller,backing,wide,along,normal);
  if(contact.minGap< -1.6||contact.maxGap>0)throw Error('Unsupported roller '+deg);
  record.push({deg,width:half*2,supportDepth,...contact});
 }
}
export function wardrobe(meshes,palette){
 const parts=meshes.filter(m=>!(m.layer==='harness'&&m.name.startsWith('Right '))&&!m.name.startsWith('Right sleeve join'))
  .map(m=>m.layer==='shirt'?{...m,vertices:m.vertices.map(p=>{
   const [x,y,z]=tailor(p);
   if(!m.name.includes('collar'))return [x,y,z];
   const lift=min(1,max(0,(y-1410)/52));
   const r=bell((z+24)/68)*lift;
   return [x*(1+.07*r),y+r*(10-z*.09),z+lift*3];
  })}:m);
 const shirt=parts.find(m=>m.name.includes('field shirt'));
 const additions=[],record=[];
 const collar=parts.find(m=>m.name==='Right folded collar');
 for(const [j,kind,r] of [[20,'welt',.84],[22,'thread',.41],[29,'facing',1.04]]){
  const row=collar.vertices.slice(69*j,69*(j+1));
  additions.push(binding('Collar roll',kind,'shirt',row,r));
 }
 sleeve(additions,support([shirt],palette,false));
 rigging(additions,support([shirt],palette,true),record);
 return {parts:[...parts,...additions],record,additions};
}
