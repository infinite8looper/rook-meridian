'use strict';
function waterLeg(m){
 return p?.slot==='register'&&m?.source==='story'&&m.index===10;
}
// Fix the search area to the arrival lane once. Keep a clear corridor
// for the tender's 432 m crossing, including space for a wingman.
function waterSite(m,st){
 if(m.waterSite)return m.waterSite;
 let yaw,pitch,at;
 for(let i=0;i<16;i++){
  yaw=flight.yaw+2.4*i;
  pitch=clamp(flight.pitch+(i===0?0:i%2?.28:-.28),-.84,.84);
  const basis=V.basis(yaw,pitch);
  const offset=st.kind==='salvage'?350:0;
  at=(x,y,z)=>mountToWorld([x,y,z+offset],flight.pos,basis,1);
  if([0,240,480,720].every(z=>{
   const c=at(0,0,z);
   return !world.some(e=>!e.dead&&!e.mission&&dist(e.pos,c)<(e.r||0)+194)&&
    !hazardZones.some(h=>h.star&&dist(h.pos,c)<h.r+194);
  }))break;
 }
 const cases=[[-43,9,-74],[54,-12,3],[-8,20,106]];
 return m.waterSite={yaw,pitch,origin:at(0,0,0),berth:at(16,10,194),
  cases:cases.map(([x,y,z],i)=>({pos:at(x,y,z),aboard:st.kind!=='salvage'||i<m.n}))};
}
function deployCylinders(m,st){
 const site=m.waterSite;
 return deployRecoveryCases(site,st,'condenser',i=>({
  r:1.68,scale:1,yaw:site.yaw+.46*i,pitch:site.pitch+.44-i*.19,roll:1.67-i*.9
 }));
}
function deployIceField(m,st){
 const site=waterSite(m,st),axis=V.basis(site.yaw,site.pitch);
 // A stationary tender waits in its berth during recovery. On the
 // last pickup the very same hull and pose become the formation lead.
 if(st.kind==='salvage'){
  const tug=add('traffic',Story[10].steps[1].targetName,site.berth.slice(),{
   mission:true,model:7,owner:'Independent',waitingForWater:true
  });
  positionWaterTender(m,tug,{progress:0});
 }
 const rand=seeded('Borrowed Water / fractures');
 for(let i=0;i<56;i++){
  const side=i%2?1:-1,size=5+23*rand()**2;
  const x=side*(130+150*rand()),y=-.38*x+165*(rand()-.5);
  const pos=mountToWorld([x,y,i*17-174+rand()*10],site.origin,axis,1);
  if(world.some(e=>!e.dead&&e.kind==='rock'&&dist(pos,e.pos)<e.r+size*1.55))continue;
  add('rock','Drift ice',pos,{mission:true,waterIce:true,model:i%9,ice:true,
   r:1.55*size,scale:size,yaw:rand()*6.28,spin:(rand()-.5)*.04});
 }
}
function positionWaterTender(m,e,state){
 const site=m.waterSite;
 e.waterTender=true;e.r=19;e.scale=1;
 e.yaw=site.yaw;e.pitch=site.pitch;e.axis=V.basis(e.yaw,e.pitch)[2];
 e.pos=V.add(site.berth,V.mul(e.axis,state.progress*27));
}

