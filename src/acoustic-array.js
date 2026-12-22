'use strict';
// Cambridge reference transmitter. In local metres; the mouth looks down −Z.
// The hinged leaves latch on their deployment stops before the listening run.
const acousticSheet='paper/acoustic-array';
let acousticPaint;
function acousticArrayTexture(){
 if(acousticPaint)return acousticPaint;
 const c=document.createElement('canvas');c.width=2048;c.height=1024;
 const g=c.getContext('2d'),rnd=seeded('Cambridge / check tone');
 const fill=(color,...v)=>{g.fillStyle=color;g.fillRect(...v)};
 const line=(a,b,c,d,color,w=1)=>{
  g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.moveTo(a,b);g.lineTo(c,d);g.stroke();
 };
 const radial=(x,y,r,a,b)=>{
  const v=g.createRadialGradient(x,y,0,x,y,r);
  v.addColorStop(0,a);v.addColorStop(1,b);fill(v,x-r,y-r,2*r,2*r);
 };
 // The reflective coating is an ivory ceramic over radially riveted
 // gores. Wear follows the hardware, rather than falling on a UV seam.
 const dish=g.createRadialGradient(514,495,5,512,512,513);
 for(const [at,tint] of [[0,'#544d44'],[.21,'#a89e8b'],[.4,'#ded4bf'],[.84,'#d1c9b7'],[.965,'#c1b49d'],[1,'#635848']])dish.addColorStop(at,tint);
 fill(dish,0,0,1024,1024);
 for(let i=0;i<1560;i++){
  const r=rnd()**3;
  radial(rnd()*1024,rnd()*1024,2+r*74,i%2?'#3627171b':'#fff9ed27','#5d3a2700');
 }
 // Local occlusion under the clamps, tripod feet and feed throat. This
 // shading is tied to the hardware and survives a change in sector light.
 radial(512,512,209,'#392111c9','#3a2c1b00');
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  radial(512+481*Math.cos(a),512+481*Math.sin(a),47,'#1d1309da','#180e0100');
 }
 for(let i=0;i<3;i++){
  const a=(i+.75)*Math.PI*2/3;
  radial(512+452*Math.cos(a),512-452*Math.sin(a),61,'#281607df','#160a0100');
  line(512+452*Math.cos(a),512-452*Math.sin(a),512+326*Math.cos(a),512-326*Math.sin(a),'#3b2b1626',13);
 }
 g.save();g.translate(512,512);
 for(let i=0;i<24;i++){
  g.rotate(Math.PI/12);
  line(83,0,506,0,'#44372d',2);
  line(83,2,506,2,'#ffffef',1);
  for(let x=101;x<501;x+=27){
   for(const s of [-1,1]){
    fill('#544c4194',x,s*5,2,2);fill('#ffefdcaa',x+1,s*5+2,2,1);
    fill('#6b3b1729',x+2,s*5,24*rnd()**4,1.8);
   }
  }
  for(let j=0;j<118;j++){
   const x=115+395*rnd(),y=x*(rnd()-.5)*.255;
   line(x,y,x+29*rnd(),y+9*rnd()-4.5,j%3?'#20190f28':'#fffdd75c',.47+rnd());
  }
  if(i%4===0){
   fill('#8a5429',442,7,23,4);fill('#4a4237',465,7,18,4);
   for(let j=0;j<6;j++)fill('#544331',445+j*6,13,3,4);
  }
 }
 for(const r of [94,189,340,466,493]){
  g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.lineWidth=1.7;g.strokeStyle='#4d403095';g.stroke();
  g.beginPath();g.arc(0,0,r+1.5,0,Math.PI*2);g.lineWidth=1.5;g.strokeStyle='#fffbe1b0';g.stroke();
 }
 g.rotate(.66);g.font='bold 63px monospace';g.fillStyle='#604736c8';g.fillText('027',-82,-384);
 for(let i=0;i<3;i++)fill('#963f24dd',40+i*12,-421,8,37);
 g.restore();
 // Individual photovoltaic cells have clipped corners, a strip of
 // solder tabs and fine collector fingers under the protective glass.
 fill('#0b1424',1024,0,512,1024);
 for(let j=0;j<12;j++)for(let i=0;i<8;i++){
  const x=1024+i*64,y=j*64;
  g.save();g.translate(x+32,y+32);
  g.beginPath();g.moveTo(-26,-31);
  for(let k=0;k<4;k++){g.lineTo(26,-31);g.lineTo(31,-26);g.rotate(Math.PI/2)}
  g.closePath();g.clip();
  const s=9+10*rnd();
  fill('rgb('+s+','+(s+12)+','+(s+39)+')',-32,-32,64,64);
  for(let k=-30;k<=30;k+=3)fill('#9cb9df22',-32,k,64,1);
  for(let k=-22;k<32;k+=22)fill('#b6cfeb51',k,-32,1.3,64);
  for(let k=0;k<10;k++)fill('#04143337',-32,60*rnd()-30,64,1);
  g.restore();
 }
 for(let k=0;k<8;k++)fill('#a79974',1055+k*64,0,1.5,768);
 for(let k=0;k<=12;k++)fill('#acbdcb',1024,k*64,512,1);
 radial(1296,443,293,'#7caace23','#2364a000');
 fill('#1f2932',1024,768,512,256);
 fill('#cc8128',1041,785,478,17);
 g.textAlign='center';g.fillStyle='#d5cdb5';
 g.font='bold 71px sans-serif';g.fillText('CAMBRIDGE',1280,886,466);
 g.font='bold 44px monospace';g.fillText('FIELD ARRAY',1280,946,446);
 for(let i=0;i<16;i++)fill(i%3?'#ac8251':'#a79974',1055+i*28,970,16,11);
 const data=g.getImageData(0,0,c.width,c.height),p=data.data;
 for(let i=0;i<p.length;i+=4){
  const d=(rnd()-.5)*27;
  p[i]+=d;p[i+1]+=d;p[i+2]+=d;
 }
 g.putImageData(data,0,0);return acousticPaint=c;
}

