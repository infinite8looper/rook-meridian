// Horizontal cuts through Kade's own fitting form, in mm. Keep a
// separate centre line at the front and rear until the inseams meet.
// height, inner x, outer x, foremost z, rearmost z, front and back at
// the centre line, z at the outside seam.
const cuts=[
 [982,0,151,101,-103,100,-97,-7],
 [954,0,157,103,-110,102,-102,-9],
 [930,0,169,106,-115,103,-103,-8],
 [900,0,183,110,-117,105,-98,-5],
 [880,0,190,113,-116,104,-90,1],
 [850,0,193,116,-111,98,-74,10],
 [835,0,193,117,-104,93,-61,13],
 [825,0,193,117,-100,83,-45,14],
 [818,0,193,117,-96,67,-29,15],
 [814,0,192,117,-95,47,-12,16],
 [810,0,192,116,-94,15,15,16],
 [806,3,192,116,-93,14,14,16],
 [798,6,191,115,-90,13,13,16],
 [780,9,189,114,-86,12,12,16],
 [752,14,187,112,-81,10,10,15],
 [720,20,185,110,-80,10,10,12],
 [690,24,183,106,-81,9,9,8],
 [650,29,181,100,-85,6,6,5],
 [612,34,179,94,-88,3,3,3]
];
const tau=2*Math.PI;
const limit=x=>Math.min(1,Math.max(0,x));
const bell=t=>Math.exp(-t*t);
const mix=(a,b,t)=>a+(b-a)*t;

