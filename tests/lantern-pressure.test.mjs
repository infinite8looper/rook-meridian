import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';
import {auditSkeleton,boneTolerance} from '../scripts/play/skeleton-audit.mjs';
import {joints as donor} from '../scripts/play/rook-hand-rest.mjs';
import {contact} from '../scripts/play/lantern-fit-contact.mjs';
import {workshop} from '../scripts/play/lantern-fit-stage.mjs';

function stage(){
 const run=game();
 run(`p=newPilot('classic');p.system='Magellan';spawnLocal();p.port='Mactan Base';
 p.mission={seatPress:{clock:2,age:2,line:1}};
 outlawRoom=()=>'lantern';lanternWorkshopVisit={speaker:'',spoken:''};
 const meshes=new Map(),nativeActor=arrivalActor;
 let person='';
 arrivalActor=(a,t)=>{person=a.role;nativeActor(a,t);person=''};
 Object.assign(renderer,{begin(){},glow(){},finish(){},mesh(key,build,pos,scale,basis){
  if(typeof key==='string')meshes.set(person+':'+key,{build,pos,scale,basis});
 }});
 function sample(frame){
  Object.assign(p.mission.seatPress,{clock:2+frame/60,travel:frame/228,target:3});
  meshes.clear();renderLanternWorkshop(0);return meshes;
 }`);
 return run;
}
test('the gameplay recording and baseline comparison submit the unmodified crosspin and press',()=>{
 const expected=stage()('sample(0)').get(':Lantern repair press shop').build().p;
 const vertices=points=>Buffer.from(Float64Array.from(points).buffer);
 for(const production of [true,false]){
  const {run,draw}=workshop(160,90,{}, {production});
  // Compare the actual submission. Sampling the cached builder alone
  // misses overrides introduced by the review camera.
  const stop=new Error('captured');
  let submitted;
  run(`capture=>{
   const submit=SpaceRenderer.prototype.mesh;
   SpaceRenderer.prototype.mesh=function(key,build,...rest){
    if(key==='Lantern repair press shop')capture(build().p);
    return submit.call(this,key,build,...rest);
   };
  }`)(p=>{submitted=vertices(p);throw stop});
  assert.throws(()=>draw(null),err=>err===stop);
  assert.ok(submitted.equals(vertices(expected)),'review changed the playable press');
 }
});
const distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
function trace(name,scale,grip){
 const rest={},edges=[];
 for(const side of [-1,1]){
  for(const [key,y] of Object.entries({s:0,e:-.295,w:-.536,h:0,k:-.405,a:-.81}))rest[key+side]=[0,y*scale,0];
  for(const [a,b] of ['se','ew','hk','ka'])edges.push([a+side,b+side]);
 }
 if(grip)for(const [f,chain] of donor.entries())for(const [i,v] of chain.entries()){
  rest[f+'-'+i]=v.map((x,k)=>x*scale/1000+rest["w"+grip][k]);
  edges.push([i?f+'-'+(i-1):'w'+grip,f+'-'+i]);
 }
 return {name,rest,edges,frames:[],fps:60};
}

test('all fifteen lever strokes keep the press crew at rest length and their wrists inside the working cone',t=>{
 const run=stage(),sample=run('sample'),allowed=run('boothWristAxes'),mount=run('mountToWorld');
 const digits=run('pressDigitChains'),scale=run('arrivalBuilds');
 const point=(m,p)=>mount(p,m.pos,m.basis,m.scale);
 const summary={};
 for(const [name,grip] of [['kade',1],['mair',-1],['rook',0]])summary[name]=trace(name,scale[name].stature,grip);
 let orientationError=0,peak=0,detail='',maxGap=0,maxSlip=0;
 for(let frame=0;frame<=684;frame++){
  const meshes=sample(frame);
  for(const actor of Object.values(summary)){
   const name=actor.name,find=k=>meshes.get(name+':'+k),joints={};
   for(const side of [-1,1]){
    const limb=k=>find('arrival '+k+' '+name+side);
    const upper=limb('sleeve'),lower=limb('forearm'),thigh=limb('thigh'),shin=limb('shin'),foot=limb('boot');
    const tool=find('tool grip press '+side),hand=tool||find('resting hand '+side);
    for(const [key,m] of Object.entries({s:upper,e:lower,w:hand,h:thigh,k:shin,a:foot}))joints[key+side]=m.pos;
    for(const [parent,child,length] of [[upper,lower,.295],[lower,hand,.241],[thigh,shin,.405],[shin,foot,.405]]){
     maxGap=Math.max(maxGap,distance(point(parent,[0,-length,0]),child.pos));
    }
    const axes=allowed(upper.basis,lower.basis,hand.basis,side,1);
    const delta=Math.max(...axes.map((v,i)=>distance(v,hand.basis[i])));
    if(delta>peak){peak=delta;detail=name+' '+side+' at '+frame}
    if(!tool)continue;
    const target=side===1?[.58,1.027,-.073]:point(meshes.get(':Lantern socket wrench'),[.244,.031,0]);
    // The two meshes are rigid. Check the shaft direction as well as the
    // centre and test rolling contact at different angles.
    const wrench=meshes.get(':Lantern socket wrench');
    const axis=side>0?[1,0,0]:wrench.basis[0].map(x=>-x);
    orientationError=Math.max(orientationError,distance(axis,hand.basis[0]));
    maxSlip=Math.max(maxSlip,distance(point(hand,[0,-.035,.09]),target));
    for(const [f,chain] of digits[side>0?1:0].entries())for(const [i,v] of chain.entries()){
     joints[f+'-'+i]=point(hand,[side*v[0]/1000,v[1]/1000,v[2]/1000]);
    }
   }
   actor.frames.push({frame,joints});
  }
 }
 for(const actor of Object.values(summary)){
  const report=auditSkeleton(actor);
  const elbows=report.paths.filter(p=>p.b.startsWith('e'));
  t.diagnostic([actor.name,report.maxError,...elbows.map(e=>[e.minBend,e.maxBend])].join(' '));
  assert.equal(elbows.length,2);
  for(const joint of elbows)assert.ok(joint.minBend>=22&&joint.maxBend<=138);
 }
 t.diagnostic(JSON.stringify({maxGap,maxSlip,peak,detail}));
 assert.ok(maxGap<boneTolerance&&maxSlip<boneTolerance&&orientationError<boneTolerance);
 assert.ok(peak<boneTolerance,detail);
});

