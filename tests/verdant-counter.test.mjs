import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function arrive(){
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:2,hullRegistry:845,rank:5,credits:31500,port:'Pueblo Station',system:'Colorado',brasswaterSurvey:1,redMesaSurvey:1,
  fennClaim:{kept:true,sent:true,met:true,decision:'appeal',inquiry:{tug:'Sedge',recorder:'west'}}});
 spawnLocal();stationPage('concourse');
 const act=doAction,bar=()=>act('dock:bar'),talk=id=>act('talkresident:'+id),meal=id=>act('supper:'+id),
  book=()=>p.verdantSupper,crew=()=>residentVisit().regulars,saveAgain=()=>{save();startPilot('classic');bar()},
  slip=id=>{meal('ask-'+id);meal('shift');meal('counter')},
  turn=()=>{act('dock:market');bar()};
 bar()`);
 return run;
}
test('Verdant Reach draws three guests and keeps the two workers on separate shifts',()=>{
 const run=arrive();
 run(`const seen=new Set(),offers=new Set();let shiftOK=true;
 for(let i=0;i<90;i++){
  const ids=crew().map(q=>q.id);
  shiftOK&&=new Set(ids).size===3&&!(ids.includes('eben')&&ids.includes('talla'));
  for(const seat of crew()){seen.add(seat.id);offers.add(seat.offer?.kind)}
  const keep=JSON.stringify(crew());act('dock:dispatch');act('dock:news');bar();
  shiftOK&&=keep===JSON.stringify(crew());turn();
 }`);
 assert.ok(run('shiftOK&&seen.size===5&&quietOccupants()[0].id==="kit"'));
 assert.ok(run("offers.has('mission')&&offers.has('rumor')&&offers.has('knowledge')"));
 assert.ok(run("ui.innerHTML.includes('Sedge is flying again')&&ui.innerHTML.includes('talkresident:kit')"));
 run("talk('kit')");
 assert.ok(run("!ui.innerHTML.includes('Sedge is flying again')&&ui.innerHTML.includes(supperLines.kit.clock)"));
});
for(const table of ['private','music'])test('Two places · '+table+' requires both slips, survives Continue, and pays off on the next docking',()=>{
 const run=arrive();
 run(`const before=p.credits,roster=JSON.stringify(crew());
 meal('start');const stale=!book();talk('kit');meal('start');meal('slot-20');
 const noShortcut=book().time==null;slip('talla');const one=supperStage(book());
 saveAgain();talk('kit');slip('eben');meal('slot-0');const early=supperStage(book());
 meal('slot-35');const late=supperStage(book());meal('music');const still=!book().table;
 meal('slot-20');meal('${table}');meal('${table==='music'?'private':'music'}');
 const unaltered=roster===JSON.stringify(crew());turn();saveAgain();`);
 assert.ok(run("stale&&noShortcut&&one==='half'&&early==='early'&&late==='late'&&still&&unaltered"));
 assert.ok(run(`book().table==='${table}'&&book().time===20&&!book().returned&&supperLog().includes('18:20')`));
 run(`launch();finishApproach();dockAt(laneRoutePort('Pueblo Station'));bar();talk('kit');
 const outcome=supperSpeech(verdantRoom.byId.get('kit'));meal('ask-eben');meal('counter');meal('ask-talla');saveAgain()`);
 assert.ok(run(`book().returned&&outcome===supperLines.kit.${table==='music'?'bandEnd':'quietEnd'}&&p.credits===before&&p.fennClaim.inquiry.tug==='Sedge'`));
 assert.ok(run(`Object.keys(book().heard).length===3&&supperLog().includes(supperLines.talla.${table})`));
});
test('a kitchen call grants no job or purchase, and hearing a caller never overwrites a real patron',()=>{
 const run=arrive();
 run(`talk('kit');meal('start');const absent=['eben','talla'].find(id=>!crew().some(q=>q.id===id));
 const seats=JSON.stringify(crew()),cash=p.credits;
 meal('ask-'+absent);const call=residentVisit().paged;
 act('residentaccept:'+absent);meal('slot-20');act('residentleave');meal('shift')`);
 assert.ok(run("call.id===absent&&!call.offer&&!book()[absent]&&!book().time&&!residentVisit().paged&&seats===JSON.stringify(crew())&&cash===p.credits&&!p.mission"));
});
test('every personal line for the kitchen has an installed take, including both dinner outcomes',()=>{
 const run=arrive();
 assert.equal(run(`verdantRoom.people.flatMap(person=>[person.intro,person.returning,
  ...person.rumors.map(([key])=>verdantRoom.lines[key]),
  ...['missionReplies','bribeLines','receipts','reportLines','reportReceipts'].flatMap(k=>Object.values(person[k]||{})),
  ...Object.values(supperLines[person.id]||{})].filter(line=>VoiceBank.clips[VoiceBank.key(line,person.name)])).length`),55);
});

function offer(kind,issuer=''){
 const run=arrive();
 run(`talk('kit');meal('start');slip('eben');
 for(const person of verdantRoom.people)p.rep[person.faction]=0;
 let seat;
 for(let i=0;i<100&&!seat;i++){turn();seat=crew().find(q=>q.offer?.kind==='${kind}'&&(!'${issuer}'||q.id==='${issuer}'))}
 const {id,offer}=seat,guest=verdantRoom.byId.get(id),cash=p.credits;
 const accept=()=>act('residentaccept:'+id);talk(id);accept()`);
 return run;
}
test('a paid report survives Continue beside an unfinished supper booking',()=>{
 const run=offer('knowledge');
 run('accept();saveAgain()');
 assert.ok(run('p.residentHeard[offer.id]&&p.credits===cash-offer.price&&book().eben&&!book().talla'));
 assert.ok(run("quietAssignOffer(guest,()=>0,'repeat')?.kind!=='knowledge'"));
});
for(const issuer of ['iven','eben'])test(issuer+' remembers an assignment even when Rook is helping Kit',()=>{
 const run=offer('mission',issuer);
 assert.ok(run("p.mission.def.key===offer.job.key&&p.mission.def.barPatron.base===p.port"));
 run("finishApproach();dockAt(laneRoutePort('Pueblo Station'));bar();for(let i=0;i<60&&!crew().some(q=>q.id===id);i++)turn();talk(id)");
 assert.ok(run("residentVisit().reply===guest.missionReplies.active&&book().eben"));
 run("residentMissionOutcome(offer.job,'success');talk(id)");
 assert.ok(run('residentVisit().reply===guest.missionReplies.success&&book().eben'));
});
