'use strict';

// Story checkpoint (rankdiff.ini), raw mission strength, and the amount actually
// offered are three different quantities. Free flight begins at Mission_End.
const terminalStageStrength=[.082100,.112387,.205129,.351002,.480486,.657737,.657737,.900376,1.232525,1.232525,1.232525,1.232525,1.232525,38.983860];
// The survey's fees climb to 247,065, over four times the dearest hull sold
// here. From 8.11 up these level off, so a frontier job pays for part of
// a refit and never for a whole ship with its guns.
const terminalPayTable=[
 [0,1800],[.082100,2200],[.112380,2655],[.205130,3219],[.351000,3919],[.480490,4792],[.657740,5887],[.900380,7264],
 [1.232530,9001],[1.687200,11201],[2.309610,13994],[3.161630,17551],[4.327960,22093],[5.924540,27904],
 [8.110100,32000],[11.101920,36000],[15.197410,40000],[20.803740,44000],[28.478239,48000],[38.983860,52000],
 [53.365002,56000],[73.051361,60000],[100,64000]
].map(([difficulty,credits])=>[Math.fround(difficulty),credits]);

function terminalDifficulty(plan){
 const strength=Math.fround(terminalStageStrength[p.slot==='classic'?clamp(p.chapter,0,13):13]);
 const min=Math.fround(plan.minDifficulty),max=Math.fround(plan.maxDifficulty),window=Math.fround(1.3689)**3;
 const ceiling=Math.fround(Math.min(100,strength*window));
 if(ceiling<=min)return 0;
 const high=Math.min(max,ceiling);
 const low=Math.max(min,Math.fround((ceiling>=max?max:strength)/window));
 const die=Math.floor(plan.roll()*32768)/32768;
 return Math.fround(high-(high-low)*Math.cos(die*Math.fround(Math.PI/2)));
}

function terminalDifficultyLevel(d){
 const level=d<.900376?28.682*d+15.193*d**3-28.236*d*d-1.0113:6.3693*Math.log(d)+13.668;
 return Math.max(1,Math.floor(level+.5));
}

// Share of the table's fee by type, from the time each took two simulated pilots,
// flights included, and the shield it cost them. A platform falls in seconds, and
// a warrant needs one ship of its flight. A full patrol earns more than the table,
// so that a mixed run of jobs still pays for the ship its region expects.
const terminalPayShare={ships:1.2,installation:.5,leader:.65,return:.85,recover:.7,destroy:.85};

