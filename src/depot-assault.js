'use strict';

// Mission one uses one encounter throughout the strike. Platform and fighter
// losses survive a reload, including kills made before the bombers arrive.
const depotCalls={
 net:['Ward','Kestrel’s recorder puts the shots inside the cloud. Slate, Kiln, converge on the fix I’m sending. Rook has the lead.'],
 slate:['Slate Lead','I have her mark. We’re leaving the east cut. If you see two lights crossing from starboard, they’re ours.'],
 slateSection:['Slate Lead','I have the mark, Ward. Three of us are leaving the east cut. Keep a lane open for us on your port side.'],
 kiln:['Kiln Lead','We’re on the far side of Foundry. Two ships, torpedoes aboard. Give me a clear bearing when you can see the target.'],
 inbound:['Ward','Two drives coming out of the cloud toward us. Rook, stay with them if they turn back.'],
 three:['Ward','Three drives breaking out of the cloud. Two coming wide, one just behind them. Follow if they turn back.'],
 scoutsGone:['Ward','No more scout returns. I still have the recorder bearing. Follow it through the dust.'],
 trail:['Slate Lead','They’ve turned. I can see the wash from here. Follow it in. I’ll take the outside ship.'],
 empty:['Ward','Both contacts are gone. Keep the bearing from Kestrel’s recorder. Whatever they were guarding is still in there.'],
 bearing:['Ward','That’s a freight depot. Two gun batteries. Kiln, I’m sending the firing coordinates. Rook, take the guns.'],
 hold:['Kiln Lead','Coordinates received. Those guns can reach us on the run in. We’ll hold outside their arc until you clear it.'],
 plating:['Ward','Rook, I can see your shots hitting the depot. The armor is holding. Take the batteries and leave the hull to Kiln.'],
 underFire:['Kiln Lead','We are out of time, Ward. The batteries can still see us. Cover our run.'],
 one:['Ward','One battery dark. I can still see the other one traversing. Watch the incoming fighters.'],
 clear:['Ward','Second battery is down. Kiln, the approach is yours.'],
 run:['Kiln Lead','I have the freight spine in my sights. Starting the run. Keep clear below us.'],
 release:['Kiln Lead','Torpedoes away. Breaking high.'],
 collapse:['Ward','The freight spine just folded. Check your scopes for fighters.']
};
// The live radio has one channel. Let the recorded actor finish a sentence.
const depotCallSeconds={net:8.72,slate:6.32,slateSection:5.92,kiln:7.92,inbound:5.36,three:7.12,scoutsGone:5.20,trail:5.12,empty:6.64,bearing:7.76,hold:7.92,plating:8.08,underFire:5.2,one:6.8,clear:4.96,run:5.92,release:2.32,collapse:4.08};
function depotCall(key){
 const s=p.mission.assault,r=s.rally;
 if(!r){say(depotCalls[key][1],depotCalls[key][0],2);return}
 (r.calls??=[]).push(key);transmitDepotCall(s);
}
function transmitDepotCall(s){
 const r=s.rally;
 if(r.age<(r.voiceUntil||0))return;
 while(r.calls?.length){
  const key=r.calls.shift(),[speaker,line]=depotCalls[key];
  const slot=speaker==='Slate Lead'?0:speaker==='Kiln Lead'?2:null;
  if(slot!==null&&!depotRallyShip(slot)){
   const remote=r.wings?.support&&!r.ships['wing'+slot]?.lost&&['slateSection','kiln','hold','underFire'].includes(key);
   if(!remote)continue;
  }
  if(key==='plating'&&(s.inbound||s.destroyed)||key==='hold'&&(s.inbound||r.launchAt!=null)||key==='one'&&s.down.includes(0)&&s.down.includes(1)||key==='run'&&s.destroyed)continue;
  say(line,speaker,2);
  r.voiceUntil=r.age+depotCallSeconds[key]+.25;
  break;
 }
}
const depotDefenders = [
  ['West battery', [-190, 55, -85], 'platform'],
  ['East battery', [170, 35, 90], 'platform'],
  ['Depot picket One', [-280, 95, -150]],
  ['Depot picket Two', [240, -40, 170]],
  ['Depot relief One', [-320, 90, -490]],
  ['Depot relief Two', [310, 125, -540]]
];

