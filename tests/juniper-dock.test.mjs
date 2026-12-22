import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function approach(){
 const run=game();
 run(`p.system='Tau-29';spawnLocal();
  const relay=laneRoutePort('Shinkaku Station'),rot=V.basis(relay.yaw,relay.pitch,relay.roll);
  const at=(x,y,z)=>mountToWorld([x,y,z],relay.pos,rot,1);
  const mesh=Landmarks.hollowProcessingWorks(),frame=berthFrame(relay);
  const hit=(x,y)=>berthSurface(relay,at(x,y,-160),rot[2],130)?.distance;
 `);
 return run;
}

test('Juniper tank jackets, watch cabin and new light housings are physical, leaving the landing throat clear',()=>{
 const run=approach();
 for(const [x,y,min,max] of [[48,-5,70,73],[-48,-5,70,73],[-78,-2,77,81],[0,11.6,38,39],[0,0,72,82]]){
  const d=run('hit('+x+','+y+')');
  assert.ok(d>=min&&d<=max,JSON.stringify([x,y,d]));
 }
 run(`const craft={...flight,direction:rot,yaw:relay.yaw,pitch:relay.pitch,roll:relay.roll};
   const enter=fittedPilotSweep(frame.exit,frame.inside,craft);
   const leave=fittedPilotSweep(frame.inside,frame.exit,craft);`);
 assert.ok(run('!berthBodyContact(relay,enter.mesh)&&!berthBodyContact(relay,leave.mesh)'));
 assert.ok(run('mesh.p.every(Number.isFinite)&&mesh.n.every(Number.isFinite)&&mesh.n.length===mesh.p.length'));
 // The corners of the enclosing box are empty. Measure the actual vertices.
 assert.ok(run(`mesh.p.every((x,i,v)=>i%3!==0||Math.hypot(x,v[i+1],v[i+2])<=relay.r)`));
});

test('Juniper warning lights pulse on approach and stay behind the pilot on departure',()=>{
 const run=approach();
 run(`function lamps(z,t){
  const lights=[];
  juniperWorkLights(relay,{cam:{eye:at(0,0,z)},glow:(...a)=>lights.push(a)},rot,t);
  return lights;
 }`);
 assert.ok(run('lamps(-248,0).length>10&&lamps(-248,0)[1][2]>lamps(-248,1)[1][2]'));
 assert.ok(run('!lamps(-99,0).length&&!lamps(250,0).length&&!lamps(-4000,0).length'));
});
