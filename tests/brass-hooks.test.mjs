import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(copy='yard'){
 const {run}=game();
 run(`mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:3,rank:7,system:'New York',port:'Manhattan',
  paleWatch:{copy:'${copy}',hulls:{cruiser0:63,cruiser1:72,cruiser2:0},balance:2000,deduction:1000},
  striderReply:'duty',eyelet:{choice:'pocket'}});
 spawnLocal();startMission('story',3);
 const state=()=>p.mission.departure,pad=key=>doAction('departure:'+key);
 function plan(){
  while(state().line<departureDialogue(state()).length-1)pad('next');
  pad('review');
 }
 const reload=()=>{save();startPilot('classic')};
 const hook=()=>p.notebook?.[JSON.stringify(['artifact','bunk-hook'])];
 plan();`);
 return run;
}

test('the backing sheet follows the watch, survives interruption and keeps the offer separate',()=>{
 const run=pilot();
 run("pad('shade0');pad('hull0');pad('signed')");
 assert.ok(run("!p.bunkRail&&!hook()"));
 run("pad('paper');pad('join');pad('message');pad('later');pad('shade1');pad('hull0');reload()");
 assert.ok(run("lastPortTab==='departure'&&state().railOpen&&state().room==='offer'&&!state().message&&p.bunkRail.marks===2&&!p.bunkRail.matched&&ui.innerHTML.includes('Strider’s pencil')"));
 run("pad('fold');pad('later');while(p.mission)pad('next');reload();startMission('story',3);plan();pad('paper')");
 assert.ok(run("state().railOpen&&p.bunkRail.marks===2"));
 run("pad('shade1');pad('shade0');pad('shade2');pad('hull2');pad('torn')");
 assert.ok(run("p.bunkRail.marks===7&&!p.bunkRail.copy&&!p.bunkRail.miss&&!hook()"));
 run("pad('hull1');reload()");
 assert.ok(run("p.bunkRail.miss===1&&ui.innerHTML.includes('Downriver came in at 72%')"));
 run("pad('hull0');pad('torn');pad('signed');reload()");
 assert.ok(run("p.bunkRail.copy==='torn'&&railOrderLog().includes('63%')&&!ui.innerHTML.includes('L. Orr')&&hook().name==='Brass bunk hook'"));
 run("pad('fold');pad('join')");
 assert.ok(run("state().room==='accepted'&&p.bunkRail.copy==='torn'"));
});

test('an equal hull reading keeps the surviving initial and the signed hook has a complete mesh',()=>{
 const run=pilot('control');
 run("p.paleWatch.hulls.cruiser1=63;pad('paper');pad('shade2');pad('shade0');pad('shade1');pad('hull1')");
 assert.ok(run("ui.innerHTML.includes('Cruiser G')&&ui.innerHTML.includes('Two ships')"));
 run(`pad('hull0');pad('signed');reload();
  const model=notebookModel(hook()),meshData=model.mesh;
  frameNotebookEntry(hook());`);
 assert.ok(run("p.bunkRail.copy==='signed'&&model.desk&&model.fitOrbit&&!counter.spin&&railOrderLog().includes('signature')"));
 assert.ok(run("meshData.p.length>10000&&meshData.p.length%9===0&&meshData.n.length===meshData.p.length&&meshData.c.length===meshData.p.length&&meshData.e.length*3===meshData.p.length&&[meshData.p,meshData.n,meshData.c,meshData.e].every(a=>a.every(Number.isFinite))"));
});

test('pilots missing a Greyfin handover can still tune the cradle and decline',()=>{
 const run=pilot();
 run("p.paleWatch.hulls.cruiser0=0;p.paleWatch.rescue='the lab';showDeparturePad();pad('paper')");
 assert.ok(run("!p.bunkRail&&!ui.innerHTML.includes('departure:paper')"));
 run("pad('message');pad('paper');pad('tune');pad('later')");
 assert.ok(run("state().room==='decline'&&p.paleWatch.receiver&&!p.bunkRail"));
});
