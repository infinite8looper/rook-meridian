'use strict';
// Authored local zones in Rook Meridian coordinates; not original atlas copies.
const EnvironmentZones={
 'New York':[['Morrow Badlands','nebula',[-1650,150,-1250],1050],['Cresset dust cloud','nebula',[-42200,350,-41200],7550]],
 'Alaska':[['Frostline approach veil','mist',[-9000,-100,-23800],20500],['Frostline gate veil','mist',[5100,300,17000],13700]],
 'Omega-3':[['Wick Sound ice cloud','ice',[26200,-620,-26900],14300]],
 'Magellan':[['Lantern ice field','ice',[-15000,20,-16700],22100]],
 'California':[['Cinder Veil','gas',[-2250,0,-1650],900],['Sable Passage','nebula',[1400,680,14500],7200]],
 'Tau-31':[['Cedar ice shelf','ice',[-17000,440,14800],19400]],
 'Tau-29':[['Juniper methane field','gas',[5500,360,5300],7000],['Outer methane field','gas',[30900,585,25050],7500]],
 'Texas':[['Broken Crown','radiation',[-1850,140,-1450],1150]],
 'New London':[['Briar Cloud','nebula',[-1800,0,-1650],1000]],
 'Dublin':[['Pilgrim Mine Belt','minefield',[-2200,0,-1850],850],['Wager tailings','dust',[23450,630,-12730],12200],['Bellwether spoil field','dust',[40600,-320,-25500],10800]],
 'New Tokyo':[['Winter Debris','minefield',[-2100,120,-1750],950]],
 'Tohoku':[['Silver Spire dust','haze',[-20900,620,-17900],15700],['Lower retreat cloud','haze',[11900,-300,10600],10300]],
 'Honshu':[['Night watch cloud','haze',[-21800,640,-13900],16100],['Westward veil','haze',[2100,670,30700],10700]],
 'Chugoku':[['Brass Spire rock field','haze',[-7400,730,17100],9700]],
 'Hokkaido':[['Pale Drift','nebula',[-1750,150,-1400],1250]],
 'New Berlin':[['Forge Exhaust','gas',[-2150,0,-1650],1000]],
 'Omega-5':[['Silent Front','minefield',[-1800,0,-1600],1300]],
 'Omega-11':[['Red Furnace','radiation',[-1200,60,-1250],1550]],
 'Omega-41':[['Stellar Grave','radiation',[-1500,0,-1300],1800]],
 'Sigma-13':[['Warship Shroud','gas',[-1100,0,-1300],1500]],
 'Sigma-19':[['Amber Reaches','gas',[-1900,0,-1700],1350]],
 'Omicron Alpha':[['Choir Mist','nebula',[-1200,0,-1300],1400]],
 'Omicron Theta':[['Last Dawn','radiation',[-1800,150,-1300],1300]]
};
let hazardZones=[],environment={density:0,color:'#243b45',sensorRange:Infinity,labels:[],radiation:0},lastHazard='';
// The rotated ice cloud has eight navigable pockets in the original system survey.
function placePassageCloud(zone){
 const angle=40*Math.PI/180;
 Object.assign(zone,{pos:copperSurveyPoint(-35753,43656),r:48000,axes:[48000,15000,24000],cos:Math.cos(angle),sin:Math.sin(angle),color:'#324664'});
 zone.pockets=[
  [-9963,49452,5000,.50,5000],[-32318,61392,3000,.70,5000],[-23063,56833,1300,.20,5000],[-9696,69362,1500,.20,5000],
  [-13252,68449,1500,.20,5000],[-17088,67626,1500,.20,5000],[-63730,25019,2000,.20,5000],[-59461,21515,2000,.20,9000]
 ].map(([x,z,r,edge,visibility])=>({pos:copperSurveyPoint(x,z),r,edge,visibility}));
}
function zoneDepth(z,pos){
 if(z.newgate)return newgateField.contains(pos)?1:0;
 if(z.rift5Field)return z.rift5Field.contains(V.sub(pos,nativeWreckCharts[p.system].offset))?1:0;
 if(z.miningField?.excluded?.(pos,0))return 0;
 if(z.frostline)return insideFrostlineMines(frostlineMinefieldPoint(pos,z.origin))?1:0;
 if(z.forgePerimeter){
  const gap=dist(pos,z.pos);
  return gap>=z.r||insideForgePassage(pos)?0:clamp((z.r-gap)/(z.r*.05),0,1);
 }
 let exposed=1;
 if(z.exclusions)for(const e of z.exclusions){
  const gap=dist(e.pos,pos)-e.r;
  if(gap>=0)continue;
  if(!e.edge||gap<=-e.r*e.edge)return 0;
  exposed=Math.min(exposed,smoothStep(1+gap/(e.r*e.edge)));
 }
 if(z.height)return Math.abs(pos[1]-z.pos[1])<=z.height/2&&Math.hypot(pos[0]-z.pos[0],pos[2]-z.pos[2])<=z.r?1:0;
 if(z.sourceDamage&&!z.axes){
  const fraction=dist(pos,z.pos)/z.r;
  return fraction>=1?0:z.edge>=.0001?Math.min(1,(1-fraction)/z.edge):1;
 }
 if(!z.axes)return clamp((z.r-dist(pos,z.pos))/(z.r*(z.kind==='sensor interference'?(z.edge??.3):.3)),0,1);
 const x=pos[0]-z.pos[0],y=pos[1]-z.pos[1],dz=pos[2]-z.pos[2];
 const radius=Math.hypot((z.cos*x+z.sin*dz)/z.axes[0],y/z.axes[1],(-z.sin*x+z.cos*dz)/z.axes[2]);
 if(z.veil19)return z.kind==='nebula'?veil19Immersion(z.veil19,x,y,dz,radius):Number(radius<1);
 return exposed*smoothStep(clamp((1-radius)/.25,0,1));
}
function passageVisibility(z,pos){
 const base=z.visibility||1750;let visibility=base;
 for(const pocket of z.pockets){
  const depth=(pocket.r-dist(pos,pocket.pos))/(pocket.edge*pocket.r);
  if(depth>0)visibility=Math.max(visibility,base+(pocket.visibility-base)*smoothStep(clamp(depth,0,1)));
 }
 return visibility;
}
function setupEnvironment(){hazardZones=(EnvironmentZones[p.system]||[]).map(([name,kind,pos,r])=>({name,kind,pos:pos.slice(),r}));lastHazard='';flight.environmentCall=null;environment={density:0,color:'#243b45',sensorRange:Infinity,labels:[],radiation:0};
 if(chartedOuterWrecks())placeOuterWreckFields();
 if(chartedAster())placeAsterClouds();
 if(chartedLens())placeLensClouds();
 if(chartedVeil19Clouds())placeVeil19Clouds();
 if(chartedGikka())placeGikka();
 if(chartedRift41())placeRift41Radiation();
 if(chartedRift5())hazardZones=hazardZones.filter(z=>z.name!=='Silent Front');
 const primary=frontierPrimary();
 if(chartedGammaStars())hazardZones.push({name:gammaStars.companion.name,kind:'stellar atmosphere',pos:gammaStars.companion.pos,r:gammaStars.companion.atmosphere,star:gammaStars.companion});
 if(primary)hazardZones.push({name:primary.name,kind:'stellar atmosphere',pos:chartedGammaStars()||chartedVeil19Clouds()?primary.pos:primary.lethalCenter||primary.pos,r:primary.atmosphere,star:primary});
 if(chartedTexasWorlds())placeTexasAtmospheres();
 if(chartedScholarSky())placeScholarHeat();
 if(chartedGreyhavenSky())placeGreyhavenHeat();
 if(chartedVeil19Clouds())placeVeil19Atmospheres();
 if(chartedTexasFields())placeNegraClouds();
 if(chartedNorthwake())hazardZones.push({name:'Atka',kind:'planetary atmosphere',pos:northwakeAtmosphere.pos,r:2100,star:northwakeAtmosphere});
 if(p.system==='Omicron Alpha'&&p.dawnBurialChart){
  const angle=20*Math.PI/180,bounds={pos:[26207,0,-9522],r:25000,axes:[15000,10000,25000],cos:Math.cos(angle),sin:Math.sin(angle)};
  hazardZones.push({...bounds,name:'Wake Cloud',kind:'nebula',color:'#285a50',visibility:1400,cloudScatter:true,
   pockets:[{pos:[26742,0,-19038],r:7000,edge:.2,visibility:4000}]},
   {...bounds,name:'Wake Cloud',kind:'radiation',dose:1.2});
 }
 if(chartedDawnWorlds())hazardZones.push(siltSound,{name:'Hollow Dawn primary',kind:'stellar atmosphere',pos:dawnSun.pos,r:dawnSun.atmosphere,star:dawnSun});
 if(p.system==='Omicron Alpha'&&p.dawnBurialChart)hazardZones.push({...alboradaDebris,colonyDebris:true,kind:'debris'});
 if(p.system==='Unknown Alpha'&&p.deepDawnChart)hazardZones.push({name:'Uncharted Dawn radiation',kind:'radiation',pos:frontierPatrolAreas['Unknown Alpha'].center,r:50000,dose:1.2,sourceDamage:100,patrolDose:'frontier'});
 if(p.system==='Omicron Gamma'&&p.crownBurialChart){
  const edge=Math.PI/3,walker=20*Math.PI/180;
  const bounds={pos:[18178,0,-34037],r:50000,axes:[25000,25000,50000],cos:Math.cos(edge),sin:Math.sin(edge)};
  hazardZones.push({...bounds,name:'Trial Cloud',kind:'nebula',color:'#507850',visibility:2000,cloudScatter:true,pockets:[]},
   {...bounds,name:'Trial Cloud',kind:'radiation',dose:.24},
   {pos:[24406,0,-43335],r:6000,name:'Trial grounds',kind:'radiation',dose:2.4},
   {pos:[-23049,0,5865],r:15000,axes:[10000,10000,15000],cos:Math.cos(walker),sin:Math.sin(walker),
    name:'Ochre Walk',kind:'nebula',color:'#966414',visibility:2000,pockets:[]});
 }
 if(p.system==='New York'&&chartedFrostline())hazardZones.push({name:'Restricted mine belt',kind:'minefield',pos:slateSurveyPoint(81640,0,2050),r:30000,frostline:true,origin:slateSurveyPoint(0,0,0)});
 if(p.system==='Magellan'&&p.wayfarerSurvey)configureWayfarerIce();
 if(p.system==='Leeds'&&p.greyhavenSurvey)placeGreyhavenSmog();
 if(p.system==='Cambridge'&&p.scholarsReachSurvey)placeScholarsClouds();
 if(p.system==='Kyushu'&&p.azureSurvey)placeAzureClouds();
 if(p.system==='New Tokyo'&&p.hoshinSurvey)placeHoshinFields();
 if(chartedPrison())placePrisonCloud();
 if(chartedHeartwater())placeHeartwaterClouds();
 if(chartedEisenmark())placeEisenmarkFields();
 if(chartedBrassSpire())placeSpireCloud();
 if(surveyedSilentArch())placeSilentArchCloud();
 if(p.system==='Tau-23'&&p.verdantSurvey)placeVerdantBelt();
 if(p.system==='Tau-29'&&p.hollowSurvey)placeHollowFields();
 if(p.system==='Tau-31'&&p.cedarSurvey)placeCedarIce(hazardZones[0]);
 if(p.system==='Omega-3'&&p.riftSurvey)placeWickCloud();
 if(p.system==='New York'&&p.cressetSurvey){
  const pos=slateSurveyPoint(-7460,0,63000),axis=V.unit(V.sub(slateSurveyPoint(-7459,0,63000),pos));
  const cloud=hazardZones.find(z=>z.name==='Cresset dust cloud');
  Object.assign(cloud,{pos,r:55000,axes:[55000,20000,35000],cos:axis[0],sin:axis[2],color:'#0a071e',visibility:1000});
  cloud.pockets=[[-16608,74974,.5,2000],[-10844,78091,.5,5000],[-16161,85302,.7,1500]].map(([x,z,edge,visibility])=>({pos:slateSurveyPoint(x,0,z),r:3000,edge,visibility}));
  const fixes=beckfordApproach.map(([,x,z])=>slateSurveyPoint(x,0,z)),[endX,endZ]=cressetRings.at(-1);
  const path=[slateSurveyPoint(endX,0,endZ),...fixes,beckfordSite()];
  const rand=seeded('Cresset basalt outcrops');
  for(let i=0;i<60;i++){
   const leg=i%(path.length-1),center=V.mix(path[leg],path[leg+1],rand()),a=rand()*Math.PI*2;
   const span=220+rand()*1000,r=12+rand()**2*60;
   const pos=V.add(center,[Math.cos(a)*span,(rand()-.5)*640,Math.sin(a)*span]);
   if(cloud.pockets.some(p=>dist(pos,p.pos)<p.r*.72+r)||path.slice(1).some((q,j)=>segmentGap(path[j],q,pos)<r+140))continue;
   if(world.some(e=>['station','wreck','lane','gate','rock'].includes(e.kind)&&dist(pos,e.pos)<r+e.r+80))continue;
   add('rock','Cresset basalt '+(i+1),pos,{fieldRock:true,r,scale:r,model:i%12,yaw:rand()*6,spin:rand()*.016,ore:2});
  }
 }
 if(p.system==='California'&&p.borderSurvey){
  const cloud=hazardZones.find(z=>z.name==='Sable Passage');placePassageCloud(cloud);
  const marks=passageSurvey.map(point=>passagePoint(...point));
  const legs=marks.slice(1).map((to,i)=>[marks[i],to,16,1400]);legs.push([marks.at(-1),laneRoutePort('Willard Research Station').pos,24,1800]);
  scatterIce(seeded('Sable ice crystals'),legs,cloud);
 }
 if(p.system==='New York'&&world.some(e=>e.name==='Pittsburgh')){
  // Two salvaged conveyor towers mark the turn where Kestrel crosses the patrol.
  const towers=[
   ['Broken towers · lifting head',[-440,675,-866],34,-.85,1.08,'Scrap Metal'],
   ['Broken towers · cable house',[-1000,565,-1390],24,1.16,-.68,'Copper']
  ];
  for(const [name,offset,size,yaw,roll,loot] of towers){
   const entry=p.system+'/'+name;
   add('wreck',name,patrolPoint(offset),{supplyArm:true,entry,loot,amount:3,salvaged:!!p.discovered[entry],scale:size,r:size*3.2,yaw,roll});
  }
  const center=patrolPoint(depotFieldOffset);
  const radius=6850,inv=1/radius;
  hazardZones.push({name:'Foundry particle cloud',kind:'haze',pos:center,r:radius,
   sheet:[inv,0,0,0,inv,0,0,0,inv]});
  const rand=seeded('Foundry outer debris');
  for(let i=0;i<42;i++){
   const a=rand()*Math.PI*2,d=1350+rand()*5320,r=10+rand()*52;
   add('rock','Foundry debris '+(i+1),V.add(center,[Math.sin(a)*d,(rand()-.5)*1300,Math.cos(a)*d]),{fieldRock:true,scale:r,r,model:i%12,spin:rand()*.06,ore:2});
  }
 }
 if(p.system==='New York'&&(p.mission?.rescueRevision||p.striderFell))hazardZones.push({name:'Badlands repair field',kind:'haze',repairField:true,pos:laneRoutePort('Buffalo Base').pos.slice(),r:16600});
 if(chartedVeil())placeVeilCloud();else if(p.system==='Sigma-13')hazardZones.push({name:'Gas-war anchorage',kind:'radiation',pos:kesselWreck,r:2700,dose:.22});
 if(chartedTidehaven())placeTidehavenFields();
 if(chartedForge())placeForgeFields();
 else if(p.system==='Frankfurt')hazardZones.push({name:'Experimental yard perimeter',kind:'radiation',pos:prototypeYardCenter(),r:3600,dose:.095});
 if(p.system==='Chugoku'&&!chartedBrassSpire()||p.system==='Honshu'&&!chartedHeartwater())populateYardRocks();
 for(const z of hazardZones){if(z===gikkaField||z.veil19||chartedFurnace()||z===walkerCloud||z.site?.radius||z.site===finchCloud||p.system==='Omicron Beta'&&chartedOuterWrecks()&&z.kind==='radiation'||z.clearIce||z.forgePerimeter||z.frostline||z.colonyDebris||z.silt)continue;
  if(z.barrier)populateWayfarerIce(z);else if(z.kind==='ice'&&p.system==='Magellan')populateLanternIce();else if(z.kind==='ice'&&p.system==='Tau-31')populateCedarIce();else if(z.kind==='ice'&&p.system==='Cambridge')populateScholarsIce(z);else if(z.kind==='ice')populateWickIce(z);if(['gas','minefield'].includes(z.kind)){const rand=seeded(p.system+z.name);for(let i=0;i<18;i++){const angle=rand()*Math.PI*2,rad=z.r*(.22+rand()*.7),pos=V.add(z.pos,[Math.cos(angle)*rad,(rand()-.5)*z.r*.45,Math.sin(angle)*rad]);if(world.some(e=>['planet','station','lane','gate'].includes(e.kind)&&dist(e.pos,pos)<e.r+100))continue;add('hazard',z.kind==='gas'?'Volatile gas pocket':'Abandoned mine',pos,{hazardType:z.kind,r:z.kind==='gas'?28:12,scale:z.kind==='gas'?4:2,health:20,damage:z.kind==='gas'?24:65,trigger:z.kind==='gas'?48:35})}}
  for(const e of world.filter(e=>e.kind==='rock'&&!e.plasmaRock&&!e.gikkaRock&&!e.verdantStone&&!e.colonyPlate&&dist(e.pos,z.pos)<z.r)){e.ore=4;if(z.kind==='radiation')e.good='Diamonds'}
 }
 placeSternReckoningField();placeSableWatchField();
 if(chartedIronmereCarbon())placeIronmereIce();
 placeFrontierMining();
 if(chartedNewgate()||chartedRift41()||chartedRift5()||chartedOuterWrecks()&&nativeWreckCharts[p.system]?.fixedFields)setupRift41Minefields();
}
function populateWickIce(zone){
 const rand=seeded(zone.name);
 if(p.riftSurvey&&p.system==='Omega-3'){
  const pocket=wickIcePocket(),site=wickSite(),hole=laneRoutePort('hole:Cambridge');
  wickSoundShelves(pocket,site);
  scatterIce(rand,[[pocket,site,90,2200],[site,hole.pos,100,4200],[zone.pos,pocket,65,3300]],zone);return;
 }
 for(let i=0;i<85;i++){
  const center=V.mix(wickIcePocket(),wickSite(),rand()),a=rand()*Math.PI*2,d=180+rand()*1500,r=15+rand()*45;
  const pos=V.add(center,[Math.sin(a)*d,(rand()-.5)*650,Math.cos(a)*d]);
  if(dist(pos,wickSite())>220&&dist(pos,wickIcePocket())>130)add('rock','Wick ice '+(i+1),pos,{ice:true,model:i%12,scale:r,r,yaw:rand()*6,spin:rand()*.02,good:'Water',ore:2});
 }
}
function populateLanternIce(){
 const rand=seeded('Lantern ice field'),inbound=world.find(e=>e.destination==='New York'&&e.kind==='gate').pos,anchor=laneRoutePort('Mactan Base').pos;
 const target=laneRoutePort('Freeport 4').pos,fix=V.mix(inbound,target,.48);
 scatterIce(rand,[[inbound,fix,45,1800],[fix,anchor,55,1700],[anchor,anchor,28,1200]]);
}
function populateCedarIce(zone){
 const port=laneRoutePort('Holman Outpost').pos,end=expeditionPortal('hole','Tau-29').pos;
 const entry=escapeLane('Holman Outpost → gate:Tau-23');
 scatterIce(seeded('Cedar ice shelf'),[[port,entry.pos,32,2000],[entry.pos,getE(entry.mate).pos,75,1600],[getE(entry.mate).pos,end,48,2200]],zone);
}
function scatterIce(rand,stretches,cloud){
 for(const [from,to,amount,spread] of stretches){
  for(let i=0;i<amount;i++){
   const center=V.mix(from,to,rand()),angle=rand()*Math.PI*2,rad=190+rand()*spread;
   const pos=V.add(center,[Math.cos(angle)*rad,(rand()-.5)*650,Math.sin(angle)*rad]),r=12+rand()**2*70;
   if(cloud&&(zoneDepth(cloud,pos)<.3||cloud.pockets?.some(p=>dist(pos,p.pos)<p.r+r)||
     stretches.some(([a,b])=>segmentGap(a,b,pos)<r+120)))continue;
   if(world.some(e=>['station','planet','gate','hole','rock'].includes(e.kind)&&dist(pos,e.pos)<r+e.r+85))continue;
   add('rock','Ice fragment '+(i+1),pos,{ice:true,fieldRock:true,r,scale:r,model:i%12,yaw:rand()*6,spin:rand()*.03,ore:1,good:'Water'});
  }
 }
}
function environmentAt(pos){const result={density:0,color:'#243b45',sensorRange:Infinity,labels:[],radiation:0};for(const z of hazardZones){const depth=zoneDepth(z,pos);if(depth<=0)continue;
 if(z.launchScreen&&segmentGap(z.launchScreen.start,z.launchScreen.end,pos)<z.launchScreen.r){
  result.launchScreen=true;continue;
 }
 if(z.furnaceDose&&inFurnaceShadow(pos)){
  if(!result.labels.includes('Planetary radiation shadow'))result.labels.push('Planetary radiation shadow');
  result.radiation=.00012;result.radiationShadow=true;continue;
 }
 if(z.silt){result.labels.push(z.name+' · dust field');result.density=Math.max(result.density,.00012*depth);result.color='#77736a';result.sheet=siltTransform;result.sheetEye=sheetVector(siltTransform,V.sub(pos,z.pos));continue}
 if(z.colonyDebris){
  result.density=Math.max(result.density,.00052*depth);result.color='#183e34';
  result.cloudScatter=true;result.skyFogPath=3200;continue;
 }
 const sheltered=z.shelter&&dist(pos,z.shelter.pos)<=z.shelter.r||z.prisonCloud&&z.pockets.some(p=>dist(pos,p.pos)<p.r*(1-p.edge));if(!sheltered)result.labels.push(z.name+' · '+z.kind);
 if(z.sourceDamage&&(!result.damagingZone||z.r<result.damagingZone.r)){
  result.damagingZone=z;result.sourceDamage=z.sourceDamage*depth;
 }
 if(z.kind==='sensor interference'){
  result.sensorRange=Math.min(result.sensorRange,shipContactRange*(1-depth*z.loss));
  continue;
 }
 if(z.sheet){
  result.sheet=z.sheet;result.sheetEye=sheetVector(z.sheet,V.sub(pos,z.pos));
 }
 if(z.site?.gas){if(z.site.field!=='Copperwash pocket')result.sensorRange=Math.min(result.sensorRange,1700/(1+depth));continue}
 if(z.star){
  if(dist(pos,z.star.lethalCenter||z.pos)<=z.star.lethalRadius){
   const edge=z.star.edge?clamp((z.star.lethalRadius-dist(pos,z.pos))/(z.star.lethalRadius*z.star.edge),0,1):1;
   result.stellarDamage=(z.star.damage??10000)*edge;
   if(z.kind==='planetary atmosphere')result.planetaryHeat=true;
  }
  continue;
 }
 if(z.repairField){
  // A fixed dust-free volume around the receiving arms. Both renderers
  // subtract only the chord inside it, preserving the surrounding cloud,
  // distant silhouettes, flight hazards and the original scanner limit.
  result.voidOffset=V.sub(z.pos,pos);result.voidRadius=520;
  if(result.cressetDust)result.cressetDust*=smoothStep(clamp((V.len(result.voidOffset)-380)/310,0,1));
 }
 if(z.forgePerimeter){result.radiation+=depth*5;continue}
 if(z.clearIce){result.crystals=Math.max(result.crystals||0,depth);continue}
 if(z.pockets){
  const veil=z.veil19&&veil19Weather(z,pos,depth),far=veil?veil.far:passageVisibility(z,pos);
  if(veil){result.shelfWeather=veil.weather;result.veil19Shell=veil.shell;result.veil19Sun={depth,intensity:z.veil19.sun[0],scale:z.veil19.sun[1]}}
  if(z.plasmaCloud)result.shelfWeather=plasmaCloudWeather(z,pos,depth);
  if(z.asterCloud)result.shelfWeather=asterCloudWeather(worldClock,depth,z.asterCloud);
  if(z===walkerCloud)result.shelfWeather=shelfWeather(worldClock,depth*1700/far,true);
  if(z.site===finchCloud)result.shelfWeather=shelfWeather(worldClock,depth*1500/far);
  // Five per cent of a hull's contrast remains at the published fog limit.
  result.density=Math.max(result.density,depth*Math.log(20)/(.65*(far-(z.fogNear||0))));
  if(!z.opticalOnly)result.sensorRange=Math.min(result.sensorRange,far/depth);
  result.color=z.color;
  if(z.orbitalColumn)result.skyFogPath=result.orbitalColumn=z.orbitalColumn;
  if(z.fogNear){result.voidRadius=z.fogNear;result.voidOffset=[0,0,0];result.skyFogPath=(far-z.fogNear)*.65}
  if(z.cloudScatter)result.cloudScatter=true;
  else if(z.barrier){result.barrier=depth;result.crystals=depth}else if(z.visibility&&z.kind!=='ice')result.cressetDust=depth*z.visibility/far;else result.crystals=depth*(z.visibility||1750)/far;
  continue;
 }
 if(z.kind==='nebula'||z.kind==='gas'){result.density=Math.max(result.density,depth*.006);result.sensorRange=Math.min(result.sensorRange,2600-2050*depth);result.color=z.color||(z.kind==='gas'?'#4a3831':'#243b45')}if(z.kind==='mist'){result.density=Math.max(result.density,depth*.00032);result.color='#31595b';result.sensorRange=Math.min(result.sensorRange,8600-depth*3300)}if(z.kind==='ice'){result.density=Math.max(result.density,depth*.00058);result.color='#2b5079';result.sensorRange=Math.min(result.sensorRange,9000-depth*3200)}if(z.kind==='haze'){result.density=Math.max(result.density,depth*.00037);result.color='#47405f';result.sensorRange=Math.min(result.sensorRange,7600-depth*2600)}if(z.kind==='dust'){result.density=Math.max(result.density,depth*.00016);result.color='#96623e';result.sensorRange=Math.min(result.sensorRange,14500-depth*3200)}if(z.kind==='radiation')result.radiation+=depth*(z.dose??(p.system==='Omega-41'?5:2.5))}return result}
