'use strict';

const walkerLight={pos:[-3333,-80000,-1042],directional:true};
const walkerPorts=[
 ['Freistadt Base',-5226,1560,-95],['Briesen Mining Facility',23171,6562,0],['Elbich Mining Facility',11248,-14323,180],
 ['gate:Omega-3',-31325,808,-93],['gate:Stuttgart',28289,866,92],['hole:Omega-5',-20361,16234,-45],['hole:Omega-11',22061,13376,45]
];
const walkerLanes=[
 {from:'gate:Omega-3',to:'Freistadt Base',rings:[[-28740,972],[-21247,1308],[-13755,1644],[-6262,1980]]},
 {from:'gate:Stuttgart',to:'Freistadt Base',rings:[[25779,846],[18284,1128],[10789,1410],[3295,1693],[-4200,1975]]}
];
const walkerCloud={name:'Saffron Bank',kind:'nebula',pos:[95,0,50],r:80000,color:'#643c0a',visibility:1700,cloudScatter:true,
 pockets:[{pos:[-5255,0,2015],r:4000,edge:.4,visibility:4000}]};
const walkerWrecks=[
 {name:'Five Bells',hull:'Armored Transport',scale:15,pos:[5689,-300,-11827],angles:[30,0,20],turret:['Starbeam Turret',6],fixedTurrets:3,cargo:['Silver',5],
  rumor:'“Five silver bars on the declaration. Nine turret positions on the hull. I stamped that manifest myself before the Five Bells left the mine.”',
  note:'Someone tied a brass handbell to each silver case. The wire on the fifth looks new. I wonder who checked it last.'},
 {name:'Cinder Kestrel',hull:'Centurion',pos:[-21113,100,10294],angles:[30,-20,10],gun:'Angelito Mk I',
  rumor:'“Three raiders went into the red gas on three different headings. Kestrel’s last call was a hundred metres above the chart plane.”',
  note:'The canopy faces the second ship. There is a scrap of flight tape over the signal lamp. Someone drew a bird on it in grease pencil.'},
 {name:'Cinder Linnet',hull:'Centurion',pos:[-21229,300,9045],angles:[30,10,20],gun:'Angelito Mk I',
  rumor:'“Linnet climbed above the other two. A pilot who only sweeps the traffic plane will miss her.”',
  note:'Three hundred metres up. The hatch is closed and both guns still point level with a horizon I cannot see from here.'},
 {name:'Cinder Lark',hull:'Centurion',pos:[-19608,0,8400],angles:[0,0,0],gun:'Angelito Mk I',
  rumor:'“Start east of the other two returns. Lark went in level. The mine crew could see her running lights for another shift.”',
  note:'Both guns stayed on their slides. A strip of white paint runs from the rescue latch to the cockpit. Even in this light I could pick it out.'},
 {name:'Aster Chain',hull:'Train',scale:32,pos:[10609,100,11799],angles:[0,0,0],fixedTurrets:6,pods:[5,5,5,4],cargo:['Engine Components',19],
  rumor:'“The train had four blue crates. When the manifest came back one component short I blamed the tally clerk. That was before the Aster stopped answering.”',
  note:'Four blue freight seals. I read five, five, five and four off the loading cards. The last crate was signed off by hand.'}
];
function chartedWalker(){return p.system==='Omega-7'&&!!p.outerWreckSurveys?.['Omega-7']}
function placeWalkerChart(restore,arrival){
 // A previous visit may have a pilot or a service train latched to a side
 // collar. Keep that entire visit on its old hull until a sector crossing.
 if(p.saffronMiningSurvey==null)p.saffronMiningSurvey=restore&&!arrival?0:1;
 // Keep the expansion world's landing ring beyond the original 80 km gas bank.
 const globe=world.find(e=>e.kind==='planet');if(globe)globe.pos=[70000,0,48000];
 world=world.filter(e=>!(e.kind==='rock'&&/^Asteroid \d+$/.test(e.name)));
 placeSurveyPorts(walkerPorts);placeWalkerWorks();placeSaffronTerminals(restore,arrival);placeFreightSearch();
 const sites=[
  [-3859,0,8456,160],[-2014,80,12214,125],[-9019,-180,12897,125],
  [3812,0,-4254,210],[11745,400,-7292,165],[11166,-375,-8214,210],[7347,-50,-6381,165],
  [24964,200,10126,165],[20004,-100,13980,210]
 ];
 for(const [i,[x,y,z,r]] of sites.entries())add('rock',i<3?'Cinder basalt outcrop':'Exposed mineral outcrop',[x,y,z],{
  walkerOutcrop:true,walkerGeology:i<3?'lava':'ore',ore:0,hp:Infinity,r,scale:r,model:i+2,spin:0,yaw:i*.81,roll:i*.62});

}
function drawFixedWreckTurrets(e,r,basis){
 const site=frontierSurveys[e.system||p.system][e.burialSerial-1];
 if(!site.fixedTurrets)return;
 if(site.transport){site.transport.drawGuns(e,r,basis);return}
 const index=U.guns.findIndex(g=>g.registry==='Starbeam Turret');
 const start=site.turret?.[1]||0;
 for(let j=0;j<site.fixedTurrets;j++){
  const socket=weaponSocketFrame(e.model,start+j,true,e.pos,basis,e.scale,site.pods?(e.podPaint?Models.wreckTransport(e.model,e.podPaint,true):Models.wreckTrain(false)):undefined);
  const ventral=(start+j)%2===1;
  if(site.pods){
   const seat=ventral?[V.mul(socket.basis[0],-1),V.mul(socket.basis[1],-1),socket.basis[2]]:socket.basis;
   r.mesh('train utility turret base',Items.mountBase,socket.anchor,1.35,seat);
   r.mesh('train utility turret cradle',Items.mountYoke,socket.anchor,1.35,seat);
   r.mesh('train utility turret gun',()=>Items.mountedWeapon(U.guns[index]),socket.anchor,1.35,seat);
  }else renderArticulatedWeapon(index,socket.anchor,socket.basis[2],socket.anchor,socket.basis,ventral,r,socket.shoe);
 }
}

