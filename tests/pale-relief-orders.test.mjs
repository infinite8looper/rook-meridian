import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function atRelief(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();var s=sunwardFlight(),port=defenseStation(),flag=returnShip('cruiser0'),wing=returnShip('screen0');
 s.phase='relief';s.calls=[];s.air=null;s.wait=0;
 flight.pos=V.add(port.pos,[0,2900,0]);flag.pos=V.add(port.pos,[0,2900,100]);updateSunwardFlight(.1);updateDefense(.1);
 var d=defenseState();`);
 return run;
}

test('Greyfin changes targets with each wave while the escorts prioritize the opposing fighter wing',()=>{
 const run=atRelief();
 run(`var fighter=defenseVessel('fighter0'),reliefGunship=defenseVessel('gunboat0');
 fighter.pos=V.add(flag.pos,[10,0,0]);reliefGunship.pos=V.add(flag.pos,[20,0,0]);wing.pos=flag.pos.slice();`);
 assert.ok(run('defenseVictim(flag)===reliefGunship && defenseVictim(wing)===fighter'));
 run(`updateDefense(60.1);var bombers=defenseHostiles().filter(q=>q.bombRun);
 var initial=bombers.map(q=>q.pos.slice());var escort=returnShip('cruiser1');
 escort.pos=V.add(bombers[0].pos,[1,0,1]);
 bombers.forEach(q=>moveDefenseShip(q,1/30));`);
 assert.equal(run('bombers.length'),3);
 assert.ok(run('defenseVictim(flag).bombRun && defenseVictim(wing)===fighter'));
 assert.ok(run('bombers.every((q,i)=>dist(q.pos,flag.pos)<dist(initial[i],flag.pos)) && !d.torpedoes.length'));
 run('bombers.forEach(q=>hurt(q,1e5,1e5));');
 assert.ok(run('defenseVictim(flag)===reliefGunship && defenseVictim(wing)===fighter'));
});

test('a saved fourth bomber retains its hull and position, and a lost fourth aircraft stays gone',()=>{
 const run=atRelief();
 run(`d.bombers=true;d.ships.bomber3={pos:[300,170,900],health:42,shield:3,torpCooldown:11};buildDefense();
 var fourth=defenseVessel('bomber3');fourth.roll=-.039;saveDefense();`);
 assert.ok(run("defenseHostiles().filter(q=>q.bombRun).length===4 && fourth.health===42 && fourth.pos.join()==='300,170,900' && fourth.torpCooldown===11 && d.ships.bomber3.roll===-.039"));
 run('hurt(fourth,1e5,1e5);buildDefense()');
 assert.ok(run("!defenseVessel('bomber3') && d.lost.includes('bomber3') && paleBomberCount(d,true)===4"));
});
