import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

test('The Badlands quay has one closed survey mesh with a mapped, finite mineral surface',()=>{
 const {run}=game();
 const rock=run('Landmarks.badlandsRock()');
 assert.ok(rock.badlandsStone&&rock.canvasDepth);
 assert.ok(existsSync(new URL('../assets/'+rock.surfaceAtlas,import.meta.url)));
 assert.equal(rock.n.length,rock.p.length);
 assert.equal(rock.uv.length,rock.p.length*2/3);
 assert.ok(rock.uv.every(Number.isFinite));
 // Quantize only below a millimetre to merge the two UV seam copies.
 const edges=new Map(),vertex=i=>rock.p.slice(i,i+3).map(x=>Math.round(x*10000)).join(',');
 for(let i=0;i<rock.p.length;i+=3){
  assert.ok(Math.hypot(...rock.p.slice(i,i+3))<=266);
  assert.ok(Math.abs(Math.hypot(...rock.n.slice(i,i+3))-1)<1e-5);
  const a=vertex(i),b=vertex(i%9===6?i-6:i+3);
  assert.notEqual(a,b);
  const key=a<b?a+'|'+b:b+'|'+a;
  edges.set(key,(edges.get(key)||0)+1);
 }
 assert.ok([...edges.values()].every(n=>n===2));
});

test('quay foundations reach the rock, the lamps stay outside the lock and contact follows the slew',()=>{
 const {run}=game();
 const report=JSON.parse(run(`
 const works=Landmarks.badlandsRepairQuay(),rock=Landmarks.badlandsRock();
 const feet=[],blocked=[],clashes=[];
 function crosses(body,from,to){
  const axis=V.sub(to,from);
  return orientedMeshContact(body,[0,0,0],V.basis(),1,from,V.unit(axis),V.len(axis));
 }
 for(const side of [-1,1]){
  for(const dx of [-8,8]){
   const x=side*51+dx;
   if(!crosses(rock,[x,-8,-194],[x,-42,-103]))feet.push(x);
  }
  for(const [y,z] of [[-4,-164],[21,-155],[40,-149]])for(const d of [37,67]){
   const x=d*side;
   if(crosses(rock,[x,y+2,-250],[x,y+2,z+2]))blocked.push([x,y]);
  }
 }
 for(let x=-18;x<=18;x+=1)for(let y=-10;y<=10;y+=1){
  if(Math.abs(x)+Math.abs(y)>25)continue;
  if(crosses(works,[x,y,-235],[x,y,-90]))blocked.push([x,y]);
 }
 // Half a turn of the clock covers the full working arc. Check the
 // fall, sheaves and hook against the actual upper door, not its centre.
 const base={pos:[0,0,0]},arm=Landmarks.badlandsHoist();
 for(let k=0;k<=20;k++){
  visitBadlandsQuay(base,{mesh(key,draw,pivot,size,frame){
   if(key!=='badlands-crane')return;
   for(let j=0;j<arm.p.length;j+=3){
    const [x,y,z]=mountToWorld(arm.p.slice(j,j+3),pivot,frame,size);
    if(x<25&&y<68&&z>=-181.8){clashes.push([k,x,y,z]);break}
   }
  }},V.basis(),k*Math.PI/(20*.16));
 }
 JSON.stringify({feet,blocked,clashes})`));
 assert.deepEqual(report,{feet:[],blocked:[],clashes:[]});
});

test('the repair field clears only the local dust column without extending ship sensors',()=>{
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,vigilSurvey:1,hearthSurvey:1,cressetSurvey:1});
 p.mission={source:'story',index:10,step:2,n:0,system:p.system,rescueRevision:1};
 spawnLocal();const port=laneRoutePort('Buffalo Base');
 const eye=V.add(port.pos,[0,0,320]),inside=environmentAt(eye);
 const zone=hazardZones.find(z=>z.repairField);
 const outside=environmentAt(V.add(port.pos,[0,0,1500]));
 zone.repairField=false;const unchanged=environmentAt(eye);`);
 assert.ok(run('inside.voidRadius>320&&dist(inside.voidOffset,[0,0,-320])<1e-6'));
 assert.ok(run('inside.sensorRange===unchanged.sensorRange&&inside.density===unchanged.density'));
 assert.ok(run('!inside.cressetDust&&outside.cressetDust>0&&V.len(outside.voidOffset)>outside.voidRadius'));
});
