'use strict';

// Each entry pairs one dock_with installation with its own ast_solar_icecarbon_60.
// The sixth miner is a satellite attached to Nago Station with no public moor.
const drift29Extractors=[
 {slot:2,name:'Carbon Works Two',pos:[18590,143,42],yaw:-70,face:[18720,103,-15],angles:[5,70,-75],product:'Hydrocarbons'},
 {slot:4,name:'Carbon Works Four',pos:[19030,143,1477],yaw:-70,face:[19157,103,1426],angles:[90,-60,0],product:'Hydrocarbons'},
 {slot:5,name:'Juniper Water Five',pos:[-27301,0,-9829],yaw:115,face:[-27422,-30,-9765],angles:[-165,70,90],product:'Water'},
 {slot:6,name:'Juniper Water Six',pos:[-26325,0,-8206],yaw:120,face:[-26443,-35,-8143],angles:[-90,75,180],product:'Water'},
 {slot:7,name:'Juniper Water Seven',pos:[-25456,0,-6641],yaw:120,face:[-25573,-30,-6561],angles:[90,-90,0],product:'Water'}
];
const drift29Owners={Hydrocarbons:'Kishiro Technologies',Water:'Samura Industries'};
const drift29Markets={Hydrocarbons:'co_kt_hydrocarbon_miner',Water:'co_shi_water_miner'};
const drift29Shift={
 speaker:'Carbon works watch',hydrocarbons:'Hold aft of the machinery. You can see the carbon streak when the arm lifts. We pipe the liquid across to the two tank banks.',
 tender:'We have the sample and the bill. Come in behind the engines.',lead:'Follow the work lamps back to the station. The last one marks the turn out of the seam.',
 warning:'Check your fire. There is liquid in that line.',hostile:'Your transfer has been cancelled. Break away from the works.'
};
const juniperShift={
 speaker:'Juniper ice watch',water:'Those black layers stay in the filter. The ice goes to the melt skid, then through a second filter before we pump it aboard.',
 tender:'The melt skid is running. Send your coupling size.',lead:'The lights take you back through the methane field. Stay close enough to see the next one.',
 warning:'We have a crew on the melt skid. Clear the cutters.',hostile:'Keep your guns and your ship outside the freight lane.'
};
function placeDrift29Extractors(restore,arrival){
 if(!p.hollowSurvey||p.mission?.source==='story'||p.slot!=='free'&&p.chapter<13)return;
 if(!p.drift29ExtractionSurvey&&restore&&p.loc&&!p.port&&!arrival)return;
 p.drift29ExtractionSurvey=1;
 for(const s of drift29Extractors){
  addFreightExcavator(s,{hollowRig:s.slot,walkerRig:130+s.slot,faction:drift29Owners[s.product],walkerMineral:s.product},
   {walkerFace:'drift29-'+s.slot,walkerGeology:'carbon ice',ice:true,model:9+s.slot,geologySeed:'Drift-29 carbon ice '+s.slot},'carbon ice face');
 }
 for(const [i,pos] of [[18606,143,568],[18684,143,822]].entries()){
  const part='tank bank',mesh=veilSolidMesh(part);
  add('installation','Carbon works tank bank '+(i+1),pos,{veilPart:part,walkerBuilding:true,r:contactTree(mesh).radius,
   scale:1,yaw:17*Math.PI/180,faction:drift29Owners.Hydrocarbons});
 }
}
// Root-frame hardpoints from mining.cmp. Each row gives the seat, outward
// deck normal sign, and the neutral bore (-Z in the equipment hardpoint).
const drift29GunSeats=[
 [[20.665,15.351,-39.148],1,[0,0,-1]],[[-20.646,15.351,-39.148],1,[0,0,-1]],
 [[-39.105,-45.586,-30.040],-1,[-1,0,0]],[[39.105,-45.586,-30.040],-1,[1,0,0]],
 [[78.912,36.165,64.751],1,[1,0,0]],[[-78.894,36.165,64.751],1,[-1,0,0]],
 [[.001,13.049,92.862],1,[0,0,1]],[[.001,-3.811,92.862],-1,[0,0,1]],
 [[89.058,-.710,47.542],-1,[1,0,0]],[[-89.040,-.710,47.542],-1,[-1,0,0]]
];
const drift29RunningLights=[
 [91.113,-2.560,86.379],[-91.170,-2.560,86.379],[-70.035,33.395,50.891],[70.040,33.395,50.891],
 [26.775,13.041,-51.988],[-26.920,13.041,-51.988]
];
function drift29BatteryFrame(e,i,axes){
 const [seat,up,bore]=drift29GunSeats[i],normal=V.mul(axes[1],up),forward=worldWeaponAxis(bore,axes);
 return {anchor:mountToWorld(seat,e.pos,axes,1),b:[V.cross(normal,forward),normal,forward]};
}
// Keep the assay screens and lidded concentrate trays beside the other
// removable skids so the geometry worker can build every hull variant.
function ashenwaldSkid(pipe,plate,side,x,z,serial){
 const s=ashenwaldMachine.get(serial),paint=s.paint;
 const iron='#434e50',rim='#aaa394',diamond=s.product==='Diamonds';
 for(const dx of [-5.3,5.3]){
  plate([x+dx,8,z],[1.3,8,17],iron);
  pipe([x+dx,12,z-8],[x+dx,12,z+8],.55,.55,rim,10);
 }
 for(const dz of [-5.9,0,5.9]){
  plate([x,6,z+dz],[9,3.8,4.6],paint);
  if(diamond){
   for(let k=-3;k<=3;k++)pipe([x+k,11,z+dz-2.1],[x+k,10.4,z+dz+2.1],.17,.17,rim,6);
  }else{
   plate([x,8.3,z+dz],[9.4,.7,4.9],rim);
   pipe([x-1,8.95,z+dz],[x+1,8.95,z+dz],.25,.25,iron,8);
  }
 }
 pipe([x+side*7,4,z-6],[x+side*7,14,z-6],1.2,1.2,paint,16);
 pipe([x+side*7,14,z-6],[x,12,z-6],.8,.8,rim,14);
}
// Both companies use the same utility hull. The removable process skids and
// their paint are original designs for the liquids sold at these counters.
function buildDrift29Skids(m,serial,{tube,box}){
 const oxygen=serial===143,water=serial>=135&&!oxygen,slot=serial%10,pipe=water?'#97adae':'#ba9479',paint=water?'#477878':'#9d6840',iron='#495150';
 const lift=serial>=141?12:0;
 const raised=([x,y,z])=>[x,y+lift,z];
 const pipeRun=(a,b,...material)=>tube(m,raised(a),raised(b),...material);
 const plate=(at,...material)=>box(m,raised(at),...material);
 for(const side of [-1,1]){
  const x=side*24,z=59+(slot%3)*3+side*(slot%2)*3;
  if(lift)for(const foot of [-8,8])tube(m,[x,4,z+foot],[x,lift+3,z+foot],2.2,1.6,iron,14);
  for(const foot of [-8,8]){
   pipeRun([x-side*9,-8,z+foot],[x,3,z+foot],1.6,1.6,iron,12);
   pipeRun([x+side*6,-5,z+foot],[x,3,z+foot],1.2,1.2,iron,12);
  }
  plate([x,3,z],[16,2,24],iron);
  if(ashenwaldMachine.has(serial)){
   ashenwaldSkid(pipeRun,plate,side,x,z,serial);
  }else if(serial===161||serial===162){
   ironmereDeck(pipeRun,plate,side,x,z,slot);
  }else if(serial===152||serial===153){
   greyhavenSkid(pipeRun,plate,side,x,z,serial===152);
  }else if(oxygen){
   for(const dx of [-4,0,4]){
    pipeRun([x+dx,4,z-8],[x+dx,13,z-8],1.5,1.5,'#648491',18);
    pipeRun([x+dx,13,z-8],[x+dx,14.5,z-8],1.5,.75,pipe,18);
    pipeRun([x+dx,14.5,z-8],[x+dx,15,z-8],.6,.6,iron,12);
    pipeRun([x+dx,15,z-8],[x+dx,15,z-5],.32,.32,'#c6a477',12);
    for(const y of [6,11])pipeRun([x+dx,y,z-8],[x+dx,y+.36,z-8],1.64,1.64,iron,20);
   }
   for(let k=-3;k<=7;k+=2)plate([x,7,z+k],[10,5,1.2],'#889da3');
   pipeRun([x-4,15,z-5],[x+4,15,z-5],.45,.45,'#bc9872',14);
   pipeRun([x,15,z-5],[x,9,z-5],.38,.38,pipe,12);
   pipeRun([x,8,z-6],[x,8,z+10],.9,.9,'#d3b587',14);
  }else if(water){
   // Removable melt cartridges, their tie rings and the common outlet header.
   for(const dx of [-3.6,3.6]){
    const cx=x+dx;
    pipeRun([cx,7,z-9],[cx,7,z+9],3.15,3.15,paint,24);
    pipeRun([cx,7,z-10.4],[cx,7,z-9],1.8,3.15,pipe,24);
    pipeRun([cx,7,z+9],[cx,7,z+10.4],3.15,1.8,pipe,24);
    for(const sz of [-7,0,7])pipeRun([cx,7,z+sz],[cx,7,z+sz+.55],3.5,3.5,pipe,24);
    pipeRun([cx,7,z+10.4],[cx,7,z+12],1,1,iron,10);
   }
   pipeRun([x-5,7,z+12],[x+5,7,z+12],1.25,1.25,pipe,14);
  }else{
   // A heated separation drum, two vent heads and individually flanged feeds.
   pipeRun([x,3.8,z],[x,14,z],5.2,6.1,paint,28);
   pipeRun([x,14,z],[x,17,z],6.1,3.4,pipe,28);
   for(const y of [5.5,12.5])pipeRun([x,y,z],[x,y+.75,z],6.1,6.1,iron,24);
   for(const dz of [-4,4]){
    pipeRun([x,13,z+dz],[x,18+(slot%3),z+dz],.85,.85,pipe,14);
    pipeRun([x,18+(slot%3),z+dz],[x,18.6+(slot%3),z+dz],1.45,1.45,iron,16);
   }
  }
  const runZ=water?z+12:z;
  pipeRun([x,7,runZ],[x+side*10,7,runZ],1.04,1.04,pipe,14);
  pipeRun([x+side*10,7,runZ],[side*41,3,runZ-7],1.04,1.04,pipe,14);
  pipeRun([side*41,3,runZ-7],[side*41,3,42],1.04,1.04,pipe,14);
  for(let k=44;k<runZ-9;k+=5)pipeRun([side*41,3,k],[side*41,3,k+.55],1.4,1.4,iron,16);
 }
 // The fore ventral engines and conduits carry the two inverted sockets.
 for(const side of [-1,1]){
  tube(m,[side*18,-7,-31],[side*37,-31,-34],4.2,5.9,iron,20);
  tube(m,[side*39,-35,-46],[side*39,-35,-18],5.9,7.2,paint,26);
  for(const z of [-41,-24])tube(m,[side*39,-35,z],[side*39,-35,z+1.1],7,7,pipe,24);
 }
 const roots=[[20,4,-36],[-20,4,-36],[-39,-35,-30],[39,-35,-30],
  [78.9,24,64.75],[-78.9,24,64.75],[0,6,92.86],[0,4,92.86],[83,9,52],[-83,9,52]];
 for(const [i,[seat,up]] of drift29GunSeats.entries()){
  const [x,y,z]=seat;
  tube(m,roots[i],[x,y-up*2.6,z],4.8,3.5,iron,20);
  tube(m,[x,y-up*2.6,z],[x,y,z],3.7,3.2,pipe,24);
 }
 if(serial===152)for(const lens of greyhavenDockLamps){
  const side=Math.sign(lens[0]);tube(m,[side*84,23,66],[lens[0],lens[1]-.6,lens[2]],.68,.5,iron,12);
  tube(m,[lens[0],lens[1]-.6,lens[2]],lens,.74,.62,'#db4b40',14,.5);
 }
 const feet=[[83,12,73],[-83,12,73],[-77,25,54],[77,25,54],[20,5,-37],[-20,5,-37]];
 for(const [i,seat] of drift29RunningLights.entries()){
  const stem=[seat[0],seat[1]-.7,seat[2]];
  tube(m,feet[i],stem,.95,.55,iron,10);
  tube(m,stem,seat,.82,.64,'#d0d6cb',14,.36);
 }
}
const drift29CameraSeats={
 2:[1,.42,.95],4:[-1,.37,1.2],5:[-1,.46,1.04],6:[1,.24,1.24],7:[-1,.28,1.32]
};
function drift29TransferCamera(port){
 const b=V.basis(port.yaw),large=ship().mooring==='large',at=excavatorMoorPoints[large?'large':'medium'].mount;
 const [side,elevation,depth]=iceExcavatorCameraSeat(port),reach=large?203:150;
 const eye=mountToWorld([side*reach,large?151:elevation*reach,60+reach*depth],port.pos,b,1);
 return lookAt(eye,mountToWorld([0,large?at[1]*.53:0,large?85:74],port.pos,b,1),.96,b[1]);
}
function drift29CutterCamera(port){
 const b=V.basis(port.yaw),[side]=iceExcavatorCameraSeat(port),face=getE(port.walkerFaceId);
 const arms=walkerArms(port,miningClock(port),b),working=arms[side<0?0:1];
 const eye=mountToWorld([side*(port.walkerMineral==='Water'?65:75),24,-89],port.pos,b,1);
 const center=V.mix(working.joint,working.tip,.67);
 return lookAt(eye,V.mix(center,face.pos,.17),.99,b[1]);
}
function drawDrift29RunningLights(e,r,b,t){
 if(!r.glow)return;
 if(e.greyRig===2)for(const lens of greyhavenDockLamps)r.glow(mountToWorld(lens,e.pos,b,1),'#ed4138',2.8);
 // A three-second blink fills the entire jittered 1.8–2.2 s period.
 // FlashLight::Update ramps intensity up and back down over that interval.
 const lamps=e.hollowLampTiming??=drift29RunningLights.slice(0,4).map((_,i)=>{
  const roll=seeded((e.ashenwaldRig?'Ashenwald head '+e.ashenwaldRig:e.highfellRig?'Highfell ice cutter':e.ironRig?'Ironmere lamp '+e.ironRig:e.greyRig?'Greyhaven lamp '+e.greyRig:e.cedarRig?'Drift-31 lamp '+e.cedarRig:'Drift-29 lamp '+e.hollowRig)+'/'+i);return {period:1.8+.4*roll(),phase:roll()};
 });
 for(const [i,seat] of drift29RunningLights.entries()){
  const lamp=lamps[i],phase=lamp?(t/lamp.period+lamp.phase)%1:.5,level=1-Math.abs(2*phase-1);
  if(level>.01)r.glow(mountToWorld(seat,e.pos,b,1),i<4?'#ffffff':'#9b9b9b',(i<4?3:4)*level);
 }
}
