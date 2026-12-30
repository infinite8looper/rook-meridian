'use strict';

// Li01_01_Base · eligible bar seats only. A rumor records its ID, attitude grade
// and inclusive story stages; several residents independently know the same rumor.
const hearthRumorById=new Map([
 [131196,1,0,42],[131197,1,0,42],[131198,1,0,42],[131199,1,0,42],[131200,1,0,42],
 [131201,1,0,42],[131205,1,0,42],[131206,1,0,42],[131207,2,0,42],[131208,1,0,42],
 [131209,1,0,42],[131210,2,0,42],[131211,1,0,42],[131212,1,0,42],[131213,1,0,42],
 [131214,1,0,42],[131215,1,0,42],[131216,2,0,42],[131217,2,0,42],[131218,3,0,42],
 [131219,1,0,42],[131220,1,0,42],[131221,2,0,42],[131222,1,0,42],[131223,1,0,42],
 [131224,2,0,42],[131225,1,0,42],[131226,1,0,42],[131227,2,0,42],[131228,1,0,42],
 [131229,2,0,42],[131230,3,0,42],[131232,2,0,42],[131233,3,0,42],[131234,1,0,42],
 [131235,1,0,42],[131236,1,0,42],[131237,1,0,42],[131238,1,0,42],[131239,2,0,42],
 [131240,2,0,42],[131241,2,0,42],[131242,3,0,42],[131243,1,0,42],[131244,1,0,42],
 [131245,1,0,42],[131246,1,0,42],[131247,1,0,42],[131248,1,0,42],[131249,1,0,42],
 [131250,1,0,42],[131251,1,0,42],[131255,1,0,42],[131256,1,0,42],[131257,1,0,42],
 [131265,1,0,42],[131266,1,0,42],[131267,1,0,42],[131268,1,0,42],[131269,1,0,42],
 [131270,1,0,42],[393350,1,0,13],[393352,1,0,13],[393353,1,0,13],[393354,1,0,13],
 [393355,1,0,13],[393356,1,0,13],[393357,1,0,13],[393358,1,0,13],[393359,1,0,13],
 [393360,1,0,13],[393363,1,0,13],[393365,1,0,13],[393403,1,0,13],[393404,1,0,13],
 [393405,1,0,13],[393424,1,0,13],[393427,1,1,2],[393428,1,1,2],[393429,1,1,3],
 [393430,1,1,2],[393431,1,1,2],[393432,1,1,9],[393433,1,1,5],[393434,1,1,14],
 [393435,1,1,3],[393436,1,2,3],[393437,1,2,3],[393439,1,3,5],[393440,1,5,7],
 [393441,1,5,7],[393451,1,0,13],[393452,1,0,13],[393453,1,0,13],[393454,1,0,13],
 [393455,1,0,13],[393457,1,0,13],[393459,1,0,13],[393460,1,0,13],[393461,1,0,13],
 [393462,1,0,13],[393463,1,0,13],[393464,1,0,13],[393466,1,0,13],[393573,1,5,8],
 [393574,1,7,8],[393575,1,7,7],[393576,1,7,7],[393577,1,7,8],[393578,1,7,7],
 [393579,1,7,8],[393580,1,7,8],[393581,1,7,8],[393582,1,7,9],[393583,1,7,9],
 [393584,1,7,9],[393586,1,9,9],[393587,1,9,10],[393588,1,9,10],[393589,1,10,10],
 [393590,1,10,10],[393591,1,10,14],[393594,1,12,13],[393600,1,12,14],[393603,1,13,14],
 [393604,1,13,14],[393605,1,13,14],[393606,1,10,14],[393607,1,12,14],[393609,1,13,14],
 [393648,1,7,14],[393649,1,5,7]
].map(row=>[row[0],row]));
const hearthResidents=[
 {id:"li0101_fix_bartender",name:"Olin Marr",role:"Bartender",faction:"Liberty Police, Inc.",
  intro:"You can leave your bag under the brass rail. Keep your claim ticket handy. The harbor runners drink here too.",
  rumors:[131232,131233,131222,131225,131226,131228,393427,393428,393429,393430,393431,393432,393433,393434,393436,393439,393440,393441,393573,393574,393575,393576,393577,393578,393579,393580,393581,393583,393584,393586,393587,393588,393589,393591,393594,393600,393603,393604,393605,393606].map(id=>hearthRumorById.get(id)),
  bribes:["Liberty Police, Inc.","Border World Exports","Gateway Shipping","Kishiro Technologies","Bounty Hunters Guild"]},
 {id:"li0101_ageira_001_f",name:"Tess Carrow",role:"Research engineer",faction:"Ageira Technologies",
  intro:"A woman at the yard sent me a bearing that still turns after six hundred hours in grit. Listen to it before you tell me something can’t be built.",
  rumors:[131196,131197,131198,393427,393428,393429,393430,393431,393432,393433,393434,393436,393439,393440,393441,393573,393574,393576,393577,393579,393580,393582,393584,393586,393587,393588,393589,393590,393591,393594,393600,393603,393604,393605,393606,393607,393609].map(id=>hearthRumorById.get(id)),
  bribes:["Liberty Police, Inc.","Cryer Pharmaceuticals","Deep Space Engineering","Universal Shipping","Ageira Technologies"],
  knowledge:[[253608,300,1]]},
 {id:"li0101_bowex_001_m",name:"Ewan Penn",role:"Freight captain",faction:"Border World Exports",
  intro:"I get breakfast here when my ship is held for inspection. This is my third breakfast.",
  rumors:[131199,131200,131201,393427,393428,393430,393431,393433,393434,393439,393440,393441,393573,393574,393576,393577,393579,393580,393584,393586,393587,393588,393589,393590,393591,393594,393600,393603,393604,393605,393606,393607,393609,393648,393649].map(id=>hearthRumorById.get(id)),
  bribes:["Border World Exports","Orbital Spa and Cruise","Junkers"],
  knowledge:[[253609,3000,1]]},
 {id:"li0101_deepspace_001_m",name:"Jalen Ors",role:"Yard fitter",faction:"Deep Space Engineering",
  intro:"My apprentice took her first engine apart today. She put every washer in a saucer from this bar.",
  rumors:[131205,131206,131207,393427,393428,393429,393430,393431,393432,393433,393434,393436,393439,393440,393441,393573,393574,393576,393577,393579,393580,393584,393586,393587,393588,393589,393590,393591,393594,393600,393603,393604,393605,393606,393607,393609,393648].map(id=>hearthRumorById.get(id)),
  bribes:["Deep Space Engineering","Synth Foods","Universal Shipping","Ageira Technologies"],
  knowledge:[[253611,1000,1],[253612,500,1],[253613,500,1]]},
 {id:"li0101_junkers_001_m",name:"Dell Marrin",role:"Scrap pilot",faction:"Junkers",
  intro:"I brought a latch ashore for the counter door. This one came off a tug older than the building.",
  rumors:[131208,131209,131210,393427,393428,393430,393431,393434,393436,393439,393440,393441,393573,393574,393576,393577,393579,393580,393584,393586,393587,393588,393589,393591,393594,393600,393603,393604,393605,393606,393607,393609,393451,393350,393649].map(id=>hearthRumorById.get(id)),
  bribes:["Junkers","Liberty Rogues","Outcasts"],
  knowledge:[[253614,5000,1]]},
 {id:"li0101_kishiro_001_m",name:"Kito Arai",role:"Parts buyer",faction:"Kishiro Technologies",
  intro:"The seal on my sample case breaks in the cold. Hold this corner down for me?",
  rumors:[131211,131212,131213,393427,393428,393430,393431,393434,393439,393440,393441,393573,393574,393576,393577,393579,393580,393584,393586,393587,393588,393589,393591,393594,393600,393603,393604,393605,393606,393607,393609,393452,393403,393649].map(id=>hearthRumorById.get(id)),
  bribes:["Border World Exports","Kishiro Technologies","Orbital Spa and Cruise","Samura Industries"],
  knowledge:[[253615,3000,1],[253616,2500,1],[253617,4000,2],[253618,4000,2]]},
 {id:"li0101_lnavy_001_f",name:"Della Brenn",role:"Patrol lieutenant",faction:"Liberty Navy",
  intro:"My watch is over. If the desk asks for me, tell them I’ll be back when I finish eating.",
  rumors:[131214,131215,131216,131217,131218,131219,131220,131221,393427,393428,393429,393430,393431,393432,393434,393435,393436,393439,393440,393441,393573,393574,393575,393576,393577,393578,393579,393580,393581,393583,393586,393587,393588,393589,393590,393591,393594,393603,393604,393605,393453,393352].map(id=>hearthRumorById.get(id)),misn:[0,.112387]},
 {id:"li0101_lnavy_002_m",name:"Arlo Pike",role:"Patrol lieutenant",faction:"Liberty Navy",
  intro:"That dent in my cup came from an intercept. Our mechanic swears she can bring it out with a valve press.",
  rumors:[131214,131215,131216,131217,131218,131219,131220,131221,393427,393428,393429,393430,393431,393432,393434,393435,393436,393439,393440,393441,393573,393574,393575,393576,393577,393578,393579,393580,393581,393583,393586,393587,393588,393589,393590,393591,393594,393603,393604,393609,393454,393353].map(id=>hearthRumorById.get(id)),misn:[0,.112387]},
 {id:"li0101_lnavy_003_f",name:"Ilse Len",role:"Patrol captain",faction:"Liberty Navy",
  intro:"They’ve moved the arrivals board again. My crew will walk right past me unless I can see the stairs.",
  rumors:[131214,131215,131216,131217,131218,131219,131220,131221,393427,393428,393429,393430,393431,393432,393434,393435,393436,393439,393440,393441,393573,393574,393575,393576,393577,393578,393579,393580,393581,393583,393586,393587,393588,393589,393590,393591,393594,393603,393604,393605,393455,393354].map(id=>hearthRumorById.get(id)),misn:[0,.112387]},
 {id:"li0101_lpolice_001_f",name:"Rina Sayer",role:"Detective",faction:"Liberty Police, Inc.",
  intro:"I can always tell the customs shift has changed. For about ten minutes you can hear the glasses being washed.",
  rumors:[131222,131223,131224,131225,131226,131227,131228,131229,131230,393427,393428,393429,393430,393431,393432,393434,393435,393436,393439,393440,393441,393573,393574,393575,393576,393577,393578,393579,393580,393581,393583,393586,393587,393588,393589,393590,393591,393594,393603,393604,393605,393424,393355].map(id=>hearthRumorById.get(id)),misn:[0,.112387]},
 {id:"li0101_lpolice_002_m",name:"Marek Ives",role:"Police captain",faction:"Liberty Police, Inc.",
  intro:"Leave the end stool clear. One of my officers has a bad knee and those tables are murder on it.",
  rumors:[131222,131223,131224,131225,131226,131227,131228,131229,131230,393427,393428,393429,393430,393431,393432,393434,393435,393436,393439,393440,393441,393573,393574,393575,393576,393577,393578,393579,393580,393581,393583,393586,393587,393588,393589,393590,393591,393594,393603,393604,393605,393457,393356].map(id=>hearthRumorById.get(id)),misn:[0,.112387]},
 {id:"li0101_lpolice_003_m",name:"Bram Ander",role:"Detective",faction:"Liberty Police, Inc.",
  intro:"My witness caught a ship while I was buying coffee. I have a receipt with his departure time on it.",
  rumors:[131222,131223,131224,131225,131226,131227,131228,131229,131230,393427,393428,393429,393430,393431,393432,393434,393435,393436,393439,393440,393441,393573,393574,393575,393576,393577,393578,393579,393580,393581,393583,393586,393587,393588,393589,393590,393591,393594,393603,393604,393609,393424,393357].map(id=>hearthRumorById.get(id)),misn:[0,.112387]},
 {id:"li0101_lsf_001_f",name:"Nora Chen",role:"Field agent",faction:"Liberty Security Force",
  intro:"My coat looks a size too big with the radio out. There’s a little freedom in that.",
  rumors:[131234,131235,131236,131237,131238,131239,131240,131241,131242,393427,393428,393429,393431,393434,393435,393436,393437,393439,393440,393441,393573,393574,393575,393576,393577,393578,393579,393580,393581,393583,393586,393587,393588,393589,393590,393591,393594,393603,393604,393605,393606,393459,393358].map(id=>hearthRumorById.get(id)),misn:[0,.112387]},
 {id:"li0101_lsf_002_m",name:"Orin Hass",role:"Field agent",faction:"Liberty Security Force",
  intro:"Sit where you can see the left display. The arrival times there update before the one above the counter.",
  rumors:[131234,131235,131236,131237,131238,131239,131240,131241,131242,393427,393428,393429,393431,393434,393435,393436,393437,393439,393440,393441,393573,393574,393575,393576,393577,393578,393579,393580,393581,393583,393586,393587,393588,393589,393590,393591,393594,393603,393604,393605,393606,393460,393359].map(id=>hearthRumorById.get(id)),misn:[0,.112387]},
 {id:"li0101_lsf_003_m",name:"Teo Hale",role:"Watch coordinator",faction:"Liberty Security Force",
  intro:"I’ve had to find bunks for six crews today. Of course the seventh is the one bringing the spare bedding.",
  rumors:[131234,131235,131236,131237,131238,131239,131240,131241,131242,393427,393428,393429,393431,393434,393435,393436,393437,393439,393440,393441,393573,393574,393575,393576,393577,393578,393579,393580,393581,393583,393586,393587,393588,393589,393590,393591,393594,393603,393604,393605,393609,393461,393360].map(id=>hearthRumorById.get(id)),misn:[0,.112387]},
 {id:"li0101_orbital_001_m",name:"Sevin Falo",role:"Passenger agent",faction:"Orbital Spa and Cruise",
  intro:"People remember which side the windows were on. Almost nobody keeps the ticket with the name of the ship.",
  rumors:[131243,131244,131245,131265,131266,131267,393427,393428,393429,393430,393431,393432,393434,393436,393439,393440,393441,393573,393574,393576,393577,393579,393580,393584,393586,393587,393588,393589,393590,393591,393594,393600,393603,393604,393605,393606,393607,393609,393462,393404].map(id=>hearthRumorById.get(id)),
  bribes:["Liberty Police, Inc.","Border World Exports","Orbital Spa and Cruise"],
  knowledge:[[253619,1500,1],[253620,2400,2],[253621,4000,2],[253622,3000,1]]},
 {id:"li0101_republican_001_m",name:"Ferris Maddox",role:"Freight agent",faction:"Republican Shipping",
  intro:"The ink on these loading slips runs in the rain. I’ve learned to order my water in a separate glass.",
  rumors:[131246,131247,131248,393433,393434,393436,393439,393440,393441,393573,393574,393576,393577,393579,393580,393584,393586,393587,393588,393589,393590,393591,393594,393600,393603,393604,393605,393606,393607,393609,393463,393405,393649].map(id=>hearthRumorById.get(id)),
  bribes:["ALG Waste Disposal","Synth Foods","Republican Shipping"],
  knowledge:[[253623,2500,2],[253624,2600,2]]},
 {id:"li0101_samura_001_m",name:"Asao Kiri",role:"Trade representative",faction:"Samura Industries",
  intro:"See the little red stamp beside the freight weight? That pallet has already been weighed three times.",
  rumors:[131249,131250,131251,393427,393428,393430,393431,393433,393439,393440,393441,393573,393574,393576,393577,393579,393580,393584,393586,393587,393588,393589,393590,393591,393594,393600,393603,393604,393605,393606,393607,393609,393464,393363,393649].map(id=>hearthRumorById.get(id)),
  bribes:["Gateway Shipping","Kishiro Technologies","Samura Industries"],
  knowledge:[[253625,3000,1],[253626,2500,2],[253627,3500,2]]},
 {id:"li0101_universal_001_m",name:"Hal Morin",role:"Haulage agent",faction:"Universal Shipping",
  intro:"Ever try to find a missing reefer by sound? I’ll remember the pitch of that one for the rest of my life.",
  rumors:[131255,131256,131257,131268,131269,131270,393427,393428,393430,393431,393432,393433,393434,393436,393439,393440,393441,393573,393574,393576,393577,393579,393580,393584,393586,393587,393588,393589,393590,393591,393594,393600,393603,393604,393605,393606,393607,393609,393466,393365].map(id=>hearthRumorById.get(id)),
  bribes:["Cryer Pharmaceuticals","Deep Space Engineering","Synth Foods","Universal Shipping","Ageira Technologies"],
  knowledge:[[253630,1000,1],[253631,500,1],[253632,2500,1],[253633,500,1]]}
];
const hearthBarFactionWeights=[
 ["Liberty Navy",13],
 ["Liberty Security Force",13],
 ["Liberty Police, Inc.",30],
 ["Samura Industries",4],
 ["Kishiro Technologies",4],
 ["Deep Space Engineering",4],
 ["Border World Exports",4],
 ["Republican Shipping",4],
 ["Ageira Technologies",4],
 ["Universal Shipping",4],
 ["Orbital Spa and Cruise",4],
 ["Junkers",4]
];
// Signed X/Z and the forward row of each native room hardpoint, in metres.
const hearthResidentSeats={
 counter:[-.691456,-1.747461,-.089560,-.995981],
 'table3-01':[-4.036946,6.972219,.004450,.999990],'table3-02':[-1.087451,6.069497,-1,.000502],
 'floor3-01':[-3.876644,2.741321,.560191,-.828364],'floor3-02':[-.558868,2.688253,-.599181,-.800613],
 'floor2-01':[-2.427035,.309625,-.198249,-.980152]
};
function hearthReservedPlaces(){
 if(!p.recruitment)return [];
 const opening=p.recruitment.bar===0;
 return opening?['table3-01','floor3-01','floor2-01']:['table3-01','floor3-01'];
}
function hearthRumorStage(){
 if(p.slot!=='classic'||p.chapter>=13)return 42;
 const m=p.mission?.source==='story'?p.mission:null;
 if(!p.chapter){if(!m)return p.recruitment?1:0;if(m.landingBrief==='alder')return 3;return m.step>=6?4:2}
 if(p.chapter===1)return p.ashbyClearance?8:m||p.ashbyInvited?7:5;
 if(p.chapter===2)return m&&(m.canteenPhase==='accepted'||m.step>ClassicStory[2].steps.findIndex(s=>s.willardMeeting==='moon'))?11:m||p.willardInvited?10:9;
 if(p.chapter===3)return m&&(m.step>0||!['ledger','reoffer','offer','decline'].includes(m.departure?.room))?14:m||p.departureInvited?13:12;
 // All remaining Hearth-specific story windows have ended.
 return 15;
}
// A few reports depend on what Rook has done, as well as how far he has got.
function rumorStands(id){
 if(p.slot!=='classic')return true;
 const m=p.mission;
 if(id===393427)return !(m?.step>1||['combat','search','lane'].includes(m?.isar?.phase)); // The admiral is still expected.
 if(id===393590)return !p.sunwardWitness; // Milo was asking for Rook that morning.
 if(id===393594)return p.sunwardWitness!=='saved'; // Milo's lighter was lost.
 return true;
}
// Each source knowledge ID separately identifies a report, even where two
// agents have different prices for the same base.
const hearthBaseReports={
 253608:['New York','Detroit Munitions'],253609:['New London','New London'],
 253611:['Texas','Houston'],253612:['New York','Pittsburgh'],253613:['New York','Baltimore Shipyard'],
 253614:['New York','Rochester Base'],253615:['New Tokyo','New Tokyo'],253616:['Honshu','Honshu'],
 253617:['Tau-29','Freeport 6'],253618:['Sigma-19','Gas Miner Ogashawa'],253619:['Cortez','Curacao'],
 253620:['Stuttgart','Baden-Baden'],253621:['Sigma-19','Luxury Liner Laniakea'],253622:['Edinburgh','Luxury Liner Fair Isle'],
 253623:['Hamburg','Hamburg'],253624:['New Berlin','New Berlin'],253625:['New Tokyo','New Tokyo'],
 253626:['Honshu','Osaka Storage Facility'],253627:['Tau-29','Freeport 6'],253630:['California','Los Angeles'],
 253631:['New York','Battleship Platte'],253632:['New London','New London'],253633:['New York','Fort Bush']
};
function hearthResidentReveal(id,reports=hearthBaseReports){
 const full=reports[id],target=full||(reports===hearthBaseReports&&[131208,131209,131210].includes(id)&&['New York','Rochester Base']);
 if(!target)return;
 const [system,name]=target,station=systemByName(system).ports.find(s=>s.name===name);
 const flags=(p.residentMapFlags??={});flags[system]=(flags[system]||0)|1;flags[name]=(flags[name]||0)|(full?31:1);
 p.knownSystems=[...new Set([...(p.knownSystems||[]),system])];
 if(full&&station)recordMarketReport(target,station);
 else recordObservation('station',target,name,full?'Purchased base information':'Resident report',{},system);
}