function terminalReward(d,type){
 const i=terminalPayTable.findIndex(([key])=>key>d);
 if(i<=0)return 0;
 const [lo,money]=terminalPayTable[i-1],[hi,next]=terminalPayTable[i];
 const raw=Math.trunc((money+(d-lo)/(hi-lo)*(next-money))*(terminalPayShare[type]||1));
 return roundMissionCredits(raw);
}
// Intersect the faction's listed NPC ships with the class_fighter records in npcships.ini.
// Each entry gives the first and last available D-rank and the corresponding Meridian hull.
const terminalFighterBands={
 'Liberty Navy':[[3,11,6]],
 'Liberty Police, Inc.':[[2,4,5]],
 'Bretonia Armed Forces':[[6,11,9]],
 'Bretonia Police':[[5,7,8]],
 'Kusari Naval Forces':[[8,11,12]],
 'Kusari State Police':[[7,9,11]],
 'Rheinland Military':[[11,12,15]],
 'Rheinland Police':[[10,11,14]],
 'ALG Waste Disposal':[[1,3,0],[4,7,1],[8,11,2],[12,12,3]],
 'Border World Exports':[[1,3,0],[4,7,1],[8,11,2]],
 'Bretonia Mining and Manufacturing':[[4,7,1],[8,11,2],[12,13,3]],
 'Gateway Shipping':[[1,3,0],[4,7,1],[8,11,2]],
 'Cryer Pharmaceuticals':[[1,3,0],[4,5,1],[10,11,2],[12,13,3]],
 'Daumann Heavy Construction':[[6,7,1],[8,11,2],[12,13,3]],
 'Kishiro Technologies':[[1,3,0],[4,7,1],[8,11,2]],
 'Kruger Minerals':[[10,11,2],[12,12,3]],
 'Deep Space Engineering':[[1,3,0],[4,7,1],[8,11,2]],
 'Synth Foods':[[1,3,0],[4,7,1],[8,11,2]],
 'Orbital Spa and Cruise':[[1,3,0],[4,7,1],[8,11,2],[12,12,3]],
 'Republican Shipping':[[1,3,0],[4,7,1],[8,11,2]],
 'Samura Industries':[[1,3,0],[4,7,1],[8,11,2],[12,14,3]],
 'Universal Shipping':[[1,3,0],[4,7,1],[8,11,2]],
 'Planetform, Inc.':[[2,3,0],[4,7,1],[8,9,2]],
 'Ageira Technologies':[[1,2,0]],
 'Blood Dragons':[[7,11,12]],
 'Bundschuh':[[10,12,21]],
 'Corsairs':[[6,10,24],[11,15,25],[16,19,26]],
 'Farmers Alliance':[[7,7,1],[8,9,2]],
 'Gaians':[[5,7,1],[8,11,2]],
 'Golden Chrysanthemums':[[2,3,0],[4,4,1],[9,11,2],[12,12,3]],
 'Hogosha':[[7,12,31]],
 'Junkers':[[1,2,31],[4,5,31],[10,11,31]],
 'Lane Hackers':[[3,8,20],[9,10,21]],
 'Liberty Rogues':[[1,6,27],[7,11,28]],
 'LWB':[[10,11,2],[12,13,3]],
 'Mollys':[[5,6,27],[7,8,28]],
 'Outcasts':[[4,8,20],[9,14,21],[15,19,22]],
 'Red Hessians':[[8,8,20],[9,14,21],[15,17,22]],
 'Unioners':[[10,11,2],[12,12,3]],
 'Xenos':[[2,3,0],[4,4,1],[8,11,2]],
 'Gas Miners Guild':[[8,11,2],[12,14,3],[15,17,4]],
 'Independent Miners Guild':[[4,7,1],[8,11,2],[12,14,3],[15,15,4]],
 'Zoners':[[6,7,1],[8,11,2],[12,14,3],[15,16,4]],
 'Bounty Hunters Guild':[[1,6,17],[7,12,18],[13,19,19]],
};
// npcranktodiff.ini. D20 and above have only one entry and cannot bracket a formation.
const terminalFlightSizes=[
 [0.00985,0.03569,0.07754,0.13539,0.20923,0.29908,0.40493,0.52677],
 [0.01348,0.04886,0.10614,0.18533,0.28642,0.40941,0.5543,0.7211],
 [0.01845,0.06688,0.1453,0.2537,0.39208,0.56044,0.75879,0.98712],
 [0.02526,0.09156,0.1989,0.34729,0.53672,0.76719,1.0387,1.35126],
 [0.03457,0.12533,0.27228,0.4754,0.73471,1.05021,1.42188,1.84974],
 [0.04733,0.17157,0.37272,0.65078,1.00575,1.43763,1.94641,2.53211],
 [0.06479,0.23486,0.51021,0.89085,1.37677,1.96797,2.66445,3.46621],
 [0.08869,0.3215,0.69843,1.21948,1.88466,2.69395,3.64736,4.7449],
 [0.12141,0.4401,0.95608,1.66935,2.5799,3.68775,4.99287,6.49529],
 [0.16619,0.60245,1.30878,2.28517,3.53163,5.04816,6.83475,8.8914],
 [0.2275,0.8247,1.79159,3.12817,4.83445,6.91042,9.35608,12.1714],
 [0.31143,1.12893,2.45251,4.28216,6.61788,9.45967,12.8075,16.6614],
 [0.42632,1.5454,3.35724,5.86184,9.05921,12.9493,17.5322,22.807899],
 [0.58358,2.11549,4.59572,8.02428,12.4011,17.726299,23.9998,31.221701],
 [0.79887,2.8959,6.29109,10.9844,16.975901,24.2656,32.853401,42.739399],
 [1.09357,3.96419,8.61187,15.0365,23.2383,33.217201,44.973,58.506001],
 [1.49699,5.42658,11.7887,20.5835,31.811001,45.471001,61.563599,80.088799],
 [2.04923,7.42845,16.1376,28.1768,43.546001,62.245201,84.274399],
 [2.80519,10.1688,22.090799,38.571301,59.610199,85.207497],
].map(row=>row.map(Math.fround));

