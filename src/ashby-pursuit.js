'use strict';

const huntRadio={
  signal:['Ward','The tag’s answering from the Silverton field. Short pulse, long pulse. Somebody’s still got it bolted to a ship.'],
  wait:['Kade','Wait for the patrol wing, Ellis. I gave a mother bad news this morning. I’d rather not make another call.'],
  strike:['Ward','Two freighters alongside each other. Those fighters are covering a transfer. Leave the transports to the patrol and clear the fighter screen.'],
  relief:['Slate Lead','Two of us from the border watch. We have your transports, Ward. Which one of these people do you want alive?'],
  tag:['Ward','That Lurcher just cleared the loading hatch. The pilot’s Ashby. I’ve tagged his hull.'],
  run:['Soren Ashby','Cargo crew, cut the umbilical. Don’t wait for your pay. If I stop here neither of us gets home.'],
  missed:['Ward','My disruptor went under him. Take the inside of the turn, Rook. He’s got a jump hole marked out there.'],
  caught:['Soren Ashby','I used to tow ships out of this hole with my father. First thing you learn is never let anybody sit on your tail.'],
  stopped:['Ward','Good hit. His cruise drive dropped. Stay on him. We still need the pilot.'],
  ejected:['Soren Ashby','I’m in the pod. The beacon works. The pump doesn’t. Get me out of here.']
};

function huntCall(key){
  if(brasswaterPatrol()&&key!=='ejected'){fieldTransmission(p.mission.hunt,key);return}
  const [speaker,line]=huntRadio[key];say(line,speaker,brasswaterPatrol()?1:0);
}

function huntDrop(){
  if(reachPatrol())return watchSurveyPoint(-28500,51100);
  return V.add(world.find(e=>e.name==='Pueblo Station').pos,[2800,820,-4300]);
}

function trackerFix(){if(reachPatrol())return watchSurveyPoint(-29078,48376);return V.add(huntDrop(),[-2250,285,1920])}

function huntCourse(){
  if(surveyedPursuit())return [recoverySite()];
  const drop=huntDrop(),hole=world.find(e=>e.kind==='hole'&&e.destination==='Kepler');
  const exit=V.add(hole.pos,V.mul(V.unit(V.sub(drop,hole.pos)),hole.r+220));
  return [V.add(drop,[4400,350,-3200]),V.add(drop,[8100,550,1250]),V.add(drop,[7300,-260,6500]),exit];
}

function populateSilvertonField(){
  if(p.system!=='Colorado')return;
  const points=[trackerFix(),huntDrop(),...huntCourse()],random=seeded('Silverton transfer corridor');
  for(let leg=1;leg<points.length;leg++){
    const start=points[leg-1],end=points[leg];
    const forward=V.unit(V.sub(end,start)),right=V.unit(V.cross([0,1,0],forward)),up=V.cross(forward,right);
    const count=surveyedPursuit()?Math.max(10,Math.ceil(dist(start,end)/260)):10;
    for(let i=0;i<count;i++){
      const along=(i+random())/count,angle=random()*Math.PI*2,offset=175+random()*290;
      const pos=V.add(V.mix(start,end,along),V.add(V.mul(right,Math.cos(angle)*offset),V.mul(up,Math.sin(angle)*offset)));
      const radius=18+random()*38;
      if(world.some(e=>['planet','station','gate','hole','rock'].includes(e.kind)&&dist(pos,e.pos)<e.r+radius+45))continue;
      add('rock','Silverton outcrop '+leg+'-'+(i+1),pos,{r:radius,scale:radius,model:(leg+i)%12,spin:random()*.05,yaw:angle,ore:2});
    }
  }
}

function huntShip(role){return world.find(e=>e.huntRole===role&&!e.dead)}

function snapshotHunt(){
  rememberAshbyPod();
  const s=p.mission?.hunt;if(!s||p.system!=='Colorado')return;
  if(brasswaterPatrol()&&(step()?.kind==='hunt'||recoveringAshby())&&world.some(e=>e.huntRole)){rememberFieldFlight(s);rememberWardMissile(s)}
  for(const e of world)if(e.huntRole&&!e.dead){
    s.ships[e.huntRole]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,
      health:e.health,shield:e.shield,pass:e.pass,fire:e.fire,cruiseDisabled:e.cruiseDisabled||0,
      cmStock:e.cmStock,cmCooldown:e.cmCooldown,aggressed:e.aggressed,retaliating:e.retaliating,
      scanned:e.scanned,scanReport:e.scanReport,fittingHealth:e.fittingHealth&&{...e.fittingHealth}};
  }
}

