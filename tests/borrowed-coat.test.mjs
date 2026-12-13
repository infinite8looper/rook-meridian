import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function room(storage=new Map(),resume=false){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 const runners='Lane Hackers';
 const act=doAction,ask=id=>act('talkresident:'+id),coat=key=>act('coat:'+key);
 function stop(where){
  [p.system,p.port]=swimPorts[where];spawnLocal();stationPage('bar');
 }
 function find(id,offer=false){
  for(let i=0;i<120;i++){
   const seat=quietOccupants().find(q=>q.id===id);
   if(seat&&(!offer||seat.offer?.kind==='bribe')){ask(id);return}
   stationPage('concourse');stationPage('bar');
  }
  throw Error('No shift with '+id);
 }
 function begin(){
  act('residentleave');arrive('Galileo');flight.sequence=null;mode='flight';p.shield=maxShield();
 }
 const sample=(pos,dt)=>{flight.pos=pos.slice();updateEnvironment(dt)};
 const vein=()=>lensPoint(lensClouds[1].center);
 ${resume?"act('slot:free')":"p=newPilot('free');p.credits=200000;p.rep[runners]=0;p.rep['Liberty Rogues']=60;stop('sable')"}`);
 return run;
}

for(const source of ['San Orel','Bar broker']){
 test(source+' issues one receipt, retained when standing changes',()=>{
  const storage=new Map(),r=room(storage);
  r("p.introductionReceipts=false;find('san',true)");
  if(source==='San Orel')r("act('residentaccept:san');act('residentaccept:san')");
  else r("act('residentleave');act('reconcile:Lane%20Hackers');ask('san')");
  assert.equal(r("introductionReceipt(runners).source"),source);
  assert.ok(r("p.credits===140000&&factionStanding(runners)===60&&ui.innerHTML.includes('on the list now')"));
  const next=room(storage,true);
  next("act('residentaccept:san');act('residentleave');act('reconcile:Lane%20Hackers')");
  assert.ok(next("p.credits===140000&&introductionReceipt(runners).price===60000"));
  next("changeReputation(runners,-12,'Rival faction');act('log');act('addresses');act('addressview:brokers')");
  assert.ok(next("ui.innerHTML.includes('60,000 cr paid')&&reconciliationCost(runners)===12000"));
  assert.equal(next("introductionReceipt(runners).source"),source);
 });
}
test('the badge is discovered on acceptance and the notebook preserves its original berth and measured dose',()=>{
 const storage=new Map(),r=room(storage);
 const lookup=`const badgeKey=JSON.stringify(['artifact','veil-badge']),entry=()=>p.notebook[badgeKey];`;
 r(lookup+"find('san');notebookReconcile()");
 assert.equal(r("entry()"),undefined);
 r("coat('outside');const clean=notebookModel(entry());");
 assert.equal(r("clean.key"),'veil-badge-true-0');
 r("act('log');coat('inspect')");
 assert.ok(r("page==='notebook'&&notebookChoice===badgeKey&&ui.innerHTML.includes('Two bites')"));
 r("act('back')");
 assert.ok(r("page==='log'&&ui.innerHTML.includes('coat:inspect')"));
 r("act('back')");
 assert.ok(r("notebookNote(entry()).includes('Two bites')&&notebookNote(entry()).includes('ten seconds')"));
 r("begin();sample(vein(),90);stop('cedar');find('jen');coat('check-outside');delete p.notebook[badgeKey];save()");
 const next=room(storage,true);
 next(lookup+"notebookReconcile();const filed=notebookModel(entry());notebookReconcile()");
 assert.equal(next("filed.key"),'veil-badge-true-7');
 assert.ok(next("entry().system==='Galileo'&&notebookNote(entry()).includes('cleared')&&coatStrip(coatState()).includes('Outer gauge')"));
 assert.ok(next("Object.values(p.notebook).filter(e=>e.id==='veil-badge').length===1&&coatState().loss===coatState().rail"));
});

test('the single cabin pin and two rail pins leave actual clear bores through both faces of the badge',()=>{
 const r=room();
 r(`function clearTab(m,x,y){
  for(let i=0;i<m.p.length;i+=9){
   const [a,b,,c,d,,e,f]=m.p.slice(i,i+9);
   const edge=(u,v,s,t)=>(s-u)*(y-v)-(t-v)*(x-u);
   if(Math.abs((c-a)*(f-b)-(d-b)*(e-a))<1e-9)continue;
   const signs=[edge(a,b,c,d),edge(c,d,e,f),edge(e,f,a,b)];
   if(Math.min(...signs)>=0||Math.max(...signs)<=0)return false;
  }
  return true;
 }
 const inside=Landmarks.passageBadge(false,0),outside=Landmarks.passageBadge(true,7);`);
 assert.ok(r("inside.p.every(Number.isFinite)&&outside.n.every(Number.isFinite)&&outside.e.length*3===outside.p.length"));
 assert.ok(r("clearTab(inside,-1.85,0)&&!clearTab(outside,-1.85,0)"));
 assert.ok(r("[-.31,.31].every(y=>clearTab(outside,-1.85,y)&&!clearTab(inside,-1.85,y))"));
 assert.ok(r("Landmarks.passageBadge(true,7)===outside&&Landmarks.passageBadge(true,0).c.some((v,i)=>outside.c[i]!==v)"));
});

test('only the visible exchange replays after a payment or a resumed strip comparison',()=>{
 const storage=new Map(),r=room(storage);
 const monitor=`const voices=[];
 AudioDeck.playConversation=(name,lines)=>voices.push([name,lines]);
 const last=()=>voices.at(-1)[1],replay=id=>act('residentreplay:'+id);`;
 r(monitor+`find('san',true);act('residentaccept:san')`);
 assert.ok(r("last().includes(coatLines.san.paid)&&last().includes(coatLines.san.request)"));
 r("coat('inside');const count=voices.length;replay('jen');coat('outside')");
 assert.ok(r('voices.length===count&&last().length===1&&last()[0]===coatLines.san.inside'));
 r("begin();sample(vein(),11);stop('cedar');find('jen');coat('check-outside')");
 assert.ok(r("last().length===1&&last()[0]===coatLines.jen.retry"));
 const next=room(storage,true);
 next(monitor+"const before=JSON.stringify(p);replay('jen')");
 // The shift can also have a voiced offer below the strip reader. Only
 // append that line when the pilot actually sees its terms on this visit.
 assert.ok(next(`(()=>{
  const jen=spindleRoom.byId.get('jen'),shown=[...Object.values(jen.reportLines),...Object.values(jen.bribeLines)]
   .filter(line=>ui.innerHTML.includes(line));
  const tail=[coatLines.jen.retry,...shown];
  return before===JSON.stringify(p)&&voices.length===1&&last().includes(coatLines.jen.reader)&&
   shown.length<=1&&tail.every((line,i)=>last().at(i-tail.length)===line);
 })()`));
 next("p.coatBadge.rail=p.coatBadge.cabin;coat('check-inside');coat('check-outside')");
 assert.ok(next("voices.length===2&&last().length===1&&last()[0]===coatLines.jen.equal"));
 next("prefs.voice=false;stationPage('bar');replay('jen')");
 assert.ok(next("voices.length===2&&!ui.innerHTML.includes('residentreplay:')"));
});

test('the second table cannot resell a public introduction after a refusal and a cold restart',()=>{
 const storage=new Map(),r=room(storage);
 r(`p.rep[runners]=-21.25;find('san');coat('inside');act('residentaccept:san')`);
 assert.ok(r("!coatState()&&p.credits===200000&&!introductionReceipt(runners)"));
 r("act('residentleave');act('reconcile:Lane%20Hackers');save()");
 const second=room(storage,true);
 second("ask('san');coat('outside');coat('inside');begin();sample(vein(),11);stop('cedar');find('jen')");
 assert.ok(second("p.credits===119000&&coatState().side==='outside'&&ui.innerHTML.includes('already put you through')"));
 assert.ok(second("!ui.innerHTML.includes('Introduction · Lane Hackers')"));
});

for(const side of ['inside','outside']){
 test(side+' sample excludes berth shielding, trace, other clouds and suspended flight, and can be compared after Continue',()=>{
  const storage=new Map(),r=room(storage);
  r(`coat('outside');find('san');coat('${side}');begin();
   const berth=lensShelter(lensClouds[1].berth),offset=(x)=>V.add(berth.pos,[x,0,0]);
   for(const x of [0,401,450,499])sample(offset(x),.1);
   sample(lensPoint(lensClouds[0].center),.1);sample(V.add(vein(),[19990,0,0]),.1);
   mode='station';recordCoatExposure(11,{band:1,loss:2});mode='flight';`);
  assert.ok(r('coatState().seconds===0&&coatState().loss===0'));
  r("sample(vein(),5);save()");
  assert.ok(r("Math.abs(coatState().rail-3)<1e-6&&Math.abs(coatState().cabin-1.65)<1e-6"));
  r(`stop('cedar');find('jen');coat('check-${side}')`);
  assert.ok(r("!coatState().done&&coatLog().includes('ten seconds')"));
  r(`begin();sample(vein(),5);stop('cedar');find('jen');coat('check-${side==='inside'?'outside':'inside'}')`);
  assert.ok(r("coatState().missed&&!coatState().done&&ui.innerHTML.includes('Your strip')"));
  const after=room(storage,true);
  assert.ok(after("coatState().missed&&coatState().loss===coatState()."+(side==='inside'?'cabin':'rail')));
  after(`coat('check-${side}');coat('check-${side}');const fixed=JSON.stringify(coatState());begin();sample(vein(),2);stop('sable');find('san')`);
  assert.ok(after("coatState().done&&JSON.stringify(coatState())===fixed&&!coatLog()&&ui.innerHTML.includes('Two coats')"));
  assert.ok(after("!p.mission&&p.credits===200000&&p.log.filter(t=>t.includes('The borrowed coat')).length===2"));
 });
}
test('an unpowered shield leaves one trace and the pinholes identify the sample',()=>{
 const r=room();
 r("find('san');coat('inside');begin();p.shield=0;sample(vein(),10);stop('cedar');find('jen');coat('check-inside')");
 assert.ok(r("coatState().cabin===coatState().rail&&ui.innerHTML.includes('pinholes')&&!ui.innerHTML.includes('lighter')"));
});
