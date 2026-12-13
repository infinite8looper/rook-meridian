'use strict';

// The counter, lamps and pool are registered in the same 1672 x 941
// coordinates. The water layer contains light only. The painting, ladder,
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
  const y=inset?h*.5-535*scale:(h-scale*941)*.5;
  s.el.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
  s.w=w;s.h=h;
 }
 const school=p.swimSchool;
 const active=swimDesk()==='line'&&!residentVisit()?.selected;
 const count=active?swimSignals(school)[school.stroke]+2:0;
 if(s.stroke!==(active?school.stroke:-1)){
  s.stroke=active?school.stroke:-1;
  s.lamps.forEach((lamp,i)=>lamp.classList.toggle('pull',i<count));
  s.start=s.t;
 }
 if(s.still)return;
 s.t+=dt;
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
 if(active){
  // Ringlets travel outward from the float and flatten in perspective.
  const age=t-s.start;
  for(let i=0;i<count;i++){
   const life=age-.21*i;
   if(life<=0||life>2.2)continue;
   g.strokeStyle='rgba(203,255,237,'+(.58*(1-life/2.2))+')';
   g.beginPath();g.ellipse(1412-s.stroke*69,475,8+life*67,2+life*11,0,0,Math.PI*2);g.stroke();
  }
 }
 g.globalCompositeOperation='destination-out';g.strokeStyle='#000';g.lineWidth=16;
 for(const rail of s.rails)g.stroke(rail);
 g.globalCompositeOperation='source-over';g.lineWidth=1;
}