// Platform coordinates are relative to the depot's retail system fix.
const foundryPlatformPositions=[[-420,-200,281],[115,200,-491]];
const depotScoutSlots=[2,3,4];

// Slots belong to the ship that launched. Replacements never inherit a dead
// pilot’s damage, notebook scan or saved weapon bank.
function wingDefender(center,index){
  const s=p.mission.assault,w=s.rally.wings,scout=index<=4;
  const ordinal=scout?index-2:index<8?index-5:index<11?index-8:index-11;
  const exit=index===11||index>=13?[-177,-79,-405]:[224,-83,-405];
  const pos=scout?(w.scoutOrigins?.[ordinal]||center):V.add(center,V.add(exit,[(ordinal%3-1)*25,12*(ordinal%2),36*(ordinal%3)]));
  const craft=fitFoundryRogue(pos.slice(),index,scout?'scout':'depot');
  const number=['One','Two','Three'][ordinal]||String(ordinal+1);
  craft.name=(scout?'Rogue scout ':index<8?'Depot guard ':index<11?'Depot relief ':'Depot reserve ')+number;
  craft.depotSlot=index;craft.fire=1.3+.35*(ordinal%3);
  Object.assign(craft,s.rally.ships['foe'+index]);
  return craft;
}

function updateDepotWings(s,center){
  const r=s.rally,w=r.wings;
  if(!w||!s.engaged||s.destroyed||r.impactAt!=null&&r.age-r.impactAt>=3)return;
  let next=w.lastSlot;
  if(w.lastSlot===4)next=7;
  else if(w.lastSlot===7&&s.down.filter(i=>i>=5&&i<=7).length>=2){
    next=10;w.secondWaveLosses=s.down.filter(i=>i>=2).length;
  }else if(w.lastSlot===10&&s.down.filter(i=>i>=2).length-w.secondWaveLosses>=2)next=12;
  else if(w.lastSlot>=12&&s.down.filter(i=>i>=5).length===w.lastSlot-4){
    w.nextLaunch??=r.age+7;
    if(r.age>=w.nextLaunch){next++;delete w.nextLaunch}
  }
  if(next===w.lastSlot)return;
  const first=w.lastSlot+1;w.lastSlot=next;
  for(let i=first;i<=next;i++)wingDefender(center,i);
  save();
}

// During the first pass the two lead scouts can independently order the
// retreat after three hits on Rook or three hits against the patrol.
function reportDepotScoutHit(b,victim){
  const s=p.mission?.assault,w=s?.rally?.wings;
  if(!w||s.approach!=='signal'||w.scoutBreak)return;
  if(victim!==flight&&!(victim.patrolRole||victim.depotFlight!=null))return;
  const scout=getE(b.source);
  if(!scout?.scout||scout.depotSlot>3)return;
  const key=scout.depotSlot+(victim===flight?'/rook':'/patrol');
  const hits=w.scoutHits??={};hits[key]=(hits[key]||0)+1;
  if(hits[key]===3){w.scoutBreak=true;save()}
}

