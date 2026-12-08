'use strict';

const slateCommandCast={
 fix_bartender:['Cory Valen','Mess steward','Coffee? Pass the cup through the brass rail. I put that rail up after we shipped out with a full pot and a new helmsman.'],
 alg_001_m:['Kiril Venn','Reactor waste specialist','I gave the chief engineer a clean sample jar. He sent it back full of screws. I’m beginning to understand what happened to my last three jars.'],
 bounty_001_m:['Len Ordan','Guild hunter','The quartermaster’s dog knows me. Makes me wonder whether I visit too often or the cook feeds everybody the same biscuits.'],
 bounty_002_f:['Nera Tann','Guild tracker','You can tell where an old ship has been by the dust under its hatch seals. I keep mine in little envelopes with the dates on them.'],
 lnavy_001_m:['Iven Pall','Flight lieutenant','I’m writing to my nephew at the academy. I can draw the approach on this napkin faster than I can explain it in a letter.'],
 lnavy_002_f:['Esta Roy','Flight lieutenant','First quiet meal I’ve had all watch. That bell you just heard is laundry coming up. You get to know the difference.'],
 lnavy_003_m:['Daro Ordan','Ship’s captain','The crew put my chair here after the last refit. From this angle I can see who’s sitting alone.'],
 universal_001_m:['Niles Morra','Fleet provisioner','Sixty cases of peaches aboard and they still want yesterday’s bread. Ask anybody here when they last got to toast their own.']
};
const cobaltStationCast={
 fix_bartender:['Rafe Nol','Counter steward','The blue mug belongs to the loader on pier six. He’ll be back as soon as his pallet clears customs. What can I get you?'],
 ageira_001_m:['Dr. Tan Cerin','Materials scientist','Here, feel how light that is. We cut those little squares off a gate coupling to test every melt. Makes a fine coaster after I sign the results.'],
 republican_001_m:['Rolf Anser','Interstellar freight agent','Our forms have two boxes for delays. Customs or machinery. I asked where I should put a four-hour wait for the customs printer.'],
 synth_001_m:['Galen Noll','Food supplier','Try it with the red sauce first. My daughter said we’d sell more paste if we let people decide what it ought to taste like.'],
 universal_001_m:['Perrit Dale','Security consignments agent','Twelve empty seals in this pocket, twelve serials in the book. Once the arms go aboard I hand them to somebody else to count again.'],
 universal_002_m:['Eran Cardel','Metals freight agent','In a quiet berth you can hear a billet slide before the restraint alarm sounds. That’s what I told the new crew this morning.'],
 universal_003_m:['Olan Mere','Shipyard freight agent','I put a little chalk mark on each superconducting coil as we load it. Three times round without a crossed mark and I can finally get lunch.'],
 universal_004_m:['Toll Neris','Overseas freight agent','My partner does the outward trip and I take the return. We leave each other little drawings on the back of the load sheets.']
};
const slateCommandReports={253646:['New Berlin','Dortmund Station'],253648:['Colorado','Denver'],253649:['New York','Detroit Munitions']};
const cobaltStationReports={
 253650:['Colorado','Pueblo Station'],253651:['New York','Detroit Munitions'],253652:['New Berlin','The Ring'],
 253653:['California','Los Angeles'],253654:['New York','Detroit Munitions'],253655:['New Berlin','New Berlin'],
 253656:['Texas','LPI Sugarland'],253657:['New London','Southampton Shipyard'],253658:['New Berlin','Oder Shipyard'],253659:['New Tokyo','New Tokyo']
};
const slateResidentFixes={
 252610:{kind:'hole',target:'Texas',title:'Cinder Reach passage',quote:'I can give you the approach to the natural passage in the cloud. You can put it straight into your route plotter.'},
 253647:{kind:'wreck',target:'Stern Reckoning',title:'Stern Reckoning wreck',quote:'I have the last fix for a Guild fighter lost in the debris. The hull is there. Bring something to haul its fittings back with.'}
};
function revealMeridianResidentFix(room,id){
 const flags=p.residentMapFlags??={};
 const report=room.rumorPorts?.[id]||(room.id==='li01_03_base'&&id===131305&&['New York','Buffalo Base']);
 if(report){
  const [system,base]=report;flags[system]=(flags[system]||0)|1;flags[base]=(flags[base]||0)|1;
  p.knownSystems=[...new Set([...(p.knownSystems||[]),system])];
  recordObservation('station',report,base,'Resident report',{},system);return true;
 }
 const fix=room.fixes[id];if(!fix)return false;
 if(fix.kind==='wrecks'){
  for(const name of sableWatchWreckNames){
   flags[name]=(flags[name]||0)|3;
   const wreck=world.find(e=>e.kind==='wreck'&&e.name===name&&!e.dead);
   if(wreck)rememberLocation(wreck,'Purchased coordinates');
  }
  return true;
 }
 const source=fix.system||p.system,passage=fix.kind==='hole',object=p.system===source&&world.find(e=>!e.dead&&e.kind===fix.kind&&(passage?e.destination===fix.target:e.name===fix.target));
 if(passage){
  const key=passageKey(source,fix.target);
  flags[key]=(flags[key]||0)|3;flags[fix.target]=(flags[fix.target]||0)|3;flags[source]=(flags[source]||0)|1;
  p.knownSystems=[...new Set([...(p.knownSystems||[]),source,fix.target])];
  (p.knownPassages??={})[key]=true;
 }else flags[fix.target]=(flags[fix.target]||0)|3;
 if(object){
  rememberLocation(object,'Purchased coordinates');
  if(passage)observeContact(object,'Purchased coordinates');
 }
 return true;
}
