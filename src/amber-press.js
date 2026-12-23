'use strict';
// The plate and bearings are measured in the 1672 × 941 overhead study.
// Use linear paper travel for both the sheet and the rotating machinery.
function proofTravel(time){
 const t=clamp((time-.12)/1.45,0,1);
 return t-Math.sin(2*Math.PI*t)/(2*Math.PI);
}
function turnProofPress(g,travel){
 g.clearRect(0,0,1672,198);
 // Orthographic view along Z. Each tooth is a pair of planes bounded
 // by two axial edges. Only the near half of each wheel is visible.
 function band(x,width,y,r,a,b,light){
  const top=y+r*Math.sin(a),bottom=y+r*Math.sin(b);
  if(bottom<=top)return;
  g.fillStyle=light;g.fillRect(x,top,width,bottom-top+.5);
 }
 const tau=2*Math.PI;
 for(const x of [384,1279]){
  g.save();g.beginPath();g.rect(x,50,24,130);g.clip();
  const step=tau/30;
  for(let i=0;i<30;i++){
   const a=i*step+travel/66,b=a+step*.64;
   if(Math.cos(a+step*.3)<=0)continue;
   const sheen=Math.pow(Math.max(0,Math.cos(a+.46)),9);
   const edge=90+139*sheen;
   band(x,24,116,65,a,b,'rgb('+edge+','+(edge*.61)+','+(edge*.3)+')');
   band(x,24,116,65,a,a+.025,'rgba(255,217,141,'+(.36+.55*sheen)+')');
   band(x,24,116,65,b-.055,b,'#492815');
   band(x,24,116,65,b,a+step,'#22150d');
  }
  g.restore();
 }
 // A worn steel drum, seen through the gap above the guard. Surface
 // marks rotate with its circumference while the lamp stays put.
 g.save();g.beginPath();g.rect(510,48,668,39);g.clip();
 const shine=g.createLinearGradient(510,0,1178,0);
 shine.addColorStop(0,'#96532f');shine.addColorStop(.16,'#382e32');
 shine.addColorStop(.68,'#625761');shine.addColorStop(.93,'#778295');shine.addColorStop(1,'#302531');
 g.fillStyle=shine;g.fillRect(510,48,668,39);
 for(let i=0;i<384;i++){
  const a=tau*i/384+travel/66;
  if(Math.cos(a)<0)continue;
  const bright=Math.pow(Math.max(0,Math.cos(a+.6)),40);
  band(510,668,107,66,a,a+tau/384,'rgba(250,221,194,'+(.25*bright+.07*Math.sin(i*47)**2)+')');
 }
 const rand=seeded('Amber Rest · proof cylinder');
 for(let i=0;i<420;i++){
  const x=510+rand()*668,a=tau*rand()+travel/66,len=.08+rand()*.46,width=.5+rand()*1.6;
  g.fillStyle=i%3?'#08021024':'#f2d8c143';
  if(Math.cos(a)<0)continue;
  g.fillRect(x,107+66*Math.sin(a),width,66*(Math.sin(a+len)-Math.sin(a)));
 }
 g.restore();
}
function feedAmberProof(s,dt){
 if(s.done)return;
 const image=Art.image('art/amber-press.webp');
 if(!image&&!Art.faults.has('art/amber-press.webp')&&s.t<1){s.t+=dt;return}
 if(!s.ready){s.ready=true;s.t=0}
 s.t+=dt;
 const next=s.still?1:proofTravel(s.t);
 if(s.progress===next)return;
 const travel=next*696;
 s.sheet.style.transform='translateY('+((next-1)*100)+'%)';
 if(s.g)turnProofPress(s.g,travel);
 if(!s.still&&s.progress!=null){
  if(s.progress===0&&next>0)AudioDeck.cue('proof-feed',-.12);
  if(Math.floor(next*6)>Math.floor(s.progress*6))AudioDeck.cue('ratchet',.18);
  if(next===1)AudioDeck.cue('lamp-switch',.18);
 }
 s.progress=next;s.done=next===1;
}
function startAmberProof(){
 const el=ui.querySelector('.press-bed'),canvas=el?.querySelector?.('canvas');
 if(!canvas?.getContext)return;
 const sheet=el.querySelector('.press-paper');
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||
  globalThis.matchMedia?.('(forced-colors: active)').matches;
 portMotion={el,art:'amber-press',t:0,still,sheet,g:canvas.getContext('2d'),drawRoom:feedAmberProof};
 if(!still)sheet.style.transform='translateY(-100%)';
 feedAmberProof(portMotion,0);
}
