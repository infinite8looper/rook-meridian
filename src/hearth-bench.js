'use strict';

// World-space emitters also drive the centres of the two guarded bulbs.
// The bench mesh, like the room, is relative to motorPoolOrigin.
const hearthBenchLamps=[[93.76,1.927,2.137,.50],[93.76,1.751,4.178,.65]];

function buildHearthBench({mesh,box,tube,join,cap,quad,panel},atlas){
 // Keep each rigid fixture identifiable for camera registration.
 // Offsets identify the first position component, not a vertex number.
 const m=mesh(),top=.9785,turn=2*Math.PI;
 m.fixtures={};
 m.closedSolids=true;m.surfaceAtlas=atlas;m.canvasTileScale=.209;
 const steel='#666362',lip='#9a8875',brass='#b18151',iron='#36302d',black='#1f1c1b';
 const rand=seeded('Hearth handover bench');
 const rod=(a,b,r,tone=steel,n=8)=>tube(m,a,b,r,r,tone,n);
 const cylinder=(x,y,z,h,r,tone,n=20,e=0)=>tube(m,[x,y,z],[x,y+h,z],r,r,tone,n,e);
 const ring=(x,y,z,r,n=28)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(turn*i/n),y,z+r*Math.sin(turn*i/n)]);
 // A turned lip has two bevels and an open bore. Never seal it with a cap.
 function lathe(x,z,sections,n=28){
  let prev;
  for(const [y,r,tone] of sections){
   const curr=ring(x,y,z,r,n);
   if(prev)for(let i=0;i<n;i++){
    const j=(i+1)%n;
    quad(m,prev[i],curr[i],curr[j],prev[j],tone);
   }
   prev=curr;
  }
 }
 function rounded(x,y,z,w,d,r){
  const edge=[];
  for(let i=0;i<4;i++){
   const a=i*turn/4,c=x+(i===0||i===3?1:-1)*(w/2-r),s=z+(i<2?1:-1)*(d/2-r);
   for(let j=0;j<=4;j++)edge.push([c+r*Math.cos(a+j*turn/16),y,s+r*Math.sin(a+j*turn/16)]);
  }
  return edge;
 }
 function block(x,y,z,w,h,d,tone,r=.012,chamfer=.002,edge=steel){
  const t=chamfer,inside=[x,y+h/2,z],rim=(at,b)=>rounded(x,at,z,w-b*2,d-b*2,r-b);
  const a=rim(y,t),b=rim(y+t,0),c=rim(y+h-t,0),f=rim(y+h,t);
  cap(m,a,iron,0,inside);join(m,a,b,iron);join(m,b,c,tone);join(m,c,f,edge);cap(m,f,tone,0,inside);
 }
 // Trestle, fixed rail centres and tapped feet. Keep the tag and hands on
 // their original plane. The rolled lip outside the working area sits lower.
 const tx=4.12,tz=3.17;
 for(const dx of [-.325,.325])for(const dz of [-1.29,1.29]){
  box(m,[tx+dx,.472,tz+dz],[.065,.87,.065],iron);
  panel(m,[tx+dx,.025,tz+dz],[.15,.05,.16],steel,3);
  for(const sx of [-.054,.054])cylinder(tx+dx+sx,.05,tz+dz,.009,.011,iron,6);
 }
 for(const dx of [-.326,.326]){
  box(m,[tx+dx,.788,tz],[.054,.22,2.69],steel);
  box(m,[tx+dx,.25,tz],[.045,.075,2.66],iron);
 }
 for(const dz of [-1.31,1.31])box(m,[tx,.76,tz+dz],[.73,.14,.049],iron);
 box(m,[tx,.9355,tz],[.83,.085,2.88],iron);
 for(const dx of [-.409,.409]){
  rod([tx+dx,.961,1.738],[tx+dx,.961,4.602],.016,steel,12);
  rod([tx+dx,.949,1.738],[tx+dx,.949,4.602],.006,black);
  for(let j=0;j<25;j++)rod([tx+dx,.965,1.781+j*.116],[tx+dx+Math.sign(dx)*.018,.965,1.781+j*.116],.004,iron,6);
 }
 // A narrow falloff under each object breaks into the continuous metal
 // grain. The tabletop is exactly planar, even at the centre of a shadow.
 // This is local wear and occlusion at fixed seats. Nothing follows the
 // fingertips as they release the plate.
 const mx=4.019,mz=3.849,base=[.161,.152,.176];
 function plate(x0,z0,x1,z1,cx,cz,rx,rz,dark){
  const corners=[[x0,top,z0],[x0,top,z1],[x1,top,z1],[x1,top,z0]];
  if(cx===undefined){quad(m,...corners,base);return}
  const rim=[];
  for(let i=0;i<4;i++){
   const a=corners[i],b=corners[(i+1)%4];
   for(let j=0;j<5;j++)rim.push([a[0]+(b[0]-a[0])*j/5,top,a[2]+(b[2]-a[2])*j/5]);
  }
  const shade=t=>base.map(c=>c*(1-dark*Math.exp(-t*t*1.48)));
  const ring=t=>rim.map(([x,y,z])=>{
   // Ease to the base value before a neighbouring area starts.
   const f=Math.min(1,t/Math.max(1.5,Math.hypot((x-cx)/rx,(z-cz)/rz)));
   return [cx+(x-cx)*f,y,cz+(z-cz)*f];
  });
  let prev=ring(.38),t0=.38;
  cap(m,prev,shade(.20),0,[cx,top-.1,cz]);
  for(const t of [.53,.66,.78,.91,1.06,1.26,1.52,1.94,Infinity]){
   const next=ring(t),tone=shade((t+t0)/2);
   for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length;
    quad(m,prev[i],next[i],next[j],prev[j],tone);
   }
   prev=next;t0=t;
  }
 }
 plate(3.705,1.73,3.951,2.68,3.84,2.483,.134,.139,.48);
 plate(3.705,2.68,3.951,3.098,3.84,2.929,.15,.126,.37);
 plate(3.705,3.098,3.951,3.59,3.84,3.247,.163,.179,.32);
 plate(3.705,3.59,3.951,4.61,3.84,3.841,.135,.136,.37);
 plate(3.951,1.73,4.535,2.649,4.25,2.423,.264,.19,.55);
 plate(3.951,2.649,4.535,3.027,4.312,2.756,.194,.125,.61);
 plate(3.951,3.027,4.535,3.59);
 plate(3.951,3.59,4.131,4.61,mx,mz,.089,.092,.59);
 plate(4.131,3.59,4.535,4.61,4.268,3.993,.20,.24,.56);
 // The reflected pools break into short warm slashes as they cross old
 // gouges. Keep every raised fleck outside the moving tag and strap.
 for(let j=0;j<1620;j++){
  let x=3.775+.676*rand(),z=2.52+1.59*rand(),a=turn*rand(),L=.007+.063*rand()**4;
  const w=.00018+rand()*.00192;
  let tone=rand()<.29?'#63574c':'#241f20';
  if(j>=560){
   const right=j%2;
   x=(right?4.18:4.361)+(right?.59:.296)*(rand()-.5);
   const t=rand()+rand()+rand()-1.5;
   z=(right?3.732-.14*(x-4.18):3.169+.35*(x-4.394))+.068*t;
   a=rand()*.46-.23;L=.002+.049*rand()**3;
   const k=(.116+.70*rand()**3)*Math.max(.32,1-Math.abs(t));
   tone=[.238+k,.196+.68*k,.163+.37*k];
  }
  const dx=L*Math.sin(a),dz=L*Math.cos(a),y=top+.00010+rand()*.00005;
  if(Math.min(x,x+dx)<3.99&&Math.max(z,z+dz)>2.69&&Math.min(z,z+dz)<3.67)continue;
  const stroke=(u,v)=>[x+dx*u-v*dz*w/L,y,z+dz*u+v*dx*w/L];
  quad(m,stroke(0,0),stroke(.34,1),stroke(1,0),stroke(.47,-.27),tone);
 }
 m.fixtures.case=m.p.length;
 // Compact steel tool case. The hinges face the two mechanics, catches
 // and keepers face the viewer. Peaks of the rolled rim have lost paint.
 const cx=4.274,cz=2.331,w=.366,d=.346,caseStart=m.p.length;
 block(cx,top,cz,w,.163,d,'#484538',.026,.006);
 block(cx,1.135,cz,w+.009,.016,d+.01,'#564d3e');
 block(cx,1.151,cz,w-.012,.006,d-.01,black,.016,.001);
 block(cx,1.157,cz,w+.005,.039,d+.006,'#544c3d',.023,.006,'#92775a');
 for(const side of [-1,1]){
  const z=cz+side*.113;
  box(m,[cx,1.195,z],[.339,.011,.032],iron);
  for(const dx of [-1,1]){
   const x=cx+dx*.181;
   box(m,[x,1.172,z],[.015,.057,.033],'#43392f');
   rod([x-.018*dx,1.18,z],[x,1.181,z],.017,steel,10);
   rod([x,1.174,z],[x,1.183,z],.017,iron,10);
  }
  const x=cx+w/2;
  box(m,[x+.004,1.123,z],[.010,.073,.043],iron);
  for(const dz of [-.017,.017])box(m,[x+.014,1.12,z+dz],[.01,.054,.006],lip);
  for(const y of [1.095,1.136,1.154])rod([x+.014,y,z-.023],[x+.014,y,z+.023],.005,lip);
  box(m,[x+.019,1.125,z],[.007,.031,.029],'#786249');
  rod([x+.021,1.11,z],[x+.025,1.11,z],.004,black,8);
  box(m,[x-.003,1.009,z],[.016,.045,.059],iron);
  box(m,[x+.006,1.009,z],[.003,.012,.037],black);
 }
 // Stamped side beads continue the lid braces down both end panels.
 for(const x of [cx-.146,cx+.146]){
  const z=cz+.174;
  box(m,[x,1.056,z],[.033,.147,.006],'#423b30');
  for(const y of [1.003,1.112])rod([x,y,z],[x,y,z+.007],.005,steel,8);
 }
 for(let i=0;i<180;i++){
  const z=cz+(rand()-.5)*.252,y=top+.017+.132*rand(),x=cx+w/2+.00015;
  const l=.001+rand()**2*.018,t=.0005+rand()*.002;
  quad(m,[x,y,z],[x,y+t,z],[x,y+t,z+l],[x,y,z+l],rand()<.32?'#726047':iron);
 }
 for(let i=0;i<33;i++){
  const x=cx+.137*(rand()*2-1),y=1.139+rand()*.011;
  box(m,[x,y,cz+d/2+.005],[.002+.012*rand(),.001+rand()*.002,.001],rand()>.28?'#7e6d53':iron);
 }
 // Turn the catches toward the lens. The back corner ends before
 // Rook's wrist and the three-quarter side recedes behind the cloth.
 const ca=Math.cos(.61),sa=Math.sin(.61);
 for(let i=caseStart;i<m.p.length;i+=3){
  const x=m.p[i]-cx,z=m.p[i+2]-cz,nx=m.n[i],nz=m.n[i+2];
  m.p[i]=cx+ca*x-sa*z;m.p[i+2]=cz+sa*x+ca*z;
  m.n[i]=ca*nx-sa*nz;m.n[i+2]=sa*nx+ca*nz;
 }
 m.fixtures.bearing=m.p.length;
 // Bearing with a visible cage, races, polished bevels and dark centre.
 const bx=4.301,bz=2.764;
 for(const [r,R] of [[.03,.041],[.052,.064]]){
  lathe(bx,bz,[[top,R-.002],[top+.003,R,iron],[top+.025,R,steel],[top+.028,R-.003,lip],
   [top+.028,r+.002,steel],[top+.026,r,'#a29282'],[top,r,iron],[top,R-.002,black]],36);
 }
 for(let i=0;i<14;i++){
  const a=turn*i/14;
  cylinder(bx+.0465*Math.cos(a),top+.007,bz+.0465*Math.sin(a),.017,.005,lip,8);
 }
 // The folded shop rag curls down over the near race. Two woven stripes
 // run through each fold. A frayed selvedge breaks up the silhouette.
 const cloth=(u,v)=>{
  const x=4.247+.244*u+.015*Math.sin(v*18+.8),z=2.60+.138*v+.046*u+.008*Math.sin(9*u+v);
  const fold=.5+.5*Math.cos(18*u+6*v+1.3*Math.sin(v*9-3*u));
  const ridge=.057*(1-u)*Math.exp(-((v-.20)**2)*7);
  const bearing=Math.hypot(x-bx,z-bz);
  const lift=.028*Math.min(1,Math.max(0,(.088-bearing)/.023));
  return [x,top+.003+lift+ridge+(.008+.016*fold)*(1-.83*v)*(.42+.58*Math.sin(Math.PI*u)),z];
 };
 const U=29,T=18;
 for(let i=0;i<U;i++)for(let j=0;j<T;j++){
  const a=cloth(i/U,j/T),b=cloth(i/U,(j+1)/T),c=cloth((i+1)/U,(j+1)/T),d=cloth((i+1)/U,j/T);
  const l=.53+.29*rand(),color=j===10||j===12?[l*.42,l*.211,l*.096]:[l*.48,l*.416,l*.366];
  quad(m,a,b,c,d,color,0,[a[0],top-.015,a[2]]);
  if(!j||j===T-1||!i||i===U-1){
   for(const [flag,q,r] of [[!i,a,b],[!j,a,d],[i===U-1,d,c],[j===T-1,b,c]])if(flag){
    const lower=p=>[p[0],top+(Math.hypot(p[0]-bx,p[2]-bz)<.067?.028:.0005),p[2]];
    quad(m,q,r,lower(r),lower(q),'#584b40',0,[4.34,top,2.74]);
   }
  }
  if(j===T-1){
   const end=[b[0]+.004*(rand()-.5),b[1]-.002,b[2]+.006*rand()];
   rod(b,end,.00068,'#94836b',4);
  }
 }
 m.fixtures.cup=m.p.length;
 // Brushed steel cup. Keep the inner wall, rolled rim and pooled dark tea
 // distinct even in profile. The welded bail opens to the right.
 lathe(mx,mz,[[top,.055],[.986,.059,iron],[.991,.06,steel],[.993,.058,lip],
  [1.106,.061,'#565256'],[1.109,.062,iron],[1.113,.062,lip],[1.115,.060,'#d0b189'],
  [1.115,.058,steel],[1.112,.057,iron],[.992,.054,'#31292a']],36);
 cylinder(mx,.992,mz,.096,.0566,'#271d17',36);
 for(const y of [1.005,1.092])box(m,[mx,y,mz+.059],[.027,.016,.01],iron);
 const handle=[[.059,1.005],[.089,1.005],[.096,1.008],[.099,1.014],[.099,1.083],
  [.096,1.09],[.09,1.092],[.059,1.092]].map(([z,y])=>[mx,y,mz+z]);
 for(let i=1;i<handle.length;i++)rod(handle[i-1],handle[i],.0057,'#756251',10);
 for(let j=0;j<240;j++){
  const a=rand()*3.2-2,y=.994+rand()*.097,h=.0008+rand()**2*.014,w=.014+rand()*.052;
  const chip=(u,v)=>{const Y=y+h*v,r=.0584+(Y-.993)*.003/.113;
   return [mx+r*Math.cos(a+w*u),Y,mz+r*Math.sin(a+w*u)]};
  quad(m,chip(0,.2),chip(.33,1),chip(1,.76),chip(.85,0),rand()<.47?'#806d5f':'#3b3331');
 }
 m.fixtures.tray=m.p.length;
 // Pressed tool tray. Walk from the outer wall, over the rolled lip and
 // down into the well. Wind the inside backwards so both sides render.
 const well=top+.011,px=4.263,pz=4.086;
 function trayWall(prev,curr,tone){
  for(let i=0;i<prev.length;i++){
   const j=(i+1)%prev.length;
   quad(m,prev[i],curr[i],curr[j],prev[j],tone);
  }
 }
 let prev;
 for(const [y,w,d,r,tone] of [[top,.259,.454,.016],[.987,.266,.461,.018,iron],[1.051,.266,.461,.018,'#544e4a'],
   [1.056,.269,.464,.019,steel],[1.060,.265,.46,.018,lip],[1.060,.255,.451,.015,steel],
   [1.057,.253,.449,.014,iron],[well,.253,.449,.014,'#3a3734']]){
  const edge=rounded(px,y,pz,w,d,r);
  if(prev)trayWall(prev,edge,tone);
  else cap(m,edge,iron,0,[px,well,pz]);
  prev=edge;
 }
 cap(m,prev,'#242325',0,[px,top,pz]);
 for(const x of [4.164,4.232,4.354]){
  box(m,[x,1.019,3.855],[.007,.066,.004],steel);
  box(m,[x,.995,3.852],[.008,.019,.002],black);
 }
 box(m,[4.397,1.011,4.045],[.006,.036,.178],iron);
 box(m,[4.401,1.01,4.045],[.005,.018,.163],black);
 rod([4.405,1.014,3.963],[4.405,1.014,4.127],.004,steel);
 // Two sockets and their turned collars, reducer, threaded plugs, spare box.
 for(const [x,z,r,h] of [[4.257,3.902,.028,.104],[4.336,3.909,.032,.111],[4.329,4.078,.036,.129]]){
  lathe(x,z,[[well,r],[well+h-.026,r,'#494441'],[well+h-.022,r-.004,lip],
   [well+h-.007,r-.004,iron],[well+h-.004,r-.002,steel],[well+h,r-.003,lip],
   [well+h,r-.011,steel],[well+.003,r-.011,black]],18);
 }
 const ax=4.289,az=3.987,ay=well+.034;
 for(const [a,b,r,tone] of [[0,.014,.034,steel],[.014,.051,.029,iron],[.051,.063,.033,lip],[.063,.082,.027,steel],[.082,.083,.019,black]])
  rod([ax+a,ay,az],[ax+b,ay,az],r,tone,18);
 cylinder(ax+.029,ay+.022,az,.022,.016,steel,8);
 cylinder(ax+.029,ay+.044,az,.007,.011,brass,8);
 for(const z of [3.892,3.923,3.954]){
  cylinder(4.17,well,z,.094,.012,iron,10);
  cylinder(4.17,well+.080,z,.009,.013,brass,10);
  cylinder(4.17,well+.094,z,.017+rand()*.028,.007,steel,8);
 }
 block(4.018,top,4.11,.18,.085,.293,'#41382e');
 block(4.018,top+.085,4.11,.186,.019,.298,'#564a3f');
 for(const z of [4.018,4.201]){
  box(m,[4.112,1.047,z],[.012,.04,.035],iron);
  rod([4.12,1.055,z-.013],[4.12,1.055,z+.013],.005,lip);
 }
 // Riveted guards on the two hanging work lamps and a smaller inspection
 // torch standing in the tray. The latter has its own battery and switch.
 function guard(x,y,z,r,h,handheld=false){
  const low=y-h/2,high=y+h/2;
  const guardMetal='#584639';
  tube(m,[x,low,z],[x,low+.16*h,z],r*.55,r*.92,'#efa252',20,.50);
  cylinder(x,low+.16*h,z,h*.77,r*.92,'#ffc085',24,.58);
  cylinder(x,high-.07*h,z,h*.07,r*.92,'#ffc066',24,.55);
  cylinder(x,low-.009,z,.011,r*.63,iron);
  for(const t of [.16,.49,.84,.97]){
   const Y=low+t*h;
   lathe(x,z,[[Y-.002,r*1.05],[Y+.002,r*1.05,guardMetal],[Y+.003,r*.96,brass]],24);
  }
  for(let i=0;i<8;i++){
   const a=turn*i/8+.27,dx=r*Math.cos(a),dz=r*Math.sin(a);
   const p=[x+dx,low+.16*h,z+dz];
   rod([x+dx*.56,low,z+dz*.56],p,.0032,iron,6);
   rod(p,[x+dx,high,z+dz],handheld?.005:.0031,iron,6);
  }
  cylinder(x,high,z,.008,r*1.09,steel);
  tube(m,[x,high+.008,z],[x,high+.028,z],r*1.05,r*.79,iron,20);
  cylinder(x,high+.028,z,.006,r*.78,guardMetal);
 }
 const lx=4.21,lz=4.027;
 cylinder(lx,well,lz,.119,.065,iron,24);
 for(const y of [1.024,1.077,1.102])cylinder(lx,y,lz,.009,.068,steel,24);
 cylinder(lx,1.108,lz,.045,.054,'#594a3f');
 cylinder(lx,1.151,lz,.011,.062,steel,24);
 guard(lx,1.214,lz,.054,.104,true);
 cylinder(lx,1.3,lz,.016,.008,brass,10);
 for(const [worldX,y,z] of hearthBenchLamps){
  m.fixtures[z<tz?'left':'right']=m.p.length;
  const x=worldX-motorPoolOrigin[0],side=z<tz?-1:1,s=z+.163*side;
  const r=side<0?.074:.059,h=side<0?.193:.164;
  guard(x,y,z,r,h);
  const hanger=y+h/2+.034;
  cylinder(x,hanger,z,.032,.025,steel);
  rod([x,hanger+.032,z],[x,hanger+.032,s],.019,iron,12);
  box(m,[x-.011,(top+hanger+.12)/2,s],[.107,hanger+.12-top,.105],iron);
  box(m,[x+.042,(top+hanger+.12)/2,s],[.015,hanger+.12-top,.122],'#574d43');
  for(const dy of [1.015,1.091,1.37,1.67,hanger+.032])
   rod([x+.047,dy,s-.028*side],[x+.056,dy,s-.028*side],.011,lip,6);
  // Parallel conduit, threaded gland and a small switch enclosure.
  const cz=s+.036*side,cx=x+.086;
  cylinder(cx,top,cz,hanger+.115-top,.019,'#423a36',12);
  for(let j=0;j<13;j++)cylinder(cx,1.572+.007*j,cz,.0025,.022,steel,12);
  for(const dy of [1.108,1.386,1.682,1.799,hanger+.046]){
   cylinder(cx,dy,cz,.013,.026,iron,12);
   box(m,[x+.058,dy+.007,cz],[.045,.013,.046],steel);
  }
  block(cx,1.403,cz,.096,.151,.11,steel);
  box(m,[cx+.049,1.47,cz],[.007,.063,.042],iron);
  box(m,[cx+.055,1.456,cz],[.012,.022,.023],black);
  for(const y of [1.416,1.539])for(const dz of [-.036,.036])
   rod([cx+.048,y,cz+dz],[cx+.052,y,cz+dz],.005,iron,6);
  // Slack cable hangs from the lower rim back to a gland on the post.
  const gland=y-.145,base=y-h*.5;
  let a=[x+.016,gland,s-.044*side];
  for(let i=1;i<=14;i++){
   const t=i/14,b=[x+.017,gland+t*(base-gland)-.028*Math.sin(Math.PI*t),
    s-side*(.044+.119*Math.sin(Math.PI*t/2))];
   rod(a,b,.006,black,6);a=b;
  }
 }
 return m;
}
