import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function approach(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:null,verdantSurvey:true});
 spawnLocal();enterFlight();
 const port=laneRoutePort('Cali Base'),b=berthFrame(port);
 const local=v=>mountToWorld(v,b.mouth,b.basis,b.scale);
 const setter=amount=>{port.shutterCycle={from:amount,start:worldClock,until:worldClock+10}};
 const hit=(x,y)=>shutterContact(port,b,(mesh,pos,axes,scale)=>
  orientedMeshContact(mesh,pos,axes,scale,local([x,y,12]),V.mul(b.axis,-1),30));`);
 return run;
}

test('Verdant Gate has a continuous luminous eight-sided seam outside the usable flight corridor',()=>{
 const run=approach();
 assert.ok(run(`b.key==='verdant-gallery'&&b.mesh()===Landmarks.verdantGallery()&&
  b.mesh()!==Landmarks.berthGallery()&&b.mouthRadius===146&&dist(b.inside,b.mouth)===22`));
 run(`const gateShell=b.mesh(),points=new Set();
 for(let i=0;i<gateShell.e.length;i++){
  if(gateShell.e[i]!==.96)continue;
  const [x,y,z]=gateShell.p.slice(3*i,3*i+3);
  if(Math.abs(x)<15&&Math.abs(y)<9)throw Error('Seam protrudes into bore');
  points.add([x,y,z].join());
 }`);
 assert.equal(run('points.size'),16);
 assert.ok(run(`[0,6,11].every(x=>[-7,0,7].every(y=>!berthHardwareContact(port,b,
  local([x,y,22]),V.mul(b.axis,-1),44)))`));
});

test('the moving hazard marks leave with their slats and the closed door covers the full vertical opening',()=>{
 const run=approach();
 run(`const leaves=[],drawn=[],r={cam:{eye:local([0,0,78])},canvasBody:port,
  mesh(key,model,pos){drawn.push({key,model,pos,owner:this.canvasBody})},glow(){}};
 setter(0);renderBerth(port,r,0);
 shutterLeaves(port,b,(model,pos)=>leaves.push({model,pos}));`);
 assert.ok(run(`leaves.length===12&&r.canvasBody===port&&drawn.length===13&&
  drawn.every(part=>part.owner===b.mesh())&&
  drawn.filter(part=>part.key==='verdant-chevron').length===4&&
  leaves.every(({model,pos})=>drawn.some(part=>part.model===model&&part.key===model.doorKey&&dist(pos,part.pos)<1e-7))`));
 assert.ok(run(`[-8.6,0,8.6].every(y=>hit(1,y))&&hit(-9,0)`));
 run('setter(.5)');
 assert.ok(run('!hit(1,0)&&hit(11,0)'));
 run(`setter(1);leaves.length=0;
 shutterLeaves(port,b,(model,pos)=>leaves.push({model,pos}));`);
 assert.ok(run(`!hit(15.4,0)&&!hit(-15.4,0)&&!hit(0,0)&&leaves.every(({model,pos},i)=>{
  const {lo,hi}=contactTree(model);
  return model!==Landmarks.shutterLeaf(false)&&
   (i%6===0||hi[2]-lo[2]<dist(leaves[i-1].pos,pos));
 })`));
});

test('the mined face covers the cliff and every recessed window stays inside a single room tile',()=>{
 const run=approach();
 run(`const cliff=Landmarks.verdantBasalt(),works=Landmarks.verdantColony();
 const cells=new Set(),mapped=works.uv.filter(Number.isFinite);
 for(let i=0;i<works.uv.length;i+=12){
  if(works.uv[i]===undefined)continue;
  const cell=j=>Math.floor(works.uv[j]*4)+4*Math.floor(works.uv[j+1]*4);
  for(let j=i;j<i+12;j+=2)if(cell(j)!==cell(i))throw Error('Panoramic tile crosses a mullion');
  cells.add(cell(i));
 }`);
 assert.ok(run('cliff.uv.length===2*cliff.e.length&&[...cliff.uv,...mapped].every(x=>x>0&&x<1)'));
 assert.ok(run('mapped.length===46*12&&cells.size===16'));
 assert.ok(run(`[-60,-30,0,30,60].every(x=>[-45,-24,0,24,45].every(y=>
  meshContact(cliff,[x,y,-206],[0,0,1],206)))`));
});

test('the visible colony flanks a clear route to the capture point only when the shutters open',()=>{
 const run=approach();
 run(`const axis=V.mul(b.axis,-1),depth=(x,y)=>berthSurface(port,local([x,y,60]),axis,140)?.distance;
 const grid=check=>[-10,0,10].every(x=>[-5,0,5].every(y=>check(depth(x,y))))`);
 assert.ok(run('setter(0);grid(d=>d>=60&&d<63)'));
 assert.ok(run('setter(1);grid(d=>d>60+dist(b.inside,b.mouth)&&d<94)'));
 assert.ok(run('[-50,50].every(x=>depth(x,0)>65&&depth(x,0)<90)'));
});
