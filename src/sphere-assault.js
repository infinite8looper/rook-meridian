'use strict';
const sphereLossSeconds={lostAmberLead:3.52,lostAmberTwo:3.6,lostKilnLead:2.8,lostKilnTwo:3.6,lostLanternLead:3.52,lostLanternTwo:3.28};
const sphereTalk={
 lostAmberLead:['Nami Kade','Amber Lead, do you copy? I have your last position.'],
 lostAmberTwo:['Nami Kade','Amber Two is off my board. Ward, I have the last position. Keep flying.'],
 lostKilnLead:['Nami Kade','Kiln Lead just broke up. Give the wreckage room.'],
 lostKilnTwo:['Nami Kade','I lost Kiln Two in that flash. I’m logging his last fix.'],
 lostLanternLead:['Nami Kade','There goes Lantern Lead. Rescue channel is open if anyone got out.'],
 lostLanternTwo:['Nami Kade','Lantern Two is off the scope. Keep that channel clear a moment.'],
 innerRoof:['Ellis Ward','There are streets above us. I turned over to check. There are streets on the other side too.'],
 innerLight:['Nami Kade','I see a green light straight ahead. That is a sun, Ellis. There is a shadow from our ship on the inside of the lock.'],
 innerShell:['Orrel','The whole thing encloses it. Even the part behind us. All the light that sun has ever given off had somewhere to go.'],
 innerWork:['von Kessel','An apprentice on my first yard left a lamp running inside a tank. We could find every bad weld by the light leaking out. I cannot see a single star through this one.'],
 innerBearing:['Ellis Ward','I have something standing clear of the ground. A long way off the starboard bow. I am sending everybody the coordinates.'],
 innerFleet:['Orrel','All flights take that bearing. Bomber leads, keep your sections together. It is a long way home for anyone who gets left behind.'],
 innerRadar:['Nami Kade','New contacts on radar. They were down among those loose black shapes. They are climbing fast.'],
 innerWake:['Ellis Ward','I see them. Three going across the column and more underneath. Nobody follow one down there alone.'],
 innerSplit:['Orrel','Rook, take Kade to the structure. Ward, go with them. The other flights will stay here with me and engage.'],
 innerPair:['Nami Kade','Beside you again, Elias. If you can see my port light I can see yours.'],
 innerDebt:['Ellis Ward','Remember when I had to show you where the cruise switch was? I would give something to have that job back tonight.'],
 innerStreets:['Nami Kade','It is a city. I can pick out individual avenues where they climb the walls. They all seem to be empty.'],
 innerGlass:['Ellis Ward','There is a field covering the buildings. The return is strong enough to ghost the same street three times on my screen.'],
 innerBusy:['Ellis Ward','I have given those gun platforms better things to point at. Nami, any ideas about getting through to the city?'],
 innerFive:['Nami Kade','Five separate power returns around the edge. They feed the same field. Elias, I sent you the five positions. Pick one you can get your nose onto.'],
 innerCover:['Ellis Ward','We have the fighters. If a platform turns your way, change height. Its guns take a little time to follow you.'],
 innerFirst:['Ellis Ward','That was a good hit. The field has shifted, but I still cannot see through it. Try another supply.'],
 innerSecond:['Nami Kade','You opened it. I am looking straight down the empty avenue, all the way to the light. Elias, can you hear that?'],
 outerSight:['Ellis Ward','There is a curved line across the whole scope. I thought I had cracked the glass again. It moves when I turn my head.'],
 outerWall:['Orrel','That is the outside of something built. I can measure the curve. If the instrument is right, there is room for a star inside it.'],
 outerWay:['Nami Kade','All right. Somebody put the wall there for a reason. How did they get in and out of it?'],
 outerCourse:['Orrel','There is a patch by the little sand moon with four distinct returns. Everybody turn toward the patch. Keep a good look underneath you.'],
 outerLock:['Nami Kade','I have found a throat in the surface. I tried to put a ranging pulse through it. The covering threw every bit of that pulse back at me. Four machines are keeping it up.'],
 outerAssign:['Orrel','Rook, take your wing across those four generators. Everybody else, pick up the fighters. Nobody has to hold that whole sky by themselves.'],
 outerOne:['Nami Kade','One line gone. I can see a seam in the field from here.'],
 outerTwo:['Ellis Ward','Two down. I have one of their fast ships trying to get underneath you, Rook. Keep going.'],
 outerThree:['von Kessel','The third generator has gone dark. The last one is putting a great deal of light through a very small cable.'],
 outerDrop:['Nami Kade','That was the last feed! The light is draining toward the middle. Give it a moment.'],
 outerDoor:['Orrel','Rook, go in first. Take your people straight through the opening. The rest of us are right behind you.'],
 outerReply:['Nami Kade','I have you in sight, Elias. Take her down.'],
 outerLostAmber:['Nami Kade','I have lost an Amber ship. I marked its last fix on the flight board.'],
 outerLostKiln:['Nami Kade','One of the Kiln marks just went out. Ward, hold that place for the recorder.'],
 outerLostLantern:['Nami Kade','Lantern is one ship short. I am getting wreckage back from that corner of the wall.'],
 emerge:['Nami Kade','Alpha, sound off. I have the gate behind us and a solid return clear across the scope ahead.'],
 plates:['Ellis Ward','Those marks on it are casting shadows. That is a surface, Elias. There must be a billion square miles of it.'],
 faint:['Mara Senet','We can hear you through the gate. There are four strong signals near your bearing. Follow them down.'],
 latch:['Elias Rook','I can see a way in. Four towers around a well. Something in the middle is holding the starlight still.'],
 assign:['Orrel','Take the four generators around that opening. Alpha has the surface. My flight will draw the fighters up. Bombers, keep your distance.'],
 run1:['Ellis Ward','One tower is dark. Its line across the surface just went out.'],
 run2:['Nami Kade','Two feeds left. Come across the rim with me, Elias. There are fighters above your tail.'],
 run3:['Orrel','Three confirmed. The last signal is still feeding the well.'],
 fieldOff:['Ellis Ward','The well is clear all the way through. I can see lights on the other side.'],
 leadIn:['Orrel','Bring Alpha through the opening. Second flight follows Alpha. Bombers stay on my channel.'],
 inside:['Nami Kade','I can see land above us. And over my shoulder. Which way is down in a place like this?'],
 sun:['Rowan Quill','That light is a sun. The structure goes all the way round it. People used to draw things like this on paper to see if the rails would hold. Somebody built one.'],
 fix:['Ellis Ward','Big return on the inner face. There are lights coming on in it. Sending you my bearing.'],
 splitCity:['Orrel','Ward and Kade, take Alpha to that structure. The rest of us will keep their flight off you.'],
 avenue:['Elias Rook','There are streets between those spires. From up here they look like scratches. They go on for miles.'],
 dome:['Mara Senet','The city field closes over the lock. There are independent supplies along its perimeter. Interrupt two and the field can’t stay balanced.'],
 towers:['Nami Kade','I see the supply crystals. The platforms around them are tracking us. Come in between the guns if you can.'],
 city1:['Ellis Ward','One of the two is gone. The field is leaning your way, but I can still see it.'],
 city2:['Nami Kade','There. The stars show through. The city is open.'],
 rise:['Mara Senet','Elias, your engine trace just climbed off the scale. The core is drawing power. Can you disconnect it?'],
 hot:['Elias Rook','No. The coupling is white all the way round. I can still fly. Tell me where the lock is.'],
 hold:['Nami Kade','I can come alongside. Give me ten seconds and I’ll have a line on you.'],
 committed:['Elias Rook','By the time you do, we’ll both be in it. I remember the two notes. Let me finish this.'],
 light:['Ellis Ward','I have you on my screen, Elias. I can see your ship inside the light.'],
 network:['Rowan Quill','Look at the other gates. They’re lighting up in order. The cell is spreading the load across the whole network.'],
 fold:['Mara Senet','Every Choir trace is turning into the stream. They can’t hold position here any longer.'],
 still:['Nami Kade','Elias, there you are. Don’t turn yet. Let me fly next to you a minute.'],
 watch:['Orrel','They’ve left us this side of the gate. Nobody knows what’s on the other side. We’ll keep a watch here.'],
 where:['Elias Rook','And me? If I write home tonight, where do I put the return address?'],
 home:['Ellis Ward','Same bar where you borrowed the fare. Only this time you can pay for all three of us.'],
 bulletin:['Meridian Wire','Two weeks after the ceasefire, the first merchant convoy has reached Hearth under civilian colors. Passenger service resumes this evening. Several border districts remain without regular traffic.'],
 pardon:['Meridian Wire','President Ivers has signed full pardons for flight officer Nami Kade and civilian pilot Elias Rook. Both have received the solitary star for conduct during the evacuation. The citations identify no destination for their last flight.'],
 toast:['Olin Marr','Pilot. Same stool, same view. You’re still keeping that bit of change I gave you?'],
 change:['Elias Rook','I remember somebody telling me never to leave money on this counter. It seemed as good a piece of advice as any I heard that morning.'],
 window:['Nami Kade','I asked him about you after you went outside. He said you counted the coins twice and left the bigger one for a tip. I thought you must be either very rich or very new.'],
 neither:['Elias Rook','Well, you hired me anyway.'],
 wardBar:['Ellis Ward','They kept me up there an hour after you left. The clerk had six empty lines on his list. I could give him four names. We left the other two open.'],
 medal:['Nami Kade','I thought I’d feel different wearing this. I’m glad you’re both here. That part does feel different.'],
 glance:['Elias Rook','Keep my seat. Somebody in the last booth just asked the barman to turn the lamp down.'],
 coat:['Orrel','Sit a moment. I get a surprising amount done in a coat with nothing sewn on the shoulders.'],
 recovery:['Orrel','The people they took are waking up in their own beds. Most won’t talk about it. Some of the ones who will could use a friend outside the service.'],
 terms:['Orrel','I’d like a pair of eyes here on Hearth. Someone who hears about a missing ship before the story reaches my desk. Would you mind keeping this number?'],
 keep:['Elias Rook','If somebody comes to me for help, they get to decide who hears their story. On those terms, I’ll take it.'],
 later:['Elias Rook','Leave it here. I’d like to go back to that stool and spend one evening with no orders coming through. I’ll know where to look tomorrow.'],
 replyKeep:['Orrel','Those terms would have saved a few good lives. I can work with them. Enjoy the rest of your evening.'],
 replyLater:['Orrel','Fair enough. It’s a number, not a summons. Your time is your own.'],
 envoy:['Nami Kade','There you are. Elias, this is Petra Ilan. She’s taking a civilian delegation to the border. Petra, the pilot I told you about.'],
 introduction:['Petra Ilan','The last time I came through this port, the departures board had one name on it. Tonight it’s full. It’s a pleasure to meet you, Mr. Rook.'],
 free:['Elias Rook','Elias is fine. Ward, order another round. I’ll pick up the tab.']
};