const walkerPockets=[
 {field:'Hearthglass pocket',center:[4946,0,-11993],radius:4000,gas:[[.6,.2,-.2],[-.2,-.1,-.6],[.8,-.1,-.6],[.2,.5,.3]]},
 {field:'Copperwash pocket',center:[10166,0,13082],radius:5000,gas:[[.6,.2,-.2],[-.2,-.1,-.6],[.8,-.8,-.4],[-.4,.5,.6]]},
 {field:'Cinder pocket',center:[-19357,0,9629],radius:5000,gas:[[.6,.2,-.2],[.2,.8,.3],[.4,-.7,-.2],[-.3,-.3,.8],[-.2,-.1,-.6],[-.7,.4,-.4]]}
];
const walkerFields=[
 {field:'Hearthglass',center:[4474,0,-10118],radius:10000,pattern:'dry silver',reach:1400,empty:.5,
  clear:[[11276,0,-14687,800],[160,0,-6353,3800],[8679,0,-16587,2000],[4946,0,-11993,4000],[3777,0,-4258,700]]},
 {field:'Copperwash',center:[19286,0,4746],radius:12000,pattern:'dry copper',reach:1400,empty:.5,
  clear:[[23411,0,6933,1000],[22059,0,13382,500],[27780,0,995,2000],[18642,0,9231,4000],[20043,-100,13948,600]],lane:true},
 {field:'Old Cinder Drift',center:[-4021,0,14468],radius:8000,pattern:'lava',reach:1400,empty:.3},
 {field:'Union claim',center:[160,0,-6353],radius:3800,pattern:'ore',reach:1300,empty:.1,minerRoute:true},
 {field:'Silversmith claim',center:[8679,0,-16587],radius:2000,pattern:'ore',reach:1400,empty:.3},
 {field:'East Furnace claim',center:[18642,0,9231],radius:4000,pattern:'ore',reach:1400,empty:.1},
 ...walkerPockets.map(s=>({...s,reach:1300,empty:.3}))
];
const walkerSeams=[
 [-511,-8370,1500,'Silver',4],[2252,-6620,1500,'Copper',3],[-90,-4582,1500,'Cobalt',4],
 [8679,-16587,2000,'Silver',2],[19237,7176,1700,'Copper',2],[18902,10689,1800,'Cobalt',4],
 [10166,13082,5000,'Copper',2,8,12]
];
function insideWalkerClearing(site,pos,r){
 if(packetChannel(walkerPacketRoutes[1],pos,r))return true;
 if(p.saffronTerminalChart&&claimClearings.some(([entry,fix,face])=>segmentGap(entry,fix,pos)<245+r||segmentGap(fix,face,pos)<180+r))return true;
 if(site.clear?.some(([x,y,z,radius])=>dist(pos,[x,y,z])<radius+r))return true;
 if(site.lane){
  const bearing=92*Math.PI/180,x=pos[0]-10789,z=pos[2]-1410;
  if(Math.abs(x*Math.cos(bearing)-z*Math.sin(bearing))<260+r&&Math.abs(pos[1])<260+r&&Math.abs(x*Math.sin(bearing)+z*Math.cos(bearing))<15260+r)return true;
 }
 return site.minerRoute&&segmentGap([-5450,0,1001],[-1460,0,-7961],pos)<750+r;
}
function placeWalkerFields(){
 hazardZones=[walkerCloud];
 for(const site of walkerFields){
  const bounds={pos:site.center,r:site.radius};
  hazardZones.push({...bounds,name:site.field,kind:site.gas?'gas pocket':'asteroid field',surveyField:bounds,site});
 }
}
function updateWalkerDrift(dt){
 // Expired clouds become live again even after leaving the field or loading on another device.
 for(const [key,until] of Object.entries(p.walkerGasTimers||{}))if(until<=p.walkerGasTime)delete p.walkerGasTimers[key];
 const site=walkerFields.findLast(field=>dist(flight.pos,field.center)<field.radius&&!insideWalkerClearing(field,flight.pos,0));
 const previous=flight.walkerDrift||[];
 if(!site){
  if(previous.length){world=world.filter(e=>!e.walkerDrifter);delete flight.walkerDrift}
  return;
 }
 const pieces=driftingFragments(previous.slice(),dt,site.field,20,150,10,2);
 for(const [i,piece] of pieces.entries()){
  if(piece===previous[i]){
   if(piece.entity&&!piece.entity.dead){piece.entity.pos=piece.pos;piece.entity.shelfPitch=piece.roll}
   continue;
  }
  if(previous[i]?.entity)previous[i].entity.dead=true;
  if(insideWalkerClearing(site,piece.pos,piece.size)||world.some(e=>!e.dead&&(isFlightVessel(e)||isWalkerRig(e)||e.walkerBuilding||['station','rock','wreck','gate','hole'].includes(e.kind))&&dist(e.pos,piece.pos)<e.r+piece.size+2))continue;
  const seam=walkerSeams.find(([x,z,r])=>dist(piece.pos,[x,0,z])<r);
  const rand=seeded(site.field+'/'+piece.pos.join('/')),rich=seam&&rand()<1/seam[4];
  const count=rich?(seam[5]||1)+Math.floor(rand()*((seam[6]||1)-(seam[5]||1)+1)):0;
  piece.entity=add('rock',count?seam[3]+' nodule':'Drifting gangue',piece.pos,{walkerDrifter:true,walkerGeology:count?seam[3]:site.pattern||'ore',fieldRock:true,model:(i+3*piece.cycle)%24,
   r:piece.size,scale:piece.size,yaw:piece.yaw,shelfPitch:piece.roll,ore:count,good:seam?.[3]});
 }
 flight.walkerDrift=pieces;
}
function seedWalkerGas(site,id,center,solids){
 for(const [i,offset] of site.gas.entries()){
  const pos=V.add(center,V.mul(offset,200)),key='Omega-7/'+id+'/'+i;
  if(dist(pos,site.center)>site.radius||solids.some(e=>dist(pos,e.pos)<e.r+90))continue;
  add('hazard','Oxygen condensate',pos,{outerRockCell:id,walkerGas:key,hazardType:'gas',r:9,scale:2,
   health:18,trigger:80,blastRange:200,damage:60,rechargeAt:p.walkerGasTimers?.[key]||0});
 }
}

