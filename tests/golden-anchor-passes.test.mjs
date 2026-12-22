import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function aboveRing(){
 const {run}=game({spoken:[]});
 run(`mountViewer=renderWorld=overlayFlight=()=>{};Math.random=seeded('working pilot');
 p=newPilot('classic');Object.assign(p,{chapter:4,rank:9,system:'Omega-3',port:null,riftSurvey:1,
 mission:{source:'story',index:4,step:2,n:0,system:'Omega-3',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();
 // The earned university pilot stopped above the ring, steeply above both pairs.
 Object.assign(flight,{pos:[-16578,1460,2634],vel:[0,0,0],speed:0,throttle:0});
 const state=expeditionState();state.digWing=true;state.route=1;
 Object.assign(state.glassContact,{open:true,calls:[],heard:['fieldDock','reveal','fieldBreak']});
 expeditionPhase('fight');
 const kade=()=>expeditionShip('kade'),wing=()=>expeditionHostiles();
 kade().pos=[-16498,1463,2706];const reload=()=>{save();startPilot('classic')};
 const shot=()=>JSON.stringify(wing().map(e=>[e.pos,e.health,e.shield,e.pass,e.fire]));
 let closest=Infinity,attack=false,withdraw=false;
 const tick=()=>{
  const all=wing(),from=all.map(e=>e.pos.slice());
  updateFlight(1/30);
  for(const [i,e] of all.entries()){
   if(e.dead)continue;
   const range=dist(flight.pos,e.pos);
   if(e.expeditionRole==='fighter0'){
    if(range<130)attack=true;
    if(attack&&range>200&&e.pass)withdraw=true;
   }
   for(let j=0;j<i;j++){
    const q=all[j];
    if(!q.dead)closest=Math.min(closest,segmentGap(V.sub(from[i],from[j]),V.sub(e.pos,q.pos),[0,0,0])-e.r-q.r);
   }
  }
 };`);
 return run;
}

test('Golden Anchor fighters clear one another through the dive, break and return after Continue',()=>{
 const run=aboveRing();
 run('reload();const first=p.shield,initialHull=p.hull;for(let i=0;i<450&&!wing().some(e=>e.pass);i++)tick()');
 assert.ok(run('wing().length===4&&wing().some(e=>e.pass)'));
 run('const before=shot();reload()');
 assert.ok(run('before===shot()'));
 assert.match(run('radio.line'),/Flight log restored.*Clear the landing ring.*4 left.*Objective/);
 run('for(let i=0;i<240&&mode==="flight";i++)tick()');
 assert.ok(run('closest>5'),run('closest'));
 assert.ok(run('attack&&withdraw'));
 assert.ok(run('p.shield<first||p.hull<initialHull'));
});

test('an old save with overlapping fighters opens both pairs without warping their positions',()=>{
 const run=aboveRing();
 run(`const pair=(i,j,separation)=>{
  const a=expeditionShip('fighter'+i),b=expeditionShip('fighter'+j);
  b.pos=V.add(a.pos,[separation,0,0]);
 };
 pair(0,3,1.17);pair(1,2,14.4);
 const old=shot();reload();`);
 assert.ok(run('old===shot()'));
 run('for(let i=0;i<30;i++)tick();closest=Infinity;for(let i=0;i<60;i++)tick()');
 assert.ok(run('closest>5'),run('closest'));
});
