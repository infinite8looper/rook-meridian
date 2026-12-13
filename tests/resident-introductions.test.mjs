import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function twoTables(){
 const storage=new Map(),{run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('free');
 Object.assign(p,{system:'Omicron Theta',port:'Freeport 9',hullRegistry:47,credits:200000});
 p.rep.Corsairs=0;spawnLocal();stationPage('concourse');doAction('dock:bar');
 const teller=residentVisit().counter.id,hunter='ew0401_bounty_001_f',corsair='ew0401_corsairs_003_m';
 const talk=id=>doAction('talkresident:'+id),pay=id=>doAction('residentaccept:'+id);
 const leads=()=>pilotAddresses().introductions.get(quietGuild)?.map(l=>l.person.id)||[];
 const job={title:'Night transfer',barPatron:{id:hunter,base:p.port}};`);
 assert.equal(run('quietOccupants().filter(r=>r.offer?.faction===quietGuild&&r.offer.price===60000).length'),2);
 return {run,storage};
}

test('a returning patron can answer about a job and offer a personal introduction in the same conversation',()=>{
 const {run,storage}=twoTables();
 run("residentMissionOutcome(job,'active');talk(hunter);pay(hunter)");
 assert.ok(run("!ui.innerHTML.includes('residentaccept:'+hunter)&&!leads().length&&p.credits===200000"));
 run("residentMissionOutcome(job,'success');talk(hunter)");
 assert.ok(run("ui.innerHTML.includes(residentReplies.mission.success)&&ui.innerHTML.includes('residentaccept:'+hunter)"));
 assert.ok(run("leads().join()===hunter"));
 run("pay(hunter);talk(teller);pay(teller)");
 assert.ok(run("p.credits===140000&&factionStanding(quietGuild)===60&&leads().join()===hunter"));
 const cold=game({storage}).run;
 cold(`mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');
 const teller=residentVisit().counter.id;doAction('residentaccept:'+teller)`);
 assert.ok(cold("residentVisit().selected===teller&&!ui.innerHTML.includes('residentaccept:'+teller)"));
 assert.ok(cold("p.credits===140000&&factionStanding(quietGuild)===60"));
 assert.equal(cold("pilotAddresses().introductions.get(quietGuild).map(l=>l.person.id).join()"),'ew0401_bounty_001_f');
});

test('a rival settlement reprices a personal introduction by the same rule as a public broker',()=>{
 const {run}=twoTables();
 run("talk(teller);talk(corsair);pay(corsair);talk(teller)");
 assert.ok(run("p.credits===140000&&factionStanding(quietGuild)===-9&&reconciliationCost(quietGuild)===69000"));
 assert.ok(run("ui.innerHTML.includes('Pay 69,000 cr')&&leads().join()===teller"));
 run("pay(teller)");
 assert.ok(run("p.credits===71000&&factionStanding(quietGuild)===60"));
});