function poseWalkerPod(pod,wreck,age){
 const side=pod.trainBay%2?1:-1,q=clamp((age-.10*pod.trainBay)/1.6,0,1),apart=smoothStep(q);
 const local=[side*(.65+.80*apart),.035+.115*apart,pod.trainBay<2?-.715:.465];
 pod.pos=mountToWorld(local,wreck.pos,V.basis(wreck.yaw,wreck.pitch,wreck.roll),wreck.scale);
 pod.yaw=wreck.yaw+side*.065*apart;pod.pitch=wreck.pitch+.034*apart;pod.roll=wreck.roll+side*.082*apart;
}
function updateWalkerPods(dt){
 const state=p.outerWreckStores?.['Omega-7']?.[5];
 if(!state||state.bayReleaseAge==null||state.bayReleaseAge>=2)return;
 state.bayReleaseAge=Math.min(2,state.bayReleaseAge+dt);
 const wreck=world.find(e=>e.walkerWreck&&e.model===34);
 if(wreck)for(const pod of world)if(pod.trainBay!==undefined&&!pod.dead&&!pod.reeledFromWreck)poseWalkerPod(pod,wreck,state.bayReleaseAge);
}

// Pick a visible gap in the entire group. Circling the tangent of one rock can
// otherwise steer straight at the next rock on the same mineral seam.
function walkerPassage(auto,f,goal){
 const delta=V.sub(goal,f.pos),range=V.len(delta);
 if(range<15)return null;
 const reach=Math.min(range,Math.max(340,f.speed*1.65)),heading=V.mul(delta,1/range);
 if(f.walkerPass?.target===auto.id&&simTime<f.walkerPass.until&&dist(f.walkerPass.point,f.pos)>65)return f.walkerPass.point;
 const obstacles=[];
 for(const e of world){
  if(e.dead||e===auto||!(e.outerRockCell||e.walkerDrifter||e.walkerOutcrop)||e.walkerGas&&e.rechargeAt>(p.walkerGasTime||0))continue;
  const radius=e.walkerGas?e.trigger+12:e.r+Math.min(26,8+f.speed*.04);
  const center=V.sub(e.pos,f.pos),length=V.len(center);
  if(length<=reach+radius)obstacles.push({center,length,radius});
 }
 if(!obstacles.length)return null;
 function passageLength(axis){
  let clear=reach;
  for(const {center,length,radius} of obstacles){
   const along=V.dot(center,axis);if(along<=0||along-radius>=clear)continue;
   const perpendicular=Math.max(0,length*length-along*along);
   if(perpendicular<radius*radius)clear=Math.min(clear,Math.max(0,along-Math.sqrt(radius*radius-perpendicular)));
  }
  return clear;
 }
 if(passageLength(heading)>=reach){f.walkerPass=null;return null}
 const [right,up]=lookAt([0,0,0],heading).basis,current=V.basis(f.yaw,f.pitch)[2];
 let best=null,quality=-Infinity;
 for(const angle of [.21,.42,.7,1.05,1.45,2.05]){
  for(let i=0;i<12;i++){
   const az=i*Math.PI/6,side=V.add(V.mul(right,Math.cos(az)),V.mul(up,Math.sin(az)));
   const axis=V.add(V.mul(heading,Math.cos(angle)),V.mul(side,Math.sin(angle))),clear=passageLength(axis);
   const score=clear/reach+.40*V.dot(heading,axis)+.10*V.dot(current,axis);
   if(score>quality){quality=score;best={axis,clear}}
  }
  if(best.clear===reach)break;
 }
 const length=Math.max(28,Math.min(reach*.8,best.clear*.84)),point=V.add(f.pos,V.mul(best.axis,length));
 f.walkerPass={target:auto.id,point,until:simTime+Math.min(2,length/Math.max(30,f.speed))};return point;
}
