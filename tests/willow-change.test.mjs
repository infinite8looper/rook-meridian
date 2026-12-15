import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function market(alive=true){
 const {run}=game();
 run(`mountViewer=e=>{counter.view=e?notebookModel(e,renderer):null};
 renderPortVista=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:ClassicStory.length,system:'California',port:'Los Angeles',
  sunwardWitness:'${alive?'saved':'silence'}',weighHouse:{counted:true},rellStatement:{signed:false}});
 spawnLocal();stationPage('bar');
 const brass=k=>doAction('brass:'+k),desk=()=>doAction('weigh:desk');
 const visit=(system,port)=>{p.system=system;p.port=port;spawnLocal();stationPage('bar')};
 const resume=()=>{save();startPilot('classic');stationPage('bar')};
 const openScale=()=>{brass('lift-2');brass('open')};
 const state=()=>p.weighHouse,stock=p.credits;`);
 return run;
}
test('an old private tally leads back to the rack, never to the public relief stub',()=>{
 const r=market(false);
 r("desk();resume();brass('open');brass('lift-3');brass('supper');brass('post')");
 assert.ok(r("state().lift===3&&!state().roll&&!state().ticket&&!state().post&&ui.innerHTML.includes('leads left')"));
 r("visit('California','California Minor');brass('lift-2')");
 assert.ok(r("weighHouseAddress()&&!state().roll&&rellStatementLog().includes('third weight')"));
 r("visit('California','Los Angeles');openScale();brass('mass-0');brass('mass-1');brass('count-13');brass('return')");
 assert.ok(r("willowMass(state().bits)===150&&!state().ticket&&!state().countedRoll&&page==='notebook'"));
 r("visit('California','California Minor');openPage('notebook');brass('mass-0')");
 assert.ok(r("willowMass(state().bits)===150&&willowScalePanel().includes('Return to the weigh house')"));
});
test('relief fares and free pilots cannot spend the ward’s change',()=>{
 const r=market();
 r("doAction('weigh:fare');openScale();brass('supper')");
 assert.ok(r("!state().roll&&!willowScalePanel()&&state().sent==='fare'"));
 r("p.slot='free';state().sent='desk';openScale()");
 assert.ok(r("!state().roll&&!weighHouseHere()"));
});
for(const keep of ['return','supper'])test('one paid seat, one reply and the original account stays private · '+keep,()=>{
 const r=market(keep==='supper');
 r("desk();openScale();brass('mass-0');resume();brass('open');brass('mass-2');brass('mass-3');brass('count-14')");
 assert.ok(r("willowMass(state().bits)===135&&state().guess===14&&willowScalePanel().includes('Take it off')"));
 r("brass('count-13');brass('mass-0');resume();brass('open');brass('"+keep+"');brass('return');brass('supper');brass('post')");
 assert.equal(r('state().ticket'),keep);
 assert.ok(r("!state().post&&p.credits===stock&&!p.mission&&!state().disclosure&&!p.rellStatement.signed"));
 r("visit('New York','Manhattan');doAction('weigh:stub')");
 assert.ok(r("!state().collected&&ui.innerHTML.includes('Open the envelope')&&!ui.innerHTML.includes('Unroll the stub')"));
 r("brass('post');brass('post');resume()");
 assert.ok(r("state().post&&!state().collected&&p.log.filter(line=>line.startsWith('Hearth · ')).length===1"));
 assert.match(r("rellStatementLog()"),keep==='return'?/next roll/:/spoon/);
});
test('pan posts follow the beam pivots and the damped needle settles with the load',()=>{
 const r=market();
 r(`desk();openScale();let clockTime=0;globalThis.performance={now:()=>clockTime};
 const parts=[],scaleView=willowScaleModel({mesh(...args){parts.push(args)}});
 const tick=()=>{parts.length=0;clockTime+=25;scaleView.extra()};
 const findPart=name=>parts.find(a=>a[0]==='scale-'+name);
 const attached=()=>parts.filter(a=>a[0]==='scale-pan').every(([,m,v])=>{
  const [,,origin,,basis]=findPart('arm');
  const sign=Math.sign(v[0]);
  return Math.abs(v[0]-.9*sign*basis[0][0])<1e-6&&Math.abs(v[1]-(origin[1]+.265+.9*sign*basis[0][1]))<1e-6;
 });
 tick();const rack=findPart('weight-0')[2];brass('mass-0');
 for(let i=0;i<8;i++)tick();`);
 assert.ok(r("rack[0]>willowRackX(4)&&rack[1]===-.4&&findPart('weight-0')[2][1]>.6&&attached()"));
 r("brass('mass-2');brass('mass-3');let aligned=true;for(let i=0;i<80;i++){tick();aligned&&=attached()}");
 assert.ok(r("aligned&&Math.abs(scaleView.rig.angle)<.0001&&Math.abs(findPart('weight-0')[2][1]-.288)<.0001"));
 r("globalThis.matchMedia=()=>({matches:true});const reduced=willowScaleModel({mesh(){}});brass('mass-1');reduced.extra()");
 assert.ok(r("reduced.rig.steps[1]===1&&reduced.rig.angle===willowTilt(185)"));
});

