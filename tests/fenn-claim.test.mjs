import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function newsroom(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.fennTestimony=true;p.ashbyClearance=true;
 const visit=(system,port,tab)=>{p.system=system;p.port=port;spawnLocal();stationPage(tab)};
 const act=key=>doAction('fenn:'+key);
 const reload=()=>{save();startPilot('classic')};
 const tow=()=>availablePortReports().filter(r=>r.id==='tow');
 const read=()=>{stationPage('news');doAction('readnews:fenn')};
 visit('New York','Battleship Platte','concourse')`);
 return run;
}

test('only an actual detention opens a claim, and older testimony omits unsaved readings',()=>{
 const run=newsroom();
 run("delete p.fennTestimony;read();act('open')");
 assert.ok(run("!p.fennClaim&&!fennLog()&&!ui.innerHTML.includes('Compare the release')"));
 run("p.log=['Detention record · Merrit Fenn, licensed survey carrier.'];read();act('open')");
 assert.match(run('ui.innerHTML'),/Signed testimony/);
 assert.doesNotMatch(run('ui.innerHTML'),/s since surrender|Seal photo/);
 run("p.slot='free';act('drive')");
 assert.ok(run("!p.fennClaim.drive&&!fennLog()&&!tow().length"));
});

for(const decision of ['appeal','print'])test('the missing tow · '+decision+' survives reloads, clipping and later assignments',()=>{
 const run=newsroom();
 run(`recordFennRelease({time:60.31,scans:['survey']},{driveOut:true,health:98,maxHealth:120,cargo:{Artifacts:20}});
  act('story');act('open');act('drive');act('send')`);
 assert.match(run('ui.innerHTML'),/60 s since surrender · hull 82%/);
 assert.match(run('ui.innerHTML'),/needs both/);
 run("reload();read();act('bond');act('pod');act('send')");
 assert.match(run('ui.innerHTML'),/different pilot/);
 run("act('pod');act('send');act('send');act('meet');reload()");
 assert.ok(run("p.fennClaim.sent&&!p.fennClaim.met&&p.log.filter(x=>x.includes('corrected release')).length===1"));
 run("visit('New York','Manhattan','bar');act('meet');act('print')");
 assert.ok(run('!p.fennClaim.met&&!tow().length'));
 run("visit('Colorado','Pueblo Station','concourse');doAction('dock:bar');act('print');act('meet');reload();stationPage('bar')");
 assert.match(run('ui.innerHTML'),/Three different pilots/);
 run("act('"+decision+"');act('"+(decision==='print'?'appeal':'print')+"');reload();stationPage('bar')");
 assert.equal(run("p.fennClaim.decision"),decision);
 run("act('keep');p.log=[];p.chapter=5;reload();stationPage('news');doAction('clipnews:tow')");
 assert.equal(run('tow().length'),Number(decision==='print'));
 assert.equal(run('portReports.some(r=>r.id==="tow")'),false);
 assert.equal(run("clippingArchive().includes('Port separates')"),decision==='print');
 assert.ok(run("p.fennClaim.kept&&fennLog().includes('Rook read')&&!fennCounter('bar')"));
 if(decision==='print')assert.doesNotMatch(run('clippingArchive()'),/Ashby|Seal photo|licensed pieces/);
});

test('the convoy identifies the scanner and protects the photograph on the signed copy',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.system='Colorado';p.port=null;p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:9};spawnLocal();enterFlight();
 const s=p.mission.customs;flight.pos=watchAxes().post;updateCustoms(26);updateCustoms(18);
 const shipAtWatch=watchShip('survey');moveWatchCivilian(shipAtWatch,80);
 const patrol=world.find(e=>e.caseWing);patrol.pos=shipAtWatch.pos.slice();
 updateCustoms(.1);updateCustoms(41);updateCustoms(24);
 acceptSurveySurrender(shipAtWatch);
 for(let i=0;i<57;i++)updateCustoms(1)`);
 assert.ok(run('!p.fennStop&&s.wardScan'));
 run("updateCustoms(1)");
 assert.ok(run("p.fennStop.held===58&&p.fennStop.pieces===20&&p.fennStop.reader==='Ward'&&p.fennStop.camera"));
 run(`p.mission=null;p.chapter=2;p.port='Pueblo Station';stationPage('news');doAction('readnews:fenn');
 for(const key of ['open','bond','drive','seal','send'])doAction('fenn:'+key)`);
 assert.ok(run("!p.fennClaim.sent&&ui.innerHTML.includes('picture belongs')"));
});
