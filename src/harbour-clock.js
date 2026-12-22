'use strict';
// Receiver's master clock. Metres, dial facing -Z. The two banks of
// confirmation lamps correspond to the two files of fourteen ships.
function buildHarbourClock(part,{mesh,tube,box,tri,quad,join,cap,shade,grow}){
 const m=mesh(),tau=Math.PI*2,rand=grow(79333);
 const cobalt='#20344b',iron='#101826',blue='#42526a',cut='#66788b',brass='#b97738',
  gold='#e9b065',black='#101219',rim='#77432e',glass='#175052',snow='#ffe6b4';
 const rod=(a,b,r,col,n=8,e=0)=>tube(m,a,b,r,r,col,n,e);
 const disc=(x,y,z,r,h,col,n=12,e=0)=>rod([x,y,z],[x,y,z-h],r,col,n,e);
 const face=(x,y,z,w,h,d,col,e=0)=>box(m,[x,y,z],[w,h,d],col,e);
 const point=(a,r,z,u=0)=>[Math.sin(a)*r+Math.cos(a)*u,Math.cos(a)*r-Math.sin(a)*u,z];
 function fin(a,r,w,z,h){
  const k=Math.min(.085,w*.34,h*.27);
  return [[-w+k,h],[w-k,h],[w,h-k],[w,-h+k],[w-k,-h],[-w+k,-h],[-w,-h+k],[-w,h-k]].map(([x,y])=>point(a,r,z+y,x));
 }
 function slab(a,r,R,w,W,z,h,col){
  const A=fin(a,r,w,z,h),B=fin(a,R,W,z,h),mid=point(a,(r+R)*.5,z);
  join(m,A,B,col);cap(m,A,col,0,mid);cap(m,B,col,0,mid);
 }
 if(part==='dial'){
  // The instrument is enamel. The hull's panel tiling stops at the bezel.
  disc(0,0,-1.436,2.239,.004,'#090e18',80);
  for(let i=0;i<60;i++){
   const a=tau*i/60,big=i%5===0;
   rod(point(a,big?1.85:1.965,-1.477),point(a,2.117,-1.477),big?.035:.012,big?'#45fffa':snow,6,big?.87:.35);
  }
  return m;
 }
 if(part==='lamps'){
  for(const s of [-1,1])for(let i=0;i<14;i++){
   const x=(i-6.5)*.214,y=-2.65+s*.186;
   disc(x,y,-1.773,.074,.039,'#00e494',10,.55);
   disc(x-.013,y+.012,-1.815,.03,.004,'#d4ffea',8,1);
  }
  return m;
 }
 if(part==='trace'||part==='readout'){
  // Black phosphor glass. Time increases to the right, with a calibrated
  // gap of four divisions on either side of zero. Each division is 7.5 s.
  const y=-2.94,trace=(a,b,c,d,w,col,energy,z)=>rod([a,y+b,z],[c,y+d,z],w,col,5,energy);

  for(let i=-12;i<=12;i++)trace(i*.17,-.45,i*.17,.45,.005,'#1f5c5c',.22,-1.852);
  for(let i=-2;i<=2;i++)trace(-2.06,i*.17,2.06,i*.17,.005,'#1f5c5c',.22,-1.852);
  for(const side of [-1,1])trace(.68*side,-.36,.68*side,.36,.016,'#ffae24',1,-1.882);
  const sample=x=>{
   if(Math.abs(x)<=.68)return 0;
   const t=(Math.abs(x)-.68)/1.36;
   return Math.sin(Math.PI*t)*(.18*Math.sin(86*x)+.08*Math.cos(47*x)+.075*Math.sin(123*x+.48));
  };
  for(let i=-108;i<108;i++){
   const a=i*2.04/108,b=(i+1)*2.04/108;
   trace(a,sample(a),b,sample(b),.011,'#31fff2',1,-1.875);
  }
  if(part==='readout'){
   for(const s of [-1,1])for(let j=0;j<4;j++)
    face(s*(1.54+j*.131),y-.395,-1.863,.08,.03,.03,'#74ffc3',.98);
  }
  return m;
 }
 if(part!=='body'&&part!=='recorder'){
  const sweep=part==='sweep',hour=part==='hour',l=sweep?1.94:hour?1.17:1.78;
  const w=sweep?.017:hour?.095:.072;
  slab(0,-.14,l-.11,w,w*.9,0,.017,sweep?'#ff8f11':snow);
  slab(0,l-.11,l,w*.9,.009,0,.017,sweep?'#ffb949':snow);
  if(sweep)face(0,.86,-.018,.021,2,.005,'#ff9f1d',.85);
  else face(0,l*.5,-.019,.055,l-.35,.008,'#ffe9a6',.18);
  return m;
 }
 // Layered pressure shell, four opposed outriggers and radiator seams.
 for(const [z,r,h,c] of [[1.62,1.98,.48,iron],[1.18,2.45,.31,blue],[.9,2.8,1.76,cobalt],
   [.8,2.86,.13,cut],[-.37,2.86,.18,blue],[-.86,2.75,.2,iron],[-1.04,2.63,.17,blue],
   [-1.19,2.5,.16,brass],[-1.31,2.39,.08,gold],[-1.36,2.31,.055,rim],[-1.401,2.24,.035,black]])
  disc(0,0,z,r,h,c,80);
 for(let i=0;i<4;i++){
  const a=i*tau/4;
  slab(a,2.32,3.12,.98,.81,0,.82,iron);
  slab(a,2.5,3.23,.87,.76,0,.87,blue);
  slab(a,3.08,4.96,.71,.23,0,.56,cobalt);
  slab(a,3.2,4.89,.68,.2,-.57,.05,blue);
  slab(a,3.4,3.54,.61,.58,-.633,.014,brass);
  slab(a,3.62,3.68,.55,.53,-.633,.014,brass);
  slab(a,4.88,5.03,.24,.19,0,.51,cut);
  slab(a,3.08,3.2,.77,.78,0,.72,cut);
  for(const s of [-1,1]){
   rod(point(a,3.13,-.59,.69*s),point(a,4.9,-.59,.202*s),.044,cut,6);
   rod(point(a,3.84,-.602,.405*s),point(a,4.52,-.602,.23*s),.046,'#ff990c',8,1);
   for(let k=0;k<4;k++){
    const [x,y]=point(a,2.7+k*.123,0,s*.652);
    disc(x,y,-.866,.045,.062,iron,6);
   }
  }
 }
 // Service conduits around the shoulders, complete with elbow clamps.
 for(const s of [-1,1]){
  const arc=i=>point(s*(.13+i*.031),2.948,.01);
  for(let i=0;i<89;i++){
   rod(arc(i),arc(i+1),.088,i%10<2?cut:brass,8);
   if(i%10===0)rod(arc(i),arc(i+2),.14,iron);
  }
  for(const t of [-1,1]){
   const a=s*(t>0?.78:2.36);
   slab(a,2.47,3.08,.26,.206,0,.46,blue);
   rod(point(a,2.78,-.48),point(a,2.82,-.49),.109,brass);
  }
 }
 for(let i=0;i<60;i++){
  const a=tau*i/60,big=i%5===0;
  if(big||i%5===2){
   const [x,y]=point(a,2.425,0);
   disc(x,y,-1.35,.081,.062,rim);
   disc(x,y,-1.404,.056,.021,gold,8);
   rod([x-.034,y-.023,-1.427],[x+.034,y+.023,-1.427],.009,black,5);
  }
  for(let j=0;j<4;j++){
   const start=a+rand()*.044,r=2.322+rand()*.154;
   rod(point(start,r,-1.39),point(start+.009+rand()*.017,r,-1.39),.008,shade(brass,.54+rand()),4);
  }
 }
 disc(0,0,-1.435,.21,.36,rim,32);
 disc(0,0,-1.78,.165,.064,gold,32);
 disc(0,0,-1.839,.111,.03,brass,16);
 disc(0,0,-1.867,.064,.023,rim,6);
 // Counter housings and individual ferrules. Lamp glass is a separate
 // layer so an unverified approach cannot display a completed count.
 if(part==='recorder'){
  // Chamfered cast-metal instrument case, separate from the chronometer.
  const bezel=(w,h,z,d,col)=>{
   const loop=depth=>[[-w,-h+.15],[-w,h-.15],[-w+.18,h],[w-.18,h],[w,h-.15],[w,-h+.15],[w-.18,-h],[-w+.18,-h]].map(([x,y])=>[x,y-2.94,depth]);
   const a=loop(z),b=loop(z+d),mid=[0,-2.94,z+d*.5];
   join(m,a,b,col);cap(m,a,col,0,mid);cap(m,b,col,0,mid);
  };
  bezel(2.55,.82,-1.43,1.98,cobalt);
  bezel(2.46,.77,-1.52,.11,blue);
  bezel(2.35,.712,-1.625,.118,iron);
  bezel(2.31,.689,-1.726,.13,brass);
  bezel(2.18,.57,-1.805,.096,black);
  // Submit the glass with the case. In Canvas the far side of the trace
  // would otherwise sort behind the near half of this broad pane.
  face(0,-2.94,-1.82,4.27,1.023,.032,'#061720');
  for(const s of [-1,1]){
   for(const v of [-1,1]){
    const x=s*2.146,y=-2.94+v*.554;
    disc(x,y,-1.73,.108,.093,rim,12);
    disc(x,y,-1.822,.074,.026,gold,8);
    rod([x-.038,y-.023,-1.849],[x+.038,y+.023,-1.849],.013,black);
   }
   for(let k=0;k<8;k++)disc((k-3.5)*.51,-2.94+s*.635,-1.727,.029,.023,iron,6);
   for(const x of [3.76,4.01]){
    const stripe=(u,v)=>[s*(x+u-.137*v),v,-.633];
    quad(m,stripe(0,-.38),stripe(.139,-.38),stripe(.139,.38),stripe(0,.38),'#ffb623',.23,[x*s,0,0]);
   }
   for(let i=0;i<18;i++){
    const x=s*(.17+rand()*1.94),y=-2.94+(i%2?1:-1)*(.6+rand()*.053);
    rod([x,y,-1.729],[x+.053,y,-1.729],.006,shade(gold,.4+rand()),4);
   }
  }
 }else{
  for(const [w,h,z,d,c] of [[4.06,1.17,-.88,1.14,cobalt],[3.72,1.09,-1.46,.24,cut],
   [3.5,.97,-1.55,.16,brass],[3.43,.89,-1.628,.066,black]])face(0,-2.65,z,w,h,d,c);
  for(const s of [-1,1]){
   for(let i=0;i<14;i++){
    const x=(i-6.5)*.214,y=-2.65+s*.186;
    disc(x,y,-1.66,.101,.087,brass,12);
    disc(x,y,-1.746,.079,.031,glass,12);
   }
   for(const t of [-1,1])disc(s*1.614,-2.65+t*.34,-1.664,.039,.048,cut,6);
  }
 }
 rod([2.56,1,0],[2.56,2.96,0],.131,brass,12);
 rod([2.56,2.86,0],[2.56,3.48,0],.066,cut);
 rod([2.56,3.42,0],[2.56,3.66,0],.056,'#ff9511',8,1);
 for(const y of [1.36,1.66,2.04,2.45,2.88])rod([2.56,y,0],[2.56,y+.06,0],.168,rim,12);
 return m;
}

