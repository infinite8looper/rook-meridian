import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function scene(){
 const {run}=game();run(`arrive('Unknown Gamma');flight.view='cockpit';
 const sun=world.find(e=>e.gammaStar==='companion');
 const west=V.add(sun.pos,[-25000,0,85000]),eyeDir=V.unit(V.sub(sun.pos,west));
 const camera={eye:west.slice(),basis:lookAt(west,sun.pos).basis},w=1440,h=900;
 const lens=[.8,.5],r={cam:camera,lens,project(p){
  const delta=V.sub(p,camera.eye),b=camera.basis,z=V.dot(delta,b[2]);
  return {x:.5+.5*V.dot(delta,b[0])/(lens[0]*Math.max(.01,z)),y:.5-.5*V.dot(delta,b[1])/(lens[1]*Math.max(.01,z)),z}
 }};
 const frame=t=>gammaLensFrame(r,w,h,sun,t);
 function pointAt(eye,at){camera.eye=eye.slice();camera.basis=lookAt(eye,at).basis}
 `);return run;
}

test('the original ten faint ghosts lie along three times the sun-to-centre vector',()=>{
 const run=scene();
 assert.deepEqual(Array.from(run("gammaLensLayout({x:360,y:450,half:100,fade:1},w,h).map(f=>Math.round(f.x*10)/10)")),[500.4,511.2,586.8,597.6,716.4,867.6,954,975.6,986.4,1062]);
 assert.deepEqual(Array.from(run("gammaLensLayout({x:360,y:450,half:100,fade:1},w,h).map(f=>f.half)")),[100,90,120,50,90,40,60,150,50,50]);
 run("frame(0);const centered=frame(2);pointAt(west,V.add(sun.pos,[27000,0,0]));const offset=frame(3)");
 assert.ok(run('centered.fade<1e-10&&Math.abs(1-centered.visibility)<1e-8&&offset.fade===1&&offset.zone===0&&offset.half>=15&&offset.half<=100'));
});
test('arrival eclipses the companion and the artifact belt blocks camera-to-star segments for two seconds',()=>{
 const run=scene();
 run(`const hole=laneRoutePort('hole:Omicron Gamma'),gammu=laneRoutePort('Gammu');
  const belt=gammaFieldObscures(hole.pos,sun.pos),ray=V.unit(V.sub(sun.pos,hole.pos)),
    solid=!gammaSampleVisible(hole.pos,ray,dist(sun.pos,hole.pos),[gammu]);
  frame(0);frame(2);pointAt(hole.pos,sun.pos);const entering=frame(2.5);const hidden=frame(4);
  pointAt(west,sun.pos);const emerging=frame(4.5);const clear=frame(6);
 `);
 assert.ok(run('belt&&solid&&entering.zone===.25&&hidden.visible===0&&emerging.zone===.75&&clear.visible===1'));
});
test('a transiting hull masks only the stellar samples it covers, then clears on source clocks',()=>{
 const run=scene();
 run(`frame(0);frame(2);
  const blocker=add('planet','Occlusion fixture',V.mix(west,sun.pos,.5),{r:4100,scale:4100});
  const partial=frame(2.125),partialCenter=partial.samples[0];
  blocker.r=7000;const obscured=frame(3.3);
  const blockedIntensity=obscured.half,closedCenter=obscured.samples[0];
  blocker.dead=true;const uncovering=frame(3.425),uncoverCenter=uncovering.samples[0],visible=frame(5);
 `);
 assert.ok(run('Math.abs(partialCenter-.5)<1e-8&&partial.visibility>.3&&partial.visibility<1'));
 assert.ok(run('blockedIntensity===0&&closedCenter===0&&Math.abs(uncoverCenter-.5)<1e-8&&Math.abs(1-visible.visibility)<1e-8'));
});
