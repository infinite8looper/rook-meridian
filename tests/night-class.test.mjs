import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function tutorial(storage=new Map(),resume=false,slot='free'){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 const act=doAction,ask=key=>act('classplate:'+key),talk=()=>act('talkresident:denby');
 function land(name){
   delete p.regionalBar;p.port=name;spawnLocal();stationPage('concourse');
 }
 function back(){land('Cambridge');act('dock:bar');talk()}
 function align(){
  const s=nightClassState();
  for(let i=0;i<3&&s.x;i++)ask(s.x<0?'right':'left');
  if(s.y)ask(s.y<0?'down':'up');
 }
 ${resume?"act('slot:"+slot+"')":"p=newPilot('"+slot+"');Object.assign(p,{system:'Cambridge',hullRegistry:63});land('Cambridge')"}`);
 return run;
}

test('the public house has a fixed tutor, local contacts and preserved terminal offers',()=>{
 const run=tutorial();
 run("act('dock:bar');const room=residentRoom(),seats=quietOccupants(),copy=JSON.stringify(seats)");
 assert.equal(run('new Set(seats.map(o=>o.id)).size'),5);
 assert.ok(run("seats[0].id==='denby'&&brokerOffers().every(f=>room.people.some(person=>person.bribes?.includes(f)))"));
 assert.ok(run("seats.some(o=>o.offer?.job?.barPatron.id===o.id)"));
 run("act('dock:dispatch');act('dock:news');act('dock:bar')");
 assert.equal(run('JSON.stringify(quietOccupants())===copy'),true);
 run("ask('begin');act('talkresident:greve');ask('begin')");
 assert.ok(run('!p.nightClass'));
 run("act('residentaccept:greve');enterFlight();land('Cambridge');const assignment=JSON.stringify(p.mission);act('dock:bar');talk();ask('begin');align()");
 assert.ok(run("p.mission?.def?.barPatron.id==='greve'&&JSON.stringify(p.mission)===assignment&&nightClassState().phase==='read'"));
});

for(const [question,answer,port] of [['before','dawn','Cambridge Research Station'],['after','echo','Cardiff Mining Facility']]){
 test('Ruth · '+question+' needs the matching observation and an actual return trip',()=>{
  const storage=new Map(),run=tutorial(storage);
  run("act('dock:bar');talk();ask('begin');ask('before');ask('mark0');ask('left');save()");
  const mid=tutorial(storage,true);
  assert.ok(mid("nightClassState().phase==='fit'&&nightClassState().x===1&&ui.innerHTML.includes('night-sky')"));
  mid("align();const s=nightClassState();ask('late');ask('mark'+(s.window+1)%3);ask('mark9')");
  assert.ok(mid("s.phase==='read'&&s.miss==='scratch'&&s.light==='late'"));
  mid("ask('mark'+(s.window+2)%3)");
  assert.ok(mid("s.phase==='read'&&s.miss==='early'"));
  mid(`ask('mark'+s.window);ask('${question}');ask('before');ask('after');back();ask('sample'+(s.window+1)%3)`);
  assert.ok(mid(`s.phase==='${question}'&&!s.proof&&nightPlateNote().includes(classSources[s.phase].request)`));
  mid("openPage('log');ask('locate')");
  assert.ok(mid(`page==='map'&&chart.selected===world.find(w=>w.name==='${port}').id`));
  mid(`back();land('${port}');ask('sample'+s.window);save()`);
  const desk=tutorial(storage,true);
  assert.ok(desk("nightClassState().retry&&!nightClassState().proof"));
  desk("const s=nightClassState();ask('sample'+(s.window+1)%3);ask('sample'+(s.window+1)%3)");
  assert.ok(desk("s.proof&&!s.retry&&p.log.filter(line=>line.includes('One light less')).length===4"));
  desk("land('Cambridge')");
  assert.ok(desk("!s.told&&nightPlateNote().includes('landing slip')"));
  desk("act('dock:bar');talk();act('residentreplay:denby');save()");
  const finish=tutorial(storage,true);
  assert.ok(finish(`nightClassState().told&&nightClassState().phase==='${answer}'&&ui.innerHTML.includes(nightClassLines.${answer})`));
  assert.ok(finish("!p.mission&&residentDialogue(scholarRoom.people[0],residentVisit().counter).includes(nightClassLines.pencil)"));
  assert.ok(finish("Object.values(p.notebook).some(e=>e.id==='night-plates'&&notebookNote(e)===nightPlateNote())"));
  assert.ok(finish("pilotAddresses().people.some(e=>e.person.id==='denby'&&e.note===nightPlateNote())"));
 });
}

test('the night class leaves Kade’s invitation and early campaign information intact',()=>{
 const run=tutorial(new Map(),false,'classic');
 run("p.chapter=4;p.mission=null;p.quillCourse=true;act('dock:bar')");
 assert.ok(run("p.mission?.index===4&&expeditionRoom()==='pub'&&!p.nightClass"));
 run("p.mission=null;p.chapter=3;back();ask('begin')");
 assert.ok(run("!p.nightClass&&!ui.innerHTML.includes('Wick Sound')"));
 run("p.chapter=5;p.wickDestroyed=true;back();ask('begin')");
 assert.ok(run("p.nightClass&&nightPlateNote().includes('cushion')"));
});
test('each plate is backed by a finite model and each tutor line has a game recording',()=>{
 const run=tutorial();
 assert.ok(run("Object.values(nightClassLines).every(line=>VoiceBank.clips[VoiceBank.key(line,'Ruth Denby')])"));
 assert.ok(run("[0,1,2].every(i=>{const m=Landmarks.nightPlates(i);return m.p.length>0&&m.p.every(Number.isFinite)&&m.n.length===m.p.length})"));
});