function addHuntShip(role,name,model,pos,options){
  const live=huntShip(role);if(live)return live;
  const s=p.mission.hunt;
  if(s.down.includes(role))return null;
  const hull=hullForModel(model),scale=prefs.difficulty==='Ace'?1.35:prefs.difficulty==='Cadet'?.68:1;
  const health=(hull?.hull||220)*scale,shield=(hull?.shield||80)*scale;
  return add(options.huntFoe?'enemy':'traffic',name,pos,{mission:true,huntRole:role,model,scale:3,r:8,
    health,maxHealth:health,shield,gunIndex:0,fire:2.4,t0:role.length*.8,...options,...s.ships[role]});
}

function cargoTransfer(){
  const at=huntDrop();
  addHuntShip('freight1','Freight lighter Sedge',32,V.add(at,[53,35,0]),{huntFreight:true,vesselClass:'Cargo transfer',scale:5.7,r:17});
  return addHuntShip('freight0','Freight tender Marram',33,p.mission.hunt.phase==='trail'?trackerFix():V.add(at,[0,35,0]),
    {huntFreight:true,vesselClass:'Tagged cargo',scale:5.7,r:17});
}

function assembleDrop(){
  const at=huntDrop(),ships=[];
  cargoTransfer();
  for(let i=0;i<4;i++){
    const craft=addHuntShip('guard'+i,'Silverton picket '+['One','Two','Three','Four'][i],i===2?28:27,
      V.add(at,[Math.cos(i*1.6)*410,90+i*31,Math.sin(i*1.6)*370]),{huntFoe:true,passSlot:i});
    if(craft)ships.push(craft);
  }
  if(p.mission.hunt.navy)bringHuntSupport();
  return nearest(ships);
}

function bringHuntSupport(){
  if(brasswaterPatrol()){fieldWing();return}
  const at=huntDrop();
  for(let i=0;i<2;i++){
    addHuntShip('navy'+i,i?'Slate Two':'Slate Lead',i?5:6,V.add(at,[910+i*70,150,540+i*80]),
      {huntNavy:true,vesselClass:'Border watch'});
  }
}

function buildHunt(){
  const m=p.mission;
  // Older builds counted two generic kills here. Credit any picket already down.
  const s=m.hunt??={phase:'signal',time:0,ships:{},down:m.n?['guard0']:[],leg:0};
  m.n=0;
  if(reachPatrol()){
    watchPort().reachDamage=m.reachDamage;
    if(brasswaterPatrol()||s.phase==='signal'||s.phase==='trail')buildReachConvoy();
    if(s.phase==='signal')return huntShip('freight0');
  }
  if(s.phase==='signal')return add('waypoint','Tagged cargo · Silverton field',trackerFix(),{huntFix:true,mission:true,r:15});
  if(s.phase==='trail')return cargoTransfer();
  const first=assembleDrop();
  if(s.phase==='screen')return first||huntShip('freight0')||huntShip('freight1')||huntShip('navy0')||add('waypoint','Silverton transfer site',huntDrop(),{mission:true,r:12});
  return launchAshby();
}

function launchAshby(){
  const tender=huntShip('freight0');
  const pos=p.mission.hunt.launch||(brasswaterPatrol()?huntDrop():V.add(tender?.pos||huntDrop(),[45,28,-20]));
  p.mission.hunt.launch=pos.slice();
  if(surveyedPursuit())buildAshbyReserves();
  return addHuntShip('ashby','Soren Ashby · Lurcher',28,pos,{huntFoe:true,passSlot:2});
}

function huntSupportTarget(ship){
  if(brasswaterPatrol()&&['signal','trail'].includes(p.mission.hunt.phase))return null;
  return world.filter(e=>e.huntFoe&&!e.dead&&e.huntRole!=='ashby'&&dist(e.pos,ship.pos)<850)
    .sort((a,b)=>dist(a.pos,ship.pos)-dist(b.pos,ship.pos))[0];
}

function startHuntDuel(caught){
  const s=p.mission.hunt,ashby=huntShip('ashby');
  if(!ashby||s.phase!=='chase')return;
  if(surveyedPursuit()&&s.channel)s.channel=s.channel.filter(key=>!['charge','bearing','run','missed'].includes(key));
  s.phase='duel';ashby.cruise=false;ashby.cruiseCharge=0;
  focusId=objectiveId=ashby.id;
  huntCall(caught?'stopped':'caught');
  if(surveyedPursuit()){fieldTransmission(s,'terms');saveRecoveryCheckpoint()}
  save();
}

