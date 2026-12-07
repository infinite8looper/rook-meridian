import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the receiving flare develops on the ship, survives the tunnel fade, and resumes at its saved phase',()=>{
 const {run}=game();
 run(`arrive('Texas');const h=laneRoutePort('hole:New York');flight.pos=h.pos.slice();transitStart(h);updateFlight(7);
  const cards=()=>{const result=[];renderHoleEmergence({card:(tile,pos,width,angle,flip,alpha)=>{result.push({tile,pos,width,alpha})}},transit);return result};
  const sample=()=>JSON.stringify(cards());`);
 assert.equal(run('cards().length'),0);
 run('updateFlight(3.12);');
 assert.ok(run(`const onset=cards();onset.length>16&&onset.every(c=>c.width===40&&c.alpha>0&&c.alpha<=1&&c.tile.startsWith('hole-activation/exit-'))`));
 run('updateFlight(.35);');
 assert.equal(run('jumpPresentation().opacity'),0);
 assert.equal(run('cards().length'),44);
 assert.ok(run(`cards().every(c=>Math.abs(V.dot(V.sub(c.pos,flight.pos),flight.direction[1]))<1e-6)`));
 const mid=run('save();sample()');
 run("startPilot('free')");
 assert.equal(run('sample()'),mid);
 run('updateFlight(1.5)');
 assert.equal(run('cards().length'),0);
});
