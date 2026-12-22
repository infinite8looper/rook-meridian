import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('the two transformer crowns clear every rotor angle and stay within the collision budget',()=>{
 const run=game(),[rotor,near,phone,far]=run('[Models.gateRotor(),Models.gate(),Models.compactGate(),Models.distantGate()]');
 const dimensions=m=>{
  let radius=0,depth=0,bore=Infinity,extent=0;
  for(let i=0;i<m.p.length;i+=3){
   const x=m.p[i],y=m.p[i+1],z=m.p[i+2],r=Math.hypot(x,y);
   extent=Math.max(extent,Math.hypot(r,z));
   radius=Math.max(radius,r);depth=Math.max(depth,Math.abs(z));bore=Math.min(bore,r);
  }
  return {radius,depth,bore,extent};
 };
 const sweep=dimensions(rotor);
 assert.ok(sweep.bore>1.79&&sweep.radius<1.93);
 assert.ok(near.p.length>phone.p.length&&phone.p.length>far.p.length);
 for(const m of [near,phone,far]){
  const {extent,depth,bore}=dimensions(m);
  assert.ok(extent<2.7&&depth<.405&&bore>1.80);
  assert.ok(m.n.every(Number.isFinite)&&m.n.length===m.p.length);
  // Each face is either in front of / behind the rotor, or lies
  // completely outside its swept cylinder along a separating axis.
  for(let i=0;i<m.p.length;i+=9){
   const [x,y,z,u,v,w,r,s,t]=m.p.slice(i,i+9);
   if(Math.min(z,w,t)>sweep.depth||Math.max(z,w,t)<-sweep.depth)continue;
   const d=Math.hypot(x,y);
   assert.ok(Math.min(d,(u*x+v*y)/d,(r*x+s*y)/d)>sweep.radius);
  }
 }
});

test('the missile panel distinguishes seeker lock from what the launcher can actually fire',()=>{
 const run=game();
 run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();flight.charge=0;flight.cruise=false;
   const hostile=makeEnemy([0,0,340]);p.secondary=0;p.missiles=0;flight.missileCD=2;`);
 assert.equal(run('missileReadiness(hostile)'),'MISSILE READY');
 assert.equal(run('missilePanelStatus(hostile)'),'MISSILE RACK EMPTY');
 assert.equal(run('p.missiles=1;flight.missileCD=.03;missilePanelStatus(hostile)'),'RELOADING 0.1 S');
 assert.equal(run('flight.missileCD=0;flight.cruise=true;missilePanelStatus(hostile)'),'CRUISE INTERLOCK');
 assert.equal(run('flight.cruise=false;missilePanelStatus(hostile)'),'MISSILE READY');
 assert.equal(run('hostile.pos[2]=-340;missilePanelStatus(hostile)'),'AIM FORWARD');
 assert.equal(run('p.secondary=-1;missilePanelStatus(hostile)'),'NO LAUNCHER FITTED');
});

test('the recorded incoming call asks for countermeasures only if the pilot has a cartridge',()=>{
 const run=game();
 for(const [stock,message] of [[0,'Incoming missile.'],[1,'Incoming missile. Deploy countermeasures.']]){
  assert.equal(run('p.cm='+stock+';incomingMissileWarning()'),message);
  assert.match(run("VoiceBank.clips[VoiceBank.key(incomingMissileWarning(),'Ship computer')]"),/^assets\/voices\/.+\.mp3$/);
 }
});
