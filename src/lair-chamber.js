'use strict';

// St02c's fixed shell, its separate sliding-door part, and the six-spoked
// rotor share the lair_core solar at world Z −1119. Profiles are in metres.
const chamberReactorCenter=[2.670593,.018675,399.802979];
const chamberRotPeriod=10.000000954;
function surveyedLairChamber(){return p?.mission?.expeditionState?.plasmaWatch?.chamberRevision===1}
function chamberRotorAngle(age){
 const t=((age%chamberRotPeriod)+chamberRotPeriod)%chamberRotPeriod;
 // The angle crosses the authored +pi/-pi pair in one 30 Hz sample.
 const a=3.137225628,b=2*Math.PI-3.125020027,last=2*Math.PI-.008719999;
 if(t<5.000000477)return a*t/5.000000477;
 if(t<5.033333778)return a+(b-a)*(t-5.000000477)/.033333301;
 return b+(last-b)*(t-5.033333778)/(chamberRotPeriod-5.033333778);
}
function chamberRotorBasis(age){
 const a=chamberRotorAngle(age),c=Math.cos(a),s=Math.sin(a);
 return [[c,s,0],[-s,c,0],[0,0,1]];
}
function chamberAge(){
 const r=p?.mission?.expeditionState?.plasmaWatch;
 return r?Math.max(0,r.clock-(r.enteredAt??r.clock)):0;
}
function buildLairChamberPart(part,{mesh,quad,tri,tube}){
 const m=mesh(),skin='#364d51',shell='#34414a',rib='#526566',light='#82918a',joint='#4a505e';
 const point=(a,r,z)=>[2+r*Math.cos(a),1+r*Math.sin(a),z];
 // The galleries are hexagonal. Splitting their faces adds cladding without
 // rounding away the long planar wall on each side of the passage.
 function gallery(rows,sides,back){
  for(let i=1;i<rows.length;i++){
   const [za,ra]=rows[i-1],[zb,rb]=rows[i];
   const spans=Math.max(1,Math.ceil((zb-za)/82));
   for(let k=0;k<sides;k++){
    const a=k*2*Math.PI/sides,b=(k+1)*2*Math.PI/sides;
    for(let n=0;n<spans;n++){
     const lo=n/spans,hi=(n+1)/spans,z1=za+(zb-za)*lo,z2=za+(zb-za)*hi;
     const r1=ra+(rb-ra)*lo,r2=ra+(rb-ra)*hi;
     const A=point(a,r1,z1),B=point(b,r1,z1),C=point(b,r2,z2),D=point(a,r2,z2);
     quad(m,A,D,C,B,rows[i-1][2]??((i+k+n)%3===0?skin:back)); // winding faces the pilot inside
     if(sides===6&&n===0&&i%2)tube(m,A,B,1.4,1.4,joint,8);
    }
    tube(m,point(a,ra-2,za),point(a,rb-2,zb),sides===6?3.4:1.7,sides===6?3.4:1.7,rib,10);
   }
  }
 }
 if(part==='rotor'){
  const spokes=6;
  // Two opposed conical bosses project ~122 m ahead of/behind the wheel.
  for(const sign of [-1,1]){
   const rows=[[0,71],[29,66],[74,46],[103,33],[122,12]];
   for(let i=1;i<rows.length;i++){
    const [za,ra]=rows[i-1],[zb,rb]=rows[i];tube(m,[0,0,sign*za],[0,0,sign*zb],ra,rb,i%2?rib:joint,24);
   }
  }
  for(let k=0;k<spokes;k++){
   const a=Math.PI/2+k*2*Math.PI/spokes,xy=(r,w,z)=>[r*Math.cos(a)-w*Math.sin(a),r*Math.sin(a)+w*Math.cos(a),z];
   for(const [lo,hi,w1,w2] of [[48,85,15,22],[85,286,22,21],[286,346,21,23],[346,411,23,21]]){
    const contour=(r,w)=>[xy(r,-w,-14),xy(r,w,-14),xy(r,w,14),xy(r,-w,14)];
    const A=contour(lo,w1),B=contour(hi,w2);
    for(let i=0;i<4;i++)quad(m,A[i],B[i],B[(i+1)%4],A[(i+1)%4],i%2?joint:rib,0,xy((lo+hi)/2,0,0));
    quad(m,...B,light,0,xy(lo,0,0));
   }
   for(const side of [-1,1]){
    tube(m,xy(71,side*20,-16),xy(341,side*19,-16),3.7,2.8,light,9);
    // The inlaid veins travel with the rotor. Unequal lengths make
    // the direction readable even with six similar blades.
    for(const [lo,hi] of [[86,142],[154,238],[250,324],[348,397]]){
     const start=xy(lo,side*12,14),end=xy(hi,side*9,14);
     tube(m,start,end,3.4,2.8,'#98775e',7);
     tube(m,xy(lo+2,side*12,17),xy(hi-2,side*9,16.5),1.6,1.05,'#ffad7e',7,.86);
    }
   }
  }
  return m;
 }
 // Receiving corridor; central wheel gallery; narrow neck into the egg-shaped
 // power-cell vault; and the short axial collar leading to the lower lock.
 // The hexagon's flat sides are closer to the axis than its vertices.
 // Recess the lining over the full blade depth, including the end corners
 // and the offset between the spindle and the gallery centreline.
 const wheel=chamberReactorCenter[2];
 gallery([[-651,72],[-620,72],[-582,140],[-540,277],[-61,277],[8,365],[63,464],
  [180,464],[284,474],[wheel-48,474,rib],[wheel-30,488,'#202d36'],
  [wheel+30,488,rib],[wheel+48,472],[524,468],[642,464],[740,464],[825,301],[871,277],
  [1319,277],[1354,224],[1387,102],[1416,71],[1430,55]],6,shell);
 // Paired wear strips follow the fixed wall. Leave breaks by the corner
 // ribs so a pilot can distinguish them from the amber veins on the rotor.
 for(const z of [wheel-25,wheel+25])for(let i=0;i<6;i++){
  const a=i*Math.PI/3,b=a+Math.PI/3;
  const seat=(t,r)=>V.mix(point(a,r,z),point(b,r,z),t);
  tube(m,seat(.025,487),seat(.975,487),2.3,2.3,light,8);
  for(const t of [.07,.28,.49,.7])tube(m,seat(t,484.7),seat(t+.12,484.7),1.2,.8,'#8bd7c2',6,.67);
 }
 // The receiving mouth closes behind the inlet. Its measured centre is
 // at Z 1438.1, and the face slopes back to Z 1431.1 at a 50 m radius.
 for(let i=0;i<6;i++)tri(m,[2,1,1438.1],point((i+1)*Math.PI/3,55,1430),point(i*Math.PI/3,55,1430),shell);
 gallery([[-1767,61],[-1596,61],[-1550,143],[-1430,302],[-1350,379],[-1250,436],
  [-1158,457],[-1119,461],[-1019,441],[-897,371],[-798,302],[-724,178],[-677,102],[-651,72]],12,skin);
 for(const z of [-489,-185,126,678,1024,1250]){
  const radius=z<0||z>800?269:454;
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3,b=a+Math.PI/3;
   tube(m,point(a,radius,z),point(b,radius,z),4.2,4.2,rib,10);
   // Interrupted arcs pick out each hoop against the vapour. Their
   // centre lines follow the chords, including the narrower inlet.
   const seat=t=>V.mix(point(a,radius-4,z),point(b,radius-4,z),t);
   for(const t of [.07,.31,.55,.79]){
    tube(m,seat(t),seat(t+.14),1.9,1.6,z>0?'#f3ae83':'#94dbb6',7,.92);
   }
  }
 }
 for(let i=0;i<8;i++){
  const a=(i+.5)*Math.PI/4,va=point(a,176,-1514),vb=point(a,327,-1331),vc=point(a,419,-1158);
  tube(m,va,vb,7,11,rib,12);tube(m,vb,vc,11,6,rib,12);
  tube(m,vc,point(a,323,-909),6,10,rib,12);tube(m,point(a,323,-909),point(a,166,-735),10,6,rib,12);
 }
 // The visible cell sits between two horizontal electrode tips. The other
 // opposing assemblies are vertical bosses, recessed well away from the cell.
 for(const side of [-1,1]){
  for(const [a,b,r1,r2] of [[445,278,32,47],[278,126,47,14],[126,48,14,5],[48,35,5,24],[35,12,24,3.3]])
   tube(m,[side*a,0,-1119],[side*b,0,-1119],r1,r2,a<=48?light:rib,12);
  tube(m,[0,side*425,-1119],[0,side*272,-1119],72,110,shell,14);
  tube(m,[0,side*272,-1119],[0,side*185,-1119],110,108,rib,14);
  for(const reach of [160,221,269]){
   const radius=14+33*(reach-126)/152;
   tube(m,[side*(reach-3),0,-1119],[side*(reach+3),0,-1119],radius+1,radius+2,'#85e6c1',12,.78);
  }
 }
 // Original fixed door component behind the lower lock at world Z -1667.17.
 tube(m,[-2.37,.26,-1667.20],[-2.37,.26,-1667.14],61.72,61.72,shell,6);
 return m;
}
// One of six pressure leaves. The fascia is a shallow dish with overlapping
// skins behind its bevel. Local +X is the slide axis and -Z faces the ship.
function buildLockPetal({mesh,quad,tri,tube}){
 const m=mesh(),edge='#263439',brass='#a77c51',lip='#84aeaa',jade='#466963';
 const green='#80f8d0',dark='#101d24',light='#ffb96c',half=Math.PI/6;
 // The outer apron runs flat along the guides. Continuing the bowl's
 // curve past the last joint would expose the sector on wide displays.
 const at=(r,a,z=0)=>[r*Math.cos(a),r*Math.sin(a),.007*Math.min(r,23)**2+z];
 function band(lo,hi,a,b,z,c,e=0,n=6,rise=0){
  for(let i=0;i<n;i++){
   const l=a+(b-a)*i/n,h=a+(b-a)*(i+1)/n;
   quad(m,at(lo,l,z),at(lo,h,z),at(hi,h,z+rise),at(hi,l,z+rise),c,e);
  }
 }
 // The overlap is behind the leading edge, so adjacent leaves never
 // share a lit face. Seal the very tip where all six sections seat.
 tri(m,[-.18,0,.36],[2,1.28,.36],[2,-1.28,.36],dark,.35);
 for(const [a,b] of [[0,1.72],[1.72,4.4],[4.4,8.7],[8.7,13.9],[13.9,23],[23,42]]){
  band(a,b,-half-.008,half+.008,.3,dark,.35);
  band(a,b,-half,half,0,edge,.11);
  const gap=.035/Math.max(1,a),angle=half-gap;
  band(a+.08,b-.08,-angle,angle,-.07,jade,.15);
  band(a+.03,a+.17,-angle,angle,-.08,lip,.18,6,-.09);
  band(a+.17,a+.29,-angle,angle,-.17,brass,.19,6,.1);
  band(b-.31,b-.18,-angle,angle,-.1,dark);
  for(const sign of [-1,1]){
   const tip=sign*(angle-.06);
   tube(m,at(a+.31,tip,-.1),at(b-.31,tip,-.1),.045,.084,brass,7);
  }
 }
 // Recessed channels, scalloped edges, fasteners and the short luminous
 // elements of the locking ring all move with their own leaf.
 for(const r of [1.16,3.92,7.31,12.25]){
  band(r-.23,r+.22,-.46,.46,-.21,dark,.14);
  const count=Math.ceil(1.8*r);
  for(let i=0;i<count;i++){
   const a=-.44+i*.88/count,b=a+.72/count;
   band(r-.094,r+.093,a,b,-.25,r>4?green:light,1.12,2);
  }
 }
 for(let i=-3;i<=3;i++){
  const a=i*.106;
  for(const r of [2.32,5.14,9.56]){
   const end=r+(r>8?2.1:r>4?1.56:.97)-Math.abs(i)*.12;
   band(r,end,a-.043,a+.043,-.2,dark,.12,1);
   band(r+.06,end-.06,a-.032,a+.032,-.24,i%2?edge:jade,.25,1,-.14);
   if(!i)band(r+.11,end-.13,-.012,.012,-.29,green,1,1,-.15);
  }
 }
 for(const a of [-.39,.39])for(const r of [2.53,5.66,9.86,11.02]){
  tube(m,at(r,a,-.14),at(r,a,-.39),.2,.13,brass,8);
  tube(m,at(r,a,-.39),at(r,a,-.45),.083,.083,dark,6);
 }
 return m;
}
function drawLairChamber(r){
 if(!surveyedLairChamber()){
  r.mesh('choir-core-chamber',Landmarks.lairChamber,[0,0,0],1,V.basis(0),6,'#ffffff','art/material-choir.webp');return;
 }
 r.mesh('lair-vault',Landmarks.lairVault,[0,0,0],1,V.basis(0),20,'#ffffff','art/material-choir.webp');
 r.mesh('lair-reactor',Landmarks.lairReactor,chamberReactorCenter,1,chamberRotorBasis(chamberAge()),20,'#ffffff','art/material-choir.webp');
}
function surveyedChamberContact(from,axis,limit){
 const wall=meshContact(Landmarks.lairVault(),from,axis,limit);
 const rotor=orientedMeshContact(Landmarks.lairReactor(),chamberReactorCenter,chamberRotorBasis(chamberAge()),1,from,axis,wall?.distance??limit);
 return rotor||wall;
}

