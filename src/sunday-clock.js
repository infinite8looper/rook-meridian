'use strict';

// Sunday, nine minutes past nine. The wall clock and call jewel are
// measured in the native plate. The clockwork carries on into Rook's reply.
const spireChimes=[1.58,3.37,5.16];
function spireClockPose(seconds,recording){
 const t=34+seconds,whole=Math.floor(t),phase=t-whole;
 // A light balance spring catches the seconds hand just past each detent.
 const beat=whole-(phase<.24?Math.exp(-30*phase)*Math.cos(37*phase):0);
 const a=Math.PI/30;
 let glow=0;
 for(const at of spireChimes){
  const age=recording-at;
  if(age>=0&&age<1.2)glow=(1-Math.exp(-age*42))*Math.exp(-Math.max(0,age-.49)*7);
 }
 return {hour:(45+9/12+t/720)*a,minute:(9+t/60)*a,second:beat*a,glow};
}

// Profile of a stamped hand about its shaft. Distances are pixels in the
// dial plane. The raised spine catches the side light as the hand turns.
const spireClockHands=[
 {key:'hour',z:5,width:7,outline:[[-4,24],[-6,6],[-4,-38],[-8,-59],[0,-95],[8,-59],[4,-38],[6,6],[4,24]]},
 {key:'minute',z:9,width:4,outline:[[-3,23],[-4,2],[-2,-78],[-5,-93],[0,-143],[5,-93],[2,-78],[4,2],[3,23]]},
 {key:'second',z:13,width:1.8,outline:[[-1.6,40],[-1.8,10],[-.85,-150],[.85,-150],[1.8,10],[1.6,40]]}
];
function drawSpireClock(g,pose){
 g.save();g.translate(1337.6,222);g.scale(1,1.047);
 const hands=spireClockHands.map(h=>{
  const angle=pose[h.key],c=Math.cos(angle),s=Math.sin(angle);
  const point=(x,y)=>[x*c-y*s,x*s+y*c];
  const pts=h.outline.map(([x,y])=>point(x,y));
  const shape=new Path2D();
  for(const p of pts)shape.lineTo(...p);
  shape.closePath();
  if(h.key==='second'){
   const [x,y]=point(0,33);
   shape.moveTo(x+6,y);shape.arc(x,y,6,0,2*Math.PI);
  }
  return {...h,point,c,s,shape};
 });
 // Project each casting onto the clock face away from the brass shade.
 for(const hand of hands){
  const {z,shape}=hand;
  g.save();g.translate(.72*z,.46*z);
  g.fillStyle='#270c0285';g.shadowColor='#180a02ad';g.shadowBlur=z*.43;
  g.fill(shape);g.restore();
 }
 for(const {shape,width:w,point,c,s,key} of hands){
  const red=key==='second';
  const steel=g.createLinearGradient(...point(-w,0),...point(w,0));
  const light=c+.48*s;
  steel.addColorStop(0,light>0?'#edbf7a':'#21100c');
  steel.addColorStop(.16,red?'#a6441b':'#4a3123');
  steel.addColorStop(.52,red?'#922e11':'#241813');
  steel.addColorStop(.57,red?'#5e1806':'#100e10');
  steel.addColorStop(1,light<0?'#da9b56':'#251204');
  g.fillStyle=steel;g.strokeStyle='#281007';g.lineWidth=.82;
  g.stroke(shape);g.fill(shape);
 }
 // The turned retaining stud sits above all three bearings.
 const pin=g.createRadialGradient(-4,-5,.4,0,0,10.8);
 for(const [at,col] of [[0,'#fffeea'],[.18,'#ffc468'],[.54,'#9f4d13'],[.7,'#521a05'],[.85,'#bf7633'],[1,'#39200a']])pin.addColorStop(at,col);
 g.fillStyle=pin;g.beginPath();g.arc(0,0,10.8,0,2*Math.PI);g.fill();
 g.restore();
}
function drawSpireSignal(g,glow){
 if(glow<.005)return;
 g.save();g.translate(675,280);g.globalCompositeOperation='lighter';g.globalAlpha=glow;
 // Light is strongest inside the glass. Brass edge and black receiver
 // pick up smaller reflections; the grille stays dark.
 function spill(x,y,rx,ry,stops){
  g.save();g.translate(x,y);g.scale(rx,ry);
  const light=g.createRadialGradient(0,0,0,0,0,1);
  for(const [at,col] of stops)light.addColorStop(at,col);
  g.fillStyle=light;g.fillRect(-1,-1,2,2);g.restore();
 }
 spill(0,0,109,104,[[0,'#fff39e'],[.15,'#ff8d20'],[.24,'#ef5708'],[.26,'#9f380461'],[.46,'#ef5c0535'],[1,'#ba340000']]);
 spill(111,-23,5,22,[[0,'#ff952795'],[1,'#b0460200']]);
 spill(90,3,8,13,[[0,'#ff982590'],[1,'#b0460200']]);
 g.restore();
}

function showSundayClock(key){
 const camera=backdrop.querySelector('.story-camera');
 if(!camera?.isConnected||!camera.getBoundingClientRect||!globalThis.requestAnimationFrame)return;
 camera.dataset.cue=key;
 if(camera.dataset.inspect)return;
 camera.dataset.inspect='sunday';
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
 if(!g)return;
 canvas.className='cedar-inspection';canvas.setAttribute('aria-hidden','true');
 camera.appendChild(canvas);
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const [actor,line]=kesselTalk.time,voice=VoiceBank.key(line,actor);
 let elapsed=0,recording=0,previous,played=0,drawn='';
 function frame(now){
  if(!camera.isConnected||storyBackdrop!=='spire-sunday')return;
  const dt=previous==null||document.hidden?0:Math.min(.25,(now-previous)*.001);
  previous=now;elapsed+=dt;
  if(camera.dataset.cue==='time'){
   recording=AudioDeck.recordedTime(voice)??recording+dt;
   while(played<spireChimes.length&&recording>=spireChimes[played]){
    if(recording-spireChimes[played]<.22)sound('spire-call',{pan:-.18});
    played++;
   }
  }else recording=-1;
  const w=camera.clientWidth,h=camera.clientHeight,dpr=Math.min(3,devicePixelRatio||1,2560/w);
  const cols=Math.round(w*dpr),rows=Math.round(h*dpr);
  const pose=spireClockPose(reduced ? .5 : elapsed,reduced?-1:recording);
  const state=[cols,rows,pose.second,Math.round(pose.glow*128)].join();
  if(cols&&rows&&state!==drawn){
   drawn=state;
   if(cols!==canvas.width||rows!==canvas.height){canvas.width=cols;canvas.height=rows}
   const scale=Math.min(cols/1672,rows/941);
   g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cols,rows);
   g.setTransform(scale,0,0,scale,(cols-1672*scale)/2,(rows-941*scale)/2);
   drawSpireClock(g,pose);drawSpireSignal(g,pose.glow);
   canvas.dataset.call=pose.glow>.1?String(played):'off';
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
