import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the repair bay shows the pilot’s equipped hull and keeps its view through each purchase',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.port='Pittsburgh';p.ship=7;p.hullSerial=3;spawnLocal();
 p.hull=maxHull()-8;p.gunWear={[p.gun]:[1]};p.bots=0;p.credits=5000;
 const gunCost=gunRepairCost(p.gun,1);
 counter.type='goods';counter.selected.goods=2;counter.selected.ship=0;
 counter.zoom=1.85;counter.tilt=-1.1;
 // Supply the viewer's DOM and canvas while keeping the real station and model handlers.
 const box=$('#modelbox'),draws=[];
 box.closest=s=>s==='[data-service-inspection]'&&ui.innerHTML.includes('data-service-inspection');
 box.prepend=()=>{};modelCanvas=document.createElement('canvas');
 modelRenderer={...renderer,mesh:key=>draws.push(key)};
 doAction('service');`);
 assert.match(run('ui.innerHTML'),/Repairs due/);
 assert.ok(run('counter.zoom===1&&Math.abs(counter.tilt)<.2&&counter.view.fov<.5'));
 assert.ok(run('counter.view.pin.socket===weakestFitting().socket&&counter.view.pin.pos.every(Number.isFinite)'));
 assert.equal(run('ui.innerHTML.split(\'id="modelbox"\').length'),2);
 assert.ok(run(`counter.view.mesh===shipMesh(ship().model,ship().livery)&&counter.view.orbitEnvelope.length>0&&
  counter.view.mode.hullFinish.join()===pilotHullFinish().join()&&draws.includes('mounted-gun-'+p.gun)`));
 run(`doAction('orbit:right');doAction('orbit:in');
 const heading=counter.heading,zoom=counter.zoom;
 doAction('supply:repair');`);
 assert.ok(run("p.hull===maxHull()&&ui.innerHTML.includes('Repairs due')&&ui.innerHTML.includes('No hull work')"));
 run(`doAction('repairgun:'+p.gun+':0');draws.length=0;doAction('onesupply:bots');doAction('onesupply:bots');`);
 assert.match(run('ui.innerHTML'),/No repairs due/);
 assert.equal(run('counter.view.pin'),undefined);
 assert.ok(run(`p.bots===2&&p.credits===5000-16-gunCost-2*repairSupplyPrice.bots&&
  !counter.spin&&counter.heading===heading&&counter.zoom===zoom&&draws.includes('mounted-gun-'+p.gun)&&
  counter.type==='goods'&&counter.selected.goods===2&&counter.selected.ship===0`));
});

test('the entire Kestrel stays inside both service panels during a turn including the extended freight coupler',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.port='Pittsburgh';p.ship=U.ships.findIndex(h=>h.registry==='Kestrel Expedition');spawnLocal();
 const box=$('#modelbox');box.closest=s=>s==='[data-service-inspection]';
 box.prepend=()=>{};modelCanvas=document.createElement('canvas');modelRenderer={...renderer,mesh:()=>{}};
 doAction('service');
 const frame=(width,height)=>{
  const view=counter.view,slope=Math.tan(view.fov/2),aspect=width/height;
  const ct=Math.cos(counter.tilt),st=Math.sin(counter.tilt);
  const d=inspectionRange({...view,el:{clientWidth:width,clientHeight:height}},ct);
  let span=0;
  for(let i=0;i<64;i++){
   const angle=i*Math.PI/32;
   for(const {radius,low,high} of view.orbitEnvelope){
    for(const h of [low,high]){
     const along=radius*Math.sin(angle),y=h-view.orbitCenterY;
     const half=(d-along*ct-y*st)*slope;
     if(half<=0||Math.abs(y*ct-along*st)>half*.901)return -1;
     span=Math.max(span,Math.abs(radius*Math.cos(angle))/(half*aspect));
    }
   }
  }
  return span;
 };`);
 for(const [width,height] of [[580,224],[294,200]]){
  const fill=run('frame('+width+','+height+')');
  assert.ok(fill>.69&&fill<=.901,'projected span '+fill);
 }
});
