import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function battle(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();var s=sunwardFlight(),port=defenseStation(),flag=returnShip('cruiser0');
 s.phase='relief';s.calls=[];s.air=null;s.wait=0;flight.pos=V.add(port.pos,[0,2900,0]);flag.pos=V.add(port.pos,[0,2900,100]);
 updateSunwardFlight(.01);updateDefense(.01);s.squadron.leg=2;
 var guard=defenseVessel('guard'),rf=defenseVessel('fighter3'),re=defenseVessel('fighter1'),kade=returnShip('kade');
 var place=(e,anchor,x)=>{e.pos=V.add(anchor.pos,[x,0,0]);e.vel=[0,0,0];e.yaw=Math.PI/2;e.pitch=e.roll=0;e.pass=null};
 var state=e=>JSON.stringify([e.pos,e.vel,e.pass,e.shield,e.health]);`);
 return run;
}
test('all three relief wings honor their live 500 or 1000 m sphere independently of a nearby firing target',()=>{
 const run=battle();
 run(`var probe=[];
 for(let i=0;i<9;i++){
  const ship=defenseVessel('fighter'+i),anchor=i<3?guard:port,r=i<3?500:1000;
  place(ship,anchor,r+.1);ship.yaw=-Math.PI/2;place(kade,anchor,r+50);const selected=defenseVictim(ship);
  flyPaleAttackPass(ship,kade.pos,.02);
  probe.push([dist(ship.pos,anchor.pos)<r,i<3?selected===guard:selected===kade]);
  place(ship,anchor,r-.1);flyPaleAttackPass(ship,V.add(anchor.pos,[r+1000,0,0]),.02);
  probe.push([ship.pos[0]>anchor.pos[0]+r-.1,true]);
 }`);
 assert.ok(run('probe.every(pair=>pair.every(Boolean))'));
 run(`place(rf,port,1050);const originalYaw=rf.yaw;
 flyPaleAttackPass(rf,kade.pos,.02);const firstTurn=Math.abs(rf.yaw-originalYaw);
 for(let i=0;i<150;i++)flyPaleAttackPass(rf,kade.pos,.02);`);
 assert.ok(run('firstTurn>0&&firstTurn<.2&&dist(rf.pos,port.pos)<1000'));
 run(`const escortGun=defenseVessel('gunboat1'),guardGun=defenseVessel('gunboat0');
 place(escortGun,port,1200);place(kade,port,1250);place(guardGun,guard,690);
 const both=defenseVictim(escortGun)===kade&&defenseVictim(guardGun)===guard;
 moveDefenseShip(escortGun,.1);moveDefenseShip(guardGun,.1);`);
 assert.ok(run('both&&dist(escortGun.pos,port.pos)<1200&&dist(guardGun.pos,guard.pos)<690'));
});
test('destroying the Undaunted reassigns its group to the station without erasing its target, damage, or approach through Continue',()=>{
 const run=battle();
 run(`place(guard,port,1450);place(re,guard,450);place(kade,port,1950);re.yaw=-Math.PI/2;re.health=51;re.shield=9;
 let fallback=defenseVessel('gunboat0');place(fallback,port,1840);
 hurt(guard,100000,100000);updateFlight(.02);
 const after=state(re);const inward=V.dot(re.vel,V.sub(port.pos,re.pos))>0;
 const pointsAtKade=defenseVictim(re)===kade&&defenseVictim(fallback)===kade;
 save();startPilot('classic');re=defenseVessel('fighter1');`);
 assert.ok(run("!defenseVessel('guard')&&inward&&pointsAtKade&&state(re)===after&&re.health===51&&re.shield===9"));
 run('let before=dist(re.pos,defenseStation().pos);updateFlight(.02)');
 assert.ok(run('dist(re.pos,defenseStation().pos)<before'));
});
test('a nearby player hit does not outrank the Undaunted for its assigned attackers',()=>{
 const run=battle();
 run(`place(re,guard,-300);place(flight,re,-55);hurt(re,1,1,'pulse',true);
 const aimed=[],salvo=fireCombatSalvo;fireCombatSalvo=(ship,point,target,dt)=>{
  if(ship===re)aimed.push(target?.defenseRole||'pilot');return salvo(ship,point,target,dt);
 };updateFlight(.02);`);
 assert.equal(run("aimed.join(',')"),'guard');
});