// A single shell with three open rings (waist and both cuffs). The
// upper rows share the two centre seams. At the fork all four seam
// ends use one vertex. Below it each leg closes on its own inseam.
export function serviceTrousers({section,calves,seam,panel}){
 const mesh={name:'Service trousers',kind:'cloth',finish:'denim',layer:'trousers',vertices:[],triangles:[]};
 const top=982,bottom=194,fork=810,dy=4,n=80;
 const rows=(top-bottom)/dy;
 const centre=new Map(),legs={};
 for(const s of [1,-1]){
  const rings=[];
  const sample=calves[s];
  for(let j=0;j<=rows;j++){
   const y=top-j*dy,ring=[];
   const [,inner,outer,front,back,rise,seat,side]=section(cuts,y);
   const blend=limit((696-y)/76);
   for(let i=0;i<=n;i++){
    const end=i===0||i===n;
    const key=y+'/'+(y===fork?0:i);
    if(end&&y>=fork&&centre.has(key)){ring.push(centre.get(key));continue}
    if(i===n&&y<fork){ring.push(ring[0]);continue}
    const a=tau*(i/n-.5),world=s===1?a:Math.PI-a;
    const f=i>n/2;
    const t=(1+Math.cos(a))/2;
    // Compress the cap toward the side seam at the waist. This
    // transitions from two thigh cross-sections to one belt ellipse.
    const upper=limit((y-828)/136);
    const x=mix(inner,outer,t);
    const peak=f?front:back;
    const shoulder=(f?.54:.40+.116*limit((832-y)/65))*(1-upper)+.14*upper;
    const q=(t-shoulder)/(t<shoulder?shoulder:1-shoulder);
    const rounded=Math.sqrt(Math.max(0,1-q*q));
    let z=mix(t<shoulder?(f?rise:seat):side,peak,rounded);
    if(end)z=f?rise:seat;
    // Tension folds run from the fly to the hip and horizontally
    // under the seat. Fade them into the panels at either end.
    const across=limit((x-inner)/38)*limit((outer-x)/45);
    const fold=f?y-859-.15*x-4*s*Math.sin(x*.046):y-820+.064*x+3*Math.sin(x*.055+s);
    const crease=4*bell((fold-9)/9)-2.8*bell(fold/6)+2.6*bell((fold+12)/11);
    const ripple=Math.sin(.105*y+1.5*Math.sin(2*a)+s)+.52*Math.sin(.195*y+.04*x);
    z+=(f?1:-1)*across*(crease+1.6*ripple*(1-.6*upper));
    if(f)z+=across*6*bell((y-794)/26)*bell((x-54)/29);
    // Taper the inside panels below the seat. A full ellipse here
    // closes the gap between the knees in three-quarter views.
    const taper=limit((776-y)/59)*limit((y-636)/47);
    z+=(f?-6:11)*taper*bell((x-inner-17)/24)*limit((x-inner)/13);
    const lower=sample(world,y);
    const point=[mix(s*x,lower[0],blend),y,mix(z,lower[2],blend)];
    const idx=mesh.vertices.push(point)-1;
    if(end&&y>=fork)centre.set(key,idx);
    ring.push(idx);
   }
   if(j)for(let i=0;i<n;i++){
    const prev=rings[j-1],a=prev[i],b=prev[i+1],c=ring[i+1],d=ring[i];
    if(s===1)mesh.triangles.push([a,b,c],[a,c,d]);
    else mesh.triangles.push([c,b,a],[d,c,a]);
   }
   rings.push(ring);
  }
  // All accessories sample this finished mesh. Keep the requested
  // angle in world coordinates, just as for the sleeves and boots.
  function at(col,y){
   const row=limit((top-y)/(top-bottom))*rows,j=Math.min(rows-1,Math.floor(row));
   const i=Math.min(n-1,Math.floor(col));
   const pos=k=>mesh.vertices[rings[k][i]].map((x,q)=>mix(x,mesh.vertices[rings[k][i+1]][q],col-i));
   const a=pos(j),b=pos(j+1);
   return a.map((x,q)=>mix(x,b[q],row-j));
  }
  legs[s]=(angle,y,d=0)=>{
   const a=s===1?angle:Math.PI-angle;
   const u=(a+Math.PI)/tau;
   const col=a===Math.PI?n:(u-Math.floor(u))*n;
   const p=at(col,y);
   if(!d)return p;
   const before=at(Math.max(0,col-.5),y),after=at(Math.min(n,col+.5),y);
   const dx=after[0]-before[0],dz=after[2]-before[2],k=s*d/(Math.hypot(dx,dz)||1);
   return [p[0]+k*dz,p[1],p[2]-k*dx];
  };
  // Trace the stitching on the curved cloth by measured distance
  // from the centre, including the two distinct edges at +/- pi.
  function place(front,x,y,d){
   const [,inner,outer]=section(cuts,y);
   const a=(front?1:-1)*Math.acos(2*limit((x-inner)/(outer-inner))-1);
   return legs[s](s===1?a:Math.PI-a,y,d);
  }
  const side=s>0?'Right ':'Left ';
  function stitch(label,path,r=.76){
   seam(side+label,'trousers','piping',path,r);
  }
  const back=(u,v,d=0)=>{
   const x=47+102*u+4*v;
   const y=944-8*u-97*v+Math.max(0,Math.abs(2*u-1)-.76)*33*v;
   const lift=limit(18*Math.min(u,v,1-u,1-v));
   return place(false,x,y,1+lift*(3.1+1.1*Math.sin(6*u+v))+d);
  };
  panel(side+'seat pocket','trousers','denim',back,28,28,s<0);
  for(const v of [.04,.13,.95])stitch('seat welt',u=>back(u,v,1));
  for(const u of [.04,.96])stitch('pocket edge',v=>back(u,v,1));
  stitch('waist yoke',u=>place(false,u*154,946+7*u,1));
  for(const d of [0,5]){
   stitch('slant pocket',v=>place(true,95+81*v-d,955-83*v-14*Math.sin(v*Math.PI),1.6));
  }
  stitch('back rise',u=>place(false,4,956-136*u,1.3));
  if(s===1){
   seam('Fly fold','trousers','lining',u=>place(true,0,958-127*u,1.2),1.45);
   stitch('fly topstitch',u=>place(true,18*(1-u**6),956-108*u,1.3),1);
  }
 }
 return {mesh,legs};
}