function buildAcousticArray(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}){
 const m=mesh(),tau=2*Math.PI,rnd=grow(971219),sides=[-1,1];
 const iron='#26272b',steel='#545658',tin='#928576',gold='#b77b2a',brass='#77471b',ink='#10171d',
  ivory='#d5cdb7',copper='#b85826',amber='#ffb036',ceramic='#9e9383',navy='#23303b';
 m.surfaceAtlas=acousticSheet;m.uv=[];m.canvasDepth=m.closedSolids=true;m.canvasAssembly=part==='body';
 const rect=(x,y,z,w,h,d,c=iron,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
 const bar=(a,b,r,c=iron,n=8,e=0)=>tube(m,a,b,r,r,c,n,e);
 const shaft=(x,y,a,b,r,c,n=16,e=0)=>bar([x,y,a],[x,y,b],r,c,n,e);
 const post=(x,a,b,z,r,c,n=12,e=0)=>bar([x,a,z],[x,b,z],r,c,n,e);
 const point=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
 function pad(to=m.p.length){
  while(m.uv.length*3<to*2)m.uv.push(-1,-1);
 }
 function map(start,project){
  pad(start);
  for(let i=start;i<m.p.length;i+=3){
   const [x,y]=project(m.p[i],m.p[i+1],m.p[i+2]);
   m.uv.push(x/2048,y/1024);
  }
 }
 function sheet(x,y,z,w,h,back=false,plate=false){
  const start=m.p.length;
  quad(m,[x-w/2,y-h/2,z],[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],navy,0,[x,y,z+(back?-1:1)]);
  map(start,(u,v)=>[1280+(back?x-u:u-x)*506/w,(plate?896:384)+(y-v)*(plate?250:762)/h]);
 }
 function hoop(r,z,radius,col,n=48,k=6,e=0){
  const around=a=>Array.from({length:k},(_,j)=>point(r+radius*Math.cos(tau*j/k),a,z+radius*Math.sin(tau*j/k)));
  let prev=around(0);
  for(let i=1;i<=n;i++){
   const cur=around(i*tau/n);join(m,prev,cur,col,e);prev=cur;
  }
 }
 function bend(a,b,c,r,col){
  let prev=a;
  for(let i=1;i<=10;i++){
   const t=i/10,u=1-t,q=a.map((v,j)=>v*u*u+2*b[j]*u*t+c[j]*t*t);
   bar(prev,q,r,col,6);prev=q;
  }
 }
 function reflector(){
  const R=7.24,H=2.55,start=-1.19,F=R*R/(4*H);
  const depth=r=>start-H*(r/R)**2;
  const vertex=(r,a,t)=>point(r,a,depth(r)+t);
  const rim=(r,d)=>Array.from({length:96},(_,i)=>vertex(r,i*tau/96,d));
  for(const offset of [0,.225]){
   const front=offset===0,before=m.p.length,inside=[0,0,front?10:-14];
   for(let j=0;j<16;j++){
    const r=.76+(R-.76)*j/16,h=.76+(R-.76)*(j+1)/16;
    for(let i=0;i<96;i++){
     const a=i*tau/96,b=(i+1)*tau/96;
     quad(m,vertex(r,a,offset),vertex(r,b,offset),vertex(h,b,offset),vertex(h,a,offset),
      front?ivory:shade(iron,.72+.43*rnd()),0,inside);
    }
   }
   for(let k=before;k<m.p.length;k+=3){
    const x=m.p[k],y=m.p[k+1],w=(front?-1:1)/Math.hypot(x,y,2*F);
    m.n[k]=x*w;m.n[k+1]=y*w;m.n[k+2]=2*F*w;
   }
   if(front)map(before,(x,y)=>[512+506*x/R,512-506*y/R]);
  }
  join(m,rim(R,0),rim(R,.225),brass);
  hoop(R-.036,depth(R)-.04,.089,ivory,96,8);
  hoop(R,depth(R)+.164,.093,brass,96,7);
  for(const r of [2.18,3.93,5.78,7.12])hoop(r,depth(r)+.279,.104,iron,60);
  for(let j=0;j<24;j++){
   const a=j*tau/24;
   for(let i=0;i<4;i++)bar(vertex(1.14+i*1.51,a,.26),vertex(2.65+i*1.51,a,.26),.089,steel,6);
   if(j%3!==0)continue;
   // Clamp plate draped over the rolled front lip. Two rows of studs.
   const ground=(r,w,d=0)=>[r*Math.cos(a)-w*Math.sin(a),r*Math.sin(a)+w*Math.cos(a),depth(r)+d];
   const band=(r,w,d)=>[ground(r,w,d),ground(r,-w,d),ground(r,-w,d+.116),ground(r,w,d+.116)];
   const p=band(6.42,.266,-.147),q=band(7.36,.313,-.147);
   join(m,p,q,ceramic);cap(m,p,steel,0,q[0]);cap(m,q,brass,0,p[0]);
   const v=band(7.37,.298,.331);join(m,q,v,gold);cap(m,v,brass,0,q[0]);
   for(const r of [6.54,7.04,7.29])for(const side of sides)bar(ground(r,side*.16,-.111),ground(r,side*.16,-.208),.054,iron,6);
   bar(ground(6.59,0,-.163),ground(7.15,0,-.166),.068,iron,6);
  }
  for(let j=0;j<96;j++){
   const a=j*tau/96;
   const p=vertex(R-.137,a,-.049),q=vertex(R-.137,a,-.112);
   bar(p,q,j%3?.024:.041,iron,6);
  }
  // Gimbal axles and inspection pads at the cardinal rim brackets.
  for(const s of sides){
   bar([s*7.034,0,-3.246],[s*8.153,0,-.37],.245,iron,18);
   bar([s*7.073,0,-3.112],[s*7.221,0,-2.849],.314,copper,18);
   bar([s*7.87,0,-.978],[s*8.12,0,-.339],.307,steel,18);
   bend([s*6.95,-.77,-3.102],[s*7.83,-1.498,-1.79],[s*7.895,-.152,-.59],.087,brass);
  }
  shaft(0,0,-1.85,.24,.848,iron,32);
  shaft(0,0,-1.5,-1.31,1.156,brass,36);
  hoop(1.097,-1.533,.082,iron,44);
  for(let i=0;i<16;i++){
   const a=i*tau/16;
   bar(point(.99,a,-1.596),point(.99,a,-1.43),.052,tin,6);
   bar(point(.639,a,-2.34),point(.764,a,-1.64),.08,brass,6);
  }
  shaft(0,0,-2.48,-1.629,.654,iron,28);
  shaft(0,0,-2.45,-2.258,.707,copper,32);
  const mouth=(r,z)=>Array.from({length:48},(_,i)=>point(r,i*tau/48,z));
  join(m,mouth(.38,-2.45),mouth(1.032,-3.334),brass);
  // The brass throat is an open funnel with the transmitter lens at its base.
  for(let i=0;i<48;i++){
   const a=i*tau/48,b=(i+1)*tau/48;
   quad(m,point(.31,a,-2.48),point(.31,b,-2.48),point(.987,b,-3.339),point(.987,a,-3.339),
    shade(gold,.69+.32*rnd()),.062,point(1.04,(a+b)*.5,-2.77));
  }
  hoop(1.009,-3.34,.054,tin,48,8);
  shaft(0,0,-2.53,-2.39,.309,amber,24,.76);
  // The receiver head sits at the geometric focus of the parent parabola.
  const focus=start-F;
  for(let i=0;i<3;i++){
   const a=(i+.75)*tau/3,p=vertex(6.46,a,-.085),q=point(.56,a,focus);
   bar(vertex(6.46,a,.03),vertex(6.46,a,-.285),.35,iron,14);
   bar(vertex(6.46,a,-.28),vertex(6.46,a,-.337),.269,gold,14);
   bar(p,q,.099,copper,12);
   for(const t of [.068,.884])bar(V.mix(p,q,t),V.mix(p,q,t+.063),.152,steel,10);
   bar(V.mix(p,q,.924),q,.18,brass,10);
  }
  shaft(0,0,focus-.49,focus+.469,.698,iron,32);
  shaft(0,0,focus-.25,focus+.227,.807,steel,28);
  for(const z of [focus-.41,focus+.36])hoop(.71,z,.088,brass,28);
  shaft(0,0,focus+.409,focus+.79,.368,brass);
  shaft(0,0,focus+.79,focus+1.051,.29,amber,16,.38);
  shaft(0,0,focus-.613,focus-.418,.531,gold,24);
  shaft(0,0,focus-.79,focus-.58,.324,steel);
  shaft(0,0,focus-1.23,focus-.722,.13,copper);
  shaft(0,0,focus-1.09,focus-.847,.153,amber,16,.68);
  shaft(0,0,focus-1.45,focus-1.213,.16,brass);
  for(let i=0;i<12;i++){
   const a=i*tau/12;
   bar(point(.77,a,focus-.24),point(.86,a,focus-.24),.07,tin,6);
   bar(point(.488,a,focus+.289),point(.3,a,focus+.713),.05,iron,5);
   bar(point(.618,a,focus-.417),point(.618,a,focus-.49),.064,brass,6);
   bar(point(.621,a,focus+.416),point(.621,a,focus+.492),.064,iron,6);
  }
 }
 function girder(a,b,n,w=.94){
  const [x,y]=a,dx=b[0]-x,dy=b[1]-y,L=Math.hypot(dx,dy);
  const at=(u,h,z)=>[x+dx*u-dy*h/L,y+dy*u+dx*h/L,z];
  const h=.5*w,F=-.54,B=1.21;
  for(const s of sides){
   for(const z of [F,B]){
    const beam=(u,l,t)=>[at(u,s*h-l,z-t),at(u,s*h-l,z+t),at(u,s*h+l,z+t),at(u,s*h+l,z-t)];
    const p=beam(0,.065,.112),q=beam(1,.065,.112);
    join(m,p,q,steel);cap(m,p,iron,0,q[0]);cap(m,q,iron,0,p[0]);
    if(s>0)for(let i=0;i<n;i++){
     const sign=i%2===0?h:-h;
     bar(at(i/n,sign,z),at((i+1)/n,-sign,z),.078,iron,5);
    }
   }
   for(let i=0;i<n;i++){
    const sign=i%2===0;
    bar(at(i/n,s*h,sign?F:B),at((i+1)/n,s*h,sign?B:F),.071,steel,5);
   }
  }
  for(const u of [0,1]){
   for(const s of sides)bar(at(u,s*h,F),at(u,s*h,B),.077,iron,5);
   bar(at(u,-h,F),at(u,h,F),.1,brass,6);
  }
 }
 function splice(x,y,angle=0){
  const begin=m.p.length;
  rect(0,0,.32,1.23,.583,2.03,brass);
  rect(0,0,-.713,1.251,.536,.114,gold);
  for(const a of [-.46,0,.46]){
   shaft(a,0,-.831,-.727,.099,iron,6);
   shaft(a,0,-.868,-.814,.059,tin,6);
  }
  for(let i=begin;i<m.p.length;i+=3){
   for(const v of [m.p,m.n]){
    const a=v[i],b=v[i+1];
    v[i]=a*Math.cos(angle)-b*Math.sin(angle)+(v===m.p?x:0);
    v[i+1]=b*Math.cos(angle)+a*Math.sin(angle)+(v===m.p?y:0);
   }
  }
 }
 function solar(s){
  const flange=(x,b,r,c,n=18)=>bar([s*x,0,.216],[s*b,0,.216],r,c,n);
  flange(7.43,9.93,.539,iron);
  for(const x of [8.47,8.89,9.27,9.669]){
   flange(x,x+.153,.989-(x-8.47)*.36,steel);
   flange(x-.088,x,.953-(x-8.47)*.36,brass);
  }
  for(let j=0;j<10;j++){
   const y=.757*Math.cos(j*tau/10),z=.216+.755*Math.sin(j*tau/10);
   bar([s*8.275,y,z],[s*8.73,y,z],.056,tin,6);
  }
  for(let i=0;i<3;i++){
   const x=s*(11.1345+i*3.147),y=0,z=.216;
   rect(x,y,z,3.046,4.46,.146,ink);
   sheet(x,y,z-.084,2.935,4.31);
   sheet(x,y,z+.084,2.935,4.31,true);
   for(const k of sides){
    const ox=x+k*1.515,oy=k*2.191;
    rect(ox,0,z,.108,4.438,.198,brass);
    rect(x,oy,z,3.047,.124,.193,tin);
    for(const d of sides){
     const px=x+k*1.394,py=d*2.043;
     rect(px,py,z,.324,.324,.271,i===2?gold:brass);
     shaft(px,py,z-.185,z+.17,.072,iron,6);
    }
    for(let j=-1;j<=1;j++){
     rect(x+j*.76,oy,z,.076,.14,.211,steel);
     rect(ox,j,z,.113,.086,.212,tin);
    }
   }
   if(i===2){
    // Diagonal ceramic identification stripe on the two outboard leaves.
    const vertex=(u,h)=>[x+s*(u-.5)*2.89,(u-.5)*3.58+h,.123];
    quad(m,vertex(0,-.259),vertex(0,.259),vertex(1,.259),vertex(1,-.259),ceramic,0,[x,0,z]);
    for(let j=1;j<8;j++)bar(vertex(j/8,-.26),vertex(j/8,.26),.008,steel,4);
   }
   if(i===2)continue;
   const axis=x+s*1.5735;
   for(const v of [-1.67,1.67]){
    for(const k of sides){
     rect(axis+.19*k,v,.21,.29,.597,.386,gold);
     for(const d of sides)shaft(axis+.192*k,v+.171*d,-.042,.022,.046,ink,6);
    }
    post(axis,v-.373,v+.373,.193,.097,steel,10);
    for(let j=0;j<3;j++)post(axis,v-.309+j*.224,v-.126+j*.224,.193,.127,j%2?iron:brass);
   }
  }
 }
 function fork(s){
  const x=s*8.05,z=-.48;
  post(x,7.14,8.75,z,.385,iron,18);
  for(const [y,r] of [[7.525,.605],[7.847,.561],[8.128,.478],[8.48,.397],[8.739,.336]]){
   post(x,y,y+.165,z,r,brass,20);post(x,y+.124,y+.205,z,r+.015,tin,20);
  }
  post(x,8.81,9.976,z,.196,copper,16);
  for(const k of sides){
   const d=x+k*.275;
   post(d,7.797,8.168,z-.261,.059,steel,7);
   post(d,8.023,8.296,z-.261,.045,tin,7);
  }
  const curve=a=>Array.from({length:10},(_,i)=>{
   const t=i*tau/10,r=.486+.153*Math.cos(t);
   return [x+r*Math.cos(a),10.488+r*Math.sin(a),z+.153*Math.sin(t)];
  });
  for(let i=0;i<16;i++)join(m,curve(Math.PI+i*tau/32),curve(Math.PI+(i+1)*tau/32),copper);
  for(const k of sides){
   const xx=x+.486*k;
   post(xx,10.473,11.312,z,.154,copper);
   for(const h of [10.65,11.131])shaft(xx,h,z-.18,z-.133,.062,iron,6);
   post(xx,11.303,13.147,z,.119,brass);
   for(const y of [11.6,12.3,13]){
    post(xx,y-.163,y+.171,z,.128,amber,12,.158);
    for(const d of [-.179,.157])post(xx,y+d,y+d+.041,z,.148,tin,14);
   }
   post(xx,13.15,13.247,z,.129,brass);
  }
 }
 function chase(s){
  girder([s*8.05,-1.822],[s*8.05,7.53],11);
  girder([s*8.05,-1.822],[s*5.67,-5.154],6,1.12);
  girder([s*5.67,-5.154],[s*1.44,-5.154],5);
  girder([s*8.05,7.53],[s*2.14,5.39],7);
  girder([s*8.05,4.22],[s*3.23,1.06],7);
  for(const [x,y,a] of [[8.05,-1.822,-.38],[8.05,.076,0],[8.05,4.29,0],[8.05,7.53,0],[5.67,-5.154,-1.055]])
   splice(s*x,y,s*a);
  for(const z of [-.28,.41,1.104]){
   bar([s*5.74,-5.34,z],[s*3.77,-7.59,z],.115,steel);
   bar([s*3.77,-7.59,z],[s*1.34,-7.59,z],.114,iron);
   bar([s*1.84,-7.53,z],[s*3.4,-5.36,z],.102,brass);
  }
  bend([s*8.328,7.12,-.53],[s*10.47,6.063,-.5],[s*8.45,2.26,-.533],.111,copper);
  bend([s*.85,-4.58,-1.07],[s*5.81,-6.402,-3.968],[s*7.73,-1.972,-.68],.124,copper);
  bend([s*.92,-4.48,-1.19],[s*5.73,-5.91,-4.42],[s*7.76,-1.863,-.693],.082,iron);
  for(const j of [0,1,2])bar([s*7.689,j*3.47-1.59,.52],[s*5.04,j*2.984-1.5,-2.137],.218,iron);
  solar(s);fork(s);
 }
 function bus(){
  // Trunnion and telemetry trunk. The aft face is visible once the player
  // has flown round the array, so it carries its own access panels.
  post(0,-7.033,6.57,.812,1.511,iron,28);
  for(const y of [-6.913,-6.26,-4.861,-1,2.7,5.1,6.35]){
   post(0,y,y+.326,.812,1.752,brass,28);
   post(0,y+.244,y+.421,.812,1.79,steel,28);
  }
  for(const s of sides){
   rect(s*3.278,-6.693,.26,1.921,2.24,1.723,iron);
   for(const z of [-.61,1.135]){
    rect(s*3.278,-6.693,z,1.64,1.873,.109,brass);
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
     const base=(a,b,h=0)=>[s*3.278+.299*(i-2.5+a),-6.693+.346*(j-2.5+b),z+(z<0?-1:1)*(.064+h)];
     const p=base(.46,.58,rnd()*.135),col=shade(gold,.83+.33*rnd());
     for(let q=0;q<4;q++){
      const v=k=>base(k%4===0||k%4===3?0:1,k%4>1?1:0);
      tri(m,p,v(q),v(q+1),col,.029,[s*3.278,-6.693,0]);
     }
    }
   }
   for(const d of sides){
    rect(s*3.278,-6.693+d*.975,.26,1.921,.186,1.975,steel);
    rect(s*3.278+d*.851,-6.693,.26,.193,1.943,1.975,iron);
   }
   for(let j=0;j<4;j++){
    rect(s*3.278,-7.787,.27+(j-1.5)*.421,1.63,.131,.113,brass);
    for(const d of sides)post(s*3.278+d*.57,-7.923,-7.799,.27+(j-1.5)*.421,.063,tin,6);
   }
   for(const y of [-5.88,-3.7,-.6,2.5,5.6]){
    rect(s*1.66,y,1.69,1.168,2.153,1.18,steel);
    rect(s*1.66,y,2.31,.96,1.946,.18,navy);
    for(let j=0;j<9;j++)rect(s*1.66,y+.196*(j-4),2.429,.875,.097,.148,tin);
    for(const k of sides)shaft(s*1.66,y+.911*k,2.311,2.49,.067,brass,6);
   }
   bend([s*2.04,-4.59,2.29],[s*4.181,-1.03,3.861],[s*1.71,4.161,2.33],.134,copper);
   bend([s*1.96,-4.5,2.217],[s*3.53,-1.06,4.04],[s*1.5,4.01,2.34],.089,ink);
  }
  rect(0,.56,2.464,2.709,1.48,.265,iron);
  sheet(0,.56,2.603,2.56,1.317,true,true);
  post(0,-7.11,-4.8,-.14,1.841,iron,28);
  for(const y of [-7.136,-5.411,-4.879]){
   post(0,y,y+.211,-.14,2,steel,28);
   post(0,y+.023,y+.085,-.14,2.03,brass,28);
  }
  for(let j=0;j<16;j++){
   const a=j*tau/16;
   box(m,[1.853*Math.sin(a),-6.18,-.14+1.853*Math.cos(a)],[.676,1.312,.146],shade(ceramic,.721+.31*rnd()),0,a);
   const v=(h,d)=>[d*Math.sin(a),h,d*Math.cos(a)-.14];
   for(const y of [-5.713,-6.732])bar(v(y,1.868),v(y,2.014),.079,ink,6);
   box(m,v(-6.196,1.951),[.412,.47,.072],steel,0,a);
   for(let j=0;j<3;j++)box(m,v(-6.31+j*.117,1.993),[.292,.049,.047],iron,0,a);
   box(m,[1.876*Math.sin(a),-5.009,-.14+1.876*Math.cos(a)],[.433,.085,.14],amber,.428,a);
  }
  // This bushing stays on the collision hull. Only its timing marks turn.
  post(0,-7.936,-7.124,-.14,1.799,ink,32);
  for(const y of [-7.94,-7.266])post(0,y,y+.124,-.14,1.94,brass,32);
  post(0,-8.31,-7.932,-.14,1.078,brass,24);
  post(0,-8.606,-8.267,-.14,.79,iron,24);
  tube(m,[0,-8.61,-.14],[0,-9.192,-.14],.712,.382,steel,22);
  for(const h of [-8.29,-8.71,-8.96]){
   const rad=h===-8.29?1.12:h===-8.71?.79:.633;
   post(0,h-.067,h+.067,-.14,rad,brass,22);
  }
  const dome=a=>Array.from({length:20},(_,i)=>{
   const r=.425*Math.cos(a),t=tau*i/20;
   return [r*Math.sin(t),-9.183-.427*Math.sin(a),-.14+r*Math.cos(t)];
  });
  for(let i=0;i<8;i++)join(m,dome(i*tau/32),dome((i+1)*tau/32),shade(tin,1-.21*i/8));
  for(let i=0;i<18;i++){
   const a=i*tau/18;
   bar([.981*Math.sin(a),-8.25,.981*Math.cos(a)-.14],[.981*Math.sin(a),-7.86,.981*Math.cos(a)-.14],
    .135,iron,7);
   bar([1.218*Math.sin(a),-7.927,1.218*Math.cos(a)-.14],[1.218*Math.sin(a),-8.034,1.218*Math.cos(a)-.14],
    .062,tin,6);
  }
  post(0,6.55,7.231,.812,.71,tin,18);
  post(0,7.2,7.64,.812,.44,gold,18);
  post(0,7.636,8.21,.812,.106,tin);
  shaft(0,0,-.163,2,1.86,iron,36);
  shaft(0,0,-.18,.365,2.122,brass,36);
  for(let j=0;j<12;j++){
   const a=j*tau/12;
   bar(point(1.66,a,.561),point(4.76,a,-1.991),.107,steel,7);
   bar(point(1.7,a,.317),point(4.66,a+.34,-1.978),.093,iron,6);
  }
 }
 function rotor(){

  for(let i=0;i<12;i++){
   const a=i*tau/12,x=Math.sin(a),z=Math.cos(a);
   box(m,[x*1.815,-7.524,-.14+z*1.815],[.882,.534,.208],steel,0,a);
   box(m,[x*1.891,-7.524,-.14+z*1.891],[.721,.393,.132],ink,0,a);
   for(const s of sides)box(m,[x*1.931+s*.164*z,-7.524,-.14+z*1.931-s*.164*x],
    [.281,.187,.113],i%3===0?amber:'#79deff',.623,a);
  }
 }
 if(part==='body'){bus();reflector();for(const s of sides)chase(s)}
 else if(part==='rotor')rotor();
 else if(part==='flash'){
  for(const x of [-.486,.486])for(const y of [11.6,12.3,13])post(x,y-.127,y+.127,0,.142,amber,12,1.42);
 }
 pad();return m;
}
function drawAcousticArray(r,pos,basis,t,elapsed=-1){
 const at=point=>mountToWorld(point,pos,basis,1);
 const draw=(part,p=pos,b=basis)=>r.mesh('acoustic-array/'+part,()=>Landmarks.acousticArray(part),p,1,b,r.gl?0:8,'#ffffff','art/material-hull.webp');
 const previous=r.canvasBody;r.canvasBody=pos;
 draw('body');
 // Keep the rotary encoder concentric with the offset bearing through
 // every spacecraft yaw, pitch and roll, including the Canvas pass.
 const spin=V.basis(.306*t).map(axis=>mountToWorld(axis,[0,0,0],basis,1));
 draw('rotor',V.sub(at([0,0,-.14]),V.mul(spin[2],-.14)),spin);
 // The timing fork lamps share the scan clock with carbonReference.
 for(const s of [-1,1]){
  const pulse=elapsed<0?0:Math.max(...(s<0?[.06,.86,1.36]:[.46,1.36]).map(beat=>{
   const age=elapsed-beat;return age<0?0:Math.exp(-14*age);
  }));
  const x=8.05*s;
  if(pulse>.105)draw('flash',at([x,0,-.48]));
  for(const k of [-1,1])for(const y of [11.6,12.3,13]){
   r.glow(at([x+k*.486,y,-.65]),[1,.41,.079],.42+.075*Math.sin(1.86*t+s+y)+1.676*pulse);
  }
 }
 r.canvasBody=previous;
 r.glow(at([0,0,-2.566]),'#ffb34f',1.26+.34*Math.sin(t*3.4));
}
