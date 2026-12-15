// Look across each gate from outside the bore. Let the ordinary mail
// roster open it and move the ship. Reload before and after release.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export function watchPostGate(origin,folder){
 const {run}=game(),tick=s=>run(s,120000);
 tick(`Math.random=seeded('Letters');
  mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('Cambridge');
  const origin='${origin}',door=()=>laneRoutePort('gate:'+origin);
  const targetPort=laneRoutePort(origin==='New London'?'Cardiff Mining Facility':'Battleship Broadland');
  const basis=V.basis(door().yaw,door().pitch,door().roll);
  const sign=V.dot(basis[2],V.sub(targetPort.pos,door().pos))>0?1:-1;
  const eye=mountToWorld([570,128,460*sign],door().pos,basis,1);
  const at=mountToWorld([0,0,140*sign],door().pos,basis,1);
  const aim=V.unit(V.sub(at,eye)),yaw=Math.atan2(aim[0],aim[2]),pitch=Math.asin(aim[1]);
  Object.assign(flight,{pos:eye,vel:[0,0,0],throttle:0,speed:0,yaw,pitch,roll:0,controlBank:0,direction:V.basis(yaw,pitch)});
  let impacts=0,t=0,postClearance=Infinity;
  const impact=resolveHullImpact;
  resolveHullImpact=(...args)=>{impacts++;return impact(...args)};
  function watch(until){
   while(t<until-1e-7){
    gameClock+=.05;updateFlight(.05);t+=.05;
    const ship=mailShip();
    if(!ship)continue;
    postClearance=Math.min(postClearance,dist(flight.pos,ship.pos));
    if(ship.driftRun.exit&&V.len(V.cross(basis[2],V.sub(ship.pos,door().pos)))>.01)throw Error('Ship off gate axis');
   }
  }
  function arrangement(){
   return JSON.stringify([flight.pos,flight.yaw,flight.pitch,builtGateDoorTime(door()).toFixed(5),mailShip()?.pos,mailShip()?.cargo,mailShip()?.driftRun]);
  }`);
 function pilot(label){
  const before=tick('arrangement()'),save=tick('save();localStorage.getItem(slotKey(p.slot))');
  if(folder)writeFileSync(join(folder,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(save)})+'\n',{flag:'wx'});
  tick("doAction('slot:'+p.slot)");
  assert.equal(tick('arrangement()'),before,label);
 }
 tick('watch(2.25)');
 assert.ok(tick('!mailShip()&&builtGateDoorTime(door())>2'));
 pilot('watch');
 tick('watch(8.5)');
 assert.ok(tick('mailShip().driftRun.exit&&mailShip().driftRun.origin===origin&&canScanShip(mailShip())'));
 pilot('release');
 tick('watch(17)');
 assert.ok(tick('!mailShip().driftRun.exit&&canScanShip(mailShip())'));
 tick("doAction('log');doAction('longhand:scan');doAction('contactwing:'+mailShip().id)");
 assert.ok(tick('mailShip().scanReport&&flight.auto===mailShip().id'));
 assert.equal(tick('impacts'),0);
 return tick('postClearance');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const folder=process.argv[2];assert.ok(folder,'Supply a fresh pilot directory');
 mkdirSync(folder,{recursive:true});
 console.log(watchPostGate(process.argv[3]||'New London',folder));
}