// Each platform follows the closest ship in the attacking screen. Retain
// a modest lead on the current track so crossing wingmen don't cause the
// platform to oscillate. Store patrol roles, since ids change on Continue.
function depotBatteryTarget(e){
  const s=p.mission?.assault;
  if(!e.foundryBattery||!s?.rally?.wings||!s.engaged)return flight;
  const reach=U.guns[e.gunIndex].range;
  const score=(ship,key)=>{
    const d=dist(e.pos,ship.pos);
    return d<=reach&&key===e.batteryTrack?d*.88:d;
  };
  let victim=flight,track='rook',best=score(flight,track);
  for(const q of world){
    if(q.dead||q.docked)continue;
    if(q.patrolRole!=='ward'&&(q.depotFlight==null||q.bomber!=null&&s.rally.impactAt==null))continue;
    const key=q.patrolRole==='ward'?'ward':'wing'+q.depotFlight;
    const d=score(q,key);
    if(d<best){best=d;victim=q;track=key}
  }
  e.batteryTrack=track;
  return victim;
}

function depotWingTarget(e){
  const impact=p.mission.assault.rally.impactAt!=null;
  const partners=world.filter(q=>!q.dead&&(q.patrolRole==='ward'||q.depotFlight!=null&&(q.bomber===undefined||impact)));
  const front=world.filter(q=>!q.dead&&q.depotSlot>=2&&dist(q.pos,flight.pos)<1600).sort((a,b)=>a.depotSlot-b.depotSlot)[0];
  if(front===e||!partners.length)return null;
  const near=partners.filter(q=>dist(e.pos,q.pos)<1800);
  const wing=near.length?near:partners;
  return wing[e.depotSlot%wing.length];
}

function holdDepotPerimeter(e,dt){
  const s=p.mission?.assault;
  if(!s?.rally?.wings||s.approach!=='base'||s.destroyed)return false;
  const center=patrolAnchor(step()),out=V.sub(e.pos,center),range=V.len(out);
  if(range>1000)e.returnToDepot=true;
  else if(range<800)e.returnToDepot=false;
  if(!e.returnToDepot)return false;
  depotCourse(e,V.add(center,V.mul(out,680/range)),160,dt);
  defendNpcRetreat(e,dt);
  return true;
}

// The retail camera release arms four individual hit counters. Its unused
// wave-two-third trigger is defined in the file but never activated.
const depotFinishingHits={6:3,7:4,8:3,9:7};
function finishDepotHit(e){
  const s=p.mission?.assault,r=s?.rally,w=r?.wings,limit=depotFinishingHits[e.depotSlot];
  if(!limit||!w?.released||!s.destroyed)return false;
  const hits=w.finishingHits??={};
  return (hits[e.depotSlot]=(hits[e.depotSlot]||0)+1)>=limit;
}

function depotDefender(center, index) {
  if(index>=2&&p.mission.assault?.rally?.wings)return wingDefender(center,index);
  const [enemyName, offset, targetType] = depotDefenders[index];
  const position=p.mission.assault?.rally?.surveyed&&index<2?foundryPlatformPositions[index]:offset;
  const ship = makeEnemy(V.add(center,position),true,index,{enemyName,targetType});
  ship.depotSlot = index;
  if(targetType==='platform'&&p.mission.assault?.rally){
    ship.yardBattery=true;ship.scale=15;ship.r=30;ship.gunIndex=reliefGunIndex(true);
    if(p.mission.assault.rally.surveyed){
      ship.foundryBattery=true;ship.yaw=0;ship.faction='Liberty Rogues';ship.vesselClass='Depot defense platform';
      ship.gunIndex=U.guns.findIndex(g=>g.registry==='Liberty platform turret');
      ship.health=ship.maxHealth=3000*.15;ship.shield=0;ship.shieldType='Unshielded';
    }
  }
  const snapshot=p.mission.assault?.rally?.ships['foe'+index];if(snapshot)Object.assign(ship,snapshot);
  return ship;
}

function startDepotBombers(center) {
  const state = p.mission.assault;
  for (let i = 0; i < 2; i++) {
    if (state.bomberHull[i] <= 0) continue;
    const ship = add('escort', i ? 'Kiln Two' : 'Kiln Lead', center.slice(), {
      mission:true, bomber:i, model:6, r:9, scale:3.6, health:state.bomberHull[i], maxHealth:140
    });
    positionDepotBomber(ship, center, state.runTime);
  }
}

