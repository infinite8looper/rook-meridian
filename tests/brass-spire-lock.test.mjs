import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function approach(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Chugoku',chapter:8,port:null,brassSpireSurvey:1});
 spawnLocal();enterFlight();
 const port=yardPort(),b=berthFrame(port),at=v=>mountToWorld(v,b.mouth,b.basis,1);
 const open=from=>port.shutterCycle={from,start:worldClock,until:worldClock+10};
 const probe=(x,y)=>berthSurface(port,at([x,y,60]),V.mul(b.axis,-1),145)?.distance;
 const contact=(h,inbound)=>{
  p.ship=h;
  const direction=inbound?[V.mul(b.basis[0],-1),b.basis[1],V.mul(b.axis,-1)]:b.basis;
  const outside=at([0,0,15]),from=inbound?outside:b.inside,to=inbound?b.inside:outside;
  const craft={...flight,pos:to,direction,yaw:Math.atan2(direction[2][0],direction[2][2]),pitch:0,roll:0};
  const sweep=fittedPilotSweep(from,to,craft);
  return berthBodyContact(port,sweep.mesh)||sweep.mesh(b.mesh(),b.mouth,b.basis,1)||shutterContact(port,b,sweep.mesh);
 };open(1);`);
 return run;
}

test('Brass Spire maps the quarry, eight shop fronts and recessed pressure hatch independently',()=>{
 const run=approach();
 assert.ok(run("b.key==='spire-gallery'&&b.mesh()===Landmarks.spireGallery()&&b.mesh()!==Landmarks.berthGallery()"));
 for(const [model,texture] of [['spireRock','mineral'],['spireQuays','arcade'],['spireGallery','bulkhead']]){
  assert.ok(run(`(()=>{
   const m=Landmarks.${model}();
   return m.surfaceAtlas==='art/spire-${texture}.webp'&&m.uv.length*3===m.p.length*2&&
    m.p.every(Number.isFinite)&&m.n.every(Number.isFinite)&&m.uv.every(u=>u===-1||u>=0&&u<=1)&&m.uv.some(u=>u>.5)
  })()`),model);
 }
 assert.ok(run(`[Landmarks.amberRock(),Landmarks.badlandsRock()].every(m=>!m.spireStone)`));
});

test('both sides of the telescoping shutters stay on their own tracks and the open door exposes the hatch',()=>{
 const run=approach();
 run(`const leaves=()=>{const a=[];shutterLeaves(port,b,(model,pos)=>a.push({model,pos}));return a};
 const grid=test=>[-10,0,10].every(x=>[-5,0,5].every(y=>test(probe(x,y))))`);
 assert.ok(run('open(0);grid(d=>d>=61&&d<64)'));
 assert.ok(run(`open(.6);leaves().length===12&&leaves().every(({model})=>
  model.doorKey.startsWith('spire-')&&model.uv.length*3===model.p.length*2&&
  model.p.every((v,i)=>i%3!==2||Math.abs(v)<.24))`));
 assert.ok(run('open(1);grid(d=>d>93&&d<95)'));
});

test('all fitted hulls clear the apron and open shutter tracks on arrival and departure',()=>{
 const run=approach();
 const hits=run(`U.ships.filter((h,i)=>contact(i,true)||contact(i,false)).map(h=>h.name).join(', ')`);
 assert.equal(hits,'');
});


test('the observation deck looks past the roof and basalt to the rotating receiver',()=>{
 const run=approach();
 assert.ok(run(`(()=>{
  const basis=V.basis(port.yaw,port.pitch,port.roll);
  const point=v=>mountToWorld(v,port.pos,basis,1),eye=point(spireMastEye);
  // Leave room for the intended structure at the far end of each sight line.
  return [spireMastFocus,Landmarks.spireReceiver].every(center=>[-8,0,8].every(x=>{
   const end=point(V.add(center,[x,0,0])),axis=V.unit(V.sub(end,eye));
   return !berthBodyContact(port,(mesh,pos,axes,size)=>
    orientedMeshContact(mesh,pos,axes,size,eye,axis,dist(eye,end)-19));
  }));
 })()`));
});
