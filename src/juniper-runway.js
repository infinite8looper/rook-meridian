'use strict';

// Runway registration at 1120 px across. The two figures leave a wedge of
// open concrete between x=530 and the cargo tractor at x=617, y=410.
// The school model uses the same camber, sweep and taper at rest.
function surveyWingPoint(x,u,flex=0){
 const d=Math.abs(x)/12;
 return [x,2.46+d*d*(.68+flex)+.29*Math.sin(Math.PI*u),1.6-2.3*d-u*(3.4-2*d)];
}
function windSurveyWing(t){
 const gust=Math.sin(1.7*t)+.38*Math.sin(3.7*t+.4);
 // Body coordinates in decimetres. The tethered skid stays on the apron.
 // Spanwise lift lags the wind at the mast, bending the two long tips.
 function point(x,y,z){
  const side=x*.878-z*.479,depth=z*.878+x*.479;
  const scale=4.25/(1-depth/114);
  return [589+side*scale,350-(y-.185*depth)*scale];
 }
 const wing=(x,u)=>point(...surveyWingPoint(x,u,.13*gust+.07*Math.sin(4*t-Math.abs(x)/12)));
 return {wing,point,gust};
}
function runwayInk(g){
 const line=(points,color,width=1,fill=null)=>{
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke()}
 };
 const oval=(x,y,w,h,color)=>{
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();
 };
 const metal=(y,h,colors)=>{
  const grad=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
  return grad;
 };
 return {line,oval,metal};
}
function paintRunwayBowser(g){
 const {oval,line,metal}=runwayInk(g);
 g.save();g.translate(632,306);g.transform(1,.05,0,1,0,0);
 const tire=(x,y)=>{
  oval(x,y,5,5.65,'#251f20');oval(x-.8,y-.4,3,3.25,'#807266');
  oval(x-1,y,2.3,2.6,'#352e27');oval(x-1.4,y,.9,1,'#baa693');
 };
 tire(-15,-7);tire(23,-7);
 g.fillStyle='#433d37';g.fillRect(-28,-14,57,7);
 g.fillStyle=metal(-31,21,['#645d53','#cec5ae','#b6b1a7','#9c9685','#70665a','#524b47','#302e32']);
 g.fillRect(-19,-31,37,21);oval(18,-20.5,8,10.5,g.fillStyle);
 // Scratched enamel, oxidised seams and rivet heads stay fixed to the tank.
 for(let i=0;i<270;i++){
  const x=-18+(i*19.57)%38,y=-30+(i*i*3.67)%18;
  g.fillStyle=i%3?'#31282345':'#f4efdb70';g.fillRect(x,y,.35+i%4*.21,.3+i%5*.11);
 }
 line([[-17,-21],[25,-21]],'#914832',2.4);
 line([[-17,-22],[25,-22]],'#e6b388',.4);
 for(const x of [-11,10]){
  line([[x,-31],[x,-10]],'#443932',3);
  line([[x-.6,-31],[x-.6,-10]],'#a99d89',.6);
  for(let i=-30;i<-12;i+=3.4)oval(x+.3,i,.35,.38,'#c5b4a3');
 }
 oval(-19,-20.5,8.5,10.5,'#514636');oval(-19.3,-21,7.7,9.5,metal(-30,18,['#9c917e','#594f48','#302f30']));
 oval(-19,-21,5,6,'#2a2927');oval(-19.5,-21.8,3,4,'#846348');
 line([[-22,-21],[-29,-20],[-29,-9],[-24,-8]],'#262120',2.3);
 for(let i=0;i<8;i++)oval(-19+6.6*Math.cos(i*.785),-21+8.4*Math.sin(i*.785),.55,.5,'#c0ab8c');
 g.strokeStyle='#29262a';g.lineWidth=1.2;
 for(let i=0;i<4;i++){
  g.beginPath();g.ellipse(17+i*.65,-19,6-i*.55,8-i*.41,.1,0,2*Math.PI);g.stroke();
 }
 line([[-28,-11],[28,-11]],'#b36b2c',2);
 line([[-28,-12],[28,-12]],'#ebc07d',.55);
 for(let i=-27;i<=25;i+=4)line([[i,-11.8],[i+1.4,-10.2]],'#33281f',1.7);
 for(let i=0;i<4;i++)line([[-19+i,-16],[-4,-15+i],[13,-14],[20,-16]],'#3b3734',.85);
 tire(-20,-4.5);tire(17,-4.5);
 line([[-5,-31],[-5,-35],[6,-35],[6,-31]],'#4c423a',1.6);
 oval(0,-32,4,1.6,'#877663');oval(0,-33,3.4,.7,'#d7c69e');
 line([[24,-12],[27,-27],[27,-35]],'#534941',1.3);
 oval(27,-35,1.8,2.1,'#df8b37');
 g.fillStyle='#e1debb';g.font='bold 4px monospace';g.fillText('J 07',-7,-21);
 g.restore();
}