const sphereExit=[-19900,7600,-21400],sphereCityOrigin=[8600,-3800,27800];
const sphereLock=V.add(sphereCityOrigin,[0,190,0]),sphereThreshold=240;
const sphereFeedSites=Array.from({length:4},(_,i)=>[Math.cos(i*Math.PI/2)*2460,Math.sin(i*Math.PI/2)*2460,-26]);
const cityFeedSites=Array.from({length:4},(_,i)=>V.add(sphereCityOrigin,[Math.cos(i*Math.PI/2+.48)*2420,380+85*(i%2),Math.sin(i*Math.PI/2+.48)*2420]));
function sphereSector(){
 if(!step()?.sphere||p.system!=='Omicron Major')return;
 if(innerSphereActive()){placeInnerSphere();return}
 if(outerSphereActive()){placeOuterSphere();return}
 world=world.filter(e=>e.destination==='Omicron Minor');hazardZones=[];
 for(const e of world)e.pos=V.add(sphereExit,[0,0,-300]);
 add('lairHull','Sphere entrance',[0,0,0],{spherePart:'sphereShell',pitch:Math.PI/2,r:96000});
 add('lairHull','Choir city',sphereCityOrigin.slice(),{spherePart:'sphereCity',r:2850});
 flight.pos=(expeditionLeg()==='sphereBarrier'?sphereExit:[0,0,400]).slice();
 const heading=V.unit(V.sub([0,190,-3600],flight.pos));if(expeditionLeg()==='sphereBarrier'){flight.yaw=Math.atan2(heading[0],heading[2]);flight.pitch=Math.asin(heading[1])}
}
function sphereSeals(){
 const barrier=expeditionLeg()==='sphereBarrier',s=expeditionState();
 if(s.innerFlight){innerSeal(s);return}
 if(s.outerFlight){outerSphereSeals(s);return}
 const outer=barrier&&s.phase!=='cross',city=barrier||!['commit','stream','watch'].includes(s.phase);
 for(const [part,on,pos,r,pitch] of [['sphereSeal',outer,[0,0,120],275,Math.PI/2],['cityField',city,sphereCityOrigin,920,0]]){
  const field=world.find(e=>e.spherePart===part);
  if(on&&!field)add('lairHull',part==='sphereSeal'?'Entrance shield':'City field',pos.slice(),{spherePart:part,r,pitch});
  if(!on&&field)world=world.filter(e=>e!==field);
 }
}
function spherePartBasis(e){return e.plasmaBattery?plasmaPlatformBasis(e):e.outerBattery!=null?outerBatteryBasis(e.outerBattery):e.cityGun!=null?cityPlatformBasis(e):V.basis(e.yaw,e.pitch,e.roll)}
function updateSphereBattery(e,dt,spec){
 // The St03 solars use the default fire-control group. St02 assigns the
 // hardest solar pilot and derives range and bursts from the installed gun.
 const count=defenseGunCount(e);
 if(e.plasmaBattery)e.sphereGunnery??=plasmaPlatformFireControl(spec);
 if(!e.sphereGunnery){
  const slots=Array.from({length:count},()=>{
   const burst=2.8+2.4*Math.random(),rest=1.4+1.2*Math.random(),period=.375+.25*Math.random();
   return {burst,rest,period,phase:period*(Math.random()-1),cooldown:0,sinceShot:1};
  });
  e.sphereGunnery={scan:Math.random(),slots};
 }
 const g=e.sphereGunnery,range=g.range||1100,search=1.2*range;g.scan+=dt;
 const rescan=g.scan>1;if(rescan)g.scan%=1;
 let candidates;
 if(rescan){
  candidates=expeditionShips().filter(q=>!q.expeditionFoe&&(!e.plasmaBattery||q.expeditionRole==='ward'||q.expeditionRole==='kade')&&!q.docked&&!q.cloak&&dist(e.pos,q.pos)<=search+e.r);
  if(dist(flight.pos,e.pos)<=search+e.r)candidates.push(flight);
 }
 e.batteries??=[];
 for(let i=0;i<count;i++){
  const s=g.slots[i];s.sinceShot=Math.min(1,s.sinceShot+dt);
  s.cooldown=Math.max(0,s.cooldown-dt);
  const opportunity=companyFireTick(s,false,dt);
  if(e.fittingHealth?.['t'+i]===0)continue;
  if(rescan&&!candidates.length){delete s.target;continue}
  if(!rescan&&!s.target)continue;
  const pose=defenseBatteryPose(e,i),{b,anchor,yawLimit,minElevation=-.17454}=defenseMount(e,i);
  if(rescan){
   const found=cedarTurretTarget(candidates,pose.muzzle,search,q=>sphereGunCanTrain(V.unit(V.sub(q.pos,anchor)),b,yawLimit,.3,minElevation));
   s.target=found===flight?'pilot':found?.expeditionRole;
  }
  const victim=s.target==='pilot'?flight:s.target&&expeditionShip(s.target);if(!victim)continue;
  const lead=intercept(victim,spec.projectileSpeed,pose.muzzle)||victim.pos,desired=V.unit(V.sub(lead,pose.breech));
  e.batteries[i]=trackRockTurret(pose.axis,desired,b,dt,minElevation,yawLimit);
  if(!opportunity||s.cooldown>1e-8)continue;
  const aimed=defenseBatteryPose(e,i),delta=V.sub(lead,aimed.muzzle),axis=V.unit(delta);
  if(dist(aimed.muzzle,victim.pos)>=range||V.dot(aimed.axis,axis)<Math.cos(Math.PI/60))continue;
  if(e.plasmaBattery){
   if(plasmaPlatformLineBlocked(aimed,victim))continue;
  }else{
   if(orientedMeshContact(sphereGeometry(e),e.pos,spherePartBasis(e),e.scale,aimed.muzzle,axis,V.len(delta)))continue;
   const blocker=projectileImpact({who:'enemy',source:e.id},aimed.muzzle,victim.pos);
   if(blocker&&(blocker.player?victim!==flight:blocker.entity!==victim))continue;
  }
  const point=companyAimPoint(e,victim,lead,e.plasmaBattery?Math.PI/90:.05,aimed.muzzle);
  const muzzles=aimed.muzzles||[aimed.muzzle];
  const clear=e.plasmaBattery?muzzles.filter(muzzle=>plasmaMuzzleClear(e,muzzle,point)):muzzles;
  if(!clear.length)continue;
  for(const muzzle of clear){
   const course=V.unit(V.sub(point,muzzle));
   launchBolt(muzzle,V.mul(course,spec.projectileSpeed),{who:'enemy',source:e.id,victim:victim.id,mount:'t'+i,
    emitterRole:e.expeditionRole,emitterTarget:victim.expeditionRole,
    weaponIndex:spec.index,gunSpec:spec,damage:spec.damage,shieldDamage:spec.shieldDamage,weaponKind:spec.kind,col:spec.color,radius:1.3,ttl:spec.range/spec.projectileSpeed});
  }
  soundAt('laser',aimed.muzzle,{kind:spec.kind});
  s.cooldown=spec.refire;s.sinceShot=0;
 }
}
function saveSphereEmitterRounds(){
 return bolts.filter(b=>b.emitterRole&&b.age<b.ttl).map(b=>{
  const {source,victim,gunSpec,...round}=b;
  return {...round,pos:b.pos.slice(),vel:b.vel.slice()};
 });
}
function restoreSphereEmitterRounds(run){
 if(!run.emitterRounds)return;
 const towerSpec=run===expeditionState().innerFlight?sphereTowerGuns.city:sphereTowerGuns.wall;
 bolts=bolts.filter(b=>!b.emitterRole);
 for(const round of run.emitterRounds){
  const source=expeditionShip(round.emitterRole),victim=round.emitterTarget&&expeditionShip(round.emitterTarget);
  bolts.push({...round,pos:round.pos.slice(),vel:round.vel.slice(),source:source?.id,victim:victim?.id,gunSpec:U.guns[round.weaponIndex]||towerSpec});
 }
 delete run.emitterRounds;
}
function visitSphereHardware(e,contact){
 const b=spherePartBasis(e);
 let hit=contact(sphereGeometry(e),e.pos,b,e.scale);
 if(e.exteriorAirlock)visitOuterDoor(e,(part,pos,basis)=>{
  const door=contact(Landmarks[part](),pos,basis,1);
  if(door&&(!hit||door.distance<hit.distance))hit=door;
 });
 if(e.outerBattery!=null||e.cityGun!=null||e.plasmaBattery)for(let i=0;i<defenseGunCount(e);i++){
  if(e.plasmaBattery&&e.fittingHealth?.['t'+i]===0)continue;
  const pose=defenseBatteryPose(e,i);
  const seat=contact((pose.socketMesh||Landmarks.choirGunSocket)(),pose.anchor,pose.b,pose.seatSize||pose.size);
  if(seat&&(!hit||seat.distance<hit.distance))hit=e.plasmaBattery?{...seat,mount:sphereEmitterMount(e,i)}:seat;
  if(e.fittingHealth?.['t'+i]===0)continue;
  if(pose.pivot&&e.shellPlatformIndex>=6){
   const carriage=contact(Landmarks.plasmaTwinCarriage(),pose.pivot,pose.aim,1);
   if(carriage&&(!hit||carriage.distance<hit.distance))hit={...carriage,mount:sphereEmitterMount(e,i)};
  }
  const gun=contact((pose.emitterMesh||Landmarks.choirGunEmitter)(),pose.breech,pose.aim,pose.size);
  if(gun&&(!hit||gun.distance<hit.distance))hit={...gun,mount:sphereEmitterMount(e,i)};
 }
 return hit;
}
function selectClampedPilotTarget(contacts,previous,count,min,max,random=Math.random){
 if(!contacts.length)return null;
 const hasPilot=contacts[0]===flight;
 if(hasPilot&&count>max&&contacts.length>1)contacts.shift();
 const pick=contacts[Math.floor(random()*contacts.length)];
 if(hasPilot&&count<min)return flight;
 return contacts.includes(previous)?previous:pick;
}
// Both sides of the sphere set PlayerEnemyClamp to 3,4. Each fighter keeps
// its own one-second target timer and remembers its pilot across save/load.
function sphereFighterTarget(e,run,random=Math.random){
 const bank=npcWeaponBank(e),clock=run.clock;
 const watch=bank.targetWatch??={next:clock+1-random(),role:null};
 const resolve=role=>role==='pilot'?flight:role?expeditionShip(role)||null:null;
 const previous=resolve(watch.role);
 if(clock<=watch.next)return previous?.docked?null:previous;
 watch.next+=1+Math.floor(clock-watch.next);
 let contacts=[];
 const members=[];
 let targeters=0;
 if(p.hull>0&&dist(e.pos,flight.pos)<5000)contacts.push(flight);
 const wing=e.outerGuard!=null?'outerGuard':e.outerRaid!=null?'outerRaid':'innerRaid';
 for(const ship of world){
  if(!ship.expeditionRole||!isFlightVessel(ship))continue;
  if(ship.expeditionFoe){
   if(ship.weaponBank?.targetWatch?.role==='pilot')targeters++;
   if(ship[wing]===e[wing]&&!ship.cruise)members.push(ship);
  }else if(dist(e.pos,ship.pos)<5000)contacts.push(ship);
 }
 const leader=members.reduce((first,ship)=>ship.passSlot<first.passSlot?ship:first,e);
 const ordered=resolve(leader.weaponBank?.targetWatch?.role);
 // Ambient assault wingmen wait for a target and operate inside a shorter
 // radius around their leader. The scripted moon guards have a 10 km leash.
 const leaderRange=e.cityPatrol?2500:10000;
 if(leader!==e){
  if(e.cityPatrol&&!ordered)return previous?.docked?null:previous;
  contacts=contacts.filter(candidate=>dist(leader.pos,candidate.pos)<=leaderRange);
 }
 if(contacts.length>16)contacts.length=16;
 let selected=selectClampedPilotTarget(contacts,previous,targeters,3,4,random);
 // The story fighter profile orders an intact formation onto its leader's
 // target. A lost lead passes command to the next surviving slot.
 if(selected&&leader!==e)selected=ordered?.docked?null:ordered;
 watch.role=selected===flight?'pilot':selected?.expeditionRole||null;
 if(selected&&leader===e)for(const member of members){
  if(member===e)continue;
  const follower=npcWeaponBank(member);
  (follower.targetWatch??={next:clock+1-random()}).role=watch.role;
 }
 return selected;
}
function sphereContact(e,from,axis,limit=Infinity){
 if(e.spherePart==='cityField'){
  // The visible meridians mark the continuous hemispherical force field.
  const q=V.sub(from,e.pos),b=V.dot(q,axis),disc=b*b-V.dot(q,q)+e.r*e.r;
  if(disc<0)return null;
  for(const t of [-b-Math.sqrt(disc),-b+Math.sqrt(disc)]){
   const n=V.unit(V.add(q,V.mul(axis,t)));
   if(t>=0&&t<=limit&&n[1]>=0)return {distance:t,normal:V.dot(n,axis)>0?V.mul(n,-1):n};
  }
  return null;
 }
 const entry=raySphere(from,axis,e.pos,e.r);if(entry===null||entry>limit)return null;
 return visitSphereHardware(e,(mesh,pos,basis,size)=>orientedMeshContact(mesh,pos,basis,size,from,axis,limit));
}
// Local metres above the wall. The tallest possible antenna reaches
// (100 + 880) * 1.55. The roof and pressure collar sit lower still.
const outerSpireLimit=1600;
function sweepSphereFlight(from){
 const travel=dist(from,flight.pos);
 if((outerSphereActive()||innerSphereActive())&&travel>1e-6){
  const sweep=fittedPilotSweep(from,flight.pos);
  let closest=null;
  for(const e of flightActors()){
   if(!e.spherePart||e.dead||dist(from,e.pos)>e.r+travel+sweep.radius)continue;
   // The wall's 96 km bounding sphere also encloses the entire arrival.
   // Keep the full triangle test as soon as ANY fitting could reach it.
   if(e.spherePart==='sphereShell'&&!e.pitch&&!e.roll&&
      Math.min(from[1],flight.pos[1])-sweep.radius>e.pos[1]+outerSpireLimit*e.scale)continue;
   if(e.spherePart==='cityField'){sweepShipAgainst(from,flight.pos,(point,axis,limit)=>sphereContact(e,point,axis,limit));continue}
   const hit=visitSphereHardware(e,sweep.mesh);
   if(hit&&(!closest||hit.distance<closest.distance))closest=hit;
  }
  if(closest)resolveHullImpact(from,V.unit(V.sub(flight.pos,from)),closest);
  if(outerSphereActive())clearTrenchFloor(from);
 }else for(const e of world)if(e.spherePart&&!e.dead&&dist(from,e.pos)<=e.r+travel+8)
  sweepShipAgainst(from,flight.pos,(pt,axis,limit)=>sphereContact(e,pt,axis,limit));
 if(expeditionLeg()!=='sphereBarrier'||expeditionState().phase!=='cross')return;
 const to=flight.pos;
 if(outerSphereActive()){
  if(from[1]>-410&&to[1]<=-410){
   const point=V.mix(from,to,(-410-from[1])/(to[1]-from[1]));
   if(Math.hypot(point[0],point[2])<=245){expeditionState().crossed=true;save()}
  }
  return;
 }
 if(from[2]<sphereThreshold&&to[2]>=sphereThreshold){
  const point=V.mix(from,to,(sphereThreshold-from[2])/(to[2]-from[2]));
  if(Math.hypot(point[0],point[1])<270){expeditionState().crossed=true;save()}
 }
}
function buildSphereFlight(){
 const s=expeditionState(),barrier=s.leg==='sphereBarrier',origin=s.origin??=flight.pos.slice();
 if(s.innerFlight)return buildInnerSphere(s);
 if(s.outerFlight)return buildOuterSphere(s);
 sphereSeals();
 rescueActor('kade','Nami Kade',6,V.add(origin,[90,33,85]),990);
 rescueActor('ward','Ellis Ward',5,V.add(origin,[-88,30,90]),1000);
 if(barrier){
  rescueActor('orrel','Orrel · Beta flight',16,V.add(origin,[-190,65,-140]),1000);
  for(let i=0;i<3;i++)rescueActor('bomber'+i,'Reserve bomber '+(i+1),32,V.add(origin,[(i-1)*120,-65,-240]),1250);
 }
 const sites=barrier?sphereFeedSites:cityFeedSites;
 for(let i=0;i<sites.length;i++){
  const pt=sites[i];
  rescueActor('feed'+i,(barrier?'Entrance generator ':'City power crystal ')+(i+1),39,pt.slice(),barrier?620:880,true,
   {spherePart:barrier?'sphereGenerator':'sphereCrystal',r:barrier?125:145,scale:1,pitch:barrier?Math.PI/2:0,structure:true,faction:'Nomads'});
  if(!barrier)rescueActor('battery'+i,'Choir gun platform '+(i+1),39,V.add(pt,[190,40,-165]),850,true,
   {yardBattery:true,blockadeFoe:true,structure:true,scale:19,r:48,faction:'Nomads',gunIndex:reliefGunIndex(true)});
 }
 if(!['start','watch'].includes(s.phase))evacWing('interceptor',barrier?6:8,barrier?[0,180,-1100]:V.add(sphereCityOrigin,[0,560,-1900]));
 return sphereObjective();
}
function sphereObjective(){
 const s=expeditionState(),barrier=s.leg==='sphereBarrier';
 if(s.innerFlight)return innerObjective(s);
 if(s.outerFlight)return outerObjective(s);
 if(s.phase==='start')return barrier?expeditionMark('Sphere approach',[0,190,-3600]):expeditionMark('City bearing',V.add(sphereCityOrigin,[0,490,-3800]));
 if(s.phase==='feeds')return nearest(expeditionShips().filter(e=>e.expeditionRole.startsWith('feed')))||expeditionShip('ward');
 if(s.phase==='cross')return s.aligned?expeditionMark('Lead Alpha through the well',[0,0,570]):expeditionMark('Entrance approach',[0,0,-690]);
 return expeditionMark('Hypergate coupling',sphereLock);
}
// The interference disables Go To. Name the actual helm control that
// moves away from the surface, even with a banked or inverted cockpit.
function plateEscapeControl(){
 const [right,up]=flight.direction;
 if(Math.hypot(right[1],up[1])<.25)return 'Level out before strafing';
 if(Math.abs(right[1])>Math.abs(up[1]))return right[1]>0?'Strafe right (D)':'Strafe left (A)';
 return up[1]>0?'Lift (I)':'Descend (K)';
}
function sphereAttackCue(city){
 const e=target(),index=city?e?.innerCrystal:e?.feedIndex;
 const type=city?'Crystal':'Generator';
 if(index==null){
  const mark=obj(),next=city?mark?.innerCrystal:mark?.feedIndex;
  return next==null?'Wait for the next mark.':'Destroy '+type.toLowerCase()+' '+(next+1)+'. N to select.';
 }
 const label=type+' '+(index+1)+' · ';
 if(city&&maskedByCityField(e))return label+'Shield in the way. Circle the city or pick another mark.';
 if(!city&&maskedByPlate(e))return label+'Clear plating · Helm → '+plateEscapeControl();
 const distance=Math.ceil(dist(e.pos,flight.pos)),health=Math.ceil(100*e.health/e.maxHealth);
 const guns=armedForwardGuns();
 if(!guns.length)return label+'Arm a forward gun or use a launcher.';
 const reach=Math.max(...guns.map(g=>g.range));
 if(distance>reach)return label+displayDistance(distance)+' · Fly within '+num(reach)+' m.';
 if(!city){
  const heat=outerFeedHeat(index);
  return label+displayDistance(distance)+' · '+health+'% hull · '+
   (heat>0?'Overload '+Math.round(heat*100)+'% · Keep firing.':'Strafe and keep hitting the core to overload it.');
 }
 return label+displayDistance(distance)+' · '+health+'% hull · Strafe and fire.';
}
function sphereHelmControl(){
 const s=p.mission?.expeditionState,r=s?.outerFlight;
 if(!s||!step()?.sphere||s.leg!==step().expedition||p.port||p.mission.system!==p.system||
    mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait||activeSphereFilm())return;
 const e=obj(),control=(label,key,mark=e)=>({label,key,action:'spherehelm:'+key+'/'+s.leg+'/'+s.phase+'/'+mark.id});
 if(r){
  if(r.lock||s.crossed)return;
  if(r.cutAt!=null||s.phase==='cross'){
   if(!outerLockTarget(e)||r.dockRequested&&(s.phase!=='cross'||outerLockTarget(getE(flight.auto))))return;
   return target()===e?control('Dock at outer airlock','F3'):control('Select outer airlock','KeyN');
  }
  if(!(r.feedsMarked||r.earlyStrike)){
   const lead=expeditionShip('kade');
   if(r.centre&&flight.autoMode==='formation'&&flight.auto!=null&&lead)return control('Break formation','manual',lead);
   if(r.centre||!lead||flight.auto===lead.id&&flight.autoMode==='formation')return;
   if(pilotControlState('wing',lead,currentManeuver()).available)return control('Join Kade’s formation','wing',lead);
   return;
  }
  if(flight.autoMode==='formation'&&flight.auto!=null&&e)return control('Break formation','manual');
  if(e?.feedIndex!=null&&target()?.feedIndex==null)return control('Select '+e.name,'KeyN');
 }else if(s.innerFlight&&e&&s.innerFlight.opened==null){
  const city=e.spherePart==='sphereCity';
  if(s.innerFlight.near!=null&&getE(flight.auto)?.spherePart==='sphereCity')return control('Take manual control','manual');
  if(e.innerCrystal!=null&&target()?.innerCrystal==null)return control('Select '+e.name,'KeyN');
  if(city&&s.innerFlight.near==null&&flight.auto!==e.id){
   if(target()!==e)return control('Select city','KeyN');
   if(pilotControlState('goto',e,currentManeuver()).available)return control('Approach city perimeter','F2');
  }
 }
}
function sphereOrders(){
 const s=expeditionState(),barrier=s.leg==='sphereBarrier',lost=s.lost.filter(k=>k.startsWith('feed')).length;
 if(s.innerFlight)return innerOrders(s);
 if(s.outerFlight){
  const r=s.outerFlight;
  if(s.crossed)return ['Airlock clear.','Hold course for the city.'];
  if(r.lock)return ['Entering the airlock.','Automatic alignment and descent.'];
  if(s.phase==='cross')return [r.lock||r.dockRequested&&outerLockTarget(getE(flight.auto))?'Approaching the outer airlock.':'Dock at the outer airlock. N → F3.',outerObjective(s)?.name];
  if(r.cutAt!=null)return [r.dockRequested?'Docking clearance received.':'Request docking at the airlock. N → F3.','Entrance shield draining'];
  if(r.feedsMarked||r.earlyStrike)return [flight.autoMode==='formation'&&flight.auto!=null?'Break formation. Fly manually to the marked generators.':sphereAttackCue(false),lost+' / 4 generators disabled · All four open the sphere'];
  if(r.centre)return ['Cover Kade at the airlock.',flight.autoMode==='formation'&&flight.auto!=null?
   'Break formation and keep moving.':'Stay mobile until she marks the generators.'];
  const paired=flight.autoMode==='formation'&&flight.auto===expeditionShip('kade')?.id;
  return [r.wingsAt!=null?'Cover Kade as she locates the airlock.':'Follow the flight down past the ochre moon.',
   paired?'In formation with Kade.':'Go To offline. Fly manually or select Kade and press F4.'];
 }
 return [({start:barrier?'Follow the four signals down to the sphere.':'Fly with Alpha to the city on the inner surface.',
  feeds:barrier?'Destroy the entrance generators.':'Break any two city power crystals.',
  cross:'Fly through the open well.',commit:'Carry the Folio to the illuminated coupling.',stream:'Stay with the core while the network comes online.',watch:'Regroup with your flight.'})[s.phase],
  s.phase==='feeds'?lost+' / '+(barrier?4:2)+' generators disabled':sphereObjective()?.name];
}
function moveSphereShip(e,dt){
 const state=expeditionState();if(state.innerFlight)return moveInnerActor(e,state,dt);if(state.outerFlight)return moveOuterActor(e,state,dt);
 if(e.spherePart)return true;
 if(e.yardBattery){if(['stream','watch'].includes(expeditionState().phase))return true;const victim=rescueVictim(e)||flight;if(dist(e.pos,victim.pos)<1200)updateDefenseBattery(e,victim,dt);return true}
 const s=expeditionState();
 if(e.expeditionFoe){
  if(s.phase==='stream'){steerPatrol(e,sphereLock,Math.min(1200,80+s.age*38),dt);if(dist(e.pos,sphereLock)<150){effect3D('jump',e.pos,34);e.dead=true;s.lost.push(e.expeditionRole);delete s.ships[e.expeditionRole]}return true}
  return false;
 }
 if(e.expeditionRole.startsWith('bomber')&&s.leg==='sphereBarrier'){
  steerPatrol(e,V.add([0,0,-4500],[(e.id%3-1)*145,-110,20]),305,dt);return true;
 }
 if(rescueVictim(e)&&s.phase!=='stream'&&s.phase!=='watch')return false;
 followWingSlot(e,dt,e.expeditionRole==='kade'?[90,34,35]:e.expeditionRole==='ward'?[-94,32,55]:[-190,60,-140]);return true;
}
// Keep only the entrance and one earned position. Replacing a position
// must never nest previous pilot files in the new recording.
function recordSphereProgress(s,count){
 if(mode!=='flight'||p.hull<=0||s.sphereRecord?.count===count)return;
 const start=s.innerCheckpoint||s.outerCheckpoint;
 if(!start)return;
 save();
 const pilot=JSON.parse(JSON.stringify(p,(key,value)=>
  key==='innerCheckpoint'||key==='outerCheckpoint'||key==='sphereRecord'?undefined:value));
 s.sphereRecord={count,pilot};
 save();
}
function sphereRecordPlot(pilot,inner){
 const center=inner?innerCity:outerLockFix,sites=inner?innerCrystals:outerFeeds;
 const state=pilot.mission.expeditionState;
 const scale=inner?.008:.038;
 const map=v=>[170+(v[0]-center[0])*scale,88-(v[2]-center[2])*scale];
 const [x,y]=map(pilot.loc.pos);
 // Keep a distant gate or lock on the edge with a bearing line. The
 // distance underneath is the actual slant range, including altitude.
 const t=Math.max(1,Math.abs(x-170)/155,Math.abs(y-88)/74);
 const px=170+(x-170)/t,py=88+(y-88)/t;
 const sitesInk=sites.map((pos,i)=>{
  const [u,v]=map(pos),lost=state.lost.includes((inner?'crystal':'feed')+i);
  return '<g transform="translate('+u+' '+v+')" stroke="'+(lost?'#7c9d9c':'#ffc575')+'">'+
   (lost?'<path d="M-4 -4L4 4M4 -4L-4 4"/>':'<path d="M0 -5L5 0L0 5L-5 0Z" fill="#583f23"/>')+'</g>';
 }).join('');
 return '<svg aria-hidden="true" viewBox="0 0 340 176" fill="none"><g stroke="#31555d">'+
  [18,45,72].map(r=>'<circle cx="170" cy="88" r="'+r+'"/>').join('')+
  '<path d="M170 3V173M4 88H336M110 28L230 148M110 148L230 28" stroke-dasharray="3 4"/></g>'+
  '<circle cx="170" cy="88" r="7" stroke="#a6c6c6"/>'+sitesInk+
  '<path stroke="#77f2cd" stroke-dasharray="5 3" d="M170 88L'+px+' '+py+'"/>'+
  '<g transform="translate('+px+' '+py+') rotate('+(pilot.loc.yaw*180/Math.PI)+')">'+
  '<circle r="12" stroke="#6ee9d9" opacity=".55"/><path fill="#7af6d0" stroke="#061821" d="M0 -10L7 8L0 5L-7 8Z"/></g></svg>';
}
// The carrier is the last shop before three consecutive battles. Keep one
// copy of the outfitted pilot without the previous escort or nested retries.
function atSphereDeck(){
 return p.slot==='classic'&&p.port===ferryName&&p.system==='Omicron Minor'&&
  p.mission?.source==='story'&&step()?.expedition==='choirIngress';
}
function rememberSphereDeck(){
 const {expeditionState,sphereDeck,...mission}=p.mission;
 p.mission.sphereDeck=JSON.parse(JSON.stringify({...p,loc:null,mission}));
}
function sphereDeckOption(){
 const point=p.mission.sphereDeck;
 const reset=point?'Restore your ship, credits and stores at launch.':'Bring back the ship and stores from the start of this flight.';
 return '<details class="sphere-refit"><summary>Need supplies or stronger guns? Refit on Night Ferry</summary>'+
  '<p>'+reset+' You’ll replay the gate sortie and both battles inside the sphere.</p>'+
  button('Return to Night Ferry to refit','spheredeck','act')+'</details>';
}
function restartSphereSortie(){
 if(mode!=='dead'||page!=='loss'||p.slot!=='classic'||p.mission?.source!=='story')return;
 const m=p.mission,s=m.expeditionState;
 const entry=s?.innerCheckpoint||s?.outerCheckpoint||s?.sortieCheckpoint;
 const stage=currentDef().steps.findIndex(order=>order.expedition==='choirIngress');
 if(!entry||stage<0||!['choirIngress','sphereBarrier','sphereCity'].includes(step()?.expedition))return;
 const point=m.sphereDeck||entry;
 if(!validPilotRecord(point)||point.slot!==p.slot||point.mission?.index!==m.index)return;
 p=restoreStoryCombatPilot(point);
 // Older pilots only have a flight-start record. Retain paid kills and
 // salvage receipts, but rebuild the wing, gate and airlock from scratch.
 const mission=p.mission;
 for(const key of ['sphereDeck','expeditionState','sphereWing','insideWall','expeditionCalls'])delete mission[key];
 Object.assign(mission,{step:stage,n:0,system:'Omicron Minor',sortieChart:1});
 p.system=mission.system;p.port=ferryName;p.loc=null;routeEnd=null;
 releaseInputs();radio=null;AudioDeck.stopVoice();warp=null;transit=null;stack.length=0;
 stationFerry(p.system);spawnLocal();stationPage('concourse');save();
}
function sphereRetryOptions(s){
 $('#toast').classList.remove('show');
 delete flight.deckNotice;
 const inner=!!s.innerCheckpoint,entry=inner?s.innerCheckpoint:s.outerCheckpoint;
 const first=inner?'Retry from the receiving airlock':'Retry from the sphere gate';
 const record=s.sphereRecord;
 if(!record)return button(first,'respawn','act primary')+sphereDeckOption();
 const title=inner?(record.count?'After the first crystal':'Kade’s five marks'):
  (record.count===4?'Outer wall clear':record.count+' of 4 generators down');
 const row=(pilot,label,action,primary)=>{
  const range=dist(pilot.loc.pos,inner?innerCity:outerLockFix);
  return '<article><div class="eyebrow">'+(primary?'Last milestone':'Flight start')+'</div>'+
   sphereRecordPlot(pilot,inner)+button(label,action,primary?'act primary':'act')+
   '<p>'+displayDistance(range)+(inner?' from Choir city':' from the outer airlock')+'</p>'+
   conditionMeter('Hull',pilot.hull,maxHull())+conditionMeter('Shield',pilot.shield,maxShield())+
   '<div class="recorder-reserves">Bots '+pilot.bots+' · Batteries '+pilot.bats+' · '+
   (pilot.projectorIntegrity===0?'<strong>Projector offline</strong>':'Holo '+Math.round(100*(pilot.projectorIntegrity??1))+'%')+'</div></article>';
 };
 return sphereDeckOption()+'<div class="sphere-recorder">'+row(record.pilot,'Resume · '+title,'retrysphere',true)+row(entry,first,'respawn',false)+
  '<small>▲ Your ship　◇ '+(inner?'Power crystal':'Generator')+'　× Disabled</small></div>';
}
function retrySphereProgress(){
 const s=p?.mission?.expeditionState;
 if(mode!=='dead'||!s?.sphereRecord||!(s.innerCheckpoint||s.outerCheckpoint))return;
 retryExpeditionFlight(s.innerCheckpoint?'innerCheckpoint':'outerCheckpoint',s.sphereRecord);
}
function updateSphereFlight(dt){
 const s=expeditionState(),barrier=s.leg==='sphereBarrier';s.age+=dt;if(s.outerFlight){updateOuterSphere(s,dt);return}if(s.receivingMist>0)s.receivingMist=Math.max(0,s.receivingMist-dt);if(s.innerFlight){updateInnerSphere(s,dt);return}speakExpedition();
 if(s.phase==='start'){
  queueExpedition(...(barrier?['emerge','plates','faint']:['inside','sun','fix','splitCity']));
  if(dist(flight.pos,sphereObjective().pos)<1250)evacPhase('feeds',...(barrier?['latch','assign']:['avenue','dome','towers']));
 }else if(s.phase==='feeds'){
  const n=s.lost.filter(k=>k.startsWith('feed')).length,remaining=barrier?4:2;
  const calls=barrier?['run1','run2','run3']:['city1'];
  queueExpedition(...calls.slice(0,n));
  if(n>=remaining)evacPhase(barrier?'cross':'commit',...(barrier?['fieldOff','leadIn']:['city2','rise','hot','hold','committed']));
 }else if(s.phase==='cross'&&s.crossed)finishExpeditionLeg();
 else if(s.phase==='cross'&&!s.aligned&&dist(flight.pos,[0,0,-690])<250){s.aligned=true;world=world.filter(e=>!e.expeditionMark);flight.auto=null;selectExpedition();save()}
 else if(s.phase==='commit'&&dist(flight.pos,sphereLock)<145){
  p.folioMounted=false;p.cellCustody='Hypergate';flight.auto=null;flight.throttle=0;flight.vel=[0,0,0];flight.cruise=false;flight.charge=0;
  s.manualCamera=false;sound('hypergate');effect3D('jump',sphereLock,140);evacPhase('stream','light','network','fold');
 }else if(s.phase==='stream'&&s.age>24){
  for(const e of expeditionHostiles().filter(e=>!e.structure)){effect3D('jump',e.pos,35);e.dead=true;s.lost.push(e.expeditionRole);delete s.ships[e.expeditionRole]}
  evacPhase('watch','still','watch','where','home');
 }else if(s.phase==='watch'&&s.age>=18&&!p.mission.expeditionCalls?.length&&!(radio?.priority>=1&&radio.time>0)&&!AudioDeck.isSpeaking()){
  finishExpeditionLeg();
 }
}
function sphereGeometry(e){if(e.innerCrystal!=null)return Landmarks.cityPowerSupply(e.innerCrystal);if(e.cityGun!=null)return cityPlatformMesh();if(e.outerBattery!=null||e.plasmaBattery)return Landmarks.outerBattery(e.outerBattery<8);return e.spherePart==='outerSphereGenerator'?Landmarks.outerSphereGenerator(e.feedIndex):Landmarks[e.spherePart]()}
function drawSpherePart(e,r,t){
 const part=e.spherePart,b=spherePartBasis(e),field=part==='cityField'||part==='sphereSeal'||part==='outerDome';
 const ceramic=e.innerCrystal!=null||e.cityGun!=null||e.plasmaBattery;
 const city=part==='sphereCity';
 const outer=part==='outerDome'&&r.gl?expeditionState().outerFlight:null;
 const material=city?{mode:8,cityTime:t}:outer?{mode:47,wallTime:t,
  charge:outer.cutAt==null?1:clamp(1-(outer.clock-outer.cutAt)/5,0,1)}:field?0:ceramic?20:
  part==='sphereShell'&&r.gl&&outerSphereActive()?{mode:8,wallTime:t,
   feeds:outerFeeds.map((_,i)=>expeditionShip('feed'+i)?1+outerFeedHeat(i):0)}:8;
 const skin=city?'art/sphere-district.webp':field?null:ceramic?'art/material-choir.webp':'art/material-dyson.webp';
 if(part==='sphereShell'&&!r.gl&&dist(r.cam.eye,e.pos)>5200){
  r.mesh('sphereShellOrbit',Landmarks.distantShell,e.pos,e.scale,b,material,'#ffffff',skin);
 }else r.mesh(part+(e.outerBattery!=null?String(e.outerBattery<8):e.innerCrystal??e.feedIndex??''),()=>sphereGeometry(e),e.pos,e.scale,b,material,'#ffffff',skin);
 if(part==='outerSphereGenerator'&&dist(r.cam.eye,e.pos)<2200){
  r.mesh('generator covers '+e.feedIndex,()=>Landmarks.generatorCovers(e.feedIndex),e.pos,e.scale,b,9,'#ffffff');
 }
 if(e.exteriorAirlock){
  visitOuterDoor(e,(piece,pos,basis)=>r.mesh(piece,Landmarks[piece],pos,1,basis,8,'#ffffff','art/material-dyson.webp'));
  drawOuterDoorLight(r,expeditionState());
 }
 if(part==='sphereShell'&&!outerSphereActive()&&expeditionLeg()==='sphereBarrier'){
  const s=expeditionState();
  for(let i=0;i<sphereFeedSites.length;i++)if(!s.lost.includes('feed'+i)){
   const delta=V.unit([sphereFeedSites[i][0],sphereFeedSites[i][1],0]);
   const point=d=>V.add(V.mul(delta,d),[0,0,-22]);
   r.beam(point(460),point(2390),'#a4cfb7',4);
   r.glow(point(460+(t*180+i*330)%1930),'#d2f1d5',10);
  }
 }
 if(e.cityGun!=null||e.outerBattery!=null||e.plasmaBattery)drawDefenseBattery(e,r,t);
 if(part==='outerDome'&&!r.gl){
  const latitude=.10+1.35*((t*.28)%1),radius=290*Math.cos(latitude),height=e.pos[1]+143*Math.sin(latitude);
  for(let i=0;i<48;i++){
   const edge=k=>[radius*Math.cos(k*Math.PI/24),height,radius*Math.sin(k*Math.PI/24)];
   r.beam(edge(i),edge(i+1),'#9abad1',1.3);
  }
 }
 if(part==='sphereSeal'){
  const radial=70+(t*85)%191;
  for(let i=0;i<36;i++){
   const a=i*Math.PI/18,next=a+Math.PI/18;
   r.beam([radial*Math.cos(a),radial*Math.sin(a),116],[radial*Math.cos(next),radial*Math.sin(next),116],'#a5d8e9',2);
  }
 }
 if(part==='sphereShell'&&!outerSphereActive()&&expeditionLeg()==='sphereBarrier'&&expeditionState().phase==='cross'&&expeditionState().age<2){
  const q=expeditionState().age/2,radial=255+110*q;
  for(let i=0;i<36;i++){
   const a=i*Math.PI/18,next=a+Math.PI/18;
   r.beam([radial*Math.cos(a),radial*Math.sin(a),-40],[radial*Math.cos(next),radial*Math.sin(next),-40],'#b0dddf',5*(1-q));
  }
 }
 if(part==='sphereCrystal'||part==='sphereGenerator')r.glow(mountToWorld([0,part==='sphereCrystal'?30:62,0],e.pos,b,1),'#a6e4e5',12+3*Math.sin(e.id+t*2));
 if(part==='sphereCity'&&innerSphereActive()&&expeditionState().innerFlight){
  const s=expeditionState();if(s.phase==='portalFilm')return;
  drawCityPowerBeams(r,s);drawCityWormhole(r,s);
  if(s.phase==='stream'){r.beam(flight.pos,innerCoupling,'#efe5cf',4);drawCityTransferTrails(r,s)}
  return;
 }
 if(part==='sphereCity'&&expeditionLeg()==='sphereCity'){
  const s=expeditionState(),lock=sphereLock;if(['commit','stream','watch','coupling'].includes(s.phase)){
   const stream=s.phase==='stream',ramp=stream?smoothStep(clamp(s.age/5,0,1))*smoothStep(clamp((24-s.age)/4,0,1)):0;
   r.glow(lock,'#fff2c6',32+ramp*104);r.beam(lock,V.add(lock,[0,180+ramp*4200,0]),'#a4e4da',2+ramp*16);
   if(stream){
    r.beam(flight.pos,lock,'#efe5cf',2+ramp*5);
    r.field?.({pos:lock,basis:lookAt(lock,r.cam.eye).basis,radius:30+215*ramp,phase:t*.74,kind:'hypergate',charge:ramp});
    for(let arc=0;arc<3;arc++){
     const point=k=>{
      const q=k/18,angle=t*.39+arc*Math.PI*2/3+q*3.9,radius=ramp*(250*(1-q)**2+9);
      return V.add(lock,[Math.cos(angle)*radius,9+q*q*ramp*960,Math.sin(angle)*radius]);
     };
     for(let k=0;k<18;k++)r.beam(point(k),point(k+1),arc===1?'#e5d7b4':'#a9e4dd',.9+2.8*ramp);
    }
   }
  }
 }
}
function migrateSphere(){
 const m=p.mission;m.sphereRevision=1;if(m.step<6)return;
 const prev=m.step,count=m.n||0;if(prev===8)m.step=7;
 m.system=step().system;const s=expeditionState();
 if(prev===6&&count===0){if(p.system===m.system&&!p.port)p.loc={pos:sphereExit.slice(),yaw:0,pitch:0};return}
 s.phase=prev===8?'commit':'feeds';
 s.lost=Array.from({length:prev===8?2:Math.min(count,prev===6?4:2)},(_,i)=>'feed'+i);
 if(p.system===m.system&&!p.port)p.loc={pos:prev===6?[0,180,-3100]:V.add(sphereCityOrigin,[0,650,-2450]),yaw:0,pitch:0};
 m.n=0;
}