test('the rendered finger surfaces clear the crosspin, spindle and knurled wrench',t=>{
 const run=stage(),mount=run('mountToWorld');
 for(const frame of [0,14,28,666]){
 const meshes=run('sample('+frame+')');
 for(const [role,side,prop] of [['kade',1,'Lantern repair press shop'],['mair',-1,'Lantern socket wrench']]){
  if(frame&&role==='kade')continue;
  const hand=meshes.get(role+':tool grip press '+side),tool=meshes.get(':'+prop);
  const audit=contact();
  for(const [part,mesh] of [tool,hand].entries()){
   const {p}=mesh.build(),point=i=>mount(p.slice(i,i+3),mesh.pos,mesh.basis,mesh.scale);
   for(let i=0;i<p.length;i+=9){
    if(!part&&distance(point(i),hand.pos)>.23)continue;
    audit.insert('part'+part+'-',[i,i+3,i+6],point,part);
   }
  }
  const result=audit.result();
  t.diagnostic(role+' '+JSON.stringify(result));
  assert.equal(result.intersections,0);
  assert.ok(result.nearestMm>0&&result.nearestMm<2);
 }
 }
});

test('the four supporting hands touch the worktop without piercing it or the seat',()=>{
 const run=stage(),meshes=run('sample(0)'),mount=run('mountToWorld');
 const seat=meshes.get(':Lantern portable crew seat'),seatMesh=seat.build();
 for(const id of ['kade:resting hand -1','mair:resting hand 1','rook:resting hand -1','rook:resting hand 1']){
  const hand=meshes.get(id),skin=hand.build(),p=skin.p;
  const point=i=>mount(p.slice(i,i+3),hand.pos,hand.basis,hand.scale);
  const audit=contact();
  let low=Infinity;
  for(let i=0;i<p.length;i+=9){
   const ids=[i,i+3,i+6];
   audit.insert('hand',ids,point,1);
   for(const j of ids){
    const [x,y,z]=point(j);
    if(y<low){
     low=y;
     assert.ok(Math.abs(x)<1.48&&z>=-.22&&z<=.66,id+' outside top');
    }
   }
  }
  assert.ok(low>=.82&&low<.8201,id+' at '+low);
  audit.staticPart(seatMesh.p,p=>mount(p,seat.pos,seat.basis,seat.scale),()=>true);
  assert.equal(audit.result().intersections,0,id+' clips seat');
 }
});

test('the loaded and return strokes join at rest and only advance the screw on the pull',()=>{
 const sample=stage()('lanternStroke');
 const h=.00001;
 for(const u of [0,.62,1]){
  const a=sample((1+u-h)/5),b=sample((1+u)/5),c=sample((1+u+h)/5);
  for(const other of [a,c])assert.ok(Math.abs(other.swing-b.swing)<1e-11);
  assert.ok(Math.abs((a.swing-2*b.swing+c.swing)/(h*h))<.01);
 }
 for(let i=0;i<=100;i++){
  const {swing,load,reset}=sample((.62+.38*i/101)/5);
  assert.equal(load,1);
  assert.ok(Math.abs(swing+reset-1)<1e-9);
 }
});