function paintSurveyGlider(g,t){
 const {wing,point:q,gust}=windSurveyWing(t),{oval,line,metal}=runwayInk(g);
 const hull='#1f3343';
 // Each tapered rib meets a curved fabric skin. Lay the tail down first.
 line([q(0,1.4,-2),q(0,2.5,-8)],hull,2.5);
 line([q(0,2,-7),q(0,4.8,-9),q(0,4.8,-10),q(0,2.2,-9)],hull,.6,'#2f759f');
 line([q(-3.3,2.6,-8.6),q(0,2.6,-7.3),q(3.3,2.6,-8.6),q(2.8,2.6,-9.3),q(-3.1,2.6,-9.3)],hull,.6,'#72adcf');
 line([q(0,0,1),q(0,0,-2)],'#302d2d',2);
 line([q(0,0,0),q(0,1.8,0)],'#534537',2.6);
 for(const sign of [-1,1]){
  for(let i=0;i<12;i++){
   const a=i*sign,b=(i+1)*sign;
   const skin=[wing(a,0),wing(a,.43),wing(a,1),wing(b,1),wing(b,.43),wing(b,0)];
   const blue=i===9?['#50381d','#ffd685','#aa5522']:['#3f819f','#94cde2','#3877aa','#1b4264'];
   const y=Math.min(...skin.map(p=>p[1]));
   line(skin,'#254861',.43,metal(y,Math.max(...skin.map(p=>p[1]))-y,blue));
   line([wing(a,.2),wing(b,.2)],'#c9effa',.43);
   line([wing(a,0),wing(b,0)],'#253b53',.95);
  }
 }
 // Three short repairs at the left tip match Mina's drawing.
 for(let i=0;i<3;i++)line([wing(-11.8+i*.49,.2),wing(-11.6+i*.49,.92)],'#fff0c0',.82);
 line([q(0,2.5,-2),q(-.79,1.8,2),q(0,1.24,4.7),q(.79,1.6,2)],hull,.65,metal(336,15,['#d1eaf1','#3a83bb','#1e344e']));
 const nose=q(0,1.24,4.7);oval(...nose,2.1,1.9,'#cf7433');oval(nose[0]-.5,nose[1]-.6,.85,.55,'#ffe7a7');
 // A mooring eye through the wet concrete, with the loose end downstream.
 line([nose,[574,351],[566,354],[561,354]],'#312520',1.65);
 line([nose,[574,350.7],[566,353.5],[561,353.5]],'#e2b16c',.7);
 oval(561,355,3.9,1.4,'#392f2a');oval(561,353.6,1.8,2,'#ceb389');oval(561,353.5,1,1.2,'#3d3632');
 line([[558,354],[564,353],[562,355],[560,352],[558,353],[561,355],[554,355]],'#c59456',.8);
 // Wind pennant, propagated from the fixed end. The mast does not sway.
 const tip=q(0,4.8,-10);
 const edge=(i,side)=>[tip[0]+i,tip[1]+i*(.12-.04*gust)+i*.07*Math.sin(t*8-i*.72)+side*(1-i/21)];
 line([...Array.from({length:16},(_,i)=>edge(i,-1)),...Array.from({length:16},(_,i)=>edge(15-i,1))],'#8c4427',.3,'#ee8733');
}

