'use strict';

// Patrol leaders on the other search sectors report over the radio. Ward
// and Linden wing fly the local sector alongside the player.
const patrolRadio={
  beacon:['Cinder 19','There’s a blue lamp on the belly, just forward of the fire. I’ve got a prisoner at the switch. He’s flashing it for you.'],
  break:['Ward','I see the lamp. Linden, take the far side. Rook, break formation. Cover those stern doors.'],
  crossing:['Kestrel Four','I see you coming. Watch the broken tower on your left. I’m crossing your bow. The ships behind me aren’t mine.'],
  clear:['Slate Lead','The east cut is empty. Just two miners with their drills out. Do you want us back?'],
  sectors:['Ward','Keep going, Slate. Kestrel has the cloud, Kiln has the far side of Foundry. Linden, take the near side with Rook and me.'],
  prisoner:['Cinder 19','Patrol, can you hear me? Our stern doors are buckling. I have the watch and thirty prisoners breathing through the same mask line.'],
  bulkhead:['Cinder 19','Patrol, the aft bulkhead just went. We’ve shut the next one by hand. We’re losing room back here.'],
  bridgeAir:['Cinder 19','Rook, the air line on the bridge is gone. I’ve got thirty people on the bottles. How much longer?'],
  report:['Cinder 19','We got everyone out of the stern. You see that row of dark windows? There’s no air behind them.'],
  repairs:['Cinder 19','Foundry has a tender on the way. Their fitter wants us dead still until she clamps on.'],
  guard:['Ward','Linden, stay with the transport. Rook, take the next sweep. I’ll watch your tail.'],
  debris:['Ward','The pirates wanted that prison ship badly. A fighter can’t carry that many prisoners. They must have a place to put them close by.'],
  listen:['Elias Rook','Hold on. There’s somebody keying a transmitter. Three short taps, then nothing.'],
  wing:['Kestrel Four','Lead went into the cloud first. I saw her running lights wink out. Two and Three turned back for her and I lost them both on scope.'],
  coordinates:['Ward','Can you give me a bearing from the last good return? We can send another wing.'],
  recorder:['Kestrel Four','I’ve still got the recorder. Take the fix straight off it. I don’t trust myself to read those numbers twice.'],
  farewell:['Elias Rook','We have it, Four. Linden’s on the near side if you need somebody to talk you down.'],
  acknowledge:['Linden Lead','Understood. Cinder, we’re on your port side. Give the deck crew a wave so they know it’s us.']
};
const patrolFighters=[
  ['ward','Ellis Ward · Gamma Six',6],['linden','Linden Lead',5],['lindenTwo','Linden Two',5]
];

// Offsets in seconds from clearance to return. A fast pilot can hear the
// rest on the pad. The same cursor tracks both the radio and landed exchange.
const homewardCalls=[
  [8,'Ward','I owe you a drink. When I told you to lead the sweep, you went quiet. Then you heard that girl tapping on her transmitter. I never heard a thing.'],
  [19,'Elias Rook','My first boat had a dead microphone. My sister worked the dock. Three taps on the switch and she’d open our berth.'],
  [29,'Ward','Hang on. Somebody wants me on a private channel.'],
  [37,'Ward','Change of plan. They want the recorder at Waystation Nine. I’m breaking right. You can make Foundry from here.','divert'],
  [47,'Ward','Look at your account. The balance just cleared. Buy yourself a clean shirt before you take Kade for that drink.','transfer'],
  [57,'Kade','Rook? Kestrel’s in medical. She asked me to tell you her name. It’s Lena. The others had names too. She’ll give them to me when she’s ready.'],
  [69,'Elias Rook','What happens to the recorder?'],
  [75,'Kade','Ward’s bringing it to me. That depot was full of stolen freight, and I want to know who told them which ships to rob. Keep the ship. Take some work. I’ll call you.'],
  [85,'Kade','Ward says you kept your head. Pittsburgh control has your clearance.']
];

function payPatrolBalance(){
  const m=p.mission;
  if(m.balancePaid)return;
  m.balancePaid=currentDef().reward-(m.advancePaid||0);
  p.credits+=m.balancePaid;
  log('Patrol balance received · '+num(m.balancePaid)+' cr');
  sound('reward');notify('Patrol payment · '+num(m.balancePaid)+' credits',4500);
}

