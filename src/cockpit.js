'use strict';

// Coordinates are measured on the four transparent flight deck plates. Instruments
// and hardware use the same seat transform as their bezels, including when banking.
const flightDecks={
 courier:{screen:[.311,.692,.378,.246],lever:[.16,.813],lamps:[.757,.720],light:[.210,.083]},
 fighter:{screen:[.325,.669,.357,.249],lever:[.187,.767],lamps:[.738,.673],light:[.184,.031]},
 hauler:{screen:[.324,.681,.348,.234],lever:[.788,.78], lamps:[.239,.737],light:[.504,.059]},
 scout:{screen:[.319,.658,.368,.252],lever:[.208,.817],lamps:[.735,.686],light:[.510,.039]}
};
const deckFittings=new WeakMap();
function cockpitFit(hull){
 if(deckFittings.has(hull))return deckFittings.get(hull);
 const survey=/racer|scout|survey/i.test(hull.role);
 const freight=/freighter|tug|transport/i.test(hull.role);
 const civilian=hull.maker==='Civilian'||hull.registry==='Waylark Surveyor';
 const frame=freight?'hauler':survey?'scout':civilian?'courier':/light fighter/i.test(hull.role)&&hull.turn>=1.82?'scout':'fighter';
 const role=freight?'hold':survey?'survey':civilian?'drive':'arms';
 const seed=seeded(hull.registry+' flight deck');
 // The yard's model determines the rake, eyebrow, seat offset and scope bezel.
 // Regional refits keep the common instrument interface but have their own tooling.
 const accent=hull.livery||({Liberty:'#8ac8dc',Bretonia:'#e1bd72',Kusari:'#d5a5ab',Rheinland:'#a9cd9c',Pirates:'#e6a27d',Corsairs:'#dbb588'}[hull.maker]||'#8ecbc2');
 const fit={frame,role,accent,rake:.05+seed()*.15,brow:.04+seed()*.12,
  seat:(seed()-.5)*.039,zoom:1.015+seed()*.045,brace:Math.floor(seed()*4),
  handed:seed()>.5,round:seed()>.5,path:'art/cockpit-'+frame+'.webp'};
 deckFittings.set(hull,fit);return fit;
}