function terminalFormations(faction,difficulty){
 const choices=[],weights=[0,0,3,9,6,2,1,1,1];
 for(const [first,last,model] of terminalFighterBands[faction]||[]){
  for(let rank=first;rank<=last;rank++){
   const row=terminalFlightSizes[rank-1],next=row.findIndex(strength=>strength>difficulty);
   if(next<1)continue;
   const count=next+(row[next]-difficulty<difficulty-row[next-1]?1:0);
   if(weights[count])choices.push({rank,count,model,weight:weights[count]});
  }
 }
 return choices;
}
function terminalFormation(faction,difficulty,roll){
 const choices=terminalFormations(faction,difficulty);
 let ticket=roll()*choices.reduce((sum,q)=>sum+q.weight,0);
 for(const {rank,count,model,weight} of choices){
  ticket-=weight;
  if(ticket<=0)return {rank,count,model};
 }
 return null;
}

// Every fighter on a new posting gets the regional refit, whatever its D-rank,
// so an extra ship is simply extra danger for the same fee. A simulated pilot on
// the mouse needs 50 to 80 s for each one, and lost to patrols of seven and more.
// A flight or reserve is at most three strong. The late relief, which only a slow
// pilot meets, is a pair.
function terminalFlightCap(flight,most=3){
 return flight&&flight.count>most?{...flight,count:most}:flight;
}

// The six implemented leaves of vignetteparams.ini have weights 20/5/5/20/20/20.
// The paths within a leaf are also weighted. Leaf 198's type probabilities are
// 1/2 named kill, 1/4 return the pilot, 1/8 destroy cargo, 1/8 tractor cargo.
function terminalVignette(difficulty,roll,siteType){
 const installations=difficulty>=Math.fround(.351002)&&(siteType==='open'||siteType==='exclusion');
 let ticket=roll()*(installations?90:60);
 if(installations){
  if(ticket<30){
   const backup=ticket<20?[]:ticket<25?[9]:roll()<.5?[1]:[1,9];
   return {type:'installation',backup};
  }
  ticket-=30;
 }
 if(ticket<20){
  const branch=roll();
  return {type:branch<.5?'leader':branch<.75?'return':branch<.875?'destroy':'recover',backup:[]};
 }
 // Both edges of decision 297 lead to 244. CollectTreePaths tests child
 // identity, so the main-battle wave-two flag is true on either path.
 const variant=ticket<40?roll()*7:7;
 const backup=variant<4?[1]:variant<6?[60]:variant<7?[9,34,59]:[];
 return {type:'ships',reserve:true,backup};
}

