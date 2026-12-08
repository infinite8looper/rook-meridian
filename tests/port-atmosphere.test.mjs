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

test('water covers the open channel and stays off the tower, moored ferry, quay and bollards',()=>{
 const {run}=game();
 assert.ok(run(`portWaterContains(portAtmospheres['ember-rest'],620,360)
  &&portWaterContains(portAtmospheres['ember-rest'],940,495)
  &&!portWaterContains(portAtmospheres['ember-rest'],620,296)
  &&!portWaterContains(portAtmospheres['ember-rest'],742,310)
  &&portWaterContains(portAtmospheres.industrial,410,235)
  &&!portWaterContains(portAtmospheres.industrial,96,222)
  &&!portWaterContains(portAtmospheres.industrial,952,287)`));
});

test('the projected wave travels across open water, preserving a soft far horizon',()=>{
 const {run}=game();
 run(`const flow=(x,y,t)=>{const f=[];portWaterWave(x,y,t,portWaterSurveys['ember-rest'],480,.35,f);return f};
 const phases=[0,.33,.66,1].map(t=>flow(800,455,t));
 const distant=[0,.33,.66,1].map(t=>flow(800,281,t));`);
 assert.ok(run('phases.every(f=>f.every(Number.isFinite)) && phases.some((f,i)=>i&&Math.abs(f[1]-phases[0][1])>1)'));
 assert.ok(run('phases.some((f,i)=>i&&Math.abs(f[2]-phases[0][2])>.15) && distant.every(f=>f[2]===0)'));
 assert.ok(run('flow(820,455,1)[2]!==flow(800,455,1)[2] && flow(800,455,1).join()===phases[3].join()'));
});

test('each quay light falls on open water clear of the sun and has its own reflection channel',()=>{
 const {run}=game();
 assert.ok(run(`['industrial','ember-rest'].every(key=>{
  const p=portAtmospheres[key],{lamps,sun}=p.waterSurvey;
  return lamps.length===3&&lamps.every(({source:[x,y],trail:[start,end,spread]},i)=>{
   const inside=portWaterContains(p,x,(start+end)/2);
   return y<start&&end>start&&spread>0&&inside&&Math.abs(x-p.size[0]*sun)>spread+8
    &&lamps.every((other,j)=>j===i||Math.abs(other.source[0]-x)>spread+other.trail[2]+2);
  });
 })`));
});
