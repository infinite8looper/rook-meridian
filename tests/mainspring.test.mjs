import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the race finish belongs to Hollis’s Mainspring and keeps the original drive and shoe seats',()=>{
 const {run}=game();
 run(`const racer=Models.ship(40,'#d6953a'),shop=Models.ship(40);
 const surface=(m)=>m.p.length===m.n.length&&m.n.length===m.c.length&&m.e.length*3===m.p.length&&
   [m.p,m.n,m.c,m.e].every(row=>row.every(Number.isFinite));`);
 assert.ok(run('racer.hollisHull&&!shop.hollisHull&&surface(racer)'));
 assert.equal(run('racer.exhaust.length'),2);
 assert.ok(run('racer.e.some(x=>x===-1)'));
 for(const side of [-1,1]){
  assert.ok(run(`racer.exhaust.some(e=>e.x===${side}*.404&&e.y===.05&&e.z< -1.87)`));
  assert.ok(run(`racer.p.some((x,i)=>i%3===0&&Math.abs(x - ${side}*.736)<.13&&
    Math.abs(racer.p[i+1]-.222)<.011&&Math.abs(racer.p[i+2]+.037)<.11)`));
 }
});