// For a voiced call, defer the cursor until the audio channel actually
// finishes. A clearance can replace the live radio at any point, including
// during docking. On reload the saved cursor still points at that sentence.
function finishPatrolReturn(){
 const s=p?.mission?.patrol;
 if(!s||radio?.patrolReturn==null||AudioDeck.isSpeaking())return;
 if((s.homeHeard||0)===radio.patrolReturn)s.homeHeard=radio.patrolReturn+1;
 delete radio.patrolReturn;
 save();
}
function tickReturnFlight(dt){
  const s=p.mission.patrol;
  s.homeTime=(s.homeTime||0)+dt;
  wreckPatrolOrders(s);
  const route=s.wardReturn;
  if(route?.arriving&&!s.wardArrived){
    const ward=patrolActor('ward');
    if(ward?.npcPort?.phase==='docked'){
      delete ward.patrolRole;ward.mission=false;s.wardArrived=true;
      delete route.ride;delete route.berth;save();
    }
  }
  finishPatrolReturn();
  const i=s.homeHeard||0,call=homewardCalls[i];
  if(!call)return;
  if(route&&route.debriefAt==null){
    const port=laneRoutePort('Pittsburgh');
    if(s.homeTime<3||!port||dist(flight.pos,port.pos)>24000)return;
    route.debriefAt=Math.max(homewardCalls[0][0],s.homeTime);
  }
  const delay=route?route.debriefAt-homewardCalls[0][0]:0;
  if(s.homeTime<call[0]+delay)return;
  if(radio?.patrolReturn===i||radio?.priority>0&&radio.time>0)return;
  say(call[2],call[1]);
  if(radio?.line!==call[2])return;
  if(AudioDeck.isSpeaking())radio.patrolReturn=i;
  else s.homeHeard=i+1;
  if(call[3]==='divert'&&!s.wardDiverted){
    s.wardDiverted=true;
    if(route)route.leg=foundryRings().filter(e=>e.laneForward).at(-1)?.laneLeg??-1;
    const ward=patrolActor('ward'),port=obj();
    if(ward&&port){
      if(flight.auto===ward.id&&flight.autoMode==='formation')maneuver('goto',port);
      if(focusId===ward.id)focusId=port.id;
    }
  }
  if(call[3]==='transfer')payPatrolBalance();
  save();
}

// Retail M01b GotoVec fixes relative to the wreck at [57147,0,-52081].
const depotGuardRoles=['slate0','slate1','kiln0','kiln1','slate2'];
const depotGuardCourses={
 clockwise:[[343,-100,861],[-1772,-100,606],[-1782,-100,-1254],[268,-100,-1339],[343,-100,861]],
 counterclockwise:[[663,100,-279],[-802,150,-1914],[-2422,120,-289],[-802,100,1221],[663,150,-279]]
};
function wreckPatrolOrders(state){
 const watch=state.wreckPatrol,time=state.homeTime||0;
 if(!watch)return;
 if(time>=3&&!watch.slate){
  const lead=['slate0','slate1','slate2'].find(role=>patrolActor(role));
  watch.slate={lead:lead||null,course:'clockwise',leg:0,order:0};
 }
 if(time>=8&&!watch.kiln)watch.kiln={lead:patrolActor('kiln0')?'kiln0':null,course:'clockwise',leg:0,order:0};
 for(const [wing,start,originalLead,course] of [['slate',3,'slate0','clockwise'],['kiln',8,'kiln0','counterclockwise']]){
  const patrol=watch[wing],cycle=Math.floor((time-start)/30);
  if(!patrol||patrol.lead!==originalLead||!patrolActor(originalLead)||cycle<=patrol.order)continue;
  patrol.order=cycle;patrol.course=course;patrol.leg=0;
 }
}
function flyWreckPatrol(e,state,dt){
 const kiln=e.wreckGuard===2||e.wreckGuard===3,patrol=state.wreckPatrol[kiln?'kiln':'slate'];
 const lead=patrol?.lead&&patrolActor(patrol.lead);
 if(!lead){e.cruise=false;e.vel=[0,0,0];return}
 if(e!==lead){
  const members=(kiln?['kiln0','kiln1']:['slate0','slate1','slate2']).filter(role=>patrolActor(role));
  const place=members.indexOf(e.patrolRole);
  followWingSlot(e,dt,place===1?[-45,0,14]:[45,0,14],lead);return;
 }
 const course=depotGuardCourses[patrol.course];
 while(patrol.leg<course.length&&dist(e.pos,V.add(state.wreckWatch,course[patrol.leg]))<=600)patrol.leg++;
 if(patrol.leg>=course.length){e.cruise=false;e.vel=[0,0,0];return}
 depotCourse(e,V.add(state.wreckWatch,course[patrol.leg]),npcFlightHull(e).speed,dt);
}
function homewardLogEntry(){
  const heard=p.homewardRecorded?homewardCalls.length:p.mission?.patrol?.homeHeard;
  if(!heard)return '';
  return '<details class="section"><summary>Foundry · Return transmissions</summary>'+
    homewardCalls.slice(0,heard).map(([,speaker,line])=>'<p><b>'+esc(speaker)+'</b> '+esc(line)+'</p>').join('')+'</details>';
}

