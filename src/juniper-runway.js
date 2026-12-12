'use strict';

// Runway registration at 1120 px across. The two figures leave a wedge of
// open concrete between x=530 and the cargo tractor at x=617, y=410.
function windSurveyWing(t){
 const gust=Math.sin(1.7*t)+.38*Math.sin(3.7*t+.4);
 // Body coordinates in decimetres. The tethered skid stays on the apron.
 // Spanwise lift lags the wind at the mast, bending the two long tips.
 function point(x,y,z){
  const side=x*.878-z*.479,depth=z*.878+x*.479;
  const scale=4.25/(1-depth/114);
  return [589+side*scale,350-(y-.185*depth)*scale];
 }
 const wing=(x,u)=>{
  const d=Math.abs(x)/12,flex=d*d*(.68+.13*gust+.07*Math.sin(4*t-d));
  return point(x,2.46+flex+.29*Math.sin(Math.PI*u),1.6-2.3*d-u*(3.4-2*d));
 };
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
