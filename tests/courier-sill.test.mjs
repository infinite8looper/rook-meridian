import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the five courier cockpits keep the central sightline clear of both touch banks',()=>{
 const {run}=game();
 const results=run(`(()=>{
  globalThis.matchMedia=query=>({matches:query==='(pointer:coarse)'});
  Art.image=()=>({});flight.view='cockpit';
  const rows=[];
  for(const [i,hull] of U.ships.entries()){
   if(cockpitFit(hull).frame!=='courier')continue;
   p.ship=i;
   for(const [w,h] of [[568,320],[667,375],[812,375],[844,390],[1024,768]]){
    const {width,height,left,auxiliary,controls}=pilotPlateFrame(w,h);
    const [port,starboard]=controls;
    const xs=px=>w/2+left+px*width/700;
    rows.push({
     hull:hull.registry,w,auxiliary,
     gap:Math.min(w/2-xs(port[0]+port[2]),xs(starboard[0])-w/2),
     margin:Math.min(xs(port[0]),w-xs(starboard[0]+starboard[2])),
     button:Math.min(port[2]*width/700*.38,starboard[2]*width/700*.313,starboard[3]*height/394),
     sill:controls.every(([,y,,h])=>y+h>=260&&y+h<flightDecks.courier.center[0][1])
    });
   }
  }
  return rows;
 })()`);
 assert.ok(results.length>=25);
 for(const row of results){
  assert.equal(row.auxiliary,'landscape');
  assert.ok(row.sill&&row.gap>=42&&row.margin>=10&&row.button>=44,JSON.stringify(row));
 }
});
