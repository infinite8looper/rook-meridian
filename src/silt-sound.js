'use strict';

// Mahon's retail asteroid field is a shallow tilted sheet with no ore-bearing
// static cubes. The distant silhouettes, fine dust and close tumbling stones
// have different scales and each keeps its own position relative to the pilot.
const siltSound={name:'Silt Sound',kind:'dust',silt:true,pos:[-28107,0,16436],axes:[8000,1000,6000],r:8000,
 cos:Math.cos(-Math.PI/3),sin:Math.sin(-Math.PI/3)};

const siltReach={...siltSound,axes:siltSound.axes.map(r=>r+2400)};
const siltTransform=[siltSound.cos/8000,0,-siltSound.sin/6000,0,1/1000,0,siltSound.sin/8000,0,siltSound.cos/6000];
function sheetVector(m,v){
 return [m[0]*v[0]+m[6]*v[2],m[4]*v[1],m[2]*v[0]+m[8]*v[2]];
}
function dustColumn(fog,ray){
 const v=sheetVector(fog.sheet,ray),a=V.dot(v,v),b=V.dot(fog.sheetEye,v);
 return Math.max(0,(Math.sqrt(Math.max(0,b*b+a*(1-V.dot(fog.sheetEye,fog.sheetEye))))-b)/a);
}

function siltFix(x,y,z){
 return V.add(siltSound.pos,[siltSound.cos*x-siltSound.sin*z,y,siltSound.sin*x+siltSound.cos*z]);
}
let siltBand;
function makeSiltBand(){
 const rand=seeded('Silt Sound outer band'),band=[];
 for(let sector=0;sector<6;sector++)for(let i=0;i<18;i++){
  const angle=(sector+rand())*Math.PI/3,radius=.69+.25*rand();
  band.push({pos:siltFix(Math.cos(angle)*8000*radius,(rand()-.5)*820,Math.sin(angle)*6000*radius),size:650+rand()*800});
 }
 return band;
}
let siltGrains;
function makeSiltGrains(){
 const rand=seeded('Silt Sound particulates');
 return Array.from({length:200},()=>[rand()*300,rand()*300,rand()*300,.3+rand()*.55]);
}

function siltSilhouettes(grid){
 const old=flight.siltCells||new Map(),cells=new Map(),pieces=[];
 for(let x=-5;x<=5;x++)for(let y=-5;y<=5;y++)for(let z=-5;z<=5;z++){
  if(x*x+y*y+z*z>36)continue;
  const cell=[grid[0]+x,grid[1]+y,grid[2]+z],key=cell.join('/');
  let rocks=old.get(key);
  if(!rocks){
   rocks=[];const rand=seeded('Silt Sound/'+key);
   // Three shapes per 400 m cube gives about 1,000 in the 800–1,800 m shell.
   for(let i=0;i<3;i++){
    const pos=cell.map(q=>(q+rand())*400);
    const rock={pos,size:10+40*rand(),angle:rand()*Math.PI*2,flip:rand()<.5?-1:1,model:i%2};
    rock.depth=zoneDepth(siltSound,pos);if(rock.depth>0)rocks.push(rock);
   }
  }
  cells.set(key,rocks);pieces.push(...rocks);
 }
 flight.siltCells=cells;return pieces;
}

