import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// The order screen in the station header, from real missions and rooms.
test('a port names the current mission and the way to carry on with it',()=>{
 const {run}=game({startFree:false});
 const order=tab=>JSON.parse(run(`(()=>{lastPortTab='${tab}';const t=portTask(null);return JSON.stringify([t.goal,t.label,t.press])})()`));
 run("p=newPilot('free');p.port='Manhattan';mode='station'");
 assert.deepEqual(order('concourse'),['No current mission','See the work on offer at Dispatch','dock:dispatch']);
 assert.equal(order('dispatch')[2],null);
 // The next story step is flown somewhere else, so the way on is out.
 run("p.mission={source:'story',index:0,step:0,n:0,system:'California'};p.system='New York'");
 assert.equal(order('concourse')[2],'launch');
 // It is in this port, but not in this room.
 run("p=newPilot('classic');{const s=allStory()[2].steps[0],system=s.system||allStory()[2].system;Object.assign(p,{chapter:2,system,port:s.targetName,mission:{source:'story',index:2,step:0,n:0,system}})}");
 assert.ok(run('step().targetName'));
 assert.equal(order('news')[2],'dock:concourse');
});

test('Lonner, the bartender and Kade are named the same way on the step, the card and the header',()=>{
 const {run}=game({startFree:false});
 run("p=newPilot('classic');Object.assign(p,{chapter:2,system:'New York',port:'Manhattan',mission:{source:'story',index:2,step:0,n:0,system:'New York'}});mode='station';lastPortTab='concourse'");
 const all=()=>JSON.parse(run("JSON.stringify([step().text,portTask(null).goal,warningInvitation('concourse')])"));
 let [text,goal,card]=all();
 assert.equal(goal,'Speak to Lonner on the apron');assert.equal(text,goal+'.');
 assert.ok(card.includes('<h2>'+goal+'</h2>')&&card.includes('>Speak to Lonner<')&&!card.includes('Continue'));
 run("p.mission.warningRoom='bar'");[text,goal,card]=all();
 assert.equal(goal,'Ask the bartender about Kade');assert.equal(text,goal+'.');assert.ok(card.includes(goal));
 run('p.mission.willardRevision=7');
 assert.match(all()[2],/act primary.*Visit the arrivals bar/);
 run("Object.assign(p,{system:'California',port:'California Minor'});Object.assign(p.mission,{step:2,system:'California'})");
 assert.match(all()[2],/act primary.*Visit the terraformers’ canteen/);
 run("Object.assign(p,{system:'New York',port:'Manhattan'});Object.assign(p.mission,{step:0,system:'New York'})");
 // In flight the step is still the landing.
 run('p.port=null');assert.match(run('step().text'),/^Return to the Hearth arrivals bar/);
});

test('a story that is ready is the goal, and a bare Continue borrows its heading',()=>{
 const {run}=game({startFree:false});
 run("p=newPilot('classic');p.chapter=1;p.port='Manhattan';mode='station';lastPortTab='concourse'");
 assert.equal(run('portTask(null).goal'),'Meet Kade and Ward at the Hearth arrivals bar');
 // Until the pilot has earned the next call, the sum is the goal, in port and in flight.
 run('beginStoryInterval()');
 assert.equal(run('portTask(null).goal'),'Earn 3,500 cr more in net worth for the next call');
 run('p.storyWork.earned=true');
 assert.equal(run('portTask(null).goal'),'Meet Kade and Ward at the Hearth arrivals bar');
 const named=heading=>run(`portStepName({textContent:'Continue',closest:()=>({querySelector:()=>${heading?`({textContent:'${heading}'})`:'null'}})})`);
 assert.equal(named('Flight plan'),'Flight plan');
 assert.equal(named(''),'Hear the rest');
});

test('the page button carries the order, but a shop counter never does',()=>{
 const {run}=game({startFree:false});
 run("p=newPilot('free');p.port='Manhattan';mode='station';const next={textContent:'Accept assignment',dataset:{action:'accept:0'}}");
 const order=tab=>JSON.parse(run(`(()=>{lastPortTab='${tab}';const t=portTask(next);return JSON.stringify([t.label,t.press,!!t.marked])})()`));
 assert.deepEqual(order('dispatch'),['Accept assignment','accept:0',true]);
 assert.equal(order('market')[2],false);
});

test('scene keys follow the input in use, and a phone shows none',()=>{
 const {run}=game({startFree:false});
 run(`const sceneKeys=()=>{const next={dataset:{}},skip={dataset:{}},was=ui.querySelectorAll;mode='cine';
   ui.querySelectorAll=s=>s.includes('next')?[next]:s.includes('skip')?[skip]:[];
   try{markSceneKeys()}finally{ui.querySelectorAll=was}return [next.dataset.key||'',skip.dataset.key||''].join('/')}`);
 const shown=input=>run(`(()=>{taskInput=()=>'${input}';return sceneKeys()})()`);
 assert.equal(shown('keyboard'),'Enter/Esc');
 assert.equal(shown('pad'),'A/B');
 assert.equal(shown('touch'),'/');
});

test('focus hides the primary keycap without moving the button under the pointer',()=>{
 const {run}=game({startFree:false});
 const states=run(`(()=>{
  mode='menu';
  const next={dataset:{},closest:()=>null},other={dataset:{}};
  ui.querySelector=()=>null;
  ui.querySelectorAll=s=>s.startsWith('button.primary')?[next]:[next,other];
  return [document.body,other,next].map(el=>{
   document.activeElement=el;updatePortGuide();
   return [next.dataset.key,'keyHidden' in next.dataset].join('/');
  }).join(' ');
 })()`);
 assert.equal(states,'Enter/false Enter/true Enter/false');
});

test('every remote Choir invitation changes from Plot to Launch, and yields to a different chart route',()=>{
 const {run}=game({startFree:false});
 run('mountViewer=()=>{}');
 for(let chapter=1;chapter<=12;chapter++){
  run(`p=newPilot('classic');Object.assign(p,{chapter:${chapter},rank:25,system:'Colorado',port:'Denver',launchTarget:'Denver',storyWork:{chapter:${chapter},earned:true,target:1}});
   routeEnd=null;spawnLocal();stationPage('dispatch');doAction('acceptstory')`);
  const title='Chapter '+(chapter+1);
  assert.match(run('plottedInvitation()||""'),/^Launch for /,title);
  assert.equal(run("ui.innerHTML.includes(plottedInvitation())&&!ui.innerHTML.includes('data-action=\"acceptstory\"')"),true,title);
  assert.equal(run("portTask(null).press"),'launch',title);
  run("routeEnd='Texas'");
  assert.equal(run("plottedInvitation()"),null,title);
 }
});

test('the university briefing stays available at Scholar’s Reach and an active contract keeps its own orders',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:4,system:'Cambridge',port:'Cambridge',quillCourse:true});routeEnd=null;spawnLocal();stationPage('dispatch')`);
 assert.equal(run('plottedInvitation()'),null);
 assert.match(run('dispatchBody()'),/Go to the bar/);
 run("p.port='elsewhere';p.mission={source:'job'}");
 assert.equal(run('plottedInvitation()'),null);
});
