import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(veil=false){
 const {run,context,updateFlightHud}=game({spoken:[]});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p.system='${veil?'Sigma-17':'Bering'}';p.port='${veil?'Atka Research Station':'Freeport 2'}';
 spawnLocal();mode='station';stationPage('bar');
 const mark=()=>world.find(e=>e.wreckLead);
 const wreck=name=>world.find(e=>e.outerWreck&&e.name===name);
 const notes=()=>Object.values(p.notebook||{}).filter(e=>e.type==='wreck');
 const helm=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b.dataset.action};
 const press=()=>{const a=helm();if(a)doAction(a)};
 const reload=()=>{save();startPilot('free')};
 const embark=()=>{doAction('chartgoto:'+chart.selected);reload();doAction('launch');finishApproach()};
 const at=(point,offset)=>{flight.pos=V.add(point,offset);flight.vel=[0,0,0];flight.throttle=0};
 `);
 return run;
}

test('a dockside lead preserves unrelated marks and leaves the hull off the chart until the sweep',()=>{
 const run=pilot();
 assert.match(run("ui.innerHTML"),/wrecklead:Thumbprint/);
 run(`const personal=createWaypoint([120,15,930]);
 doAction('wrecklead:Thumbprint');const start=mark().pos.slice();`);
 assert.ok(run("page==='map'&&chart.level==='local'&&chart.selected===mark().id&&mark().pos[1]===1050"));
 assert.match(run("ui.innerHTML"),/Scan the marker within 450 m/);
 assert.ok(run("!chartContactVisible(wreck('Thumbprint'))&&!notes().some(e=>e.name==='Thumbprint')"));
 run("back();doAction('wrecklead:Thumbprint')");
 assert.equal(run("waypointRecords().length"),2);
 run("embark();const plot=helm();at(mark().pos,[0,451,0]);scanTarget()");
 assert.ok(run('target()===mark()&&!mark().sweep&&helm()===plot'));
 run("at(mark().pos,[0,400,0]);doAction(plot)");
 assert.ok(run("!flight.auto&&helm().endsWith('/scan')"));
 run("press();reload()");
 assert.ok(run("target()===mark()&&mark().sweep&&!flight.auto&&dist(start,mark().pos)>5000"));
 assert.ok(run("!locationKnown(wreck('Thumbprint'))&&world.some(e=>e.channelLamp&&dist(start,e.pos)<200)"));
 run(`at(start,[0,0,0]);press();for(let i=0;i<900&&!locationKnown(wreck('Thumbprint'));i++)updateFlight(1/30)`);
 assert.ok(run("target()===mark()&&dist(wreck('Thumbprint').pos,flight.pos)<=900&&helm().endsWith('/target')"));
 run('press();press();reload()');
 assert.ok(run("target()===wreck('Thumbprint')&&getE(flight.auto)===target()"));
 run(`for(let i=0;i<500&&flight.auto;i++)updateFlight(1/30);
 const hull=target(),index=dawnManifest(hull)[0].index,before=inventoryCounts()[index]||0;
 damageDawnStores(hull,hull.pos,9999);const take=helm();press();updateFlight(1/30);reload();`);
 assert.ok(run("target()===wreck('Thumbprint')&&!helm()&&flight.tractorTargets.size===1"));
 assert.match(run("independentBrief()"),/Tractor attached/);
 run("doAction(take);updateSalvageTractor(2);reload();doAction(take)");
 assert.ok(run("target().salvaged&&inventoryCounts()[index]===before+2&&!mark()"));
 assert.ok(run("waypointRecords().length===1&&waypointRecords()[0].key===personal.waypointKey"));
 assert.match(run("notebookNote(notes().find(e=>e.name==='Thumbprint'))"),/greasy whorl/);
 assert.ok(run("Object.values(p.notebook).some(e=>e.type==='gun'&&e.id===index)"));
});

test('a full chart refuses the lead and removing a mark leaves the rumor available',()=>{
 const run=pilot();
 run("for(let i=0;i<MAX_PLAYER_WAYPOINTS;i++)createWaypoint([i*20,0,0]);doAction('wrecklead:Thumbprint')");
 assert.ok(run("!mark()&&mode==='station'&&waypointRecords().length===MAX_PLAYER_WAYPOINTS"));
 run("removeWaypoint(world.find(e=>e.waypointKey).id);doAction('wrecklead:Thumbprint');doAction('waypointremove:'+mark().id);back()");
 assert.ok(run("!mark()&&mode==='station'&&ui.innerHTML.includes('wrecklead:Thumbprint')"));
});

test('both Glass Gate leads rotate through the public bar and only an active tip can be plotted',()=>{
 const run=pilot(true);
 assert.match(run("ui.innerHTML"),/wrecklead:Brood%20Hen/);
 run("doAction('rumor');doAction('wrecklead:Brood%20Hen')");
 assert.ok(run("!mark()&&mode==='station'"));
 run("doAction('rumor');doAction('wrecklead:Brood%20Hen')");
 assert.ok(run("!mark()&&ui.innerHTML.includes('wrecklead:Strike%20Plate')"));
 run("doAction('wrecklead:Strike%20Plate');embark();at(mark().pos,[0,0,0]);press()");
 assert.ok(run("mark().sweep&&!locationKnown(wreck('Strike Plate'))"));
 run("at(mark().pos,[0,0,0]);press();reload()");
 assert.ok(run("dist(mark().pos,nativeWreckPoint(p.system,wreckLead('Strike Plate').search.start))<1&&flight.auto===mark().id"));
 assert.ok(run("!locationKnown(wreck('Brood Hen'))&&!locationKnown(wreck('Strike Plate'))"));
});

test('partly unloaded live freight waits outside the hull and the pilot can make room from Orders',()=>{
 const run=pilot(true);
 run(`p.ship=U.ships.findIndex(h=>h.cargo>25);doAction('wrecklead:Brood%20Hen');embark();
 const hen=()=>wreck('Brood Hen'),flask=()=>world.find(q=>q.outerWreck&&!q.dead&&q.good==='Alien Organisms');
 at(hen().pos,[0,0,120]);updateDiscoveries();focusId=hen().id;
 p.cargo={Water:holdSize()-20};receiveCommodity('Alien Organisms',1,100);
 openDawnStores(hen(),hen().pos);
 for(let i=0;i<3;i++){press();updateSalvageTractor(2);reload()}`);
 assert.ok(run('load()===holdSize()&&graveState(hen()).remaining===1'));
 assert.equal(run("p.basis['Alien Organisms']"),5);
 assert.equal(run("notebookRecoveries(notes().find(e=>e.name==='Brood Hen')).find(r=>r.name==='Alien Organisms').count"),19);
 assert.ok(run("dist(flask().pos,flight.pos)>pilotModelRadius()+flask().r"));
 assert.match(run("independentBrief()"),/Hold full.*× 1/);
 run("press()");
 assert.ok(run("page==='cargo'&&mode==='menu'"));
 run("doAction('jettison:'+U.goods.findIndex(g=>g.name==='Water'));back();press();updateSalvageTractor(2);reload()");
 assert.ok(run("hen().salvaged&&!flask()&&p.cargo['Alien Organisms']===21&&!mark()"));
});

test('buying a survey keeps the route at the counter without changing the active course',()=>{
 const run=pilot();
 run(`routeEnd='Texas';
 const bill=chartOffers()[0].name,other=chartOffers()[1].name,before=p.credits,price=chartPrice(bill);
 const buy=()=>doAction('buychart:'+encodeURIComponent(bill));
 const review=n=>doAction('chartreceipt:'+encodeURIComponent(n));
 buy();buy();reload();stationPage('bar');review(other)`);
 assert.ok(run("p.credits===before-price&&brokerChartPath().at(-1)===bill&&mode==='station'&&routeEnd==='Texas'"));
 assert.match(run("ui.innerHTML"),/Review route/);
 run("review(bill)");
 assert.ok(run("page==='map'&&mapChoice===bill&&chart.level==='sector'&&routeEnd==='Texas'"));
 run("doAction('route')");
 assert.ok(run("routeEnd===bill&&p.credits===before-price&&mode==='station'"));
 assert.match(run('brokerChartReceipt()'),/Course plotted/);
 run("p.visited.push(bill)");
 assert.equal(run('brokerChartReceipt()'),'');
});

test('the notebook only links recovered lots and can retrace a gun to its source after changing systems',()=>{
 const run=pilot(true);
 run(`doAction('rumor');doAction('rumor');doAction('wrecklead:Strike%20Plate');embark();
 const plate=wreck('Strike Plate');
 at(plate.pos,[0,0,-90]);focusId=plate.id;updateDiscoveries();
 const key=JSON.stringify(['wreck',['Sigma-17',plate.name]]),lots=()=>notebookRecoveries(p.notebook[key]);
 openDawnStores(plate,plate.pos)`);
 assert.equal(run("lots().length"),0);
 run("press();updateSalvageTractor(2)");
 assert.equal(run("lots().length"),1);
 assert.equal(run("lots()[0].count"),2);
 assert.doesNotMatch(run('recoveryNotebook(p.notebook[key])'),/warheads|Turret/);
 run(`press();updateSalvageTractor(2);press();updateSalvageTractor(2);reload();press();
 const entry=()=>p.notebook[notebookChoice];
 const followRow=i=>doAction('recoveryentry:'+encodeURIComponent(recoveryLinks(entry())[i].key));
 const inspectMesh=()=>notebookModel(entry(),renderer).mesh.p.length>0;`);
 assert.ok(run("page==='notebook'&&notebookChoice===key&&inspectMesh()"));
 assert.match(run('ui.innerHTML'),/2 × COBALT MATCH.*1 × Long Draw Mk I Turret.*10 × Null Letter warheads/);
 for(const [i,type] of ['gun','gun','cartridge'].entries()){
  run('followRow('+i+')');
  assert.equal(run('entry().type'),type);
  assert.ok(run('inspectMesh()&&recoveryLinks(entry())[0].key===key'));
  run('followRow(0)');
  assert.equal(run('notebookChoice'),run('key'));
 }
 run("doAction('recoveryentry:wrong');back();arrive('Bering');enterFlight();reload()");
 assert.ok(run("lots().length===3&&lots()[0].count===2&&recoveryLinks(p.notebook[lots()[0].key])[0].key===key"));
});