function patrolCall(key,priority=0){
  const [speaker,line]=patrolRadio[key];say(line,speaker,priority);
}

function patrolPoint(offset){
  return V.add(world.find(e=>e.name==='Pittsburgh').pos,offset);
}

function patrolStart(){
  const port=world.find(e=>e.name==='Pittsburgh');
  return V.add(port.pos,V.mul(V.unit([1,.38,-.45]),port.r+250));
}

function patrolActor(role){return world.find(e=>e.patrolRole===role&&!e.dead)}

function savePatrol(){
  const state=p.mission?.patrol;
  if(!state||p.mission.system!==p.system)return;
  for(const e of world){
    if(e.dead)continue;
    if(e.rescue&&p.mission.intercept)p.mission.intercept.craft=combatShipSnapshot(e);
    if(e.rescueAttacker&&p.mission.rescueContacts){
      p.mission.rescueContacts[e.rescueSlot]=p.mission.intercept?combatShipSnapshot(e):{pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,
        roll:e.roll,health:e.health,shield:e.shield,pass:e.pass,fire:e.fire};
    }
    if(!e.patrolRole)continue;
    state.ships[e.patrolRole]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,health:e.health,shield:e.shield};
    if(e.patrolRole==='ward'&&state.wardReturn){
      state.wardReturn.ride=e.npcLane?{...e.npcLane,entry:undefined,exit:undefined}:null;
      state.wardReturn.berth=e.npcPort?{...e.npcPort,port:undefined}:null;
    }
    if(e.wreckGuard!=null){
      state.ships[e.patrolRole]=combatShipSnapshot(e);
      if(e.depotTube)state.ships[e.patrolRole].torpedoStock=e.torpedoStock;
    }
    if(e.aggressed)state.ships[e.patrolRole].aggressed=true;
    if(e.retaliating)state.ships[e.patrolRole].retaliating=true;
  }
}

function patrolShip(role,name,model,pos,extra={}){
  const live=patrolActor(role);if(live)return live;
  const snapshot=p.mission.patrol.ships[role];
  if(snapshot?.lost)return null;
  return add('traffic',name,pos,{mission:true,patrolRole:role,model,r:7,scale:3,health:120,maxHealth:120,shield:40,fire:1,gunIndex:0,...extra,...snapshot});
}

