'use strict';

// The maintenance camera is bolted to the column opposite the drive.
// Local units follow pixels on the 1672 × 941 optical plate. Z points
// into the machine, with the shaft face at z=0. See cobalt-pump.json.
const pumpPlate='art/cobalt-pump.webp';
function outerPumpMotion(t){
 const step=(start,duration)=>smoothStep(clamp((t-start)/duration,0,1));
 // The hand drive advances two teeth on each knock. The spring lifts
 // the dog clear before the contactor can put load on the shaft.
 const hand=(step(0,.39)+step(.86,.37))/12;
 const lift=step(1.58,.22);
 // Integrate angular velocity analytically so frame drops never change
 // the wheel phase. The motor sags slightly as the column fills.
 const x=Math.max(0,t-2.18),a=Math.min(2.22,x),wet=clamp(t-6,0,.6);
 const turns=hand+2*a*a/2.22+4*(x-a)-wet*wet/6-.2*Math.max(0,t-6.6);
 const speed=4*a/2.22-wet/3;
 const pressure=Math.max(0,Math.round(285*clamp((t-2.4)/4.5,0,1)**2+(t>3?(t<6?9:3)*Math.sin(t*13):0)));
 // Move the spring follower over two tooth crests per stroke. It parks
 // between teeth until the operator draws it back on the third knock.
 const pulse=Math.sin(Math.PI*24*hand)**2;
 return {turns,speed,pressure,lift,
  dog:lift*.88+.12*pulse,travel:11*pulse,
  needle:(-130+260*pressure/320)*Math.PI/180};
}