// Slanted approach and climbing breakaway keep both attackers visible. A
// surviving bomber flies another pass if something intercepts its torpedo.
function positionDepotBomber(ship, center, elapsed) {
  const t = elapsed * .095 - Math.PI / 2;
  const angle = t + ship.bomber * .075;
  const side = ship.bomber ? 1 : -1;
  const pos = [side * (115 + 80 * Math.cos(angle)), 115 + 80*Math.sin(angle), -420 + 480*Math.sin(angle)];
  ship.pos = V.add(center,pos);
  ship.vel = [-side*7.6*Math.sin(angle),7.6*Math.cos(angle),45.6*Math.cos(angle)];
  // Kiln Two points its fixed tube at the depot as it reaches the firing pass.
  const lead=ship.depotTube?smoothStep(clamp((690-V.len(pos))/180,0,1))*smoothStep(clamp(ship.vel[2]/14,0,1)):0;
  const facing=V.unit(V.mix(V.unit(ship.vel),V.unit(V.mul(pos,-1)),lead));
  ship.yaw = Math.atan2(facing[0],facing[2]);
  ship.pitch = Math.asin(clamp(facing[1],-1,1));
}

function buildDepotAssault(stage) {
  const m = p.mission;
  // The previous release stored the number of platforms destroyed in m.n.
  if (!m.assault) {
    m.assault = {down:m.n ? [0] : [], approach:m.n ? 'base' : 'signal', scoutTravel:0, wingLost:false, engaged:false, inbound:false, destroyed:false,
      bomberHull:[140,140], runTime:0, nextVolley:[0,0]};
    if(!m.n){
      m.assault.rally={age:0,heard:0,ships:{},surveyed:m.foundryRevision>=5};
      if(m.assault.rally.surveyed){m.assault.rally.wings={lastSlot:4,support:{}};m.assault.bomberHull=[240,240]}
    }
    m.n = 0;
  }
  const s = m.assault, center = patrolAnchor(stage);
  if(s.rally)return buildDepotRally(s,center);
  if (s.approach !== 'base') return buildDepotSearch(center,s);
  if (!s.wingLost) addSearchWing(V.add(center,[-510,140,-290]));
  return populateDepot(center,s);
}

function populateDepot(center,s) {
  let depot=world.find(e=>e.depot&&!e.dead);
  if (!s.destroyed&&!depot) {
    depot = add('enemy','Armored freight depot',center,{mission:true,depot:true,structure:true,
      model:1,scale:28,r:54,health:s.rally?.surveyed?60000:700,maxHealth:s.rally?.surveyed?60000:700,shield:0});
  }
  const wings=s.rally?.wings,last=wings?wings.lastSlot:depotDefenders.length-1;
  for(let i=0;i<=last;i++) {
    if(s.down.includes(i) || (i>=2&&!s.engaged) || (!wings&&i>=4&&!s.inbound&&!s.rally?.relief))continue;
    if(world.some(e=>!e.dead&&e.depotSlot===i))continue;
    depotDefender(center,i);
  }
  if (s.inbound&&!s.rally) startDepotBombers(center);
  return depotObjective() || depot;
}

function depotObjective() {
  const live = world.filter(e=>e.mission&&!e.dead);
  return live.find(e=>e.depotSlot<2) || live.find(e=>Number.isInteger(e.depotSlot))
    || live.find(e=>e.bomber!==undefined) || live.find(e=>e.depot);
}

