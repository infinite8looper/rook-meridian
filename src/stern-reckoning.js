'use strict';

// Li01_suprise_bh_fighter_badlands. The hunter's field uses the Meridian
// survey transform of the surrounding traffic and the actual height below it.
const sternReckoningSite={
 name:'Stern Reckoning',hull:'Piranha',strippedFins:true,pos:[-4870,-1000,39426],angles:[6,38,-61],
 gun:'Gunslinger Mk I',gunCount:4,turret:['Gunslinger Mk I Turret',1],ordnance:[['countermeasure/spangle',20,'countermeasure']],
 note:'Tav Rinn’s warrant number is scratched in the seat rail. Both fin roots are bare. The four gun shoes still have their little brass retaining clips.'
};
// All three original entries share an ID string. Use stable flight callsigns
// so a bought bearing, notebook observation and opened rack identify one hull.
const sableWatchWreckNames=Object.freeze(['Sable Watch One','Sable Watch Two','Sable Watch Three']);
const sableWatchSites=[
 [[16385,4000,55038],[-42,-14,21],'The highest ship still has its two nose shoes. I can see clean through the coaming where the glass used to be.'],
 [[16316,3500,55142],[-106,17,9],'This one is almost upside down. The drive cases are gone. A few turns of safety wire still cling to the torn port root.'],
 [[16561,3000,55325],[124,18,-4],'The low ship kept its starboard gun. Its tail mounting is empty, just like the other two. Three transponders on one dead channel.']
].map(([pos,angles,note],i)=>({name:sableWatchWreckNames[i],hull:'Defender',damage:'sableWatch',gun:'Justice Mk III',gunCount:3,pos,angles,note}));
function wreckSurveySite(wreck){
 if(wreck.sableWatch)return sableWatchSites[wreck.burialSerial-2];
 if(wreck.sternReckoning)return sternReckoningSite;
 return frontierSurveys[wreck.system||p.system]?.[wreck.burialSerial-1];
}
function placeSternReckoning(restore,arrival){
 if(p.system!=='New York')return;
 // Leave the old pilot, survey mark, and generator in precisely the same
 // place during an airborne Continue. A landing or arrival adopts the survey.
 if(!p.sternReckoningSurvey&&restore&&p.loc&&!p.port&&!arrival)return;
 p.sternReckoningSurvey=1;
 const site=sternReckoningSite;
 world=world.filter(e=>e.kind!=='wreck'||e.name!==site.name);
 const model=U.ships.find(s=>s.registry===site.hull).model;
 const [pitch,yaw,roll]=solarWreckAttitude(site.angles,false);
 const heading=p.juniperGrid||p.hearthSurvey||p.slateSurvey?2.43:0;
 const wreck=addBurialShip(site.name,chartJumpHolePoint(site.pos),model,1,site.gun,{
  outerWreck:true,sternReckoning:true,wreckFuseDamage:retailGunDamage(10).damage,pitch,yaw:yaw+heading,roll});
 const known=p.localDiscoveries?.[locationKey(wreck)];
 if(known)known.position=wreck.pos.slice();
}
function placeSternReckoningField(){
 if(p.system!=='New York'||!p.sternReckoningSurvey)return;
 const bounds={name:'Badlands hunter field',pos:chartJumpHolePoint([-4869,-1000,39427]),r:2000,edge:.3};
 // The existing flight gauge uses .012 hull units per original radiation unit.
 hazardZones.push({...bounds,kind:'radiation',dose:.6},{...bounds,kind:'sensor interference',loss:.4});
}

function placeSableWatch(restore,arrival){
 if(p.system!=='New York'||!p.sableWatchSurvey&&restore&&p.loc&&!p.port&&!arrival)return;
 p.sableWatchSurvey=1;
 const heading=p.juniperGrid||p.hearthSurvey||p.slateSurvey?2.43:0;
 for(const [i,site] of sableWatchSites.entries()){
  const [pitch,yaw,roll]=solarWreckAttitude(site.angles,false);
  const wreck=addBurialShip(site.name,chartJumpHolePoint(site.pos),Models.shipIndex(site.hull),i+2,site.gun,
   {outerWreck:true,sableWatch:true,wreckFuseDamage:retailGunDamage(10).damage,pitch,yaw:yaw+heading,roll});
  wreck.r=contactTree(wreckContactMesh(wreck)).radius*wreck.scale;
  const known=p.localDiscoveries?.[locationKey(wreck)];if(known)known.position=wreck.pos.slice();
 }
}
function placeSableWatchField(){
 if(p.system!=='New York'||!p.sableWatchSurvey)return;
 const bounds={name:'Sable Watch radiation pocket',pos:chartJumpHolePoint([16310,3500,55141]),r:1200,edge:.3,hiddenChart:true};
 hazardZones.push({...bounds,kind:'radiation',sourceDamage:40,dose:.48},{...bounds,kind:'sensor interference',loss:.5});
}