function buildPatrol(stage){
  const mission=p.mission;
  const state=mission.patrol??={ships:{},sweepTime:0,reportTime:0,outerSweep:stage.kind==='sweep'||!!stage.prison&&mission.foundryRevision>=5};
  // Old saves beyond the prison battle already earned the transport's rescue.
  if(mission.relievedCinder){
    const prison=allStory()[0].steps.find(s=>s.prison);
    state.transport={pos:patrolAnchor(prison),health:prison.health};
    state.repairCalled=true;state.serviced=true;state.repairTime=18;
    delete mission.relievedCinder;
  }
  const start=patrolStart();
  if(stage.homeward&&state.wreckPatrol){
    for(const [slot,role] of depotGuardRoles.entries()){
      const snapshot=state.ships[role];if(!snapshot||snapshot.lost)continue;
      const [name,model]=depotPatrols[slot];
      patrolShip(role,name,model,state.wreckWatch,{...depotSupportFit(slot),wreckGuard:slot});
    }
  }else if(stage.homeward&&state.wreckWatch){
    for(const [i,[name,model]] of depotPatrols.slice(2).entries()){
      if(state.ships['kiln'+i])patrolShip('kiln'+i,name,model,state.wreckWatch,{vesselClass:'Torpedo flight',maxHealth:140,scale:3.6,r:9});
    }
  }
  if(stage.kind==='statement'&&state.survivor){
    const spec=allStory()[0].steps.find(s=>s.survivor);
    patrolShip('kestrel',spec.targetName,spec.model,state.survivor.pos.slice(),{
      kind:'escort',vesselClass:'Search patrol',health:state.survivor.health,maxHealth:spec.health,r:spec.radius,scale:spec.scale
    });
  }
  for(const [i,[role,name,model]] of patrolFighters.entries()){
    if(role==='ward'&&state.wardArrived)continue;
    const pos=V.add(start,[i*52,12*i,-45*i]);
    const e=patrolShip(role,name,model,pos,{vesselClass:'Search patrol'});
    const route=state.wardReturn;
    if(role==='ward'&&e&&route?.ride&&!e.npcLane){
      const exit=escortRing(['Fort Bush → Pittsburgh',route.leg,true]);
      if(exit)e.npcLane={...route.ride,entry:exit.mate,exit:exit.id};
    }
    if(role==='ward'&&e&&route?.berth&&!e.npcPort){
      const port=laneRoutePort(route.arriving?'Newark Station':'Fort Bush');
      e.npcPort={...route.berth,port:port.id,ticket:++portQueueTicket};
      e.docked=['docked','launchqueue'].includes(e.npcPort.phase);
    }
  }
  if(state.transport){
    const spec=allStory()[0].steps.find(s=>s.prison);
    const liner=patrolShip('cinder',spec.targetName,spec.model,state.transport.pos.slice(),{
      kind:'escort',vesselClass:'Prison transport',prisonTransport:true,awaitingRepair:true,r:spec.radius,scale:rescueScale(spec),maxHealth:state.transport.maxHealth??spec.health,health:state.transport.health
    });
    if(mission.foundryRevision>=5)fitCinderBatteries(liner);
    if(state.repairCalled)sendPatrolTender();
  }
  if(state.checkpointStep!==p.mission.step){
    savePatrol();
    state.checkpointStep=p.mission.step;
    state.checkpoint=JSON.parse(JSON.stringify(state.ships));
  }
  if(stage.kind==='search')return add('waypoint','Broken towers · patrol sweep',patrolAnchor(stage),{mission:true,r:12,patrolFix:true});
  if(stage.kind==='statement')return patrolActor('kestrel');
  if(stage.kind==='sweep')return patrolActor('ward');
  if(stage.kind==='relief')return patrolActor('cinder')||patrolActor('ward');
}

function sendPatrolTender(){
  return patrolShip('tender','Foundry repair tender',32,patrolStart(),{vesselClass:'Repair tender',r:10,scale:3.8,health:145,maxHealth:145});
}

function steerPatrol(e,point,speed,dt){
  const delta=V.sub(point,e.pos),distance=V.len(delta);
  if(distance<.1){e.vel=[0,0,0];return true}
  if(dt<=0)return false;
  const axis=V.mul(delta,1/distance),travel=Math.min(distance,speed*dt);
  e.vel=V.mul(axis,travel/dt);e.pos=V.add(e.pos,V.mul(axis,travel));
  e.yaw+=normAngle(Math.atan2(axis[0],axis[2])-e.yaw)*Math.min(1,dt*3);
  e.pitch+=(Math.asin(clamp(axis[1],-1,1))-e.pitch)*Math.min(1,dt*3);
  return distance<=travel;
}

function flyWardReturnLane(e,route,dt){
  if(!(route?.leg>=0))return false;
  const exit=escortRing(['Fort Bush → Pittsburgh',route.leg,true]),entry=getE(exit?.mate);
  if(!entry||!exit){route.leg=-1;return false}
  if(route.coupled){
    // A disabled relay ejects traffic short of its exit. Fly the remainder.
    const end=V.add(exit.pos,V.mul(V.unit(V.sub(exit.pos,entry.pos)),70));
    if(dist(e.pos,end)<=5||depotCourse(e,end,330,dt)){
      route.leg--;delete route.coupled;
    }
  }else if(depotCourse(e,entry.pos,330,dt)){
    route.coupled=startNpcLane(e,entry,exit);
  }
  return true;
}