function buildOuterPump(part,{mesh,quad,cap,join,tube,shade,grow}){
 const m=mesh(),tau=Math.PI*2,rnd=grow(37415);
 const bronze='#a9713c',gold='#e0ae6c',edge='#dcc4a7',blue='#345256',iron='#413836',black='#181615';
 // Turned profiles. The stepped lips and the taper on each boss have
 // actual depth, including the inner face exposed between spokes.
 const polar=(r,a,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
 function rim(profile,n=96){
  for(let i=0;i<n;i++)for(let j=1;j<profile.length;j++){
   const [r,z]=profile[j-1],[R,Z,col]=profile[j],a=tau*i/n,b=tau*(i+1)/n;
   quad(m,polar(r,a,z),polar(r,b,z),polar(R,b,Z),polar(R,a,Z),shade(col,.92+.13*rnd()));
  }
 }
 function hub(x,y,z,r,depth,color,n=24){
  tube(m,[x,y,z],[x,y,z-depth+1],r,r,color,n);
  tube(m,[x,y,z-depth+1],[x,y,z-depth],r,r*.88,shade(color,1.16),n);
 }
 // Extrude a polygon with a chamfer on the visible face. All outlines
 // are convex. A separate shadowed fillet seats the part on its flange.
 function plate(path,z,depth,bevel,col){
  const center=path.reduce(([x,y],[a,b])=>[x+a/path.length,y+b/path.length],[0,0]);
  const ring=(height,shrink)=>path.map(([x,y])=>[x+(center[0]-x)*shrink,y+(center[1]-y)*shrink,height]);
  const back=ring(z,0),lip=ring(z-depth+bevel,0),face=ring(z-depth,bevel/depth*.38);
  join(m,back,lip,shade(col,.54));join(m,lip,face,shade(col,1.28));cap(m,face,col,0,[...center,z]);
 }
 if(part==='wheel'){
  rim([[142,18],[142,-6,iron],[147,-12,bronze],[151,-13,edge],[167,-13,blue],[171,-11,gold],[173,-8,iron],[173,16,iron]]);
  rim([[152,-13],[153,-14,bronze],[155,-14,gold],[156,-13,bronze]]);
  for(let i=0;i<24;i++){
   const a=(i+.5)*tau/24;
   const pts=(...rows)=>rows.map(([r,dt])=>polar(r,a+dt,0).slice(0,2));
   plate(pts([171,-.106],[187,-.058],[187,.036],[171,.086]),12,20,3,iron);
   if(i%2===0){
    const [x,y]=polar(163,a,0);hub(x,y,-13,4,2.5,black,12);hub(x,y,-15.5,3.5,2.5,i?edge:gold,6);
   }
   if(i%8)continue;
   plate(pts([38,-.37],[146,.08],[146,.29],[43,.56]),11,22,5,blue);
   plate(pts([47,-.06],[144,.16],[144,.216],[47,.32]),-10.8,6,2,bronze);
   const [cx,cy]=polar(126,a+.16,0);
   hub(cx,cy,-16.8,7,2,iron);hub(cx,cy,-18.8,5.2,3.5,edge,6);
   if(!i)plate(pts([90,.019],[103,.062],[103,.346],[90,.376]),-17,1,.25,'#b94419');
  }
  hub(0,0,21,54,37,iron,64);
  rim([[31,-16],[34,-20,bronze],[47,-20,blue],[51,-18,gold],[54,-15,bronze]],64);
  for(let i=0;i<8;i++){
   const [x,y]=polar(41,tau*i/8,0);
   hub(x,y,-20,5,2.4,iron,16);hub(x,y,-22,4.3,3.8,edge,6);
  }
  hub(0,0,-16,32,8,bronze,48);hub(0,0,-24,23,8,iron,32);
  hub(0,0,-32,18,6,edge,6);hub(0,0,-38,9,3,bronze,24);
  plate([[-6,-1.6],[6,-1.6],[6,1.6],[-6,1.6]],-41,1.3,.25,black);
 }else if(part==='dog'){
  plate([[-23,-20],[-9,-26],[57,-17],[66,-1],[17,16],[-20,13]],-9,20,3,iron);
  plate([[2,-17],[48,-13],[55,-4],[6,8]],-29,3,1,bronze);
  // The engaging end reaches into the teeth behind the front cover.
  plate([[55,-17],[66,-1],[57,2],[47,-8]],5,22,2,bronze);
  hub(37,-7,-32,5,4,edge,8);
 }else if(part==='pivot'){
  hub(0,0,-27,22,5,bronze,32);hub(0,0,-32,15,7,iron,24);
  hub(0,0,-39,11,9,edge,6);hub(0,0,-48,6,2,bronze);
 }else if(part==='needle'){
  plate([[-6,-21],[-1,100],[1,100],[6,-21]],0,3,.6,'#211818');
  hub(0,-20,-3,7,3,bronze);hub(0,0,-3,12,4,iron);hub(0,0,-7,8,4,gold);hub(0,0,-11,4,2,black,12);
 }else throw Error('Unknown outer pump part '+part);
 m.surfaceAtlas=pumpPlate;
 return m;
}

// Keep the display on its own optical axis when the pilot turns the
// notebook model. Borrow the existing transparent equipment canvas.
function openPumpCamera(s){
 const feed=$('#pump-feed');
 if(!feed?.showModal||s.feed===feed)return;
 if(s.feed)closePumpCamera(s);
 s.feed=feed;
 feed.showModal();
 feed.oncancel=e=>{e.preventDefault();disconnectPump(s)};
 feed.onkeydown=e=>{
  if(e.code==='Escape'){e.preventDefault();disconnectPump(s)}
  e.stopPropagation();
 };
 feed.querySelector('button').onclick=()=>disconnectPump(s);
 s.returnTo=modelCanvas?.parentElement;
 attachModelCanvas(feed.querySelector('.pump-optics'));
 s.glass=feed.querySelector('.pump-glass').getContext('2d');
 if(modelRenderer.cache.size>8)modelRenderer.clearMeshes();
 drawPumpCamera(s,outerPumpMotion(s.elapsed));
}
function closePumpCamera(s){
 AudioDeck.stopPump?.();
 if(!s.feed)return;
 if(s.feed.contains(modelCanvas)){
  if(s.returnTo?.isConnected)s.returnTo.prepend(modelCanvas);
  else modelCanvas.remove();
 }
 s.feed.close();delete s.feed;delete s.returnTo;delete s.glass;
}
function disconnectPump(s){
 if(s!==pumpMonitor)return;
 closePumpCamera(s);pumpMonitor=null;
 if(s.entry)$('#pump-archive').innerHTML=button('Play pump room recording','pumpplay','act');
 else if(atPumpDesk())stationPage('dispatch');
}

function drawPumpCamera(s,state){
 if(!s.feed)return;
 const t=s.elapsed,r=modelRenderer,cam=lookAt([0,0,-78],[0,0,0],2*Math.atan(4.705/78));
 r.begin(cam,null,'#131417',prefs.quality,null,{directional:true,pos:[-1,1,-.9]});
 const put=(part,x,y,angle=0)=>r.mesh('Cobalt pump '+part,()=>Landmarks.outerPump(part),
  [(x-836)*.01,(470.5-y)*.01,0],.01,V.basis(0,0,angle),45);
 put('wheel',483,494,-2*Math.PI*state.turns);
 put('dog',237-state.travel,490,-state.dog);put('pivot',237,490);put('needle',1312,197,-state.needle);
 r.finish(true);
 // End the shot on the afterglow of the two work lamps.
 s.feed.style.setProperty('--lamp',1-.82*smoothStep(clamp((t-9.37)/.4,0,1)));
 drawPumpFluid(s.glass,t);
}

function drawPumpFluid(g,t){
 // A fixed lens with three depth planes. The bleed nozzle is 68
 // pixels above the rim. Follow individual packets in free fall and
 // occlude their lower ends behind the near lip of the catch basin.
 const tau=2*Math.PI;
 g.clearRect(0,0,1672,941);
 g.save();
 g.translate(1312,197);
 g.fillStyle='#57371f';g.textAlign='center';g.textBaseline='middle';g.font='bold 17px Georgia,serif';
 for(let i=0;i<5;i++){
  const a=(i-2)*65*Math.PI/180;
  g.fillText(String(80*i),69*Math.sin(a),-69*Math.cos(a));
 }
 g.font='bold 16px monospace';g.fillText('kPa',0,52);g.restore();
 // Reflection of the live contactor in the upper two pilot lamps.
 for(const x of [220,1590]){
  const power=.12+.43*clamp((t-2.1)*23,0,1)-.24*clamp(1-Math.abs(t-2.22)*15,0,1);
  const glow=g.createRadialGradient(x,135,8,x,135,173);
  glow.addColorStop(0,'rgba(255,194,98,'+power+')');glow.addColorStop(1,'rgba(255,167,51,0)');
  g.fillStyle=glow;g.fillRect(x-173,-38,346,346);
 }
 if(t<4.4)return;
 const flow=clamp((t-5.88)/.18,0,1);
 const spurts=[4.4,4.65,5.09,5.57];
 const grit=i=>Math.sin(i*12.244+.2)*.5+.5;
 // Back-lit vapor blooms around each puff, then clears the pipe.
 for(const [i,start] of spurts.entries()){
  const u=t-start;if(u<0||u>1.1)continue;
  for(let k=0;k<7;k++){
   const x=1360+Math.cos(i*12+k*15)*u*141,y=631+Math.min(67,u*346)-u*u*(68+grit(k)*65);
   const radius=14+u*(46+grit(k)*63);
   const mist=g.createRadialGradient(x,y,0,x,y,radius);
   mist.addColorStop(0,'rgba(210,223,228,'+(.18*(1-u/1.1)**2)+')');mist.addColorStop(1,'rgba(172,202,221,0)');
   g.fillStyle=mist;g.fillRect(x-radius,y-radius,2*radius,2*radius);
  }
 }
 g.save();g.beginPath();g.rect(1192,610,346,89);g.clip();
 if(flow>0){
  // Water exits toward the lens, accelerates and narrows as it drops.
  const h=Math.min(72,(t-5.88)*601),w=(15+Math.sin(t*27)*1.1)*flow;
  const water=g.createLinearGradient(1361-w,0,1361+w,0);
  for(const [u,c] of [[0,'#ede5cc'],[.12,'#426071'],[.36,'#a6c3c8'],[.51,'#2a4246'],[.81,'#607780'],[1,'#ffebc4']])water.addColorStop(u,c);
  g.fillStyle=water;g.globalAlpha=.86;g.beginPath();
  g.moveTo(1361-w,629);g.quadraticCurveTo(1361,616,1361+w,629);
  for(let j=0;j<=20;j++){
   const u=j/20,x=1361+1.6*Math.sin(t*29-u*5)+w*(1-u*.2);
   g.lineTo(x,629+h*u);
  }
  for(let j=20;j>=0;j--){
   const u=j/20,x=1361+1.3*Math.sin(t*25-u*5)-w*(1-u*.2);
   g.lineTo(x,629+h*u);
  }
  g.fill();
  for(let i=0;i<27;i++){
   const u=(t*(7+grit(i))+grit(i*12))%1;
   if(70*u>h)continue;
   const x=1361+(grit(i*53)-.5)*w*1.7+2*Math.sin(t*23+i+u*6);
   g.fillStyle=i%3?'#ffefdb':'#102221';g.globalAlpha=.25+.55*grit(i);
   g.fillRect(x,629+u*70,1.4,3+u*13);
  }
 }
 for(let i=0;i<84;i++){
  const age=(t+grit(i*26+12)*.49)%.49;
  const release=t-age;
  if(release<6&&!spurts.some(s=>release>=s+.08&&release<s+.14))continue;
  const speed=50+grit(i*4)*310,angle=i*2.4;
  const depth=age*speed*Math.sin(angle);
  const x=1361+age*speed*Math.cos(angle),y=699-(53+grit(i)*308)*age+918*age*age+depth*.15;
  if(y>700)continue;
  g.globalAlpha=.45+grit(i*18)*.51;g.fillStyle=i%4?'#e0f3ff':'#ffd2a6';g.beginPath();
  g.ellipse(x,y,1.8+grit(i)*2,.8+grit(i),Math.atan2(1836*age-225,Math.cos(angle)*speed),0,tau);g.fill();
 }
 g.restore();
}