function updateSiltSound(dt){
 if(!chartedDawnWorlds())return;
 if(!zoneDepth(siltReach,flight.pos)){
  if(flight.siltCell){world=world.filter(e=>!e.siltStone);delete flight.siltDrift;delete flight.siltCell;delete flight.siltCells;delete flight.siltSilhouettes}
  return;
 }
 const grid=flight.pos.map(q=>Math.floor(q/400)),key=grid.join('/');
 if(key!==flight.siltCell){flight.siltSilhouettes=siltSilhouettes(grid);flight.siltCell=key}
 const previous=flight.siltDrift||[],inside=zoneDepth(siltSound,flight.pos)>0;
 if(!inside){
  // An existing piece can drift across the chart boundary alongside the pilot.
  for(const piece of previous){
   if(!piece.entity||piece.entity.dead)continue;
   piece.pos=V.add(piece.pos,V.mul(piece.vel,dt));piece.roll+=dt*piece.spin;
   piece.entity.pos=piece.pos;piece.entity.shelfPitch=piece.roll;
   if(dist(flight.pos,piece.pos)>500)piece.entity.dead=true;
  }
  if(!previous.some(q=>q.entity&&!q.entity.dead))delete flight.siltDrift;
  return;
 }
 const pieces=driftingFragments(previous.slice(),dt,'Silt Sound foreground',10,500,15,3);
 for(let i=0;i<pieces.length;i++){
  const piece=pieces[i];
  if(previous[i]!==piece){
   if(previous[i]?.entity)previous[i].entity.dead=true;
   if(zoneDepth(siltSound,piece.pos)&&!world.some(e=>(e.destination||e.kind==='planet'||e.kind==='station')&&dist(e.pos,piece.pos)<e.r+105)){
    piece.entity=add('rock','Silt Sound shale',piece.pos,{siltStone:true,ore:0,model:(i+7*piece.cycle)%24,scale:piece.size,r:piece.size,spin:0,
     geologySeed:hash('silt/'+i+'/'+piece.cycle),yaw:piece.yaw,shelfPitch:piece.roll,roll:piece.roll});
   }
  }else if(piece.entity){piece.entity.pos=piece.pos;piece.entity.shelfPitch=piece.roll}
 }
 flight.siltDrift=pieces;
}

function drawSiltSound(r,camera,t){
 if(!chartedDawnWorlds())return;
 const eye=camera.eye,gap=dist(eye,siltSound.pos);if(gap>66000)return;
 const visible=(pos,margin=0)=>{const q=r.project(pos);return q.z>0&&q.x>=-margin&&q.x<=1+margin&&q.y>=-margin&&q.y<=1+margin};
 const bandFade=smoothStep(clamp((66000-gap)/16000,0,1));
 for(const w of siltBand??=makeSiltBand()){
  if(!visible(w.pos,.18))continue;
  const light=.041*smoothStep(clamp((dist(eye,w.pos)-600)/2900,0,1))*bandFade;
  if(light>.001)r.glow(w.pos,[light,light*.89,light*.72],w.size);
 }
 const depth=zoneDepth(siltSound,eye);
 for(const rock of flight.siltSilhouettes||[]){
  const range=dist(rock.pos,eye);if(range<800||range>=1800||!visible(rock.pos,.04))continue;
  const fade=smoothStep(clamp((range-800)/160,0,1))*smoothStep(clamp((1800-range)/360,0,1));
  r.card('art/object-rock'+rock.model+'.webp',rock.pos,rock.size,rock.angle,rock.flip,fade*.70*rock.depth);
 }
 if(!depth)return;
 const wrap=q=>q-300*Math.floor((q+150)/300);
 for(const [x,y,z,size] of siltGrains??=makeSiltGrains()){
  const off=[wrap(x-eye[0]+t*.26),wrap(y-eye[1]),wrap(z-eye[2]-t*.35)],range=V.len(off);
  if(range>145||range<5)continue;
  const pos=V.add(eye,off);if(!visible(pos))continue;
  const light=.33*depth*smoothStep(clamp((145-range)/45,0,1))*Math.min(1,(range-5)/15);
  r.glow(pos,[light,light*.94,light*.86],size);
 }
}

