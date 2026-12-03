'use strict';

// Leeds system survey. Ports and relay centers use flight metres.
const greyhavenPorts=[
 ['Leeds',16369,36660,0],
 ['Stokes Mining Station',37995,-19398,0],
 ['Battleship Ridings',28738,-51293,-30],
 ['Glasgow Outpost',39528,-67988,0],
 ['LD-14',-18641,-52736,-135],
 ['Durham Border Station',1083,86933,0],
 ['hole:New London',-29014,60437,0],
 ['gate:New London',1321,89533,-10],
 ['hole:Manchester',49455,62448,45],
 ['hole:Cambridge',-8340,63056,-60],
 ['hole:Dublin',-44140,37485,0],
 ['hole:Edinburgh',-48372,-64467,-90],
 ['gate:Edinburgh',-89546,31774,-92],
 ['gate:Tau-31',40887,-69523,160],
 ['hole:Magellan',33043,50098,55]
];
const greyhavenLanes=[
 {from:'Leeds',to:'gate:New London',rings:[[11224,40474],[9743,47826],[8261,55178],[6780,62531],[5299,69883],[3818,77235],[2336,84587]]},
 {from:'Leeds',to:'Stokes Mining Station',rings:[[14521,30571],[17618,23741],[20715,16910],[23812,10079],[26908,3248],[30005,-3583],[33102,-10414],[36199,-17244]]},
 {from:'Stokes Mining Station',to:'gate:Tau-31',rings:[[37182,-21598],[37710,-29079],[38239,-36561],[38767,-44042],[39296,-51523],[39825,-59005],[40353,-66486]]},
 {from:'gate:Edinburgh',to:'Leeds',rings:[[-86963,31867],[-79469,32165],[-71975,32463],[-64480,32760],[-56986,33058],[-49492,33356],[-41998,33653],[-34504,33951],[-27010,34249],[-19516,34546],[-12022,34844],[-4528,35142],[2966,35439],[10460,35737]]},
 {from:'Stokes Mining Station',to:'LD-14',rings:[[34803,-20002],[28391,-23892],[21979,-27781],[15566,-31671],[9154,-35561],[2742,-39451],[-3671,-43341],[-10083,-47231],[-16496,-51121]]}
];
function placeSurveyPorts(ports){
 for(const [name,x,z,yaw,y=0] of ports){
  const port=laneRoutePort(name);
  if(!port)continue;
  port.pos=[x,y,z];port.yaw=yaw*Math.PI/180;
 }
}
function placeGreyhavenPorts(){
 if(p.system!=='Leeds'||!p.greyhavenSurvey)return;
 placeSurveyPorts(greyhavenPorts);
 const planet=laneRoutePort('Leeds');
 planet.r=planet.scale=3000;planet.landingRing=[13215,0,35862];planet.texture='greyhaven';
}
function placeGreyhavenHorizon(restore,arrival){
 if(p.system!=='Leeds'||!p.greyhavenSurvey)return;
 if(!p.greyhavenHorizon&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 p.greyhavenHorizon=1;
 placeChartedPlanet(laneRoutePort('Leeds'),48000,1.06,-.22);
}
function placeGreyhavenSmog(){
 hazardZones.push({name:'East Greyhaven smog',kind:'smog',pos:[48525,0,59572],axes:[25000,10000,20000],
  cos:Math.cos(30*Math.PI/180),sin:Math.sin(30*Math.PI/180),color:'#44210f',visibility:2000,
  pockets:[{pos:[34583,0,57636],r:2500,edge:.2,visibility:9000},
   {pos:[44416,0,61002],r:1500,edge:.2,visibility:9000},
   {pos:[46413,0,58401],r:1500,edge:.2,visibility:9000},
   {pos:[48593,0,55955],r:1500,edge:.2,visibility:9000}]});
 hazardZones.push({name:'West Greyhaven smog',kind:'smog',pos:[-29625,0,51943],axes:[30000,15000,25000],
  cos:Math.cos(90*Math.PI/180),sin:Math.sin(90*Math.PI/180),color:'#44210f',visibility:1250,
  pockets:[{pos:[-23220,0,61475],r:4000,edge:.2,visibility:9000},
   {pos:[-30005,0,51123],r:1500,edge:.2,visibility:9000}]});
}
function greyhavenApproach(){
 return p?.system==='Leeds'&&step()?.refugeRoom==='tobin'&&p.mission.greyhavenArrival;
}
function updateGreyhavenArrival(){
 const approach=greyhavenApproach();if(!approach||p.port)return;
 const planet=laneRoutePort('Leeds');
 if(dist(flight.pos,[32883,0,50064])>2000)queueFlightOrders(approach,'outlawNews');
 if(!approach.clearance&&dist(flight.pos,chartOrigin(planet))<=5000){
  approach.clearance=true;
  for(const faction of ['Liberty Security Force','Liberty Navy','Liberty Police, Inc.','Rheinland Military','Bounty Hunters Guild'])p.rep[faction]=-90;
  p.rep['Lane Hackers']=0;
  queueFlightOrders(approach,'quietApproach');notify('Greyhaven · planetary ring cleared');save();
 }
 playFlightOrders(approach,wayfarerTalk,greyhavenLineSeconds);
}
const greyhavenLineSeconds={outlawNews:8.0,quietApproach:7.12};
function greyhavenEscortRing(bell){
 if(p.system!=='Leeds'||!p.greyhavenSurvey)return null;
 const route=bell?'gate:Edinburgh → Leeds':'Leeds → gate:New London';
 return gridRing([route,bell?6:2]);
}
function escortLaneMarker(e){
 return e?{route:e.laneRoute,leg:e.laneLeg,...(e.gridIndex!=null?{index:e.gridIndex}:{})}:null;
}
function resolveEscortLane(marker){
 return marker?.index!=null?gridRing([marker.route,marker.index]):marker&&escapeLane(marker.route,marker.leg);
}
function finishGreyhavenShop(){
 const visit=greyhavenApproach();
 if(!visit?.counter||!p.port)return false;
 delete visit.counter;settleTobinStanding();progressStage();return true;
}

const greyhavenSurrenderFix=[37875,87,7730],greyhavenHomeApproach=[7890,25,56125];
function releaseGreyhavenWing(s){
 const wing=[];
 for(const [i,role] of ['defector0','defector1'].entries()){
  const e=expeditionShip(role);if(!e)continue;
  e.greyhavenSurrender=i;delete e.expeditionRole;
  e.health=Math.max(.7*e.maxHealth,e.health);e.mission=true;
  wing[i]={name:e.name,pos:e.pos.slice(),yaw:e.yaw,pitch:e.pitch,health:e.health,shield:e.shield};
  s.lost.push(role);delete s.ships[role];
 }
 p.mission.greyhavenWing=wing;s.homeFlight.released=true;save();
}
function restoreGreyhavenWing(){
 if(p.system!=='Leeds'||p.port||!p.mission?.greyhavenWing)return;
 for(const [i,record] of p.mission.greyhavenWing.entries()){
  if(record)add('traffic',record.name,record.pos.slice(),{model:15,scale:3,r:8,maxHealth:390,mission:true,greyhavenSurrender:i,faction:'Rheinland Military',gunIndex:6,yaw:record.yaw,pitch:record.pitch,health:record.health,shield:record.shield});
 }
}
function moveGreyhavenWing(e,dt){
 const record=p.mission?.greyhavenWing?.[e.greyhavenSurrender];if(!record)return false;
 const dest=V.add(greyhavenSurrenderFix,e.greyhavenSurrender?[-45,0,14]:[0,0,0]);
 const planet=laneRoutePort('Leeds'),offset=V.sub(e.pos,planet.pos),clearance=(e.r||8)+70;
 // A defector saved on the earlier straight course can already be underground.
 if(V.len(offset)<planet.r+clearance)e.pos=V.add(planet.pos,V.mul(V.len(offset)?V.unit(offset):[0,1,0],planet.r+clearance));
 const direction=V.unit(V.sub(dest,e.pos));
 const blocked=V.dot(direction,V.sub(planet.pos,e.pos))>0&&segmentGap(e.pos,dest,planet.pos)<planet.r+clearance;
 const next=blocked?tangentFlightPoint(planet.pos,planet.r,e.pos,direction,clearance,true):dest;
 if(dist(e.pos,dest)>60)steerPatrol(e,next,440,dt);else e.vel=[0,0,0];
 Object.assign(record,{pos:e.pos,yaw:e.yaw,pitch:e.pitch,health:e.health,shield:e.shield});return true;
}
function updateGreyhavenHome(s){
 const run=s.homeFlight,planet=laneRoutePort('Leeds');
 if(s.phase==='start'){
  queueFlightOrders(run,'homeThanks','homeFarewell','surrender','homeLane','homeAsk','homeTobin');
  if(run.heard.includes('surrender')&&!run.released)releaseGreyhavenWing(s);
  if(run.heard.includes('homeLane')&&!run.marked){run.marked=true;selectExpedition();save()}
  if(run.heard.includes('homeTobin')&&dist(flight.pos,greyhavenHomeApproach)<=3000)queueFlightOrders(run,'homeBoard');
  if(run.heard.includes('homeBoard')&&!run.open){run.open=true;selectExpedition();save()}
  if(run.marked&&planet&&dist(flight.pos,planet.landingRing)<=4000)expeditionPhase('orbit');
 }
 if(s.phase==='orbit'){
  queueFlightOrders(run,'homeSafe','homeMeet');
  if(run.heard.includes('homeMeet')){finishExpeditionLeg();return}
 }
 playFlightOrders(run,quillTalk);
}

const tobinHomeLines=['shopWait','host','shopKnight','shopRaised','shopTease','shopClear','intro','shopStranger','shopRefuge','shelter','shopStone','shopRack','notes','shopSearch','shopKnew','shopWork','thanks','shopCost','shopCoat','shopJoke','shopLast'];
function showTobinHome(){
 const m=p.mission,visit=m.shopVisit,key=tobinHomeLines[m.quillLine||0],[actor,line]=quillTalk[key];
 const panel=key==='shopRack',last=key==='shopLast';
 const art=panel?'tobin-repair-mat':key==='shopClear'?'tobin-back-door':['shopWait','shopCoat','shopJoke','shopLast'].includes(key)?'tobin-workshop':'tobin-visitors';
 mode='station';page='station';lastPortTab='expedition';clearTimeout(notify.timer);$('#toast').classList.remove('show');setStoryBackdrop(art);
 backdrop.classList.add('golden-ground-art');const camera=backdrop.querySelector('.story-camera');
 const cast=art==='tobin-visitors'?{'Mara Senet':14,'Elias Rook':33,Kade:48,Tobin:85}:{'Mara Senet':43,'Elias Rook':25,Tobin:76};
 camera?.style.setProperty('--subject',(panel?50:cast[actor]??50)+'%');camera?.style.setProperty('--framing',panel?1:1.055);
 if(key==='shopClear'&&camera&&!camera.querySelector('.tobin-rain')&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  const rain=document.createElement('canvas');rain.className='tobin-rain';rain.setAttribute('aria-hidden','true');camera.appendChild(rain);
 }
 ui.className='hearth-meeting golden-visit'+(panel?' tobin-inspection':'');
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Greyhaven</span><h1>Tobin’s equipment shop</h1></div>'+button('Flight menu','pause','smallBtn')+'</header>'+
  (panel?modelViewerControls(''):'')+'<section class="hearth-dialogue"><span class="eyebrow">'+esc(actor)+'</span><p>'+esc(line)+'</p><div class="actions">'+
  button(panel?'Sign the panels over to Senet':last?'Return to the concourse':'Continue','expedition:'+(panel?'receipt':'next'),'act primary')+'</div></section>';
 if(panel){counter.heading=-.21;counter.tilt=.26;counter.zoom=1;counter.spin=false;mountViewer(senetPanelEntry);if(counter.view){counter.view.workbench=true;viewerFrame(0)}}
 visit.age=0;ensurePadFocus();AudioDeck.speak(line,actor);save();
}
function updateTobinHome(dt){
 const m=p.mission,visit=m.shopVisit,key=tobinHomeLines[m.quillLine||0];
 if(key==='shopRack'){viewerFrame(dt);return}
 visit.age+=dt;
 if(key==='shopClear')drawTobinRain(visit.age);
 if(key!=='shopLast'&&visit.age>=Math.max(3.5,quillTalk[key][1].length*.065)&&!AudioDeck.isSpeaking())expeditionRoomAction('next');
}

function drawTobinRain(time){
 const canvas=backdrop.querySelector('.tobin-rain');if(!canvas)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const g=canvas.getContext('2d'),zoom=Math.max(w/1672,h/941);
 const x=parseFloat(getComputedStyle(canvas.parentNode).backgroundPositionX)/100;
 g.clearRect(0,0,w,h);g.save();g.translate((w-1672*zoom)*(Number.isFinite(x)?x:.5),(h-941*zoom)*.5);g.scale(zoom,zoom);
 // Only the exposed alley is wet. The jamb, figure, threshold and camera track together.
 g.beginPath();g.moveTo(1010,0);g.lineTo(1544,0);g.lineTo(1544,941);g.lineTo(1000,941);g.closePath();g.clip();
 g.lineWidth=1.1;g.strokeStyle='rgba(190,211,227,.30)';g.beginPath();
 for(let i=0;i<65;i++){
  const y=(i*97+time*(270+i%7*32))%960-15,px=1000+(i*137+y*.095)%550;
  g.moveTo(px,y);g.lineTo(px+1.3,y+7+i%6);
 }
 g.stroke();
 const beat=time%2.6;
 if(beat<.11||beat>.3&&beat<.41){g.fillStyle='#ffd5a2';g.beginPath();g.arc(1361,258,2.2,0,Math.PI*2);g.fill()}
 g.restore();
}

function drawTobinRack(view){
 const r=modelRenderer,tilt=clamp(counter.tilt,.08,.76);
 const aspect=Math.max(.35,view.el.clientWidth/Math.max(1,view.el.clientHeight));
 const range=5.7/Math.min(1,aspect/.95)/counter.zoom;
 const cam=lookAt([0,Math.sin(tilt)*range,Math.cos(tilt)*range],[0,-.09,0],.84);
 r.begin(cam,null,'#583d2d',.98);
 r.mesh(view.key,view.mesh,[0,0,0],1,V.basis(counter.heading,0,0),13,'#e6cba4',view.texture);
 r.finish();
 const foot=r.project([0,-1.14,0]),left=r.project([-1.42,-1.14,0]);
 view.el.style.setProperty('--rack-base',foot.y*100+'%');view.el.style.setProperty('--rack-width',Math.abs(foot.x-left.x)*194+'%');
}
