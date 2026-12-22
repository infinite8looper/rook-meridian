import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function atQuay(){
 const {run,context,updateFlightHud}=game({spoken:[]});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=renderPortVista=overlayFlight=renderWorld=resizeOverlay=()=>{};
 p=newPilot('classic');
 Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,greyhavenSurvey:1,tobinGift:true,
  rank:8,credits:38505,lanternInquiry:{route:'carry',delivered:true}});
 beginStoryInterval();spawnLocal();stationPage('bar');
 const act=doAction,lead='wrecklead:Walking%20Wages';
 const mark=()=>world.find(e=>e.wreckLead==='Walking Wages');
 const wreck=()=>world.find(e=>e.name==='Walking Wages');
 const helm=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b.dataset.action};
 const reload=()=>{save();startPilot('classic')};
 const press=()=>{const button=helm();if(button)act(button)};
 const leave=()=>{act(lead);act('chartgoto:'+chart.selected);reload();act('launch');finishApproach()};
 const atMark=offset=>{flight.pos=V.add(mark().pos,offset);flight.throttle=0;flight.vel=[0,0,0]};`);
 return run;
}

test('Greyhaven offers the watch log with the original bar services and keeps the wreck off the chart',()=>{
 const run=atQuay();
 for(const action of ['round','rumor','talkresident:wynn','wrecklead:Walking%20Wages'])assert.ok(run(`ui.innerHTML.includes('data-action="${action}"')`),action);
 run("act('rumor');act(lead)");
 assert.ok(run("!mark()&&page==='station'"));
 run("act('rumor');act('rumor');act('rumor');act(lead)");
 assert.ok(run("page==='map'&&chart.selected===mark().id&&waypointRecords().length===1"));
 assert.ok(run('!locationKnown(wreck())&&!chartContactVisible(wreck())'));
 assert.match(run('ui.innerHTML'),/Scan the marker within 450 m/);
});

test('a selected west smog watch keeps its helm controls through rank eight, scan, discovery and recovery',()=>{
 const run=atQuay();
 run('const before=pilotWorth();leave()');
 assert.match(run('helm()'),/\/plot$/);
 run('const old=helm();atMark([451,0,0]);scanTarget()');
 assert.ok(run('!mark().sweep&&!locationKnown(wreck())'));
 run('atMark([420,0,0]);act(old)');
 assert.match(run('helm()'),/\/scan$/);
 run('press();reload()');
 assert.ok(run('mark().sweep&&target()===mark()&&!locationKnown(wreck())'));
 assert.match(run('helm()'),/\/close$/);
 run('press();for(let i=0;i<1050&&!locationKnown(wreck());i++)updateFlight(1/30)');
 assert.match(run('helm()'),/\/target$/);
 assert.ok(run('dist(flight.pos,wreck().pos)<=750&&target()===mark()'));
 run(`press();maneuver('goto',target());
 for(let i=0;i<700&&flight.auto;i++)updateFlight(1/30);
 damageDawnStores(wreck(),wreck().pos,100);
 collect();updateSalvageTractor(3);save();`);
 assert.ok(run('wreck().salvaged&&graveState(wreck()).claimed===7&&!mark()'));
 assert.equal(run('pilotWorth()-before'),11178);
 assert.ok(run("p.rank===9&&p.storyWork.earned&&p.lanternInquiry.delivered"));
 run('reload();radio=null;contactFromWayfarer();radio=null;contactFromWayfarer()');
 assert.ok(run('p.quillDispatch'));
 run("radio=null;contactFromWayfarer()");
 assert.ok(run("p.quillCourse&&p.quillPath.at(-1)==='Cambridge'"));
});

test('the search lamp needs a confirmed wreck in clear line of sight ahead of the ship',()=>{
 const run=atQuay();
 run(`leave();const e=wreck(),lamp=()=>dawnWreckBeam(e);
 const near=distance=>{
  flight.pos=V.add(e.pos,[0,0,-distance]);flight.direction=V.basis();focusId=e.id;environment=environmentAt(flight.pos);
 };
 near(70)`);
 assert.equal(run('lamp()'),null,'unknown contact');
 run('rememberLocation(e)');
 assert.ok(run('lamp()?.power>.7&&lamp().axis[2]<-.99'));
 assert.ok(run('near(250);lamp()?.power>0&&lamp().power<.1'));
 assert.equal(run('near(301);lamp()'),null,'beyond reach');
 assert.equal(run('near(70);flight.direction=V.basis(Math.PI);lamp()'),null,'ship facing away');
 assert.equal(run('near(70);environment.sensorRange=50;lamp()'),null,'sensor loss');
 assert.equal(run('near(70);focusId=null;lamp()'),null,'unselected');
 run(`near(70);const rock=world.find(q=>q.kind==='rock');
 Object.assign(rock,{scale:5,r:5,pos:V.add(flight.pos,[0,0,32])})`);
 assert.equal(run('lamp()'),null,'asteroid blocks the ship lamp');
 assert.ok(run('rock.pos[0]+=35;lamp()'));
 run(`const sky={ambient:[.2,.2,.3],rays:[{axis:[1,0,0],rgb:[1,1,1]}]},sector={sample:()=>sky};
 const samples=[],r={systemLighting:sector,cam:{eye:flight.pos},mesh(key,build,pos){
  samples.push(this.systemLighting.sample(pos,false));
 }};
 drawDawnWreck(e,r,V.basis())`);
 assert.ok(run('samples.length>1&&samples.every(s=>s.rays.length===2&&s.rays[1].axis[2]<-.99)'));
 assert.ok(run('r.systemLighting===sector&&sky.rays.length===1'),'restore sector lighting');
});
