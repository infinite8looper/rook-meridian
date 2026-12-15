'use strict';

// Three working yards outside the flight paths. The drinking water and
// propellant sit below the receiving gallery. Bridge crews work above the
// odd-numbered spans. The two apprentices' shops serve different cutters.
const driftYardSites=[
 {key:'cistern',name:'Canteen reserve',pos:[-14126,-340,21980],yaw:24,good:'Water',units:36,paint:'white',band:'blue'},
 {key:'fuelDock',name:'Towboat bunkers',pos:[-14327,-340,21867],yaw:24,good:'H-Fuel',units:16,paint:'white',band:'amber'},
 ...[[-12542,430,23118],[-6540,470,22655],[-5434,540,21806],[-490,390,22114],[2352,425,21088]].map((pos,i)=>({
  key:'span'+(i+1),name:'Bridge stores '+(i+1),pos,yaw:15+i*32,good:'Construction Machinery',units:10,paint:'drab',band:'amber'
 })),
 {key:'lathe',name:'East lathe exchange',pos:[10639,270,19753],yaw:41,good:'Mining Machinery',units:8,paint:'grey',band:'jade'},
 {key:'press',name:'South press exchange',pos:[10579,270,22274],yaw:-28,good:'Mining Machinery',units:8,paint:'grey',band:'jade'}
];
const driftYardColors={blue:'#64c9f0',amber:'#ec9a39',jade:'#63d1a3'};
const driftYardMap=new Map(driftYardSites.map(s=>[s.key,s]));
const driftYardOwner='Bretonia Mining and Manufacturing';
function depotRackSite(e){return driftYardMap.get(e.depotKey)||hoshinDepotSite(e)}
function depotRackMesh(e,mask){
 const site=depotRackSite(e);
 return hoshinDepotMesh(mask,site.paint)+(site.band?':'+site.band:'');
}
function depotRackState(site){return site.band?p.driftYards.racks[site.key]:hoshinBayState(site)}
function placeDriftYards(restore,arrival){
 if(p.system!=='Tau-23'||!p.berylExtractionSurvey||!chartedOuterWrecks()||!surveyPilotEligible()||p.mission?.source==='story')return;
 if(!p.driftYards&&restore&&p.loc&&!p.port&&!arrival)return;
 // Keep the scars and uncollected lots across a gate round trip.
 const state=p.driftYards??={racks:{},cases:[]};
 for(const site of driftYardSites){
  const rack=state.racks[site.key]??={bays:Array(4).fill(coldStorePodHP)};
  const e=add('wreck',site.name,site.pos.slice(),{entry:p.system+'/'+site.name,cargoDepot:true,driftRack:true,depotKey:site.key,
   faction:driftYardOwner,bays:rack.bays.slice(),r:38,yaw:site.yaw*Math.PI/180});
  e.salvaged=!depotMask(e);
 }
 for(const [index,lot] of state.cases.entries())if(lot.amount>0)spawnColdStoreCase(index,lot,driftYardMap.get(lot.depotKey).good);
}
// Service paths and pipework are part of the same rigid mesh in the notebook,
// in flight and in collision queries. Keep connections above the detachable bays.
function buildDriftGantry(m,band,{box,tube}){
 const trim=driftYardColors[band],silver='#98a9ac',dark='#303e4a';
 for(let i=0;i<4;i++){
  const a=(1-i)*Math.PI/2,x=Math.cos(a),z=Math.sin(a);
  const at=(u,h,v)=>[x*u+z*v,h,x*v-z*u];
  const plate=(u,h,v,d,color,lit=0)=>box(m,at(u,h,v),d,color,lit,a);
  plate(0,13,17.1,[6.6,.24,6.4],dark);
  for(let j=0;j<9;j++)plate(0,13.15,14.2+j*.7,[6.5,.08,.25],silver);
  for(const side of [-1,1]){
   const u=3.08*side;
   for(const v of [14.2,17,20])tube(m,at(u,13,v),at(u,14.5,v),.07,.07,silver,6);
   for(const h of [13.86,14.5])tube(m,at(u,h,14.2),at(u,h,20),.07,.07,trim,6);
   tube(m,at(side*1.62,13.48,2.3),at(side*1.62,13.48,13.7),.32,.32,silver,10);
   for(const v of [4,8,12])tube(m,at(side*1.62,13.48,v),at(side*1.62,13.48,v+.4),.4,.4,dark,10);
  }
  plate(0,10,19.99,[5.4,4.9,.24],trim);
  plate(0,10,20.16,[4.7,3.9,.17],dark);
  for(let j=0;j<=i;j++)plate((j-i/2)*1.04,10,20.3,[.57,2.8,.12],trim,.24);
  plate(0,14.06,18.6,[3.4,1.7,1.15],dark);
  for(let j=-2;j<=2;j++)plate(j*.57,14.1,19.2,[.36,.28,.08],j===-2?trim:silver,j===-2?.75:0);
 }
}
function drawDriftYardLights(r,e,basis,t){
 const tone=driftYardColors[depotRackSite(e).band];
 for(let slot=0;slot<4;slot++){
  const angle=(1-slot)*Math.PI/2,home=mountToWorld([-1.14,14.1,19.24],[0,0,0],V.basis(angle),1);
  // The numbered lamp above an empty cradle flashes amber.
  const full=e.bays[slot]>0;
  r.glow(mountToWorld(home,e.pos,basis,1),full?tone:'#ff8143',full?.86:.35+1.8*Math.max(0,Math.sin(t*4+slot))**4);
 }
}
