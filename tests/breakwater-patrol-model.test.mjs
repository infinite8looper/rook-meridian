import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

// The live equipment survey before replacing the sealed aft bulkhead.
// Each seat records the contact point followed by its unit surface normal.
const seats={
  0:[0.23551,-0.11913,0.83666,0.65181,-0.73307,0.19428],
  1:[-0.24,-0.11558,0.83666,-0.65214,-0.73344,0.19179],
  2:[1.26909,-0.52265,-1.26933,0.41489,0.90987,0],
  3:[-1.27922,-0.52727,-1.27515,-0.41489,0.90987,0],
  4:[-0.01064,0.22018,0.84325,0,0.9812,0.19299],
  t0:[-0.00937,0.6195,-1.87675,0,1,0],
  shield:[-0.00937,0.40553,-1.20068,0,0.99951,0.03122],
  thruster:[-0.01039,-0.59235,-1.71996,0,-0.99994,-0.01111],
  mine:[-0.46682,0.35855,-1.86915,-0.85434,-0.5161,0.06116],
  countermeasure:[0.46699,0.35881,-1.86941,0.85434,-0.5161,0.06116],
  launcher:[-0.01064,0.22018,0.84325,0,0.9812,0.19299],
  torpedo:[-0.01064,-0.14705,1.04234,0,-0.9796,0.20093],
};

function patrol(){
  const {run}=game();
  run(`const index=Models.shipIndex('Larch Defender'),m=Models.ship(index);
       const patrol={...issueLarchFighter(false),model:index};`);
  return run;
}

test('Breakwater patrol skin preserves the flight envelope and all twelve removable fittings',()=>{
  const run=patrol();
  const round=values=>Array.from(values,v=>+v.toFixed(5));
  assert.deepEqual(round(run('[...contactTree(m).lo,...contactTree(m).hi]')),
    [-1.7633,-.894,-2.18351,1.7633,.6195,1.62849]);
  for(const key in seats){
    const seat=run(`commandSeat(patrol,'${key}')`);
    assert.deepEqual(round([...seat.surface,...seat.normal]),seats[key],key);
  }
  assert.equal(run('Models.ship(index)===m'),true);
  assert.ok(run('m.wearPanelCount>50 && m.p.length/9 < 8500'));
});

test('both nozzles have an open exit and a recessed hot throat across the plume footprint',()=>{
  const run=patrol();
  const jets=run(`m.exhaust.map(({x,y,z,r})=>{
    const samples=[];
    for(const d of [0,.5,.9])for(let i=0;i<(d?24:1);i++){
      const a=i*Math.PI/12,point=[x+d*r*Math.cos(a),y+d*r*Math.sin(a),z];
      samples.push([meshContact(m,point,[0,0,-1])?.distance,meshContact(m,point,[0,0,1])?.distance]);
    }
    return {x,y,z,r,samples};
  })`);
  assert.equal(jets.length,2);
  for(const [i,jet] of jets.entries()){
    const {x,y,z,r,samples}=jet;
    assert.deepEqual([x,y,+z.toFixed(6),+r.toFixed(5)],i?[0,-.41,-1.898907,.1062]:[0,.082,-2.168127,.15281]);
    for(const [outside,inside] of samples){
      assert.equal(outside,undefined,'solid in exhaust path');
      assert.ok(Math.abs(inside-.225*r/.59)<1e-5,'covered or missing throat');
    }
  }
});
