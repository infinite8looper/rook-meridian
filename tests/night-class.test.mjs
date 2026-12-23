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
 assert.equal(run('new Set(seats.map(o=>o.id)).size'),6);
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

test('each seating has a witness for all three leads and keeps its six offers on Continue',()=>{
 const storage=new Map(),run=tutorial(storage);
 run(`act('dock:bar');const room=scholarRoom,names=new Set(),places=new Set();
  for(let i=0;i<18;i++){
   const all=quietOccupants();
   if(all[0].id!=='denby'||all.length!==6||new Set(all.map(x=>x.id)).size!==6||
    new Set(all.map(x=>x.seat)).size!==6||paperLeads({heard:all.slice(1).map(o=>o.id)})!==3)throw Error('Bad seating');
   all.forEach(o=>{names.add(o.id);places.add(o.seat)});
   act('dock:concourse');act('dock:bar');
  }
  talk();save()`);
 assert.ok(run('names.size===7&&places.size===6&&places.has("piano")'));
 assert.ok(run('room.people.filter(p=>p.misn).length===2&&room.people.filter(p=>p.bribes).length===5'));
 assert.equal(run('room.people.reduce((n,p)=>n+(p.bribes?.length||0),0)'),23);
 const resume=tutorial(storage,true);
 assert.equal(resume('JSON.stringify(quietOccupants())'),run('JSON.stringify(quietOccupants())'));
 assert.equal(resume("residentVisit().selected"),'denby');
});

test('all seven speakers have recordings for each contact, receipt, rumor and question',()=>{
 const run=tutorial();
 assert.ok(run(`scholarRoom.people.every(person=>{
  const script=[person.intro,person.returning,...person.refusal||[],
   ...person.rumors.map(([id])=>scholarRoom.lines[id]),
   ...(person.id==='denby'?Object.values(seventhLines):[paperWitnesses[person.id][1]]),
   ...(person.bribes||[]).flatMap(f=>[person.bribeLines[f],person.receipts[f]]),
   ...[person.reportLines,person.reportReceipts,person.missionReplies].flatMap(o=>Object.values(o||{}))];
  return script.every(line=>line&&VoiceBank.clips[VoiceBank.key(line,person.name)]);
 })`));
});

test('Ruth remembers an introduction across a save and keeps teaching after payment',()=>{
 const storage=new Map(),run=tutorial(storage);
 run(`p.credits=175000;act('dock:bar');talk();const offer=residentVisit().counter.offer;ask('begin');save()`);
 assert.ok(run('offer.kind==="bribe"&&offer.price>0&&nightClassState().phase==="fit"'));
 const resume=tutorial(storage,true);
 resume(`const offer={...residentVisit().counter.offer};act('residentaccept:denby');act('residentaccept:denby');save()`);
 assert.ok(resume(`p.credits===175000-offer.price&&!residentVisit().counter.offer&&
  residentVisit().reply===scholarRoom.people[0].receipts[offer.faction]&&
  p.residentHistory.Cambridge.denby.introductions.includes(offer.faction)&&nightClassState().phase==='fit'`));
});

