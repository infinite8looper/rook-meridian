import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function approach(both){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,port:'California Minor'});
 ${both?'p.borderSurvey=1':'delete p.borderSurvey'};
 p.mission={source:'story',index:2,n:0,willardRevision:${both?6:5},system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();let s=sunwardFlight();s.phase='relief';s.calls=[];s.air=null;s.wait=0;
 const lab=()=>defenseStation().pos,flag=()=>returnShip('cruiser0'),d=()=>defenseState();
 flight.pos=V.add(lab(),[0,2800,0]);updateSunwardFlight(.01);updateDefense(.01);
 const advance=(seconds)=>{for(let i=0;i<seconds*4&&s.squadron.leg<2;i++){moveDefenseShip(flag(),.25);updateDefense(.25)}};
 const reload=()=>{save();startPilot('classic');s=sunwardFlight()};
 `);
 return run;
}
for(const both of [false,true])test((both?'current':'partial')+' Copper chart preserves the real lab, source formation offsets, approach legs and repair berth',()=>{
 const run=approach(both);
 assert.ok(run(`dist(lab(),${both?'passagePoint(-9921,0,49526)':'[11200,800,15000]'})<.001&&
  dist(defenseVessel('gunboat0').pos,V.add(lab(),[-1021,25,-653]))<.001&&
  dist(defenseVessel('fighter7').pos,V.add(lab(),[-245,316,-511]))<.001`));
 run('s.squadron.pilotAhead=true;advance(180)');
 assert.ok(run('s.squadron.leg===2&&d().flagOnScene&&dist(flag().pos,paleStationPoint(-8908,0,48340))<1'));
 run("for(let i=0;i<400;i++)repairFormation(flag(),'cruiser0',flag(),.25)");
 assert.ok(run("dist(flag().pos,V.add(lab(),[-204,0,-841]))<.1"));
});
test('a stranded leg-2 cruiser and a previously serialized attacker fly to the partial chart from their saved poses',()=>{
 const run=approach(false);
 run(`const oldLab=passagePoint(-9921,0,49526),oldFlag=passagePoint(-8908,0,48340),oldFoe=passagePoint(-10942,25,48873);
 const attacker=()=>defenseVessel('gunboat0'),pilot=flight.pos.slice();
 flag().pos=oldFlag.slice();flag().vel=[0,0,0];attacker().pos=oldFoe.slice();attacker().health=151;
 s.squadron.leg=2;d().flagOnScene=false;save();
 const original=JSON.parse(localStorage.getItem(slotKey('classic')));delete original.mission.defense.ships.gunboat0.stationApproach;
 localStorage.setItem(slotKey('classic'),JSON.stringify(original));startPilot('classic');s=sunwardFlight();`);
 assert.ok(run('dist(flag().pos,oldFlag)===0&&dist(attacker().pos,oldFoe)===0&&attacker().health===151&&dist(pilot,flight.pos)===0&&s.squadron.leg===1'));
 run('moveDefenseShip(attacker(),.25);advance(.25)');
 assert.ok(run('Math.abs(dist(flag().pos,oldFlag)-75)<.1&&Math.abs(dist(attacker().pos,oldFoe)-75)<.1'));
 run("for(let i=0;i<360;i++)moveDefenseShip(attacker(),.25);advance(90);const middle=attacker().pos.slice(),flagMid=flag().pos.slice();reload()");
 assert.ok(run("dist(attacker().pos,middle)===0&&dist(flag().pos,flagMid)===0&&dist(middle,lab())<dist(middle,oldLab)&&!!attacker().stationApproach"));
 run("for(let i=0;i<250&&attacker().stationApproach;i++)moveDefenseShip(attacker(),.25);advance(75)");
 assert.ok(run("!attacker().stationApproach&&dist(attacker().pos,V.add(lab(),[-1021,25,-653]))<.1&&d().flagOnScene&&d().bombers===undefined&&s.squadron.leg===2"));
});
