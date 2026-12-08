import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('individual harbor windows switch on repeatable irregular schedules without a group flash at the clock boundary',()=>{
 const {run}=game();
 run(`const a={phase:3,period:34,seed:817},b={...a,seed:240};
 const samples=lamp=>Array.from({length:548},(_,i)=>portWindowDarkness(lamp,i*.25));
 const curve=samples(a),other=samples(b);`);
 assert.equal(run('curve.join()'),run('samples(a).join()'));
 assert.ok(run('curve.some((x,i)=>x===1&&other[i]===0)&&curve.some((x,i)=>x===0&&other[i]===1)'));
 assert.ok(run('curve.slice(0,136).join()!==curve.slice(136,272).join()'));
 assert.ok(run('curve.some(x=>x>0&&x<1)&&curve.every(x=>x>=0&&x<=1)'));
 assert.ok(run('portWindowDarkness(a,31-.01)===0&&portWindowDarkness(a,31+.01)===0'));
});

test('every painted planetary horizon has local motion and both harbor routes turn outside the photograph',()=>{
 const {run}=game();
 assert.equal(run('Object.keys(portAtmospheres).sort().join()'),'capital,cloud,desert,ember-rest,ice,industrial,ocean,terran,volcanic');
 assert.ok(run(`Object.values(portAtmospheres).every(p=>p.regions.length||p.spindrift?.length)`));
 assert.ok(run(`['industrial','ember-rest'].every(key=>{
  const scene=portAtmospheres[key],xs=scene.boat.route.map(q=>q[0]);
  return Math.min(xs[0],xs[3])<0&&Math.max(xs[0],xs[3])>scene.size[0]&&scene.windows.length>1;
 })`));
});