function movePatrolActor(e,dt){
  const state=p.mission.patrol,st=step(),ward=patrolActor('ward'),craft=patrolActor('cinder');
  if(e.patrolRole==='cinder'||e.patrolRole==='kestrel')return;
  if(st.homeward&&state.wreckPatrol&&e.wreckGuard!=null){flyWreckPatrol(e,state,dt);return}
  if(st.homeward&&state.wreckWatch&&e.patrolRole.startsWith('kiln')){
    const angle=(state.homeTime||0)*.062+(e.patrolRole==='kiln0'?0:Math.PI);
    steerPatrol(e,V.add(state.wreckWatch,[380*Math.cos(angle),150,380*Math.sin(angle)]),85,dt);
    return;
  }
  if(st.homeward&&e===ward){
    if(state.wardDiverted&&flyWardReturnLane(e,state.wardReturn,dt))return;
    const stopover=state.wardDiverted&&state.wardReturn&&!state.wardReturn.fortVisit;
    const port=laneRoutePort(stopover?'Fort Bush':state.wardDiverted?'Newark Station':'Pittsburgh');
    const approach=V.add(port.pos,V.mul(V.unit(V.sub(e.pos,port.pos)),port.r+110));
    const arrived=state.wreckWatch?depotCourse(e,approach,330,dt):steerPatrol(e,approach,state.wardDiverted?150:45,dt);
    if(arrived&&state.wardDiverted&&state.wardReturn){
      if(queueNpcBerth(e,port,true)){
        if(stopover)state.wardReturn.fortVisit=true;
        else state.wardReturn.arriving=true;
      }
    }else if(arrived&&state.wardDiverted){
      e.mission=false;
      if(startNpcPortVisit(e,port)){
        delete e.patrolRole;state.wardArrived=true;save();
      }else e.mission=true;
    }
    return;
  }
  if(e.patrolRole==='tender'){
    if(!craft)return;
    const seam=prisonBreachPoint(craft,V.basis(craft.yaw,craft.pitch));
    const berth=V.add(seam,[e.scale*2.55,1,0]);
    const gap=dist(e.pos,berth);
    if(state.outerSweep&&gap>320){depotCourse(e,berth,360,dt);return}
    e.cruise=false;
    if(steerPatrol(e,berth,Math.min(58,2+gap*.75),dt)){
      const heading=normAngle(-Math.PI/2-e.yaw);
      e.yaw+=heading*Math.min(1,dt*2);e.pitch*=Math.exp(-2*dt);
      if(Math.abs(heading)>.10)return;
      craft.health=Math.min(craft.maxHealth,craft.health+dt*2);
      state.repairTime=Math.min(18,(state.repairTime||0)+dt);
      state.serviced=state.repairTime>=18;
    }
    return;
  }
  if(st.kind==='sweep'){
    if(e===ward){
      if(state.met)steerPatrol(e,patrolPoint([1730,640,690]),52,dt);
    }else if(ward)steerPatrol(e,V.add(ward.pos,e.patrolRole==='linden'?[62,16,-72]:[-68,23,-96]),92,dt);
    return;
  }
  if(craft&&e!==ward){
    const side=e.patrolRole==='linden'?1:-1;
    if(state.outerSweep){
      const angle=(state.guardTime||0)*.12+(side>0?0:Math.PI);
      depotCourse(e,V.add(craft.pos,[142*Math.cos(angle),36+12*Math.sin(angle),112*Math.sin(angle)]),300,dt);
    }else steerPatrol(e,V.add(craft.pos,[side*100,28,side*60]),110,dt);
  }else if(st.prison){
    const target=world.find(q=>q.rescue);
    if(target){
      if(state.outerSweep&&e!==ward&&ward&&dist(ward.pos,target.pos)>950){
        followWingSlot(e,dt,e.patrolRole==='linden'?[62,16,-72]:[-68,23,-96],ward);e.cruise=ward.cruise;return;
      }
      const point=V.add(target.pos,e===ward?[-110,35,-100]:e.patrolRole==='linden'?[80,20,90]:[-90,-30,60]);
      if(state.outerSweep)depotCourse(e,point,patrolCruiseSpeed,dt);else steerPatrol(e,point,105,dt);
    }
  }else if(st.kind==='relief'&&craft){
    steerPatrol(e,V.add(craft.pos,[-120,32,-70]),90,dt);
  }else if(e===ward){
    if((state.outerSweep||p.mission.assault?.rally)&&dist(e.pos,flight.pos)>470){
      depotCourse(e,mountToWorld([-65,0,-75],flight.pos,flight.direction,1),Math.max(320,flight.speed+55),dt);return;
    }
    followWingSlot(e,dt);
  }
}