// Matching the loader's three outcomes lets a resident retry only a failed
// vignette/formation. A missing site, enemy or difficulty ends that invitation.
function terminalOffer(plan,usedZones,search){
 const difficulty=terminalDifficulty(plan);
 if(!difficulty)return null;
 const {roll,employer,slot,key}=plan,origin=p.system,issuer=p.port;
 if(!search.has(employer))search.set(employer,dispatchReachableSites(employer));
 const sites=search.get(employer).filter(site=>!usedZones.has(site.id));
 if(!sites.length)return null;
 const zone=sites[Math.floor(roll()*sites.length)],system=zone.system;
 const fix=terminalSiteFix(zone,system);if(!fix)return null;
 const local=dispatchLocalRivals(zone,employer);
 const rivals=local.length?local:dispatchRivals(employer,system);
 if(!rivals.length)return null;
 const targetFaction=rivals[Math.floor(roll()*rivals.length)];
 const vignette=terminalVignette(difficulty,roll,zone.type),type=vignette.type;
 const fighter=terminalFlightCap(terminalFormation(targetFaction,difficulty,roll));
 if(!fighter&&type!=='installation')return;
 const reward=terminalReward(difficulty,type);
 if(!reward)return null;
 const def={terminal:true,terminalType:type,slot,key,employer,issuer,origin,system,targetFaction,terminalFighter:fighter,terminalZone:{id:zone.id,pos:zone.pos.slice(),radius:zone.radius,type:zone.type},
  difficulty,difficultyLevel:terminalDifficultyLevel(difficulty),rankRequired:1,reward,backup:false,regionalFit:true};
 if(system===p.system)def.terminalZone.operationalPos=fix;
 if(zone.passage)def.terminalPassage={...zone.passage};
 let steps,title,brief,kind;
 if(type==='ships'||type==='installation'){
  const platform=type==='installation',reserve=vignette.reserve?terminalFlightCap(terminalFormation(targetFaction,difficulty,roll)):null;
  const count=platform?1:fighter.count,site=platform?'Installation bearing':'Hostile flight bearing';
  const targets=[];
  if(platform)targets.push({enemyName:targetFaction+' weapons platform',targetType:'platform'});
  else for(let i=0;i<count;i++)targets.push({enemyName:targetFaction+' flight '+(i+1),model:fighter.model});
  for(let i=0;i<(reserve?.count||0);i++)targets.push({enemyName:targetFaction+' reserve '+(i+1),model:reserve.model});
  const order=platform?'Destroy the marked weapons platform.':'Clear the marked hostile flight.';
  const stage={kind:'bounty',system,site,wing:count,reserve:reserve?.count||0,leg:0,terminalTargets:targets,text:order,
   radio:employer+' — Your nav computer has the coordinates. '+order};
  if(vignette.backup.length){
   let ally=terminalFormation(employer,difficulty*(platform?.3:.5),roll);
   if(!ally){
    const light=terminalFighterBands[employer]?.find(([lo])=>lo===1);
    if(!light)return;
    ally={count:1,rank:1,model:light[2]};
   }
   stage.terminalSupport={...ally,arrivals:vignette.backup};
   // Both children of decision 298 are node 395. The backwards tree walk
   // consequently sets continuous_reenforcements on the 60-second ship branch.
   if(!platform&&vignette.backup[0]===60){
    const late=terminalFlightCap(terminalFormation(targetFaction,difficulty,roll),2);
    if(!late)return;
    stage.terminalLateFlight=late;
    for(let i=0;i<late.count;i++)targets.push({enemyName:targetFaction+' relief '+(i+1),model:late.model});
   }
   def.backup=true;
  }
  steps=[stage];def.bountySeed=key;
  // Stamp the fit on the signed order. Existing pilots keep the installation
  // they originally saw, even when they resume with a damaged platform.
  if(platform&&def.difficultyLevel>=12)stage.perimeterWatch=true;
  if(platform)stage.fortified=true;
  kind=platform?'Installation strike':'Combat patrol';
  title=platform?'Silence the weapons platform':'Intercept the hostile flight';
  brief=platform?'Follow the nav fix and destroy the '+targetFaction+' weapons platform.':'A '+targetFaction+' flight is operating in '+DisplayNames.text(system)+'. Fly to the marked sector and destroy the assigned ships.';
 }else if(type==='leader'){
  steps=warrantSteps(Math.floor(roll()*2),origin,issuer,system,key);
  kind='Assassination';title='Warrant for '+steps[0].commander;
  brief='Trace '+steps[0].commander+' of '+targetFaction+'. Confirm the command ship’s registry and destroy that ship.';
 }else if(type==='return'){
  steps=arrestSteps(0,origin,issuer,system,key);kind='Prisoner recovery';title='Bring in '+steps[0].pilot;
  brief='Intercept '+steps[0].pilot+' of '+targetFaction+'. Recover the occupied escape pod and deliver the pilot alive to '+DisplayNames.text(issuer)+'.';
 }else if(type==='recover'){
  return terminalRecoveryOffer(def,roll);
 }else{
  const stage=disposalStep(3,origin,issuer,system,key);steps=[stage];
  kind='Contraband destruction';title='Destroy '+criticalFreight[stage.criticalId][0];
  brief='Trace the freight carrier and destroy the marked '+criticalFreight[stage.criticalId][0]+' after it separates from the ship.';
 }
 def.successCallAt=terminalSuccessDelay(type,roll);
 return Object.assign(def,{title,brief,kind,steps});
}

function terminalRecoveryOffer(def,roll,manifest){
 const stage={...recoveryStep(3,1,def.key),system:def.system};
 if(manifest!=null)stage.criticalId=manifest;
 const cargo=criticalFreight[stage.criticalId][0];
 return {...def,terminalType:'recover',recoverySeed:def.key,steps:[stage],kind:'Cargo recovery',
  title:'Recover '+cargo,successCallAt:terminalSuccessDelay('recover',roll),
  brief:'Trace the carrier through its last freight log. Deliver the marked '+cargo+' to your bonded locker by tractor. Dispatch pays on recovery.'};
}

