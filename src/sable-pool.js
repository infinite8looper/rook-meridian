'use strict';

// The counter, lamps and pool are registered in the same 1672 x 941
// coordinates. The water layer adds reflections and the training line. The ladder,
// reel, tile edges and rope never move with the wave field.
const tankLamps=[[1175,597],[1267,600],[1362,603]];
function openSablePool(previous){
 if(!backdrop.isConnected||typeof Path2D==='undefined')return;
 const el=document.createElement('div');
 el.className='story-camera sable-pool';
 el.style.backgroundImage='url("'+Art.url('art/sable-pool.webp')+'")';
 backdrop.style.backgroundImage='linear-gradient(#041019aa,#041019bb),'+el.style.backgroundImage;
 el.setAttribute('aria-hidden','true');
 const tank=document.createElement('canvas');
 tank.width=1000;tank.height=200;el.appendChild(tank);
 const lamps=tankLamps.map(([x,y],i)=>{
  const bulb=document.createElement('i');
  bulb.style.cssText='left:'+x+'px;top:'+y+'px;--n:'+i;
  el.appendChild(bulb);return bulb;
 });
 backdrop.appendChild(el);
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const g=tank.getContext('2d');
 const state={el,g,lamps,still,window:ui.querySelector('.tank-window'),t:previous?.t||0,frame:-1,drawRoom:drawSablePool};
 // A correct pull rebuilds the card. Carry the moving end of the line
 // across that redraw, but never persist animation state on the pilot.
 state.float=previous?.float;
 // Trace the inside edge of the coping. The four ladder uprights
 // and both handrails stand in front of the reflected work lights.
 const outline=new Path2D('M693 453 L1450 404 L1672 406 L1672 516 L1490 579 L1441 549 L1240 544 L694 466 Z');
 state.rails=[
  'M1552 565 L1553 473 L1569 430 Q1582 403 1609 419 Q1624 425 1624 447 L1623 558',
  'M1590 555 L1591 470 L1606 428 Q1618 398 1642 415 Q1655 422 1655 441 L1654 548'
 ].map(path=>new Path2D(path));
 g.translate(-672,-394);g.clip(outline);portMotion=state;
 drawSablePool(state,0);
}
function drawSablePool(s,dt){
 const host=s.window?.clientWidth?s.window:backdrop;
 const w=host.clientWidth,h=host.clientHeight;
 if(w!==s.w||h!==s.h||s.el.parentNode!==host){
  if(s.el.parentNode!==host)host.appendChild(s.el);
  // On a phone the dialogue covers the counter. Reframe the same
  // moving instrument in the card, centred on the winding gear.
  const inset=host===s.window,scale=inset?w/620:Math.max(w/1672,h/941);
  const x=inset?w*.5-1230*scale:(w-scale*1672)*.76;
  const y=inset?h*.5-529*scale:(h-scale*941)*.5;
  s.el.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
  s.w=w;s.h=h;
 }
 const school=p.swimSchool;
 const desk=swimDesk(),active=desk==='line'&&!residentVisit()?.selected;
 const count=active?swimSignals(school)[school.stroke]+2:0;
 const step=active?school.stroke:desk==='finish'&&!residentVisit()?.selected?6:null;
 if(step==null)s.float=null;
 else if(s.float?.step!==step||s.float.retry!==!!school.retry){
  const from=s.float&&!s.still?tankStroke(s.float,s.t):step;
  s.float={step,from,start:s.t,retry:!!school.retry,move:swimSignals(school)[step-1]||0};
 }
 if(s.stroke!==(active?school.stroke:-1)){
  s.stroke=active?school.stroke:-1;
  s.lamps.forEach((lamp,i)=>lamp.classList.toggle('pull',i<count));
  s.pulse=0;s.relayTime=0;
 }
 // Listen to the relay on its own clock. Closing the panel discards
 // future clicks, and reduced motion still gets the full count.
 if(s.pulse<count&&s.relayTime>=.19*s.pulse){
  sound('lamp-switch',{pan:.15+s.pulse*.09,kind:'pool-'+s.pulse});
  s.pulse++;
 }
 s.relayTime+=dt;
 if(s.still&&s.frame>=0)return;
 if(!s.still)s.t+=dt;
 const frame=Math.floor(s.t*30);if(s.frame===frame)return;
 s.frame=frame;
 const g=s.g,t=s.t;
 g.clearRect(672,394,1000,200);
 // Cross two families of short gravity waves. Project horizontal
 // distances onto the floor plane with the vanishing line above the rim.
 // The long strips below each light break up as the surface normals turn.
 const strips=[[809,447],[876,443],[957,438],[1134,426],[1213,421],[1250,419],[1299,415],[1341,415],[1411,410],[1431,409],[1618,406]];
 for(let y=406;y<580;y+=2){
  const near=(y-318)/200,z=17/near;
  const slope=Math.sin(z*2.1-t*4.55),cross=Math.sin(z*1.27+t*3.53);
  for(const [x,rim] of strips){
   if(y<rim)continue;
   const wave=Math.sin(z*3.1+x*.019-t*5.51);
   const scatter=wave+.6*cross+.3*Math.cos(t*3+x);
   const displacement=(slope*4+scatter*8)*near;
   const intensity=Math.max(0,.45+.45*wave+.25*Math.sin(z*1.6+x*.032+t*4));
   g.fillStyle='rgba(255,202,122,'+(.48*intensity)+')';
   const rx=x+displacement,half=near*(2+13*intensity);
   g.fillRect(rx-half,y,half*2,1.3);
   g.fillStyle='rgba(0,32,39,'+(.42*(1-intensity))+')';
   g.fillRect(x-13*near,y,26*near,1.9);
  }
  for(let x=698;x<1672;x+=12){
   const phase=(x-1180)*.056/near+z*2.07-t*4.6;
   const crest=(Math.sin(phase)+Math.cos(phase*.59-z*3.34+t*6.25)+cross)*.333;
   if(Math.abs(crest)<.42)continue;
   g.globalAlpha=(Math.abs(crest)-.42)*.49;
   g.fillStyle=crest>0?'#7ef1d8':'#002331';
   g.fillRect(x+near*6*slope,y,near*(3+8*Math.abs(crest)),1.6);
   g.globalAlpha=1;
  }
 }
 if(s.float)drawTrainingFloat(g,s.float,t,s.still?0:count);
 g.globalCompositeOperation='destination-out';g.strokeStyle='#000';g.lineWidth=16;
 for(const rail of s.rails)g.stroke(rail);
 g.globalCompositeOperation='source-over';g.lineWidth=1;
}

