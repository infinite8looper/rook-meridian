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
 const original=stage(),shop=original('sample(0)').get(':Lantern repair press shop').build().p;
 const inspection=original('Landmarks.lanternPressShop().p');
 const vertices=points=>Buffer.from(Float64Array.from(points).buffer);
 for(const production of [true,false]){
  const {run,draw}=workshop(160,90,{}, {production});
  const expected=production?inspection:shop;
  const key=production?'Lantern inspection room':'Lantern repair press shop';
  // Compare the actual submission. Sampling the cached builder alone
  // misses overrides introduced by the review camera.
  const stop=new Error('captured');
  let submitted;
  run(`capture=>{
   const submit=SpaceRenderer.prototype.mesh;
   SpaceRenderer.prototype.mesh=function(key,build,...rest){
    if(key===${JSON.stringify(key)})capture(build().p);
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
 for(const [name,grip] of [['kade',1],['mair',-1],['rook',0],['lookout',1]])summary[name]=trace(name,scale[name].stature,grip);
 let orientationError=0,peak=0,detail='',maxGap=0,maxSlip=0;
 let previous,peakTurn=0,board;
 for(let frame=0;frame<=684;frame++){
  const meshes=sample(frame);
  const head=meshes.get('lookout:arrival head lookout').basis[2];
  if(previous)peakTurn=Math.max(peakTurn,distance(previous,head));
  previous=head;
  if(frame===432)board=head;
  if(frame===514)assert.ok(distance(board,head)>.5,'look back to the ledger');
  if(frame>=392&&frame<=486){
   const tip=meshes.get(':Lantern tally pencil').pos;
   assert.ok(tip[1]>.85&&Math.abs(tip[2]+1.798)<1e-9,'stop writing during the board check');
  }
  for(const actor of Object.values(summary)){
   const name=actor.name,find=k=>meshes.get(name+':'+k),joints={};
   for(const side of [-1,1]){
    const limb=k=>find('arrival '+k+' '+name+side);
    const upper=limb('sleeve'),lower=limb('forearm'),thigh=limb('thigh'),shin=limb('shin'),foot=limb('boot');
    const writing=find('ledger writing hand '+side);
    const tool=writing||find('tool grip press '+side),hand=tool||find('resting hand '+side);
    for(const [key,m] of Object.entries({s:upper,e:lower,w:hand,h:thigh,k:shin,a:foot}))joints[key+side]=m.pos;
    for(const [parent,child,length] of [[upper,lower,.295],[lower,hand,.241],[thigh,shin,.405],[shin,foot,.405]]){
     maxGap=Math.max(maxGap,distance(point(parent,[0,-length,0]),child.pos));
    }
    const axes=allowed(upper.basis,lower.basis,hand.basis,side,1);
    const delta=Math.max(...axes.map((v,i)=>distance(v,hand.basis[i])));
    if(delta>peak){peak=delta;detail=name+' '+side+' at '+frame}
    if(!tool)continue;
    const target=writing?point(meshes.get(':Lantern tally pencil'),[0,.044,0]):
     side===1?[.58,1.027,-.073]:point(meshes.get(':Lantern socket wrench'),[.244,.031,0]);
    // The two meshes are rigid. Check the shaft direction as well as the
    // centre and test rolling contact at different angles.
    const wrench=meshes.get(':Lantern socket wrench');
    const axis=side>0?[1,0,0]:wrench.basis[0].map(x=>-x);
    if(!writing)orientationError=Math.max(orientationError,distance(axis,hand.basis[0]));
    maxSlip=Math.max(maxSlip,distance(point(hand,writing?[-.031,-.037,.117]:[0,-.035,.09]),target));
    for(const [f,chain] of digits[writing?2:side>0?1:0].entries())for(const [i,v] of chain.entries()){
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
 t.diagnostic(JSON.stringify({maxGap,maxSlip,peak,detail,peakTurn}));
 assert.ok(peakTurn<.09,'clerk head snaps between frames');
 assert.ok(maxGap<boneTolerance&&maxSlip<boneTolerance&&orientationError<boneTolerance);
 assert.ok(peak<boneTolerance,detail);
});

test('the lookout clears the chair, desk and ledger and holds the pencil between the pads',t=>{
 const run=stage(),sample=run('sample'),mount=run('mountToWorld');
 // Include the change of row, the long lift and the return from the
 // flight board. Test both legs and the planted arm in the first pose.
 for(const frame of [0,44,318,380,432,500,516]){
  const meshes=sample(frame),shop=meshes.get(':Lantern repair press shop');
  const pen=meshes.get(':Lantern tally pencil');
  const fixed=['resting hand -1','arrival forearm lookout-1',
   'arrival shin lookout-1','arrival shin lookout1','arrival thigh lookout-1','arrival thigh lookout1'];
  for(const key of ['ledger writing hand 1','arrival forearm lookout1',...(frame?[]:fixed)]){
   const part=meshes.get('lookout:'+key);
   const p=(typeof part.build==='function'?part.build():part.build).p;
   const place=m=>q=>mount(q,m.pos,m.basis,m.scale);
   const transform=place(part),point=i=>transform(p.slice(i,i+3));
   for(const prop of !frame&&key==='ledger writing hand 1'?[pen,shop]:[shop]){
    const check=contact();
    for(let j=0;j<p.length;j+=9)check.insert('crew',[j,j+3,j+6],point,1);
    // Keep complete triangles, including long faces crossing the desk.
    const data=prop.build().p,world=place(prop);
    for(let j=0;j<data.length;j+=9){
     const ids=[j,j+3,j+6];
     if(prop===shop&&(ids.every(i=>data[i]>-1.9)||ids.every(i=>data[i+2]>-1.2)))continue;
     check.insert('desk',ids,i=>world(data.slice(i,i+3)),0);
    }
    const result=check.result();
    assert.equal(result.intersections,0,key+' at '+frame);
    if(prop===pen){
     assert.ok(result.nearestMm>0&&result.nearestMm<1);
     t.diagnostic('pencil surface gap '+result.nearestMm+' mm');
    }
   }
  }
 }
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