function terminalJobs(){
 const plans=terminalVendorPlans(),jobs=[],usedZones=new Set(),search=new Map();
 // A vendor list lasts until its next refresh. A patron who leaves the
 // bar afterwards releases their own offer without rewriting this one.
 let reservations;
 const visit=residentVisit();
 if(plans.length&&visit){
  reservations=visit.vendorReservations;
  if(reservations?.key!==plans[0].key){
   reservations=visit.vendorReservations={key:plans[0].key,zones:quietResidentJobZones()};
  }
 }
 const residentZones=new Set(reservations?.zones);
 let attempts=0;
 for(const first of plans){
  let plan=first;
  while(attempts++<=Math.max(20,2*plans.length)){
   const offer=terminalOffer(plan,usedZones,search);
   if(offer&&!residentZones.has(offer.terminalZone.id)){jobs.push(offer);usedZones.add(offer.terminalZone.id);break}
   if(!first.retry)break;
   plan=first.retry();
   if(!plan)break;
  }
 }
 let calls=0,crews=0;
 for(const job of jobs){
  briefLocalPatrol(job,calls,plans[0].key,crews);
  if(job.patrolCrew)crews++;
  if(job.patrolCall)calls++;
 }
 briefDeadLetters(jobs);
 briefSpireRequests(jobs);
 for(const job of jobs){
  if(!job.steps[0]?.perimeterWatch||job.patrolCall?.mail)continue;
  job.brief+=' Two turrets above the deck, two below. Range '+displayDistance(perimeterRange(job.difficultyLevel))+'. Strafe across the fire or target individual guns in the schematic.';
 }
 return jobs;
}

// Personal jobs use the named resident's misn row. LootProps::CreateBarMissionOffer
// draws a fresh difficulty on each of at most five attempts. Offer generation
// happens on room entry, before the resident assesses the pilot in conversation.
function residentMissionOffer(patron,roll,key,occupiedZones=[]){
 if(!patron?.misn||!p.port)return null;
 const [minDifficulty,maxDifficulty]=patron.misn;
 const plan={minDifficulty,maxDifficulty,employer:patron.faction,roll,key};
 const used=new Set(occupiedZones),search=new Map();
 for(const job of terminalJobs())used.add(job.terminalZone.id);
 if(p.mission?.def?.terminalZone)used.add(p.mission.def.terminalZone.id);
 for(let attempt=0;attempt<5;attempt++){
  const job=terminalOffer(plan,used,search);
  if(job===null)return null;
  if(job)return {...job,barPatron:{id:patron.id,name:patron.name,base:p.port}};
 }
 return null;
}
function residentMissionRestriction(job){
 if(p.mission)return 'Finish your current assignment first.';
 if(p.port!==job.barPatron.base||p.system!==job.origin)return 'Return to the issuing patron.';
 if(factionStanding(job.employer)<0)return 'Neutral standing with '+job.employer+' required';
 if(job.system!==p.system&&!dispatchReachableSites(job.employer).some(s=>s.system===job.system&&s.id===job.terminalZone.id))return 'The route to this assignment is closed.';
 return '';
}