function runwayGround(c,t,buffer){
 const g=c.getContext('2d'),{oval,line}=runwayInk(g),model=buffer.getContext('2d');
 g.setTransform(2,0,0,2,-1060,-518);g.clearRect(530,259,152,143);
 g.lineCap='round';g.lineJoin='round';
 for(const [paint,y,x,w] of [[paintRunwayBowser,306,632,32],[paintSurveyGlider,350,589,53]]){
  // Broken reflection in the meltwater. A displaced strip samples the same
  // model as the dry pass above it, including the pennant and flexing ribs.
  model.setTransform(2,0,0,2,-1060,-518);model.clearRect(530,259,152,143);
  model.lineCap='round';model.lineJoin='round';paint(model,t);
  g.save();
  for(let row=0;row<43;row++){
   const ripple=Math.sin(row*53)+Math.sin(row*6.6+.4);
   const dy=row+Math.round(ripple*row*.07);
   g.globalAlpha=(.26+.075*ripple)*(1-row/43);
   g.drawImage(buffer,0,(y-259-dy)*2,304,2,530+ripple*row*.06,y+row,152,1);
  }
  g.restore();
  for(let i=0;i<6;i++)oval(x+4,y-1,w-i*1.1,6-i*.7,'#201d2513');
  if(paint===paintRunwayBowser){
   oval(635,305,30,4.8,'#231e2459');
   for(const dx of [-20,17])oval(632+dx,307+dx*.05,5.4,1.5,'#13121cb3');
  }
  if(paint===paintSurveyGlider){
   line([[548,344],[586,350],[639,356]],'#20212632',4);
   oval(589,350,6,1.8,'#201d2580');
  }
  g.drawImage(buffer,530,259,152,143);
 }
}

function drawJuniperRunway(s,dt){
 const w=s.camera.clientWidth,h=s.camera.clientHeight,scale=Math.max(w/1672,h/941);
 if(w!==s.w||h!==s.h){
  s.w=w;s.h=h;s.el.style.width=1672*scale+'px';s.el.style.height=941*scale+'px';
 }
 if(!s.ground){
  const patch=(x,y,width,height)=>{
   const canvas=document.createElement('canvas');canvas.width=width*2;canvas.height=height*2;
   canvas.style.cssText='position:absolute;left:'+x/11.2+'%;top:'+y/6.3+'%;width:'+width/11.2+'%;height:'+height/6.3+'%';
   s.el.appendChild(canvas);return canvas;
  };
  s.ground=patch(530,259,152,143);s.buffer=document.createElement('canvas');
  s.buffer.width=s.ground.width;s.buffer.height=s.ground.height;
  s.ice=patch(442,0,380,215);s.ice.style.mixBlendMode='screen';
 }
 if(s.still&&s.frame>=0)return;
 s.t+=dt;
 const alarm=lastPortTab==='evac'&&evacuationLine('offer')==='alarm';
 if(alarm&&s.alarm==null)s.alarm=s.t;
 const frame=Math.floor(s.t*30);if(frame===s.frame)return;
 s.frame=frame;
 runwayGround(s.ground,s.still?0:s.t,s.buffer);
 if(s.alarm==null||s.still)return;
 // One bloom on the glacier as Ward reports it. No repeated flashing.
 const g=s.ice.getContext('2d'),elapsed=s.t-s.alarm;
 if(elapsed>4&&s.cooled)return;
 g.setTransform(2,0,0,2,-884,0);g.clearRect(442,0,380,215);
 if(elapsed>4){s.cooled=true;return}
 const glow=(x,y,r,alpha,color)=>{
  g.globalAlpha=alpha;
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,'white');grad.addColorStop(.14,color);grad.addColorStop(1,'#937bff00');
  g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);
 };
 const pulse=(1-Math.exp(-elapsed*15))*Math.exp(-elapsed*1.8);
 glow(629,83,49+elapsed*18,pulse,'#ffdcaa');
 glow(619,127,85,.53*pulse,'#cebfff');
 g.globalAlpha=1;
}