function depotHint() {
  const s = p.mission.assault;
  const fix=s?.rally&&s.approach==='signal'&&!s.rally.contact&&world.find(e=>e.searchFix&&!e.dead);
  if(fix&&dist(fix.pos,flight.pos)<600)return 'Hold position · the search wings are on their way';
  if(s?.rally&&s.approach==='signal')return s.rally.contact?'Intercept the contacts approaching Kestrel’s fix':'Lead Ward to the recorder coordinates · patrols converging';
  if(s?.rally&&s.approach==='trail'&&(s.rally.wings?depotScoutSlots:[2,3]).every(i=>s.down.includes(i)))return 'Follow the recorder bearing into the cloud';
  if(s?.rally&&s.inbound&&!s.rally.runJoined)return 'Cover Kiln wing on its approach';
  if (s?.approach==='signal')return 'Investigate Kestrel Four’s last fix';
  if (s?.approach==='trail')return 'Follow the fleeing scouts into the field';
  if (!s?.engaged) return 'Follow the last fix into the debris field';
  if (!s.inbound) return 'Silence the two defense platforms · '+s.down.filter(i=>i<2).length+'/2';
  if (s.destroyed) return 'Depot destroyed · clear the remaining fighters';
  if(depotRallyShip(3)?.fittingHealth?.depotTube===0)return 'Kiln Two’s torpedo tube is lost · cover Kiln Lead’s gun run';
  return 'Cover Kiln wing · bomber hull '+s.bomberHull.map(h=>Math.ceil(h/(s.rally?.wings?.support?240:140)*100)+'%').join(' / ');
}

function launchDepotRelief(s,center){
  s.rally.relief=true;
  for(const i of [4,5])depotDefender(center,i);
}

function recordDepotLoss(e) {
  const s = p.mission?.assault;
  if (!s || step()?.kind!=='assault' || !Number.isInteger(e.depotSlot)) return;
  if(s.down.includes(e.depotSlot))return;
  s.down.push(e.depotSlot);
  if(s.rally?.wings)updateDepotWings(s,patrolAnchor(step()));
  if(s.rally&&e.depotSlot<2){
   if(!s.destroyed&&!s.down.includes(1-e.depotSlot))depotCall('one');
   // The second battery is the launch clearance. The guards can arrive sooner.
   if(!s.rally.wings&&!s.destroyed&&!s.rally.relief)launchDepotRelief(s,patrolAnchor(step()));
  }
  objectiveId = (s.approach==='base'?depotObjective():world.find(q=>q.scout&&!q.dead)||world.find(q=>q.searchFix))?.id;
  if (focusId===e.id) focusId=objectiveId;
  save();
}

function warnDepotGunner(){
  const s=p.mission?.assault,r=s?.rally;
  if(!r?.surveyed||!s.engaged||s.inbound||r.platingHits>=10)return;
  r.platingHits=(r.platingHits||0)+1;
  if(r.platingHits===10){depotCall('plating');save()}
}

function strikeDepot(depot, bolt) {
  if (depot.dead || step()?.kind!=='assault') return;
  const s = p.mission.assault;
  const leadHit=s.rally?.wings?.support&&s.rally.gunsClear&&getE(bolt.source)?.depotFlight===2;
  if (!s.inbound || (!bolt.depotTorpedo&&!leadHit) || bolt.victim!==depot.id) return;
  if(s.rally?.surveyed){
    if(s.rally.impactAt!=null)return;
    s.rally.impactAt=s.rally.age;
    const point=bolt.pos||depot.pos;effect3D('detonation',point,20);soundAt('hit',point);
    save();return;
  }
  breakDepot(depot,s);
}

function breakDepot(depot,s){
  s.destroyed = true;
  depot.dead = true;
  if(s.rally)settleFoundryDepot(depot,s.rally);
  burst(depot.pos,'#ffc276',75,90);
  effect3D('detonation',depot.pos,175);
  scatterPlating(Landmarks.freightDepot(),depot,175);
  soundAt('explosion',depot.pos,{size:175});
  depotCall('collapse');
  objectiveId=depotObjective()?.id;
  if(focusId===depot.id)focusId=objectiveId;
  save();
}

