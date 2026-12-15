import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('F1 saves a named flight and a fresh session restores the original helm, hold and position',()=>{
 const storage=new Map();
 const {run}=game({storage});
 run(`flight.pos=[3489,-1337,9100];flight.vel=[4,5,61];flight.throttle=.625;
  p.cargo.Water=3;p.credits=7612;keyFlight('F1',{});doAction('saves')`);
 assert.ok(run("page==='saves'&&ui.innerHTML.includes('saveName')"));
 run(`$('#saveName').value='   Before <jump>   ';
  $('#saveName').onkeydown({key:'Enter',preventDefault(){},stopPropagation(){}})`);
 assert.ok(run(`ui.innerHTML.includes('Before &lt;jump&gt;')&&namedPilotSaves()[0].name==='Before <jump>'`));
 run("back();back();p.credits=7001;p.cargo.Water=1;flight.pos[1]=412;save()");
 const reload=game({storage,startFree:false}).run;
 reload(`showHome();doAction('saves');doAction('loadpilot:'+namedPilotSaves()[0].id)`);
 assert.ok(reload("mode==='flight'&&p.cargo.Water===3&&p.credits===7612&&flight.pos[1]===-1337"));
 assert.ok(reload("flight.vel[2]===61&&flight.throttle===.625&&recoveryPilotSave().pilot.credits===7001"));
});

test('quick save and blank labels use the displayed place and the checkpoint clock',()=>{
 const {run}=game();
 run(`doAction('pause');doAction('quicksave');const quick=namedPilotSaves()[0]`);
 assert.ok(run("page==='pause'&&quick.name.includes(DisplayNames.text(p.system))&&quick.name.includes(new Date(quick.created).toLocaleString())"));
 run(`back();p.port=sys().base;mountViewer=()=>{};stationPage('concourse');doAction('pause');doAction('saves');
  $('#saveName').value='   ';doAction('savepilot');const landed=namedPilotSaves()[0]`);
 assert.ok(run("landed.name.startsWith(DisplayNames.text(p.port))&&landed.name.includes(new Date(landed.created).toLocaleString())&&namedPilotSaves().length===2"));
});

for(const slot of ['classic','register','free'])test(slot+' restart is cancellable, backs up the current pilot and starts at the opening',()=>{
 const storage=new Map(),{run}=game({storage});
 run(`p=newPilot('${slot}');spawnLocal();enterFlight();p.credits=8899;p.cargo.Water=7;
  doAction('pause');createNamedPilotSave('Original');doAction('restart:'+p.slot)`);
 assert.ok(run("page==='restart'&&ui.innerHTML.includes('Save and restart')"));
 run(`doAction('back');doAction('confirmrestart:'+p.slot)`);
 assert.ok(run("page==='pause'&&p.credits===8899&&namedPilotSaves().length===1"));
 run(`p.credits=8500;doAction('restart:'+p.slot);doAction('confirmrestart:'+p.slot)`);
 assert.ok(run(`p.slot==='${slot}'&&stack.length===0&&p.chapter===0&&!p.cargo.Water&&
  readStore(slotKey(p.slot),null).credits===newPilot(p.slot).credits`));
 assert.ok(run(slot==='classic'?"mode==='cine'&&!!p.havenOpening":slot==='register'?"mode==='cine'&&p.mission.index===0":"mode==='flight'&&p.credits===6500"));
 const restore=game({storage,startFree:false}).run;
 restore(`showHome();doAction('saves');const rows=namedPilotSaves();doAction('loadpilot:'+rows[0].id)`);
 assert.ok(restore(`rows.length===2&&rows[0].name.startsWith('Before restart')&&rows[1].pilot.credits===8899&&p.credits===8500&&p.cargo.Water===7`));
});

test('home restart targets only the confirmed campaign or free pilot',()=>{
 const {run}=game({startFree:false});
 run(`for(const slot of Object.keys(pilotModes))localStorage.setItem(slotKey(slot),JSON.stringify({...newPilot(slot),credits:12345}));
  showHome();doAction('campaigns');doAction('restart:register');doAction('confirmrestart:classic')`);
 assert.ok(run("page==='restart'&&!namedPilotSaves().length"));
 run("doAction('confirmrestart:register')");
 assert.ok(run("p.slot==='register'&&p.credits===2300&&readStore(slotKey('classic'),null).credits===12345"));
 run(`p=null;showHome();doAction('saves')`);
 assert.ok(run("ui.innerHTML.includes('restart:free')&&!ui.innerHTML.includes('saveName')"));
 run("doAction('restart:free');doAction('confirmrestart:free')");
 assert.ok(run("p.slot==='free'&&p.credits===6500&&namedPilotSaves().length===2"));
});

test('a full or unreadable library blocks restart and preserves the autosave, checkpoint and typed label',()=>{
 const {run}=game();
 run(`p.credits=9001;doAction('pause');doAction('quicksave');const library=localStorage.getItem(namedSavesKey);
  const write=localStorage.setItem;localStorage.setItem=(k,v)=>{if(k===namedSavesKey)throw Error('quota');write(k,v)};
  doAction('saves');$('#saveName').value='try again';doAction('savepilot')`);
 assert.equal(run("$('#saveName').value"),'try again');
 run("back();doAction('restart:free');doAction('confirmrestart:free')");
 assert.ok(run("page==='restart'&&p.credits===9001&&readStore(slotKey('free'),null).credits===9001&&localStorage.getItem(namedSavesKey)===library"));
 run("write(namedSavesKey,'broken');localStorage.setItem=write;doAction('confirmrestart:free')");
 assert.ok(run("page==='restart'&&p.credits===9001&&localStorage.getItem(namedSavesKey)==='broken'"));
});