function flyAshby(e,dt){
  const s=p.mission.hunt;
  if(s.phase==='reacquire')return;
  if(e.cruiseDisabled>0||!surveyedPursuit()&&e.health<e.maxHealth*.65){startHuntDuel(true);return}
  s.chaseTime+=dt;
  if(surveyedPursuit())pursuitCall(s,e);
  if(s.chaseTime>=6&&!s.calledRun){s.calledRun=true;huntCall('run')}
  if(!s.fired&&(surveyedPursuit()?s.chaseTime>=s.wardFireAt:s.chaseTime>=11)){
    const ward=world.find(q=>q.caseWing&&!q.dead);
    if(ward&&(!surveyedPursuit()||dist(ward.pos,e.pos)<2900)){
      const rail=surveyedPursuit()?wardMissileRail(ward):null,axis=rail?rail.basis[2]:V.unit(V.sub(e.pos,ward.pos));
      const muzzle=rail?rail.pos:V.add(ward.pos,V.mul(axis,ward.r+3));
      if(surveyedPursuit())soundAt('missile',muzzle,{kind:'disruptor'});
      launchBolt(muzzle,V.mul(axis,710),{who:'enemy',victim:e.id,source:ward.id,track:2,speed:710,
        ashbyDisruptor:surveyedPursuit(),disrupt:true,missileModel:true,missileKind:'disruptor',damage:2,col:'#8adfff',ttl:4.5});
      s.fired=true;
      if(surveyedPursuit())p.mission.wardDisruptorSpent=true;
    }
  }
  updateNpcCountermeasures(e,dt,1); // the authored chase: Ashby's flare always takes Ward's disruptor
  if(!surveyedPursuit()&&s.chaseTime>=17&&s.fired&&!s.calledMiss){s.calledMiss=true;huntCall('missed')}
  const course=huntCourse(),destination=course[s.leg],speed=Math.min(surveyedPursuit()?300:405,75+s.chaseTime*32);
  e.cruise=s.chaseTime>=7;
  if(!steerPatrol(e,destination,speed,dt))return;
  if(s.leg<course.length-1){s.leg++;save();return}
  if(surveyedPursuit()){e.cruise=false;if(dist(e.pos,flight.pos)<=1000)startHuntDuel(false);return}
  if(dist(e.pos,flight.pos)<1200){startHuntDuel(false);return}
  s.exitWait=(s.exitWait||0)+dt;
  if(s.exitWait<16)return;
  s.phase='reacquire';s.leg=0;s.chaseTime=0;s.exitWait=0;s.calledMiss=false;s.calledRun=false;s.fired=false;
  e.cruise=false;e.pos=s.launch.slice();e.vel=[0,0,0];
  flight.auto=null;focusId=objectiveId=e.id;
  notify('Ashby escaped · return to the last tracker fix to retry the pursuit');save();
}

function moveHuntTraffic(e,dt){
  if(brasswaterPatrol()){
    if(e.pursuitReserve)return holdAshbyReserve(e,dt);
    if(e.huntNavy)return moveFieldPatrol(e,dt);
    if(e.huntFreight||e.huntFoe&&p.mission.hunt.phase==='trail'){
      steerPatrol(e,reachConvoyBerth(e.huntRole),e.huntFreight?310:325,dt);
      e.thrust=clamp(V.len(e.vel)/145,.025,2.1);return true;
    }
  }
  if(reachPatrol()&&p.mission.hunt?.phase==='signal'&&(e.huntFreight||e.huntFoe)){
    if(e.huntFoe&&e.returnFireUntil>simTime)return false;
    steerPatrol(e,reachConvoyBerth(e.huntRole),e.huntFreight?310:325,dt);return true;
  }
  if(reachPatrol()&&p.mission.hunt?.phase==='trail'&&e.huntFoe){
    const slot=e.passSlot;
    steerPatrol(e,V.add(huntDrop(),[Math.cos(slot*1.6)*410,90+slot*31,Math.sin(slot*1.6)*370]),180,dt);
    return true;
  }
  if(e.huntRole==='ashby'&&p.mission.hunt.phase!=='duel'){flyAshby(e,dt);return true}
  if(e.huntFreight){
    const s=p.mission.hunt;
    if(s.phase==='trail'){
      if(reachPatrol()&&e.huntRole==='freight1')steerPatrol(e,V.add(huntDrop(),[53,35,0]),84,dt);
      if(e.huntRole==='freight0')s.atDrop=steerPatrol(e,V.add(huntDrop(),[0,35,0]),82,dt);
      return true;
    }
    if(s.phase!=='screen'||s.time>9){
      const side=e.huntRole==='freight0'?1:-1;
      steerPatrol(e,V.add(huntDrop(),[side*2800,250,-2400]),28,dt);
    }
    return true;
  }
  if(e.huntNavy&&!huntSupportTarget(e)){
    const freight=huntShip(e.huntRole==='navy0'?'freight0':'freight1');
    if(freight)steerPatrol(e,V.add(freight.pos,[65,43,-55]),120,dt);
    return true;
  }
  return false;
}

