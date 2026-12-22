'use strict';
// +Z is the freighter's nose. The recorder's servicing face looks back
// down the approach (−Z). Only the strikers swing outside its pressure case.
function buildFareHardware(part,{mesh,box,tube,quad,join,cap,shade,grow}){
 const m=mesh(),rng=grow(14028),sides=[-1,1];
 const dark='#191d23',iron='#45484b',ash='#79766d',tile='#dbcdb1',gold='#d88b25',
  brass='#d19955',rust='#933d27',indigo='#284561',warm='#ffc15c';
 const plate=(x,y,z,w,h,d,c,e)=>box(m,[x,y,z],[w,h,d],c,e);
 const rod=(a,b,r,c,n=8,e=0)=>tube(m,a,b,r,r,c,n,e);
 const post=(x,z,a,b,r,c,n=16)=>rod([x,a,z],[x,b,z],r,c,n);
 if(part==='ship'){
  // The cabin is an eight-chine shell with a sloped glazed deck.
  const ring=(z,w,lo,hi,k)=>[[-w+k,lo],[w-k,lo],[w,lo+k],[w,hi-k],[w-k,hi],[-w+k,hi],[-w,hi-k],[-w,lo+k]].map(([x,y])=>[x,y,z]);
  const sections=[[5,4,-3.2,3.5,.8],[8.1,4.25,-3.2,3.55,.95],[10.3,4,-3,3.1,1],
   [13.44,3.4,-2.6,1.23,.62],[14.63,3.05,-2,.8,.5],[15,2.7,-1.7,.54,.4]];
  const hull=sections.map(a=>ring(...a));
  for(let i=1;i<hull.length;i++)join(m,hull[i-1],hull[i],[iron,tile,ash,tile,gold,iron][i]);
  cap(m,hull.at(-1),gold,0,[0,0,14]);cap(m,hull[0],iron,0,[0,0,7]);
  for(let i=-2;i<=2;i++){
   const x=i*1.11;
   quad(m,[x-.54,2.99,10.58],[x+.54,2.99,10.58],[x+.54,1.46,13.16],[x-.54,1.46,13.16],dark,0,[0,0,12]);
   for(const y of [1.65,1.84,2.61])plate(x,y,13.18-(y-1.46)*1.68,.72,.056,.085,warm,.64);
  }
  plate(0,3.45,7.1,4.8,.48,2.46,iron);
  plate(0,3.77,7.1,3.69,.43,2.29,tile);
  plate(0,0,-3.8,8.3,6.62,18,dark);
  for(const s of sides){
   // Side panes follow the two sloped bridge panels rather than a flat decal.
   const pane=(u,v)=>[s*(4.028-.6*u),.16+(1.85-1.475*u)*v,10.3+3.14*u];
   for(let i=0;i<3;i++){
    const a=.04+.29*i,b=a+.253;
    quad(m,pane(a,0),pane(b,0),pane(b,1),pane(a,1),dark,0,[0,0,11]);
    rod(pane(a,.13),pane(b,.13),.028,warm,6,.79);
   }
   for(let j=0;j<3;j++){
    const start=[s*4.05,-.32-.213*j,10.27],end=[s*3.45,-.32-.213*j,13.4];
    rod(start,end,.068,j===2?gold:iron);
   }
   for(let i=0;i<5;i++)plate(s*4.27,2.73,5.68+i*.422,.14,.15,.296,i%2?iron:gold,.24);
   plate(s*1.95,-.53,15.02,.8,.98,.15,dark);
   for(const h of [-.74,-.34])plate(s*1.95,h,15.12,.53,.29,.1,warm,1);
   for(const y of [-1,1]){
    const x=2.34*s;
    for(const [z,d,r,col] of [[-12,2.7,1.63,iron],[-13.45,.44,1.53,ash],[-14.04,.94,1.38,dark],[-14.7,.39,1.24,iron],[-14.93,.12,.89,'#72c8ff']])
     rod([x,y*1.84,z+d/2],[x,y*1.84,z-d/2],r,col,16,z<-14.8?.72:0);
    for(let i=0;i<2;i++){
     const cy=y*1.935,z=.94-i*8.5;
     plate(x,cy,z,4.31,3.69,8.31,shade(indigo,.8+.38*rng()));
     for(const a of sides){
      plate(x,cy,z+a*3.99,4.54,3.85,.27,iron);
      plate(s*4.51,cy+a*1.72,z,.17,.25,8.18,iron);
      for(const b of sides){
       plate(4.63*s,cy+a*1.54,z+3.77*b,.26,.63,.74,ash);
       plate(4.79*s,cy+a*1.54,z+3.77*b,.12,.28,.36,dark);
       plate(4.864*s,cy+a*1.54,z+3.77*b,.04,.091,.17,gold,.24);
      }
     }
     const stripe=(a,b)=>[4.505*s,cy+1.58*a,z+1.73*a+.57*b];
     quad(m,stripe(-1,-1),stripe(1,-1),stripe(1,1),stripe(-1,1),tile,0,[0,cy,z]);
     for(let j=0;j<9;j++){
      const dz=z+3.42-.855*j;
      plate(4.53*s,cy,dz,.052,3.21,.048,dark);
      for(const b of sides)plate(s*4.57,cy+b*1.41,dz,.064,.071,.1,ash);
      plate(x,3.82*y,dz,3.74,.08,.095,iron);
     }
     for(let j=0;j<42;j++)plate(s*4.522,cy+3*rng()-1.5,z+7*rng()-3.5,.018,.012+.063*rng(),.024+.23*rng(),rng()<.4?rust:iron);
    }
    for(let j=0;j<3;j++){
     const z=6.03+1.35*j;
     plate(s*4.17,y*1.35,z,.39,1.96,1.24,iron);
     for(let k=-2;k<=2;k++)plate(s*4.4,y*1.35+k*.31,z,.09,.154,.99,dark);
    }
   }
   rod([4.31*s,0,8.9],[4.31*s,0,-12.6],.16,ash);
   for(let i=0;i<7;i++)plate(s*4.4,0,8.55-i*3.45,.27,.35,.5,gold,.32);
  }
 }else if(part==='recorder'){
  // Fractured coal plinth, flanged cylinder, glazed indicators and dish.
  const belt=(y,r)=>Array.from({length:20},(_,i)=>{
   const a=i*Math.PI/10,d=r*(.81+.19*rng());
   return [Math.cos(a)*d,y+rng()*.75,Math.sin(a)*d];
  });
  const rock=[belt(-8.75,3.6),belt(-6.95,7.38),belt(-5.21,6.47),belt(-4.93,4.12)];
  for(let i=1;i<rock.length;i++)join(m,rock[i-1],rock[i],shade(iron,.48+.31*rng()));
  cap(m,rock[0],dark,0,[0,-5,0]);cap(m,rock[3],iron,0,[0,-7,0]);
  for(const [a,b,r,c] of [[-5.5,4.7,3.54,iron],[-4.71,-4.39,4.42,ash],[-4.32,-3.21,3.62,dark],
   [-3.17,-1.55,3.56,rust],[-1.49,.43,3.56,tile],[.55,1.31,3.56,rust],[1.39,3.67,3.56,ash],[3.74,4.05,3.63,dark],[4.11,4.48,3.59,ash],[4.7,5.22,3.18,iron],[5.22,5.48,2.5,ash]])
   post(0,0,a,b,r,c,32);
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,x=Math.sin(a),z=Math.cos(a);
   post(x*3.58,z*3.58,-4.44,4.57,.075,i%4?iron:ash,6);
   for(const y of [-4.22,3.91,4.58])post(x*3.68,z*3.68,y-.1,y+.1,.118,ash,6);
   if(!(i%3))rod([x*4.92,-4.99,z*4.92],[x*3.54,-2.66,z*3.54],.27,iron);
  }
  post(0,0,5,6.24,.44,dark);
  tube(m,[0,6.01,0],[0,6.76,.27],.52,2.02,ash,28);
  post(0,.18,6.37,7.58,.098,brass);
  for(const s of sides){
   const x=.798*s;
   plate(s*1.43,4.88,-2.78,1.84,1.16,1.37,dark);
   plate(s*1.43,4.88,-3.52,1.56,.89,.3,brass);
   plate(s*1.43,4.88,-3.7,1.33,.67,.16,warm,.78);
   for(let j=-5;j<=5;j++)plate(s*1.43+j*.113,4.88,-3.793,.023,.66,.025,gold,.45);
   post(3.45*s,-1.16,2.6,6.5,.069,ash);
   post(3.45*s,-1.16,6.15,6.45,.114,gold);
   for(const z of [-3.18,-5.24]){
    plate(s*2.46,1.01,z,.29,5.58,.34,gold);
    plate(0,1.01+s*2.645,z,5.22,.33,.34,gold);
   }
   for(const y of [-1.62,3.64]){
    plate(s*2.46,y,-4.2,.36,.35,2.53,gold);
    plate(s*2.46,y,-5.3,.58,.55,.46,brass);
    rod([s*2.46,y,-5.52],[s*2.46,y,-5.63],.161,iron,6);
   }
   for(const h of [-1,1])rod([s*2.46,1+h*2.52,-5.2],[s*2.46,1,-3.23],.106,gold);
   post(x,-4.45,2.31,3.71,.095,brass);
   for(const [a,b,r,c] of [[-.71,2.67,.52,brass],[-.68,-.5,.56,gold],[2.42,2.58,.56,gold],[-.41,-.33,.53,iron],[2.25,2.32,.53,iron],[2.67,2.87,.28,brass]])
    post(x,-4.45,a,b,r,c,24);
   rod([s*1.83,-1.53,-5.27],[s*1.83,-.62,-5.27],.14,iron);
   rod([s*1.83,-.62,-5.12],[s*1.83,-.62,-5.52],.19,ash);
   for(let i=0;i<5;i++){
    plate(s*3.54,-2.8+i*.71,0,.36,.64,1.51,i%2?ash:iron);
    for(const dz of [-.54,.54])post(s*3.82,dz,-3.5,2,.055,rust);
   }
  }
  for(let i=-3;i<=3;i++)plate(.42*i,-3.69,-3.64,.27,.157,.26,'#82dbff',.91);
  for(const [x,y,w,h] of [[-.34,0,.145,.92],[.49,0,.145,.92],[.25,-.1,.65,.132],[.01,.185,.139,.45]])
   plate(x,y-2.47,-3.65,w,h,.042,tile);
 }else if(part==='hammer'){
  rod([0,0,0],[0,1.24,0],.061,ash);
  rod([0,1.24,-.121],[0,1.24,.301],.148,iron,12);
  rod([0,1.24,-.14],[0,1.24,-.075],.114,brass);
 }
 m.materialScale=.54;m.canvasDepth=true;
 return m;
}
function drawReliefFreighter(r,pos,basis,t,driving){
 r.mesh('relief-freighter',()=>Landmarks.fareHardware('ship'),pos,1,basis,r.gl?0:8,'#ffffff','art/material-hull.webp');
 for(const s of [-1,1]){
  const nose=mountToWorld([s*1.95,-.54,15.13],pos,basis,1);
  r.glow(nose,'#ffd376',.89);
  if(driving&&r.jets)for(const y of [-1,1]){
   const origin=mountToWorld([s*2.34,y*1.84,-15.01],pos,basis,1);
   const slot=s+1+(y+1)/2;
   queueDriveJet(r,origin,V.mul(basis[2],-1),.922,.85+.07*Math.sin(t*19+slot),[.23,.51,1],t*9+slot*7,1,null,slot,t,basis[0]);
  }
 }
}
function drawFareRecorder(r,pos,basis,t,age){
 const at=(x,y,z)=>mountToWorld([x,y,z],pos,basis,1);
 r.mesh('fare-recorder',()=>Landmarks.fareHardware('recorder'),pos,1,basis,r.gl?0:8,'#ffffff','art/material-hull.webp');
 for(const s of [-1,1]){
  const beat=age-(s<0?.09:.51),lift=Math.max(0,1-Math.abs(beat)/(beat<0?.09:.175));
  const a=s*(.14+.68*lift),c=Math.cos(a),d=Math.sin(a);
  const rot=[V.add(V.mul(basis[0],c),V.mul(basis[1],d)),V.sub(V.mul(basis[1],c),V.mul(basis[0],d)),basis[2]];
  r.mesh('fare-hammer',()=>Landmarks.fareHardware('hammer'),at(s*1.83,-.62,-5.27),1,rot,r.gl?0:8,'#ffffff','art/material-hull.webp');
  r.glow(at(1.43*s,4.88,-3.85),'#ff992f',.55+lift*1.62);
  r.glow(at(3.45*s,6.48,-1.16),'#ffb641',.14+.32*Math.max(0,Math.cos(4*t))**6);
 }
}