for(const route of ['air','bag']){
 test('The seventh paper · '+route+' keeps interviews, delegates the roster and returns to Ruth',()=>{
  const storage=new Map(),run=tutorial(storage);
  run(`act('dock:bar');talk();act('paper:start');ask('begin');act('paper:start')`);
  assert.ok(run('!nightClassState().paper'));
  run(`align();ask('mark'+nightClassState().window);ask('before');
   land('Cambridge Research Station');ask('sample'+(nightClassState().window+1)%3);back();
   const guests=quietOccupants().slice(1).map(s=>s.id),offers=JSON.stringify(quietOccupants());
   act('paper:start');act('paper:air');act('paper:ask-'+guests[0]);
   const paper=paperClass().paper;`);
  assert.ok(run('paper.heard.length===0&&!paper.route'));
  run(`const visit=id=>{act('talkresident:'+id);act('paper:ask-'+id)};
   const who=guests[0],faction=scholarRoom.byId.get(who).faction;
   p.rep[faction]=-35;visit(who);`);
  assert.ok(run('paper.heard.length===0'));
  run(`p.rep[faction]=0;
   for(const id of guests){visit(id);act('paper:ask-'+id)}
   talk();act('paper:${route}');act('paper:${route==='air'?'bag':'air'}');act('paper:finish');save()`);
  assert.ok(run(`paper.route==='${route}'&&paper.heard.length===5&&!paper.finish&&!paper.delivered&&
   paperDestination().name==='Battleship Broadland'&&offers===JSON.stringify(quietOccupants())`));
  const desk=tutorial(storage,true);
  const schedule='const paper=paperClass().paper,r=paperRoster(),order=[0,1,2].sort((a,b)=>r.handoffs[a]-r.handoffs[b]);';
  desk(`${schedule}act('paper:deliver');`);
  assert.ok(desk('!paper.delivered'));
  desk("land('Battleship Broadland')");
  assert.match(desk('paperDesk()'),/paper:deliver/);
  assert.doesNotMatch(desk('paperDesk()'),/paper:(time|bag)\d/);
  if(route==='bag')desk('paper.retry=true;paper.stamps=[order[0]]');
  desk('save()');
  const finish=tutorial(storage,true);
  finish(schedule);
  assert.equal(finish('JSON.stringify(r)'),desk('JSON.stringify(r)'));
  finish("act('dock:concourse');act('paper:deliver');act('paper:deliver')");
  assert.ok(finish('!paper.retry'));
  if(route==='bag')assert.ok(finish('JSON.stringify(order)===JSON.stringify(paper.stamps)'));
  else assert.match(finish('paperDesk()'),/Radio booked/);
  assert.ok(finish("paper.delivered&&!paper.finish&&paperDestination().name==='Cambridge'"));
  finish("act('paper:finish');back();act('paper:finish');act('paper:finish');save()");
  assert.ok(finish(`paper.finish==='${route==='air'?'live':'chain'}'&&!p.mission&&p.credits===6500&&
   !paperDestination()&&nightClassState().phase==='dawn'&&pilotAddresses().people.some(e=>e.note.includes(paperNote()))`));
  assert.equal(tutorial(storage,true)('paperNote()'),finish('paperNote()'));
 });
}

test('private stories require standing and each introduction has a priced offer at the right table',()=>{
 const run=tutorial();
 run(`act('dock:bar');
  const cast=scholarRoom.people;
  const stories=cast.flatMap(p=>p.rumors.map(row=>row[0]));
  const contacts=[];
  for(const person of cast){
   for(const faction of person.bribes||[]){
    const offer=quietAvailableOffer(person,quietIntroduction(faction));
    if(offer?.faction===faction&&offer.price===reconciliationCost(faction)&&offer.price>0)contacts.push(faction);
   }
  }
  const tutor=cast[0],draw=()=>quietAssignOffer(tutor,()=>.999,'counter');
  const surname=tutor.faction;
  p.residentHeard=Object.fromEntries(tutor.rumors.filter(([id])=>id!=='reachExam').map(([id])=>[id,true]));
  p.rep[surname]=39;`);
 assert.equal(run('stories.length'),32);
 assert.equal(run('new Set(stories).size'),31);
 assert.equal(run('contacts.length'),23);
 assert.equal(run('new Set(contacts).size'),7);
 assert.ok(run("draw()?.id!=='reachExam'"));
 run("p.rep[surname]=40;residentVisit().counter.offer=draw();talk()");
 assert.ok(run("residentVisit().reply===scholarRoom.lines.reachExam&&p.residentHeard.reachExam&&draw()?.id!=='reachExam'"));
 assert.ok(run("pilotAddresses().tips.some(t=>t.line===scholarRoom.lines.reachExam&&t.person===tutor&&t.clip)"));
});

test('an existing five-person visit keeps its conversations until the next change of seats',()=>{
 const storage=new Map(),run=tutorial(storage);
 run("act('dock:bar');residentVisit().regulars.pop();talk();save()");
 const restored=tutorial(storage,true);
 assert.equal(restored('JSON.stringify(quietOccupants())'),run('JSON.stringify(quietOccupants())'));
 assert.equal(restored('residentVisit().selected'),'denby');
 restored("act('dock:concourse');act('dock:bar')");
 assert.equal(restored('quietOccupants().length'),6);
});

