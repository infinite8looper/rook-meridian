import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

for(const copy of [false,true]){
 test('Brass Spire tracks the '+(copy?'second copy':'original address')+' without replaying the question on a turn',()=>{
  const run=game();
  run(`p=newPilot('classic');Object.assign(p,{chapter:9,rank:17,system:'Chugoku',port:'Kyoto Base',folioCustody:'Kade'});
   mountViewer=()=>{};const spoken=[];AudioDeck.speak=line=>spoken.push(line);
   spawnLocal();stationPage('bar');`);
  const cue=(line,art,next='next')=>{
   assert.equal(run("kesselCurrent('map')"),line);
   assert.equal(run("storyBackdrop"),'spire-'+art,line);
   assert.match(run('ui.className'),line==='address'?/spire-desk/:/cedar-gallery/);
   assert.ok(run('ui.innerHTML.includes(esc(kesselTalk.'+line+'[1]))'));
   if(next)run("kesselRoomAction('"+next+"')");
  };
  cue('saucer','cup');
  cue('roll','dressing');
  cue('pins','dressing');
  for(const line of ['time','silent'])cue(line,'border-papers');
  cue('offer','border-papers',copy?'later':'sign');
  if(copy){
   for(const line of ['hold','number','pocket'])cue(line,'border-papers');
   run("stationPage('bar')");
   cue('copiesReady','copy');cue('pencil','copy');cue('choiceAgain','copy','sign');
  }
  cue('passport',copy?'copy':'border-papers');
  cue('address','writing-table',null);
  assert.equal(run('p.kesselAddress'),copy?'copy':'original');
  run("kesselRoomAction('turn')");
  assert.match(run('ui.innerHTML'),/slip-fold turned/);
  assert.match(run('ui.innerHTML'),/slip-readable.*Sunday calls/);
  assert.equal(run('spoken.filter(line=>line===kesselTalk.address[1]).length'),1);
  run("kesselRoomAction('next')");
  cue('recognition','border-papers');
  for(const line of ['folio','pad','collar'])cue(line,'collar');
  assert.equal(run('expeditionLeg()'),'kesselDepart');
 });
}
