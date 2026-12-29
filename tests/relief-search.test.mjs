import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function watch(drill=false){
 const g=game();
 g.run(`mountViewer=()=>{};renderPortVista=()=>{};updateFlightConsole=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:8,brassSpireSurvey:true,heronSecured:true,hullRegistry:71});
 p.storyWork={chapter:8,target:200000};
 const drill=${drill},home=drill?{system:'Kyushu',name:'Kyushu',type:'planet'}:
  {system:'Chugoku',name:'Kyoto Base',type:'station'};
 const bar=(port=home.name)=>{p.port=port;spawnLocal();stationPage('bar')};
 p.system=home.system;bar();
 const credits=p.credits,contracts=p.contracts;
 const receipt={port:p.port,system:p.system,ship:drill?'Breadline':'Cinder',sent:4,line:'The night shift.'};
 recordPatrolMail(drill?{...receipt,lost:[]}:{...receipt,lost:[1,3],fixes:{1:[8444,300,-2010]}});
 const action=k=>doAction('reliefsearch:'+k),s=()=>p.reliefSearch;
 const reload=()=>{save();startPilot('classic')};
 const fly=()=>{enterFlight();flight.vel=[0,0,0];updateReliefSearch(.01)};
 const plot=()=>{doAction('console:Nav');action('plot')};
 const listen=(pos,time=2.01,speed=0)=>{
  flight.pos=pos.slice();flight.vel=[speed,0,0];updateReliefSearch(time);
 };
 const live=()=>world.filter(e=>!e.dead&&e.reliefFix);
 const pod=()=>live().find(e=>e.reliefFix==='capsule');
 const locate=()=>{
  fly();listen(s().origin);listen(s().cross);updateReliefSearch(.01);
  flight.pos=V.add(s().pod,[0,0,-400]);focusId=pod().id;
 };
 const recover=()=>{locate();collect(true);updateSalvageTractor(2)};
 const shift=()=>{
  const job={steps:[{wing:3,terminalSupport:{count:4,arrivals:[1]}}]};
  briefPatrolCrew(job,drill?3:7);return job;
 };`);
 return g;
}

test('a safe shift offers one drill outside the planet and the next crew remembers it',()=>{
 const {run}=watch(true);
 assert.match(run('searchDesk()'),/Recovery drill/);
 run(`action('take');const site=laneRoutePort(home.name);
 const sweep=[s().origin,s().cross,s().pod];`);
 assert.ok(run('s().number===0&&sweep.every(v=>dist(v,site.pos)>site.r+800)&&searchSweepClear(...sweep)'));
 run("action('leave');reload();stationPage('bar')");
 assert.ok(run('!s()&&searchOffer().number===0&&!p.lastPatrolCall.drill'));
 run("action('take');recover();bar();action('handover');reload()");
 assert.ok(run('!s()&&p.lastPatrolCall.drill&&!searchOffer()&&p.credits===credits&&p.contracts===contracts'));
 assert.match(run('patrolMail()'),/Practice capsule recovered/);
 assert.match(run('shift().brief'),/crossing/);
 run("recordPatrolMail({...receipt,lost:[]})");
 assert.ok(run('!searchOffer()'));
});

test('both bearings need a sustained slow reading and the pilot may choose a different crossing',()=>{
 const {run}=watch();
 run("action('take');fly();plot()");
 assert.ok(run("target().reliefFix==='origin'&&flight.localCourse.destination===target().id&&!pod()"));
 run('reload()');
 assert.ok(run("target().reliefFix==='origin'&&flight.localCourse.destination===target().id&&flight.auto===target().id"));
 run(`manualFlight(false);const a=s().origin;
 listen(V.add(a,[501,0,0]));listen(a,1.25);listen(a,.2,80);listen(a,1.25,79);`);
 assert.equal(run('s().phase'),'origin');
 run('reload();listen(a,.8,79);reload()');
 assert.ok(run("s().phase==='cross'&&dist(s().first,a)===0&&!pod()"));
 run(`const b=s().pod,d=V.unit(V.sub(b,a)),side=V.unit(V.cross(d,[0,1,0]));
 listen(V.add(a,V.mul(side,900)));
 listen(V.add(b,V.mul(d,2200)));
 listen(V.add(b,V.mul(side,9900)));
 const free=V.add(b,V.mul(side,2400));
 listen(free,2.1,88);listen(free,1.1);`);
 assert.ok(run("s().phase==='cross'&&!pod()&&searchBearing(s())>89&&dist(free,s().cross)>100"));
 run('listen(free,1);updateReliefSearch(.01);updateReliefSearch(.01)');
 assert.ok(run("s().phase==='pod'&&live().length===2&&pod().rescuePod"));
});

