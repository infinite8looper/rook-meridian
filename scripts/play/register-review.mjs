// Make local, in-memory pilots from fresh final-escort runs. The cinematic
// button invokes the production camera and dialogue players. It never seeks
// into a prerecorded video or writes a permanent pilot.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {portableFormat} from './seed-chapter.mjs';
import {reviewStarts} from './review-starts.mjs';

const [directory,source,repairPilot,midcourse,ward,bond,water,opening,recovery,auction,relief,acoustics]=process.argv.slice(2);
if(!directory||!source||existsSync(directory))throw Error('Supply a new review directory and the saved-pilot directory from register-escort.mjs');
const base=resolve(directory),site=join(base,'site');
mkdirSync(base,{recursive:true});
function entry(id,key,title,note,folder=source){
 const pilot=JSON.parse(readFileSync(join(folder,key+'.json'),'utf8'));
 if(pilot.slot!=='register')throw Error('Not a Register pilot');
 const file=join(base,id+'.json');
 writeFileSync(file,JSON.stringify({format:portableFormat,pilot}),{flag:'wx'});
 return {id,file,title,note};
}
const starts=[
 entry('crossing','service-13-escort','Watch the crossing','Play the arrival and shipyard sequences with voices. Skip a scene to advance to the next one.'),
 entry('formation','service-13-escort','Fly with the convoy','Join formation, then use R to target the raider. Fire clear of the freighters and stay within 500 m.'),
 entry('beacon','service-13-scan','Certify the arrivals','Find the beacon, scan it and file at Silver Harbor. Look back at the waiting ships.'),
 entry('blockade','direct-12-escort','Cover the lead','The blockade has just fallen. Keep the lead alive before the other ships come through.'),
 entry('damaged','direct-13-escort','Fly with a broken projector','Same corridor after skipping repairs. Use the instrument bearings to stay close.')
];
if(midcourse)starts.unshift(
 entry('customs','7-escort','The Third Vale','Watch both transmissions. Look for the two short flashes and the third after a pause.',midcourse),
 entry('relay','10-scan','Proof of Life','Watch the relay before the uplink and again when the replies arrive.',midcourse),
 entry('tender','7-escort','Protect the customs tender','Use Orders to join formation. Stay close and use R to target the raider.',midcourse),
 entry('uplink','10-scan','Send the seal','Select Scan target in Orders. Defend the relay while it sends the archive.',midcourse)
);
if(ward&&bond)starts.unshift(
 entry('ward','8-scan','The Long Ward','Watch both transmissions. Look for the yellow handle and the four crossbars on the transfer order.',ward),
 entry('bond','9-escort','Bearer Bond','Compare the two copies of page four. The seal appears in the closing shot.',bond),
 entry('intake','8-scan','Read the emergency recorder','Select Scan target in Orders to approach the cold berths.',ward),
 entry('cases','8-salvage','Recover the written orders','Press B to reel all three in, or use Recover cargo on individual cases.',ward),
 entry('courier','9-escort','Protect the bond courier','Join formation and use R to target the raider. Four claims fighters follow.',bond),
 entry('seal','9-salvage','Take custody of the seal','Use Recover cargo in Orders. The seal opens the archive.',bond)
);
if(water)starts.unshift(
 entry('water','11-salvage','Borrowed Water','Watch the search, then look for the three cylinders in the working water plant.',water),
 entry('ice','11-salvage','Collect the condensers','Recover cargo in Orders brings you in range. Press B to bring in nearby modules.',water),
 entry('tow','11-tow','Resume a live tow','Watch the first cylinder come aboard. Use B for the other two once in range.',water),
 entry('cover','11-escort','Fly with the water tender','Join formation in Orders and stay within 500 m. Press R to target the attacker.',water),
 entry('wake','11-kill','Defend the departure','Target the claims fighters with R. Check Orders for the next assignment after the reply.',water)
);
if(existsSync(join(source,'direct-12-scan.json')))starts.unshift(
 entry('assembly','direct-12-scan','Dead Reckoning','Watch Yarrow’s guarantee, the receiver and the hidden convoy. Skip the opening to see the crossing.'),
 entry('signal','direct-12-scan','Follow the loose plate','Select Scan target in Orders. Listen for the B from the infirmary launch, then break the blockade.'),
 entry('clock','service-13-scan','In Good Order','Watch the unlit clock before the crossing, then compare the two tallies and the last handwritten entry.'),
 entry('file','service-13-dock','File the two registers','Dock at Silver Harbor using Orders. Listen to the last transmission and check Dispatch.'),
 entry('after','service-13-complete','After the filing','Open Dispatch at Silver Harbor, choose independent work or launch into free flight.')
);
if(opening)starts.unshift(
 entry('minute','1-scan','A Minute Missing','Watch the approach clock and listen for the missing minute. Skip the opening to see the recording.',opening),
 entry('read','1-approach','Read the approach clock','Scan the clock using Orders. Press R to acquire the claims interceptor, then fire with the right mouse button.',opening),
 entry('duel','1-duel','Protect the recording','Resume the fight in a stock Waylark. Deliver the recording at Hearth once the interceptor is down.',opening),
 entry('brief','1-dispatch','Accept Second Shift','Open Dispatch on Hearth and accept the escort. Wait for departure clearance, then use Orders to reach Red Mesa.',opening),
 entry('shift','2-escort','Second Shift','Look for the blue flame and Ada’s evidence. Skip the approach to see the claims desk.',opening),
 entry('tug','2-formation','Escort Second Shift','Join formation. Target the raider with R. Keep your fire clear of Vale’s tug.',opening),
 entry('crew','2-dock','File the crew statement','Use Orders to dock and inspect the salvage record. Dispatch will offer Under Seal.',opening)
);
if(recovery)starts.unshift(
 entry('reader','3-scan','Under Seal','Follow the two orange memory cells from the broken buoy to the witness reader. Skip the opening for the inspection.',recovery),
 entry('pulses','3-approach','Read the paired signal','Use Scan target in Orders and listen for the second return. Both cells must be identified before recovery.',recovery),
 entry('pair','3-salvage','Recover both halves','Press B for both. To choose one, open Contacts, select Loot, lock Stamp or Time and press Shift+B.',recovery),
 entry('pull','3-tow','Resume the tractor','Watch the first cell come aboard, then use Orders to collect the second.',recovery),
 entry('half','3-one','Recover the missing half','Follow Orders for the remaining cell, then dock at Willow Reach.',recovery),
 entry('witness','3-dock','Read the date of sale','Dock through Orders to open the sealed cells in front of witnesses.',recovery),
 entry('bid','3-dispatch','Take the next case','Open Dispatch at Willow Reach and accept The Bidder.',recovery)
);
if(auction)starts.unshift(
 entry('exchange','4-scan','The Bidder','Watch the exchange and its three blank tails. Skip the opening to see the receipt and the ship on the card.',auction),
 entry('outgoing','4-approach','Intercept the outgoing bid','Choose Scan target in Orders. Look for the courier case sliding out under the dish, then target a cutter with R.',auction),
 entry('cutters','4-duel','Evade the cutters','Fight from the cockpit with the current lock. R selects the nearest hostile. Right click fires and F restores shields.',auction),
 entry('last','4-last','Break the lock','Defeat the last cutter and recover the auction receipt using Orders.',auction),
 entry('receipt','4-salvage','Retrieve Lot 07','Go To is bringing the case into view. Let the ship stop, then press B to watch the tether pull it in.',auction),
 entry('paper','4-tow','Follow the courier case','Let the tractor finish and compare the recovered cargo card with the launch in flight.',auction),
 entry('paid','4-handoff','Find Dispatch','Follow Orders to the nearest known berth for the next offer, or select a different station in Contacts.',auction),
 entry('fare','4-dispatch','Accept Half Fare','Open Dispatch and accept Vale’s invitation to see the relief route.',auction)
);
if(relief)starts.unshift(
 entry('district','5-launch','Half Fare','Watch the heating go out on Block 14. Skip the opening to read the freight return and watch the night register open.',relief),
 entry('relief','5-escort','Follow the relief freighter','Press N and F4 to join. Keep within 500 m so the freighter can retrace the route.',relief),
 entry('guard','5-duel','Cover the crossing','Press R to select the raider. Fire with the right mouse button and stay clear of the freighter.',relief),
 entry('knocks','5-approach','Hear the recorder','Select Scan target in Orders and listen for the two brass knocks.',relief),
 entry('greyhaven','5-dock','Deliver the recording','Press N then F3. Let the autopilot dock at Greyhaven to see the two versions of the manifest.',relief),
 entry('carbon','5-dispatch','Meet Ena Senda','Open Dispatch and accept Carbon Copy to follow the signal to Scholar’s Reach.',relief)
);
if(acoustics)starts.unshift(
 entry('spectrum','6-launch','Carbon Copy','Compare the empty instrument with the three aligned signals. Watch for the loose plate aft of the white cross. Skip the opening to hear what Ena found.',acoustics),
 entry('triangle','6-salvage','Recover the recordings','Use Recover cargo in Orders for the nearest capsule. To choose another use Contacts, Loot, Target only, then E.',acoustics),
 entry('tether','6-extend','Watch the beam extend','The first sample is already under tow. Watch the tether pull it into the ship, then check the new order.',acoustics),
 entry('sample','6-last','Retrieve the last capsule','Use Orders to approach the last recording, then select the reference transmitter.',acoustics),
 entry('forks','6-approach','Scan the transmitter','Choose Scan target. Listen for three pings and watch the fork lights before the attack.',acoustics),
 entry('protect','6-duel','Defend the array','The attackers and your target lock retain their damage and position. R selects a hostile. Right click fires.',acoustics),
 entry('bearing','6-finish','Find the bearing','Defeat the last attacker. Watch the three traces align as Ena plays back the loose plate.',acoustics),
 entry('ena','6-handoff','Answer Ena','Accept The Third Vale by radio in Orders, or dock for supplies and use Dispatch.',acoustics)
);
if(repairPilot)starts.push({id:'repairs',file:repairPilot,title:'Service stop',note:'Open Orders and dock at Cedar Gate, or take the gate to Rift-5.'});
execFileSync(process.execPath,['scripts/build.mjs','--output',site],{stdio:'inherit'});
await reviewStarts(site,starts);
const file=join(site,'review-starts.html'),html=readFileSync(file,'utf8');
const hook="doAction('slot:'+pilot.slot);";
if(!html.includes(hook))throw Error('Review start hook changed');
writeFileSync(file,html.replace(hook,hook+`
     // End-of-combat attitude can leave the case behind the cockpit.
     // Use the normal controls to turn. Leave recovery to the reviewer.
     if(id==='receipt'){keyFlight('KeyN',{});keyFlight('F2',{})}
     const index={spectrum:5,district:4,exchange:3,reader:2,minute:0,shift:1,customs:6,ward:7,bond:8,relay:9,water:10,assembly:11,clock:12}[id];
     if(Number.isInteger(index)){
      const chapter=Story[index];
      playScene(chapter.scenes,chapter,()=>playScene(chapter.outro,chapter,()=>{mode='home';location.reload()}));
     }
     if(id==='crossing'){
      const last=Story[12],approach=Story[11];
      playScene(approach.outro,approach,()=>playScene(last.scenes,last,()=>
       playScene(last.outro,last,()=>{mode='home';location.reload()})));
     }`));
