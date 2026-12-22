import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';
import {castTrace} from '../scripts/play/cast-bone-audit.mjs';
import {boneTolerance} from '../scripts/play/skeleton-audit.mjs';
import {contact} from '../scripts/play/lantern-fit-contact.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {joints as neutral,depths} from '../scripts/play/rook-hand-rest.mjs';

function trafficDesk(){
 const run=game(),cast=run('motorCast');
 const sample=run(`(()=>{
   p=newPilot('classic');p.system='Magellan';spawnLocal();p.port='Mactan Base';
   const s={line:1,atDesk:true,deskApproach:1};
   p.mission={seatPress:s};lanternWorkshopVisit={speaker:'',spoken:''};outlawRoom=()=>'lantern';
   const meshes=new Map();
   arrivalActor=()=>{throw Error('Old Lantern cast')};
   Object.assign(renderer,{presentingStory:true,storyFrame:SpaceRenderer.prototype.storyFrame,
     begin(camera,path){meshes.clear();meshes.set('sky',path)},finish(){},glow(){},
     mesh(key,build,pos,scale,axes){meshes.set(key,{build,pos,scale,axes})}});
   return (time,atDesk=true,inside=false,device=true)=>{
    renderer.castRig=device;
    Object.assign(s,{age:time,clock:time,atDesk,inside});
    renderLanternWorkshop(0);
    return meshes;
   };
 })()`);
 const bytes=readFileSync(cast.path('lookout'));
 return {run,sample,bytes,load:()=>cast.install('lookout',bytes)};
}

test('Lantern group, press and failed lookout load never show a stand-in or an unsupported pencil',()=>{
 const {sample,load}=trafficDesk();
 const desk=sample(0);
 assert.ok(desk.has('Lantern crew lamp home'));
 assert.ok(!desk.has('Lantern tally pencil'));
 assert.equal(sample(0,false).get('sky'),'art/lantern-workshop.webp');
 load();
 const press=sample(0,false,true);
 assert.ok(press.has('Lantern runner indicator'));
 assert.ok(!press.has('Lantern tally pencil'));
 assert.ok(![...press.keys()].some(k=>String(k).startsWith('cast ')));
});

test('the sixth entry grows from the pencil and stays on the page through lift, return and reopening',()=>{
 const {sample,run,load}=trafficDesk();
 load();
 const ink=[];
 run(`capture=>{
  p.lanternFour=true;p.lanternMissing=['cutter1'];
  const mesh=renderer.mesh;
  renderer.mesh=(key,build,pos,scale,axes)=>{
   if(build===lanternGraphite)capture(key,pos,mountToWorld([0,1,0],pos,axes,scale[1]));
   return mesh(key,build,pos,scale,axes);
  };
 }`)((key,a,b)=>ink.push({key,a,b}));
 const frame=t=>{ink.length=0;return sample(t).get('Lantern tally pencil').pos};
 frame(0);assert.equal(ink.length,0);
 frame(7.25);
 assert.equal(ink.filter(s=>s.key.endsWith('visitor')).length,1);
 assert.ok(ink.find(s=>s.key.endsWith('missing')).b[0]<-2.629);
 let length=0;
 const dist=run('dist');
 for(let i=1;i<=64;i++){
  const tip=frame(7.25+i/60),{a,b}=ink.at(-1);
  assert.equal(ink.filter(s=>s.key.endsWith('visitor')).length,2);
  assert.ok(dist(b,tip)<1e-9);
  assert.ok(dist(a,b)>length);
  length=dist(a,b);
 }
 frame(8.33);
 const fixed=JSON.stringify(ink);
 for(const t of [8.75,9.4,10.4,10.6,35]){
  assert.ok(frame(t)[1]>.835);
  assert.equal(JSON.stringify(ink),fixed);
 }
 run("p.lanternFour=false");
 assert.ok(frame(5)[1]>.84);
 assert.equal(ink.filter(s=>s.key.endsWith('home')).length,2);
 assert.equal(ink.filter(s=>s.key.endsWith('visitor')).length,0);
});

test('lookout 08 keeps the head, limbs and pencil attached for all six entries at 60 Hz',t=>{
 const {run,sample,load}=trafficDesk(),d=load();
 assert.equal(d.meta.study,'59d85bd4bf6f75f4e5f180cfbf4b61801aa20658edf22e0232fed2ec530d5ce3');
 const body=castTrace(d,'lookout',60);
 const {unit,sub,mul,len,add,dot}=run('V'),mount=run('mountToWorld'),allowed=run('boothWristAxes');
 const rest=run('lookoutNeck'),cycle=run('lanternLedgerCycle');
 const gap=(a,b)=>len(sub(a,b));
 let maxGap=0,prior,turn=0,board;
 for(let i=0;i<=Math.round(cycle*60);i++){
  const scene=sample(i/60);
  const rig=scene.get('cast lookout '+d.meta.study).build().castRig;
  assert.ok(rig&&rig.rows.every(Number.isFinite));
  body.sample(i);
  const joints=body.trace.frames.at(-1).joints,pen=scene.get('Lantern tally pencil');
  for(let k=1;k<=2;k++)
   assert.ok(Math.abs(gap(d.neck[k],d.neck[k-1])-gap(rest[k],rest[k-1]))<boneTolerance);
  const face=[2,6,10].map(j=>d.frames[1][j]);
  if(prior)turn=Math.max(turn,gap(prior,face));
  if(i===550)board=face;
  prior=face;
  for(const {side,pos,axes,scale} of d.hands){
   const id=side<0?'left-':'right-';
   const upper=unit(sub(joints[id+'shoulder'],joints[id+'elbow']));
   const lower=unit(sub(joints[id+'elbow'],joints[id+'wrist']));
   const bend=Math.acos(dot(upper,lower))*180/Math.PI;
   assert.ok(bend>=22&&bend<=138);
   const f=d.frames[side<0?4:10],palm=[0,1,2].map(k=>[f[k],f[k+4],f[k+8]]);
   const legal=allowed([[],upper],[palm[0],lower],palm,side,1);
   assert.ok(legal.every((axis,k)=>gap(axis,palm[k])<boneTolerance));
   const grip=mount(side>0?[-.031,-.037,.117]:[0,0,.085],pos,axes,scale);
   const expected=side>0?add(pen.pos,mul(pen.axes[1],.044)):[-2.547,.86825,-1.700];
   maxGap=Math.max(maxGap,gap(grip,expected));
  }
 }
 const report=body.result();
 assert.ok(report.maxError<boneTolerance&&maxGap<boneTolerance);
 assert.ok(turn<.09&&gap(prior,board)>.5);
 t.diagnostic(JSON.stringify({maxError:report.maxError,maxGap,turn}));
});