// The employer's pilots use the regular flight, fitted gun and hull damage paths.
// Arrival delays count from the first battle contact and are saved with that site.
function updateTerminalSupport(st,s,dt){
 const spec=st.terminalSupport;
 const support=s.support??={elapsed:0,ships:{}};
 const previous=support.elapsed;support.elapsed+=dt;
 for(let group=0;group<spec.arrivals.length;group++){
  if(support.elapsed<spec.arrivals[group]||dt>0&&previous>=spec.arrivals[group])continue;
  spawnTerminalSupportGroup(st,s,group,false);
 }
}
function spawnTerminalSupportGroup(st,s,group,formed){
 const spec=st.terminalSupport,support=s.support,faction=p.mission.employer,at=s.sites[st.leg];
 const entry=formed?terminalFlightEntry(at,support.entries,'friendly'+group,spec.count,faction):at;
 for(let seat=0;seat<spec.count;seat++){
  const slot=group*spec.count+seat,record=support.ships[slot];
  if(record?.down||world.some(e=>!e.dead&&e.terminalSupportSlot===slot))continue;
  const side=slot%2?-1:1;
  const offset=formed?terminalFighterSeat(seat,faction):[side*(620+100*seat),160*(seat%3),-1050-group*240];
  const crew=p.mission.def.patrolCrew,name=crew?.name||faction+' support';
  const pos=record?.pos||V.add(entry,offset),e=makeEnemy(pos.slice(),true,slot,{enemyName:name+' '+(crew?.numbers?.[slot]??slot+1),model:spec.model,ally:true});
  if(formed&&!record){
   const nose=terminalFlightOffset([0,0,-1]);
   e.yaw=Math.atan2(nose[0],nose[2]);
  }
  Object.assign(e,{kind:'escort',faction,terminalSupportSlot:slot,hullIndex:shipyardIndex(spec.model)},record);
 }
}
function terminalAssistedBattle(st){
 return p.mission?.def.terminalType==='ships'&&!!st.terminalSupport;
}
// Leaf 291 stores an ordered chain. Mode 1 is absolute from battle entry,
// mode 2 runs from the previous group's actual appearance, and mode 3 counts
// surviving enemies. All-dead can advance the next group while work remains.
function updateTerminalFleet(st,s,dt,restoring=false){
 const spec=st.terminalSupport,support=s.support??={elapsed:0,ships:{}};
 support.entries??={};
 if(!support.joined){
  support.joined=[];
  // Older active contracts used absolute times. A group already issued in
  // that pilot's world keeps its losses, identities and nominal entry time.
  if(restoring)for(const [i,at] of spec.arrivals.entries()){
   if(at<=support.elapsed||Object.keys(support.ships).some(k=>Math.floor(Number(k)/spec.count)===i))support.joined[i]=at;
  }
 }
 if(restoring)for(let i=0;i<support.joined.length;i++){
  if(support.joined[i]!=null)spawnTerminalSupportGroup(st,s,i,true);
 }
 support.elapsed+=dt;
 const arrival=spec.arrivals[0],now=support.elapsed;
 const living=world.some(e=>!e.dead&&e.bountyLeg===st.leg);
 if(!living&&(!st.reserve||s.relief))return null;
 function join(group,time){
  if(support.joined[group]!=null||time>now)return;
  spawnTerminalSupportGroup(st,s,group,true);
  support.joined[group]=time;
  const crew=p.mission.def.patrolCrew;
  if(crew)notify(crew.name+' · '+spec.count+(spec.count===1?' ship':' ships')+' joining the patrol',4000);
 }
 // First group is hostile. The one-second ally precedes the hostile reserve;
 // if the first enemy flight is wiped out early, the required reserve still
 // waits for the ally's arrival, and its all-dead trigger releases both.
 if(arrival===1)join(0,living?1:Math.min(1,now));
 let lead=null;
 if(arrival!==1||support.joined[0]!=null)lead=admitTerminalReserve(st,s);
 if(arrival===60)join(0,60);
 if(spec.arrivals.length===3){
  if(!st.reserve||s.relief)join(0,(s.reliefAt||0)+9);
  for(let i=1;i<3;i++)if(support.joined[i-1]!=null)join(i,support.joined[i-1]+25);
 }
 // This last hostile group is optional until it actually appears; the flag
 // on each spawned ship makes it a live objective thereafter.
 if(st.terminalLateFlight&&!s.lateArrived&&support.joined[0]!=null&&now>=support.joined[0]+240){
  s.lateArrived=true;lead=spawnBountyWing(st,s,'late');
  notify('Hostile reinforcement flight · '+st.terminalLateFlight.count+' contacts');
 }
 return lead;
}
function saveTerminalSupport(s){
 if(!s.support)return;
 for(const e of world)if(e.terminalSupportSlot!=null&&!e.dead)s.support.ships[e.terminalSupportSlot]=combatShipSnapshot(e);
}
function loseTerminalSupport(e){
 const s=p.mission?.bounty?.support;
 if(s)s.ships[e.terminalSupportSlot]={down:true,fix:e.pos.slice(),system:p.system};
 if(s&&p.mission.def.patrolCrew)notify(e.name+' · signal lost');
}
// Use the closest member of the relief flight, even if the lead is
// still flying. The pilot can draw fire by getting close and engaging.
function patrolCoverTarget(attacker,ships,range){
 let best=null,gap=range*.85;
 for(const ship of ships){
  if(ship.dead||ship.docked)continue;
  const d=dist(attacker.pos,ship.pos);
  if(d<gap){best=ship;gap=d}
 }
 return best;
}
function flyTerminalSupport(e,dt){
 if(p.mission?.def.patrolCrew&&e.health<=e.maxHealth*.6){
  const support=p.mission.bounty.support,slot=e.terminalSupportSlot;
  const called=support.coverCalls??={};
  if(!called[slot]){
   called[slot]=true;
   notify(e.name+' · Taking hull damage. Draw their fire!',5500);
  }
 }
 const target=nearest(world.filter(q=>!q.dead&&q.bountyLeg===step()?.leg),e.pos);
 if(!target)return;
 prepareNpc(e);e.fire-=dt;
 flyCombatPass(e,target.pos,dt,e.terminalSupportSlot);
 if(dist(e.pos,target.pos)<1200)fireCombatSalvo(e,target.pos,target,dt);
}

