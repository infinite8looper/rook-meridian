import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('Shear One’s double flash marks the Azure Coast hole without entering the crossing',()=>{
 const run=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:null,chapter:6,mission:{source:'story',step:9,index:6,n:0,system:'Tau-23',krellRevision:3}});
 spawnLocal(); enterFlight();
 const s=expeditionState(),hole=krellPortal(),port=laneRoutePort('Cali Base'),approach=V.unit(V.sub(port.pos,hole.pos));
 function draw(e,range,t){
  const cam={eye:V.add(e.pos,V.mul(approach,range))},lights=[],meshes=[];
  drawContact(e,{cam,mesh:(key,factory,pos)=>meshes.push({key,geometry:factory(),pos}),glow:(pos,color,size)=>lights.push({pos,color,size})},cam,t);
  return {lights,meshes};
 }
 const before=JSON.stringify(s),contacts=world.length;
 const approachFlash=draw(hole,7000,0),hold=draw(hole,111,0);
 const lamp=hold.meshes[0].pos,optic=hold.meshes[0].geometry;
 const inPlace=hold.meshes[0].key==='coast-pilot-light'&&optic.p.every(Number.isFinite)&&optic.e.includes(1)
  &&!approachFlash.meshes.length&&[...approachFlash.lights,...hold.lights].every(glow=>dist(lamp,glow.pos)<1e-6);
 const clear=segmentGap(port.pos,hole.pos,lamp)>hole.scale*2.77+3;
 const sight=V.sub(lamp,V.add(hole.pos,V.mul(approach,111))),depth=-V.dot(sight,approach);
 const right=V.dot(sight,V.cross(approach,[0,1,0]))/depth;
 const above=sight[1]/depth;
 const inGlass=right>.2&&right<.5&&above>.08&&above<.25;
 const [first,gap,second,steady]=[0,.2,.41,1].map(t=>draw(hole,111,t).lights[0].size);
 const flashes=first>2*gap&&second>2*gap&&steady>0;
 const unchanged=contacts===world.length&&JSON.stringify(s)===before;
 const others=world.filter(e=>e.kind==='hole'&&e!==hole);
 const localOnly=others.length>0&&others.every(e=>!draw(e,111,0).lights.length);
 s.coastGuide.heard.push('coastLead','coastAnswer','coastTurn','coastClear');updateCoastDeparture(s);
 const cleared=expeditionCrossing(hole)&&draw(hole,111,1).lights.length>0;
 p.mission=null;
 const gone=!draw(hole,111,0).lights.length;
 `);
 for(const check of ['inPlace','clear','inGlass','flashes','unchanged','localOnly','cleared','gone'])
  assert.ok(run(check),check);
});
