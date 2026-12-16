import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Azure Coast to Heartwater crossing bends around Hoshin’s star in both directions',()=>{
 const {run}=game();
 run(`p=newPilot('register');p.hoshinSurvey=1;arrive('New Tokyo');
 const gateTo=name=>world.find(e=>e.kind==='gate'&&e.destination===name);
 const a=gateTo('Kyushu'),b=gateTo('Honshu'),sun=hazardZones.find(z=>z.star===hoshinSun);
 const safeLeg=(start,end)=>{
  flight.pos=start.pos.slice();flight.speed=565;
  const fix=autopilotObstacle(end,flight);
  return flight.orbitalDetour&&fix&&segmentGap(flight.pos,fix,sun.pos)>sun.star.lethalRadius;
 };`);
 assert.ok(run("sun&&a&&b&&segmentGap(a.pos,b.pos,sun.pos)<sun.star.lethalRadius"));
 assert.ok(run('safeLeg(a,b)&&safeLeg(b,a)'));
});

test('course planning reads the companion’s offset heat boundary and leaves a clear leg alone',()=>{
 const {run}=game();
 run(`world=[];const heat=[12000,0,0],goal={pos:[25000,0,0]};
 hazardZones=[{kind:'stellar atmosphere',pos:[12000,0,6000],r:4100,star:{lethalCenter:heat,lethalRadius:3500}}];
 flight.pos=[0,0,0];flight.speed=500;
 const bend=autopilotObstacle(goal,flight),clearance=segmentGap(flight.pos,bend,heat),detour=flight.orbitalDetour;
 flight.pos=[0,0,-10000];goal.pos=[25000,0,-10000];const clear=autopilotObstacle(goal,flight);`);
 assert.ok(run('detour&&clearance>3500&&!clear&&!flight.orbitalDetour'));
});