test('the public house keeps Kade waiting through a witness, news and Continue',()=>{
 const storage=new Map(),run=tutorial(storage,false,'classic');
 run(`Object.assign(p,{chapter:4,tobinGift:true,rank:9,kadeCheckedIn:true,quillBookmark:5,storyWork:{chapter:4,earned:true}});
 act('dock:universityCounter');talk();act('bicycle:wait');act('bicycle:pair');
 const friend=quietOccupants().slice(1).find(q=>quietCanTalk(scholarRoom.byId.get(q.id))).id;
 act('residentleave');act('talkresident:'+friend);act('bicycle:'+friend);save()`);
 assert.ok(run('p.bicycle.started&&!p.bicycle.ticket&&p.bicycle.heard.length===1&&canMeetVoss()'));
 const seats=run('JSON.stringify(quietOccupants())'),funds=run('p.credits');
 const next=tutorial(storage,true,'classic');
 assert.ok(next("lastPortTab==='bar'&&ui.innerHTML.includes('old ticket hall')&&!p.mission"));
 next(`act('residentleave');act('dock:news');act('dock:bar');talk();
 act('bicycle:single');act('bicycle:sent')`);
 assert.ok(next("p.bicycle.ticket==='wrong'&&!p.bicycle.sent"));
 next("act('bicycle:pair');act('bicycle:sent');act('bicycle:rail');save()");
 assert.equal(next('JSON.stringify(quietOccupants())'),seats);
 assert.ok(next("p.bicycle.ticket==='found'&&p.bicycle.sent&&canMeetVoss()"));
 const receipt=tutorial(storage,true,'classic');
 receipt("act('residentleave');act('dock:expedition')");
 assert.ok(receipt("p.mission.quillReoffer&&expeditionLines('pub')[0]==='backAtTable'"));
 assert.equal(receipt('p.credits'),funds);
});

test('the bicycle story respects witness standing, story timing and the two accounts of Voss',()=>{
 const run=tutorial(new Map(),false,'classic');
 run(`const tutor=scholarRoom.people[0];
 const promptFor=()=>bicycleChoices(tutor).map(row=>row[0]).join();
 Object.assign(p,{chapter:4,tobinGift:true});
 act('dock:universityCounter');talk();act('bicycle:early')`);
 assert.ok(run("!p.bicycle.started&&!ui.innerHTML.includes('two bells')"));
 for(const key of ['paper','pilot']){
  run(`p.vossQuestion='${key}';p.mission={universityOffer:true};p.bicycle={heard:[]}`);
  assert.equal(run('promptFor()'),key);
  assert.ok(run(`p.bicycle.heardFromRuth='${key}';bicycleSpeech(tutor).includes(cycleTutor['${key}'])`));
 }
 run(`p.mission=null;p.bicycle={started:true,heard:[]};p.quillBookmark=5;
 const visitor=scholarRoom.people[1];p.rep[visitor.faction]=-90`);
 assert.equal(run('bicycleBody(visitor)'),'');
 run("p.chapter=5;p.wickDestroyed=true;act('bicycle:return')");
 assert.equal(run('p.bicycle.ending'),'missed');
 run("p.bicycle={started:true,heard:['toll'],sent:true};act('bicycle:return')");
 assert.equal(run('p.bicycle.ending'),'home');
 assert.ok(run(`scholarRoom.people.every(person=>(person===tutor?Object.values(cycleTutor):[cycleWitness[person.id]])
  .every(line=>VoiceBank.clips[VoiceBank.key(line,person.name)]))`));
 run("p.slot='free'");
 assert.equal(run('bicycleBody(tutor)'),'');
});

