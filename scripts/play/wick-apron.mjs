// Load the survey station's apron.json from campaign-driver --wick-glass.
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';

export default async function review(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("lastPortTab==='wickDeck'&&mode==='station'");
 await play.wait(1200);
 async function deck(label){
  await play.shot(label);
  assert.ok(await play.evaluate(`[...ui.querySelectorAll('button')].every(b=>{
    const r=b.getBoundingClientRect();
    return r.height>=44&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  })`),'All deck controls are reachable without scrolling');
  assert.ok(await play.evaluate(`(()=>{
    const pose=wickDeckPose(laneRoutePort(p.port)),points=shipMesh(ship().model).p;
    const top=ui.querySelector('.hearth-dialogue').getBoundingClientRect().top;
    for(let i=0;i<points.length;i+=3){
      const pt=mountToWorld(points.slice(i,i+3),pose.pos,pose.basis,pilotHullScale);
      if(renderer.project(pt).y*innerHeight>=top)return false;
    }
    return true;
  })()`),'The warning leaves the hull unobscured');
 }
 await deck('apron');
 if(process.env.ROOK_PHONE){
  await play.phoneScreen(play.width,play.height,false,275);
  await play.waitFor('innerHeight===275&&!turningPhone');
  await play.wait(280);
  await deck('compact');
 }
 await paperControl(play)('launch');
 await play.wait(1100);
 await play.shot('release');
 if(process.env.ROOK_PHONE){
  await play.phoneScreen(play.height,play.width);
  await play.waitFor('turningPhone');
  const held=await play.evaluate('flight.sequence.t');
  await play.wait(750);
  assert.equal(await play.evaluate('flight.sequence.t'),held);
  await play.phoneScreen(play.width,play.height,true);
  await play.waitFor('!turningPhone');
 }
 await play.waitFor("mode==='flight'&&!transit&&!flight.sequence",30000);
 await play.shot('clear');
 assert.equal(await play.evaluate('expeditionHostiles().length'),7);
 play.assertNoErrors();
}