function updatePatrol(stage,dt){
  const s=p.mission.patrol;
  if(s.outerSweep&&s.transport)s.guardTime=(s.guardTime||0)+dt;
  if(stage.homeward)tickReturnFlight(dt);
  else if(stage.kind==='sweep'){
    const ward=patrolActor('ward');if(!ward)return;
    const distance=dist(ward.pos,flight.pos);
    if(!s.met){if(distance>260)return;s.met=true;save()}
    const before=s.sweepTime;
    s.sweepTime+=dt;
    if(before<5&&s.sweepTime>=5)patrolCall('clear');
    if(before<13&&s.sweepTime>=13)patrolCall('sectors');
    if(before<36&&s.sweepTime>=36)patrolCall('prisoner');
    if(s.sweepTime>=45&&distance<650){
      const following=s.outerSweep&&flight.autoMode==='formation'&&getE(flight.auto)?.patrolRole;
      progressStage();
      if(following&&patrolActor(following)){maneuver('formation',patrolActor(following));save()}
    }
  }else if(stage.kind==='search'){
    const fix=obj();if(!fix)return;
    const before=s.searchTime||0;s.searchTime=before+dt;
    if(before<9&&s.searchTime>=9)patrolCall('debris');
    if(dist(flight.pos,fix.pos)<440)s.swept=true;
    const inRadioRange=s.outerSweep?dist(flight.pos,fix.pos)<4800:s.swept;
    if(inRadioRange&&s.searchTime>=(s.outerSweep?12:25)&&!s.heard){s.heard=true;s.heardAt=s.searchTime;patrolCall('listen');save()}
    if(s.heard&&s.searchTime-s.heardAt>=7){
      const following=s.outerSweep&&flight.auto===fix.id&&flight.autoMode==='goto';
      progressStage();
      if(following&&obj()?.rescue)maneuver('goto',obj());
    }
  }else if(stage.kind==='statement'){
    const pilot=patrolActor('kestrel');if(!pilot||dist(flight.pos,pilot.pos)>900)return;
    const before=s.statementTime||0;s.statementTime=before+dt;
    if(before<6&&s.statementTime>=6)patrolCall('wing');
    if(before<16&&s.statementTime>=16)patrolCall('coordinates');
    if(before<23&&s.statementTime>=23)patrolCall('recorder');
    if(before<32&&s.statementTime>=32)patrolCall('farewell');
    if(s.statementTime>=40){
      delete pilot.patrolRole;
      releasePatrolShip(pilot,stage);
      progressStage();
    }
  }else if(stage.kind==='relief'){
    const craft=patrolActor('cinder');if(!craft||dist(craft.pos,flight.pos)>900)return;
    const before=s.reportTime;s.reportTime+=dt;
    if(before<6&&s.reportTime>=6)patrolCall('report');
    if(before<15&&s.reportTime>=15){s.repairCalled=true;sendPatrolTender();patrolCall('repairs');save()}
    if(before<23&&s.reportTime>=23)patrolCall('guard');
    if(before<31&&s.reportTime>=31)patrolCall('acknowledge');
    if(s.reportTime>=39)progressStage();
  }
}

function returnToPrisonGuard(e){
  if(!p.mission?.patrol?.outerSweep||!['linden','lindenTwo'].includes(e.patrolRole))return false;
  const craft=patrolActor('cinder');if(!craft)return false;
  // A pursuit ends at the guard perimeter even if the pilot hit a friendly.
  return dist(e.pos,craft.pos)>780||isHostile(e)&&dist(flight.pos,craft.pos)>650;
}
function patrolOpponent(e){
  if(e.patrolRole==='tender'||e.patrolRole==='cinder')return null;
  // An escort on guard stays close enough to protect the transport.
  const center=e.patrolRole!=='ward'&&patrolActor('cinder');
  return world.filter(q=>q.kind==='enemy'&&isHostile(q)&&dist(e.pos,q.pos)<720&&
    (!center||dist(center.pos,q.pos)<650)).sort((a,b)=>dist(e.pos,a.pos)-dist(e.pos,b.pos))[0];
}