test('Two bells survives fifty other log entries and only points home when the crew is safe',()=>{
 const run=tutorial(new Map(),false,'classic');
 run(`Object.assign(p,{chapter:4,quillBookmark:5,rank:9,tobinGift:true,kadeCheckedIn:true,storyWork:{chapter:4,earned:true}});
 act('dock:universityCounter');talk();act('bicycle:wait');
 const witness=quietOccupants().slice(1).find(q=>quietCanTalk(scholarRoom.byId.get(q.id))).id;
 act('residentleave');act('talkresident:'+witness);act('bicycle:'+witness);act('residentleave');
 talk();act('bicycle:pair');act('bicycle:sent');
 for(let i=0;i<55;i++)log('Flight '+i);
 const notes=()=>pilotAddresses().people.find(e=>e.person.id==='denby')?.note;
 const copy=JSON.stringify(p.bicycle)`);
 assert.ok(run("!p.log.some(t=>t.includes('Two bells'))&&notes()===bicycleNote()&&bicycleLog().includes(cycleWitness[witness])"));
 assert.ok(run("bicycleRecords().length===2&&!bicycleLog().includes(cycleTutor.home)&&!bicycleLog().includes(cycleTutor.missed)"));
 run(`Object.assign(p,{port:null,system:'Leeds',visited:['Cambridge','Leeds'],wickDestroyed:true});spawnLocal()`);
 assert.ok(run("!bicycleDestination()&&!bicycleLog().includes('bicycle:locate')"));
 run("Object.assign(p,{chapter:5,senetSheltered:true,storyWork:{chapter:5,target:95000}})");
 assert.ok(run("bicycleDestination()?.destination==='Cambridge'&&bicycleLog().includes('bicycle:locate')"));
 run(`let voiceList=null;AudioDeck.playConversation=(speaker,lines)=>voiceList=lines;
 mode='menu';page='log';prefs.voice=true;act('bicycle:listen')`);
 assert.ok(run("voiceList[0].speaker===scholarRoom.byId.get(witness).name&&voiceList[1].speaker==='Ruth Denby'"));
 run("act('bicycle:locate')");
 assert.ok(run("page==='map'&&chart.selected===bicycleDestination().id&&JSON.stringify(p.bicycle)===copy"));
 run("p.mission={source:'job'};page='log';act('bicycle:locate')");
 assert.ok(run("page==='log'&&!bicycleDestination()"));
 run("p.mission=null;p.system='Cambridge';spawnLocal()");
 assert.ok(run("bicycleDestination()?.name==='Cambridge'"));
 run("back();act('bicycle:return')");
 assert.ok(run("!bicycleDestination()&&notes()===bicycleNote()&&bicycleRecords().at(-1).line===cycleTutor.home"));
 run("ask('begin')");
 assert.ok(run("notes().includes(bicycleNote())&&notes().includes(nightPlateNote())"));
});

test('the notebook bells keep the clappers on their pins and follow Ruth’s recording through a turn',()=>{
 const run=tutorial(new Map(),false,'classic');
 run(`Object.assign(p,{chapter:5,wickDestroyed:true,bicycle:{started:true,sent:true,heard:['row']}});back();act('bicycle:return');
 let now=1000,t=0;globalThis.performance={now:()=>now};
 const strikesHeard=[],poses=[];
 AudioDeck.recordedTime=key=>key===VoiceBank.key(cycleTutor.bells,'Ruth Denby')?t:null;
 AudioDeck.cue=(key,pan,detail)=>strikesHeard.push([key,pan,detail]);
 const entry=Object.values(p.notebook).find(e=>e.id===cycleStudy);
 const view=notebookModel(entry,{mesh:(...args)=>poses.push(args)});
 const parts=Landmarks.bicycleBells();
 prefs.voice=true;mode='menu';page='notebook';counter.view=view;
 act('bicycle:lesson');view.extra();`);
 assert.ok(run("entry.system==='Cambridge'&&view.mesh===parts.frame&&view.fitOrbit&&parts.pivots[0][0]>0"));
 assert.ok(run("[parts.frame,parts.hammer].every(m=>m.p.length>300&&m.p.length===m.n.length&&m.p.every(Number.isFinite)&&m.n.every(Number.isFinite))"));
 assert.equal(run("strikesHeard.length"),0);
 run("t=4.02;view.extra();now+=92;view.extra()");
 assert.equal(run('strikesHeard.length'),1);
 assert.ok(run('poses.at(-2)[4][1][2]>0&&poses.at(-1)[4][1][2]===0'));
 run("phoneHoldStart=now;turningPhone=true;now+=3800;view.extra()");
 assert.ok(run('poses.at(-2)[4][1][2]===poses.at(-4)[4][1][2]'));
 run("turningPhone=false;phoneHoldTotal+=3800;now+=48;view.extra()");
 assert.ok(run("poses.at(-2)[4][1][2]<0&&poses.at(-2)[2]===parts.pivots[0]"));
 run("now+=1800;t=5.89;view.extra();view.extra()");
 assert.equal(run("strikesHeard.map(row=>row[2].kind).join()"),'brass,brass,teal');
 assert.equal(run("view.strikes[1]-view.strikes[0]"),54);
 // At impact the cylindrical mallet meets the elliptical bell profile.
 for(let i=0;i<2;i++){
  const r=[.379,.337][i],a=run('bicycleStroke(140,'+i+')');
  const y=.192+.156*Math.cos(a)-.25,z=r+.107+.156*Math.sin(a);
  let gap=Infinity;
  for(let t=0;t<1.5;t+=.001)gap=Math.min(gap,Math.hypot(y-.86*r*Math.sin(t),z-r*Math.cos(t))-.046);
  assert.ok(gap>=0&&gap<.0002,'strike gap '+gap);
 }
});