function tankStroke(f,t){
 return f.from+(f.step-f.from)*smoothStep(clamp((t-f.start)/1.18,0,1));
}
// Project equal lengths of the lane onto the water plane. The float
// approaches the back rail at a smaller apparent size and speed.
function tankLane(stroke){
 const u=stroke/6,scale=1/(1+.56*u);
 return {x:1464-448*1.56*u*scale,y:318+192*scale,scale};
}
function drawTrainingFloat(g,f,t,count){
 const age=t-f.start,stroke=tankStroke(f,t),{x,y,scale}=tankLane(stroke);
 let tug=0;
 for(let i=0;i<count;i++){
  const elapsed=age-i*.2;
  if(elapsed>=0)tug+=Math.sin(20*elapsed)*Math.exp(-6*elapsed);
 }
 const bob=1.1*Math.sin(3.2*t+x*.015)+.48*Math.sin(t*5.3)+tug*2;
 g.save();g.lineCap='round';
 // Each wave starts at the position the float occupied when it was
 // emitted. Let the wake spread away from the line and decay in place.
 if(f.step!==f.from||count)for(let i=0;i<9;i++){
  const delay=.14*i,life=age-delay;
  if(life<=0||life>1.95||f.from===f.step&&i>=count)continue;
  const p0=tankLane(tankStroke(f,f.start+delay)),r=p0.scale*(13+life*51);
  g.globalAlpha=.54*(1-life/1.95);
  for(const side of [-1,1]){
   const arc=side===1?.8:4.9;
   g.strokeStyle='#06353a';g.lineWidth=2;
   g.beginPath();g.ellipse(p0.x,p0.y+2,r,r*.18,.05,arc-.85,arc+.92);g.stroke();
   g.strokeStyle='#d1fff0';g.lineWidth=1;
   g.beginPath();g.ellipse(p0.x,p0.y,r,r*.18,.05,arc-.72,arc+.83);g.stroke();
  }
 }
 // The line slips under the near coping. Pay out leaves a shallow
 // downstream bow. A tug removes the slack and dips the tow eye.
 const bend=(f.retry?24:17+13*f.move)*(1-.55*tug);
 g.globalAlpha=.93;g.beginPath();g.moveTo(1450,579);
 g.quadraticCurveTo((x+1450)/2+bend,(y+579)/2-bend,x+15*scale,y+bob);
 g.strokeStyle='#04272bd6';g.lineWidth=3;g.stroke();
 g.strokeStyle='#cd9952';g.lineWidth=1.7;g.stroke();
 g.setLineDash([2,4]);g.strokeStyle='#fff1b9';g.lineWidth=.95;g.stroke();g.setLineDash([]);
 g.translate(x,y);g.scale(scale,scale);
 g.fillStyle='rgba(0,27,31,.68)';g.beginPath();g.ellipse(1,2,26,4,.04,0,Math.PI*2);g.fill();
 for(let i=0;i<15;i++){
  const a=Math.sin(i*1.54+5*t);
  g.globalAlpha=.56*(1-i/15);
  g.fillStyle=i<6?'#ff902d':'#ffc263';g.fillRect(-16+6*a,i*1.5+3,31+5*a,1.3);
  g.fillStyle='#ffe4b3';g.fillRect(9+6*a,i*1.5+3,4,1.1);
 }
 g.globalAlpha=1;g.translate(0,bob-2);g.rotate(.065+.044*Math.sin(t*4.3)+tug*.08);
 // Turned cork with two ivory retaining bands and a brass eye.
 g.lineWidth=2;g.strokeStyle='#daac65';g.beginPath();g.ellipse(23,0,4,2,0,0,Math.PI*2);g.stroke();
 g.beginPath();g.roundRect(-23,-11,46,16,8);g.clip();
 const paint=g.createLinearGradient(0,-11,0,5);
 for(const [u,c] of [[0,'#b25313'],[.16,'#ffc05c'],[.45,'#ea7219'],[.77,'#863512'],[1,'#251819']])paint.addColorStop(u,c);
 g.fillStyle=paint;g.fillRect(-23,-11,46,16);
 for(const sign of [-1,1]){
  g.fillStyle='#572616';g.fillRect(sign*14-4,-11,8,16);
  g.fillStyle='#fff3ce';g.fillRect(sign*14-2.5,-11,5,16);
  g.fillStyle='#71422dae';g.fillRect(sign*14-2.5,-3,5,9);
 }
 for(let i=0;i<70;i++){
  g.fillStyle=i%3?'#3b160634':'#fff0c449';g.fillRect(i*17%45-22,i*i*7%17-11,1.3,.82);
 }
 g.fillStyle='#fff2b99c';g.fillRect(-19,-9,32,.94);
 for(let i=-24;i<24;i+=2){
  const level=2+.8*Math.sin(i*.4+t*4);
  g.clearRect(i,level,2.1,6);g.fillStyle='#ecfacaac';g.fillRect(i,level-1,2,1);
 }
 g.restore();
}