function patrolLoss(e){
  const s=p.mission.patrol;
  if(e.patrolRole!=='ward'&&e.patrolRole!=='kestrel'&&!(e.patrolRole==='cinder'&&step().kind==='relief')){
    s.ships[e.patrolRole]={lost:true};save();return;
  }
  restartPatrol(e.name+' lost');
}

function restartPatrol(reason){
  const s=p.mission.patrol,interceptCheckpoint=p.mission.intercept?.checkpoint;
  const expired=new Set(world.filter(q=>q.mission).map(q=>q.id));
  bolts=bolts.filter(b=>!expired.has(b.source)&&!expired.has(b.victim));
  for(const actor of world)if(actor.mission)actor.dead=true;
  s.ships=JSON.parse(JSON.stringify(s.checkpoint));
  if(step().kind==='sweep'){s.met=false;s.sweepTime=0}
  if(step().kind==='statement')s.statementTime=0;
  if(step().kind==='relief'){s.reportTime=0;s.repairCalled=false;s.serviced=false;s.repairTime=0}
  if(step().kind==='rescue'){p.mission.n=0;delete p.mission.intercept;delete p.mission.rescueContacts;delete p.mission.rescueEngaged;delete p.mission.rescueHull;delete p.mission.rescueDistance}
  if(interceptCheckpoint)retryPatrolIntercept(p.mission,interceptCheckpoint);
  flight.auto=null;buildStage(false);
  notify(reason+' · patrol checkpoint restored');save();
}

// Cold vapor streams from the split aft plating until the tender seals it.
// Its particles and the tender's cutting arc share the ship's world axes.
function prisonBreachPoint(craft,basis){
  return mountToWorld(Landmarks.prisonTransport().vents[0].mouth,craft.pos,basis,craft.scale);
}

function drawCinderSmoke(r,craft,basis,elapsed,open){
  for(const [k,vent] of Landmarks.prisonTransport().vents.entries()){
    const time=elapsed-vent.delay;
    if(time<=0)continue;
    const mouth=mountToWorld(vent.mouth,craft.pos,basis,craft.scale),lifetime=4.2;
    const last=Math.floor(time*vent.rate),axis=worldWeaponAxis(vent.axis,basis);
    for(let i=last;i>=0;i--){
      const age=(time-i/vent.rate)/lifetime;
      if(age>=1)break;
      const seed=i*2.39996+k*4.1,spread=age*age*craft.scale*vent.strength;
      const width=craft.scale*vent.strength*(.24+3.1*age);
      const length=craft.scale*(age*4.9+age*age*.7)*vent.strength;
      const eddy=V.add(V.mul(basis[1],Math.cos(seed+age*3)*spread*.48),V.mul(basis[2],Math.sin(seed+age*4)*spread*.83));
      const point=V.add(mouth,V.add(V.mul(axis,length),eddy));
      const opacity=open*.72*(1-age)**1.35*Math.min(1,age*19);
      if(opacity>.001)r.card('vent-smoke/'+((i+k)%3),point,width,seed+age*.6,i%2?1:-1,opacity);
    }
  }
}

function drawPrisonBreach(r,craft,basis,time){
  const state=p.mission?.patrol;
  if(state?.outerSweep&&p.mission.intercept?.lamp&&step()?.prison){
    const pulse=time%2.8;
    if(pulse<.23||pulse>.44&&pulse<.67)r.glow(mountToWorld([0,-.74,-1.46],craft.pos,basis,craft.scale),'#79cfff',craft.scale*.9);
  }
  if(state?.serviced)return;
  const seam=prisonBreachPoint(craft,basis);
  const open=1-(state?.repairTime||0)/18;
  r.glow(seam,[1,.32,.075],craft.scale*(.7+.14*Math.sin(time*7))*open);
  if(craft.prisonBatteries){
    const elapsed=craft.awaitingRepair?(state.transport?.ventAge??10)+(state.guardTime||0):p.mission.intercept?.age||0;
    drawCinderSmoke(r,craft,basis,elapsed,open);
  }else for(let i=0;i<72;i++){
    const age=(i/72+time*.26)%1,spread=age*age,phase=i*2.399;
    const length=age*craft.scale*5.8,swirl=time*.63-age*4.8;
    const rise=length*(.40+.12*Math.sin(swirl))+craft.scale*spread*.56*Math.cos(phase);
    const aft=length*(-.40+.11*Math.cos(swirl))+craft.scale*(spread*.64*Math.sin(phase)+(i%2-.5)*.14);
    const point=V.add(seam,V.add(V.mul(basis[0],length*.62),V.add(V.mul(basis[1],rise),V.mul(basis[2],aft))));
    const light=.105*(1-age)**1.8*Math.min(1,age*36)*open;
    r.glow(point,[light*.74,light*.89,light],craft.scale*(.54+age*2.18+spread*.55));
  }
  if(!state?.repairTime)return;
  const tender=patrolActor('tender');
  if(!tender||dist(craft.pos,tender.pos)>48)return;
  const tip=V.add(tender.pos,V.mul(V.basis(tender.yaw,tender.pitch)[2],tender.scale*2.1));
  const weld=V.add(seam,V.mul(basis[2],Math.sin(time)*craft.scale*.35));
  r.beam(tip,weld,'#99e3ff',.14);r.glow(weld,'#d7fcff',2.1+Math.sin(time*8)*.55);
}