// The contract stores chart coordinates because a new visit may activate a
// surveyed frame. Resolve the chart only in the objective's actual system.
// Make room for the spread of the largest assigned fighter formation. Several
// enlarged planetary horizons extend past their original chart surface.
function terminalSiteBodies(system){
 if(system!==p.system){
  // Crete is the ordinary primary with its surveyed radius expanded about its
  // landing ring. Its full position is known even at a neighboring terminal.
  return system==='Omicron Gamma'&&p.outerHorizonSurvey?[outerHorizonSphere(ordinaryPrimaryOrbit,system)]:[];
 }
 return world.filter(e=>!e.dead&&(e.kind==='planet'||e.kind==='station'||e.kind==='gate'))
  .concat(hazardZones.filter(z=>z.star));
}
function terminalSiteFix(zone,system,signed=false){
 const local=system===p.system,center=local?chartJumpHolePoint(zone.pos):zone.pos;
 const bodies=terminalSiteBodies(system),clearance=1500;
 let point=center;
 for(let i=0;i<=bodies.length;i++){
  let gap=clearance,blocking=null;
  for(const body of bodies){
   const distance=dist(point,body.pos)-body.r;
   if(distance<gap-.0001){gap=distance;blocking=body}
  }
  if(!blocking){
   if(point===center||!local)return zone.pos.slice();
   // Express the operational point in the source chart, including any mirrored axes.
   const delta=V.sub(point,center);
   return zone.pos.map((value,j)=>{
    const next=zone.pos.slice();next[j]+=1;
    const axis=V.sub(chartJumpHolePoint(next),center);
    return value+V.dot(delta,axis)/V.dot(axis,axis);
   });
  }
  const radial=V.sub(point,blocking.pos),direction=V.len(radial)>0?V.unit(radial):[0,1,0];
  point=V.add(blocking.pos,V.mul(direction,blocking.r+clearance));
  if(!signed&&dist(point,center)>zone.radius)return null;
 }
 return signed?zone.pos.slice():null;
}

// Prior pilot slots can already contain a marked group inside an enlarged
// world. Lift only the inaccessible saved actors and fixes, once.
// Older pilots can hold a contract whose first lead was set inside a star's
// heat. Nobody could reach it, so nothing there has happened yet.
function moveScorchedLead(m){
 const s=m.warrant||m.arrest||m.disposal||m.recovery;
 if(m.step||!(s?.sites?.length>1)||!hazardZones.some(z=>z.star&&dist(s.sites[0],z.pos)<z.r))return;
 s.sites[0]=terminalFlightSites(m.def,m.def.key,2)[0];
}
function restoreTerminalSite(m){
 moveScorchedLead(m);
 const def=m.def,zone=def.terminalZone;
 if(zone.operationalPos)return;
 const fix=terminalSiteFix(zone,p.system,true);
 zone.operationalPos=fix;
 const center=chartJumpHolePoint(zone.pos),at=chartJumpHolePoint(fix),delta=V.sub(at,center);
 if(V.len(delta)<.01)return;
 const bodies=terminalSiteBodies(p.system);
 const shift=pos=>Array.isArray(pos)&&bodies.some(b=>dist(pos,b.pos)<b.r+20)?V.add(pos,delta):pos;
 const s=m.bounty||m.warrant||m.arrest||m.disposal||m.recovery;
 if(!s?.sites)return;
 s.sites=s.sites.map(shift);
 for(const q of [...Object.values(s.ships||{}),...Object.values(s.support?.ships||{}),...(s.cases||[]),...Object.values(s.looseCases||{}),s.pod]){
  if(q?.pos)q.pos=shift(q.pos);
 }
 for(const field of ['firstEntry','reliefEntry','lateEntry','dropAt','drumAt','release','exit'])if(Array.isArray(s[field]))s[field]=shift(s[field]);
 if(s.support?.entries)for(const key of Object.keys(s.support.entries))s.support.entries[key]=shift(s.support.entries[key]);
 flight.pos=shift(flight.pos);
}
function terminalFlightSites(def,seed,count){
 const zone=def.terminalZone;
 const at=chartJumpHolePoint(zone.operationalPos||terminalSiteFix(zone,p.system,true));
 if(count===1)return [at];
 const angle=seeded(seed+'/lead')()*Math.PI*2;
 // A star's heat reaches far past its disc. The autopilot won't enter it.
 const solids=world.filter(e=>!e.dead&&['planet','station','gate','rock','installation'].includes(e.kind))
  .concat(hazardZones.filter(z=>z.star));
 let first,best=-Infinity;
 for(let i=0;i<16;i++){
  const heading=angle+i*Math.PI/8;
  const point=V.add(at,[5750*Math.sin(heading),150,5750*Math.cos(heading)]);
  const margin=solids.reduce((gap,e)=>Math.min(gap,dist(point,e.pos)-(hasFixedBerth(e)?berthBodyRadius(e):e.r||0)),Infinity);
  if(margin>best){best=margin;first=point}
  if(margin>2200)break;
 }
 return [first,at];
}

