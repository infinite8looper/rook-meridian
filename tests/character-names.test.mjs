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