// A single scene in the tender's frame of reference. The search camera
// drifts past the loose module, then turns to follow the outbound tug.
function waterCamera(ci,age){
 const f=ci.frames[ci.index],closing=ci.chapter.outro.includes(f);
 const v=1-Math.exp(-.23*age);
 const shot=(closing?3:0)+ci.index;
 let [eye,at,fov]=[
  [[-.41+v*.53,0,-43+v*.53],[0,-.65,0],.72],
  [[-4.65+v*.47,-.46,-39.29+v*.3],[-3.1,-1.12,-34.6],.77],
  [[23.4-2*v,4.3,-26-2*v],[10,.6,-3],.72],
  [[1.34-.73*v,-.45,-8.45+.34*v],[.06,-.24,0],.78],
  [[-34+v*3.4,8,-19-v*4],[0,.6,2],.88],
  [[3.79-.29*v,.23,-4.12+.26*v],[2.38,-.27,0],.78]
 ][shot];
 const short=typeof innerHeight==='number'&&innerHeight<530;
 if(short){at[1]-=(shot===0?.075:.047)*dist(eye,at);fov*=1.08}
 const camera=lookAt(eye,at,fov);
 camera.water={age,shot};camera.closeupDetail=true;
 return camera;
}
const waterBelt=(()=>{
 const rand=seeded('Outer field / ice stream');
 const shards=[];
 for(let i=0;i<244;i++){
  // Narrow into a distant stream. No object is tied to the lens.
  const x=rand()*2-1,near=(x+1)*.5,d=200-135*near+rand()*84;
  const y=.04-.28*x+(rand()-.5)*(.19+.54*near);
  shards.push({pos:[x*d*.87,y*d-8,d-43],size:(.3+rand()**4*4.3)*(.48+near),
   yaw:rand()*6.28,pitch:rand()*3,spin:(rand()-.5)*.05,model:i%9});
 }
 for(const [x,y,z,size] of [[15,-8,-18,4.6],[9,-9,-16,3.8],[18,-10,-8,5.2],[-16,-11,-12,3.8],
   [-14,5.48,-19,.66],[-13,2,-17,.29],[-13,-3.7,-21,.39],[-18,-3,-5,1.4],[14,-5,2,2.3],
   [-5,10,32,1.7],[-28,-5,14,4.1],[-31,-1,10,1.8],[6,12,42,1.42],[9,7,60,1.6]])
  shards.push({pos:[x,y,z],size,yaw:rand()*6.28,pitch:rand()*3,spin:.031,model:shards.length%9});
 return shards;
})();
function renderWater(r,camera){
 const {age,shot}=camera.water;
 const plant=shot===3||shot===5;
 const light={ambient:[.044,.078,.11],weight:1,rays:[
  {axis:V.unit([-.83,.84,plant?-.45:.19]),rgb:[1.73,1.18,.72]},
  {axis:V.unit([.32,.21,-.92]),rgb:[.19,.28,.38]}
 ]};
 if(!r.gl){
  light.ambient=light.ambient.map(Math.sqrt);
  for(const ray of light.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 const sun={pos:[-1840,877,2950],radius:43,color:'#ffdba2'};
 r.begin(camera,'art/sky-omicron.webp','#c79ab9',prefs.quality,null,sun,.67,{sample:()=>light});
 const globe=planetSurfacePath({name:'Malta',texture:'desert'},'Omicron Alpha');
 if(!plant)r.mesh('sphere',r.sphere,[2820,-1130,2150],2170,V.basis(2.4+.001*age),1,'#c79ab9',globe);
 for(const s of waterBelt){
  const delta=V.sub(s.pos,camera.eye),depth=V.dot(delta,camera.basis[2]);
  if(depth<=0||Math.abs(V.dot(delta,camera.basis[0]))>depth+s.size||
     Math.abs(V.dot(delta,camera.basis[1]))>.54*depth+s.size||!r.gl&&s.size/depth<.016)continue;
  // The distant belt has no collision bodies. Use its silhouette mesh
  // below a few pixels, leaving all playable ice at full resolution.
  const distant=s.size/depth<.013;
  r.mesh((distant?'ice-chip-':'drift-ice-')+s.model,()=>Landmarks.driftIce(s.model,distant),s.pos,s.size,
   V.basis(s.yaw+age*s.spin,s.pitch),10,'#ffffff','art/orbital-ice.webp');
 }
 if(!plant)r.mesh('water ice stream',Landmarks.iceStream,[0,0,170],1,V.basis(),7);
 if(plant)drawWaterPlant(r,age+(shot===5?9:0));
 else{
  const axes=V.basis(2.08,-.055,.035);
  drawWaterTender(r,[4,shot===4?4.3:1.46,0],axes,age,true);
  if(shot===4){
   drawShip(ship().model,[-12+1.3*age/(1+age),-1.63,8],pilotHullScale,axes,ship().livery||null,
    .69,r,false,false,age,null,pilotHullFinish());
  }else{
   const drift=.11*(1-Math.exp(-.17*age));
   const [right,up,front]=V.basis(.48+drift,.04,-1.79);
   const c=Math.cos(2.05),s=Math.sin(2.05);
   const moduleAxes=[V.sub(V.mul(right,c),V.mul(front,s)),up,V.add(V.mul(right,s),V.mul(front,c))];
   drawCondenser(r,[-3.28,-.84,-34.6],moduleAxes,age+.65);
   drawCondenser(r,[-14.5,1.65,-15],V.basis(.52,-.18,-1.73+drift),age+.44);
   drawCondenser(r,[-26.2,6.74,7],V.basis(.72,.22,-1.62-drift),age+.91);
  }
 }
 r.finish(plant);
}

// Cleave a convex solid against a set of mineral planes. Each fresh face
// gets an irregular edge around a darker core. Midpoint displacement uses
// shared coordinates to keep neighbouring fractured faces watertight.
function buildDriftIce(seed,{mesh,tri,grow},distant){
 const m=mesh(),rand=grow(6337+seed*3199),zero=[0,0,0];
 const planes=[];
 for(let i=0;i<16;i++){
  const y=2*(i+.5)/16-1,a=2.4*i+rand()*.52,r=Math.sqrt(1-y*y);
  planes.push({normal:[r*Math.cos(a),y,r*Math.sin(a)],radius:.55+rand()*.36});
 }
 const stretch=[.68+.39*rand(),.48+.42*rand(),.67+.39*rand()];
 const split=(a,b)=>{
  const mid=V.mix(a,b,.5);
  const k=Math.sin(V.dot(mid,[75,93,31])+seed);
  return V.mul(mid,1+.077*k*dist(a,b));
 };
 function facet(a,b,c,depth,frost){
  if(depth){
   const ab=split(a,b),bc=split(b,c),ac=split(a,c);
   facet(a,ab,ac,depth-1,frost);
   facet(ab,b,bc,depth-1,frost);
   facet(bc,c,ac,depth-1,.84*frost);
   facet(ab,bc,ac,depth-1,.45*frost);
   return;
  }
  const v=rand(),f=Math.min(1,frost*(.42+.55*rand())+.55*v**18);
  const col=[.13+.66*f,.31+.55*f,.43+.5*f];
  tri(m,a,b,c,col,.018+.12*f,zero);
 }
 for(const {normal:n,radius:d} of planes){
  const u=V.unit(V.cross(n,[0,1,0])),v=V.cross(n,u),centre=V.mul(n,d);
  let face=[[-2,-2],[2,-2],[2,2],[-2,2]].map(([x,y])=>V.add(centre,V.add(V.mul(u,x),V.mul(v,y))));
  for(const {normal:q,radius:h} of planes){
   if(n===q)continue;
   const cut=[];
   for(let j=0;j<face.length;j++){
    const a=face[j],b=face[(j+1)%face.length],da=V.dot(a,q)-h,db=V.dot(b,q)-h;
    if(da<=0)cut.push(a);
    if((da<0)!==(db<0))cut.push(V.mix(a,b,da/(da-db)));
   }
   face=cut;
  }
  if(face.length<3)continue;
  face=face.map(p=>p.map((x,i)=>x*stretch[i]));
  const mid=V.mul(face.reduce(V.add),1/face.length);
  const frost=rand()**2;
  for(let j=0;j<face.length;j++){
   const a=face[j],b=face[(j+1)%face.length];
   facet(a,b,mid,distant?0:2,frost);
   if(!distant&&rand()<.59){
    const lift=p=>V.mul(p,1.002);
    const from=V.mix(a,b,rand()*.83),tip=V.mix(from,mid,.31+.68*rand());
    tri(m,lift(from),lift(V.mix(from,b,.02)),lift(tip),'#bcefff',.14,zero);
   }
  }
 }
 return m;
}

// One batched mesh for the distant splinters. Keep the foreground ice
// separate to give the camera dolly parallax and distinct rotation.
function buildIceStream({mesh,tri,grow}){
 const m=mesh(),rand=grow(71317);
 for(let i=0;i<2900;i++){
  const u=rand(),x=(u-.5)*332,z=rand()*106-43;
  const y=-.39*x-11+(rand()+rand()-1)*(16+u*112);
  const size=.055+rand()**5*(.66+1.24*u);
  const center=[x,y,z],axes=V.basis(.5*rand(),.22*rand(),-.7+1.4*rand());
  const [a,b,c,d]=[[1,0,0],[-.8,.36,0],[-.6,-.45,0],[0,0,-.43]].map(q=>mountToWorld(q,center,axes,size));
  const frost=rand();
  tri(m,b,a,d,'#e9faff',.15+.32*frost,center);
  tri(m,a,c,d,'#4587b1',.19*frost,center);
  tri(m,b,d,c,'#85b8db',.17*frost,center);
 }
 return m;
}