function updateHunt(dt){
  const s=p.mission.hunt;s.time+=dt;
  if(brasswaterPatrol()&&updateBrasswater(s,dt))return;
  if(s.phase==='signal'){
    if(!s.waited&&(reachPatrol()?dist(flight.pos,watchPort().pos)>=5000:s.time>=7)){s.waited=true;huntCall('wait')}
    const fix=obj();if(s.time<15||dist(flight.pos,reachPatrol()&&fix?fix.pos:trackerFix())>650)return;
    if(fix?.huntFix)fix.dead=true;
    s.phase='trail';s.time=0;
    const tagged=cargoTransfer();focusId=objectiveId=tagged.id;
    huntCall('signal');save();return;
  }
  if(s.phase==='trail'){
    if(!s.atDrop||dist(flight.pos,huntDrop())>900)return;
    s.phase='screen';s.time=0;
    const guard=assembleDrop()||huntShip('freight0');focusId=objectiveId=guard.id;
    huntCall('strike');save();return;
  }
  if(s.phase==='reacquire'){
    const ashby=huntShip('ashby');
    if(dist(ashby.pos,flight.pos)<550){s.phase='chase';huntCall('tag');save()}
    return;
  }
  if(s.phase!=='screen')return;
  if(s.time>=16&&!s.navy){s.navy=true;bringHuntSupport();huntCall('relief');save()}
  const survivors=world.filter(e=>e.huntRole?.startsWith('guard')&&!e.dead);
  if(!s.navy||s.time<28||survivors.length>2)return;
  s.phase='chase';s.leg=0;s.chaseTime=0;
  const ashby=launchAshby();focusId=objectiveId=ashby.id;flight.auto=null;
  huntCall('tag');save();
}

function retryTaggedFreight(e){
  const s=p.mission?.hunt;
  if(e.huntRole!=='freight0'||s?.phase!=='trail')return false;
  s.phase='signal';s.time=0;s.atDrop=false;s.waited=false;
  delete s.ships.freight0;
  flight.auto=null;bolts=bolts.filter(b=>b.who!=='player'&&b.victim!==e.id);
  buildStage(false);save();notify('Tracking transmitter lost · return to the cargo fix');return true;
}

function huntLoss(e){
  if(!e.huntRole)return false;
  if(reachWingAtStation()&&e.huntFoe){const down=p.mission.hunt.down;if(!down.includes(e.huntRole))down.push(e.huntRole);save();return true}
  if(step()?.kind!=='hunt'&&!recoveringAshby())return false;
  const m=p.mission,s=m.hunt;
  if(!s.down.includes(e.huntRole))s.down.push(e.huntRole);
  if(e.huntRole==='ashby'){
    if(surveyedPursuit()){ashbyEjection(e);return true}
    m.casePod=e.pos.slice();huntCall('ejected');
    // The border wing has the transfer site; the surviving ships keep flying.
    for(const ship of world.filter(q=>q.huntRole&&!q.dead)){
      if(ship.huntNavy)ship.faction='Liberty Navy';else if(ship.huntFoe)ship.faction='Liberty Rogues';
      ship.mission=false;delete ship.huntRole;delete ship.huntFoe;delete ship.huntNavy;delete ship.huntFreight;
      ship.routeDestination=world.find(q=>q.name==='Pueblo Station').id;
    }
    delete m.hunt;progressStage();return true;
  }
  if(s.phase==='screen'&&e.id===objectiveId){
    const next=nearest(world.filter(q=>q.huntFoe&&!q.dead));
    objectiveId=next?.id||huntShip('freight0')?.id||huntShip('navy0')?.id;
    if(focusId===e.id)focusId=objectiveId;
  }
  save();return true;
}

function huntHint(){
  const phase=p.mission.hunt?.phase;
  if(brasswaterPatrol()&&phase==='screen'){
    const count=fieldGuards().length;return count+' picket'+(count===1?'':'s')+' remaining · protect the freighters';
  }
  return {signal:'Follow the cargo tag into the Silverton field',trail:'Shadow the tagged freighter to its buyer · F4 holds formation',screen:'Engage the fighter screen · leave the freighters for the border watch',
    chase:'Pursue Ashby at cruise speed · a disruptor can stop his drive',reacquire:'Approach Ashby’s last tracker fix to retry the escape',
    duel:'Disable Ashby’s ship and recover the live pod'}[phase];
}
