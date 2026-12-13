// Use the inbound Lens Reach gate checkpoint from amber-route.mjs.
import assert from 'node:assert/strict';
export default async function approachDose(play){
 const read=play.evaluate;
 const click=async action=>{await play.clickSelector('[data-action="'+action+'"]');await play.wait(330)};
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence");
 await play.tap('KeyM');await play.waitFor("page==='map'");await click('navlevel:local');
 const status=()=>read('[p.hull,p.shield,flight.radiationBand,flight.pos]');
 const before=await status(),directory='#chartDirectory summary';
 if(!await read('document.querySelector("#chartDirectory").open'))await play.clickSelector(directory);
 const id=await read("world.find(e=>e.name==='Padua Base').id");
 await click('navcontact:'+id);
 if(await read('document.querySelector("#chartDirectory").open'))await play.clickSelector(directory);
 await play.wait(400);
 assert.match(await read('document.querySelector(".navdata").textContent'),/Radiation.*20 hull\/min peak/);
 assert.equal(await read('chart.preview.exposure.bands.length'),1);
 assert.deepEqual(await status(),before);
 await play.shot('exposure');play.assertNoErrors();
}
