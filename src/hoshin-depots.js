'use strict';

// Ku01's public stores share the solar frame and red running light. Each
// socket has its own cargo entry; the loose crate limit comes from its good.
const naritaGood='High-Temperature Alloy';
const hoshinDepotSites=[
 {key:'alloy',name:'Narita alloy depot',pos:[32613,0,-13302],good:naritaGood,units:13,paint:'green'},
 {key:'copper',name:'Narita copper depot',pos:[32741,0,-13427],good:'Copper',units:21,paint:'drab'},
 {key:'fuel',name:'Narita fuel depot',pos:[32741,0,-13175],good:'H-Fuel',units:16,paint:'white'},
 {key:'optronics',name:'Narita optronics depot',pos:[32864,0,-13302],good:'Optronics',units:13,paint:'grey'},
 {key:'waste',yard:true,name:'Yokohama waste depot',pos:[900,0,-50715],good:'Toxic Waste',units:13,crate:5,crateHP:25,paint:'yellow'},
 {key:'scrapSouth',yard:true,name:'Yokohama south scrap depot',pos:[901,0,-50588],good:'Scrap Metal',units:112,paint:'drab'},
 {key:'scrapNorth',yard:true,name:'Yokohama north scrap depot',pos:[902,0,-50463],good:'Scrap Metal',units:112,paint:'drab'},
 {key:'basic',yard:true,name:'Yokohama alloy depot',pos:[902,0,-50337],good:'Basic Alloy',units:31,paint:'green'}
];
const hoshinDepotByKey=new Map(hoshinDepotSites.map(site=>[site.key,site]));
function hoshinDepotSite(e){return hoshinDepotByKey.get(e.depotKey)||hoshinDepotSites[0]}
function hoshinDepotOwner(site){return site.yard?'Samura Industries':'Kusari State Police'}
function hoshinDepotMesh(mask,paint){return 'narita-'+mask+(paint==='green'?'':':'+paint)}
function hoshinBayState(site){return site.key==='alloy'?p.naritaDepot:p.naritaDepot.racks[site.key]}
function placeNaritaDepot(restore,arrival){
 if(p.system!=='New Tokyo'){delete p.naritaDepot;return}
 if(!p.hoshinSurvey||!surveyPilotEligible())return;
 const airborne=restore&&p.loc&&!p.port&&!arrival;
 if(!p.naritaDepot&&airborne)return;
 // Original saved Narita bays and case numbers stay in place. A round trip
 // clears all eight racks; a docked upgrade preserves existing damage and loot.
 const state=p.naritaDepot??={bays:Array(4).fill(coldStorePodHP),cases:[]};
 if(!airborne)state.racks??={};
 for(const site of hoshinDepotSites){
  if(site.key!=='alloy'){
   if(!state.racks)continue;
   state.racks[site.key]??={bays:Array(4).fill(coldStorePodHP)};
  }
  const e=add('wreck',site.name,site.pos.slice(),{entry:'New Tokyo/'+site.name,cargoDepot:true,hoshinDepot:true,depotKey:site.key,
   faction:hoshinDepotOwner(site),bays:hoshinBayState(site).bays.slice(),r:32});
  e.salvaged=!depotMask(e);
 }
 for(const [index,lot] of state.cases.entries())if(lot.amount>0)spawnColdStoreCase(index,lot,hoshinDepotSite({depotKey:lot.depotKey}).good);
}
function hoshinDepotNote(entry){
 const site=depotRackSite(entry),owner=site.band?driftYardOwner:hoshinDepotOwner(site);
 const bays=depotSockets.map((_,i)=>entry.naritaMask&(1<<i)?'0'+(i+1):null).filter(Boolean);
 return DisplayNames.text(owner)+' storage. '+site.units+' '+site.good+' per occupied bay. Occupied bays: '+(bays.join(', ')||'none')+'.';
}

// The released drab and white tanks have eight sides, and the yellow and
// grey tanks have six. HpConnect and the bounding sphere differ by model.
const depotPodProfiles={
 green:{offset:[0,0,0],bounds:coldStorePodBounds,radius:16.738934},
 drab:{offset:[-.015,-.0005,-.0156],bounds:[-.14986,.00629,.01338],radius:15.68567,color:'#807b61',eight:true},
 white:{offset:[-.015,-.0005,-.0156],bounds:[-.1468,-.00239,.07199],radius:15.68856,color:'#c8c7b8',eight:true},
 grey:{offset:[-.0278,.0027,-.0438],bounds:[-.09925,.01929,.0673],radius:15.99084,color:'#808993'},
 yellow:{offset:[-.0278,.0027,-.0438],bounds:[-.09925,.01929,.0673],radius:15.99084,color:'#c3a259'}
};
function depotPodSeat(slot,profile){
 return mountToWorld(profile.offset,depotSockets[slot],V.basis(depotSocketYaw(slot)),1);
}
function buildFacetedDepotPod(m,slot,profile,{join,cap}){
 const seat=depotPodSeat(slot,profile),yaw=depotSocketYaw(slot),cs=Math.cos(yaw),sn=Math.sin(yaw);
 function ring(y,capEnd){
  const wide=capEnd?4.67:5.726,base=capEnd?3.55:4.08,top=capEnd?1.11:1.64,height=capEnd?4.04:4.959;
  const outline=profile.eight?Array.from({length:8},(_,i)=>{
   const r=capEnd?4.426:5.4,a=(i+.5)*Math.PI/4;return [r*Math.cos(a),r*Math.sin(a)]
  }):[[-wide,-2.113],[-base,-height],[base,-height],[wide,-2.113],[top,height],[-top,height]];
  return outline.map(([x,z])=>[seat[0]+x*cs+z*sn,seat[1]+y,seat[2]-x*sn+z*cs]);
 }
 const heights=[-15,-13,-10.8,-10.56,9.5,9.74,13,15],rings=heights.map(y=>ring(y,Math.abs(y)===15));
 const seam='#5c6465';
 for(let i=1;i<rings.length;i++)join(m,rings[i-1],rings[i],i===3||i===5?seam:profile.color);
 cap(m,rings[0],profile.color,0,seat);cap(m,rings.at(-1),profile.color,0,seat);
}