for(const publicCount of [false,true])test('a '+(publicCount?'relief':'private')+' ticket points out each passage without committing the helm',()=>{
 const r=market();
 r(`Object.assign(p,{chapter:2,copperSurvey:1,rank:5,willardInvited:true,
  willardBookmark:{phase:'reoffer',step:2,line:0,revision:6},visited:['California','New York'],
  weighHouse:${publicCount?"{sent:'fare'}":"{sent:'desk',ticket:'supper'}"}});
  delete p.storyWork;
  visit('California','California Minor');launch();finishApproach();
  const mail=()=>{openPage('log');doAction('weigh:mail')};
  const gate=()=>laneRoutePort('gate:New York'),before=[objectiveId,flight.auto,routeEnd];
  mail();`);
 assert.ok(r("page==='map'&&chartSelectedContact()===gate()&&canRouteToBerth(gate())&&ui.innerHTML.includes('Best path + jump')"));
 assert.ok(r("JSON.stringify(before)===JSON.stringify([objectiveId,flight.auto,routeEnd])"));
 r("doAction('lanedock:'+gate().id);save();startPilot('classic')");
 assert.ok(r("flight.localCourse?.requestDock&&flight.localCourse.destination===gate().id&&getE(flight.auto)?.kind==='lane'"));
 r("manualFlight();p.mission={source:'job'}");
 assert.ok(r("!willowMailLeg()&&!canRouteToBerth(gate())"));
 r("p.mission=null;p.system='New York';p.port=null;spawnLocal();enterFlight();mail()");
 assert.ok(r("chartSelectedContact()===laneRoutePort('Manhattan')&&ui.innerHTML.includes('Best path + dock')"));
 assert.ok(r("!!laneRoutePort('gate:Magellan')&&!canRouteToBerth(laneRoutePort('gate:Magellan'))"));
 r("visit('New York','Manhattan')");
 assert.ok(r("!willowMailLeg()"));
 r(`doAction('${publicCount?'weigh:stub':'brass:post'}');resume();`);
 assert.ok(r("willowMailLeg()?.e===laneRoutePort('gate:California')&&willowMailLeg().label.includes('Kade')"));
 r("visit('California','Los Angeles')");
 assert.ok(r("willowMailLeg()?.e===laneRoutePort('California Minor')"));
 r("visit('California','California Minor');doAction('acceptstory')");
 assert.ok(r("!p.willardBookmark&&p.mission?.canteenPhase==='reoffer'&&!willowMailLeg()"));
});

test('the scales shortcut on Nav keeps the Copper Reach meeting and rejects stale addresses',()=>{
 const r=market();
 r(`Object.assign(p,{chapter:2,copperSurvey:1,willardInvited:true,rank:5,port:null,
    visited:['California','New York'],mission:{source:'story',index:2,step:2,system:p.system,n:0,willardRevision:6}});
  spawnLocal();enterFlight();buildStage(false);
  const meeting=obj().id,scales=laneRoutePort('Los Angeles'),use=e=>doAction('weigh:helm-'+e.id);
  flight.consolePage='Ship';use(scales);`);
 assert.ok(r("mode==='flight'&&obj().id===meeting&&!willowMailLeg()"));
 r("flight.consolePage='Nav';use(laneRoutePort('California Minor'))");
 assert.ok(r("mode==='flight'&&consoleMarkup('Nav').includes('Scales · Chart')"));
 r("use(scales)");
 assert.ok(r("page==='map'&&chartSelectedContact()===scales&&obj().id===meeting&&!flight.auto"));
});