const hullPlots=new WeakMap();
function hullPlot(hull){
 if(hullPlots.has(hull))return hullPlots.get(hull);
 const mesh=Models.ship(hull.model,hull.livery),points=mesh.p,faces=[];
 let extent=.01;
 for(let i=0;i<points.length;i+=9){
  const face=[];
  for(let j=i;j<i+9;j+=3){
   face.push([points[j],points[j+1],points[j+2]]);
   extent=Math.max(extent,Math.abs(points[j]),Math.abs(points[j+2]));
  }
  faces.push(face);
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=160;
 const g=canvas.getContext('2d');g.translate(80,80);g.scale(73/extent,-73/extent);
 faces.sort((a,b)=>a[0][1]+a[1][1]+a[2][1]-b[0][1]-b[1][1]-b[2][1]);
 for(const face of faces){
  const normal=V.unit(V.cross(V.sub(face[1],face[0]),V.sub(face[2],face[0])));
  const light=.35+.65*Math.abs(V.dot(normal,[-.46,.8,.38]));
  g.fillStyle='rgb('+[105,188,186].map(channel=>Math.round(channel*light)).join(',')+')';
  g.beginPath();g.moveTo(face[0][0],face[0][2]);g.lineTo(face[1][0],face[1][2]);g.lineTo(face[2][0],face[2][2]);g.closePath();g.fill();
 }
 hullPlots.set(hull,canvas);return canvas;
}

function cockpitRadar(g,x,y,r,fit){
 g.save();g.translate(x,y);g.strokeStyle='#39595d';g.lineWidth=.8;
 for(const radius of [r*.5,r]){
  g.beginPath();if(fit.round)g.arc(0,0,radius,0,2*Math.PI);else g.rect(-radius,-radius,radius*2,radius*2);g.stroke();
 }
 g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.moveTo(0,-r);g.lineTo(0,r);g.stroke();
 g.fillStyle='#baf3e8';g.beginPath();g.moveTo(0,-3);g.lineTo(2.5,3);g.lineTo(-2.5,3);g.fill();
 const locked=target(),range=1000;
 for(const e of world){
  if(!sensorVisible(e)||!['enemy','traffic','escort','salvage','torpedo'].includes(e.kind)&&e!==locked)continue;
  const rel=V.sub(e.pos,flight.pos),scale=r/Math.max(range,V.len(rel));
  const dx=V.dot(rel,flight.direction[0])*scale,dy=-V.dot(rel,flight.direction[2])*scale;
  g.fillStyle=isHostile(e)?'#ff9377':e===locked?'#ffcb7c':'#82bdb4';g.fillRect(dx-1.3,dy-1.3,2.6,2.6);
  if(e===locked){g.strokeStyle=g.fillStyle;g.strokeRect(dx-3,dy-3,6,6)}
 }
 g.restore();
}
function deckText(g,text,x,y,size,color,align='left',width=200){
 g.font='600 '+size+'px ui-monospace, monospace';g.fillStyle=color;g.textAlign=align;g.fillText(text,x,y,width);
}
function cockpitConsole(g,hull,fit){
 const f=flight,frame=flightDecks[fit.frame],rect=frame.screen,ink='#dcf8ef',muted='#83a4a3';
 g.save();g.translate(rect[0],rect[1]);g.scale(rect[2]/360,rect[3]/120);
 const bg=g.createLinearGradient(0,0,0,120);
 bg.addColorStop(0,'#15262b');bg.addColorStop(.48,'#07151a');bg.addColorStop(1,'#0e1e22');g.fillStyle=bg;g.fillRect(0,0,360,120);
 g.fillStyle=fit.accent;g.fillRect(0,0,3,18);
 deckText(g,hull.name.toUpperCase(),8,14,12,ink,'left',210);
 let drive=transit?(transit.lane?'LANE':transit.age<transit.align?'ALIGN':'COUPLED'):f.engineKill?'DRIFT':f.cruise?'CRUISE':f.charge?'CHARGING':f.boost?'BOOST':f.auto?'AUTO':'MANUAL';
 deckText(g,drive,352,14,10,fit.accent,'right');
 g.fillStyle='#547577';g.fillRect(5,20,350,.7);g.fillRect(5,100,350,.7);
 const sx=fit.handed?303:54,mx=fit.handed?52:305;
 cockpitRadar(g,sx,60,27,fit);
 g.drawImage(hullPlot(hull),mx-30,28,60,60);
 deckText(g,'1 KM',sx,95,8,muted,'center');deckText(g,'HULL '+Math.round(100*clamp(p.hull/maxHull(),0,1))+'%',mx,95,8,muted,'center');
 const left=106,width=148;
 deckText(g,fit.role==='hold'?'CARGO MANIFEST':fit.role==='survey'?'SURVEY RECEIVER':fit.role==='arms'?'FIRE CONTROL':'DRIVE CONTROL',left,36,10,fit.accent);
 let value,detail,fraction;
 if(fit.role==='hold'){
  value=load()+' / '+holdSize();detail='HOLD OCCUPIED';fraction=load()/holdSize();
 }else if(fit.role==='arms'){
  const mounts=weaponMounts();value=mounts.filter(m=>weaponEnabled(m.key)).length+' / '+mounts.length;
  detail='BANKS ARMED';fraction=f.energy/100;
 }else if(fit.role==='survey'){
  const contact=target();value=contact?displayDistance(dist(contact.pos,f.pos)):'NO FIX';detail=contact?DisplayNames.text(contact.name).toUpperCase():'SCANNER RANGE';fraction=f.energy/100;
 }else{
  value=Math.round(f.speed)+' m/s';detail='THROTTLE '+Math.round(f.throttle*100)+'%';fraction=f.throttle;
 }
 deckText(g,value,left,62,23,ink,'left',width);deckText(g,detail,left,78,9,muted,'left',width);
 for(let i=0;i<20;i++){g.fillStyle=i<Math.ceil(clamp(fraction,0,1)*20)?fit.accent:'#294046';g.fillRect(left+i*width/20,85,width/20-1.5,5)}
 const warn=p.shield<=0?'SHIELD OFFLINE':p.hull<maxHull()*.3?'HULL CRITICAL':p.cruiseDisabled>0?'DRIVE DISRUPTED':'SHIELD '+Math.round(p.shield/maxShield()*100)+'%';
 deckText(g,warn,7,114,9,p.shield<=0||p.hull<maxHull()*.3?'#ff9c78':muted);
 deckText(g,Math.round(f.energy)+'%  CAP',352,114,9,muted,'right');g.restore();
}
function cockpitHardware(g,fit){
 const frame=flightDecks[fit.frame],f=flight;
 // Structural knee braces are fitted to the pilot's eye line, outside the gunsight.
 for(const side of [-1,1]){
  g.save();g.translate(side<0?0:1,0);g.scale(side<0?1:-1,1);
  const x=.22+fit.rake,y=.16+fit.brow;
  g.beginPath();g.moveTo(.075,y+.048);g.lineTo(x,.052);g.lineTo(x-.013,.045);g.lineTo(.07,y+.018);g.closePath();
  const metal=g.createLinearGradient(0,y,x,0);metal.addColorStop(0,'#29343a');metal.addColorStop(.43,'#11191f');metal.addColorStop(.8,'#495053');metal.addColorStop(1,'#161c20');g.fillStyle=metal;g.fill();
  g.strokeStyle='#929195';g.lineWidth=.0013;g.beginPath();g.moveTo(.076,y+.021);g.lineTo(x-.012,.049);g.stroke();
  if(fit.brace&1){g.strokeStyle=fit.accent;g.lineWidth=.0016;g.beginPath();g.moveTo(.112,y*.88);g.lineTo(.155,y*.76);g.stroke()}
  if(fit.brace&2){g.strokeStyle='#22292b';g.lineWidth=.004;g.beginPath();g.moveTo(.073,y+.064);g.quadraticCurveTo(x*.72,y+.015,x+.018,.058);g.stroke()}
  g.restore();
 }
 const [lx,ly]=frame.lever;
 g.save();g.translate(lx,ly);g.scale(1/900,1/500);g.rotate(fit.frame==='hauler'?-.10:.14);
 const rail=g.createLinearGradient(-7,0,7,0);rail.addColorStop(0,'#737b7a');rail.addColorStop(.2,'#0b141a');rail.addColorStop(.7,'#0a0f12');rail.addColorStop(1,'#646a68');
 g.fillStyle=rail;g.fillRect(-6,-18,12,39);g.fillStyle='#b2a793';
 for(let i=0;i<6;i++)g.fillRect(8,-16+i*7,i%5===0?5:3,1);
 g.translate(0,15-f.throttle*30);const grip=g.createLinearGradient(0,-5,0,6);grip.addColorStop(0,'#c6b8a6');grip.addColorStop(.28,'#68635a');grip.addColorStop(.68,'#25282a');grip.addColorStop(1,'#0d1012');g.fillStyle=grip;g.fillRect(-10,-5,20,11);g.fillStyle=fit.accent;g.fillRect(-6,-2,12,1.4);g.restore();
 const lights=[!!(f.auto||transit),f.boost||f.cruise||f.charge>0,f.energy<20||p.shield<.25*maxShield()];
 for(let i=0;i<lights.length;i++){
  const x=frame.lamps[0]+i*.014,y=frame.lamps[1],color=['#7eeed0','#ffd080','#ff714c'][i];
  g.fillStyle='#171e20';g.fillRect(x-.005,y-.0045,.011,.011);
  if(lights[i]){g.fillStyle=color;g.fillRect(x-.0037,y-.003,.008,.008);g.globalAlpha=i===2?.45+.26*Math.cos(simTime*7):.47;g.drawImage(Art.glow(color),x-.014,y-.018,.028,.038);g.globalAlpha=1}
 }
 const flare=Math.max((jumpPresentation()?.opacity||0)*.24,clamp(1-(simTime-f.lastHit)*3,0,1)*.55);
 if(flare){g.globalAlpha=flare;for(const x of [frame.light[0],1-frame.light[0]])g.drawImage(Art.glow(p.shield>0?'#8ddcff':'#ff936b'),x-.11,frame.light[1]-.1,.22,.21);g.globalAlpha=1}
}
function paintPilot(w,h){
 const f=flight;if(f.view!=='cockpit'||keys.has('KeyV'))return;
 const hull=ship(),fit=cockpitFit(hull),im=Art.image(fit.path);
 if(!im)return;
 const g=pen;g.save();g.translate(w/2,h/2);g.rotate(f.roll*.023);
 // Preserve aspect on phones by cropping the sides, keeping the physical console legible.
 const width=Math.max(w,h*1.22)*fit.zoom,height=h*fit.zoom;
 g.translate(-width*(.5+fit.seat),-height*.5);g.scale(width,height);
 g.drawImage(im,0,0,1,1);cockpitHardware(g,fit);cockpitConsole(g,hull,fit);g.restore();
}
