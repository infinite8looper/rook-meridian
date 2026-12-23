import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

test('the opening ridge pass keeps Kiln and the interceptors apart through the turn',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
  mission:{source:'story',index:12,step:1,n:0,system:'Omicron Minor',orbitChart:1,evacRevision:1}});
  stationFerry(p.system);spawnLocal();enterFlight();
  const closest=()=>{
   let gap=Infinity;
   for(let tick=0;tick<120;tick++){
    updateFlight(1/30);
    const list=expeditionShips().filter(e=>!(e.cloak>.85));
    for(let i=0;i<list.length;i++)for(let j=0;j<i;j++)
     gap=Math.min(gap,dist(list[i].pos,list[j].pos));
   }
   return gap;
  };`);
 const gap=run('closest()');
 assert.ok(Number.isFinite(gap)&&gap>=16,'closest pass '+gap+' m');
 assert.ok(run("expeditionState().phase==='screen'&&expeditionShip('kiln')&&isHostile(obj())"));
});

test('ridge pilots bank past the prow and leave the player and docking ship on course',()=>{
 const {run}=game();
 run(`const tick=.05;
  const vessel=(role,pos,vel,extras={})=>({expeditionRole:role,pos,vel,...extras});
  const stepPair=(a,b)=>{
   const pair=[a,b].map(e=>[e,e.pos]);
   for(const [e] of pair)e.pos=V.add(e.pos,V.mul(e.vel,tick));
   separateRidgeTraffic(pair,null,tick);
  };
  const capital=vessel('flagship',[0,0,0],[0,0,0],{evacHeavy:true,scale:44});
  const ward=vessel('ward',[198,0,0],[-350,0,0]);
  stepPair(ward,capital);`);
 assert.ok(run('ward.pos[0]>190&&Math.abs(ward.pos[2])>0&&V.len(capital.pos)===0&&V.len(capital.vel)===0'));
 assert.ok(run('dist(ward.pos,V.add([198,0,0],V.mul(ward.vel,tick)))<1e-7'));
 run(`const kade=vessel('kade',[0,0,0],[0,0,50],{npcPort:{phase:'approach'}});
  const foe=vessel('ridge-0-2-2',[30,0,0],[-285,0,50]);
  stepPair(foe,kade);`);
 assert.ok(run('kade.pos.join()==="0,0,2.5"&&kade.vel.join()==="0,0,50"&&dist(foe.pos,kade.pos)>28'));
 run(`Object.assign(flight,{pos:[0,0,1],vel:[0,0,20]});
  const pilot=vessel('amberTwo',[21,0,1],[-200,0,20]);
  separateRidgeTraffic([[pilot,[31,0,0]]],[0,0,0],tick);`);
 assert.ok(run('flight.pos.join()==="0,0,1"&&flight.vel.join()==="0,0,20"&&pilot.pos[0]>=30'));
});

test('a third pilot joining a head-on pass does not force the first two back together',()=>{
 const {run}=game();
 run(`const dt=.05;
 const pack=[-1,0,1].map((x,i)=>{
  const start=[28*x,0,0],vel=[-325*x,0,0];
  return [{expeditionRole:'fighter'+i,vel,pos:V.add(start,V.mul(vel,dt))},start];
 });
 separateRidgeTraffic(pack,null,dt);`);
 assert.ok(run(`pack.every(([e,start],i)=>dist(start,e.pos)<=350*dt&&
  dist(e.pos,V.add(start,V.mul(e.vel,dt)))<1e-7&&
  pack.slice(i+1).every(([other])=>dist(e.pos,other.pos)>=26))`));
});
