'use strict';

// docs/reference/second-register/water.webp. Four pressure vessels in two
// tiers. The lifting bands wrap the whole bundle, clear of the feed lines.
function buildWaterTender({mesh,box,tube,join,cap,quad}){
 const m=mesh(),rng=seeded('Water tender • pressure jackets'),tau=Math.PI*2;
 const navy='#28384e',plate='#3f5268',iron='#303436',dark='#151b21',steel='#858382',
  rim='#52585b',copper='#8a4a28',strap='#d16c27',brass='#b89a75',lamp='#ffe0a7';
 const sides=[-1,1];
 const beam=(a,b,r,color,n=8)=>tube(m,a,b,r,r,color,n);
 const block=(x,y,z,w,h,d,color,e=0)=>box(m,[x,y,z],[w,h,d],color,e);
 const contour=(z,w,b,t,f)=>[[w,t-f],[w-f,t],[-w+f,t],[-w,t-f],[-w,b+f],[-w+f,b],[w-f,b],[w,b+f]].map(([x,y])=>[x,y,z]);
 function loft(rows,paint){
  const rings=rows.map(row=>contour(...row)),inside=[0,(rows[0][2]+rows[0][3])/2,(rows[0][0]+rows.at(-1)[0])/2];
  for(let j=1;j<rings.length;j++)join(m,rings[j-1],rings[j],paint[j-1]);
  for(const end of [rings[0],rings.at(-1)])cap(m,end,navy,0,inside);
 }
 // Open annuli and stepped jackets share rings. Avoid buried caps on
 // each seam and leave a real recess in the four drive bells.
 function surface(x,y,a,b,color,n=20,e=0){
  const point=(p,i)=>[x+p[1]*Math.cos(i*tau/n),y+p[1]*Math.sin(i*tau/n),p[0]];
  for(let i=0;i<n;i++){
   const paint=Array.isArray(color)?color[i%color.length]:color;
   const start=m.n.length;
   quad(m,point(a,i),point(a,i+1),point(b,i+1),point(b,i),paint,e);
   if(Array.isArray(color)&&n===20){
    // Smooth the enamel skin, preserving sharp normals on the seams.
    const slope=(a[1]-b[1])/(b[0]-a[0]),k=1/Math.hypot(1,slope);
    for(const [j,v] of [0,1,1,0,1,0].entries()){
     const angle=(i+v)*tau/n;
     m.n[start+3*j]=k*Math.cos(angle);m.n[start+3*j+1]=k*Math.sin(angle);m.n[start+3*j+2]=slope*k;
    }
   }
  }
 }
 function turned(x,y,start,rows,n){
  for(const [z,r,paint,e] of rows){
   surface(x,y,start,[z,r],paint,n,e);start=[z,r];
  }
 }
 const enamel=['#c6b8a0','#cebfab','#c6b9a5','#d0c0a9','#bfb19c','#cabba4'];
 for(const s of sides)for(const tier of sides){
  const x=2.03*s,y=2.04*tier;
  let back=[-12.65,1.67];
  for(const z of [-11.6,-10.35,-8.47,-7.28,-6.36,-4.65,-2.25,.1,1.12,2.04,3.54,5.9]){
   const lip=[z,1.96];
   surface(x,y,back,lip,enamel);surface(x,y,lip,back=[z+.042,1.96],'#736754');
  }
  turned(x,y,back,[[6.49,1.87,enamel],[7.04,1.52,'#b9ac99'],[7.52,.77,'#958c7e'],[7.61,.46,rim]]);
  // Oxide streaks below the raised welds, clipped to the curved sheet.
  for(let i=0;i<95;i++){
   const a=(rng()-.5)*Math.PI+(s<0?Math.PI:0),z=-11.3+rng()*16.9,
    da=.016+rng()**3*.16,dz=.036+rng()**5*.39,
    p=(u,v)=>{
     const r=1.942/Math.cos((u+tau*2)%(tau/20)-tau/40);
     return [x+r*Math.cos(u),y+r*Math.sin(u),v];
    };
   quad(m,p(a,z),p(a+da,z+.008),p(a+da,z+dz*.4),p(a,z+dz),i%5?'#a9967b':'#866747');
  }
  for(const z of [-8.84,-1.8,5.48]){
   block(s*4,y,z,.09,.44,.66,brass);
   block(s*4.06,y,z,.055,.3,.48,rim);
   for(const dy of [-.06,.06])block(s*4.097,y+dy,z,.02,.028,.31,steel);
  }

  const ex=2.06*s,ey=1.93*tier;
  // Dark interior, hot lip and segmented heat shields. Follow the bell
  // profile from the throat outwards and then forwards to the thrust frame.
  turned(ex,ey,[-16.8,.68],[[-17.49,1.21,dark],[-17.5,1.44,steel],[-17.33,1.56,rim],
   [-17.14,1.56,iron],[-17.08,1.48,steel],[-16.28,1.49,[navy,rim,plate,plate]],
   [-16.19,1.58,iron],[-16,1.58,steel],[-15.86,1.42,iron],[-15.1,1.33,navy],
   [-14.71,1.09,rim],[-14.31,1.09,dark],[-14.14,1.36,steel],[-13.46,1.39,iron]],16);
  tube(m,[ex,ey,-16.82],[ex,ey,-16.63],.8,.82,'#79c7df',16,.45);
  for(let i=0;i<8;i++){
   const a=i*tau/8,rail=z=>[ex+1.49*Math.cos(a),ey+1.49*Math.sin(a),z];
   beam(rail(-17.24),rail(-16.15),.084,iron,5);
  }
 }
 // Thrust frame and service deck.
 loft([[-13.7,3.83,-3.82,3.82,1],[-13.37,4.49,-4.35,4.35,1.3],[-12.19,4.49,-4.35,4.35,1.3],[-11.9,4.04,-3.9,3.9,1.1]],[plate,navy,iron]);
 // Keep long rails in bays so the Canvas painter sorts each span against
 // its own tank, not a single midpoint in the middle of the ship.
 const bays=[-12.6,-10.39,-7.28,-6.36,-4.65,-2.25,.1,1.12,2.04,3.54,5.9,6.64];
 for(const [i,z] of bays.slice(1).entries()){
  const mid=(z+bays[i])/2,dz=z-bays[i];
  block(0,0,mid,1.77,8.31,dz,navy);
  for(const s of sides){
   beam([s*.68,4.28,bays[i]],[s*.68,4.28,z],.17,steel);
   block(s*1.51,-4.05,mid,.62,.64,dz,navy);
   block(s*3.44,0,mid,1,.74,dz,navy);
   for(const y of [-.22,.22])beam([s*4.04,y,bays[i]],[s*4.04,y,z],.176,y>0?steel:rim);
  }
 }
 for(const z of [-12.84,-6.82,1.58,6.76]){
  block(0,4.31,z,2.46,.72,1.24,iron);
  block(0,4.74,z,1.57,.32,.9,plate);
 }
 for(const s of sides){
  for(const y of [-.22,.22]){
   const at=(z,lift=0)=>[s*4.04,y+lift,z];
   beam(at(6.52),at(7.54,1.23),.19,steel);beam(at(7.5,1.2),[s*3.34,y+1.1,9.49],.19,rim);
   for(const z of [-11.95,-9.45,-4.34,-1.61,3.26,5.96]){
    beam(at(z-.13),at(z+.13),.219,iron);
    beam(at(z-.17),at(z-.1),.237,brass);
   }
  }
  for(const y of [-2.23,0,2.23]){
   block(s*4.46,y,-12.8,.28,1.94,.99,plate);
   block(s*4.62,y,-12.8,.11,1.33,.74,navy);
   block(s*4.7,y,-12.8,.07,.24,.47,copper);
  }
 }
 function sling(z,r){
  const ring=[];
  for(let j=0;j<4;j++)for(let i=0;i<=5;i++){
   const a=(j+i/5)*tau/4;
   ring.push([(j===0||j===3?2.03:-2.03)+r*Math.cos(a),(j<2?2.04:-2.04)+r*Math.sin(a),z]);
  }
  return ring;
 }
 for(const z of [-6.82,1.58]){
  const a=sling(z-.47,2.06),b=sling(z+.47,2.06);
  join(m,a,b,iron);
  const l=sling(z-.37,2.27),r=sling(z+.37,2.27);
  join(m,a,l,copper);join(m,l,r,strap);join(m,r,b,copper);
  for(const s of sides){
   for(const y of [-1.49,0,1.49]){
    block(s*4.35,y,z,.24,.62,.94,copper);
    block(s*4.49,y,z,.12,.48,.54,strap);
    for(const dy of [-.26,.26])block(s*4.55,y+dy,z,.08,.074,.63,steel);
   }
   block(s*2.12,-4.25,z,1.23,.42,1.26,iron);
   for(const d of [-.24,.24])block(s*2.31,-4.42,z+d,.9,.19,.33,lamp,.9);
  }
 }

 // The prow steps down from the wheelhouse to the low lamp bar.
 loft([[6.25,3.21,-3.71,1.42,.93],[7.77,4.4,-3.95,1.72,1.12],[10.33,4.29,-3.29,1.73,1.05],
  [13.28,3.66,-2.58,1.51,.9],[15.7,2.72,-1.98,1.23,.8],[17.38,1.97,-1.02,.64,.44]],[iron,navy,plate,navy,plate]);
 loft([[7.46,2.34,1.25,3.45,.4],[8.99,2.57,1.25,3.65,.33],[11.22,2.42,1.27,3.48,.31],[12.83,1.69,1.27,3.21,.27]],[plate,navy,dark]);
 block(0,3.6,9.64,4.86,.29,3.52,navy);
 block(0,3.35,12.04,3.91,.22,1.88,plate);
 for(const s of sides){
  for(const x of [.42,1.22]){
   block(s*x,2.55,12.86,.69,1.06,.08,'#c47c37',.57);
   block(s*x,2.84,12.91,.56,.1,.06,'#ffc674',.94);
   block(s*x,2.12,12.92,.51,.28,.08,'#734921');
  }
  for(const z of [9.52,10.48,11.63,12.39]){
   const corner=z>11,x=corner?2.49-(z-11.22)*.452:2.59-(z-9)*.063;
   const glass=(dx,y,h,d,color,e=0)=>box(m,[s*(x+dx),y,z],[.13,h,d],color,e,corner?-.43*s:-.064*s);
   glass(.035,2.57,1.11,corner?.85:.96,iron);
   glass(.061,2.57,.88,corner?.72:.8,'#ad5b21',.36);
   glass(.089,2.83,.054,.48,'#ffce74',.85);
   glass(.083,2.26,.24,.33,'#4c3523');
  }
  block(s*2.46,2.48,8.48,.29,1.62,.79,navy);
  for(const y of [2.16,2.35,2.54,2.73])block(s*2.63,y,8.48,.08,.1,.59,iron);
  // Reinforced cheek plates and the broken orange stripe.
  for(const [z,x,angle] of [[8.71,4.43,-.04],[10.97,4.2,-.21],[12.96,3.78,-.21],[14.86,3.1,-.37]]){
   const panel=(dx,y,w,h,d,color)=>box(m,[s*(x+dx),y,z],[w,h,d],color,0,s*angle);
   panel(0,-.24,.26,1.75,1.94,navy);
   panel(.14,-.8,.06,.17,1.78,copper);
   panel(.13,.58,.07,.055,1.83,rim);
   for(const y of [-.56,.39])for(const dz of [-.78,.78]){
    block(s*(x+.153+Math.tan(angle)*dz),y,z+dz,.045,.067,.062,steel);
   }
   const chip=(dz,y)=>[s*(x+.148+Math.tan(angle)*dz),y,z+dz];
   for(let i=0;i<15;i++){
    const dz=rng()*1.72-.86,y=rng()*1.52-1,h=.019+rng()*.025,d=.03+rng()*.13;
    quad(m,chip(dz,y),chip(dz,y+h),chip(dz+d,y+h*.3),chip(dz+d,y-.006),i%3?rim:copper,0,[0,y,z]);
   }
  }
  block(s*4.37,-1.27,7.55,.73,1.17,1.38,plate);
  block(s*4.77,-1.27,7.55,.11,.85,1.02,iron);
  for(let i=0;i<5;i++)block(s*4.85,-1.59+.16*i,7.55,.07,.065,.87,rim);
  for(const [x,y,z] of [[.87,-.25,17.195],[1.8,-2.05,15.22],[3.1,-3.52,9.22],[3.78,1.29,10.4]]){
   block(x*s,y,z,1.02,.45,.49,iron);
   for(const dx of [-.21,.21])block((x+dx)*s,y,z+.26,.32,.3,.09,lamp,1);
  }
  block(s*1.55,3.83,9.18,.66,.34,.74,steel);
  block(s*1.55,4.05,9.18,.43,.17,.42,lamp,.9);
  beam([s*1.59,3.71,8.64],[s*1.59,5.67,8.64],.035,rim,6);
 }
 tube(m,[0,3.7,8.39],[0,7.42,8.39],.125,.044,iron,8);
 for(const y of [4.77,5.54,6.46]){
  const x=(7.87-y)*.31;
  beam([-x,y,8.39],[x,y,8.39],.051,steel,6);
  beam([x,y,8.39],[x,y+.36,8.39],.039,iron,6);
 }
 block(0,7.4,8.39,.16,.16,.16,'#ff8042',.85);
 return m;
}

function drawWaterTender(r,pos,basis,t,underway){
 r.mesh('water tender',Landmarks.waterTender,pos,1,basis);
 const point=(x,y,z)=>mountToWorld([x,y,z],pos,basis,1);
 const flash=t%1.8;
 r.glow(point(0,7.44,8.39),'#ff7946',flash<.13?.87:.17);
 const rear=V.mul(basis[2],-1);
 for(const s of [-1,1]){
  r.glow(point(.87*s,-.25,17.53),'#ffdc9b',1.05);
  r.glow(point(1.55*s,4.1,9.18),'#ffe5bd',.39);
  if(!underway)continue;
  for(const tier of [-1,1]){
   const origin=point(2.06*s,1.93*tier,-17.5),slot=(s+1)+(tier+1)/2,blue=[.16,.77,1];
   if(r.jets)queueDriveJet(r,origin,rear,1.08,1.28,blue,t*9+slot*3,1,null,slot,t,basis[0]);
   if(!r.cam||V.dot(V.sub(r.cam.eye,pos),rear)>0)r.glow(origin,blue,2.58);
  }
 }
}