// The long central gallery has a clear annulus outside the rotating tips. Go
// To takes the side nearest the pilot, then rejoins the reactor-room axis
// before the narrow throat. Manual flight can pass between any two spokes.
function chamberHelmPoint(from,to){
 if(!surveyedLairChamber()||!inLairCore()||to[2]>=-640)return null;
 const z=from[2];
 // The empty cell socket is only 22 m across. Pass above or below both
 // horizontal jaws on the way to the lower lock, clear of the vertical bosses.
 if(to[2]<-1500&&z< -710&&z> -1250)return [0,from[1]<-10?-65:65,z> -985?-1005:-1275];
 if(z< -425)return null;
 const side=from[0]<-10?-1:1;
 if(z>850)return [side*190,0,825];
 // Allow for drift while turning onto the straight. Pointing directly
 // at the 433 m track on entry let a Lintel hit the wall at z ≈ 500.
 if(z>605)return [side*396,0,578];
 if(z>235)return [side*433,0,215];
 if(z>0)return [side*190,0,-25];
 return [0,0,-550];
}
function nearbyChamberSurface(mesh,from,to,radius){
 const lo=from.map((x,i)=>Math.min(x,to[i])-radius),hi=from.map((x,i)=>Math.max(x,to[i])+radius);
 let near=false;nearbyMeshFaces(contactTree(mesh),lo,hi,()=>{near=true});return near;
}
function sweepChamberPilot(from,to,dt){
 const delta=V.sub(to,from),d=V.len(delta),orientation=flight.direction,radius=Math.max(16,pilotModelRadius()+4);
 let impact;
 if(d>1e-7&&nearbyChamberSurface(Landmarks.lairVault(),from,to,radius)){
  const wall=fittedPilotSweep(from,to).mesh(Landmarks.lairVault(),[0,0,0],V.basis(0),1);
  if(wall)impact={fraction:wall.distance/d,hit:wall};
 }
 if(Math.min(from[2],to[2])<chamberReactorCenter[2]+145&&Math.max(from[2],to[2])>chamberReactorCenter[2]-145){
  const age=chamberAge(),segments=Math.max(1,Math.ceil(dt/.02));
  // In the rotor's end frame each segment sweeps the fitted pilot relative to
  // the rotating blades. A stationary ship still crosses the moving mesh.
  for(let i=0;i<segments;i++){
   const a=i/segments,b=(i+1)/segments,A=chamberRotorBasis(age+dt*a),B=chamberRotorBasis(age+dt*b);
   const start=V.mix(from,to,a),end=V.mix(from,to,b);
   const localStart=localWeaponAxis(V.sub(start,chamberReactorCenter),A),localEnd=localWeaponAxis(V.sub(end,chamberReactorCenter),B);
   if(!nearbyChamberSurface(Landmarks.lairReactor(),localStart,localEnd,radius))continue;
   const rotorStart=mountToWorld(localStart,chamberReactorCenter,B,1);
   const length=dist(rotorStart,end);if(length<1e-8)continue;
   const hit=fittedPilotSweep(rotorStart,end,{...flight,pos:end,direction:orientation}).mesh(Landmarks.lairReactor(),chamberReactorCenter,B,1);
   if(!hit)continue;
   const fraction=a+(b-a)*hit.distance/length;
   if(!impact||fraction<impact.fraction)impact={fraction,hit,moving:true};
   break;
  }
 }
 if(!impact)return;
 const {hit,fraction,moving}=impact,n=hit.normal,point=V.mix(from,to,fraction);
 let surface=[0,0,0];
 if(moving){
  const offset=V.sub(hit.point||point,chamberReactorCenter),rate=2*Math.PI/chamberRotPeriod;
  surface=[-offset[1]*rate,offset[0]*rate,0];
 }
 const normalSpeed=V.dot(surface,n);
 flight.vel=V.sub(flight.vel,surface);
 resolveHullImpact(from,d>1e-7?V.unit(delta):[0,0,0],{...hit,distance:d*fraction});
 flight.vel=V.add(flight.vel,surface);
 if(moving&&normalSpeed>0)flight.pos=V.add(flight.pos,V.mul(n,normalSpeed*dt*(1-fraction)));
}
