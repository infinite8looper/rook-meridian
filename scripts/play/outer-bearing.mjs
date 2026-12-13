// AMBER_PILOT is the outside-sphere.json earned on the home gate crossing.
import assert from 'node:assert/strict';

export default async function outerBearing(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&outerSphereActive()");
 const bearing="V.dot(flight.direction[2],V.unit(V.sub(outerMoonFix,flight.pos)))";
 assert.ok(await play.evaluate(bearing+">.9999"));
 await play.wait(1800);
 await play.shot('wall');
 await play.wait(5700);
 await play.shot('wing');
 assert.ok(await play.evaluate(bearing+">.9999"));
 play.assertNoErrors();
}