function terminalPassageTarget(destination){
 const passage=p.mission?.def?.terminalPassage;
 if(!passage||destination!==step()?.system)return null;
 const outbound=p.system===passage.from&&destination===passage.to;
 const inbound=p.system===passage.to&&destination===passage.from;
 if(!outbound&&!inbound)return null;
 const id=outbound?passage.id:passage.backId;
 const options=world.filter(e=>!e.dead&&e.kind===passage.kind&&e.destination===destination);
 return options.find(e=>(e.builtGate?.id||e.holeChart?.nickname)===id)||
  (options.length===1?options[0]:null);
}

// vignetteparams.ini samples GLOBAL_SUCCESS when the contract is generated.
// A separate 5 s vignette timeout and 1 ms controller message settle the job.
function terminalSuccessDelay(type,roll){
 const wide=type==='ships'||type==='installation';
 return (wide?1:.5)+(wide?3:1.5)*Math.floor(roll()*32768)/32768;
}
function terminalClosingLine(type){
 switch(type){
  case 'installation':return strikeTalk.clear;
  case 'leader':return warrantTalk.clear;
  case 'return':return arrestTalk.received;
  case 'recover':return ['Lane control',recoveryRadio.receipt];
  case 'destroy':return ['Lane control',disposalTalk.paid];
  case 'ships':return ['Lane control',bountyRadio.clear];
 }
}
function beginTerminalClosing(m,reason=null,speaker=null){
 if(m.terminalClosing)return;
 m.terminalClosing=reason?{age:0,reason,speaker}:{age:0,callAt:m.def.successCallAt??terminalSuccessDelay(m.def.terminalType,seeded(m.def.key+'/success'))};
 if(m.bounty)m.bounty.active=false;
 if(m.def.patrolCall?.ward)openMorningChannel(m);
 if(m.prisoner)delete m.prisoner;
 world=world.filter(e=>!e.mission);
 objectiveId=null;if(!target())focusId=null;
 save();
}
function playTerminalClosing(m,recording){
 const [speaker,line]=terminalClosingLine(m.def.terminalType);
 say(line,speaker,3,recording);
 if(radio?.line===line&&radio.speaker===speaker)radio.terminalClosing=m.terminalClosing;
 if(p.port)notify(line);
}
function rememberTerminalVoice(){
 const state=p?.mission?.terminalClosing;
 if(!state||!state.heard)return;
 if(radio?.terminalClosing!==state){delete state.recording;return}
 if(radio.terminalPaused)return;
 const voice=VoiceBank.key(radio.line,radio.speaker),time=AudioDeck.recordedTime?.(voice);
 if(AudioDeck.isSpeaking()&&Number.isFinite(time)&&time>0)state.recording={voice,time};
 else delete state.recording;
}
function updateTerminalClosing(dt){
 const m=p?.mission,s=m?.terminalClosing;if(!s)return;
 if(s.recording&&radio?.terminalClosing===s&&radio.terminalPaused)playTerminalClosing(m,s.recording);
 s.age+=dt;
 if(!s.reason&&!s.heard&&s.age>=s.callAt){
  s.heard=true;playTerminalClosing(m);save();
 }
 if(!s.reason&&!s.reported&&s.age>=5){
  s.reported=true;notify('Mission complete · '+num(m.def.reward)+' credits',4500);save();
 }
 if(s.age<5.001)return;
 if(s.reason)settleFailedContract(s.reason,s.speaker);
 else settleMission(m,m.def.steps[m.def.steps.length-1],m.def);
 if(mode==='station'){
  if(lastPortTab==='dispatch')refreshStation();
  else{const wealth=$('.wealth');if(wealth)wealth.textContent=num(p.credits)+' cr'}
 }
}
function terminalPrisonerDock(restoring=false){
 const m=p.mission,st=step();
 if(!m?.def?.terminal||!m.prisoner||!st?.arrestReceipt||!p.port)return;
 if(st.targetName===p.port&&st.system===p.system){
  const arrest=m.def.steps[0];log(arrest.pilot+' received alive · '+arrest.seal+' · '+p.port);progressStage();
 }else if(!restoring)failContract('The prisoner was delivered to the wrong base.');
}