// A second plate at dusk. The core sits at (805,453), below Rook's hands.
// The jaws slide along the copper rails, then the central cam turns over.
const apronJawTime=.74,apronLockTime=1.08;
function apronLatch(elapsed){
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 return {travel:ease(elapsed/apronJawTime),cam:ease((elapsed-.65)/(apronLockTime-.65)),sealed:elapsed>=apronLockTime};
}
// Step the two pairs on the apron clock so leaving the scene or closing
// the jaws also stops the next strike. A redraw never arms the cell.
function apronIntervals(s){
 if(s.listenAt==null||s.closedAt!=null)return 0;
 const elapsed=s.t-s.listenAt;
 const beat=Math.floor(elapsed/folioInterval);
 if(beat>4){delete s.listenAt;return 0}
 if(beat===2||beat<0)return 0;
 const age=elapsed-beat*folioInterval;
 if(s.lastStrike!==beat){
  s.lastStrike=beat;
  sound('folio-hull',{pan:.31,answer:beat===1||beat===4});
 }
 return Math.max(0,1-age/.72)**2;
}
function apronGlow(g,x,y,r,color,alpha){
 const gradient=g.createRadialGradient(x,y,0,x,y,r);
 gradient.addColorStop(0,'#fff9e5');gradient.addColorStop(.22,color);gradient.addColorStop(1,color+'00');
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=alpha;
 g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
}
function drawCoreLatch(g,t,elapsed,pulse=0,rejected=false){
 const {travel,cam,sealed}=apronLatch(elapsed),{line,oval,metal}=runwayInk(g);
 const brass=metal(447,16,['#442a20','#eaaf64','#74432a','#351f1a','#945c33','#e7b367','#412821']);
 const steel=metal(450,9,['#d7cab7','#805e49','#231e22','#897569']);
 apronGlow(g,805,454,42,sealed?'#53dbda':'#bc6afd',(.31+.12*Math.sin(t*4))*(1-.3*cam));
 if(pulse>0){
  apronGlow(g,805,447,41,'#cf94ff',pulse*.94);
  apronGlow(g,808,481,18,'#ffa169',pulse*.56);
 }
 for(const side of [-1,1]){
  g.save();g.translate(805,0);g.scale(side,1);
  const x=30-27*travel;
  line([[x,455],[40,455]],'#21161bd9',9);
  line([[x,454],[40,454]],steel,6);
  for(let i=x+2;i<39;i+=4)line([[i,451],[i,457]],'#41281b',.65);
  line([[x-2,448],[x+7,448],[x+10,451],[x+10,457],[x+7,461],[x-2,461]],'#2a1717',1,brass);
  oval(x+4,454,2.7,3,'#2c1813');oval(x+4,454,1.9,2.2,'#d89f60');
  line([[x+3,455],[x+5,453]],'#35241b',1);
  g.restore();
 }
 // Captive handle turns about the top trunnion and locks over the joint.
 g.save();g.translate(805,419);g.scale(1,1.07);
 g.rotate((1-cam)*.61);
 line([[-4,0],[-2,26],[-6,33],[6,33],[2,26],[4,0]],'#261a17',1.3,metal(0,33,['#a1683c','#f6d597','#5b3927','#311e1c','#784b32','#efbb79']));
 line([[-1,4],[-1,25]],'#33211e',1.6);
 oval(0,31,3.7,3.7,'#231a1a');oval(0,31,2.3,2.3,rejected?'#ff7159':sealed?'#98ffe7':'#ffb344');
 if(rejected)apronGlow(g,0,31,13,'#ff3512',.91);
 g.restore();
 line([[794,419],[816,419]],'#251718',9);
 line([[794,418],[816,418]],metal(414,8,['#77553a','#f7c692','#553a2d','#251c1d']),6);
 for(const x of [797,813])line([[x,414],[x,422]],'#c48953',2);
 if(sealed)apronGlow(g,805,452,12,'#40efde',.82);
}