function updateDepotAssault(dt) {
  const s = p.mission.assault, center=patrolAnchor(step());
  if(s.rally){
    if(replaceLostKilnWing(s))save();
    const searching=s.approach!=='base';updateDepotRally(s,center,dt);
    if(searching)return;
    if(!s.rally.holdCall&&!s.inbound&&s.rally.age-s.rally.baseAt>=8){s.rally.holdCall=true;depotCall('hold')}
  }
  if (s.approach!=='base') {
    updateDepotSearch(s,center,dt);
    return;
  }
  const depot=world.find(e=>e.depot&&!e.dead);
  if(s.rally?.wings)updateDepotWings(s,center);
  if (!s.engaged) {
    if (dist(flight.pos,center)>980) return;
    s.engaged=true;
    for(const index of [2,3])if(!s.down.includes(index))depotDefender(center,index);
    say('Two batteries flank the depot. Kiln wing needs a clear approach.','Ward');
    save();
  }
  if (!s.inbound) {
    const cleared=s.down.includes(0)&&s.down.includes(1);
    if(s.rally?.surveyed){
      const r=s.rally;
      if(r.launchAt==null){
        if(!cleared&&r.age-r.baseAt<180)return;
        r.launchAt=r.age+7;
        depotCall(cleared?'clear':'underFire');
        save();
      }
      if(r.age<r.launchAt)return;
      if(!r.wings&&!r.relief)launchDepotRelief(s,center);
    }else if(!cleared)return;
    s.inbound=true;
    if(s.rally?.wings?.support)restoreDepotFlights(s);
    if(!s.rally){
      startDepotBombers(center);
      depotDefender(center,4);depotDefender(center,5);
      say('Found your smoke, Ward. Coming in low with two loaded racks.','Kiln Lead');
    }else if(!s.rally.surveyed)depotCall('clear');
    focusId=objectiveId=depotObjective()?.id;
    save();
  }
  if(s.rally?.surveyed&&depot&&s.rally.impactAt!=null)updateFoundryDepotFuse(depot,s);
  let cameraReleased=true;
  if(s.rally&&s.destroyed){
    const age=s.rally.age-s.rally.blastAt;
    cameraReleased=s.rally.surveyed?s.rally.age-s.rally.impactAt>=21:age>=6;
    if(!s.rally.surveyed)updateDepotBreakup(center,age,s.rally);
    if(cameraReleased&&s.rally.wings&&!s.rally.wings.released){
      s.rally.wings.released=true;
      const lead=world.find(e=>!e.dead&&e.depotSlot===5);
      if(lead)hurt(lead,1e6,1e6,'explosive',false);
      save();
    }
    // The depot blast also takes out any surviving platforms after the camera releases.
    if(s.rally.surveyed&&cameraReleased)for(const gun of world){
      if(gun.dead||gun.depotSlot==null||gun.depotSlot>=2)continue;
      gun.dead=true;effect3D('detonation',gun.pos,65);recordDepotLoss(gun);
    }
  }
  const defenders=s.rally?.wings?s.rally.wings.lastSlot+1:depotDefenders.length;
  const clearSignal=!s.rally?.wings||s.rally.age-s.rally.impactAt>=24;
  if (s.destroyed && clearSignal&&s.down.length===defenders&&(!s.rally||cameraReleased&&!s.rally.calls?.length&&s.rally.age>=s.rally.voiceUntil)) {
    if(s.rally?.wings?.support){
      p.mission.patrol.wreckPatrol={};
      p.mission.patrol.wardReturn={};
    }
    for(const e of world.filter(e=>(e.bomber!==undefined||e.depotFlight!==undefined)&&!e.dead)){
      if(p.mission.patrol?.wreckPatrol&&e.depotFlight!=null){
        e.wreckGuard=e.depotFlight;e.patrolRole=depotGuardRoles[e.wreckGuard];e.kind='traffic';
        delete e.bomber;delete e.depotFlight;delete e.searchWing;
        continue;
      }
      if(s.rally&&e.bomber!==undefined){
        e.patrolRole='kiln'+e.bomber;e.mission=true;e.kind='traffic';delete e.bomber;delete e.depotFlight;
        continue;
      }
      delete e.depotFlight;delete e.searchWing;releasePatrolShip(e,{});
    }
    if(s.rally){
      p.mission.patrol.wreckWatch=center.slice();savePatrol();
      if(radio?.line===depotCalls.collapse[1])radio.time=0;
    }
    delete p.mission.assault;
    progressStage();return;
  }

  const surveyedRun=!!s.rally?.wings?.support,carrier=surveyedRun&&depotRallyShip(3);
  const disabled=surveyedRun&&(!carrier||carrier.fittingHealth?.depotTube===0);
  // Give Lead one complete attack orbit to score the physical hit accepted by
  // the original mission. Preserve a torpedo already flying toward the depot.
  if(disabled&&s.rally.runJoined)s.rally.gunRunUntil??=s.rally.age+2*Math.PI/.095;
  const retryDisabled=disabled&&(!depotRallyShip(2)||s.rally.age>=s.rally.gunRunUntil);
  const spent=surveyedRun?(retryDisabled||!disabled&&carrier.torpedoStock<=0):s.bomberHull.every(h=>h<=0);
  if (!s.destroyed && s.rally?.impactAt==null && spent && !bolts.some(b=>b.depotTorpedo&&b.age<b.ttl)) {
    s.runTime=0;s.nextVolley=[0,0];delete s.lastCall;
    if(surveyedRun){
      // Bring the carrier back to the original entry, with its wingman's damage intact.
      if(carrier)carrier.dead=true;
      s.bomberHull[1]=240;delete s.rally.ships.wing3;delete s.rally.gunRunUntil;
    }else s.bomberHull=[140,140];
    if(s.rally){
      if(!surveyedRun){delete s.rally.ships.wing2;delete s.rally.ships.wing3}
      s.rally.runJoined=false;restoreDepotFlights(s);
    }else startDepotBombers(center);
    say('Strike wing lost. Torpedo approach checkpoint restored.','Flight control');
    save();
  }
  if(s.rally&&!s.rally.runJoined)return;
  s.runTime+=dt;
  const bombers=world.filter(e=>e.bomber!==undefined&&!e.dead);
  let caller=null;
  for(const ship of bombers) {
    positionDepotBomber(ship,center,s.runTime);
    if(surveyedRun&&!ship.depotTube){
      // Kiln Lead covers the carrier. After a missed release the leader can
      // finish the job with a real hit from a gun, as in the original run.
      if(depot&&!depot.dead&&s.rally.impactAt==null&&(disabled||s.rally.salvoAt!=null)&&!bolts.some(b=>b.depotTorpedo&&b.age<b.ttl)){
        const axis=V.unit(V.sub(center,ship.pos));s.rally.gunsClear=true;
        updateNpcEquipment(ship,axis,dt,depot);fireNpcGuns(ship,axis,depot,false,center,dt);
      }
      continue;
    }
    if (!depot || depot.dead || ship.depotTube&&(ship.torpedoStock<=0||ship.fittingHealth?.depotTube===0) || s.rally?.impactAt!=null || s.runTime<s.nextVolley[ship.bomber] || ship.vel[2]<0 || dist(ship.pos,center)>480)continue;
    const rack=ship.depotTube?starkillerRack(ship):null;
    const muzzle=rack?rack.pos:V.add(ship.pos,V.mul(V.unit(V.sub(center,ship.pos)),ship.r+3));
    const axis=rack?rack.basis[2]:V.unit(V.sub(center,muzzle));
    if(ship.depotTube)ship.torpedoStock--;
    launchBolt(muzzle,V.mul(axis,125),{
      who:'ally',source:ship.id,bomberSlot:ship.bomber,kilnSortie:ship.kilnSortie||0,victim:depot.id,missileModel:true,missileKind:'torpedo',...(ship.depotTube?{missileIndex:depotTorpedoIndex,roundScale:.34}:{}),
      radius:2.4,col:'#ffce80',ttl:8,damage:ship.depotTube?U.secondaries[depotTorpedoIndex].damage:90,
      shieldDamage:ship.depotTube?U.secondaries[depotTorpedoIndex].shieldDamage:undefined,weaponKind:'explosive',depotTorpedo:true
    });
    s.nextVolley[ship.bomber]=s.runTime+12;
    caller??=ship.name;
  }
  if (caller) {
    if(s.rally&&(s.rally.salvoAt==null||s.rally.age-s.rally.salvoAt>8))s.rally.salvoAt=s.rally.age;
    if (s.runTime>=(s.lastCall??-10)+3){
      if(s.rally)depotCall('release');else say('Fish away. Crossing above your nose.',caller);
      s.lastCall=s.runTime;
    }
    sound('missile');
  }
}


