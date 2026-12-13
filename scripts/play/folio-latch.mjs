// AMBER_PILOT is an apron-socket.json checkpoint on the tape branch.
import assert from 'node:assert/strict';

export default async function folioLatch(play){
 const read=play.evaluate,click=name=>play.clickSelector('[data-action="evac:'+name+'"]');
 await play.loadSave(process.env.AMBER_PILOT);
 if(await read("lastPortTab!=='evac'"))await play.clickSelector('[data-action="dock:evac"]');
 await play.waitFor("lastPortTab==='evac'&&evacuationLine('pad')==='socket'");
 assert.ok(await read("p.lairReading==='tape'&&!p.folioMounted&&portMotion.drawRoom===drawJuniperApron"));
 await play.wait(750);
 await play.shot('socket');
 await click('next');
 for(const beat of [0,1,3,4]){
  await play.waitFor('portMotion.lastStrike==='+beat+'&&portMotion.pulse>.26',2100);
  if(beat===1)await play.shot('answer');
 }
 await click('next');
 await play.waitFor("evacuationLine('pad')==='confirm'");
 await click('secure');
 await play.waitFor("portMotion.closedAt!=null&&portMotion.t-portMotion.closedAt>.33");
 assert.ok(await read("p.folioMounted&&p.cellCustody==='Rook'&&!portMotion.pulse"));
 await play.shot('closing');
 await play.waitFor("apronLatch(portMotion.t-portMotion.closedAt).sealed");
 await play.wait(120);await play.shot('locked');
 assert.equal(await read("evacuationLine('pad')"),'fasten');
 play.assertNoErrors();
}
