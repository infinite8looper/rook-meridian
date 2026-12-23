import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function counter(){
 const run=game(true);
 run(`mountViewer=()=>{};const records=new Map();
  localStorage.getItem=k=>records.get(k)||null;localStorage.setItem=(k,v)=>records.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:'Toledo',
   juniperSurvey:1,lairReading:'tape',folioAwake:true,cellCustody:'Senet',evacBookmark:'hull',credits:14000});
  p.cradleEngine=juniperEngine();
  spawnLocal();stationPage('evac');
  const act=evacuationAction,restore=()=>{save();startPilot('classic');stationPage('evac')};
  const offer=()=>{stationPage('evac');for(let i=0;i<8&&evacuationLine('offer')!=='hull';i++)act('next')};
  const sign=()=>{act('sign');act('next');act('next')};
  const pad=()=>{p.mission.step=2;p.mission.evacLine='confirm';stationPage('evac')};`);
 return run;
}
test('the Juniper pass survives repeated dealer visits and keeps its own signed receipt',()=>{
 const run=counter();
 run(`const number=p.ridgePass.number;
  p.wardOrder={guarantee:true,charges:[{item:'First work',paid:900}]};
  act('later');payServiceDesk(600,'3 shield batteries');restore();offer();
  act('later');payServiceDesk(600,'3 shield batteries');payServiceDesk(0,'Free exchange');
  payServiceDesk(68,'Hull');offer();sign();restore();payServiceDesk(115,'Later work')`);
 assert.equal(run('p.ridgePass.number'),run('number'));
 assert.ok(run("p.ridgePass.cleared&&p.ridgePass.signed.id===p.cradleEngine.id&&p.ridgePass.charges.length===2"));
 assert.ok(run("p.ridgePass.charges[0].lots===2&&p.ridgePass.charges[0].paid===1200&&p.wardOrder.charges.length===1"));
 assert.ok(run("ridgePassLog().includes('1,268 cr')&&!ridgePassLog().includes('Later work')&&!ridgePassLog().includes('First work')"));
});
test('the same model under a new serial needs the cradle copy, even after Continue',()=>{
 const run=counter();
 assert.ok(run("ui.innerHTML.includes('Fly the '+ship().name)"));
 assert.equal(run("ridgeTrace({id:1},{id:0x80000000}).match(/different/g).length"),2);
 assert.equal(run("ridgeTrace({id:5},{id:5}).includes('different')"),false);
 run("p.hullSerial=1;sign();restore();pad();act('engine')");
 assert.ok(run("p.ridgePass.signed.name===p.cradleEngine.name&&p.ridgePass.signed.id!==p.cradleEngine.id"));
 assert.ok(run("!p.folioMounted&&p.cellCustody==='Senet'&&evacuationLine('pad')==='confirm'"));
 run("act('cradle');act('engine');restore()");
 assert.ok(run("p.folioMounted&&p.cellCustody==='Rook'&&!p.ridgePass.direct&&!p.ridgePass.guided"));
 assert.ok(run("ridgePassLog().includes('two engines')&&evacuationLine('pad')==='fasten'"));
});
test('the apron reads the engine at coupling and keeps the earlier signed hull in the log',()=>{
 const run=counter();
 run("sign();const original=p.ridgePass.signed.id;p.hullSerial=2;pad();act('secure')");
 assert.ok(run("p.ridgePass.guided&&!p.ridgePass.direct&&p.ridgePass.signed.id===original&&p.ridgePass.coupled.id!==original"));
 assert.ok(run("ridgePassLog().includes('Fitted aboard')"));
});
test('live engine and unlabelled legacy cradle both work without invented charges',()=>{
 const run=counter();
 run("sign();pad();act('engine');restore()");
 assert.ok(run("p.ridgePass.direct&&!p.ridgePass.guided&&!p.ridgePass.charges&&p.folioMounted"));
 const older=counter();
 older("delete p.cradleEngine;delete p.ridgePass;p.evacDeferred=true;offer();sign();pad();act('engine')");
 assert.ok(older("!p.folioMounted&&p.ridgePass.partial&&!p.ridgePass.charges"));
 older("act('cradle')");
 assert.ok(older("p.folioMounted&&!p.ridgePass.direct&&!p.cradleEngine"));
});

test('Senet’s assisted fitting waits for the real apron latch before Continue',()=>{
 const run=counter();
 run("sign();pad();act('secure');act('next')");
 assert.ok(run("portMotion.awaitLock&&evacuationLine('pad')==='fasten'"));
 run("const tick=n=>{for(let i=0;i<n;i++)portMotion.drawRoom(portMotion,1/30)};tick(30);act('next')");
 assert.ok(run("portMotion.awaitLock&&evacuationLine('pad')==='fasten'"));
 run("tick(6);act('next')");
 assert.ok(run("!portMotion.awaitLock&&evacuationLine('pad')==='manifest'"));
});
