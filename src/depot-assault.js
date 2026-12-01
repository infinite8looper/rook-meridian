'use strict';

// Mission one uses one encounter throughout the strike. Platform and fighter
// losses survive a reload, including kills made before the bombers arrive.
const depotDefenders = [
  ['West battery', [-190, 55, -85], 'platform'],
  ['East battery', [170, 35, 90], 'platform'],
  ['Depot picket One', [-280, 95, -150]],
  ['Depot picket Two', [240, -40, 170]],
  ['Depot relief One', [-320, 90, -490]],
  ['Depot relief Two', [310, 125, -540]]
];

function depotDefender(center, index) {
  const [enemyName, offset, targetType] = depotDefenders[index];
  const ship = makeEnemy(V.add(center, offset), true, index, {enemyName, targetType});
  ship.depotSlot = index;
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
  ship.yaw = Math.atan2(ship.vel[0],ship.vel[2]);
  ship.pitch = Math.atan2(ship.vel[1],Math.hypot(ship.vel[0],ship.vel[2]));
}

function buildDepotAssault(stage) {
  const m = p.mission;
  // The previous release stored the number of platforms destroyed in m.n.
  if (!m.assault) {
    m.assault = {down:m.n ? [0] : [], approach:m.n ? 'base' : 'signal', scoutTravel:0, wingLost:false, engaged:false, inbound:false, destroyed:false,
      bomberHull:[140,140], runTime:0, nextVolley:[0,0]};
    m.n = 0;
  }
  const s = m.assault, center = patrolAnchor(stage);
  if (s.approach !== 'base') return buildDepotSearch(center,s);
  if (!s.wingLost) addSearchWing(V.add(center,[-510,140,-290]));
  return populateDepot(center,s);
}

function populateDepot(center,s) {
  let depot;
  if (!s.destroyed) {
    depot = add('enemy','Armored freight depot',center,{mission:true,depot:true,structure:true,
      model:1,scale:28,r:54,health:700,maxHealth:700,shield:0});
  }
  for(let i=0;i<depotDefenders.length;i++) {
    if(s.down.includes(i) || (i>=2&&!s.engaged) || (i>=4&&!s.inbound))continue;
    if(world.some(e=>!e.dead&&e.depotSlot===i))continue;
    depotDefender(center,i);
  }
  if (s.inbound) startDepotBombers(center);
  return depotObjective() || depot;
}

function depotObjective() {
  const live = world.filter(e=>e.mission&&!e.dead);
  return live.find(e=>e.depotSlot<2) || live.find(e=>Number.isInteger(e.depotSlot))
    || live.find(e=>e.bomber!==undefined) || live.find(e=>e.depot);
}

function depotHint() {
  const s = p.mission.assault;
  if (s?.approach==='signal')return 'Investigate Kestrel Four’s last fix';
  if (s?.approach==='trail')return 'Follow the fleeing scouts into the field';
  if (!s?.engaged) return 'Follow the last fix into the debris field';
  if (!s.inbound) return 'Silence the two defense platforms · '+s.down.filter(i=>i<2).length+'/2';
  if (s.destroyed) return 'Depot destroyed · clear the remaining fighters';
  return 'Cover Kiln wing · bomber hull '+s.bomberHull.map(h=>Math.ceil(h/140*100)+'%').join(' / ');
}

function recordDepotLoss(e) {
  const s = p.mission?.assault;
  if (!s || step()?.kind!=='assault' || !Number.isInteger(e.depotSlot)) return;
  if (!s.down.includes(e.depotSlot)) s.down.push(e.depotSlot);
  objectiveId = (s.approach==='base'?depotObjective():world.find(q=>q.scout&&!q.dead)||world.find(q=>q.searchFix))?.id;
  if (focusId===e.id) focusId=objectiveId;
  save();
}

function strikeDepot(depot, bolt) {
  if (depot.dead || step()?.kind!=='assault') return;
  const s = p.mission.assault;
  if (!s.inbound || !bolt.depotTorpedo || bolt.victim!==depot.id) return;
  s.destroyed = true;
  depot.dead = true;
  burst(depot.pos,'#ffc276',75,90);
  effect3D('detonation',depot.pos,175);
  sound('explosion');
  say('The freight spine just folded. Check your scopes for fighters.','Ward');
  objectiveId=depotObjective()?.id;
  if(focusId===depot.id)focusId=objectiveId;
  save();
}

function updateDepotAssault(dt) {
  const s = p.mission.assault, center=patrolAnchor(step());
  if (s.approach!=='base') {
    updateDepotSearch(s,center,dt);
    return;
  }
  const depot=world.find(e=>e.depot&&!e.dead);
  if (!s.engaged) {
    if (dist(flight.pos,center)>980) return;
    s.engaged=true;
    for(const index of [2,3])if(!s.down.includes(index))depotDefender(center,index);
    say('Two batteries flank the depot. Kiln wing needs a clear approach.','Ward');
    save();
  }
  if (!s.inbound) {
    if (!(s.down.includes(0)&&s.down.includes(1)))return;
    s.inbound=true;
    startDepotBombers(center);
    depotDefender(center,4);depotDefender(center,5);
    say('Found your smoke, Ward. Coming in low with two loaded racks.','Kiln Lead');
    focusId=objectiveId=depotObjective()?.id;
    save();
  }
  if (s.destroyed && s.down.length===depotDefenders.length) {
    for(const e of world.filter(e=>e.bomber!==undefined&&!e.dead))releasePatrolShip(e,{});
    delete p.mission.assault;
    progressStage();return;
  }
  s.runTime+=dt;
  if (!s.destroyed && s.bomberHull.every(h=>h<=0) && !bolts.some(b=>b.depotTorpedo&&b.age<b.ttl)) {
    s.bomberHull=[140,140];delete s.lastCall;s.runTime=0;s.nextVolley=[0,0];
    startDepotBombers(center);
    say('Strike wing lost. Torpedo approach checkpoint restored.','Flight control');
    save();
  }
  const bombers=world.filter(e=>e.bomber!==undefined&&!e.dead);
  let caller=null;
  for(const ship of bombers) {
    positionDepotBomber(ship,center,s.runTime);
    if (!depot || s.runTime<s.nextVolley[ship.bomber] || ship.vel[2]<0 || dist(ship.pos,center)>480)continue;
    const axis=V.unit(V.sub(center,ship.pos));
    launchBolt(V.add(ship.pos,V.mul(axis,ship.r+3)),V.mul(axis,125),{
      who:'ally',source:ship.id,victim:depot.id,missileModel:true,missileKind:'torpedo',
      radius:2.4,col:'#ffce80',ttl:8,damage:90,weaponKind:'explosive',depotTorpedo:true
    });
    s.nextVolley[ship.bomber]=s.runTime+12;
    caller??=ship.name;
  }
  if (caller) {
    if (s.runTime>=(s.lastCall??-10)+3){
      say('Fish away. Crossing above your nose.',caller);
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

function followDepotWing(ship,dt) {
  const slot=V.add(flight.pos,V.add(V.mul(flight.direction[0],-65),V.mul(flight.direction[2],-75)));
  const delta=V.sub(slot,ship.pos),gap=V.len(delta);
  if(gap<1)return;
  const axis=V.unit(delta);
  ship.vel=V.mul(axis,Math.min(200,gap*1.2));
  ship.pos=V.add(ship.pos,V.mul(ship.vel,dt));
  ship.yaw=Math.atan2(axis[0],axis[2]);ship.pitch=Math.asin(clamp(axis[1],-1,1));
}
