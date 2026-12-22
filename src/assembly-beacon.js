'use strict';

// docs/reference/second-register/assembly.webp. Local metres. The pilot
// approaches the receiver from -Z. The display and lamp change in place.
function buildAssemblyBeacon(part,{mesh,box,tube,join,cap,quad,shade,grow,tri}){
 const m=mesh(),tau=Math.PI*2;
 if(part==='acquired'){
  // Change the luminous face too. The glow alone is hard to see on Canvas.
  tube(m,[0,0,0],[0,0,-.002],.053,.053,'#39eeaa',12,1);
  return m;
 }
 if(part!=='body'){
  // A 10.5 ms window on the launch's loose plate (B3). The receiver
  // displays consecutive windows in slow motion, with a weak overtone.
  const phase=Number(part.slice(5))/48,windowSeconds=.0105;
  function trace(i){
   // Match the sustained pair in audio.js's infirmaryPlate cue.
   const t=i/88,angle=hz=>tau*(windowSeconds*hz*t-phase);
   return [.73*(t-.5),.077*Math.sin(angle(246.94))+.044*Math.sin(angle(249))];
  }
  for(let i=0;i<88;i++){
   const [x,y]=trace(i),[X,Y]=trace(i+1),dy=.0062*Math.hypot(1,(Y-y)/(X-x));
   quad(m,[x,y-dy,0],[x,y+dy,0],[X,Y+dy,0],[X,Y-dy,0],'#3fffb1',1);
  }
  return m;
 }
 const rng=grow(112708),sides=[-1,1],steel='#777775',rail='#525359',black='#1a2025',
  navy='#202c3f',edge='#38485b',gold='#bc6e17',copper='#a75933',patina='#6d402c',
  alloy='#9b8975',brass='#c18d52',bulb='#ff9821';
 const slab=(x,y,z,w,h,d,col,e=0)=>box(m,[x,y,z],[w,h,d],col,e);
 const rod=(a,b,r,col,n=8,e=0)=>tube(m,a,b,r,r,col,n,e);
 const collar=(y,h,r,col,n=12,e=0)=>rod([0,y,0],[0,y+h,0],r,col,n,e);
 function pipe(n,path,r,paint,segments=6){
  // Parallel-transport the section so tight turns in the braids cannot flip it.
  let right=[0,0,1],prev;
  for(let i=0;i<=n;i++){
   const t=i/n,p=path(t),along=V.unit(V.sub(path(Math.min(1,t+.001)),path(Math.max(0,t-.001))));
   if(Math.abs(V.dot(right,along))>.99)right=[0,1,0];
   const up=V.unit(V.cross(along,right));
   right=V.cross(up,along);
   const ring=Array.from({length:segments},(_,j)=>V.add(p,V.add(V.mul(right,r*Math.cos(j*tau/segments)),V.mul(up,r*Math.sin(j*tau/segments)))));
   if(prev)join(m,prev,ring,paint);
   prev=ring;
  }
 }

 // Irregular fractured footing. Four level seats cut into the crown
 // intersect the flanges by 22 mm, even on a sloping outer facet.
 const stone=['#3d302b','#352d29','#302821','#45362e','#292122'];
 const outer=Array.from({length:48},(_,i)=>rng()*.21+.07*Math.cos(i*.91)+.05*Math.sin(i*.35));
 let last;
 for(const [r,y,rough] of [[.36,-2.32,.026],[.74,-2.37,.049],[1.04,-2.455,.018],[1.48,-2.478,0],
  [1.66,-2.57,.08],[1.92,-2.73,.15],[2.18,-2.92,.16],[2.1,-3.08,.085],[1.72,-3.23,.07],[1.12,-3.31,.04],[.5,-3.35,.02]]){
  const row=outer.map((extra,i)=>{
   const a=tau*(i+.26*(rng()-.5))/48,R=r+(r>1.5?extra:0);
   const pad=Math.abs(Math.sin(a*2))<.55;
   const bumps=pad||r<1||r>1.5?0:.25*rng()-.09;
   return [R*Math.cos(a),y+(rng()-.5)*rough*2+bumps,R*Math.sin(a)];
  });
  const tint=()=>shade(stone[Math.floor(rng()*stone.length)],.84+.34*rng());
  for(let i=0;i<48;i++){
   const j=(i+1)%48,inside=[0,-2.88,0];
   if(last){
    tri(m,last[i],last[j],row[i],tint(),0,inside);
    tri(m,row[j],row[i],last[j],tint(),0,inside);
   }else tri(m,row[i],row[j],[0,y,0],tint(),0,inside);
  }
  last=row;
 }
 for(let i=0;i<48;i++)tri(m,last[i],last[(i+1)%48],[0,-3.36,0],stone[2],0,[0,-3,0]);

 // Octagonal housing. Short courses of sheet metal keep the Canvas
 // depth sort local to the hatch, clamp rails and instrument bezel.
 const belt=(y,r)=>[[.51,-r],[r,-.51],[r,.51],[.51,r],[-.51,r],[-r,.51],[-r,-.51],[-.51,-r]].map(([x,z])=>[x,y,z]);
 const bands=[[-2.32,.717,black],[-2.21,.76,rail],[-2.14,.76,black],[-1.84,.796,navy],[-1.44,.796,navy],
  [-1.032,.796,navy],[-.991,.811,rail],[-.69,.797,gold],[-.31,.797,'#bd721c'],[.008,.797,gold],[.27,.797,'#b36b16'],
  [.313,.848,black],[.46,.848,navy],[.523,.834,edge],[.665,.628,rail]];
 for(const [i,[y,r,col]] of bands.entries()){
  const ring=belt(y,r);
  if(i)for(let j=0;j<8;j++){
   const next=(j+1)%8,divisions=j%2===0?3:10;
   for(let n=0;n<divisions;n++){
    const a=n/divisions,b=(n+1)/divisions;
    const backing=j===7&&y>-.69&&y<=.008&&n>0&&n<9;
    quad(m,V.mix(last[j],last[next],a),V.mix(last[j],last[next],b),
     V.mix(ring[j],ring[next],b),V.mix(ring[j],ring[next],a),shade(backing?black:col,.955+rng()*.078),0,[0,y,0]);
   }
  }
  if(!i||i===bands.length-1)cap(m,ring,navy,0,[0,-.7,0]);
  last=ring;
 }
 for(const [y,r,h,tint] of [[-2.166,.775,.031,steel],[-1.846,.809,.04,black],[-1.027,.822,.032,black],
  [-.998,.819,.009,alloy],[.247,.816,.024,black],[.3,.854,.033,black],[.451,.858,.026,steel],[.489,.848,.021,black]]){
  const lower=belt(y,r),upper=belt(y+h,r);
  join(m,lower,upper,tint);
  join(m,belt(y-.004,r-.04),lower,black);
  join(m,upper,belt(y+h+.004,r-.04),rail);
 }
 for(let i=0;i<4;i++){
  const a=i*tau/4,s=Math.sin(a),c=Math.cos(a);
  const pt=(x,y,z)=>[x*c-z*s,y,-x*s-z*c];
  const plate=(x,y,z,w,h,d,col)=>box(m,pt(x,y,z),[w,h,d],col,0,a);
  plate(0,-2.458,1.26,.396,.084,.391,rail);
  plate(0,-2.088,.793,.33,.432,.23,edge);
  for(const sign of sides){
   const step=(y,z)=>[pt(.11*sign-.036,y,z),pt(.11*sign+.036,y,z),pt(.11*sign+.036,y-.178,z),pt(.11*sign-.036,y-.178,z)];
   join(m,step(-1.964,.82),step(-2.29,1.304),rail);
   rod(pt(sign*.116,-2.416,1.339),pt(sign*.116,-2.359,1.339),.046,alloy,6);
   for(const y of [-2.178,-1.09,-.91,.194,.416])rod(pt(.46*sign,y,.747),pt(.46*sign,y,y>.3?.862:.82),.022,steel,6);
  }
  rod(pt(-.193,-2.047,.866),pt(.193,-2.047,.866),.086,black,10);
  for(let j=0;j<160;j++){
   const x=rng()*.98-.49,y=j<100?(rng()<.5?-.997:.264)+(rng()-.5)*.27:rng()*2.48-2.05;
   const z=y>.27?.852:y<-1.031?.801:y<-.84?.817:.801;
   const w=.005+rng()**3*.038,h=.005+rng()*.023;
   quad(m,pt(x,y,z),pt(x+w,y+.002,z),pt(x+w*.73,y-h,z),pt(x-w*.32,y-h*1.34,z),j%4?patina:steel,0,[0,y,0]);
  }
 }

 // Collector wings. Cells, nickel edging and bus traces all lie on the
 // same inclined backing, revolving about the two outboard trunnions.
 for(const s of sides){
  slab(.844*s,-.22,0,.173,.583,.472,rail);
  for(const y of [-.45,.01])for(const z of [-.17,.17])
   rod([s*.924,y,z],[s*.957,y,z],.035,alloy,6);
  rod([s*.863,-.22,0],[s*1.13,-.22,0],.128,black,12);
  rod([s*.916,-.22,0],[s*1.011,-.22,0],.193,steel,10);
  const pt=(x,y,d=0)=>[s*(1.095+x),-.22+.922*y+.387*d,.387*y-.922*d];
  const below=pt(.66,0,-1);
  function sheet(x,y,w,h,d,color){
   quad(m,pt(x,y,d),pt(x+w,y,d),pt(x+w,y+h,d),pt(x,y+h,d),color,0,below);
  }
  for(const y of [-.405,.405])rod(pt(-.017,y),pt(1.312,y),.037,alloy,6);
  for(const x of [0,1.302]){
   rod(pt(x,-.4),pt(x,.4),.035,steel,6);
   for(const y of [-.378,.378]){
    rod(pt(x,y,-.033),pt(x,y,.044),.066,alloy,6);
    rod(pt(x,y,.043),pt(x,y,.061),.024,black,6);
   }
  }
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
   const x=i*.217,y=-.4+j*.2;
   const back=pt(x+.108,y+.1,0);
   quad(m,pt(x,y,-.023),pt(x+.217,y,-.023),pt(x+.217,y+.2,-.023),pt(x,y+.2,-.023),navy,0,back);
   sheet(x,y,.217,.2,.006,shade('#18284a',.72+.44*rng()));
  }
  for(const side of sides)for(const y of [.192,.278]){
   const bend=y===.192?.454:.536;
   function wire(x,h,X,H){
    const steps=Math.ceil((X-x)*10),point=(i,dh)=>pt(x+(X-x)*i/steps,h+(H-h)*i/steps+dh,.031);
    for(let i=0;i<steps;i++)quad(m,point(i,0),point(i,.009),point(i+1,.009),point(i+1,0),'#cd9957',.17,below);
   }
   wire(.014,.34*y*side,bend-.1,.34*y*side);
   wire(bend-.1,.34*y*side,bend,y*side);
   wire(bend,y*side,1.282,y*side);
  }
  // Side guard rails, descending to the armored lower compartment.
  for(const z of [-.29,.29]){
   rod([s*.845,-1.69,z],[s*.845,-.51,z],.038,steel);
   for(const y of [-1.675,-.823,-.516])slab(s*.797,y,z,.21,.09,.127,rail);
  }
  for(const y of [-1.46,-.72,.145]){
   slab(.572*s,y,.624,.126,.187,.166,rail);
   rod([.572*s,y,.693],[.572*s,y,.739],.045,alloy,6);
  }
 }
 // Rear service hatch and banks of cooling slots.
 slab(0,-.422,.831,.85,1.006,.094,black);
 slab(0,-.422,.889,.768,.938,.04,edge);
 for(let i=0;i<7;i++){
  slab(0,-.218-i*.073,.917,.576,.048,.027,black);
  slab(0,-.194-i*.073,.944,.612,.019,.054,steel);
 }
 for(const s of sides)for(const k of sides){
  rod([.31*s,-.422+.391*k,.899],[.31*s,-.422+.391*k,.948],.032,alloy,6);
 }

 // Frame, glass and etched graticule. The trace sits 9 mm above the grid.
 const bezel=(w,h,z)=>[[w-.064,h],[w,h-.064],[w,-h+.064],[w-.064,-h],[-w+.064,-h],[-w,-h+.064],[-w,h-.064],[-w+.064,h]].map(([x,y])=>[x,y-.32,z]);
 const glass=bezel(.396,.261,-.861);
 join(m,bezel(.49,.364,-.781),bezel(.49,.364,-.889),steel);
 join(m,bezel(.49,.364,-.889),bezel(.411,.284,-.898),navy);
 join(m,bezel(.411,.284,-.898),glass,black);
 // Build the graticule into the glass in short adjacent tiles. A single
 // transparent quad over a fan gets interleaved with the drum on Canvas.
 const xticks=[-.396,-.332],yticks=[-.261,-.197];
 for(let i=-3;i<=3;i++)xticks.push(i*.093-.002,i*.093+.002);
 for(let i=-2;i<=2;i++)yticks.push(i*.092-.002,i*.092+.002);
 xticks.push(.332,.396);yticks.push(.197,.261);
 for(let i=1;i<xticks.length;i++)for(let j=1;j<yticks.length;j++){
  const a=xticks[i-1],b=xticks[i],c=yticks[j-1],d=yticks[j],line=b-a<.01||d-c<.01;
  const corners=[[a,c],[a,d],[b,d],[b,c]].filter(([x,y])=>Math.abs(x)+Math.abs(y)<.594).map(([x,y])=>[x,y-.32,-.861]);
  cap(m,corners,line?'#15473f':'#041718',line?.24:.06,[0,-.32,0]);
 }
 for(const s of sides)for(const k of sides){
  const x=s*.424,y=k*.292-.32;
  rod([x,y,-.871],[x,y,-.908],.031,alloy,6);
  rod([x,y,-.907],[x,y,-.911],.014,black,6);
 }

 // The two sheathed leads run from one gland up to the left trunnion.
 slab(0,-1.439,-.847,.535,.635,.197,rail);
 slab(0,-1.439,-.957,.433,.544,.06,navy);
 slab(0,-1.535,-1.008,.284,.231,.08,black);
 for(const s of sides)for(const k of sides)rod([s*.177,k*.222-1.44,-.976],[s*.177,k*.222-1.44,-1.004],.027,alloy,6);
 rod([0,-1.314,-.976],[0,-1.314,-1.011],.074,black,12);
 rod([0,-1.314,-1.01],[0,-1.314,-1.037],.052,bulb,12,.95);
 rod([-.192,-1.59,-.895],[-.359,-1.59,-.895],.103,steel,10);
 for(const [k,z] of [-.29,-.054].entries()){
  slab(-.863,-.537,z,.16,.113,.187,black);
  rod([-.871,-.946,z],[-.871,-.526,z],.058,black);
  rod([-.871,-.971,z],[-.871,-.849,z],.076,steel);
  const route=t=>{
   const a=1-t,b=a*a*a,c=3*a*a*t,d=3*a*t*t,e=t*t*t;
   return [-.321*b-.844*c-1.04*d-.871*e,-1.59*b-(1.66+.28*k)*c-(2.48+.16*k)*d-.93*e,
    (-.917+.057*k)*b-1.19*c+z*(d+e)];
  };
  for(let i=0;i<3;i++){
   const strand=t=>{
    const angle=(t*11+i/3)*tau,p=route(t);
    const axis=V.unit(V.sub(route(t+.001),route(t-.001))),u=V.unit(V.cross(axis,[0,0,1]));
    return V.add(p,V.add(V.mul(u,.023*Math.cos(angle)),V.mul(V.cross(axis,u),.023*Math.sin(angle))));
   };
   pipe(72,strand,.023,[copper,brass,patina][i],5);
  }
 }

 // Stepped mast and copper aerial. The rear yoke physically joins
 // the hoop to its post without cutting across the visible arc.
 for(const [y,h,r,col] of [[.66,.11,.46,black],[.765,.051,.455,steel],[.816,.189,.16,navy],
  [.99,.068,.19,steel],[1.04,.211,.081,black],[1.23,.075,.158,steel],[1.302,.184,.126,rail],
  [1.48,.055,.138,alloy],[1.53,.487,.043,steel],[2.01,.24,.026,alloy],[2.218,.126,.065,rail],
  [2.34,.038,.057,copper]])collar(y,h,r,col);
 collar(2.377,.123,.04,bulb,12,1);
 for(let j=0;j<10;j++){
  const x=.379*Math.cos(j*tau/10),z=.379*Math.sin(j*tau/10);
  rod([x,.814,z],[x,.852,z],.036,rail,6);
 }
 for(const y of [.871,1.174,1.331,1.422,1.89,2.296])
  collar(y,.022,y<1?.167:y<1.23?.092:y<1.5?.133:y<2?.048:.071,patina);
 rod([0,1.378,0],[0,1.57,.93],.048,steel);
 const hoop=t=>[.93*Math.cos(tau*t),1.57,.93*Math.sin(tau*t)];
 pipe(60,hoop,.052,copper,10);
 for(const side of sides)for(const arc of [.18,.32]){
  const coil=t=>{
   const phase=tau*(side*arc+(t-.5)*.052),r=.93+.074*Math.cos(tau*6*t);
   return [r*Math.cos(phase),1.57+.074*Math.sin(tau*6*t),r*Math.sin(phase)];
  };
  pipe(48,coil,.016,brass);
 }
 for(const [s,y] of [[-1,2.32],[1,1.07]]){
  const start=[s*.829,.343,0],joint=[s*1.038,.693,0],tip=[s*1.193,y,0],end=[s*1.016,y+.147,0];
  rod(start,joint,.029,steel);
  rod(joint,tip,.014,alloy);
  rod(tip,end,.014,alloy);
  rod(end,V.add(end,[0,.025,0]),.027,steel);
 }
 rod([-.61,.529,.153],[-.61,.944,.153],.033,rail);
 rod([-.61,.934,.153],[-.61,1.051,.153],.071,steel);
 rod([-.61,1.05,.153],[-.61,1.155,.153],.047,bulb,10,1);
 return m;
}

function drawAssemblyBeacon(r,pos,basis,t,scanned=false){
 r.mesh('assembly beacon',()=>Landmarks.assemblyBeacon('body'),pos,1,basis);
 const at=(x,y,z)=>mountToWorld([x,y,z],pos,basis,1);
 const screen=at(0,-.32,-.87);
 if(!r.cam||V.dot(V.sub(r.cam.eye,screen),basis[2])<0){
  const trace='trace'+(Math.floor(t*24)%48);
  r.mesh('assembly '+trace,()=>Landmarks.assemblyBeacon(trace),screen,1,basis);
  if(scanned)r.mesh('assembly acquired',()=>Landmarks.assemblyBeacon('acquired'),at(0,-1.314,-1.038),1,basis);
  r.glow(at(0,-1.314,-1.044),scanned?'#70ffc6':'#ffac42',.27);
 }
 const pulse=.5+.5*Math.cos(t*Math.PI*2);
 r.glow(at(0,2.437,0),'#ffae3c',.29+.21*pulse**6);
 r.glow(at(-.61,1.1,.153),'#ffae3c',.23+.13*(1-pulse)**6);
}