test('the capsule waits for the tractor, survives a mid-haul reload and needs no cargo space',()=>{
 const {run}=watch();
 run(`action('take');locate();p.cargo.Water=holdSize();
 flight.pos=V.add(s().pod,[0,0,-1600]);collect(true);updateSalvageTractor(2);`);
 assert.ok(run("!pod().tractor&&s().phase==='pod'"));
 run(`flight.pos=V.add(s().pod,[0,0,-400]);collect();updateSalvageTractor(.6);
 const pos=pod().pos.slice(),haul=pod().tractor.haul;`);
 assert.ok(run("s().phase==='pod'&&haul>0&&haul<1&&dist(pos,s().pod)>0"));
 run('reload();updateReliefSearch(.01)');
 assert.ok(run('pod().tractor?.haul===haul&&dist(pod().pos,pos)===0&&flight.tractorTargets.has(pod())'));
 run('updateSalvageTractor(haul);reload();updateReliefSearch(.01);plot()');
 assert.ok(run("s().phase==='home'&&!live().length&&load()===holdSize()"));
 assert.ok(run("target().name===home.name&&flight.autoMode==='dock'&&flight.auto===target().id"));
});

test('other assignments and systems hide the search without duplicating the capsule on return',()=>{
 const {run}=watch();
 run(`action('take');locate();collect(true);updateSalvageTractor(.3);
 p.mission={source:'board'};updateReliefSearch(.01);`);
 assert.ok(run("!live().length&&!flight.tractorTargets.size&&!searchNav()&&s().phase==='pod'"));
 run("p.mission=null;p.system='Kyushu';spawnLocal();updateReliefSearch(.01)");
 assert.ok(run("!live().length&&!searchNav()&&searchLog().includes('Chugoku')"));
 run("p.system=home.system;spawnLocal();updateReliefSearch(.01);updateReliefSearch(.01)");
 assert.ok(run("live().length===2&&pod()&&!pod().tractor&&dist(pod().pos,s().pod)===0"));
});

test('a legacy chapter outside a work interval still has a direct flight home',()=>{
 const {run}=watch();
 run("delete p.storyWork;action('take');recover();plot()");
 assert.ok(run("!canRouteToLocalPort()&&target().name===home.name&&flight.autoMode==='dock'&&flight.auto===target().id"));
});

test('another safe flight cannot hide a missing pilot or offer a drill for the same crew at another port',()=>{
 const {run}=watch();
 run("bar('Chugoku');recordPatrolMail({...receipt,port:p.port,lost:[]})");
 assert.ok(run("!searchOffer()"));
 assert.match(run('shift().brief'),/Cinder 1, Cinder 3/);
 run("bar();action('take');recover();bar();action('handover')");
 assert.match(run('shift().brief'),/Cinder 3/);
 run("action('take');recover();bar();action('handover')");
 assert.match(run('shift().brief'),/Cinder 1, Cinder 3 cleared/);
});

test('both plotted legs clear Brass Spire and basalt beyond the launch bubble',()=>{
 const {run}=watch();
 run(`const loss=[3900,-400,460],note=p.lastPatrolCall;
 note.fixes[1]=loss;
 const sweep=seed=>{
  p.hullRegistry=seed;
  const count=world.length;
  const layout=searchLayout(note,1);
  if(world.length!==count)return 'survey spawned rocks';
  if(!layout||dist(layout.origin,loss)!==0)return 'lost the recorded position';
  p.reliefSearch={...layout,system:p.system};
  const legs=[[layout.origin,layout.cross],[layout.cross,layout.pod]];
  let obstruction='';
  for(const [a,b] of legs){
   for(let i=0;i<=12;i++){
    flight.pos=V.mix(a,b,i/12);updateSpireRocks();
    for(const e of world)if(['rock','station'].includes(e.kind)&&segmentGap(a,b,e.pos)<e.r+20)
     obstruction=e.name+' '+(e.spireStone||'');
   }
  }
  delete p.reliefSearch;
  if(JSON.stringify(searchLayout(note,1))!==JSON.stringify(layout))return 'depends on loaded cells';
  return obstruction;
 };`);
 for(const seed of [85,30,71,103])assert.equal(run('sweep('+seed+')'),'',String(seed));
});

