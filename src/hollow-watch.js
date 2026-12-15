'use strict';

// The free port keeps both company flags outside its own approach.
// Patrols at the outer holes compete for space with the roadstead watch.
const hollowWatchZones=[];
function hollowPost(id,label,center,size,density,repop,flights){
 const zone={id,label,center,radius:Array.isArray(size)?Math.max(...size):size,basis:V.basis(),size,
  density,repop,battle:4,relief:35,additive:id!=='outer',encounters:[]};
 for(const [fleet,kind,weight,level] of flights){
  const key='sound/'+id+'/'+fleet;
  const fitting=fleet==='outcast'?verdantPatrolFittings.outcast:fleet==='hunter'?verdantPatrolFittings.hunter:saffronFittings.company;
  const route={key,fleet,kind,area:zone,level,legs:[],name:label+' · '+driftJobs[kind],playerSlot:[62,-48,-110],
   field:{pos:center,contains:point=>gikkaPopulationDistance(zone,point)<=0},
   build:(_route,pos,slot)=>fitSaffronFighter(fleet,saffronFactions[fleet],pos,slot,fitting),
   wander:(e,dt)=>fieldWanderPoint(e,dt,center,route.field.contains,{planeY:center[1]+410})};
  frontierPatrolSurveys.get('Tau-29').byKey.set(key,route);
  zone.encounters.push([key,weight]);
 }
 hollowWatchZones.push(zone);
}
hollowPost('lantern','Lantern customs',[-691,0,26572],4800,6,14,[['zoner','watch',4,11],['hunter','search',1,12]]);
hollowPost('west','Juniper roadstead',[-20505,0,2897],3800,5,14,[['juniperWorks','watch',1,11]]);
hollowPost('east','Brass roadstead',[23423,156,14793],3800,5,14,[['carbonWorks','watch',1,11]]);
hollowPost('melt','Ice watch',[-26450,0,-8140],5100,4,19,[['juniperWorks','search',1,10]]);
hollowPost('tank','Tank watch',[18930,145,1440],4600,4,19,[['carbonWorks','search',1,10]]);
hollowPost('cap','West crossing',[-33862,-110,15230],4300,5,15,[['hunter','watch',4,12],['zoner','search',3,11]]);
hollowPost('jade','Jade crossing',[33970,122,-18433],4500,5,15,[['carbonWorks','watch',3,11],['hunter','watch',2,12]]);
hollowPost('oxygen','Oxygen sound',[-4878,-160,-30114],[11200,3900,7800],5,18,[['outcast','scout',5,13],['hunter','search',1,12]]);
hollowPost('cut','Blind cut',[-35065,-50,549],4800,4,18,[['outcast','scout',4,12],['hunter','search',1,12]]);
hollowPost('outer','Long way round',[0,0,0],[45000,15000,41000],3,28,[['hunter','search',2,10],['outcast','scout',3,11]]);

function populateHollowWatch(pos){
 if(!hollowShiftEligible()||p.port)return;
 startHollowHaulage();
 const state=p.saffronPatrols;
 if(!state?.hollowShift||state.soundClock!=null)return;
 state.soundClock=3;
 fillRegionalArrival(hollowWatchZones,state,pos,drawDriftWatch);
}
function updateHollowWatch(routes,state,dt){
 if(!hollowShiftEligible()||!state.hollowShift)return false;
 // Older pilots already in space get the ordinary distant traffic rolls.
 // Only an actual departure or crossing prepares the closer arrival group.
 state.soundClock??=3;
 return updateRegionalPopulation(hollowWatchZones,state,'soundClock',dt,drawDriftWatch);
}
frontierPatrolSurveys.get('Tau-29').populate=updateHollowWatch;
