import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('Broadback fittings leave both real drive mouths open in both renderers',()=>{
 const run=game();
 for(const compact of [true,false]){
  const sockets=run(`Models.ship(7,undefined,${compact}).exhaust`);
  const rack=run(`Models.rellLighter('rack',${compact})`);
  const head=run(`Models.rellLighter('head',${compact})`);
  for(const m of [rack,head]){
   assert.equal(m.p.length%9,0);
   assert.equal(m.p.length,m.n.length);
   assert.equal(m.p.length,m.c.length);
   assert.equal(m.p.length,m.e.length*3);
   assert.ok([m.p,m.n,m.c,m.e].every(list=>list.every(Number.isFinite)));
   for(let i=0;i<m.n.length;i+=3)assert.ok(Math.abs(Math.hypot(...m.n.slice(i,i+3))-1)<1e-6);
  }
  assert.ok((rack.p.length+head.p.length)/9<(compact?1500:6000));
  assert.equal(sockets.length,2);
  for(const {x,y,z,r} of sockets){
   let segments=0;
   for(let j=0;j<rack.p.length;j+=3){
    const [dx,dy,dz]=[rack.p[j]-x,rack.p[j+1]-y,rack.p[j+2]-z];
    if(dz>.055||Math.abs(dx)>.25)continue;
    assert.ok(Math.hypot(dx,dy)>r*1.25);
    assert.ok(dz>=0);
    if(dz<.01&&rack.n[j+2]<-.9)segments++;
   }
   assert.ok(segments>=30,'the nozzle ring faces aft');
  }
 }
});

function encounter(){
 const run=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'California',port:null,rank:5});
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:6};
 spawnLocal();enterFlight();updateWitness(.1);
 const lighter=witnessShip('lighter'),radioState=witnessState();
 const axes=V.basis(.41,.16,-.3);
 const shot=(body,time=0,gl=true,d=8)=>{
   const lights=[],pieces=[];
   const r={cam:{eye:V.add(lighter.pos,[0,d*lighter.scale,0])},gl:gl?{}:null,cache:new Map(),
    mesh(key,build,pos,scale,basis){
      this.cache.set(key,{m:build()});
      if(key.startsWith('rell-'))pieces.push({key,pos,scale,basis});
    },glow(pos,color){lights.push(color)}};
   drawShip(lighter.model,lighter.pos,lighter.scale,axes,null,0,r,false,false,time,null,null,0,body);
   return {lights,pieces};
 };`);
 return run;
}

test('only Milo keeps the receiver through release into traffic, with bounded LOD',()=>{
 const run=encounter();
 assert.equal(run('shot({}).pieces.length'),0);
 assert.equal(run('shot(lighter).pieces.length'),2);
 assert.equal(run('shot(lighter,1,false).pieces[0].key'),'rell-rack-compact');
 assert.equal(run('shot(lighter,1,true,55).pieces[0].key'),'rell-rack-compact');
 assert.equal(run('shot(lighter,1,true,150).pieces.length'),0);
 run('releaseWitnessShips(radioState)');
 assert.ok(run('lighter.rellLighter&&!lighter.witnessRole&&!lighter.witnessDeparture'));
 assert.equal(run('shot(lighter).pieces.length'),2);
});

test('the radio turns about its bearing while speech, permit and damage lights follow live events',()=>{
 const run=encounter();
 run(`const before=JSON.stringify([lighter,radioState]);
 const early=shot(lighter),late=shot(lighter,1),bearing=mountToWorld(rellBearing,lighter.pos,axes,lighter.scale)`);
 assert.ok(run('before===JSON.stringify([lighter,radioState])'));
 assert.ok(run('[early,late].every(v=>dist(v.pieces[1].pos,bearing)<1e-6&&dist(v.pieces[1].basis[1],axes[1])<1e-6)'));
 assert.ok(run('dist(early.pieces[1].basis[2],late.pieces[1].basis[2])>.3'));
 assert.ok(run("early.lights.includes('#ffb452')"));
 run("radioState.link={seconds:0};flight.pos=V.add(lighter.pos,[0,120,0]);sampleRellSignal(radioState,lighter,1)");
 assert.ok(run("shot(lighter).lights.includes('#82e4ef')"));
 assert.ok(run("dist(shot(lighter).pieces[1].basis[2],early.pieces[1].basis[2])<1e-6"));
 run("sampleRellSignal(radioState,lighter,5);witnessCall(radioState,'arrest')");
 assert.ok(run("radioState.link.seal&&!shot(lighter).lights.some(c=>['#82e4ef','#ffb452'].includes(c))"));
 run('witnessMissileImpact(lighter,{witnessVolley:true,damage:78,shieldDamage:78})');
 assert.ok(run("shot(lighter).lights.includes('#ff6938')"));
});
