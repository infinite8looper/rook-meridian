import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function reliefBattle(){
 const storage=new Map(),pilot=game({storage});
 pilot.run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();const s=sunwardFlight(),port=defenseStation();s.phase='relief';s.calls=[];s.air=null;s.wait=0;
 flight.pos=V.add(port.pos,[100,600,100]);returnShip('cruiser0').pos=V.add(port.pos,[800,100,300]);
 updateSunwardFlight(.01);updateDefense(.01);`);
 return {pilot,storage};
}

for(const [role,call,speaker] of [['kade','kadeLost','Strider'],['cruiser0','flagshipLost','Kade']]){
 test(role+' loss holds the relief checkpoint through the survivor’s call and an airborne Continue',()=>{
  const {pilot:{run},storage}=reliefBattle();
  assert.equal(run("defenseState().flagOnScene&&defenseState().phase==='battle'"),true);
  const resources=run('JSON.stringify([p.credits,p.hull,p.missiles,p.cargo])');
  run(`const fallen=returnShip('${role}');
   ${role==='kade'?'fallen.dead=true;returnLoss(fallen,false)':"hurt(fallen,100000,100000,'explosive',false)"};
   updateRadio(1.2);updateDefense(1.2);save()`);
  assert.equal(run('radio.flightOrder'),call);assert.equal(run('radio.speaker'),speaker);
  assert.ok(run(`!returnShip('${role}')&&defenseState().commandLoss&&sunwardFlight().lost.includes('${role}')`));
  const readingTime=run('radio.time');
  const cold=game({storage,startFree:false}).run;
  cold("startPilot('classic');updateDefense(.01)");
  assert.equal(cold('radio.flightOrder'),call);assert.equal(cold('radio.time'),readingTime);
  assert.ok(cold(`!returnShip('${role}')&&step().kind==='stationDefense'`));
  cold("const remaining=radio.time;updateRadio(remaining-.1);updateDefense(.1)");
  assert.equal(cold('defenseState().commandLoss.calls.length'),1);
  cold("updateRadio(.2);updateDefense(.2)");
  assert.ok(cold("!defenseState().commandLoss&&!!returnShip('cruiser0')&&!!returnShip('kade')&&step().kind==='stationDefense'"));
  assert.equal(cold('JSON.stringify([p.credits,p.hull,p.missiles,p.cargo])'),resources);
 });
}

test('a voiced command loss saves the actual recording cursor and waits for the last syllable',()=>{
 const {pilot:{run},storage}=reliefBattle();
 run(`AudioDeck.isSpeaking=()=>true;AudioDeck.recordedTime=()=>1.45;
 hurt(returnShip('cruiser0'),100000,100000,'explosive',false);updateRadio(40);updateDefense(40);save()`);
 assert.equal(run('defenseState().commandLoss.orderRecording.time'),1.45);
 const cold=game({storage,startFree:false}).run;
 cold(`let heard,playing=true;AudioDeck.speak=(line,speaker,offset)=>{heard={line,speaker,offset}};
 AudioDeck.isSpeaking=()=>playing;startPilot('classic');updateDefense(.01)`);
 assert.equal(cold('heard.offset'),1.45);assert.equal(cold('heard.speaker'),'Kade');
 cold('updateRadio(40);updateDefense(40)');assert.equal(cold('radio.flightOrder'),'flagshipLost');
 cold('playing=false;updateRadio(.01);updateDefense(.01)');
 assert.ok(cold("!!returnShip('cruiser0')&&!defenseState().commandLoss"));
});

test('approach protection limits both kinds of incoming fire without repairing earlier damage',()=>{
 const {pilot:{run}}=reliefBattle();
 run(`const d=defenseState(),flag=returnShip('cruiser0'),kade=returnShip('kade');d.flagOnScene=false;
 for(const ship of [flag,kade]){
  hurt(ship,1e5,1e5,'kinetic',false);hurt(ship,1e5,1e5,'explosive',true);
 }`);
 assert.equal(run('flag.health/flag.maxHealth'),.1);assert.equal(run('kade.health'),24);
 assert.equal(run('flag.shield'),6.5);assert.equal(run('kade.shield'),6.5);
 run(`kade.health=8;kade.shield=2;d.flagOnScene=true;hurt(kade,1e5,1e5,'kinetic',false)`);
 assert.equal(run('kade.health'),8);assert.equal(run('kade.shield'),2);
 run("hurt(flag,1e5,1e5,'explosive',false)");
 assert.equal(run('d.commandLoss.calls[0]'),'flagshipLost');
});


test('a queued environmental advisory cannot replay a finished casualty report',()=>{
 const {pilot:{run}}=reliefBattle();
 run(`hurt(returnShip('cruiser0'),100000,100000,'explosive',false);
 const loss=defenseState().commandLoss;flight.environmentCall='Visibility reduced. Check your instruments.';
 for(let i=0;i<180&&defenseState().commandLoss;i++)updateFlight(.04)`);
 assert.equal(run("loss.heard.join(',')"),'flagshipLost');
 assert.ok(run("!defenseState().commandLoss&&!!returnShip('cruiser0')"));
});
