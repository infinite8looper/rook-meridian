import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function patrol(){
 const run=game();
 run(`
  p=newPilot('classic');
  Object.assign(p,{chapter:2,rank:5,copperSurvey:1,borderSurvey:1,willardInvited:true,
    ashbyQuestion:'windows',concordClearance:true,system:'California',port:null});
  p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:7};
  spawnLocal();enterFlight();placeWitnessArrival('New York');updateFlight(.05);
  const state=witnessState(),lead=witnessShip('navy0');
  function patrolView(e,side=1,behind=false){
   const basis=V.basis(e.yaw,e.pitch,e.roll),eye=mountToWorld([side*4,2,behind?-5:5],e.pos,basis,e.scale);
   const meshes=[],lights=[];
   const r={cam:{eye},gl:null,cache:new Map(),
    mesh(k,build,pos){if(!this.cache.has(k))this.cache.set(k,{m:build()});meshes.push({k,pos})},
    glow(pos,col,r){lights.push({pos,col,r})}};
   drawShip(e.model,e.pos,e.scale,basis,null,0,r,false,false,1.3,null,null,0,e);
   return {meshes:meshes.filter(a=>a.k.startsWith('shear-')),lights};
  }
 `);
 return run;
}

test('The numbered overlays follow model 6 and the retracting gates remain inside the launch collars',()=>{
 const run=game();
 for(const compact of [true,false]){
  let triangles=0;
  for(const key of ['fittings','navy0','navy1','navy2','upper','lower','amber','red']){
   const m=run(`Models.shearPart('${key}',${compact})`);
   assert.equal(m.p.length%9,0);
   assert.equal(m.n.length,m.p.length);
   assert.equal(m.e.length*3,m.p.length);
   assert.equal(m.c.length,m.p.length);
   assert.ok(m.canvasAssembly&&m.canvasDepth);
   assert.ok(m.p.length>0&&m.p.every(Number.isFinite));
   for(let i=0;i<m.p.length;i+=3){
    const [x,y,z]=m.p.slice(i,i+3);
    assert.ok(Math.abs(Math.hypot(...m.n.slice(i,i+3))-1)<.0001);
    if(key==='lower'||key==='upper'){
     const sign=key==='lower'?-1:1;
     for(const travel of [0,.023,.046]){
      const radius=Math.hypot(Math.abs(x)-.58,y-.035+sign*travel);
      assert.ok(radius<.098);
      if(travel===.046)assert.ok(radius>.045,'fully open bore unobstructed');
     }
     assert.ok(z>.862&&z<.868,'between the interior lamp and fixed bezel');
    }
   }
   if(!['navy1','navy2','red'].includes(key))triangles+=m.p.length/9;
  }
  assert.ok(triangles<(compact?1200:5100));
 }
});

test('The saved arrest clock opens the ports by the plea, standing down closes them again',()=>{
 const run=patrol();
 run("witnessCall(state,'arrest')");
 assert.equal(run('shearStatus(state).open'),0);
 assert.ok(run("patrolView(lead).meshes.some(m=>m.k.includes('amber'))"));
 run('state.age=state.voiceUntil-1.35');
 assert.ok(Math.abs(run('shearStatus(JSON.parse(JSON.stringify(state))).open')-.5)<1e-8);
 assert.ok(Math.abs(run("dist(lead.pos,patrolView(lead).meshes.find(m=>m.k.includes('upper')).pos)")-.023*2.8)<1e-8);
 run("witnessCall(state,'plea')");
 assert.equal(run('shearStatus(state).open'),1);
 run("state.ending='saved';state.endAge=.625");
 assert.equal(run('shearStatus(state).open'),.5);
 run("state.endAge=2");
 assert.equal(run('shearStatus(state).open'),0);
 assert.ok(run("!patrolView(lead).meshes.some(m=>/amber|red/.test(m.k))"));
 assert.ok(run("patrolView({...lead,witnessRole:null,witnessDeparture:'navy0'}).meshes.some(m=>m.k.includes('navy0'))"));
 assert.equal(run("patrolView({...lead,witnessRole:null}).meshes.length"),0);
 assert.equal(run("shearStatus({age:40}).open"),1);
 assert.equal(run("shearStatus({age:49}).live"),true);
});

test('Each real surveyed missile leaves its ship’s own socket, with a short flash only on that side',()=>{
 const run=patrol();
 run("witnessCall(state,'order');state.volley=state.age+6");
 assert.equal(run("patrolView(lead).lights.some(l=>l.col==='#ffeac1')"),false);
 run("witnessVolley(witnessShip('lighter'))");
 assert.equal(run('bolts.filter(b=>b.witnessVolley).length'),3);
 for(let i=0;i<3;i++){
  const e="witnessShip('navy"+i+"')",side=i===1?-1:1;
  assert.ok(run(`dist(bolts.find(b=>b.patrolRole==='navy${i}').pos,shearMuzzle(${e}))<1e-7`));
  assert.ok(run(`patrolView(${e},${side}).meshes.some(m=>m.k.includes('red'))`));
  assert.ok(run(`patrolView(${e},${side}).lights.some(l=>l.col==='#ffeac1'&&dist(l.pos,shearMuzzle(${e}))<.03)`));
  assert.ok(run(`!patrolView(${e},${-side}).lights.some(l=>l.col==='#ffeac1')`));
  assert.ok(run(`!patrolView(${e},${side},true).lights.some(l=>l.col==='#ffeac1')`));
 }
 run('for(const b of bolts)b.age=.4');
 assert.equal(run("patrolView(lead).lights.some(l=>l.col==='#ffeac1')"),false);
});
