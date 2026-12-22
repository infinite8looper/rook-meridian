'use strict';

// Nell's infirmary launch. The ceramic cabin has broad, nearly vertical
// shoulders for the strip windows and a fully rounded pressure nose.
// Coordinates are metres and the bow faces +Z.
function buildInfirmaryLaunch({mesh,box,tube,tri,quad,join,cap,shade,grow}){
 const m=mesh(),tau=Math.PI*2,rng=grow(71619),sides=[-1,1];
 const stone='#cec0a8',cream='#edddbe',linen='#dcd1bc',tan='#ac9b81',
  navy='#203c61',paint='#254569',ink='#15191d',rubber='#26282b',
  iron='#41444a',steel='#6d7278',nickel='#a89e89',rust='#76482a',yellow='#ffb957';
 const slab=(x,y,z,w,h,d,c,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
 const bar=(a,b,r,col,n=6,e=0)=>tube(m,a,b,r,r,col,n,e);
 // Join successive rings only once. Independent bar caps along a
 // continuous trim would create coincident faces at every station.
 function trim(points,r,col,loop=false){
  let old,first;
  const L=points.length;
  const tangent=i=>V.unit(V.sub(points[(i+1)%L],points[(i+L-1)%L]));
  for(let i=0;i<L;i++){
   const a=points[i],d=!loop&&(i===0||i===L-1)?
    V.unit(V.sub(points[i===0?1:i],points[i===0?0:i-1])):tangent(i);
   const u=V.unit(V.cross(d,Math.abs(d[1])>.84?[1,0,0]:[0,1,0])),v=V.cross(d,u);
   const ring=Array.from({length:6},(_,k)=>V.add(a,V.add(V.mul(u,r*Math.cos(tau*k/6)),V.mul(v,r*Math.sin(tau*k/6)))));
   if(old)join(m,old,ring,col);
   else first=ring;
   old=ring;
  }
  if(loop)join(m,old,first,col);
  else{cap(m,first,col,0,points[1]);cap(m,old,col,0,points[L-2])}
 }
 // z, half-width, bottom, roof. Continue through the bow with decreasing
 // radii. The raked front glazing lies between the 8.34 and 9.86 formers.
 const plan=[
  [-9.36,2.42,-2.42,2.29],[-9.14,2.62,-2.64,2.57],[-8.96,2.79,-2.77,2.69],
  [-7.07,2.824,-2.82,2.74],[-4.85,2.841,-2.83,2.773],[-2.51,2.85,-2.84,2.79],
  [-.26,2.85,-2.84,2.79],[1.75,2.85,-2.84,2.79],[4.02,2.84,-2.84,2.77],
  [5.39,2.819,-2.81,2.71],[6.88,2.74,-2.72,2.57],[8.34,2.54,-2.58,2.29],
  [9.86,2.01,-2.37,.997],[10.52,1.64,-2.21,.624],[10.9,1.41,-2.053,.44],
  [11.27,1.23,-1.93,.267],[11.61,.922,-1.633,.023],[11.84,.622,-1.381,-.291],
  [11.96,.31,-1.116,-.532],[12,.167,-.997,-.66]];
 const contour=[[1,-.41],[1,.387],[.974,.613],[.926,.752],[.835,.866],[.711,.942],
  [.551,.985],[.321,.998],[0,1],[-.321,.998],[-.551,.985],[-.711,.942],[-.835,.866],
  [-.926,.752],[-.974,.613],[-1,.387],[-1,-.41],[-.978,-.63],[-.902,-.796],
  [-.724,-.928],[-.51,-.98],[0,-1],[.51,-.98],[.724,-.928],[.902,-.796],[.978,-.63]];
 function section(z){
  let j=1;
  while(j<plan.length-1&&z>plan[j][0])j++;
  const a=plan[j-1],b=plan[j],t=(z-a[0])/(b[0]-a[0]);
  const f=i=>a[i]+t*(b[i]-a[i]);
  return [f(1),f(2),f(3)];
 }
 function at(i,z,h=0){
  const [w,b,t]=section(z),[x,y]=contour[(i+contour.length)%contour.length];
  const q=Math.min(1,Math.max(0,(z-8.34)/2.56));
  const k=1+q*(1/Math.hypot(x,y)-1);
  return [x*k*(w+h),(b+t)*.5+y*k*((t-b)*.5+h),z];
 }
 const normal=(i,z)=>V.unit(V.cross(V.sub(at(i+1,z),at(i-1,z)),V.sub(at(i,z+.014),at(i,z-.014))));
 const shell=(z,h)=>contour.map((_,i)=>at(i,z,h));
 const bow=10.9;
 for(let j=1;j<plan.length;j++){
  const a=plan[j-1][0],b=plan[j][0],top=shade(linen,.914+rng()*.085);
  for(let i=0;i<contour.length;i++){
   const onSide=i===0||i===15,belly=i>15;
   const base=a>=bow?rubber:j===1?iron:belly?i>17&&i<24?rubber:iron:
    onSide&&b<=-2.51?navy:top;
   const k=m.n.length;
   quad(m,at(i,a),at(i+1,a),at(i+1,b),at(i,b),base);
   let u=k;
   for(const [index,z] of [[i,a],[i+1,a],[i+1,b],[i,a],[i+1,b],[i,b]]){
    const v=normal(index,z);m.n[u++]=v[0];m.n[u++]=v[1];m.n[u++]=v[2];
   }
  }
  // The side band ramps down from the medical marking to the belt
  // below the windows and follows the lower curve all the way to the bow.
  if(a>=bow)continue;
  for(const s of sides){
   const p=(z,t,h=.013)=>V.mix(at(s>0?0:16,z,h),at(s>0?1:15,z,h),t);
   const inside=[0,0,(a+b)/2];
   if(b===-.26)tri(m,p(a,0),p(a,1),p(b,0),navy,0,inside);
   if(b<=-.26)continue;
   const lower=(z,t)=>V.mix(p(z,0),at(s>0?25:17,z,.013),t);
   quad(m,lower(a,0),lower(b,0),lower(b,1),lower(a,1),paint,0,inside);
   if(b<8.34)continue;
   if(b===8.34)tri(m,p(a,0),p(b,0),p(b,.128),navy,0,inside);
   else quad(m,p(a,0),p(b,0),p(b,.128),p(a,.128),navy,0,inside);
  }
 }
 cap(m,shell(-9.36),iron,0,[0,0,0]);cap(m,shell(12),rubber,0,[0,0,0]);
 // Recessed gasket, raised frame and abraded paint along each weld.
 for(let i=1;i<plan.length-1;i++){
  if(i>14&&i!==17)continue;
  const z=plan[i][0],lip=i===2||i===8?.044:i>14?.003:.014;
  join(m,shell(z-lip,.026),shell(z+lip,.026),i===2?ink:iron);
  join(m,shell(z+lip,.018),shell(z+lip+(i>14?.007:.032),.018),i>=14?iron:tan);
 }
 const flank=s=>(z,y,d=0)=>[s*(section(z)[0]+d),y,z];
 for(const s of sides){
  const on=flank(s),inside=[0,0,0];
  const patch=(z,y,w,h,c,d=.016,e=0)=>quad(m,on(z,y,d),on(z+w,y,d),on(z+w,y+h,d),on(z,y+h,d),c,e,inside);
  // The cross lies wholly within one blue ceramic plate.
  patch(-6.81,-.244,1.67,.488,cream);
  patch(-6.218,.244,.488,.588,cream);
  patch(-6.218,-.832,.488,.588,cream);
  for(const [z,w] of [[-8.815,1.591],[-4.56,1.765],[-.115,1.672],[4.139,1.106],[5.58,1.079]]){
   for(const k of sides)for(const a of [z,z+w]){
    const p=d=>on(a,k*.839,d);
    bar(p(-.016),p(.024),.051,iron,7);bar(p(.023),p(.041),.031,nickel,6);
   }
  }
  for(const [z,y,w] of [[-8.11,.48,.41],[4.91,-.56,.383],[6.29,.389,.26],[.71,.568,.26]]){
   patch(z-w/2,y-.107,w,.214,iron);
   patch(z-w*.401,y-.074,w*.802,.148,nickel,.023);
   patch(z-w*.333,y-.048,w*.67,.077,rubber,.028);
  }
  // Eroded glaze. A few clusters follow the panel joints and each
  // side has different chips, tool marks and oxidized fasteners.
  for(let i=0;i<625;i++){
   const z=-8.94+rng()*15.56,y=(rng()-.5)*2.12;
   const w=.012+.074*rng()**5;
   const c=rng()<.29?rust:rng()<.43?nickel:z<-2.51?stone:tan;
   tri(m,on(z,y,.022),on(z+w,y-.012,.022),on(z+.41*w,y+.021+rng()*.021,.022),c,0,inside);
  }
 }

 // Frames parameterized over the actual loft. Each pane bends at the
 // same longitudinal stations as the roof. The glass never crosses a rib.
 function pane(map,cols,rows,hatch=false){
  function rect(u,v,U,W,d,c,e=0,nx=1,ny=1){
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const at=(x,y)=>map(u+(U-u)*x/nx,v+(W-v)*y/ny,d);
    const a=at(i,j),b=at(i+1,j),q=at(i+1,j+1),f=at(i,j+1);
    quad(m,a,b,q,f,c,e,[0,0,a[2]-.4]);
   }
  }
  const border=(u,v,w,h,d,col)=>{
   const loop=[[u+w*.059,v],[u+w*.941,v],[u+w,v+.077*h],[u+w,v+.923*h],
    [u+w*.941,v+h],[u+w*.059,v+h],[u,v+.923*h],[u,v+.077*h]];
   const points=[];
   for(let i=0;i<8;i++){
    const [x,y]=loop[i],[X,Y]=loop[(i+1)%8];
    const steps=i%2?1:(i%4?rows:cols);
    for(let k=0;k<steps;k++){
     const at=j=>map(x+(X-x)*j/steps,y+(Y-y)*j/steps,d);
     points.push(at(k));
    }
   }
   trim(points,hatch?.041:.035,col,true);
  };
  rect(.029,.026,.97,.974,.048,ink,0,cols,rows);
  border(.017,.021,.966,.958,.06,iron);
  border(.058,.083,.884,.835,.071,nickel);
  rect(.076,.102,.924,.896,.079,'#102627',0,cols,rows);
  rect(.087,.103,.913,.354,.085,'#0f1a1d',0,cols,2);
  rect(.086,.711,.916,.866,.085,'#1d3639',0,cols,1);
  rect(.083,.779,.905,.812,.091,'#344347',0,cols,1);
  for(let j=0;j<12;j++){
   const u=.13+.711*rng(),v=.163+.134*rng();
   rect(u,v,u+.008+.026*rng(),v+.019,.092,rng()<.85?'#da9654':'#78bdcd',.269);
  }
  for(const u of [.17,.741]){
   rect(u,.196,u+.047,.529,.096,'#182126',0,1,3);
   rect(u,.468,u+.124,.517,.102,'#293337');
  }
 }
 for(const s of sides){
  const ix=t=>s>0?t:16-t;
  const over=(t,z,h)=>{
   const j=Math.floor(t);return V.mix(at(ix(j),z,h),at(ix(j+1),z,h),t-j);
  };
  pane((u,v,h)=>over(3.472+u*4.412,9.829-v*1.418,h),8,6);
  // Side lights taper towards the front corner post.
  pane((u,v,h)=>over(.916+v*(2.62-.387*u),5.541+u*(2.731-.334*v),h),10,7);
  const on=flank(s);
  const side=(u,v,h)=>on(2.064+u*1.516,-.361+v*1.247,h);
  pane(side,4,3,true);
  // Patient hatch and mechanical interlock, with the rails following
  // the two lower bends of the pressure shell.
  for(const z of [1.957,3.723]){
   const positions=[at(ix(-1),z,.05),on(z,-1.131,.051),on(z,.995,.051)];
   bar(positions[0],positions[1],.021,iron,5);
   bar(positions[1],positions[2],.024,iron,5);
  }
  for(const i of [1,-1])bar(at(ix(i),1.957,.038),at(ix(i),3.723,.038),.023,iron,5);
  for(const y of [-.99,.698]){
   bar(on(1.964,y,.034),on(1.964,y+.22,.034),.054,steel,8);
  }
  for(const [z,y,w,h] of [[3.599,-.755,.157,.31],[2.693,-.671,.529,.151],[-7.812,.286,.189,.336]]){
   slab(s*(section(z)[0]+.028),y,z,.072,h,w,iron);
   slab(s*(section(z)[0]+.074),y,z,.028,h*.71,w*.769,z>3?'#d79024':nickel);
  }
  for(const z of [5.138,.058,-2.651,-7.216,-8.867]){
   for(const i of [0,1,2,4,6]){
    const pin=h=>at(ix(i),z,h);
    bar(pin(-.019),pin(.023),.041,iron,6);
    bar(pin(.023),pin(.047),.024,nickel,6);
   }
  }
  // A thin repair strap lies flush along the lower edge of the cabin.
  for(const ix0 of [0,1,5,-1]){
   const points=plan.slice(1,14).map(([z])=>at(ix(ix0),z,.018));
   trim(points,.015,ix0<0?ink:iron);
  }
  // Inset auxiliary locker doors around each sill.
  for(const [z,w] of [[-8.053,1.23],[-3.612,1.471],[.784,1.321],[2.823,1.436],[4.781,.91]]){
   const panel=(u,v,d)=>over(v*.81-.884,z+w*(u-.5),d);
   for(const [margin,col,d] of [[0,iron,.039],[.031,steel,.048],[.071,rubber,.065],[.096,z>0?navy:stone,.077]]){
    const a=margin,b=1-margin;
    quad(m,panel(a,a,d),panel(b,a,d),panel(b,b,d),panel(a,b,d),col,0,[0,0,z]);
   }
   for(const v of [.242,.76])bar(panel(.138,v,.055),panel(.138,v,.094),.036,nickel,6);
  }
  // Three sunken landing saddles hold the vessel above the apron.
  for(const z of [7.13,-.742,-7.369]){
   const x=s*1.1;
   const pad=(y,w,d)=>[[-w,-d+.16],[-w+.12,-d],[w-.12,-d],[w,-d+.16],
    [w,d-.16],[w-.12,d],[-w+.12,d],[-w,d-.16]].map(([u,v])=>[x+u,y,z+v]);
   const foot=pad(-3.147,.397,.783),rise=pad(-2.861,.552,1.068),seat=pad(-2.137,.623,1.184);
   join(m,foot,rise,rubber);join(m,rise,seat,iron);
   cap(m,foot,ink,0,[x,0,z]);cap(m,seat,iron,0,[x,-3,z]);
   for(const d of [-.55,-.35,-.15,.15,.35,.55])
    bar([x+s*.569,-2.738,z+d-.064],[x+s*.468,-3.041,z+d+.064],.043,steel,5);
   slab(x,-3.054,z,.816,.224,1.958,rubber);
   for(const k of sides){
    slab(x,-2.824,z+k*.796,1.094,.39,.118,steel);
    bar([x+s*.46,-2.887,z+k*.352],[x+s*.563,-2.887,z+k*.352],.057,yellow,8,.93);
   }
  }
 }

 // Separate dorsal cooling scoops, with recessed mouths and fixed ribs.
 for(const s of sides)for(const [z,y,d] of [[3.091,2.567,1.525],[-2.943,2.612,1.87],[-7.47,2.433,1.38]]){
  const at=(u,v,h)=>[s*(1.941+h*.814-v*.581),y+v*.814+h*.581,z+u*d];
  const frame=(w,h,t)=>{
   const bevel=.073;
   return [[-w+bevel,-h],[w-bevel,-h],[w,-h+bevel],[w-.043,h],[-w+.043,h],[-w,-h+bevel]]
    .map(([x,y])=>at(x,y,t));
  };
  const a=frame(.512,.268,-.319),b=frame(.444,.253,.199),c=frame(.399,.204,.229);
  join(m,a,b,tan);join(m,b,c,steel);cap(m,c,ink,0,at(0,0,-.321));
  for(let i=-5;i<=5;i++)bar(at(i*.067,-.139,.232),at(i*.067,.133,.23),.023,iron,5);
  bar(at(-.353,-.024,.237),at(.353,-.024,.237),.018,nickel,5);
  for(const k of sides)bar(at(k*.421,-.17,.23),at(k*.421,.16,.23),.025,iron,5);
 }
 // Twin swept tails. The recessed graphite insert and the ceramic
 // leading edge have independent hard edges on both faces.
 for(const s of sides){
  const at=(z,y,t)=>[s*(1.34+(y-2.45)*.131+t),y,z];
  const outline=[[-9.18,2.409],[-10.622,5.408],[-10.54,5.647],[-9.17,5.673],[-6.172,2.466]];
  const root=t=>outline.map(([z,y])=>at(z,y,t));
  const a=root(-.147),b=root(.147);
  join(m,a,b,steel);
  for(const k of sides){
   const inside=at(-8.356,3.253,0);
   cap(m,root(.147*k),stone,0,inside);
   const plate=(points,col,d)=>cap(m,points.map(([z,y])=>at(z,y,k*d)),col,0,inside);
   plate([[-9.15,2.438],[-10.566,5.419],[-10.077,5.426],[-8.518,2.432]],rubber,.156);
   plate([[-10.571,5.409],[-10.491,5.637],[-9.201,5.648],[-8.924,5.339]],linen,.157);
   for(const [z,y,Z,Y] of [[-10.489,5.387,-8.966,5.388],[-9.818,4.063,-7.804,4.066],[-9.282,2.858,-6.602,2.857],
    [-9.971,5.412,-8.493,2.718],[-9.111,5.393,-6.762,2.768]]){
    bar(at(z,y,.163*k),at(Z,Y,.163*k),.016,iron,5);
   }
   for(const [z,y] of [[-9.386,4.24],[-8.316,3.037],[-7.226,3.019]]){
    bar(at(z,y,k*.139),at(z,y,k*.178),.045,nickel);
   }
  }
  slab(s*1.34,2.521,-7.791,.824,.511,3.357,iron);
  slab(s*1.34,2.766,-7.85,.628,.092,3.065,steel);
 }
 // Stacked turbine pairs. Work from the throat out, then over the
 // heat shields to the pressure bulkhead. Each socket stays concentric.
 for(const s of sides)for(const tier of sides){
  const x=s*1.318,y=tier*1.261-.08;
  const point=(a,r,z)=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
  const rows=[[-11.486,.542],[-12,.876,ink],[-12,.995,steel],[-11.91,1.041,iron],
   [-11.746,1.041,rubber],[-11.718,1.089,steel],[-11.649,1.089,iron],[-11.597,1.071,ink],
   [-11.251,1.113,iron],[-11.165,1.133,steel],[-11.068,1.133,rubber],[-10.925,1.192,ink],
   [-10.219,1.227,rubber],[-10.151,1.243,iron],[-10.073,1.243,steel],[-9.992,1.201,ink],
   [-9.53,1.218,iron],[-9.492,1.25,nickel],[-9.345,1.236,iron],[-9.134,1.178,rubber]];
  for(let i=0;i<24;i++){
   const a=tau*i/24,b=a+tau/24;
   for(let j=1;j<rows.length;j++){
    const [z,r]=rows[j-1],[Z,R,col]=rows[j];
    quad(m,point(a,r,z),point(b,r,z),point(b,R,Z),point(a,R,Z),shade(col,.92+.167*rng()));
   }
   if(i%2)continue;
   bar(point(a,1.198,-10.905),point(a,1.223,-10.185),.032,steel,5);
  }
  // Each nacelle carries one broken length of white heat shield.
  if(tier>0)for(let i=1;i<9;i++){
   const a=tau*i/20,b=tau*(i+1)/20;
   quad(m,point(a,1.303,-10.423),point(b,1.303,-10.423),point(b,1.303,-9.117),
    point(a,1.303,-9.117),i%2?tan:stone);
  }
  bar([x,y,-11.512],[x,y,-11.477],.612,'#78bfea',20,.589);
 }
 m.canvasDepth=true;m.materialScale=.37;
 return m;
}