const siltFleets={
 scout:{faction:'Outcasts',hull:'Sabre',gun:'Wyrm Type 2',turret:'Dragoon Type 2 Turret',guns:5,mine:'gavel',mines:20,hullPoints:10800},
 hunter:{faction:'Bounty Hunters Guild',hull:'Hammerhead',gun:'Reaver Mk II',turret:'Gunslinger Mk I Turret',guns:6,mine:'mooring',mines:5,hullPoints:7900}
};
function buildSiltPilot(role,slot,pos){
 const spec=siltFleets[role],hull=U.ships.find(ship=>ship.registry===spec.hull),gun=U.guns.findIndex(g=>g.registry===spec.gun);
 const turret=U.guns.findIndex(g=>g.registry===spec.turret),e=makeEnemy(pos,false,slot,{model:hull.model});
 const difficulty=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const hp=Math.round(spec.hullPoints*1.873887*.04*difficulty),shield=Math.round(10127*.15*difficulty);
 return Object.assign(e,{siltRole:role,pilotLevel:18,siltSlot:slot,name:(role==='scout'?'Castaway sounder ':'Guild survey wing ')+(slot+1),
  faction:spec.faction,hullIndex:U.ships.indexOf(hull),vesselClass:hull.name,shield,maxShield:shield,health:hp,maxHealth:hp,
  gunSlots:spec.guns,gunIndex:gun,gunLoadout:Array(spec.guns).fill(gun),turretLoadout:[turret],fitClass:10,
  missileStock:role==='scout'?20:0,launcherIndex:role==='scout'?U.secondaries.findIndex(w=>w.registry==='Catapult'):undefined,
  disruptorIndex:U.secondaries.findIndex(w=>w.registry===(role==='scout'?'Hornet':'Wasp')),disruptorStock:5,cmStock:20,mineStock:spec.mines,mineDelay:8,cargo:{},aggressed:false,retaliating:false,laneTarget:null});
}
function inspectPatrolStores(e,mine){
 const bins=[['launcher/'+e.disruptorIndex,e.disruptorStock],['mine/'+mine,e.mineStock],['countermeasure/spangle',e.cmStock]];
 if(Number.isInteger(e.launcherIndex))bins.unshift(['launcher/'+e.launcherIndex,e.missileStock]);
 const rows=[];
 for(const [id,count] of bins){
  const item=cartridges.get(id);if(!item)continue;
  rows.push(count+' × '+item.name);if(count>0)observeCartridge(item,'Ship scan');
  if(item.type==='launcher')observeWare('launcher',item.index,'Ship scan');
 }
 e.scanReport.magazines=rows.join(', ');
}
function patrolMine(spec,pos,vel,life,safe,ownerSlot,group=false,damageOwner=null){
 const saffron=group==='saffron',claim=group==='claim',packet=group==='packet',aster=group==='aster',owner=world.find(e=>(aster?e.asterSerial:saffron?e.patrolSlot:claim?e.haulSlot:packet?e.packetSlot:group?e.shelfSlot:e.siltSlot)===ownerSlot&&!e.dead);
 const record=aster?{asterMine:spec.id,asterOwner:ownerSlot}:saffron?{saffronMine:spec.id,patrolOwner:ownerSlot}:claim?{claimMine:spec.id,claimOwner:ownerSlot}:packet?{packetMine:spec.id,packetOwner:ownerSlot}:group?{shelfMine:spec.id,shelfOwner:ownerSlot}:{siltMine:spec.id,siltOwner:ownerSlot};
 return add('mine',spec.cartridge,pos,{...record,owner:'npc',ownerId:owner?.id,damageOwner:damageOwner??combatAttackerId(owner),vel,r:1.2,scale:.65,
  life,mineSpec:spec,armedAt:simTime,safeUntil:simTime+safe});
}
function layPatrolMine(e,dt,mine){
 e.mineDelay=Math.max(0,e.mineDelay-dt);
 if(!e.mineStock||e.mineDelay)return;
 const enemy=npcOpponent(e)||(isHostile(e)?flight:null);if(!enemy)return;
 const axis=V.basis(e.yaw,e.pitch,e.roll)[2],delta=V.sub(enemy.pos,e.pos),range=V.len(delta);
 if(range<52||range>155||V.dot(axis,delta)>-.72*range)return;
 const spec=Hardware.mine.find(m=>m.id===mine);
 patrolMine(spec,V.sub(e.pos,V.mul(axis,18)),V.sub(V.mul(e.vel,.3),V.mul(axis,spec.speed)),spec.lifetime,spec.ownerSafe,e.asterSerial??e.patrolSlot??e.haulSlot??e.packetSlot??e.shelfSlot??e.siltSlot,e.asterTrade?'aster':e.saffronPatrol?'saffron':e.claimEscort?'claim':e.walkerPacket?'packet':!!e.shelfRole);
 e.mineStock--;e.mineDelay=12;soundAt('mine',e.pos);
}
function updateSiltPatrol(dt){
 if(!chartedDawnWorlds()||p.mission||p.port||flight.sequence||transit||warp||!zoneDepth(siltSound,flight.pos))return false;
 const state=p.siltPatrol??={wait:20,nextSlot:0};
 const wing=world.filter(e=>e.siltRole&&!e.dead);
 for(const e of wing)layPatrolMine(e,dt,siltFleets[e.siltRole].mine);
 state.wait-=dt;if(state.wait>0)return true;
 state.wait=wing.some(isHostile)?35:20;
 if(wing.length>=4)return true;
 const roll=Math.random(),role=roll<.56?'scout':roll<.63?'hunter':null;
 if(!role)return true;
 const count=role==='scout'?(Math.random()<3/7?1:2):2+Math.floor(Math.random()*2);
 const theta=Math.random()*Math.PI*2,course=[Math.cos(theta),0,Math.sin(theta)],side=[-course[2],0,course[0]];
 const lead=V.add(flight.pos,V.mul(course,1400)),raidGroup='silt/'+state.nextSlot;
 for(let i=0;i<Math.min(count,4-wing.length);i++){
  const pos=V.add(lead,V.add(V.mul(side,i*77),[0,i*16,0]));
  if(!zoneDepth(siltSound,pos)||world.some(q=>!q.dead&&['planet','station','hole','gate','rock'].includes(q.kind)&&dist(q.pos,pos)<q.r+60))continue;
  const e=buildSiltPilot(role,state.nextSlot++,pos);if(role==='hunter'&&raidGroup!=='silt/'+e.siltSlot)e.pilotLevel=17;
  e.raidGroup=raidGroup;e.yaw=Math.atan2(-course[0],-course[2]);e.vel=V.mul(course,-130);
 }
 return true;
}
function saveSiltPatrol(){
 const state=p.siltPatrol;if(!state)return;
 if(!chartedDawnWorlds()||p.port){delete p.siltPatrol;return}
 state.ships=world.filter(e=>e.siltRole&&!e.dead).map(e=>({...combatShipSnapshot(e),role:e.siltRole,slot:e.siltSlot,pilotLevel:e.pilotLevel,raidGroup:e.raidGroup,
  missileStock:e.missileStock,mineStock:e.mineStock,mineDelay:e.mineDelay,retaliating:e.retaliating,aggressed:e.aggressed}));
 state.mines=world.filter(e=>e.siltMine&&!e.dead).map(e=>({id:e.siltMine,owner:e.siltOwner,damageOwner:e.damageOwner,pos:e.pos.slice(),vel:e.vel.slice(),life:e.life,safe:Math.max(0,e.safeUntil-simTime)}));
}
function restoreSiltPatrol(restore,arrival){
 const state=p.siltPatrol;if(!state)return;
 if(!chartedDawnWorlds()||!restore||arrival||p.port){delete p.siltPatrol;return}
 for(const {role,slot,...saved} of state.ships||[]){
  if(!siltFleets[role]||!saved.pos?.every(Number.isFinite))continue;
  const e=Object.assign(buildSiltPilot(role,slot,saved.pos),saved);
  if(saved.pilotLevel==null&&role==='hunter'&&saved.raidGroup&&saved.raidGroup!=='silt/'+slot)e.pilotLevel=17;
 }
 for(const mine of state.mines||[]){
  const spec=Hardware.mine.find(m=>m.id===mine.id);if(spec)patrolMine(spec,mine.pos,mine.vel,mine.life,mine.safe,mine.owner,false,mine.damageOwner);
 }
}