// Stable dust positions give the pilot a visual speed reference even in thick fog.
const passageIceDust=(()=>{
 const rand=seeded('Sable Passage suspended ice');
 return Array.from({length:150},()=>[rand()*1000,rand()*1000,rand()*1000,rand()*6.28]);
})();
function drawCressetDust(r,camera,t){
 const density=r.fog.cressetDust;if(!density)return;
 const eye=camera.eye,wrap=v=>v-600*Math.floor((v+300)/600);
 for(let i=0;i<20;i++){
  const [x,y,z,phase]=passageIceDust[i],offset=[wrap(x-eye[0]+t*.8),wrap(y-eye[1]),wrap(z-eye[2]+t*.6)];
  const range=V.len(offset);if(range>=300||range<=100)continue;
  const fade=smoothStep(clamp((range-100)/100,0,1))*smoothStep(clamp((300-range)/65,0,1));
  const light=density*fade*(.12+.055*Math.sin(t*.6+phase));
  r.glow(V.add(eye,offset),[light*.55,light*.32,light],60+phase*6);
 }
}
function drawPassageIce(r,camera,t){
 const radioactive=r.fog.shelfWeather?.key,opacity=radioactive?r.fog.shelfWeather.strength:r.fog.crystals;if(!opacity)return;
 const wrap=v=>v-1000*Math.floor((v+500)/1000),eye=camera.eye;
 for(let i=0,count=radioactive?(r.fog.shelfWeather.dustCount??50):passageIceDust.length;i<count;i++){
  const [x,y,z,phase]=passageIceDust[i];
  const dx=wrap(x-eye[0]+t*.8),dy=wrap(y-eye[1]+t*.2),dz=wrap(z-eye[2]+t*.5);
  const range=Math.hypot(dx,dy,dz);if(range>=500||range<4)continue;
  const light=opacity*(1-smoothStep(clamp((range-300)/200,0,1)))*Math.min(1,(range-4)/20)*(.35+.15*Math.sin(t*.4+phase));
  r.glow([eye[0]+dx,eye[1]+dy,eye[2]+dz],r.fog.shelfWeather?.dustTint?V.mul(r.fog.shelfWeather.dustTint,light):radioactive?[.22*light,.48*light,light]:[.65*light,.78*light,light],.9);
 }
}
// Every retail ship package carries scanner 01. Public navigation signals
// and mission markers also guide the pilot outside the receiver's 2.5 km range.
const shipContactRange=2500;
function scannerContact(e){return isFlightVessel(e)||['salvage','mine','torpedo'].includes(e.kind)}
function radarPosition(e){
 const delta=V.sub(pilotSightFix(e),flight.pos),scale=1/Math.max(shipContactRange,V.len(delta));
 return [V.dot(delta,flight.direction[0])*scale,-V.dot(delta,flight.direction[2])*scale];
}
function sensorVisible(e){
 if(!e||e.dead||e.docked||e.kind==='decoy'||e.outerBattery!=null||e.plasmaBattery)return false;
 if(e.margravineGuard||e.expeditionRole==='flag'){
  const s=p.mission?.expeditionState;
  if(s?.margravineSurvey&&s.leg==='defectors'&&s.phase==='guide')return false;
 }
 // Senet identifies the survey station once the pursuit passes. Until
 // then the ice masks its beacon, but earlier surveys remain available.
 if(e.wick&&expeditionLeg()==='ice'&&p.mission.expeditionState?.phase!=='shelter'&&
    !p.notebook?.[JSON.stringify(['station',[p.system,e.name]])])return false;
 // The distant follow waypoint is redundant while flying on Milo's wing.
 if(e.witnessFix&&(witnessAssignment()?.witness?.ending||flight.autoMode==='formation'&&getE(flight.auto)?.witnessRole==='lighter'))return false;
 if(e.kind==='brokenRelay')return !!winterRelay(e);
 if(e.cloak>=.99&&(e.silverPatrol!=null||e.heronPursuer||e.yardScreen||e.sundialScreen||e.cedarFleet||e.digInterdictor||e.plasmaGuard||e.colonyWatch!=null||e.ridgePatrol!=null||e.liftRaid!=null||e.gateRaid!=null||e.evacHeavy&&(p.mission?.expeditionState?.ridgeFlight||p.mission?.expeditionState?.liftRun||p.mission?.expeditionState?.gateSortie)||e.greyhavenExaminer||e.tidalPursuit||e.hiddenDefector||e.bellFoe||e.arrayAce||e.arrayEscort||e.prisonContact!=null))return false;
 const distance=dist(e.pos,flight.pos);
 if(e.prisonIceCell||e.juniperCell||e.mantleCell||e.outerRockCell)return distance<=Math.min(environment.sensorRange,e.id===focusId?2400:260+e.r);
 if(e.frostlineCell)return distance<=Math.min(environment.sensorRange,e.id===focusId?1200:260);
 if(e.mission||e.id===objectiveId||surveyedOreMoor(e)||['station','planet','gate','lane','waypoint'].includes(e.kind))return true;
 if(scannerContact(e)&&distance>shipContactRange+(e.r||0))return false;
 if(discoveryContact(e)&&!locationKnown(e)&&distance>discoveryRange(e))return false;
 return distance<=environment.sensorRange&&distance<=environmentAt(e.pos).sensorRange;
}
// The receiver reports the incident field and the fitted ship’s expected hull loss.
function radiationReading(env=environment){
 const dose=env.radiation||0,heat=env.stellarDamage||0;
 const shield=clamp(p.shield/Math.max(1,maxShield()),0,1);
 const loss=env.sourceDamage?(heat||zonePilotLoss(env.sourceDamage)):heat+dose*(1-.45*shield);
 const band=heat?3:dose>=1?2:dose>=.01?1:0;
 const label=heat?(env.planetaryHeat?'ATMOSPHERIC ENTRY':'STELLAR HEAT'):env.launchScreen?'LAUNCH SCREEN':env.radiationShadow?'PLANET SHADOW':band===2?'HIGH RADIATION':band===1?'RADIATION':dose?'TRACE':'CLEAR';
 return {band,label,loss};
}
function radiationRate(loss){
 const perMinute=loss*60;
 if(perMinute===0)return '0';
 if(perMinute<.1)return '<0.1';
 return perMinute<10?perMinute.toFixed(1):String(Math.round(perMinute));
}
function radiationReport(reading){
 return reading.label+' · '+radiationRate(reading.loss)+' hull/min';
}
function radiationAlarm(reading){
 const previous=flight.radiationBand||0;
 flight.radiationBand=reading.band;
 if(reading.band>previous){
  flight.cautionAcknowledged=false;
  if(simTime>=(flight.radiationToneAfter??-Infinity)||reading.band>=(flight.lastRadiationToneBand||0)+1){
   sound('alert');flight.radiationToneAfter=simTime+6;flight.lastRadiationToneBand=reading.band;
   if(!(radio?.time>0)&&!AudioDeck.isSpeaking()){
    const line=['','Radiation detected.','High radiation. Find cover.','Stellar heat. Turn back.'][reading.band];
    AudioDeck.speak(line,'Ship computer');
   }
  }
  notify(radiationReport(reading),3200);
 }else if(reading.band<previous||environment.radiationShadow&&!flight.inRadiationShadow){
  notify(radiationReport(reading));
 }
 flight.inRadiationShadow=!!environment.radiationShadow;
}
function hullExposure(damage){if(damage<=0||mode!=='flight')return;p.hull=Math.max(0,p.hull-damage);if(p.hull===0){flight.auto=null;mode='dead';deathPage()}}
function explodeHazard(e){if(!e||e.dead||e.walkerGas&&e.rechargeAt>(p.walkerGasTime||0))return;
 if(e.walkerGas){e.rechargeAt=(p.walkerGasTime||0)+2;(p.walkerGasTimers??={})[e.walkerGas]=e.rechargeAt;e.health=18}else e.dead=true;if(e.forgeMine!=null)(p.forgeSpentMines??=[]).push(e.forgeMine);if(e.oxygenKey)(p.veilBurned??={})[e.oxygenKey]=true;if(e.fenceMine)(p.clearedFenceMines??=[]).push(e.fenceMine);if(e.kesselMine&&step()?.kessel)(expeditionState().spentMines??=[]).push(e.kesselMine);effect3D('detonation',e.pos,e.hazardType==='gas'?65:45);burst(e.pos,'#ffb577',18,50);soundAt('explosion',e.pos,{size:e.hazardType==='gas'?65:45});const range=e.blastRange||e.trigger*2;if(dist(e.pos,flight.pos)<range)takeHit(e.damage*(1-dist(e.pos,flight.pos)/range),'explosive');for(const ship of world.filter(q=>!q.dead&&['enemy','traffic','escort'].includes(q.kind)&&dist(q.pos,e.pos)<range)){if(!world.includes(ship))continue;if(ship.kind==='escort')damageEscort(ship,e.damage);else hurt(ship,e.damage,undefined,'explosive',false)}}