function addSearchWing(pos) {
  return add('traffic','Slate Lead',pos,{mission:true,searchWing:true,model:5,
    scale:3,r:7,health:120,maxHealth:120,shield:45,fire:1.5,gunIndex:0});
}

function buildDepotSearch(center,s) {
  const fix=V.add(center,[1350,-160,920]);
  const contact=add('waypoint','Kestrel Four · last contact',fix,{mission:true,searchFix:true,r:12});
  const heading=V.unit(V.sub(center,fix));
  for (const i of [2,3]) {
    if(s.down.includes(i))continue;
    const scout=depotDefender(center,i);
    scout.scout=true;
    scout.name=i===2?'Rogue scout One':'Rogue scout Two';
    scout.yaw=Math.atan2(heading[0],heading[2]);
    scout.pitch=Math.asin(heading[1]);
    scout.pos=V.add(V.add(fix,V.mul(heading,s.scoutTravel)),[(i-2)*95,30,0]);
  }
  if(s.approach==='trail'&&!s.wingLost)addSearchWing(V.add(flight.pos,[-110,35,125]));
  if(s.approach==='signal')return contact;
  contact.name='Scout flight path';
  contact.pos=center.slice();
  return world.find(e=>e.scout&&!e.dead)||contact;
}

function updateDepotSearch(s,center,dt) {
  const fix=world.find(e=>e.searchFix);
  if(s.approach==='signal'){
    if(dist(flight.pos,fix.pos)>520)return;
    s.approach='trail';
    if(!s.wingLost)addSearchWing(V.add(fix.pos,[-270,100,130]));
    say('Two contacts running cold into the field. Rook, take the lead. I’ll cover your turn.','Slate Lead');
    fix.name='Scout flight path';fix.pos=center.slice();
    focusId=objectiveId=world.find(e=>e.scout&&!e.dead)?.id||fix.id;
    save();
  }
  const start=V.add(center,[1350,-160,920]),delta=V.sub(center,start);
  s.scoutTravel=Math.min(V.len(delta),s.scoutTravel+dt*110);
  const heading=V.unit(delta);
  for (const scout of world.filter(e=>e.scout&&!e.dead)){
    scout.vel=V.mul(heading,110);
    scout.pos=V.add(V.add(start,V.mul(heading,s.scoutTravel)),[(scout.depotSlot-2)*95,30,0]);
  }
  if(!obj())objectiveId=fix.id;
  if(dist(flight.pos,center)>720 || s.scoutTravel<420)return;
  // Keep returning scouts and the escort in the world as the depot is revealed.
  fix.dead=true;
  for(const e of world)if(e.scout)delete e.scout;
  s.approach='base';s.engaged=true;
  populateDepot(center,s);
  focusId=objectiveId=depotObjective()?.id;
  if(s.wingLost)say('Kestrel’s fix checks out. Clear those batteries so Kiln can make the run.','Ward');
  else say('That’s the depot. Two live batteries. I’ll draw the fighters. You take the emplacements.','Slate Lead');
  save();
}