function apronPlume(i,t){
 // Shear carries the smoke right as it rises, under the roof line. Dissolve
 // before the smoke can reach the girder or the crew on either side.
 const a=(t/5.6+i*.381966)%1,phase=i*47.3;
 return {x:693+35*a+Math.sin(phase+4*a)*(3+11*a),y:193-71*a,
  radius:3+12*a,opacity:.21*Math.sin(Math.PI*a)**1.35};
}
function drawJuniperApron(s,dt){
 const {camera,el,still}=s,w=camera.clientWidth,h=camera.clientHeight;
 // The portrait camera ends above the dialogue, so the camera itself
 // can be wider than tall even when the viewport is portrait.
 const portrait=globalThis.matchMedia?.('(max-aspect-ratio: 1/1)').matches??(w<=h);
 const scale=Math.max(w/1672,h/941),focus=portrait?.72:.5;
 if(s.w!==w||s.h!==h||s.focus!==focus){
  s.focus=focus;
  s.w=w;s.h=h;el.style.width=1672*scale+'px';el.style.height=941*scale+'px';
  el.style.left=focus*100+'%';el.style.transform='translate('+(-focus*100)+'%,-50%)';
 }
 if(!s.patches){
  s.patches=[];
  const patch=(x,y,width,height,paint)=>{
   const c=document.createElement('canvas');c.width=width*2;c.height=height*2;
   c.style.cssText='position:absolute;left:'+x/11.2+'%;top:'+y/6.3+'%;width:'+width/11.2+'%;height:'+height/6.3+'%';
   el.appendChild(c);
   const g=c.getContext('2d');g.setTransform(2,0,0,2,-2*x,-2*y);
   s.patches.push(t=>{g.clearRect(x,y,width,height);paint(g,t)});
  };
  s.closedAt=p.folioMounted?-2:null;
  patch(746,402,119,105,(g,t)=>drawCoreLatch(g,t,s.closedAt==null?0:t-s.closedAt,s.pulse,s.rejected));
  // Keep the painted cast and the distant backdrop at the same
  // instant. Only the player-operated socket moves in the hatch shot.
  if(s.art!=='juniper-hatch'){
   patch(656,104,110,108,(g,t)=>{
    for(let i=0;i<35;i++){
     const {x,y,radius,opacity}=apronPlume(i,t);
     const puff=g.createRadialGradient(x,y,0,x,y,radius);
     puff.addColorStop(0,i%3?'#192437':'#aab7c8');puff.addColorStop(1,'#23324600');
     g.globalAlpha=opacity;g.fillStyle=puff;g.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
    g.globalAlpha=1;
    for(const x of [681,693,700])apronGlow(g,x,x===681?195:192,8+Math.sin(8*t+x), '#ff7131',.57+.24*Math.cos(5*t+x));
   });
   for(const [i,[x,y,r]] of [[667,21,34],[790,94,29],[874,141,24],[349,268,11],[702,303,11]].entries()){
    const pulse=t=>.15+.62*Math.max(0,Math.cos(3.2*t-i*.5))**4;
    patch(x-r,y-r,2*r,2*r,(g,t)=>apronGlow(g,x,y,r,'#ff3722',pulse(t)));
    if(i<3)continue;
    const end=i===4?387:354;
    patch(x-8,y+24,16,end-y-24,(g,t)=>{
     g.fillStyle='#ff9384';
     for(let row=y+24;row<end;row+=1.3){
      const noise=Math.sin(row*72);
      g.globalAlpha=pulse(t)*(.32+.21*noise);
      g.fillRect(x-3+Math.sin(row*7),row,6+noise*4,.86);
     }
     g.globalAlpha=1;
    });
   }
  }
 }
 s.t+=dt;
 if(p.folioMounted&&s.closedAt==null){s.closedAt=still?-2:s.t;s.frame=-1}
 const rejected=s.closedAt==null&&s.rejectedAt!=null&&s.t-s.rejectedAt<1.5;
 if(rejected!==s.rejected){s.rejected=rejected;s.frame=-1}
 const pulse=apronIntervals(s);
 if(still&&s.pulse!==pulse)s.frame=-1;
 s.pulse=pulse;
 const frame=still?0:Math.floor(s.t*30);
 if(frame===s.frame)return;
 s.frame=frame;for(const paint of s.patches)paint(still?0:s.t);
 if(s.awaitLock&&s.closedAt!=null&&apronLatch(s.t-s.closedAt).sealed){
  delete s.awaitLock;
  if(lastPortTab==='evac'&&evacuationLine('pad')==='fasten')showEvacuationRoom();
 }
}

// Juniper tower. Reference frame 1672 × 941, principal point on the runway.
// The two formations cross at different ranges. Work in camera-space metres
// so the dish and the view through the window share one set of tracks.
function towerTracks(t){
 const tracks=[];
 for(let wave=0;wave<2;wave++)for(let i=0;i<3;i++){
  const age=t-wave*8.4,depth=3840+i*510+wave*740-age*46;
  if(age< -4||age>16)continue;
  const x=1480+355*i-426*age,altitude=1230+i*70+wave*25-14*age;
  const size=[1,.79,.61][i];
  tracks.push({x,altitude,depth,size,roll:.08+.17*Math.sin(age*.7-i*.43),wave,i});
 }
 return tracks;
}
function towerInterceptor(g,ship,t){
 const {x,altitude,depth,size,roll}=ship,c=Math.cos(roll),s=Math.sin(roll);
 const project=(u,v,z)=>{
  const side=v*s+z*c,up=v*c-z*s;
  const k=1180/(depth+(side+.108*u)*size);
  return [836+k*(x+(u-.108*side)*size),510-k*(altitude+up*size)];
 };
 const mid=project(0,0,0);
 if(mid[0]<65||mid[0]>1680)return;
 const {line}=runwayInk(g),nose=project(-147,0,0),spine=project(40,22,0),keel=project(54,-14,0);
 // Faceted hull, banked wing roots and paired recessed drives.
 for(const sign of [1,-1]){
  const root=project(86,0,sign*24),tip=project(120,2,sign*66),rim=project(60,3,sign*50);
  line([nose,keel,root,tip],'#20283c',.64,'#1b2134');
  line([nose,spine,root,tip,rim],'#34405b',.52,sign===1?'#8797ad':'#495675');
  line([nose,project(3,12,sign*23),rim],'#c7dcf1',.65);
  line([spine,root,keel],'#283246',.4,'#22293e');
  for(let j=0;j<5;j++)line([project(-38+j*16,9,sign*14),project(-24+j*16,5,sign*28)],'#192339',.84);
  const engine=project(95,-1,sign*19),end=project(192,0,sign*19);
  const jet=g.createLinearGradient(...engine,...end);
  jet.addColorStop(0,'#f4eeff');jet.addColorStop(.21,'#ab79ffa0');jet.addColorStop(1,'#9c88ff00');
  line([project(95,4,sign*19),end,project(95,-6,sign*19)],jet,0,jet);
  apronGlow(g,...engine,9*size,'#b880ff',.85+.09*Math.sin(29*t+sign*12));
 }
}
function towerRadar(g,tracks,t){
 const turn=t*2.45-.4;
 g.save();g.translate(1474,643);g.transform(1,.05,-.3,1,0,0);
 g.beginPath();g.arc(0,0,97,0,Math.PI*2);g.clip();
 g.globalCompositeOperation='screen';
 for(let j=0;j<30;j++){
  g.fillStyle='rgba(97,243,54,'+.29*(1-j/30)**2+')';
  g.beginPath();g.moveTo(0,0);g.arc(0,0,98,turn-(j+1)*.035,turn-j*.035+.003);g.fill();
 }
 for(const {x,depth} of tracks){
  const u=x/67,v=-depth/67,lag=(turn-Math.atan2(v,u)+Math.PI*2)%(Math.PI*2);
  apronGlow(g,u,v,6,'#79ff6e',.5+.5*Math.exp(-lag));
  g.fillStyle='#bcff8d';g.beginPath();g.arc(u,v,1.6,0,Math.PI*2);g.fill();
 }
 g.restore();
}
function towerWindsock(g,x,y,k,t){
 const {line}=runwayInk(g);
 const edge=(i,side)=>[x+i*4.8*k,y+k*(i*(1.48+.32*Math.cos(t*2.4))+
  i*.28*Math.sin(5*t-i*.42)+side*(10-.39*i))];
 line([[x,y-12*k],[x,y+12*k]],'#292635',2*k);
 for(let i=0;i<16;i++){
  const color=i===3||i===8?'#dad4b6':'#ad3322';
  line([edge(i,-1),edge(i+1,-1),edge(i+1,1),edge(i,1)],color,.5,color);
  line([edge(i,1),edge(i+1,1)],'#512522',k*2.4);
  line([edge(i,-1),edge(i+1,-1)],'#f2ac7e',k*1.2);
 }
}
function drawJuniperTower(scene,dt){
 if(!scene.panel){
  const c=document.createElement('canvas');
  c.width=1672;c.height=941;c.style.cssText='width:100%;height:100%;display:block';
  scene.el.appendChild(c);scene.panel=c.getContext('2d');
  scene.t=(evacuationLine('offer')==='leave'?8.69:0)+(p.evacCue?.age||0);
 }
 const w=scene.camera.clientWidth,h=scene.camera.clientHeight;
 const fit=Math.min(w/1672,h/941);
 if(fit!==scene.fit){
  scene.fit=fit;scene.el.style.width=1672*fit+'px';scene.el.style.height=941*fit+'px';
 }
 if(scene.still&&scene.frame>=0)return;
 scene.t+=dt;const t=scene.still?3.05:scene.t;
 const frame=Math.floor(t*60);if(frame===scene.frame)return;
 scene.frame=frame;
 const g=scene.panel,tracks=towerTracks(t);
 g.clearRect(0,0,1672,941);
 g.save();
 // The wings cross the far valley, behind the two near rock faces.
 // Trace the actual skyline back from the right jamb to the left mullion.
 const horizon=[[165,79],[1578,13],[1578,33],[1552,24],[1520,53],[1500,63],[1480,53],
  [1444,98],[1426,91],[1410,100],[1395,95],[1372,111],[1362,104],[1334,138],
  [1321,135],[1306,141],[1295,128],[1280,136],[1261,130],[1214,167],[1197,166],
  [1173,184],[1158,177],[1128,198],[1118,185],[1106,187],[1095,176],[1054,214],
  [1028,194],[1016,200],[992,182],[961,218],[947,213],[923,231],[622,231],
  [608,219],[581,230],[553,213],[534,217],[495,185],[483,197],[470,179],
  [459,183],[438,163],[413,195],[396,166],[371,184],[340,154],[325,151],
  [312,170],[288,138],[276,154],[262,141],[250,155],[226,132],[205,147],[180,108],[165,108]];
 g.beginPath();for(const [x,y] of horizon)g.lineTo(x,y);g.closePath();g.clip();
 for(const track of tracks.reverse())towerInterceptor(g,track,t);
 g.restore();
 towerWindsock(g,274,354,1,t);towerWindsock(g,629,458,.38,t-.78);
 towerRadar(g,tracks,t);
 const age=Math.max(0,t-.38),energy=scene.still?.56:Math.min(1,age*5)*Math.exp(-age*1.6);
 if(energy>.001){
  apronGlow(g,804,234,128,'#af74ff',energy*.73);
  apronGlow(g,804,234,24,'#ffcd87',energy);
  apronGlow(g,813,556,53,'#c491ff',energy*.4);
 }
 const siren=.12+.79*Math.max(0,Math.cos(t*4.3))**4;
 apronGlow(g,1545,464,69,'#ff331b',siren);
 apronGlow(g,1346,541,23,'#e74c32',siren);
 apronGlow(g,1128,832,120,'#cf5019',siren*.22);
 const lights=[[419,402],[555,448],[1052,477],[1198,363],[1435,302],[1554,246]];
 for(const [i,[x,y]] of lights.entries()){
  const beam=.16+.65*Math.max(0,Math.cos(3.2*t-i*.45))**5;
  apronGlow(g,x,y,18,i>2?'#ff3519':'#ffbb57',beam);
  if(i<3){
   g.save();g.translate(x,568-i*14);g.scale(.19,1);
   apronGlow(g,0,0,44,'#ffac5c',beam*.56);g.restore();
  }
 }
}
