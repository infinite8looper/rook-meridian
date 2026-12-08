'use strict';

// Bw07.ini surveyed fixes and yaw. All installations use gasminer_co_01.
const veil19MinerFixes=[
 [-20528,0,16682,40],
 [-17351,0,13523,40],
 [-20793,0,20924,50],
 [-21322,0,13523,-50],
 [-17969,0,-9310,0],
 [-20881,0,-13552,65],
 [-16998,0,-17162,0],
 [-10997,0,-12018,-65],
 [-15939,0,-13281,-45],
 [-14527,0,-8137,-55],
 [-17969,0,-11657,35],
 [-22205,0,-9761,-55],
 [-28131,-156,4779,-95],
 [-22999,0,6032,80],
 [-25206,0,7657,-80],
 [-23529,0,1881,-130],
];
// Root hardpoint measurements in metres. The shell and fittings are original geometry.
const veil19MinerDocks=[
 {mount:[0.113,-8.766,-254.336],p1:[0.113,-8.766,-311.215],p2:[0.113,-8.766,-377.811],out:[0,0,-1.0]},
 {mount:[0.113,-8.766,257.32],p1:[0.113,-8.766,313.749],p2:[0.113,-8.766,380.345],out:[0,0,1.0]},
 {mount:[-127.189,0.671,131.58],p1:[-325.555,0.671,131.58],p2:[-415.308,0.671,131.58],out:[-1.0,0,0]},
 {mount:[127.558,0.305,131.58],p1:[326.167,0.305,131.58],p2:[416.464,0.305,131.58],out:[1.0,0,0]},
 {mount:[128.785,0.32,-58.345],p1:[326.192,0.32,-58.345],p2:[417.18,0.32,-58.345],out:[1.0,0,0]},
 {mount:[-127.148,0.679,-58.345],p1:[-324.178,0.679,-58.345],p2:[-414.348,0.679,-58.345],out:[-1.0,0,0]},
];
const veil19RefinerySeats=[
 [[-79.473,0.052,-179.56],[-1.0,0,0],[0,0,-1.0]],
 [[0.065,118.47,134.61],[0,1.0,0],[0,0,1.0]],
 [[-0.116,-118.411,134.61],[0,-1.0,0],[0,0,1.0]],
 [[79.422,0.008,-179.56],[1.0,0,0],[0,0,-1.0]],
 [[0.065,55.84,-297.409],[0,1.0,0],[0,0,-1.0]],
 [[-0.116,-55.889,-297.409],[0,-1.0,0],[0,0,-1.0]],
 [[55.913,0.008,297.727],[1.0,0,0],[0,0,1.0]],
 [[-55.902,0.052,297.727],[-1.0,0,0],[0,0,1.0]],
];
const veil19RefineryBeacons=[
 [0.285,231.491,-257.555],
 [0.285,55.881,-307.693],
 [0.285,-56.002,-307.693],
 [55.764,-0.002,-307.693],
 [-55.756,-0.003,-307.693],
 [-55.756,-0.002,307.91],
 [0.285,55.881,307.91],
 [55.764,-0.002,307.91],
 [0.285,-56.002,307.91],
 [0.285,119.162,-85.986],
 [0.285,-117.627,-85.986],
 [118.679,0.767,-85.986],
 [-118.109,0.767,-85.986],
 [118.679,0.767,152.913],
 [-118.109,0.767,152.913],
 [0.285,-117.627,152.913],
 [0.285,119.162,152.913],
 [-120.562,-0.002,0.413],
 [-120.562,-0.002,71.469],
 [120.39,-0.002,71.469],
 [120.39,-0.002,0.412],
];
// The plume axes are the outward -X columns at HpFx01 through HpFx06.
const veil19RefineryVents=[
 [[-.590,144.099,35.090],[0,1,0]], [[-.590,-143.642,35.263],[0,-1,0]],
 [[-107.121,59.093,35.263],[-.866025,.5,0]], [[106.528,59.093,35.263],[.866025,.5,0]],
 [[106.528,-58.394,35.263],[.866025,-.5,0]], [[-107.121,-58.394,35.263],[-.866025,-.5,0]]
];

