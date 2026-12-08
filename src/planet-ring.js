'use strict';

// Local +Z faces inbound traffic. The octagonal housings remain stationary as
// each berth's two leaves rotate around their own transverse pins.
const planetRingHinges=[
 [[-98.03,93.57,12.17],[-99.23,-92.82,12.95]],
 [[97.95,93.57,12.17],[96.75,-92.82,12.95]]
];
// Seconds and radians at the two measured hinge controllers. The lower
// mechanism settles back a fraction of a degree at the end of its stroke.
const planetRingLeafTravel=[
 [[0,0],[.13333,.00553],[.26667,.02181],[.4,.04807],[.56667,.09378],[.73333,.15238],[.9,.22239],
  [1.1,.31934],[1.33333,.44701],[1.6,.60710],[2.4,1.11822],[2.66667,1.27841],[2.9,1.40622],
  [3.1,1.50331],[3.26667,1.57346],[3.43333,1.63223],[3.6,1.67812],[3.73333,1.70454],[3.86667,1.721],[4,1.72672]],
 [[0,0],[.13333,.00021],[.26667,-.01086],[.4,-.03241],[.56667,-.07287],[.73333,-.12689],[.9,-.19289],
  [1.1,-.28571],[1.3,-.39082],[1.56667,-.54541],[1.96667,-.79518],[2.4,-1.06755],[2.66667,-1.22451],
  [2.86667,-1.33215],[3.06667,-1.42814],[3.23333,-1.49729],[3.4,-1.55489],[3.56667,-1.59939],
  [3.7,-1.6245],[3.83333,-1.63941],[3.96667,-1.64332],[4,-1.64249]]
];
function planetRingLeafAngle(i,fraction){
 const curve=planetRingLeafTravel[i],t=clamp(fraction,0,1)*4;
 const right=curve.findIndex(row=>row[0]>=t);
 if(right===0)return 0;
 const [a,x]=curve[right-1],[b,y]=curve[right];
 return x+(y-x)*(t-a)/(b-a);
}
const planetRingLamps={
 green:[[49.12,.17,60.81],[147.23,.32,60.85],[49.29,.32,-4.49],[147.12,.32,-4.44],
  [-49.53,.32,-4.44],[-147.36,.32,-4.49],[-49.42,.32,60.85],[-147.54,.17,60.81]],
 white:[[-197.44,21.74,.19],[-196.86,-22.36,.19],[196.98,21.76,.19],[197.56,-21.89,.19],
  [75.41,-95.24,.19],[119.78,95.73,.19],[119.99,-95.24,.19],[152.44,.04,106.41],[76.12,95.72,.19],[44.30,-.51,105.91],
  [-76.87,95.73,.19],[-76.66,-95.24,.19],[-119.82,-95.24,.19],[-120.53,95.72,.19],[-44.79,.04,106.41],[-152.93,-.51,105.91]],
 red:[[-205.52,1.47,.19],[205.43,1.47,.19]]
};
// Positive native X is inbound pilot right. Rook's frame looks out of the
// berth, so a point to that pilot's right has negative local X.
for(const lights of Object.values(planetRingLamps))for(const point of lights)point[0]*=-1;
function buildPlanetRingPart(part,{mesh,box,tube,quad,join,cap},detailed=true){
 const m=mesh(),steel='#6c7371',edge='#a0a49a',iron='#40494b',dark='#303a3d',oxide='#914f37',ochre='#c89746';
 m.uv=[];m.surfaceAtlas='art/planetary-berth-panels.webp';m.surfaceTexture='art/material-hull.webp';
 // Register a single replacement panel to one tile. The same UVs work in
 // Canvas, and the thin metal between adjacent sheets keeps a solid profile.
 function plate(points,color,inside,tile){
  const start=m.p.length;
  quad(m,...points,color,0,inside);
  while(m.uv.length<start/3*2)m.uv.push(-1,-1);
  const uv=[[.015,.02],[.985,.02],[.985,.98],[.015,.98]];
  for(let i=start;i<m.p.length;i+=3){
   const j=points.findIndex(q=>q[0]===m.p[i]&&q[1]===m.p[i+1]&&q[2]===m.p[i+2]);
   m.uv.push((tile%4+uv[j][0])/4,(Math.floor(tile/4)+uv[j][1])/2);
  }
 }
 if(part==='hoop'){
  const rim=(i,x,y,z)=>{const a=(i+.5)*Math.PI/4;return [x*Math.cos(a)/Math.cos(Math.PI/8),y*Math.sin(a)/Math.cos(Math.PI/8),z]};
  for(let i=0;i<8;i++){
   const profile=[[76,77,-12],[79,80,-17],[91,91,-17],[95,95,-12],[95,95,11],[91,91,16],[80,81,16],[76,77,12]];
   const sections=[i,i+1].map(k=>profile.map(row=>rim(k,...row)));
   const inside=V.mix(rim(i,85,86,0),rim(i+1,85,86,0),.5);
   for(let k=0;k<8;k++){
    const next=(k+1)%8,q=[sections[0][k],sections[1][k],sections[1][next],sections[0][next]];
    if(k===7||k===3||k===5||k===1){
     for(let j=0;j<3;j++){
      const patch=[V.mix(q[0],q[1],j/3),V.mix(q[0],q[1],(j+1)/3),V.mix(q[3],q[2],(j+1)/3),V.mix(q[3],q[2],j/3)];
      plate(patch,k===7?oxide:steel,inside,k===7?(j%2?6:3):k===5&&j===1?1:[0,2,5,7][(i+j)%4]);
     }
    }else quad(m,...q,k===4||k===0?edge:iron,0,inside);
   }
   // The low-detail casing keeps the complete bevels, aperture and paint.
   if(!detailed)continue;
   // Twin raised longitudinal rim rails, discrete ribs and hazard inserts.
   for(const z of [-16.5,15.5])for(const r of [79.5,92.5])
    tube(m,rim(i,r,r,z),rim(i+1,r,r,z),.85,.85,edge,6);
   for(let j=0;j<3;j++){
    const q=(r,z)=>V.mix(rim(i,r,r,z),rim(i+1,r,r,z),(j+.15)/3);
    tube(m,q(94,-12),q(94,12),1.35,1.35,iron,6);
    tube(m,q(80,16.2),q(91,16.2),1.1,1.1,j===0?ochre:edge,6);
   }
   if(i<3){
    // Roof walks have stanchions on both edges. Each follows the current
    // facet so the posts meet the cladding on the sloped sides.
    const walk=(u,z,h)=>{const q=V.mix(rim(i,95,95,z),rim(i+1,95,95,z),u);return V.add(q,[0,h,0])};
    for(const z of [-8,8]){
     for(const u of [.15,.35,.55,.75,.85])tube(m,walk(u,z,0),walk(u,z,3),.28,.28,ochre,5);
     tube(m,walk(.15,z,3),walk(.85,z,3),.31,.31,ochre,6);
    }
   }
  }
 }else if(part==='bridge'){
  // The outboard service pods and central box girder sit across the waist.
  for(const x of [-190,0,190]){
   if(x){buildPlanetRingGunPod(m,x,{box,tube,join,cap,plate},detailed);continue}
   const width=40;
   box(m,[x,1,0],[width,39,30],steel);
   for(const z of [-15.3,15.3]){
    box(m,[x,1,z],[width-3,34,1.2],dark);
    const f=z*1.044;
    plate([[x-width/2+2,-15,f],[x+width/2-2,-15,f],[x+width/2-2,17,f],[x-width/2+2,17,f]],iron,[x,1,0],1);
    if(detailed)for(let j=0;j<4;j++)box(m,[x,-12+j*8,z*1.063],[width-4,.55,.65],iron);
    box(m,[x,1,z*1.05],[1.1,34,.8],edge);
   }
   for(const side of [-1,1]){
    const end=x+side*(width/2-1.1);
    box(m,[end,1,0],[2.3,40,30.5],edge);
    if(detailed){
     for(const z of [-11,0,11])tube(m,[end,20,z],[end,23.2,z],.38,.38,ochre,5);
     tube(m,[end,23,-11],[end,23,11],.46,.46,ochre,6);
    }
   }
  }
  // Four striped guide spars flank the approaches. Their tips splay away
  // from the two clear axes. They carry the green near lights and white tips.
  const guides=[];
  for(const [nominal,tip] of [[49.3,44.3],[147.1,152.4],[-49.5,-44.8],[-147.4,-152.9]]){
   const center=planetRingSockets[nominal<0?0:1],away=Math.sign(nominal-center);
   const root=center+away*(4.3+(nominal<0?48.2:47.8));
   const foot=[root,0,-5],end=[tip,0,106];
   guides.push([foot,end]);
   const wall=center+away*79;
   // The spar sockets are inboard of the octagonal frame. Tapered siderails
   // support them at both rearward stations, leaving the bore unobstructed.
   const shoulder=[wall,0,-4];
   const housing=(x,y,z,half)=>[[x,-y,z-half],[x,y,z-half],[x,y,z+half],[x,-y,z+half]];
   const rear=housing(wall,13.5,1,12),nose=housing(root+away*1.8,5.3,0,6.5);
   join(m,rear,nose,steel);cap(m,nose,iron,0,shoulder);
   const mid=V.mix(foot,end,.56);
   tube(m,[wall,6,9],mid,2.1,1.5,steel,8);
   tube(m,[wall,-6,9],mid,2.1,1.5,iron,8);
   for(let i=0;i<12;i++){
    const a=V.mix(foot,end,i/12),b=V.mix(foot,end,(i+1)/12);
    tube(m,a,b,2.3-i*.074,2.3-(i+1)*.074,i%2?ochre:iron,6);
   }
   tube(m,[root,0,-5],[root,0,4],4.3,3.8,steel,10);
  }
  for(const [slot,coords] of planetRingHinges.entries())for(const [j,hinge] of coords.entries()){
   const [x,y,z]=hinge,s=j?-1:1;
   box(m,[x,y-s*1.3,z-1.5],[43,15,24],iron);
   for(const side of [-1,1]){
    const xx=x+side*19;
    box(m,[xx,y,z],[4.8,15,24],steel);
    tube(m,[xx,y,z],[xx+side*4,y,z],6.5,6,edge,12);
    tube(m,[xx+side*4,y,z],[xx+side*4.7,y,z],3.2,3.1,slot?oxide:ochre,10);
   }
  }
  if(detailed)for(const [color,points] of Object.entries(planetRingLamps)){
   for(const [x,y,z] of points){
    // The edge lights stand clear of the shell on little stems.
    const sign=Math.sign(x),side=color==='red';
    if(side)tube(m,[x-sign*5.6,y,z],[x,y,z],.86,.47,iron,6);
    else if(color==='green'||z>100){
     const anchors=guides.map(([a,b])=>V.mix(a,b,clamp((z-a[2])/(b[2]-a[2]),0,1)));
     const seat=anchors.reduce((best,q)=>Math.abs(q[0]-x)<Math.abs(best[0]-x)?q:best);
     tube(m,[seat[0],-.45,seat[2]],[x,y+.14,z],.48,.32,iron,6);
    }
    box(m,[x,y,z],[.72,.72,.72],color==='red'?'#cf5644':color==='green'?'#86d9bd':'#c5c7b3',.6);
   }
  }
 }else if(part==='ram'||part==='rod'){
  // Both ends are pinned. The rod slides inside the sleeve as its own
  // attachment travels through the leaf arc. Local +Z follows the piston.
  const sleeve=part==='ram',length=sleeve?20:17,width=sleeve?1.85:1;
  tube(m,[0,0,0],[0,0,length],width,width,sleeve?steel:edge,12);
  tube(m,[0,0,1.1],[0,0,2.8],width+.55,width+.55,sleeve?ochre:iron,12);
  if(sleeve)tube(m,[0,0,18],[0,0,20.3],2.25,2.25,iron,12);
  tube(m,[-2.8,0,0],[2.8,0,0],2.2,2.2,iron,12);
 }else if(part==='upper'||part==='lower'){
  const sign=part==='upper'?1:-1,rows=[[0,0,14],[-5,18,17],[-17,37,18.8],[-36,55,19.2],[-57,68,19],[-78,74,17.8]];
  // Each leaf is an independently pinned, curved box beam. The cellular
  // interior faces away from its sun-bleached outer armour.
  const section=(y,z,w)=>[[-w,sign*(y-2.8),z-2.1],[w,sign*(y-2.8),z-2.1],[w,sign*(y+2.8),z+2.1],[-w,sign*(y+2.8),z+2.1]];
  const rings=rows.map(row=>section(...row));
  for(let i=0;i<rings.length-1;i++){
   const a=rings[i],b=rings[i+1],center=V.mix(V.mix(a[0],a[2],.5),V.mix(b[0],b[2],.5),.5);
   for(let k=0;k<4;k++){
    const j=(k+1)%4,q=[a[k],a[j],b[j],b[k]];
    if(k===0||k===2)plate(q,k===0?oxide:steel,center,k===0?6:i===0?4:[0,2,5][i%3]);
    else quad(m,...q,iron,0,center);
   }
   if(!detailed)continue;
   for(const k of [0,1,2,3])tube(m,a[k],b[k],1.0,.95,k<2?oxide:edge,6);
   tube(m,b[0],b[1],.95,.95,iron,6);
   tube(m,b[2],b[3],1.3,1.3,i===0?ochre:edge,6);
   for(let j=1;j<=2;j++){
    const off=j/3;
    tube(m,V.mix(a[0],b[0],off),V.mix(a[1],b[1],off),.6,.6,oxide,5);
   }
  }
  const core=V.mix(rings[1][0],rings[1][2],.5);
  cap(m,rings[0],iron,0,core);cap(m,rings.at(-1),ochre,0,core);
  tube(m,[-18.8,0,0],[18.8,0,0],5.6,5.6,iron,16);
 }
 while(m.uv.length<m.p.length/3*2)m.uv.push(-1,-1);
 return m;
}
const planetRingMeshFactories=Object.fromEntries(['hoop','bridge','upper','lower','ram','rod'].map(part=>[part,()=>Landmarks.planetRingPart(part)]));
const distantPlanetRingMeshes=Object.fromEntries(['hoop','bridge','upper','lower'].map(part=>[part,()=>Landmarks.planetRingPart(part,false)]));
function planetRingParts(port,b,visit,detailed=true){
 const pose=local=>mountToWorld(local,b.ringCenter,b.basis,1);
 const factories=detailed?planetRingMeshFactories:distantPlanetRingMeshes;
 const prefix=detailed?'planetary berth ':'distant planetary berth ';
 const part=(id,pos,axes=b.basis)=>visit(prefix+id,factories[id],pos,axes,1);
 if(detailed&&port.ringBattery)planetRingGunParts(port,visit);
 part('bridge',b.ringCenter);
 for(let slot=0;slot<2;slot++){
  part('hoop',pose([slot?98.1:-98.5,0,0]));
  const fraction=planetRingOpening(port,slot);
  for(const [i,hinge] of planetRingHinges[slot].entries()){
   const angle=planetRingLeafAngle(i,fraction);
   const axes=V.basis(0,angle).map(axis=>worldWeaponAxis(axis,b.basis));
   const pivot=pose(hinge),sign=i?-1:1;
   part(i?'lower':'upper',pivot,axes);
   if(!detailed)continue;
   for(const side of [-1,1]){
    const base=mountToWorld([side*14.5,-sign*13,-10],pivot,b.basis,1);
    const lug=mountToWorld([side*14.5,-sign*5.5,17],pivot,axes,1);
    const z=V.unit(V.sub(lug,base)),x=b.basis[0],y=V.cross(z,x);
    part('ram',base,[x,y,z]);
    part('rod',lug,[x,V.mul(y,-1),V.mul(z,-1)]);
   }
  }
 }
}
function renderPlanetRing(port,b,r,t){
 const range=dist(r.cam.eye,b.ringCenter);
 if(range>15000)return;
 // All four leaves and both clearance channels remain visible through the
 // change. Only fittings under one pixel in the current view drop away.
 const pixelsPerMetre=(r.canvas?.height||800)/(2*Math.tan((r.cam.fov||1)/2)*Math.max(1,range-260));
 planetRingParts(port,b,(key,make,pos,basis,scale)=>r.mesh(key,make,pos,scale,basis,9,'#ffffff'),pixelsPerMetre>.25);
 if(range>2400)return;
 for(const [color,points] of Object.entries(planetRingLamps)){
  points.forEach((point,i)=>{
   const phase=t+i*.073;
   if(color==='green'&&phase%.6>.2||color==='red'&&phase%5>3)return;
   const at=mountToWorld(point,b.ringCenter,b.basis,1);
   r.glow(at,color==='green'?'#7ee6b5':color==='red'?'#f35345':'#f5e6c4',1.5);
  });
 }
}
