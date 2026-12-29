'use strict';

// Canonical faction names also used by the flight reputation ledger.
const meridianResidentFactions={
 li_n_grp:'Liberty Navy',fc_j_grp:'Junkers',fc_lr_grp:'Liberty Rogues',fc_ou_grp:'Outcasts',co_nws_grp:'Gateway Shipping',co_shi_grp:'Samura Industries',
 li_p_grp:'Liberty Police, Inc.',co_me_grp:'Deep Space Engineering',co_be_grp:'Border World Exports',
 co_rs_grp:'Republican Shipping',co_ss_grp:'Universal Shipping',gd_bh_grp:'Bounty Hunters Guild',
 co_ni_grp:'Synth Foods',co_vr_grp:'Ageira Technologies',co_kt_grp:'Kishiro Technologies',
 co_ic_grp:'Interspace Commerce',co_os_grp:'Orbital Spa and Cruise',co_alg_grp:'ALG Waste Disposal',co_hsp_grp:'Cryer Pharmaceuticals'
};
const foundryBarCast={
 fix_bartender:['Haro Lask','Bartender','Cold water? Let me run the tap first. The afternoon sun hits the supply pipe above my storeroom.'],
 bounty_001_f:['Nadia Tessin','Warrant tracker','My partner picked up a bootprint in the loading dust. There are four thousand people wearing those boots. We’re getting him another cup of coffee.'],
 bounty_002_m:['Nev Ardan','Warrant tracker','They spent an hour blowing the grit out of my engine. When I got back in the cockpit it was on the inside of the glass.'],
 bowex_001_m:['Perrin Vos','Export agent','I promised a shipper three clean ore bins by evening. You learn who your friends are when you ask to borrow that many bins.'],
 deepspace_001_m:['Jory Estran','Pit foreman','I brought down the shift bell to have it welded. The apprentices have worked out they can go late as long as I’ve got it under my arm.'],
 deepspace_002_m:['Owen Nisbet','Pit foreman','Feel the floor? That’s the west cage coming up. I know whose crew it is by the way the operator brakes at the top.'],
 deepspace_003_m:['Sol Merret','Miner','See this little brass tag? Nobody goes under without hanging one on the board. Sixteen go down, sixteen come back.'],
 deepspace_004_m:['Finn Relan','Miner','I had a full cup when the ore train went by. Come sit on this side and you can keep what you paid for.'],
 lpolice_001_m:['Corin Fenn','Patrol sergeant','Every time I take the dust cap off this radio one of those trucks goes past. Sit down. They know where to find me.'],
 republican_001_m:['Arden Peal','Freight agent','I got the last pallet under cover before the rain. Twenty minutes later the pilot asked me where she could dry her socks.'],
 universal_001_m:['Lio Carden','Haulage agent','The crane operator sends me the weigh slips in a tobacco tin. He tied it to a string after the third one blew away.']
};
const foundryBaseReports={
 253634:['New London','Southampton Shipyard'],253635:['Leeds','Stokes Mining Station'],
 253636:['Texas','Houston'],253637:['New York','Baltimore Shipyard'],253638:['Texas','Houston'],
 253639:['New Berlin','Essen Station'],253640:['New York','Fort Bush'],253641:['Texas','LPI Sugarland'],
 253642:['Colorado','Pueblo Station'],253643:['New York','Norfolk Shipyard'],253644:['Texas','LPI Sugarland'],253645:['New Berlin','Essen Station']
};
function placeMeridianResidents(survey,location){
 const residents=survey.people.map(row=>{
  const [name,role,intro,bribeLines]=location.cast[row.id.substring(row.id.indexOf('_')+1)];
  return {id:row.id,name,role,intro,bribeLines,faction:meridianResidentFactions[row.group],misn:row.misn,
   bribes:row.bribes?.map(([f])=>meridianResidentFactions[f]),
   knowledge:row.knowledge?.map(([,id,price,level])=>[id,price,level]),
   rumors:row.rumors.map(i=>survey.rumors[i])};
 });
 const seats={},seatNames={counter:'Bar counter'};
 for(const spot of [survey.counter,...survey.placements]){
  const position=survey.seats[spot];
  const group=spot.split('/'),key=spot===survey.counter?'counter':group[2]+'/'+group[3];
  seats[key]=[position[0],position[2],position[9],position[11]];
  if(key!=='counter'){
   const level=group[2].match(/(floor|table)(\d+)/i),number=Number(group[3]);
   seatNames[key]=level[1].toLowerCase()==='table'?'Table '+level[2]+' · seat '+number:'Aisle '+level[2]+' · place '+number;
  }
 }
 const positions=Object.values(seats),xs=positions.map(q=>q[0]),zs=positions.map(q=>q[1]);
 return {...location,key:'regionalBar',arrivals:'regionalBarArrivals',seats,seatNames,people:residents,byId:new Map(residents.map(q=>[q.id,q])),density:survey.density,
  weights:survey.weights.map(([id,value])=>[meridianResidentFactions[id],value]),
  bounds:[Math.min(...xs)-1.8,Math.max(...xs)+1.8,Math.min(...zs)-1.8,Math.max(...zs)+1.8]};
}
const meridianResidentRooms=new Map();
function meridianResidentRoomFor(port){
 if(meridianResidentRooms.has(port))return meridianResidentRooms.get(port);
 let location;
 switch(port){
  case 'Pittsburgh':
   location={id:'li01_02_base',horizon:'art/horizon-industrial.webp',vista:'Mine buildings and ore yards outside the Foundry bar',cast:foundryBarCast,reports:foundryBaseReports};break;
  case 'Battleship Platte':
   location={id:'li01_03_base',horizon:'art/sky-liberty.webp',windowStyle:'slate-mess',vista:'The Meridian starfield through the battleship mess scuttles',cast:slateCommandCast,reports:slateCommandReports,fixes:slateResidentFixes};break;
  case 'Trenton Outpost':
   location={id:'li01_06_base',horizon:'art/sky-liberty.webp',windowStyle:'cobalt-mess',vista:'Meridian space through the freight station’s observation windows',cast:cobaltStationCast,reports:cobaltStationReports};break;
  case 'Norfolk Shipyard':
   location={id:'li01_07_base',horizon:'art/sky-liberty.webp',windowStyle:'cobalt-mess',vista:'Meridian through the launch mess windows',cast:silverShipyardCast,reports:silverShipyardReports,fixes:silverShipyardFixes,lines:{...waystationLines,...juniperWatchLines,...cedarSalvageLines,...silverShipyardLines}};break;
  case 'Newark Station':
   location={id:'li01_08_base',horizon:'art/sky-liberty.webp',windowStyle:'waystation-gallery',vista:'Meridian space beyond the claims office gallery',cast:waystationCast,reports:waystationReports,fixes:waystationFixes,lines:waystationLines};break;
  case 'Fort Bush':
   location={id:'li01_11_base',aside:chairAside,horizon:'art/sky-liberty.webp',windowStyle:'cobalt-mess',vista:'The Meridian patrol lanes through the watch-house windows',cast:juniperWatchCast,reports:juniperWatchReports,fixes:juniperWatchFixes,lines:{...waystationLines,...juniperWatchLines}};break;
  case 'Rochester Base':
   location={id:'li01_13_base',cast:cedarSalvageCast,reports:cedarSalvageReports,fixes:cedarSalvageFixes,rumorPorts:cedarSalvageRumorPorts,lines:{...waystationLines,...juniperWatchLines,...cedarSalvageLines}};break;
  default:return null;
 }
 const survey=meridianBarSurvey.find(row=>row.id===location.id);
 const room=placeMeridianResidents(survey,{...location,port,lines:{...hearthResidentLines,...foundryResidentLines,...slateResidentLines,...cobaltResidentLines,...location.lines}});
 meridianResidentRooms.set(port,room);return room;
}
function foundryRoom(){return meridianResidentRoomFor('Pittsburgh')}
