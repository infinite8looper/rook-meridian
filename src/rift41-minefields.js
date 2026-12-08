'use strict';

const rift41GlobalGrid={name:'Stellar Grave fragments',pos:[308,0,236],sizes:[10,60,60,30,30,60],global:true};
const rift41Fields=[
 {name:'Northeast minefield',pos:[7242,0,-14193],sizes:[10,60,60,30,30,60,0,0]},
 {name:'Western minefield',pos:[-14033,0,-8740],sizes:[0,60,60,0,30,60,0,0]}
];
// Position measured in half-cubes, followed by the source X/Y/Z orientation.
const rift41Stencil=[
 [[.6,.2,-.2],[35,10,20]],[[.2,.8,.3],[45,20,0]],[[.4,-.7,-.2],[15,90,120]],
 [[-.2,-.1,-.6],[105,160,25]],[[.5,-.2,-.6],[75,30,70]],[[-.7,.4,-.4],[75,30,70]],
 [[-.2,.6,.6],[105,160,25]],[[-.5,-.2,.6],[75,30,70]]
];
function riftRockBasis(angles){
 const [x,y,z]=angles.map(n=>n*Math.PI/180),cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
 return [[cz*cy,sz*cy,-sy],[cz*sy*sx-sz*cx,sz*sy*sx+cz*cx,cy*sx],[cz*sy*cx+sz*sx,sz*sy*cx-cz*sx,cy*cx]];
}
// The game indexes the grid in the system coordinate frame before choosing
// occupancy and independent quarter turns about X, Y and Z with the CRT LCG.
function rift41Cube(center,empty=.2,angles=null){
 const [x,y,z]=center.map(n=>Math.trunc(n+Math.sign(n)*.1));
 const ax=Math.abs(x)>>>7,ay=Math.abs(y)>>>7,az=Math.abs(z)>>>7;
 if(ax>=1024||ay>=512||az>=1024)return null;
 const id=(((ax|(x<0?1024:0))<<21)|((az|(z<0?1024:0))<<10)|ay|(y<0?512:0))>>>0;
 if(!id)return null;
 let seed=id;
 const draw=()=>{seed=(Math.imul(seed,214013)+2531011)>>>0;return seed>>>16&32767};
 for(let warm=(draw()>>>13)&3;warm>0;warm--)draw();
 if(draw()/32768<empty)return null;
 return {id,basis:riftRockBasis([draw()>>>13,draw()>>>13,draw()>>>13].map((n,i)=>angles?angles[i][n]:90*n))};
}
const riftRowAxes=rift41Stencil.map(row=>riftRockBasis(row[1]));
function riftFixedPiece(field,cube,center,key,i){
 const diameter=field.sizes[i],r=diameter?diameter/2:(field.spikeRadius||30.41);
 const stone=field.stones?.[i],axes=stone?.axes||riftRowAxes[i];
 const pos=mountToWorld(stone?.offset||rift41Stencil[i][0],center,cube.basis,(field.grid||400)/2);
 const name=diameter?(field.rockName||(field.ice?'Glacial fragment':'Planetary fragment')):field===newgateField?'Custody perimeter spike':'Mined-out spike';
 return {name,kind:'rock',pos,ice:!!diameter&&!!field.ice,rift5Field:!!field.ice,riftFill:field.fill,riftFixed:true,riftGlobalRock:!!field.global,
  riftCubeKey:key,riftCubeCenter:center,riftAxes:axes.map(axis=>worldWeaponAxis(axis,cube.basis)),
  mineField:diameter?undefined:field,riftSpike:diameter?undefined:cube.id+'/'+i,fieldRock:true,ore:0,hp:Infinity,r,scale:r,model:(cube.id+i)%24};
}
function buildRiftMineSpike({mesh,tube}){
 const spike=mesh(),axes=V.basis();
 // Six radial points span the measured 60.8 m. The small dark core and
 // scored steel sleeve distinguish a fixed mine from the surrounding rubble.
 for(const axis of axes)for(const sign of [-1,1]){
  const d=V.mul(axis,sign),at=n=>V.mul(d,n);
  tube(spike,at(0),at(4.8),4.4,3.8,'#454444',7);
  tube(spike,at(4.1),at(16.2),3.7,2.15,'#695d4c',6);
  tube(spike,at(14.8),at(17.4),2.35,2.05,'#998268',6);
  tube(spike,at(17.1),at(30.4),1.98,.12,'#554c44',6);
 }
 spike.p=spike.p.map(v=>v/30.41);
 return spike;
}
function setupRift41Minefields(){
 const offset=chartedNewgate()?[0,0,0]:nativeWreckCharts[p.system].offset;
 flight.riftFieldOffset=offset;
 if(chartedNewgate()){
  const zone={spec:newgateField,pos:newgateField.pos,r:newgateField.r,name:newgateField.name,kind:'minefield',newgate:true};
  flight.riftFieldZones=[zone];hazardZones.push(zone);
 }else if(chartedRift5()){
  flight.riftFieldZones=rift5Fields.map(field=>({name:field.name,kind:field.sizes.includes(0)?'minefield':'asteroid field',
   rift5Field:field,spec:field,pos:V.add(field.pos,offset),r:field.r}));
  hazardZones.push(...flight.riftFieldZones);
 }else if(chartedRift41()){
  const mines=rift41Fields.map(field=>({name:field.name,kind:'minefield',rift41Field:field,spec:field,pos:V.add(field.pos,offset),r:8000}));
  hazardZones.push(...mines);
  flight.riftFieldZones=[...mines,{spec:rift41GlobalGrid,pos:rift41Fragments.pos,r:rift41Fragments.radius}];
 }else if(chartedOuterWrecks()&&nativeWreckCharts[p.system].fixedFields){
  flight.riftFieldZones=nativeWreckCharts[p.system].fixedFields.map(spec=>({spec,pos:V.add(spec.pos,offset),r:spec.r}));
 }else return;
 if(p.riftMineState&&(p.riftMineSystem||'Omega-41')!==p.system){delete p.riftMineState;delete p.riftMineSystem}
 flight.riftResumeAt=simTime;flight.riftCells=new Map();flight.riftMines=new Set();delete flight.riftCellKey;delete flight.riftDust;
}
function populateRiftMineCells(ships=[flight,...world.filter(isFlightVessel)]){
 const visits=[],offset=flight.riftFieldOffset;
 for(const ship of ships){
  if(ship.npcLane||ship===flight&&transit)continue;
  // Remote pilots need the whole mine's sensor and their collision hull.
  // Only the player also needs all the asteroid scenery to the fill distance.
  for(const z of flight.riftFieldZones){
   const reach=ship===flight?(z.spec.fill||1400):480+vesselReach(ship);
   if(dist(ship.pos,z.pos)>=z.r+reach)continue;
   let at=V.sub(ship.pos,offset),extent=reach;
   if(z.newgate){
    // Rebuild the same cells anywhere in this streaming bucket, including
    // immediately after Continue. The half-diagonal covers every observer.
    at=at.map(n=>(Math.floor(n/100)+.5)*100);
    extent+=50*Math.sqrt(3);
   }
   visits.push({z,at,reach:extent});
  }
 }
 const key=visits.map(v=>v.at.map(n=>Math.floor(n/100)).join('/')).join('|')||'away';
 if(key===flight.riftCellKey)return;
 flight.riftCellKey=key;
 const active=new Set(),cells=flight.riftCells;
 for(const {z,at,reach} of visits){
  const field=z.spec,size=field.grid||400,origin=at.map(n=>Math.floor(n/size)),depth=Math.ceil(reach/size);
  for(let x=-depth;x<=depth;x++)for(let y=-depth;y<=depth;y++)for(let h=-depth;h<=depth;h++){
   const center=[origin[0]+x,origin[1]+y,origin[2]+h].map(n=>(n+.5)*size);
   if(dist(center,at)>reach||dist(center,field.pos)>=z.r)continue;
   if(field.contains&&!field.contains(center))continue;
   const worldCenter=V.add(offset,center);
   if(field.global&&rift41Fragments.excluded(worldCenter,0))continue;
   const key=center.join('/');active.add(key);
   if(cells.has(key))continue;
   const cube=rift41Cube(center,field.empty??(field.global ? .5 : .2),field.turns),entities=[];cells.set(key,entities);
   if(!cube)continue;
   for(let i=0;i<field.sizes.length;i++){
    const row=riftFixedPiece(field,cube,worldCenter,key,i);
    const e=add('rock',row.name,row.pos,row);
    if(!field.sizes[i]){
     e.damageId='rock/'+p.system+'/'+e.riftSpike;flight.riftMines.add(e);
     const saved=p.riftMineState?.[e.riftSpike];
     if(saved){e.nextPulse=flight.riftResumeAt+saved.wait;e.lastEntry=saved.axis;e.inside=saved.inside}
    }
    entities.push(e);
   }
  }
 }
 let removed=false;
 for(const [key,entities] of cells)if(!active.has(key)){
  for(const e of entities){e.dead=true;flight.riftMines.delete(e)}
  cells.delete(key);removed=true;
 }
 if(removed)world=world.filter(e=>!e.riftFixed||!e.dead);
 delete p.riftMineState;
}
function riftMobileRocks(dt){
 const local=V.sub(flight.pos,flight.riftFieldOffset);
 const zone=flight.riftFieldZones.find(z=>z.rift5Field?z.spec.contains(local):z.rift41Field&&dist(z.pos,flight.pos)<z.r);
 if(flight.riftDustZone!==zone){
  if(flight.riftDust?.length)world=world.filter(e=>!e.riftDust);
  delete flight.riftDust;flight.riftDustZone=zone;
 }
 if(!zone)return;
 const field=zone.spec,previous=flight.riftDust||[];
 const pieces=driftingFragments(previous.slice(),dt,zone.name,10,150,field.driftSpeed??10,field.driftSpin??2);
 for(const [i,piece] of pieces.entries()){
  const inside=field.contains?field.contains(V.sub(piece.pos,nativeWreckCharts[p.system].offset)):dist(piece.pos,zone.pos)<=zone.r;
  if(previous[i]!==piece&&previous[i]?.entity)previous[i].entity.dead=true;
  if(!inside){if(piece.entity){piece.entity.dead=true;delete piece.entity}continue}
  if(piece.entity){piece.entity.pos=piece.pos;piece.entity.shelfPitch=piece.roll;continue}
  piece.entity=add('rock',field.ice?'Drifting ice crystal':'Loose planetary fragment',piece.pos,{riftDust:true,ice:!!field.ice,r:piece.size,scale:piece.size,model:(i+3*piece.cycle)%24,yaw:piece.yaw,shelfPitch:piece.roll,ore:0});
 }
 flight.riftDust=pieces;
}
function riftMineTriggerRadius(mine){return mine.mineField?.trigger??(mine.rift5Field?80:100)}
function riftMineIntruder(e,center,radius=100){
 const pilot=e===flight,gap=dist(e.pos,center);
 if(gap<radius)return true;
 if(gap>radius+(pilot?pilotModelRadius()+6:vesselReach(e)))return false;
 let touches=false;
 visitGuidedFuseBody(e,(mesh,pos,axes,k)=>{if(!touches)touches=!!closestMineMesh(mesh,pos,axes,k,center,radius)},(pos,r)=>{if(dist(pos,center)<radius+r)touches=true});
 return touches;
}
const riftMineBlast={...retailGunDamage(2000),radius:200,warheadEnergy:0};
function pulseRiftMine(mine){
 mine.nextPulse=simTime+2;
 const blast=mine.mineField?.blast||(mine.rift5Field?rift5MineBlast:riftMineBlast);
 const flare=V.add(mine.pos,V.mul(mine.lastEntry,mine.mineField?.flashOffset??(mine.rift5Field?60:80)));
 effect3D('detonation',flare,200);burst(flare,'#f5af68',24,60);soundAt('explosion',flare,{size:42});
 const shot={id:mine.id,source:mine.id,damageOwner:mine.damageId,pos:mine.pos,vel:[0,0,0],who:'enemy',mineBlast:true,weaponKind:'explosive',...blast};
 distributeAreaBlast(areaBlastEvent(shot,blast,mine.pos));
}
function updateRift41Minefields(dt){
 if(!flight.riftCells)return;
 const ships=[flight,...world.filter(isFlightVessel)];
 populateRiftMineCells(ships);riftMobileRocks(dt);
 if(!flight.riftMines.size||mode!=='flight')return;
 for(const mine of flight.riftMines){
  let inside;
  for(const e of ships)if(riftMineIntruder(e,mine.pos,riftMineTriggerRadius(mine))){
   const id=e===flight?'pilot':combatAttackerId(e);(inside??=[]).push(id);
   if(!mine.inside?.includes(id))mine.lastEntry=V.unit(V.sub(e.pos,mine.pos));
  }
  mine.inside=inside;
  if(inside&&simTime+1e-8>=(mine.nextPulse??0))pulseRiftMine(mine);
 }
}
function saveRift41Minefields(){
 if(!flight?.riftMines||!chartedRift41()&&!chartedRift5()&&!chartedNewgate()){delete p.riftMineState;delete p.riftMineSystem;return}
 if(flight.riftCellKey==null)return;
 const records={};
 for(const e of flight.riftMines){
  const wait=Math.max(0,(e.nextPulse||0)-simTime);
  if(wait||e.inside?.length)records[e.riftSpike]={wait,axis:e.lastEntry,inside:e.inside};
 }
 if(Object.keys(records).length){p.riftMineState=records;p.riftMineSystem=p.system}
 else {delete p.riftMineState;delete p.riftMineSystem}
}