test('the lookout plants five pads on the ruled book and traps the pencil with three fingers',t=>{
 const {run,sample,load}=trafficDesk();load();
 const scene=sample(7.81),mount=run('mountToWorld'),chains=run('pressDigitChains');
 const faces=run('crewHandFaces'),donor=run('crewHandVertices'),gap=run('dist');
 const {sub,dot,mix}=run('V');
 for(const [key,pose,prop] of [['lookout 08 ledger palm',3,'Lantern repair press shop'],['lookout 08 pencil grip',2,'Lantern tally pencil']]){
  const page=pose===3,hand=scene.get(key),surface=scene.get(prop);
  const joints=chains[pose],pads=joints.slice(0,page?5:3).map(()=>contact());
  const world=(mesh,q)=>mount(q,mesh.pos,mesh.axes,mesh.scale);
  const points=hand.build().p,other=surface.build().p,whole=contact();
  for(const measurement of [whole,...pads]){
   measurement.staticPart(other,q=>world(surface,q),([x,y,z])=>!page||
    x>-2.75&&x<-2.35&&y>.810&&y<.84&&z>-2&&z<-1.60);
  }
  for(const [f,chain] of joints.entries())for(let i=1;i<4;i++)
   assert.ok(Math.abs(gap(chain[i],chain[i-1])-gap(neutral[f][i],neutral[f][i-1]))<boneTolerance);
  for(let i=0;i<points.length;i+=9){
   const ids=[i,i+3,i+6],pt=k=>world(hand,points.slice(k,k+3));
   whole.insert('hand',ids,pt,1);
   // Use the donor topology to identify each pad before bending. A close
   // neighbour on the shaft must not be mistaken for the measured digit.
   const id=faces[i/3],v=[donor[id*6]/10,depths[id]/10,donor[id*6+2]/10];
   for(const [f,pad] of pads.entries()){
    const [a,b]=neutral[f].slice(-2),axis=sub(b,a);
    const u=Math.max(0,Math.min(1,dot(sub(v,a),axis)/dot(axis,axis)));
    if(gap(v,mix(a,b,u))<10)pad.insert('hand',ids,pt,1);
   }
  }
  const full=whole.result(),measured=pads.map(p=>p.result().nearestMm);
  t.diagnostic(key+' · '+JSON.stringify({full,measured}));
  assert.equal(full.intersections,0);
  assert.ok(measured.every(mm=>mm>0&&mm<(page?.3:.65)));
 }
});

test('the fitted pencil grip clears the shaft and the turned collar clears the skin',t=>{
 const {run,sample,load,bytes}=trafficDesk(),d=load();
 const mount=run('mountToWorld'),scene=sample(0),test=contact();
 for(const [side,key] of ['Lantern tally pencil','lookout 08 pencil grip'].entries()){
  const {build,pos,axes,scale}=scene.get(key),p=build().p;
  for(let j=0;j<p.length;j+=9)test.insert(key,[j,j+3,j+6],i=>mount(p.slice(i,i+3),pos,axes,scale),side);
 }
 const grip=test.result();
 t.diagnostic('Pencil surface gap '+grip.nearestMm+' mm');
 assert.equal(grip.intersections,0);
 assert.ok(grip.nearestMm>0&&grip.nearestMm<1);
 const base=8+bytes.readUInt32LE(4),idx=d.mesh.castIndex,triangles=[];
 for(let j=0;j<idx.length;j+=3){
  const id=idx[j],y=d.xyz[id*3+1],tag=d.meta.labels[bytes[base+10*id+9]];
  if(y<1.35||y>1.57||!['collar','coat','skin'].includes(tag))continue;
  const face=Array.from(idx.subarray(j,j+3));
  face.skin=tag==='skin';triangles.push(face);
 }
 assert.ok(triangles.some(t=>t.skin)&&triangles.some(t=>!t.skin));
 for(const time of [0,8.55,8.74,8.92,9.24,9.91,10.44]){
  sample(time,true,false,false);
  assert.ok(d.mesh.p.every(Number.isFinite)&&d.mesh.n.every(Number.isFinite));
  const vertices=[];
  for(const tri of triangles)for(const i of tri)vertices[i]??=d.mesh.p.subarray(3*i,3*i+3);
  const {hits}=crossings({vertices,triangles},()=>true,(a,b)=>a.t.skin!==b.t.skin);
  assert.equal(hits.length,0,'collar at '+time);
 }
});