function sphereApproach(auto,from){
 if(outerLockTarget(auto)&&auto.pos[1]>0&&Math.hypot(from[0],from[2])>240&&from[1]<250){
  const bearing=V.unit([-from[0],0,-from[2]]);
  return V.add(from,[18*bearing[0],370-from[1],18*bearing[2]]);
 }
 if(auto.spherePart==='outerSphereGenerator'&&Math.hypot(auto.pos[0]-from[0],auto.pos[2]-from[2])>320)return V.add(auto.pos,[0,300,0]);
 if(auto.spherePart==='sphereGenerator'){
  const separation=Math.hypot(auto.pos[0]-from[0],auto.pos[1]-from[1]);
  if(separation>290)return [auto.pos[0],auto.pos[1],-420];
 }
 if(auto.spherePart==='sphereCrystal'||auto.expeditionMark==='Hypergate coupling'){
  const separation=Math.hypot(auto.pos[0]-from[0],auto.pos[2]-from[2]);
  if(separation>345&&from[2]>sphereCityOrigin[2]-6500)return [auto.pos[0],sphereCityOrigin[1]+1250,auto.pos[2]];
 }
 return null;
}

function sphereCameraActive(){
 if(!step()?.sphere||p.system!==p.mission.system)return false;
 const s=expeditionState();return !s.manualCamera&&(s.innerFlight?['coupling','stream','watch'].includes(s.phase):s.phase==='stream'&&s.age<24);
}
function sphereCouplingCamera(chase){
 if(expeditionState().innerFlight)return innerFinalCamera(chase);
 const age=expeditionState().age,angle=.68+age*.024;
 const eye=V.add(sphereLock,[Math.sin(angle)*720,260+5*age,-Math.cos(angle)*720]);
 const focus=V.mix(sphereLock,flight.pos,.22);focus[1]+=75;
 const mix=smoothStep(clamp(age/3,0,1))*smoothStep(clamp((24-age)/2.5,0,1));
 return blendCamera(chase,lookAt(eye,focus,.97),mix);
}
