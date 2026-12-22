import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function descent(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};renderGoldenCanyon=()=>{};showHome();
 p=newPilot('classic');p.chapter=4;p.riftSurvey=1;p.cargo.Food=holdSize();
 const index=ClassicStory[4].steps.findIndex(st=>st.quillRoom==='dig'),st=ClassicStory[4].steps[index];
 p.system=st.system;p.port=st.targetName;
 p.mission={source:'story',index:4,step:index,system:p.system,n:0,quillRevision:1,universityOffer:true};
 spawnLocal();showExpeditionRoom();
 const act=expeditionRoomAction,visit=()=>p.mission.goldenVisit,resume=()=>startPilot('classic');
 const reach=key=>{
   for(let i=0;i<40&&goldenCue()!==key;i++)
    act(({beacon:'shelf',fieldFootsteps:'walk',stone:'show',trenchLeave:'ramp'})[goldenCue()]||'next');
   if(goldenCue()!==key)throw Error('Failed to reach '+key);
 };`);
 return run;
}

test('the lamp reply persists through the count and the two panels fit even with a full hold',()=>{
 const run=descent();
 run("reach('beacon');act('lamp-2')");
 assert.ok(run("!p.goldenLampReply&&!ui.innerHTML.includes('expedition:lamp-2')"));
 run("act('ridge');act('lamp-6');resume()");
 assert.match(run('ui.innerHTML'),/after the gap/);
 assert.match(run('ui.innerHTML'),/6 \+ 2/);
 run("act('lamp-8');act('lamp-2');act('lamp-6');resume()");
 assert.ok(run("!!p.goldenLampReply&&!visit().lampMiss&&!ui.innerHTML.includes('expedition:lamp-')"));
 assert.match(run('ui.innerHTML'),/NELL IVES/);
 run("act('shelf');reach('panelCut');act('light');act('trace');reach('rackCall');act('stow')");
 assert.match(run('observationNote(senetPanelEntry)'),/left the lamp on/);
 run("reach('rackRelease');act('board');resume()");
 assert.match(run('observationNote(senetPanelEntry)'),/last two came up the ramp/);
 assert.match(run('ui.innerHTML'),/Nell’s count matches your signal/);
 assert.ok(run("p.senetPanels==='aboard'&&load()===holdSize()&&ui.innerHTML.includes('Hold '+load()+' / '+holdSize())"));
});

test('direct descent remains available after a missed count and an explicit skip cuts to the ground',()=>{
 const run=descent();
 run("reach('beacon');act('ridge');act('lamp-6');act('shelf');reach('canyonGear')");
 assert.match(run('ui.innerHTML'),/Skip landing/);
 run("act('next');resume()");
 assert.ok(run('!p.goldenLampReply&&visit().parkCut&&visit().travel===895'));
 run("reach('panelCut');act('light');act('trace');reach('rackCall');act('stow');reach('rackRelease');act('board')");
 assert.doesNotMatch(run('ui.innerHTML'),/matches your signal/);
 assert.doesNotMatch(run('observationNote(senetPanelEntry)'),/flashes/);
});

test('timed dialogue cannot teleport the formation, even with uneven frame times or a missing clock',()=>{
 const run=descent();
 run(`const flyTo=cue=>{
  let peak=0;
  for(let frame=0;frame<3000&&goldenCue()!==cue;frame++){
   const dt=[.05,1/60,1/30,1/90][frame%4],before=visit().travel||0;
   if(frame===130){delete visit().pathTime;save();resume()}
   updateGoldenScene(dt);
   const speed=(visit().travel-before)/dt;
   if(!(speed>=0&&speed<=44))throw Error('Bad speed '+speed+' at '+goldenCue());
   peak=Math.max(peak,speed);
  }
  return goldenCue()===cue&&peak>30;
 };`);
 assert.ok(run("flyTo('beacon')&&visit().travel===525"));
 run("act('shelf')");
 assert.ok(run("flyTo('fieldFootsteps')&&visit().travel===895&&!visit().parkCut"));
});

test('checking the ridge keeps the canyon live and an early answer does not skip the flight to the shelf',()=>{
 const run=descent();
 run(`let frames=0;renderGoldenCanyon=()=>frames++;
 reach('beacon');act('ridge');frames=0;updateGoldenScene(.05);
 const first=visit().travel,atReceiver=frames;act('shelf');updateGoldenScene(.05);`);
 assert.equal(run("goldenBackdrop('canyon','beacon')"),null);
 assert.ok(run("atReceiver===1&&first>0&&visit().travel>first&&visit().travel-first<2"));
 run('for(let i=0;i<380;i++)updateGoldenScene(.05)');
 assert.ok(run('visit().travel>525&&visit().travel<620'));
});
