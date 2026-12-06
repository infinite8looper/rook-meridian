import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the manifest ejects the selected lot in one canister and a subsequent one-unit action retains its default',()=>{
 const {run}=game();
 run(`world=[];p.cargo={'Luxury Food':8};p.cargoAge={'Luxury Food':65};const index=U.goods.findIndex(g=>g.name==='Luxury Food');
  openPage('cargo');document.getElementById('eject-quantity-'+index).value='3';doAction('jettison:'+index);
  const pod=world[0],after=p.cargo['Luxury Food'],age=p.cargoAge['Luxury Food'];
  jettison(index);const one=world[1];`);
 assert.equal(run('world.length'),2);
 assert.equal(run('after'),5);assert.equal(run('age'),65);
 assert.equal(run('pod.amount'),3);assert.equal(run('pod.cargoAge'),65);
 assert.equal(run('one.amount'),1);assert.equal(run("p.cargo['Luxury Food']"),4);
});
test('an invalid or outdated request cannot eject extra cargo, and the final lot retains the spoil clock',()=>{
 const {run}=game();
 run(`world=[];p.cargo={'Luxury Food':4};p.cargoAge={'Luxury Food':65};
  const index=U.goods.findIndex(g=>g.name==='Luxury Food');
  const invalid=[0,-1,1.25,5,NaN,Infinity].every(n=>!jettison(index,n));
  p.port='Manhattan';const docked=!jettison(index,4);p.port=null;
  const before=world.length;const lot=ejectCommodity('Luxury Food',4,'Sealed hold lot');
  const repeat=ejectCommodity('Luxury Food',4,'Duplicate');`);
 assert.ok(run('invalid&&docked&&before===0&&world.length===1&&repeat===null'));
 assert.equal(run("p.cargo['Luxury Food']"),0);assert.equal(run("p.cargoAge['Luxury Food']"),undefined);
 assert.equal(run('lot.name'),'Sealed hold lot');assert.equal(run('lot.amount'),4);assert.equal(run('lot.cargoAge'),65);
});

test('a manifest lot can be recovered after reloading without duplicating cargo or refreshing its age',()=>{
 const {run}=game();
 run(`world=[];p.cargo={'Luxury Food':8};p.cargoAge={'Luxury Food':43};p.senetPanels='aboard';
  const index=U.goods.findIndex(g=>g.name==='Luxury Food');
  jettison(index,3);startPilot('free');
  const loose=()=>world.filter(e=>e.kind==='salvage'&&e.good==='Luxury Food'&&!e.dead);
  const drops=loose();const before=p.cargo['Luxury Food'];
  focusId=drops[0].id;collect(true);updateSalvageTractor(2);startPilot('free');`);
 assert.equal(run('drops.length'),1);assert.equal(run('before'),5);
 assert.equal(run('loose().length'),0);assert.equal(run("p.cargo['Luxury Food']"),8);
 assert.equal(run("p.cargoAge['Luxury Food']"),43);assert.equal(run('p.senetPanels'),'aboard');
});