function drawInfirmaryLaunch(r,pos,basis,t){
 r.mesh('infirmary-launch',Landmarks.infirmaryLaunch,pos,1,basis,r.gl?0:8,'#ffffff','paper/infirmary-launch');
 const at=(x,y,z)=>mountToWorld([x,y,z],pos,basis,1),rear=V.mul(basis[2],-1);
 for(const s of [-1,1]){
  for(const z of [7.13,-7.369])r.glow(at(1.67*s,-2.887,z+.352),'#ffbe5e',.271);
  for(const k of [-1,1]){
   const origin=at(s*1.318,k*1.261-.08,-12),slot=s+1+(k+1)/2;
   const power=.842+.034*Math.sin(slot*2.38+t*32)+.053*Math.cos(slot+t*18);
   if(r.jets)queueDriveJet(r,origin,rear,.714,power,[.282,.622,1],t*9+slot*7,1,null,slot,t,basis[0]);
   if(!r.cam||V.dot(V.sub(r.cam.eye,pos),rear)>0)r.glow(origin,'#68bfff',2.038*power);
  }
 }
}

// Triplanar ceramic finish. Wrap low-frequency stains across all four
// edges. Structural seams, badges and missing glaze are hull geometry.
let launchEnamel;
function infirmaryLaunchTexture(){
 if(launchEnamel)return launchEnamel;
 const canvas=document.createElement('canvas');
 const n=512,rnd=seeded('Nell / return leg');
 canvas.width=canvas.height=n;
 const g=canvas.getContext('2d');
 g.fillStyle='#898683';g.fillRect(0,0,n,n);
 for(let j=0;j<327;j++){
  const x=rnd()*n,y=rnd()*n,r=6+68*rnd()**3;
  const warm=rnd()>.55;
  for(const dx of [0,x<n*.5?n:-n])for(const dy of [0,y<n*.5?n:-n]){
   const a=x+dx,b=y+dy;
   if(a+r<0||a-r>n||b+r<0||b-r>n)continue;
   const stain=g.createRadialGradient(a,b,0,a,b,r);
   stain.addColorStop(0,warm?'#efc68221':'#28160730');
   stain.addColorStop(1,warm?'#ffcd8b00':'#10181f00');
   g.fillStyle=stain;g.fillRect(a-r,b-r,r*2,r*2);
  }
 }
 for(let i=0;i<22315;i++){
  const x=rnd()*n,y=rnd()*n,s=.39+rnd()**10*3.15;
  g.fillStyle=rnd()<.61?'#291b1442':'#fff5d64f';
  g.fillRect(x,y,s,s*(.82+.41*rnd()));
 }
 for(let i=0;i<312;i++){
  const x=rnd()*n,y=rnd()*n;
  g.lineWidth=.41+.99*rnd();g.strokeStyle=rnd()<.58?'#361c1645':'#fef5ca3d';
  g.beginPath();g.moveTo(x,y);g.lineTo(x+1+41*rnd()**5,y+14*rnd()-7);g.stroke();
 }
 launchEnamel=canvas;
 return canvas;
}