function environmentalCall(label){
 const lines=VoiceBank.environmentWarnings;
 if(chartedPrison()&&label==='Frostline ice nebula · nebula')return VoiceBank.frostlineFog;
 if(label.includes(' · stellar atmosphere'))return lines.stellar;
 if(label.includes(' · planetary atmosphere'))return lines.planet;
 if(label.includes(' · minefield'))return lines.mines;
 if(chartedVeil19Clouds()){
  if(label.includes('Donryu Cloud · nebula'))return lines.donryu;
  if(label.includes('Hiryu Cloud · nebula'))return lines.hiryu;
 }
 if(/ · (?:debris|asteroid field)/.test(label))return lines.debris;
 if(/ · (?:nebula|gas|dust|haze|ice|mist)/.test(label))return lines.cloud;
 return lines.general;
}
function updateEnvironment(dt){if(p.system==='Dresden'&&p.ashenwaldExtractionSurvey||p.system==='Edinburgh'&&p.highfellWaterSurvey||p.system==='Tau-23'&&p.berylExtractionSurvey||p.system==='Tau-29'&&p.drift29ExtractionSurvey||p.system==='Tau-31'&&p.drift31ExtractionSurvey||p.system==='Leeds'&&p.greyhavenExtractionSurvey||p.system==='Manchester'&&p.ironmereExtractionSurvey){p.walkerGasTime=(p.walkerGasTime||0)+dt;updateWalkerCutters(dt)}if(chartedGikka())updateGikka(dt);if(chartedIronmereCarbon())updateIronmereIce(dt);if(p.system==='Omicron Alpha')updateSiltSound(dt);if(chartedOuterWrecks()){updateOuterWreckFields();if(nativeWreckCharts[p.system]?.hasTransportPods)updateTransportPods(dt);if(chartedFurnace()){p.furnaceShiftTime=(p.furnaceShiftTime||0)+dt;updateFurnaceDrift(dt);updateWalkerCutters(dt)}if(chartedWalker()){p.walkerGasTime=(p.walkerGasTime||0)+dt;updateWalkerDrift(dt);updateWalkerPods(dt);updateWalkerCutters(dt)}if(p.system==='Omicron Beta')updateFinchDrift(dt)}const frostline=hazardZones.find(z=>z.frostline);if(frostline)updateFrostlineMines(frostline);if(chartedPrison()){updatePrisonIce();updatePrisonDrift(dt)}if(chartedVeil())updateVeilOxygen();if(chartedBrassSpire())updateSpireRocks();if(surveyedSilentArch())updateSilverRocks();if(chartedJuniper())updateJuniperRocks();if(innerSphereActive())updateInnerDebris(dt);updateFrontierMining(dt);if(flight.riftCells)updateRift41Minefields(dt);environment=environmentAt(flight.pos);
 const reading=radiationReading();
 if(flight.winterScan)updateWinterScan(dt);
 if(p.coatBadge&&p.system==='Galileo')recordCoatExposure(dt,reading);
 radiationAlarm(reading);
 const label=environment.labels.filter(s=>!s.endsWith(' · sensor interference')&&!s.endsWith(' · radiation')&&s!=='Planetary radiation shadow'&&
  (!chartedFurnace()||!s.endsWith(' · asteroid field')&&!s.endsWith(' · stellar atmosphere'))).join(' / ');
 const signalOnly=!label&&!reading.band&&environment.labels.some(s=>s.endsWith(' · sensor interference'));
 const alertState=label||(signalOnly?'sensor interference':'');
 if(alertState!==lastHazard){
  flight.environmentCall=null;
  if(environment.sheet&&environment.labels.length===1)notify('Entering '+siltSound.name+' · dust field');
  else if(label){
   notify(label);
   flight.environmentCall=environmentalCall(label);
  }else if(signalOnly)flight.environmentCall='Sensor range reduced.';
  lastHazard=alertState;
 }
 // An advisory can wait for the current transmission. Leaving its region
 // withdraws it even when there was never a gap on the radio.
 if(flight.environmentCall&&!(radio?.time>0)&&!AudioDeck.isSpeaking()){
  say(flight.environmentCall,'Ship computer');flight.environmentCall=null;
 }
 const sourceZone=hazardZones.find(z=>z.sourceDamage);
 if(sourceZone){
  applyPilotZoneDose(dt,environment.stellarDamage?0:environment.sourceDamage||0);
  if(sourceZone.patrolDose&&mode==='flight')updateSurveyedPatrolExposure(dt,sourceZone);
 }
 if(!environment.sourceDamage||environment.stellarDamage)hullExposure(dt*reading.loss);
 if(mode!=='flight')return;
 const hostiles=world.filter(e=>e.kind==='enemy'&&!e.dead);
 for(const e of world){if(e.kind!=='hazard'||e.dead||e.walkerGas&&e.rechargeAt>(p.walkerGasTime||0))continue;if(dist(e.pos,flight.pos)<e.trigger||hostiles.some(q=>!q.dead&&dist(q.pos,e.pos)<e.trigger))explodeHazard(e)}
 if(target()&&!chartContactVisible(target()))focusId=null;
 const tracked=getE(flight.auto);
 if(tracked&&scannerContact(tracked)&&!sensorVisible(tracked)){
  const missed=flight.autoMode==='formation'&&tracked.asterTrade&&tracked.npcLane;
  flight.auto=null;flight.autoMode=null;flight.localCourse=null;flight.cruise=false;flight.charge=0;
  // A missed coupling leaves us pointed straight down a live freight
  // lane. Cut thrust instead of handing back the helm at full throttle.
  flight.throttle=missed?0:clamp(flight.speed/ship().speed,0,1);
  notify(missed?'Convoy out of range · braking · manual flight':'Contact lost · manual flight');
 }
}
function laneRepairUntil(e){
 let until=Math.max(e.disabledUntil||0,getE(e.mate)?.disabledUntil||0);
 if(e.gridRings)for(const id of e.gridRings)until=Math.max(until,getE(id)?.disabledUntil||0);
 return until;
}
function laneOffline(e){return e?.kind==='lane'&&(beringRaidOffline(e)||cordonClosed(e)||e.convoyJammed===true||laneRepairUntil(e)>simTime)}
function damageLane(e,damage){if(!e||e.kind!=='lane'||laneOffline(e)||protectedWatchRing(e))return;e.laneHull=(e.laneHull??180)-damage;if(e.laneHull>0)return;e.disabledUntil=simTime+30;e.laneHull=0;notify('Trade lane disrupted · repair crews responding',4500);sound('alert')}
function updateLaneRepairs(){for(const e of world){if(e.kind!=='lane'||!e.disabledUntil||e.disabledUntil>simTime)continue;e.disabledUntil=0;e.laneHull=180;notify('Trade lane repaired · coupling restored')}}
function releaseDisruptedLane(){
 const t=transit;if(!t?.lane)return;
 const course=flight.localCourse,destination=course&&getE(course.destination);
 transit=null;flight.localCourse=null;flight.boost=false;flight.cruise=false;flight.charge=0;
 flight.auto=null;flight.autoMode=null;flight.speed=60;flight.vel=V.mul(flight.direction[2],60);
 // Keep a plotted destination for the pilot to recall. Emergency release
 // never carries clearance across a disruption or engages a drive by itself.
 if(!p.mission&&!t.formation&&destination){
  flight.releasedCourse={system:p.system,destination:destination.id,requestDock:!!course.requestDock};
  flight.throttle=0;flight.engineKill=false;
  save();
 }else flight.throttle=Math.min(1,60/ship().speed);
 say('Trade lane disrupted. Emergency release. You have the controls.','Lane control');
 if(p.system==='Leeds')divertGreyhavenEscort(t);
 if(p.system==='Kyushu'||p.mission?.expeditionState?.serpentFlight||p.yardCourse&&!p.mission)resetFlightRelayEntry(t);
}
function environmentHUD(){
 const labels=environment.labels.filter(s=>!s.endsWith(' · radiation')&&s!=='Planetary radiation shadow');
 if(!labels.length)return '';
 const full=labels.join(' / ')+(environment.density?' · SENSOR INTERFERENCE':'');
 if(!ui.deck)return '<small class="hazardStatus">'+esc(full)+'</small>';
 // The port glass has room for one advisory beneath the drive state.
 // Keep place names on hover and read out the actual local sensor limit.
 const limited=Number.isFinite(environment.sensorRange);
 const kinds=new Set(labels.map(s=>s.split(' · ').at(-1)).filter(s=>!limited||s!=='sensor interference'));
 const status=[...kinds].join(' / ').toUpperCase();
 const reach=limited?'SENSORS '+num(environment.sensorRange)+' m':environment.density?'INTERFERENCE':'';
 const text=[status,reach].filter(Boolean).join(' · ');
 return '<small class="hazardStatus" title="'+esc(full)+'" aria-label="'+esc(full+(limited?' · '+reach:''))+'">'+esc(text)+'</small>';
}
function updateDosimeter(reading=radiationReading()){
 const button=$('#dosimeter');if(!button)return;
 const hidden=!(reading.loss||chartedFurnace());
 if(button.hidden!==hidden)button.hidden=hidden;
 if(hidden)return;
 cockpitLamps();
 const value=radiationReport(reading);
 const pressed=String(!!(reading.band&&flight.cautionAcknowledged));
 if(button.textContent==='☢ '+value&&button.getAttribute('aria-pressed')===pressed&&
    button.getAttribute('data-band')===String(reading.band))return;
 button.textContent='☢ '+value;
 button.setAttribute('data-band',String(reading.band));
 button.setAttribute('aria-label',value+(reading.band?' · Acknowledge caution':' · Inspect ship status'));
 button.setAttribute('aria-pressed',pressed);
}
function laneBrackets(e){const basis=V.basis(e.yaw||0,e.pitch||0,e.roll||0);return Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return mountToWorld([Math.sin(a)*1.47,Math.cos(a)*1.47,-.65],e.pos,basis,e.scale)})}
function laneSegmentHit(from,to,e){const d=V.sub(to,from),len=V.len(d);return len>0&&!!transitFrameContact(e,from,V.mul(d,1/len),len)}
function laneRayHit(from,axis,e){return transitFrameContact(e,from,axis)?.distance??null}

function populateYardRocks(){
 const home=p.system==='Chugoku',center=home?yardPort().pos:yardScoutFix,rand=seeded(p.system+' old survey belt');
 const axis=home?V.unit(V.sub(expeditionPortal('hole','Honshu').pos,center)):V.unit(V.sub(yardCloudLip,center));
 for(let i=0;i<96;i++){
  const angle=rand()*Math.PI*2,r=12+rand()**2*86,span=300+rand()*1600;
  const pos=V.add(V.add(center,V.mul(axis,(rand()-.22)*14700)),[Math.cos(angle)*span,(rand()-.5)*1250,Math.sin(angle)*span]);
  if(world.some(e=>['planet','station','hole','gate','rock'].includes(e.kind)&&dist(e.pos,pos)<r+e.r+110))continue;
  add('rock','Basalt fragment '+(i+1),pos,{fieldRock:true,model:i%12,scale:r,r,yaw:rand()*6,spin:rand()*.013,ore:2});
 }
}