test('Nav recomputes the letter destination and hides it on contract',()=>{
 const r=market();
 r(`Object.assign(p,{chapter:2,port:null,willardBookmark:{phase:'reoffer'},visited:['California','New York'],
    weighHouse:{sent:'desk',ticket:'return'}});
  spawnLocal();enterFlight();flight.consolePage='Nav';
  const out=willowHelmAddress(),use=e=>doAction('weigh:helm-'+e.id);`);
 assert.ok(r("out.e===laneRoutePort('gate:New York')&&consoleMarkup('Nav').includes('Mail · Chart')"));
 r("state().post=true;use(out.e)");
 assert.ok(r("mode==='flight'&&consoleMarkup('Nav').includes('Kade · Chart')"));
 r("const home=willowHelmAddress();p.mission={source:'job'};use(home.e)");
 assert.ok(r("!willowNav()&&mode==='flight'&&!flight.auto"));
 r("p.mission=null;use(home.e)");
 assert.ok(r("page==='map'&&chartSelectedContact()===laneRoutePort('California Minor')&&!flight.auto"));
});

test('a gate route cannot outlive the flight permit or begin a forbidden transit',()=>{
 const {run:r}=game();
 r(`p=newPilot('classic');Object.assign(p,{chapter:1,system:'New York',port:null,concordClearance:true,
   storyWork:{chapter:1,target:17000},visited:['New York']});
  spawnLocal();enterFlight();const gate=laneRoutePort('gate:California');
  const eligible=canRouteToBerth(gate);
  delete p.concordClearance;
  const denied=!canRouteToBerth(gate)&&!plotLocalCourse(gate,true);
  flight.pos=V.add(navigationPoint(gate),[0,0,300]);
  flight.localCourse={destination:gate.id,used:[],requestDock:true};advanceLocalCourse();`);
 assert.ok(r("eligible&&denied&&!flight.localCourse&&!flight.auto&&!transit"));
});

test('only a used public fare files the punched stub and its note follows the paper home',()=>{
 const r=market();
 r(`const stub=k=>doAction('weigh:'+k),entries=()=>Object.values(p.notebook).filter(q=>q.id===reliefStubId);
  stub('fare');state().disclosure='private';stub('stub');notebookReconcile()`);
 assert.equal(r("entries().length"),0);
 r("visit('New York','Manhattan');stub('ticket');stub('turn')");
 assert.ok(r("mode==='station'&&!state().readStub&&!entries().length"));
 r("stub('stub');stub('stub');resume();stub('ticket')");
 assert.ok(r("viewingReliefStub()&&entries().length===1&&reliefStubNote().includes('blank')"));
 r("stub('turn');counter.heading=Math.PI;readReliefStub()");
 assert.ok(r("counter.view.turn&&!state().readStub"));
 r("delete counter.view.turn;readReliefStub();resume()");
 assert.ok(r("state().readStub&&reliefStubNote().includes(willowVoices.back[1])&&state().disclosure==='private'&&!state().post&&stock===p.credits"));
 r(`delete p.notebook[JSON.stringify(['artifact',reliefStubId])];visit('California','California Minor');
    notebookReconcile();notebookReconcile();stub('ticket')`);
 assert.ok(r("mode==='station'&&entries().length===1&&entries()[0].system==='New York'"));
 r("p.weighHouse={sent:'desk',ticket:'return',post:true};p.notebook={};notebookReconcile()");
 assert.equal(r("entries().length"),0);
});

test('the punch is open through both faces and the two printed sides share the cut edge',()=>{
 const r=market();
 r(`const stub=Landmarks.reliefStub(),hole=farePunch,faces=[0,0],rim=new Set();
 let covered=0,correct=true;
 for(let j=0;j<stub.p.length;j+=9){
  const i=j/3*2;
  if(stub.uv[i]===undefined)continue;
  const back=stub.uv[i+1]>.5;
  faces[+back]++;
  const points=[0,1,2].map(k=>{
   const u=stub.uv[i+2*k],v=stub.uv[i+2*k+1],x=512-232*stub.p[j+3*k],y=256-232*stub.p[j+3*k+1];
   correct&&=Math.abs(x-(back?1-u:u)*1024)<.001&&Math.abs(y-(v-(back?.5:0))*1024)<.001;
   const dx=x-hole.x,dy=y-hole.y;
   if(Math.abs(Math.hypot(dx,dy)-hole.r)<1.1)rim.add(Math.round(Math.atan2(dy,dx)*100));
   return [dx,dy];
  });
  const cross=points.map(([x,y],k)=>{const [a,b]=points[(k+1)%3];return x*b-y*a});
  if(cross.every(c=>c>=0)||cross.every(c=>c<=0))covered++;
 }`);
 assert.ok(r("correct&&faces[0]===faces[1]&&faces[0]>0&&rim.size>=54&&covered===0"));
});
