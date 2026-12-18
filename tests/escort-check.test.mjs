import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {flyEscort} from '../scripts/play/escort-check.mjs';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

test('the escort check leaves its input intact and records the same inputs after reload',t=>{
 const run=wagerVisit();
 run(`reach('door');reply('watch');reach('offer');reply('sign');reach(null);
 p.port='Bellwether Mine';p.bellSurvey=true;p.oreApproach='outer';p.quillAgreed=true;
 p.mission.step=ClassicStory[5].steps.findIndex(s=>s.bellFlight==='convoy');
 spawnLocal();stationPage('concourse');doAction('launch');
 for(let i=0;i<1200&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.1);
 finishApproach();setBellPhase('screen');save()`);
 const raw=run("JSON.stringify(p)"),pilot=JSON.parse(raw);
 const dir=mkdtempSync(join(tmpdir(),'rook-escort-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const trace=join(dir,'first.json'),again=join(dir,'again.json');
 const result=flyEscort({pilot},{seconds:1,trace});
 assert.equal(result.outcome,'timeout');
 assert.equal(result.from,'convoy/screen');
 assert.equal(JSON.stringify(pilot),raw);
 assert.deepEqual(flyEscort(pilot,{seconds:1,trace:again}),result);
 const frames=JSON.parse(readFileSync(trace,'utf8'));
 assert.equal(frames.length,30);
 assert.ok(frames.every(([i,,held,x,y],n)=>i===n&&Array.isArray(held)&&Number.isFinite(x)&&Number.isFinite(y)));
 assert.deepEqual(readFileSync(trace),readFileSync(again));
 assert.throws(()=>flyEscort(pilot,{seconds:1,trace}),/EEXIST/);
});

test('the escort check refuses docked pilots and unbounded simulations',()=>{
 assert.throws(()=>flyEscort({slot:'classic',port:'Leeds'}),/in flight/);
 assert.throws(()=>flyEscort({slot:'classic'},{seconds:Infinity}),/600 seconds/);
});
