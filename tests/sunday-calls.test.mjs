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
   assert.match(run('ui.className'),['address','recognition'].includes(line)?/spire-desk/:/cedar-gallery/);
   assert.ok(run('ui.innerHTML.includes(esc(kesselTalk.'+line+'[1]))'));
   if(next)run("kesselRoomAction('"+next+"')");
  };
  cue('saucer','cup');
  cue('roll','dressing');
  cue('pins','dressing');
  for(const line of ['time','silent'])cue(line,'sunday');
  cue('offer','border-papers',copy?'later':'sign');
  if(copy){
   for(const line of ['hold','number','pocket'])cue(line,line==='number'?'sunday':'border-papers');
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
  cue('recognition','writing-table');
  for(const line of ['folio','pad','collar'])cue(line,'collar');
  assert.equal(run('expeditionLeg()'),'kesselDepart');
 });
}

test('the desk flashes for three separate rings, then the station clock keeps running',()=>{
 const run=game();
 const readings=run('Array.from({length:1301},(_,i)=>spireClockPose(i/100,i/100))');
 let on=false,starts=[];
 for(const [i,p] of readings.entries()){
  assert.ok(p.glow>=0&&p.glow<=1);
  if(!on&&p.glow>.1)starts.push(i/100);
  on=p.glow>.1;
 }
 assert.deepEqual(starts,[1.59,3.38,5.17]);
 assert.equal(readings.at(-1).glow,0);
 assert.ok(readings.at(-1).second>readings[800].second);
 assert.equal(run('spireClockPose(2,-1).glow'),0);
});
