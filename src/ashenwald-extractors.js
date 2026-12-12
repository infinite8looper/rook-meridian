'use strict';

// RH05 miners share mining.cmp and outfit mining_co_02. These are three
// different external market bases even though the solar archetype is the same.
const ashenwaldOres={
 Diamonds:{faction:'Daumann Heavy Construction',market:'rh_m_diamond_miner',geology:'lava',faceLabel:'lava face',skid:'Diamond screens',paint:'#af9670',model:6},
 Cobalt:{faction:'Kruger Minerals',market:'co_khc_cobalt_miner',geology:'Cobalt',faceLabel:'cobalt face',skid:'Cobalt assay bins',paint:'#737e96',model:9},
 Copper:{faction:'Kruger Minerals',market:'co_khc_copper_miner',geology:'Copper',faceLabel:'copper face',skid:'Copper assay bins',paint:'#ab7957',model:12}
};
const ashenwaldExtractors=[
 [1,'Cinder Sieve One','Diamonds',[31059,0,553],-50,[31172,-40,459],[-5,60,0]],
 [2,'Cinder Sieve Two','Diamonds',[31436,0,2325],-115,[31566,-40,2384]],
 [3,'Cinder Sieve Three','Diamonds',[30422,0,3423],180,[30424,-40,3559],[0,130,0]],
 [4,'Copper Rest Cobalt Four','Cobalt',[-21772,0,8118],25,[-21829,-40,7974]],
 [6,'Copper Rest Copper Six','Copper',[-18379,0,7054],-30,[-18298,-40,6920]],
 [7,'Copper Rest Copper Seven','Copper',[-17736,0,9283],-70,[-17596,-40,9231]],
 [9,'Copper Rest Cobalt Nine','Cobalt',[-23426,0,11148],115,[-23563,-40,11202]]
].map(([slot,name,product,fix,yaw,face,angles])=>({slot,name,product,...ashenwaldOres[product],yaw,angles,
 pos:nativeWreckPoint('Dresden',fix),face:nativeWreckPoint('Dresden',face)}));
const ashenwaldMachine=new Map(ashenwaldExtractors.map(s=>[180+s.slot,s]));
const ashenwaldStores=[
 ['Leipzig Station',[-19632,0,19483],180,'Cobalt','tank rack',[[-21202,-215,19646],[-21524,-215,19646],[-21786,-215,19646]]],
 ['Bautzen Station',[20474,0,-6301],90,'Diamonds','single rack',[[21101,-228,-6166],[20850,-229,-6166],[20850,-229,-6436],[21101,-228,-6436]]]
];
const ashenwaldShift={
 speaker:'Freight assay desk',
 diamonds:'We carry the black concentrate through two screens. The bright grains you can see from the bridge are still waste. The clean stones come out in sealed sleeves.',
 copper:'The red stripe marks the copper bin. Keep the lift clear until you see the weight stop changing.',
 cobalt:'That blue-grey streak means the head is back in the vein. We take a sample before sealing each bin.',
 lead:'Three crews cut diamonds in the eastern field. On this side, Four and Nine load cobalt. Six and Seven load copper.',
 warning:'Mind your fire. There is a crew on the assay deck.',hostile:'Both freight couplings are closed. Clear the works.'
};
function ashenwaldSite(name){return ashenwaldExtractors.find(s=>s.name===name)}
function placeAshenwaldExtractors(restore,arrival){
 if(p.system!=='Dresden'||!independentExtractionPilot())return;
 // Earlier pilot positions and active jobs refer to the compact station chart.
 if(!p.ashenwaldExtractionSurvey&&(p.mission&&!p.mission.ashenwaldFreightChart||restore&&!arrival&&(p.loc||p.port)))return;
 p.ashenwaldExtractionSurvey=1;
 for(const [name,fix,yaw,ore,part,banks] of ashenwaldStores){
  const port=laneRoutePort(name);
  port.pos=nativeWreckPoint('Dresden',fix);port.yaw=yaw*Math.PI/180;
  const mark=p.localDiscoveries?.[locationKey(port)];if(mark)mark.position=port.pos.slice();
  for(const [i,position] of banks.entries()){
   add('installation',DisplayNames.text(name)+' · tank row '+(i+1),nativeWreckPoint('Dresden',position),{
    veilPart:part,walkerBuilding:true,r:contactTree(veilSolidMesh(part)).radius,scale:1,faction:ashenwaldOres[ore].faction});
  }
 }
 for(const s of ashenwaldExtractors){
  addFreightExcavator(s,{ashenwaldRig:s.slot,walkerRig:180+s.slot,walkerMineral:s.product,faction:s.faction,
   pilotLevel:s.slot===4?12:13,solarPilot:s.slot===4?'pilot_solar_hard':'pilot_solar_hardest'},
   {walkerFace:'ashenwald-'+s.slot,walkerGeology:s.geology,model:s.model,geologySeed:'RH05 '+s.geology},s.faceLabel);
 }
}
// The hard and ace solar pilots use identical automatic turret burst/rest
// times. They differ in the cone and in how often they choose a new aim point.
// Keep that lateral offset on a moving lead until its own timer expires.
function ashenwaldBatteryAim(e,i,target,anchor,lead,dt){
 const hard=e.solarPilot==='pilot_solar_hard',bank=e.ashenwaldFire??=[],key=target===flight?'pilot':target.id;
 let watch=bank[i];
 if(!watch||watch.target!==key||((watch.remaining-=dt)<=0)){
  const point=rift5FirePoint({center:anchor},lead,target,(hard?3:2)*Math.PI/180);
  watch=bank[i]={target:key,remaining:hard?.30:.25,offset:V.sub(point,lead)};
 }
 return V.add(lead,watch.offset);
}
// Original hull hardpoints are shared. These removable assay screens and the
// lidded concentrate trays are Meridian fittings for the three field counters.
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
