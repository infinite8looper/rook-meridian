import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function launch(){
 const run=game();
 run(`p.system='Magellan';spawnLocal();enterFlight();
 const port=laneRoutePort('Mactan Base'),b=berthFrame(port);
 const eye=mountToWorld([0,.9,-19],b.mouth,b.basis,1);
 const cabin={cam:{eye},canvas:{width:844,height:390},mesh(){},glow(){},
  project:()=>({x:.568,y:.196,z:283}),ctx:{save(){},restore(){},drawImage(){shown++}}};
 let shown=0;Art.glow=()=>null;
 const show=point=>{
  shown=0;cabin.particles=[...point,1,1,1,100];SpaceRenderer.prototype.drawCanvasGlows.call(cabin);return shown;
 };
 const light=(x,z)=>mountToWorld([x,.9,z],b.mouth,b.basis,1);
 const open=amount=>{
  port.shutterCycle={from:amount,start:worldClock,until:worldClock+1};
  cabin.canvasShutters=null;renderBerth(port,cabin,0);
 };`);
 return run;
}

test('the launch camera sees through the aperture but cannot see glows through a leaf or its lintel',()=>{
 const run=launch();
 // Captured near the upper edge of the moving door on a landscape phone.
 run('const high=[-19774.27146,104.30029,-10497.35999];open(0)');
 assert.equal(run('show(high)'),0);
 assert.equal(run('show(light(2,60))'),0);
 assert.equal(run('show(light(2,-12))'),1);
 run('open(.22)');
 assert.equal(run('show(light(2,60))'),1);
 assert.equal(run('show(light(26,60))'),0);
 run('open(1)');
 assert.equal(run('show(light(26,60))'),1);
 assert.equal(run('show(high)'),0);
});

test('Lantern leaves present the same collision surface to the ship and light rays and clear the stack',()=>{
 const run=launch();
 run(`open(1);const leaf=Landmarks.lanternShutter();
 const leaves=cabin.canvasShutters.filter(part=>part.mesh===leaf);
 const {lo,hi}=contactTree(leaf),thickness=hi[2]-lo[2];
 let matches=0;shutterLeaves(port,b,(mesh,pos,basis,scale)=>{
  if(leaves.some(v=>v.mesh===mesh&&dist(v.pos,pos)<1e-7&&v.scale===scale&&dist(v.basis[2],basis[2])<1e-8))matches++;
 });`);
 assert.equal(run('matches'),12);
 assert.ok(run('lo[2]>-.29&&lo[2]<-.21&&thickness<dist(leaves[0].pos,leaves[1].pos)'));
 assert.ok(run('leaf.e.some(e=>e>.5)&&leaf!==Landmarks.shutterLeaf(false)'));
});
