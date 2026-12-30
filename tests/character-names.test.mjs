import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('Campaign speakers keep their names through the registry and UI',()=>{
 const run=game();
 const line='Mair Bell’s cutters met Rika Mohn, Els Venn and the Seventh Bell.';
 for(const fn of ['Registry.text','DisplayNames.text']){
  const translate=s=>run(fn+'('+JSON.stringify(s)+')');
  assert.equal(translate(line),line);
  for(const ref of ['kesselTalk.pressLift','kesselFlightTalk.pressThreeGone','kesselFlightTalk.pressSilent']){
   const line=run(ref+'[1]');
   assert.equal(translate(line),line);
  }
  const old='Osei Bell, Ida Venn and Rika Sato. Bell / Venn / Rika.';
  const expected='Kojo Vale, Ada Linn and Ena Senda. Vale / Linn / Rika.';
  assert.equal(translate(old),expected);
  assert.equal(translate(translate(old+' '+line)),expected+' '+line);
 }
});

test('An old pilot log can mention both generations of names',()=>{
 const run=game();
 const line=run(`Registry.pilot({log:['Osei Bell and Mair Bell met Ida Venn, Els Venn, Rika Sato and Rika Mohn. Rika.']}).log[0]`);
 assert.equal(line,'Kojo Vale and Mair Bell met Ada Linn, Els Venn, Ena Senda and Rika Mohn. Ena.');
});

test('the prison, guard ship, bartender and Dispatch contacts keep names of their own',()=>{
 const run=game(),shown=s=>run('DisplayNames.text('+JSON.stringify(s)+')');
 assert.equal(shown('Prison Station Mitchell'),'Thornwall Station');
 assert.equal(shown('Olin Marr · Bartender'),'Olin Pruett · Bartender');
 assert.equal(shown('Kez Marr'),'Kez Marr');
 assert.equal(shown('Choir Seed'),'Twelve-Note Seed');
 const caption=(speaker,line)=>run('transmissionCaption('+JSON.stringify(speaker)+','+line+')');
 assert.equal(caption('Merrit Fenn','strikeTalk.rescue[1]'),'Jonah Garrick');
 assert.equal(caption('Merrit Fenn','escortCalls.ambush'),'Jonah Garrick');
 assert.equal(caption('Orla Pike','recoveryReplies[1]'),'Dilys Roe');
 assert.equal(caption('Denny Hollis','borderTalk.clear[1]'),'Costa Amery');
 assert.equal(caption('Voss','courierTalk.hearing[1]'),'Tolliver Renwick');
 // His own calls about the pump, and every campaign line, stay his.
 for(const line of ['arrestTalk.brass[1]','recoveryReplies[2]','"A campaign line."'])assert.equal(caption('Voss',line),'Voss');
});

test('Hearth news about the admiral and Milo Rell stops when Rook has seen otherwise',()=>{
 const run=game();
 run("p=newPilot('classic');p.mission={source:'story',index:0,step:1}");
 assert.equal(run('rumorStands(393427)'),true);
 run("p.mission.isar={phase:'search'}");assert.equal(run('rumorStands(393427)'),false);
 run("p.mission.isar=null;p.mission.step=2");assert.equal(run('rumorStands(393427)'),false);
 assert.equal(run('rumorStands(393590)&&rumorStands(393594)'),true);
 run("p.sunwardWitness='saved'");assert.equal(run('rumorStands(393590)||rumorStands(393594)'),false);
 run("p.sunwardWitness='lost'");assert.equal(run('rumorStands(393594)'),true);
});

test('a notebook sighting names nobody the pilot has yet to meet',()=>{
 const run=game(),note=(slot,chapter)=>run(`p=newPilot('${slot}');p.chapter=${chapter};observationNote({name:'Quay',badlandsQuay:true})`);
 assert.doesNotMatch(note('classic',5),/Strider/);
 assert.doesNotMatch(note('free',0),/Strider/);
 assert.match(note('classic',11),/Strider/);
});