function veil19RigName(i){return 'Hiryu fuel extractor '+String(i).padStart(2,'0')}
function fitGuildGasMiner(port,serial){
 return Object.assign(port,{veil19Miner:serial,r:248.356,scale:1,shield:0,owner:'Gas Miners Guild',faction:'Gas Miners Guild',
  vesselClass:serial?'H-fuel extractor':'Gas miners’ terminal',damageId:'station/'+p.system+'/'+port.name,
  stationGuns:veil19RefinerySeats.map(()=>3),gunIndex:reliefGunIndex(true)});
}
function placeVeil19Miners(terminal){
 fitGuildGasMiner(terminal,0);
 for(const [i,[x,y,z,yaw]] of veil19MinerFixes.entries()){
  const port=add('station',veil19RigName(i+1),veil19Point([x,y,z]),{yaw:yaw*Math.PI/180});
  fitGuildGasMiner(port,i+1);
 }
}
function veil19MinerAdmits(port,mooring){if(port.winterRig)return mooring==='medium'||mooring==='large';return mooring==='medium'||(!mooring&&!port.veil19Miner)}
function veil19MinerSlots(port,craft){
 const mooring=(craft===flight?ship():craft).mooring;
 if(port.winterRig)return mooring==='large'?[6]:[2,3,4,5];
 return mooring==='medium'||port.veil19Miner?[2,3,4,5]:[0,1];
}
function veil19Slot(port,craft){
 const slots=veil19MinerSlots(port,craft),assigned=craft===flight?p.cobaltBay:craft.harborBay;
 return slots.includes(assigned)?assigned:slots[0];
}
function localGasWorks(){
 if(chartedVeil()&&p.veil13FreightSurvey&&independentExtractionPilot())return ['veil13Refineries','veil13GunRounds'];
 if(p.system==='Sigma-19'&&p.veil19CloudSurvey)return ['veil19Refineries','veil19GunRounds'];
 if(p.system==='Hokkaido'&&p.winterGasSurvey)return ['winterRefineries','winterGunRounds'];
 return null;
}
function saveVeil19Refineries(){
 const keys=localGasWorks();if(!keys)return;
 const [stations,rounds]=keys;p[stations]={};
 for(const e of world.filter(isGasRefinery)){
  p[stations][e.name]={...saveRift5Battery(e),doors:saveCobaltDoors(e),visitors:saveCobaltVisitors(e)};
 }
 p[rounds]=bolts.filter(b=>b.iceGunSource&&b.age<b.ttl).map(({source,victim,gunSpec,...round})=>round);
}
function restoreVeil19Refineries(restore,arrival){
 const keys=localGasWorks();if(!keys)return;
 const [stations,shotKey]=keys,rounds=p[shotKey];delete p[shotKey];
 for(const e of world.filter(isGasRefinery)){
  const state=p[stations]?.[e.name];if(!state)continue;
  restoreRift5Battery(e,state,restore&&!arrival);
  if(restore&&!arrival){restoreCobaltVisitors(e,state.visitors);restoreCobaltDoors(e,state.doors)}
 }
 if(restore&&!arrival)restoreRift5Rounds(rounds);
}
// Annular bulkheads form two open receiving mouths. Paired helices carry hot
// return gas past the centre bank. Model coordinates and fittings are metres.
function buildVeil19PressureHull(fine,{mesh,join,recess,quad,tube}){
 const m=mesh(),n=fine?56:28;m.wearFaces=[];
 const steel='#71858b',slate='#40545f',oxide='#a16d4c',light='#b9b3a1',seam='#324653',copper='#a78868';
 const ring=(z,r)=>Array.from({length:n},(_,i)=>[r*Math.cos(2*Math.PI*i/n),r*Math.sin(2*Math.PI*i/n),z]);
 const profile=[[-308,55],[-288,56],[-258,65],[-233,63],[-199,75],[-178,78],[-132,92],[-92,111],[-84,117],[-77,108],
  [-56,112],[-20,99],[0,118],[8,111],[64,111],[72,118],[86,101],[124,110],[135,116],[151,117],[162,104],[184,90],[222,76],[254,67],[279,56],[308,55]];
 for(let j=1;j<profile.length;j++){
  const [a,ra]=profile[j-1],[b,rb]=profile[j],first=m.n.length;
  join(m,ring(a,ra),ring(b,rb),[slate,steel,'#747b73',seam,steel][j%5]);
  for(let face=first/9;face<m.p.length/9;face++){
   const panel=Math.floor((face-first/9)/2);
   m.wearFaces[face]=2*(1+(j*13+panel)%126);
  }
  // Interpolate the rolled skin around its circumference, retaining the
  // distinct angled shoulders and flange edges between axial profiles.
  for(let k=first;k<m.n.length;k+=3){
   const r=Math.hypot(m.p[k],m.p[k+1]),normal=V.unit([m.p[k]/r,m.p[k+1]/r,-(rb-ra)/(b-a)]);
   m.n[k]=normal[0];m.n[k+1]=normal[1];m.n[k+2]=normal[2];
  }
 }
 for(const side of [-1,1]){
  const z=side*308,edge=ring(z,55),inner=ring(z,31),rear=ring(side*231,28);
  for(let j=0;j<n;j++){const k=(j+1)%n;quad(m,edge[j],edge[k],inner[k],inner[j],j%5?steel:oxide,0,[0,0,z-side*2])}
  recess(m,inner,rear,seam);
  tube(m,[0,0,side*227],[0,0,side*230],28,28,slate,24);
  if(fine)for(let j=0;j<12;j++){
   const a=j*Math.PI/6,x=39*Math.cos(a),y=39*Math.sin(a);
   tube(m,[x,y,z],[x,y,z+side*1.1],2.4,2.4,j%3?light:'#f6e0a0',6,j%3?0:.5);
  }
 }
 return m;
}
function buildVeil19Pipework(fine,{mesh,box,tube}){
 if(fine)tube=rolledRefineryTube(tube);
 const m=mesh(),steel='#71858b',slate='#40545f',oxide='#a16d4c',light='#b9b3a1',copper='#a78868';
 const circle=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z];
 // Exposed longitudinal feed pipes, heat exchangers and inspection manifolds.
 for(let j=0;j<(fine?16:8);j++){
  const a=j*2*Math.PI/(fine?16:8);
  for(const [za,ra,zb,rb] of [[-280,56,-180,78],[-174,78,-92,111],[-78,111,-60,115],[76,116,127,111],[165,106,271,60]]){
   const lo=circle(a,ra,za),hi=circle(a,rb,zb),axis=V.unit(V.sub(hi,lo));
   tube(m,lo,hi,fine?2.5:3,2.5,j%3?copper:steel,fine?14:6);
   if(fine)for(const [point,direction] of [[lo,-1],[hi,1]]){
    // Return each main into the pressure shell through a bend and a packing
    // gland. An exposed cut pipe would vent the entire circuit.
    const radial=[Math.cos(a),Math.sin(a),0],bend=V.add(point,V.mul(axis,2.8*direction));
    const turn=V.add(bend,V.mul(radial,-2.8)),seat=V.add(turn,V.mul(radial,-9));
    tube(m,point,bend,2.5,2.5,copper,12);tube(m,bend,turn,2.5,2.5,copper,12);
    tube(m,turn,seat,2.5,2.7,slate,12);
    tube(m,V.sub(point,V.mul(axis,direction*1.8)),point,3.15,3.15,steel,12);
   }
   if(fine&&(zb-za)>40)for(const f of [.24,.72]){
    const mid=V.mix(lo,hi,f),foot=V.sub(mid,V.mul([Math.cos(a),Math.sin(a),0],4));
    tube(m,foot,mid,3.4,3,'#586267',8);
    tube(m,V.sub(mid,V.mul(axis,.72)),V.add(mid,V.mul(axis,.72)),3.1,3.1,'#a5a99d',10);
   }
  }
  if(fine){
   const start=circle(a+.016,110,7),end=circle(a+.016,110,65);
   tube(m,start,end,4.5,4.5,slate,10);
   for(const z of [11,24,39,54,61])tube(m,circle(a+.016,110,z),circle(a+.016,110,z+1.6),4.9,4.9,light,8);
  }
 }
 // Heat exchanger pods sit in bolted saddles. Adjacent flasks are separated
 // by a service aisle. The walkway follows the changing shell radius.
 if(fine)for(let i=0;i<4;i++){
  const a=(.5+i)*Math.PI/2,axis=[Math.cos(a),Math.sin(a),0],side=[-axis[1],axis[0],0];
  const site=(r,across,z)=>V.add([axis[0]*r,axis[1]*r,z],V.mul(side,across));
  for(const z of [-42,-1]){
   tube(m,site(101,-20,z),site(118,-20,z),2.7,2.7,slate,8);
   tube(m,site(101,20,z),site(118,20,z),2.7,2.7,slate,8);
   tube(m,site(117,-22,z),site(117,22,z),2.3,2.3,steel,8);
  }
  for(const across of [-13,0,13]){
   tube(m,site(119,across,-45),site(119,across,-41),3,5.5,oxide,12);
   tube(m,site(119,across,-41),site(119,across,-2),5.5,5.5,light,12);
   tube(m,site(119,across,-2),site(119,across,2),5.5,2.5,oxide,12);
   for(const z of [-34,-9])tube(m,site(119,across,z),site(119,across,z+2),6,6,slate,12);
  }
  for(const z of [-230,-211,-192,-173,-154,-135,-116]){
   const r=65+(z+230)*.29;
   tube(m,site(r-3,-7,z),site(r+7,-7,z),1,1,steel,6);
   tube(m,site(r+7,-8,z),site(r+7,8,z),1.1,1.1,light,6);
  }
  for(const across of [-7,7])tube(m,site(72,across,-230),site(105,across,-116),1.3,1.3,copper,7);
 }
 // Braced communications mast and an enclosed lamp-house above the forward lock.
 const mast=[.285,231.491,-257.555];for(const s of [-1,1]){
  tube(m,[s*22,51,-265],mast,3.7,.9,slate,8);
  tube(m,[s*19,52,-236],[0,187,-257],2.8,1.3,steel,8);
 }
 for(let j=0;j<6;j++){const y=62+24*j,w=(230-y)/9;box(m,[0,y,-257],[w*2,1.7,7],light);tube(m,[-w,y,-257],[w-2.7,y+24,-257],1,1,copper,5)}
 for(const [p,up] of veil19RefinerySeats)tube(m,V.sub(p,V.mul(up,9)),p,10,8,steel,14);
 for(const d of veil19MinerDocks.slice(2)){
  const p=d.mount,u=d.out;if(fine)fitRefineryFlange(m,p,u,tube);
  tube(m,V.sub(p,V.mul(u,27)),p,10,6.5,light,14);tube(m,V.sub(p,V.mul(u,6)),p,8,6,oxide,14);
 }
 for(const [p,axis] of veil19RefineryVents){
  tube(m,V.sub(p,V.mul(axis,26)),p,14,19,slate,16);
  tube(m,V.sub(p,V.mul(axis,2)),p,19.5,19.5,copper,16);
  tube(m,p,V.add(p,V.mul(axis,.35)),16,16,'#293c44',16);
  if(fine)for(let j=-2;j<=2;j++) {
   const mid=V.add(p,V.mul(axis,.6)),side=[-axis[1],axis[0],0],spread=Math.sqrt(220-(j*5)**2);
   tube(m,V.add(V.add(mid,[0,0,j*5]),V.mul(side,-spread)),V.add(V.add(mid,[0,0,j*5]),V.mul(side,spread)),.65,.65,steel,6);
  }
 }
 if(fine)for(const p of veil19RefineryBeacons)box(m,p,[3,2.4,3],'#7ab694',.36);
 return m;
}
function visitVeil19Miner(port,r,rot,range=0,t=worldClock){
 if(port.winterRig){visitWinterGasRig(port,r,rot,range,t);return}
 const fine=range<2300;
 const serial=port.veil19Miner+(port.veil13Rig?32:0),hullFinish={mode:31,refinery:[serial,0],hullFinish:hullFinishForRefinery(serial)},workshop={mode:31,refinery:[serial,1]},hardware={mode:31,refinery:[serial,2]};
 r.mesh('Veil-19 refinery '+fine,()=>Landmarks.veil19Miner(fine),port.pos,1,rot,hullFinish);
 r.mesh('Refinery pipework '+fine,()=>Landmarks.refineryPipework(fine),port.pos,1,rot,hardware);
 for(const bank of [0,1]){
  const local=refineryWorkshopPose(serial,bank),pos=mountToWorld(local.pos,port.pos,rot,1),axes=local.basis.map(axis=>worldWeaponAxis(axis,rot));
  r.mesh('Refinery process skid '+[serial,bank,fine],()=>Landmarks.refineryWorkshop(serial,bank,fine),pos,1,axes,workshop);
 }
 if(!fine)return;
 // A radial back frame ties each nameplate to the load-bearing shell.
 for(const side of [-1,1]){
  const pos=mountToWorld([side*118.3,0,23],port.pos,rot,1),axes=[V.mul(rot[2],-side),rot[1],V.mul(rot[0],side)];
  r.mesh('Refinery registry '+port.veil19Miner,()=>Landmarks.refineryPlate(port.veil19Miner),pos,1,axes,hardware);
 }
 visitRift5StationGuns(port,r,rot);
 for(const i of veil19MinerDocks.keys()){
  const frame=cobaltDockFrame(port,i,null);
  if(i<2){
   // Field units carry pressure blanks where the public terminal has sliding leaves.
   const open=port.veil19Miner?0:shutterOpening(port,i);
   for(const side of [-1,1]){
    // Sc_open dock1/2 uses opposed vertical prismatic rails.
    const y=side>0?12.010+19.192*open:-11.693-19.457*open;
    const pt=mountToWorld([i===0?.078:.002,y,i===0?-289.993:290.252],port.pos,rot,1);
    r.mesh('Refinery shutter',()=>Landmarks.refineryShutter(),pt,1,frame.basis,hardware);
   }
  }else visitFreightJaws(r,'refinery medium jaw',frame.mount,frame.basis,3.8,cobaltJawClosure(port,i));
 }
 if(!r.glow)return;
 const at=p=>mountToWorld(p,port.pos,rot,1);
 const pulse=clamp((Math.sin(t*2.4+port.veil19Miner*.41)+.25)*2,0,1);
 if(pulse>.025)for(const p of veil19RefineryBeacons)r.glow(at(p),'#75ffc1',3.5*pulse);
 for(const [i,[p,axis]] of veil19RefineryVents.entries()){
  const out=i<2;
  for(let j=0;j<4;j++){
   const phase=(t*(out?.6:.43)+j/4+i*.11)%1,offset=out?phase:1-phase;
   const q=V.add(p,V.mul(axis,1+offset*(out?29:16)));
   const spread=out?9+offset*23:11+offset*16,alpha=(out?.39:.19)*Math.sin(phase*Math.PI);
   r.card?.('vent-smoke/'+(i+j)%3,at(q),spread,i*1.73+phase*.5,j%2?-1:1,alpha);
  }
 }
}
function dockedVeil19Field(){return (p.system==='Sigma-13'||p.system==='Sigma-19'||p.system==='Hokkaido')&&p.port&&world.find(e=>fieldGasRefinery(e)&&e.name===p.port)}
function renderVeil19Transfer(port){
 const frame=berthFrame(port),b=frame.basis;
 Object.assign(flight,{pos:frame.inside.slice(),direction:[V.mul(b[0],-1),b[1],V.mul(b[2],-1)],vel:[0,0,0],speed:0,throttle:0});
 renderWorld(cobaltMoorCamera(port),true,r=>drawPilotHull(r));
}
function showVeil19FuelCounter(port){
 mode='station';page='station';lastPortTab='market';setBackdrop('');
 shell(ship().mooring==='large'?'Large freight moor':'Medium freight moor',port.name,counterBody('goods'),'H-fuel transfer · coupling '+('ABCDEFG'[cobaltBaySlot(flight,port)]),'','');
 overlay.style.display='none';mountViewer();renderVeil19Transfer(port);
}
function buildRefineryShutter({mesh,box}){
 const m=mesh();box(m,[0,0,0],[63,24.2,3.4],'#627177');
 for(let j=-3;j<=3;j++)box(m,[j*8,0,2],[2,21,1.2],Math.abs(j)===2?'#c69a5c':'#849196');
 box(m,[0,-7,2.1],[60,1.5,1.5],'#a4a697');return m;
}
// Riveted registry plates with a stencilled survey number and repairs specific
// to each pressure vessel. Fit them to the seam between the central manifolds.
function buildRefineryPlate(serial,{mesh,box}){
 const m=mesh(),digits=String(serial).padStart(2,'0'),paint=['#78919a','#7f897d','#947e6d'][serial%3];
 box(m,[0,0,0],[25,13,1.1],paint);
 for(const x of [-10,10])for(const y of [-4,4])box(m,[x,y,-4.7],[2,2,9.6],'#52636a');
 const layout=[[0,3.7,4,.65],[2,1.8,.65,3.2],[2,-1.8,.65,3.2],[0,-3.7,4,.65],[-2,-1.8,.65,3.2],[-2,1.8,.65,3.2],[0,0,4,.65]];
 const segments=['012345','12','01643','01236','5126','05623','056432','012','0123456','012356'];
 for(let j=0;j<2;j++)for(const k of segments[Number(digits[j])]){
  const [x,y,w,h]=layout[k];box(m,[-x-(j-.5)*6,y,.61],[w,h,.18],'#e7d9ad');
 }
 for(const x of [-11.1,11.1])for(const y of [-5.4,5.4])box(m,[x,y,.7],[.65,.65,.55],'#444e4d');
 for(let j=0;j<4;j++){
  const x=8.4+Math.sin(j+serial)*2,y=Math.cos(2*j+serial)*4;
  box(m,[x,y,.62],[.6+(j%3)*.3,.18,.16],'#473f37');
 }
 return m;
}