function rescueRaiderTarget(e,escort){
  if(p.mission?.intercept){
    // One pilot stays on the original target. The wing leader tackles Ward
    // and the other escorts draw the approaching patrol into dogfights.
    if(e.rescueSlot===0||step().prison&&e.rescueSlot===4)return escort;
    const wing=patrolActor(e.rescueSlot===1?'ward':e.rescueSlot===2?'linden':'lindenTwo');
    return wing&&dist(e.pos,wing.pos)<1500?wing:null;
  }
  if(e.rescueSlot%3===0)return escort;
  const ward=patrolActor('ward');
  if(e.rescueSlot%3===2&&ward&&dist(e.pos,ward.pos)<850)return ward;
  return dist(e.pos,flight.pos)<1000?null:escort;
}

// Each pass carries the fighter clear of the ship it is attacking. The next
// turn starts in open space instead of bunching every raider on the transport.
function flyCombatPass(e,destination,dt,slot){
  const gap=dist(e.pos,destination);
  if(!e.pass&&gap<115){
    const basis=V.basis(e.yaw,e.pitch),side=slot%2?1:-1;
    e.pass=V.add(e.pos,V.add(V.mul(basis[2],320),V.add(V.mul(basis[0],side*220),[0,side*80,0])));
  }
  if(e.pass&&dist(e.pos,e.pass)<55)e.pass=null;
  // Pilots pursuing the same contact need separate lines of approach.
  // Preserve the side of the wing slot and aim weapons at the actual
  // target. Trying to fly both noses to the same point stacks the hulls.
  let course=e.pass||destination;
  if(!e.pass&&e.saffronPatrol&&e.patrolPlace>0){
   const leader=flightActors().find(q=>q.saffronPatrol===e.saffronPatrol&&q.patrolGroup===e.patrolGroup&&!q.patrolPlace&&!q.dead);
   if(leader){
    const side=e.patrolPlace%2?-1:1,rank=Math.ceil(e.patrolPlace/2);
    const spacing=Math.max(38,vesselReach(leader)+vesselReach(e)+15)*rank;
    course=mountToWorld([side*spacing,-side*spacing*.5,0],destination,V.basis(leader.yaw,leader.pitch),1);
   }
  }
  const delta=V.sub(course,e.pos),model=npcFlightHull(e);
  const turn=model.turn*dt;
  e.yaw+=clamp(normAngle(Math.atan2(delta[0],delta[2])-e.yaw),-turn,turn);
  e.pitch+=clamp(Math.atan2(delta[1],Math.hypot(delta[0],delta[2]))-e.pitch,-turn,turn);
  const speed=(e.pass?1.48:gap>420?1.18:.9)*model.speed*(e.slow?.25:1);
  e.roll+=(clamp(normAngle(Math.atan2(delta[0],delta[2])-e.yaw),-.65,.65)-e.roll)*Math.min(1,dt*3);
  const previous=e.vel;
  e.vel=V.mul(V.basis(e.yaw,e.pitch)[2],speed);e.pos=V.add(e.pos,V.mul(e.vel,dt));
  if(e.id===focusId&&leadsTurns(e)&&e.kind==='enemy'&&(!e.mission||e.bountyLeg!=null))observeFighterTurn(e,previous,dt);
}
