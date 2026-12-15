import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Rift galleries clear both fitted freighters in either direction and preserve the moving doors',()=>{
 const {run}=game();
 run("p=newPilot('free');p.hullRegistry=3;arrive('Omega-3')");
 const rows=JSON.parse(run(`(()=>{
   const rows=[];
   for(const port of world.filter(e=>e.kind==='station')){
     const b=berthFrame(port),gallery=b.mesh();
     const draws=[];
     renderBerth(port,new Proxy({cam:{eye:b.exit},mesh:key=>draws.push(key)},{get:(o,k)=>o[k]??(()=>{})}),0);
     for(const e of world.filter(q=>q.riftLine&&q.personality==='merchant')){
       for(const inbound of [true,false]){
         delete port.shutterCycle;
         const craft={...e,pos:(inbound?b.inside:b.exit).slice(),yaw:inbound?0:Math.PI,pitch:0,roll:0};
         const sweep=fittedShipSweep(inbound?b.exit:b.inside,inbound?b.inside:b.exit,part=>visitVesselSolids(craft,part));
         const blocked=!!shutterContact(port,b,sweep.mesh);
         reserveShutters(port,10);worldClock+=.5;
         craft.npcPort={port:port.id,phase:'approach',age:.5,duration:10};
         const before=shutterOpening(port),saved=savedNpcBerth(craft);
         worldClock+=35;delete port.shutterCycle;
         restoreNpcBerth(craft,port,JSON.parse(JSON.stringify(saved)));
         const after=shutterOpening(port);worldClock+=2;
         rows.push({key:b.key,ship:e.name,inbound,blocked,before,after,
           shown:draws.includes(b.key)&&draws.includes('rift-shutter'),
           insideBound:contactTree(gallery).radius<=b.bound,
           collision:!!(sweep.mesh(gallery,b.mouth,b.basis,b.scale)||berthBodyContact(port,sweep.mesh)||shutterContact(port,b,sweep.mesh))});
       }
     }
   }
   return JSON.stringify(rows);
 })()`));
 assert.equal(rows.length,12);
 assert.equal(new Set(rows.map(row=>row.key)).size,3);
 for(const row of rows){
   const label=JSON.stringify(row);
   assert.ok(row.shown&&row.insideBound&&row.blocked&&!row.collision,label);
   assert.ok(row.before>0&&row.before<1&&Math.abs(row.before-row.after)<1e-8,label);
 }
});
