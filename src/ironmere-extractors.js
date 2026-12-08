'use strict';

const ironmereExtractors=[
 {slot:1,name:'Pale Harbor Carbon One',pos:[-20642,-120,-52347],yaw:-30,face:[-20564,-160,-52472],angles:[0,0,0],camera:[1,.35,1.08]},
 {slot:2,name:'Pale Harbor Carbon Two',pos:[-21614,280,-52090],yaw:90,face:[-21754,240,-52088],angles:[65,0,0],camera:[-1,.39,1.12]}
];
const ironmereTanks=[
 ['Main manifold',[-20596,90,-51604],0,'tank rack'],
 ['North tank row',[-20596,120,-51376],0,'tank rack'],
 ['West tank row',[-20825,120,-51604],90,'tank rack'],
 ['East tank row',[-20366,120,-51604],90,'tank rack']
];
const ironmereShift={
 speaker:'Pale Harbor shift',hydrocarbons:'The cutters are working the dark bands in the ice. Watch the spinning separator before you unseal a freight coupling.',
 lead:'The two mines face different directions. Use the marked aft approach. All refinery freight goes by the tanks to Pale Harbor Station.',
 warning:'Watch your fire. We have a shift on the process deck.',hostile:'The shift has shut both couplings to your hull.'
};
function independentExtractionPilot(){return p.mission?.source!=='story'&&(p.slot==='free'||p.chapter>=13)}
function placeIronmereExtractors(restore,arrival){
 if(!independentExtractionPilot())return;
 if(!p.ironmereExtractionSurvey&&restore&&!arrival&&(p.loc||p.port))return;
 if(!restore||arrival||!p.loc&&!p.port){p.ironmereCarbonSurvey=1;p.ironmereWaterSurvey=1;p.newgateFieldSurvey=1;p.newgatePostSurvey=1;p.newgateWatchSurvey=1}
 p.ironmereExtractionSurvey=1;
 ironmereTransferChart(restore,arrival);
 // The first station endpoint of the freight path was previously a compressed
 // stand-in. Keep older pilots on their saved chart until a system crossing.
 if(p.newgateFieldSurvey){
  placeSurveyPorts([['BPA Newgate',3572,30750,-45]]);
  Object.assign(laneRoutePort('BPA Newgate'),{newgatePrison:true,r:600,scale:1});
  placeNewgatePolice();
 }
 placeSurveyPorts([['Birmingham Station',-2772,-29003,90]]);
 for(const s of ironmereExtractors)addFreightExcavator(s,{ironRig:s.slot,walkerRig:160+s.slot,
  faction:greyhavenMineOwner,walkerMineral:'Hydrocarbons'},{walkerFace:'ironmere-'+s.slot,
  walkerGeology:'carbon',ice:true,model:s.slot+1,geologySeed:'Ironmere icecarbon face '+s.slot},'carbon-ice face');
 for(const [name,pos,yaw,part] of ironmereTanks)add('installation','Pale Harbor · '+name,pos.slice(),{
  veilPart:part,walkerBuilding:true,r:contactTree(veilSolidMesh(part)).radius,scale:1,yaw:yaw*Math.PI/180,faction:greyhavenMineOwner});
}
function ironmereDeck(pipe,plate,side,x,z,slot){
 const rail='#798481',shoe='#323e42',casing=slot===1?'#96745a':'#617e81';
 for(const dx of [-3,3]){
  plate([x+dx,4.6,z],[1.1,1.4,17],shoe);
  for(const dz of [-5.4,5.4]){
   plate([x+dx,7.1,z+dz],[1.5,5.2,2.3],casing);
   pipe([x+dx,9.2,z+dz],[x,10,z+dz],.72,.94,rail,16);
  }
 }
 pipe([x,10,z-6],[x,10,z+6],1.23,1.23,rail,20);
 // The two original mining outfits share a fit. The exposed rotating baskets
 // and their local extraction headers are authored machinery for this commodity.
 pipe([x+side*5.5,4,z-5],[x+side*5.5,14,z-5],1.02,.85,rail,18);
 pipe([x+side*5.5,13.6,z-5],[x+side*5.5,14.4,z-5],1.12,1.12,casing,18);
}
function ironmereDrum({mesh,tube},slot){
 const m=mesh(),casing=slot===1?'#927056':'#627f83',edge='#b4af9d';
 const dark='#303a39',bolt='#a29b86',radial=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
 tube(m,[0,0,-4.65],[0,0,4.65],1.8,1.8,dark,26);
 for(const z of [-4.6,-.1,4.3]){
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,c=(i+1)*Math.PI/12;
   tube(m,radial(2.87,a,z),radial(2.87,c,z),.24,.24,casing,8);
   if(i%4===0)tube(m,radial(1.58,a,z),radial(2.84,a,z),.2,.19,edge,8);
  }
 }
 // Opposed collecting flights emerge through the ribs as the shaft turns.
 for(const phase of [0,Math.PI])for(let i=0;i<22;i++){
  const a=phase+i*.22,z=-4.25+i*.38;
  tube(m,radial(1.98,a,z),radial(1.98,a+.22,z+.38),.23,.23,bolt,8);
 }
 for(let i=0;i<11;i++){
  const a=i*Math.PI*2/11,hue=i===1?'#d4af79':i%3===0?edge:casing;
  tube(m,radial(2.75,a,-4.45),radial(2.75,a,4.45),i%3===0?.31:.2,i%3===0?.31:.2,hue,9);
  for(const z of [-4.5,4.3])tube(m,radial(2.78,a,z),radial(2.78,a,z+.32),.23,.23,bolt,6);
 }
 return m;
}
function ironmereBleedCap({mesh,tube}){
 const m=mesh();
 tube(m,[0,-.52,0],[0,.09,0],.4,.4,'#464943',14);
 tube(m,[0,-.04,0],[0,.22,0],1.22,1.12,'#86918e',20);
 tube(m,[0,.22,0],[0,.45,0],1.12,.71,'#aa9b7d',20);
 return m;
}
function visitIronmereProcess(e,r,b,t){
 for(const side of [-1,1]){
  const x=side*24,z=59+e.ironRig%3*3+side*(e.ironRig%2)*3;
  const center=mountToWorld([x,22,z],e.pos,b,1),angle=(t*(e.ironRig===1?.92:1.21)+side*1.7)*side;
  const axes=V.basis(0,0,angle).map(v=>worldWeaponAxis(v,b));
  r.mesh('Pale Harbor separator '+e.ironRig,()=>Landmarks.ironmereDrum(e.ironRig),center,1,axes,23);
  const cycle=(t*.18+e.ironRig*.37+(side+1)*.25)%1;
  const opening=cycle<.33?Math.sin(Math.PI*cycle/.33):0;
  const cap=mountToWorld([x+side*5.5,26.4+opening*1.05,z-5],e.pos,b,1);
  r.mesh('Pale Harbor bleed cap',Landmarks.ironmereBleedCap,cap,1,b,23);
  if(!r.glow||!opening)continue;
  // A brief vapour bleed tracks the live deck clock. Each plume begins at
  // the open vent lip and disperses away from its own tank and deck.
  for(let i=0;i<7;i++){
   const age=(cycle*7-i/7+1)%1,strength=opening*(1-age);
   const at=mountToWorld([x+side*(5.5+age*2.5),26.55+opening*.34+age*7.2,z-5+age*1.7],e.pos,b,1);
   if(strength>.09)r.glow(at,'#7e9da2',(.5+1.6*age)*strength);
  }
 }
}
