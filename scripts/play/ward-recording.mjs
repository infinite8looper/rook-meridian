// Start from ward-transfer's aboard.json. Keep the real media clock even
// with muted browser output. Never step the tape or relocate the pilot.
import assert from 'node:assert/strict';

export default async function recording(play){
 const read=play.evaluate;
 const click=action=>play.clickSelector('[data-action="'+action+'"]');
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("mode==='flight'&&p.artifacts[wardSpool.id]&&prefs.voice"));
 await play.tap('Escape');
 await click('log');
 await click('wardroll:open');
 await play.waitFor("counter.view?.key===wardSpool.id");
 const stopped="!wardPlaying&&!AudioDeck.isSpeaking()";
 const moving="wardPlaying?.offset>.05&&AudioDeck.isSpeaking()";
 assert.ok(await read(stopped));
 await click('wardroll:5');
 await click('wardroll:play');
 await play.waitFor(moving);
 await click('wardroll:stop');
 await play.waitFor(stopped);
 await click('wardroll:play');
 await play.waitFor(moving);
 await click('wardroll:2');
 await play.waitFor(stopped+"&&wardBed()===2");
 await click('wardroll:all');
 await play.waitFor(moving+"&&wardBed()===0");
 const panel="document.querySelector('#ward-roll')";
 await read(panel+".scrollIntoView({block:'nearest'});true");
 for(let i=0;i<6;i++){
  const active="wardBed()==="+i+"&&"+panel+".dataset.playing===";
  await play.waitFor(active+"'nurse'",12000);
  assert.ok(await read(panel+".scrollWidth<="+panel+".clientWidth+1"));
  if(i===5){
   for(let knock=1;knock<=4;knock++){
    await play.waitFor(active+"'knocks'&&Number("+panel+".dataset.knocks)==="+knock,8000,15);
    play.note('Knock '+knock+' at '+await read('wardPlaying.offset*wardTimes[5][0]'));
    if(knock===2)await play.shot('two');
   }
   await play.waitFor(active+"'nurse'&&"+panel+".dataset.knocks==='4'",4000);
  }else await play.waitFor(active+"'patient'",6500);
  const [at,ratio,out]=await read(`[AudioDeck.recordedTime(VoiceBank.key(wardTrack(${i}).line,wardRecorder)),
   ${panel}.querySelector('progress').value,${panel}.querySelector('output').textContent]`);
  assert.ok(at>0&&ratio>0&&ratio<1);
  assert.equal(out,i===5?'Nurse':await read("DisplayNames.text(wardTransfers["+i+"][0])"));
  play.note(JSON.stringify([i+1,at,ratio,out]));
  if(!i||i===5)await play.shot(i?'promise':'answer');
 }
 await play.waitFor(stopped,6500);
 await click('wardroll:play');
 await play.waitFor(moving);
 await play.tap('Escape');
 await play.waitFor(stopped+"&&page!=='notebook'");
 play.assertNoErrors();
}