function drawApproachClock(r,pos,basis,t,copied,scale=1){
 drawHarbourClock(r,pos,basis,t,copied,true,scale);
}
function drawHarbourClock(r,pos,basis,t,certified=false,recorder=false,scale=1){
 const at=local=>mountToWorld(local,pos,basis,scale);
 const draw=(part,z,axes=basis)=>r.mesh('harbour-clock-'+part,()=>Landmarks.harbourClock(part),at([0,0,z]),scale,axes);
 draw(recorder?'recorder':'body',0);
 r.mesh('harbour-clock-dial',()=>Landmarks.harbourClock('dial'),pos,scale,basis,7,'#ffffff',null,null,null,at([0,0,-1.44]));
 // Roll within the dial plane. All pivots are coaxial with the fixed hub.
 const time=10*3600+10*60+36+t;
 for(const [part,period,z] of [['hour',43200,-1.545],['minute',3600,-1.63],['sweep',60,-1.713]]){
  const axes=V.basis(0,0,-time*Math.PI*2/period).map(a=>mountToWorld(a,[0,0,0],basis,1));
  draw(part,z,axes);
 }
 if(recorder){
  const part=certified?'readout':'trace';
  r.mesh('harbour-clock-'+part,()=>Landmarks.harbourClock(part),pos,scale,basis,7,'#ffffff',null,null,null,at([0,-2.94,-1.86]));
  // The phosphor read head moves continuously, even over missing audio.
  const x=4.08*((t*.24)%1-.5);
  r.glow(at([x,-2.94,-1.92]),'#55e8db',.16*scale);
  for(const s of [-1,1])r.glow(at([s*.68,-2.94,-1.89]),'#ffad36',.09*scale);
 }else if(certified){
  r.mesh('harbour-clock-lamps',()=>Landmarks.harbourClock('lamps'),pos,1,basis,7,'#ffffff',null,null,null,at([0,-2.65,-1.82]));
  for(const x of [-1.391,1.391])r.glow(at([x,-2.46,-1.82]),'#56ffc1',.17);
 }
 r.glow(at([2.56,3.62,0]),'#ffa545',scale*(.35+.16*Math.cos(4*t)));
 for(const s of [-1,1])r.glow(at([4.2*s,-.36,-.65]),'#ff9838',.49*scale);
}
