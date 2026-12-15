'use strict';

// One permanent shuttle per excavator. These are working routes, separate
// from the patrol chart. A distant shuttle must still make its deliveries.
function hollowShiftEligible(){
 return p.system==='Tau-29'&&p.hollowSurvey&&p.drift29ExtractionSurvey&&surveyPilotEligible()&&!p.mission;
}
registerFrontierPatrolSurvey('Tau-29',()=>p.hollowSurvey&&p.drift29ExtractionSurvey&&surveyPilotEligible(),[]);
saffronFactions.carbonWorks=drift29Owners.Hydrocarbons;
saffronFactions.juniperWorks=drift29Owners.Water;
const hollowServices=drift29Extractors.map(site=>{
 const [name,supply,quantity,load,delay,note]=({
  2:['Red Spindle','Polymers',36,114,8,'A child on the dispatch channel asked for the old pipe lining. They cut it into roof tiles at Brass Hollow.'],
  4:['Sundial','Polymers',42,126,32,'The captain puts a white thumbprint on each new seal. You can count the repairs from the window.'],
  5:['Little Rain','Terraforming Gases',24,120,8,'They keep a tray of broad beans under a lamp by the forward hatch. The roots hang in last night’s melt.'],
  6:['Pitcher','Fertilizer',30,112,31,'The greenhouse gets the first draw. The last goes to the families living above the pumps.'],
  7:['Old Measure','Terraforming Gases',28,96,54,'The scale on the bow reads in buckets. The watch still uses the dented original to check the meters.']
 })[site.slot];
 const channel=site.product==='Water'?hollowChannels.water:hollowChannels.carbon;
 const {receiver,fleet,lights}=channel,near=lights[0],far=lights.at(-1),key='hollow/'+site.slot;
 const direction=V.unit(V.sub(far,near)),cross=V.unit(V.cross([0,1,0],direction));
 // Both levels run on the collar side of the lamps. The back of
 // each rig is solid rock. Laden ships take the upper track.
 const offset=V.mul(cross,channel.side*465);
 // Leave the line abeam of the assigned rig, never turn back across it.
 const end=V.add(near,V.mul(direction,V.dot(V.sub(site.pos,near),direction)));
 const route={key,name,callsign:name,fleet,level:11,playerSlot:[72,36,-82],
  legs:[[V.add(near,offset),V.add(end,offset)]],build:(_route,pos,slot)=>createRegionalTransport(saffronFactions[fleet],pos,slot)};
 frontierPatrolSurveys.get('Tau-29').byKey.set(key,route);
 return {site,channel,receiver,route,supply,quantity,load,delay,note};
});
function startHollowHaulage(){
 if(!hollowShiftEligible()||p.saffronPatrols?.hollowShift)return;
 if(!hollowServices.every(s=>cedarFreightPort(s.site.name)&&laneRoutePort(s.receiver)))return;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 state.hollowShift=true;
 for(const service of hollowServices){
  const {site,route,receiver,delay}=service;
  const port=laneRoutePort(receiver),rig=cedarFreightPort(site.name);
  const origin=delay>10&&p.port!==rig.name&&dist(flight.pos,rig.pos)>5000?rig:port;
  berthWorksCarrier(state,route,origin,origin===rig?receiver:site.name,{hollow:site.slot},delay);
 }
}
function hollowService(e){
 return hollowServices.find(s=>s.site.slot===e.cedarHaul.hollow);
}
function hollowRoundTrip(entry,s){
 const signed=(port,good)=>entry?.waybills?.some(bill=>bill.port===port&&
  bill.lines.some(line=>line.name===good&&line.received>0));
 return signed(s.site.name,s.supply)&&signed(s.receiver,s.site.product);
}
function hollowReply(s){
 return s.site.product==='Water'?
  'The first draw goes upstairs to the school greenhouse. The children grow the beans for the next shift. I found a pod tucked into my copy of the bill.':
  'The old liners came back in strips, each stamped with a cabin number. The crews are patching the roofs above the tanks before they start on their own.';
}
function hollowDesk(){
 if(!p.saffronPatrols?.hollowShift||!hollowShiftEligible())return '';
 const crews=hollowServices.filter(s=>s.receiver===p.port);
 if(!crews.length)return '';
 const water=crews[0].site.product==='Water';
 const entries=Object.values(p.notebook||{}).filter(e=>e.hollowShift);
 const traced=crews.find(s=>entries.some(e=>e.hollowShift===s.site.slot&&hollowRoundTrip(e,s)));
 return '<article class="leftcard section"><span class="eyebrow">Dispatch · '+crews[0].channel.label+'</span><h2>'+
  (water?'First draw':'The tank run')+'</h2><p>'+
  (traced?traced.route.name+' · Both legs signed. '+hollowReply(traced):
  (water?'Three crews take supplies out to the ice cutters. Follow a ship back to see who gets the first water.':
   'Two carriers bring fresh liners to the carbon works. Their holds come back full of hydrocarbons.')+
  ' Launch, open the pilot log and scan a shuttle. Join formation until it docks. Repeat on its return trip for both signatures.')+'</p>'+
  button('Read the shift board','log','act')+'</article>';
}
function hollowFreightNote(entry){
 const service=hollowServices.find(s=>s.site.slot===entry.hollowShift);
 if(!service)return entry.cargo;
 const bill=entry.waybills?.[0],line=bill?.lines[0];
 if(hollowRoundTrip(entry,service))return service.note+' '+hollowReply(service);
 return service.note+' '+entry.cargo+'.'+(line?' '+DisplayNames.text(bill.port)+' signed for '+line.received+' × '+line.name+'.':'');
}