test('a mined boulder no longer blocks the same leg after the pilot leaves its cell',()=>{
 const {run}=watch();
 run(`const stone=world.find(e=>e.spireStone);
 const cut=[V.add(stone.pos,[-5,0,0]),V.add(stone.pos,[5,0,0])];
 flight.pos=[12000,0,0];updateSpireRocks();`);
 assert.ok(run('!world.includes(stone)&&spireLegBlocked(...cut,1)'));
 run('p.spireMined={[stone.spireStone]:true}');
 assert.equal(run('spireLegBlocked(...cut,1)'),false);
});

test('a stellar exclusion zone can obstruct a crossing with three clear endpoints',()=>{
 const {run}=watch();
 run(`const leg=[[2000,20000,0],[7000,20000,0],[2000,20000,4800]];
 const sun={star:{lethalCenter:[4500,20000,0],lethalRadius:500},pos:[0,0,0],r:300};
 hazardZones.push(sun)`);
 assert.equal(run('searchSweepClear(...leg)'),false);
 run('sun.star.lethalCenter[1]+=1600');
 assert.ok(run('searchSweepClear(...leg)'));
});

test('the Laniakea sweep clears both Sigma-19 stars including the offset lethal envelopes',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('free');Object.assign(p,{system:'Sigma-19',port:'Luxury Liner Laniakea',hullRegistry:0});
 spawnLocal();stationPage('bar');
 recordPatrolMail({ship:'Cinder',system:p.system,port:p.port,sent:4,lost:[],line:'Safe'});
 doAction('reliefsearch:take');
 const {origin,cross,pod}=p.reliefSearch;`);
 assert.ok(run(`[origin,cross,pod].every(pos=>veil19Suns.every(star=>
  dist(pos,star.lethalCenter)>star.lethalRadius&&dist(pos,star.pos)>star.atmosphere))`));
});

test('filed losses remain searchable and each handover releases only the recovered number',()=>{
 const {run}=watch();
 run(`doAction('patrolmail:0');action('take');action('handover');
 const before=shift();recover();recordPatrolMail({...receipt,ship:'Chalk',lost:[]});
 reload();bar('Chugoku');action('handover');action('leave');`);
 assert.ok(run("s().name==='Cinder 1'&&s().phase==='home'&&!p.patrolPost[0].returned&&!searchDesk()"));
 run("bar();action('handover');action('handover');reload()");
 assert.ok(run("!s()&&p.patrolPost[0].returned.join()==='1'&&!p.lastPatrolCall.returned"));
 assert.equal(run("before.patrolCrew.numbers.join()"),'2,4,5,6');
 assert.equal(run("shift().patrolCrew.numbers.join()"),'1,2,4,5');
 assert.match(run('patrolMailArchive(home)'),/The night shift.*Returned to duty.*Cinder 1/);
 run("stationPage('bar');action('take')");
 assert.equal(run('s().name'),'Cinder 3');
 run("recover();bar();action('handover');reload()");
 assert.ok(run("!shift().patrolCrew.numbers&&p.patrolPost[0].lost.join()==='1,3'&&p.patrolPost[0].returned.join()==='1,3'"));
 assert.match(run('shift().brief'),/Cinder 1, Cinder 3/);
 assert.ok(run("searchOffer().note.ship==='Chalk'&&p.credits===credits&&p.contracts===contracts"));
});

test('the capsule prompt names the moved tractor key',()=>{
 const {run}=watch(true);
 run(`action('take');locate();
 const glassText=[],glass=new Proxy({fillText(text){glassText.push(text)}},{get:(o,k)=>o[k]||(()=>{}),set:()=>true});
 const prompt=()=>{glassText.length=0;drawSearchReceiver(960,540,glass,()=>true,[]);return glassText.join(' ')}`);
 assert.match(run('prompt()'),/TRACTOR \[B\]/);
 assert.match(run("swapPilotKey('KeyB','KeyG');prompt()"),/TRACTOR \[G\]/);
 assert.match(run('searchLog()'),/Use the tractor \(G\) within/);
 assert.match(run("ui.dataset.taskTouch='true';searchLog()"),/Use the tractor within/);
});
