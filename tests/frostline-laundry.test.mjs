import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(storage=new Map(),resume=false){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};ui.querySelector=()=>null;
 const act=doAction,tap=k=>act('laundry:'+k);
 function land(port){p.port=port;spawnLocal();receiveWardPost(port);stationPage('concourse')}
 function readLetter(){act('wardroll:inbox');act('back');tap('meet')}
 function identify(){tap('find');tap('bed1')}
 ${resume?"act('slot:classic')":`p=newPilot('classic');p.chapter=13;p.system='Alaska';p.prisonSurvey=true;
 p.artifacts={[wardSpool.id]:{system:'Alaska'}};p.folioStudy={source:'tape',guided:false};
 p.wardPost={to:'laundry',reply:'Alaska I'};p.credits=200;land('Alaska I')`}`);
 return run;
}

test('the cuff waits for the letter and the right witness, and travels with the pilot',()=>{
 const storage=new Map(),r=setup(storage);
 assert.equal(r("tap('meet');tap('find');laundryStage()"),'');
 assert.equal(r("readLetter();laundryStage()"),'thanks');
 assert.equal(r("tap('carry');tap('find');tap('bed4');tap('tender');laundryStage()"),'retry');
 assert.match(r('ui.innerHTML'),/Compare the three statements/);
 assert.match(r('ui.innerHTML'),/Turn over the fox cuff/);
 assert.ok(r("tap('play1');laundryStage()==='retry'&&p.credits===200"));
 assert.equal(r("tap('bed1');laundryStage()"),'owner');
 assert.equal(r("tap('carry');tap('tender');p.credits"),200);
 assert.ok(r("!p.mission&&laundryStage()==='carry'"));
 const next=setup(storage,true);
 assert.equal(next("stationPage('concourse');tap('deliver');laundryStage()"),'carry');
 assert.match(next("land(laundryYard);laundryDesk()"),/Give Arlen/);
 assert.equal(next("tap('deliver');tap('deliver');laundryStage()"),'ears');
 assert.match(next("land(laundryRoom.port);laundryDesk()"),/Show her/);
 assert.ok(next("tap('meet');p.wardPost.shown&&!laundryDesk()"));
 assert.match(next("wardTranscript()"),/six stitches/);
 assert.match(next("wardTranscript()"),/Six orange stitches/);
 assert.equal(next("land(laundryYard);laundryDesk()"),'');
});

test('a stamped receipt requires fare and a return landing, including after a reload',()=>{
 const storage=new Map(),r=setup(storage);
 assert.equal(r("p.wardPost.to='ivers';readLetter();laundryStage()"),'seal');
 assert.equal(r("identify();p.credits=159;tap('tender');laundryStage()"),'owner');
 assert.equal(r("p.credits=160;tap('tender');tap('tender');p.credits"),0);
 const next=setup(storage,true);
 assert.equal(next("stationPage('concourse');laundryStage()"),'tender');
 assert.equal(next("land(laundryYard);tap('deliver');laundryStage()"),'tender');
 assert.equal(next("land(laundryRoom.port);laundryStage()"),'receipt');
 assert.ok(next("tap('meet');p.wardPost.shown&&!laundryDesk()&&p.credits===0"));
 assert.doesNotMatch(next('ui.innerHTML'),/six orange stitches/);
 assert.match(next('wardTranscript()'),/RECEIVED/);
});

test('the public bar stays open independently of the correspondence',()=>{
 const r=setup();
 r("p.wardPost.read=true;p.folioStudy.source='print';stationPage('bar')");
 assert.equal(r('laundryStage()'),'');
 assert.ok(r("quietOccupants().length===3&&quietOccupants().some(q=>q.id==='hettie')&&new Set(quietOccupants().map(q=>q.id)).size===3"));
 assert.match(r('ui.innerHTML'),/Hear another rumor/);
 assert.equal(r("const before=barIndex;act('rumor');barIndex-before"),1);
 assert.equal(r("act('talkresident:hettie');act('rumor');barIndex-before"),1);
 assert.equal(r("p.folioStudy.source='tape';p.slot='free';laundryStage()"),'');
});

test('the freight passage keeps the berth selected and releases the final approach in either direction',()=>{
 const r=setup();
 r(`const [east,west]=frostlineFreightCut,shore={name:laundryRoom.port},yard={name:laundryYard},gate={kind:'gate',destination:'New York'};
 const turn=V.add(east.start,[0,300,0]),aim=(from,to)=>freightCutBearing(from,to,'dock')`);
 assert.ok(r("dist(aim(west.end,yard),turn)<1&&dist(aim(west.end,gate),turn)<1"));
 assert.ok(r("const opening=aim(east.end,shore);dist(opening,aim(turn,yard))<1&&dist(aim(opening,shore),turn)<1"));
 assert.ok(r("aim(turn,yard)[0]>60000&&!aim(east.end,yard)&&!aim(turn,shore)&&!aim(turn,gate)"));
 assert.ok(r("!aim([0,20000,0],shore)&&!aim(east.end,{name:'Other'})&&!freightCutBearing(east.end,shore,'formation')"));
 assert.equal(r("p.mission={};aim(west.end,yard)"),null);
 assert.equal(r("p.mission=null;p.prisonSurvey=false;aim(west.end,yard)"),null);
});

test('Hettie can identify the owner without a guess and the pilot still decides who flies',()=>{
 const r=setup();
 r("readLetter();tap('find');tap('check')");
 assert.equal(r('laundryStage()'),'owner');
 assert.equal(r("tap('carry');laundryStage()"),'carry');
 assert.equal(r('p.credits'),200);
});
