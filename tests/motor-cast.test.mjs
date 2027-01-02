import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';
const files={
 rook:'775fefadd85a56bd4058e58aab3f462cc685eaf52344f4063e44a79aa47440dc',
 kade:'51bd01a0069981ce63625f79ace5ea0d72b76b331f5ef9d9f14b962d570597e1',
 clerk:'b54f0048e5a66ee551fd4ffd7de1662c25814663c5f538bfd74d8b4d224daba6',
 fitter:'5c4da073ac73f2f11599d827615045da8013354d4b4420b35f519214cb61ac1a'
};
function bench(){
 const run=game(),cast=run('motorCast'),models={};
 for(const role of Object.keys(files)){
  const bytes=readFileSync(cast.path(role));
  const m=models[role]=cast.install(role,bytes);
  assert.equal(m.mesh.study,files[role]);
  assert.ok(m.meta.triangles>30000);
  if(role==='rook'||role==='kade'){
   assert.ok(m.meta.batches.length>=2);
   assert.ok(m.mesh.castShorts instanceof run('Uint16Array'));
   let i=0;
   for(const [base,count] of m.meta.batches){
    const stop=i+count;
    for(;i<stop;i++)if(base+m.mesh.castShorts[i]!==m.mesh.castIndex[i])assert.fail('incorrect cast batch '+i);
   }
   assert.equal(i,m.mesh.castIndex.length);
  }
  assert.ok(m.mesh.castIndex.every(i=>i<m.meta.vertices));
 }
 const stage=run(`(()=>{
  p=newPilot('classic');spawnLocal();
  p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:'bench'};
  return (age,clock,invited=true)=>{
   const seen=[];
   p.hearthConcern=invited?'yes':null;
   const room=motorPoolParty(p.recruitment,{clock,age});
   renderer.mesh=(key,get,pos,k,basis)=>{
    if(typeof key==='string'&&key.startsWith('cast '))seen.push({key,get,pos,k,basis});
    if(typeof key==='string'&&key.startsWith('arrival uniform'))throw Error('old cast');
   };
   drawMotorPool(room);return {room,seen};
  };
 })()`);
 return {run,stage,models};
}
test('the eight equipment recordings drive only their own speaker, including lip closures',()=>{
 const run=game(),takes=run('hearthMotorPhones');
 const lines=run(`[...hearthMeetings.outfit,hearthCounterLines.offer,
  ...Object.values(hearthConcerns).map(c=>['Kade',c.returnLine])]`);
 assert.equal(Object.keys(takes).length,8);
 const clip=run('(speaker,line)=>VoiceBank.clips[VoiceBank.key(line,speaker)]');
 const pose=run(`(()=>{
  p=newPilot('classic');spawnLocal();p.hearthConcern='lonner';
  return (speaker,line,age)=>motorPoolParty({outfit:hearthMeetings.outfit.length},
   {speaker,line,age,clock:age+4.2}).cast.filter(a=>a.restHands);
 })()`);
 for(const [speaker,line] of lines){
  const file=clip(speaker,line),take=takes[file];
  assert.ok(take,line);
  assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),take.hash);
  let peak=0;
  for(const [i,[start,phone]] of take.phones.entries()){
   const end=take.phones[i+1]?.[0]??take.seconds*100;
   assert.ok(end>start&&run('senetPhoneFamily')[phone],file+' '+phone);
   const actors=pose(speaker,line,(start+end)/200);
   const talking=actors.find(a=>a.role===(speaker==='Kade'?'kade':'rook'));
   assert.ok(talking.speech&&Object.values(talking.speech).every(Number.isFinite),line);
   peak=Math.max(peak,talking.jaw);
   assert.equal(actors.find(a=>a!==talking).jaw,0);
  }
  assert.ok(peak>.15,line);
 }
 const spoken=age=>pose('Kade',run('hearthConcerns.lonner.returnLine'),age).find(a=>a.role==='kade');
 for(const age of [.50,.98,1.15]){
  assert.ok(spoken(age).speech.press>.65&&spoken(age).jaw<.01,'seal the P at '+age);
 }
 const vowel=spoken(1.06);
 assert.ok(vowel.jaw>.16&&vowel.speech.spread>.3);
 assert.deepEqual(spoken(1.06).speech,vowel.speech);
});

test('the story cuts to the pilots on handing over the key and preserves manual inspection',()=>{
 for(const skip of [false,true]){
  const run=game();
  run(`p=newPilot('classic');spawnLocal();beginHearthRecruitment();
   hearthAction('skip');hearthAction('lonner');stationPage('outfit');`);
  run(skip?"hearthAction('skip')":"for(const line of hearthMeetings.outfit)hearthAction('next')");
  assert.equal(run('p.recruitment.bayView'),'pair');
  run("renderMotorPool(2.1);hearthAction('view-bench')");
  assert.equal(run('p.recruitment.bayView'),'bench');
  assert.equal(run('motorPoolVisit.age'),2.1);
 }
});

test('advancing dialogue and restoring a pilot preserve the ongoing transfer while the voice restarts',()=>{
 const run=game();
 const take=run(`age=>{
  p=newPilot('classic');spawnLocal();p.hearthConcern='lonner';
  const page=hearthMeetings.outfit.length;
  p.recruitment={room:'outfit',outfit:page,bayView:'bench'};
  motorCast.preload=()=>{};Art.cache=()=>{};
  let last;
  renderHearthArrival=(_,room)=>{last=room};
  const marks=room=>[room.tag,...room.cast.filter(a=>a.restHands).map(a=>
   [a.role,a.pad,a.press,a.load,a.focus,a.fold,a.settle,a.attention])];
  showMotorPool('Kade',hearthConcerns.lonner.returnLine);
  renderMotorPool(age);
  const before=marks(last);
  p.recruitment.outfit++;
  showMotorPool(...hearthCounterLines.offer);
  const after=marks(last),voice=motorPoolVisit.age;
  renderMotorPool(.18);
  const during=marks(last);
  p.recruitment=JSON.parse(JSON.stringify(p.recruitment));motorPoolVisit=null;
  showMotorPool(...hearthCounterLines.offer);
  const restored=marks(last);
  const reference=marks(motorPoolParty({outfit:page},{age:age+.18,clock:age+.18}));
  return {before,after,voice,during,restored,reference};
 }`);
 for(const age of [1.58,2.62,3.4,4.91]){
  const {before,after,voice,during,restored,reference}=take(age);
  assert.equal(voice,0);
  assert.deepEqual(after,before);
  assert.deepEqual(during,reference);
  assert.deepEqual(restored,reference);
 }
});

test('the handover submits the reviewed people in both story branches',()=>{
 const {stage,models}=bench();
 for(const [age,clock,invited] of [[.1,0,true],[1.58,2,true],[2.57,6,true],[3.55,11.4,true],[4.8,9,true],[1.58,6,false]]){
  const {room,seen}=stage(age,clock,invited);
  assert.equal(seen.length,3);
  for(const actor of room.cast){
   const {role}=actor,{mesh,xyz,palm}=models[role],{p,n}=mesh;
   const draw=seen.find(d=>d.key.endsWith(files[role]));
   assert.equal(draw.get(),mesh);
   assert.ok(p.every(Number.isFinite)&&n.every(Number.isFinite));
   const {basis,pos}=draw;
   if(!actor.restHands)continue;
   let near=[Infinity,Infinity];
   for(let i=0;i<palm.length;i++)if(palm[i]){
    const k=i*3,side=xyz[k]>0?1:-1;
    const point=pos.map((v,j)=>v+basis[0][j]*p[k]+basis[1][j]*p[k+1]+basis[2][j]*p[k+2]);
    assert.ok(point[1]>=.9785,role+' hand below desk');
    // After release Kade's palm travels above the tabletop. Check the
    // flight and rest marks separately from the tabletop grip.
    const goal=side!==models[role].press.side?actor.supportMark:
     role==='rook'?actor.pad:actor.fold?(age===3.55?[93.873,1.176,3.413]:[93.82,1.119,3.595]):actor.grips(side);
    near[+(side>0)]=Math.min(near[+(side>0)],Math.hypot(...point.map((x,k)=>x-goal[k])));
   }
   assert.ok(near.every(n=>n<.03),role+' grip '+age+' '+near);
  }
 }
});
test('indexed poses update on both rendering paths and the same buffers survive the next frame',()=>{
 const {run,stage,models}=bench(),mesh=models.rook.mesh;
 const check=run(`(()=>{
  const calls=[],pointers={};
  const gl=new Proxy({createBuffer:()=>({}),drawElements:(mode,n,type,offset)=>calls.push(['draw',n,offset,{...pointers}]),
   bufferSubData:(target,offset,data)=>calls.push(['move',data.length,data])},{get:(o,k)=>o[k]??(()=>{})});
  const r=Object.assign(Object.create(SpaceRenderer.prototype),{
   gl,cache:new Map(),lens:[1,1],cam:lookAt([0,1,5],[0,1,0]),geo:{},
   loc(){return 0},tex(){return null},attr(p,name,n,stride,offset){pointers[name]=offset},use(){},project(){return {x:.5,y:.5,z:5}}
  });
  const d=Object.assign(Object.create(DeckRaster.prototype),{blocks:new WeakMap()});
  return m=>{
   r.mesh('moving actor',()=>m,[0,0,0],1,V.basis(),24);
   const flat=d.castCorners(m);
   return {calls,flat,items:r.cache.size};
  };
 })()`);
 stage(1.58,6);
 const a=check(mesh),previous=Float32Array.from(a.flat.p);
 stage(3.55,8);
 const b=check(mesh);
 assert.equal(b.items,1);
 assert.equal(a.flat,b.flat);
 assert.ok(previous.some((v,i)=>Math.abs(v-b.flat.p[i])>.05));
 const expected=[];
 let offset=0;
 for(const [base,count] of mesh.castBatches){
  const at=base*48;
  expected.push(['draw',count,offset,{aP:at,aN:at+12,aC:at+24,aE:at+36,aUV:at+40}]);
  offset+=2*count;
 }
 assert.equal(offset,mesh.castIndex.length*2);
 assert.equal(b.calls.length,expected.length*2+1);
 for(const start of [0,expected.length+1])
  assert.deepEqual(JSON.parse(JSON.stringify(b.calls.slice(start,start+expected.length))),expected);
 const [kind,length,packed]=b.calls[expected.length];
 assert.equal(kind,'move');
 assert.equal(length,mesh.p.length/3*12);
 for(let k=0;k<mesh.e.length;k+=173){
  const base=k*12;
  assert.equal(packed[base],mesh.p[k*3]);
  assert.equal(packed[base+6],mesh.c[k*3]);
  assert.equal(packed[base+9],mesh.e[k]||0);
  assert.equal(packed[base+10],mesh.uv[2*k]);
  assert.equal(packed[base+11],mesh.uv[2*k+1]);
 }
 for(let k=0;k<mesh.castIndex.length;k+=1013){
  const v=mesh.castIndex[k];
  assert.equal(b.flat.c[3*k],mesh.c[3*v]);
  assert.equal(b.flat.paint[3*k],mesh.uv[2*v]);
  assert.equal(b.flat.paint[3*k+1],mesh.uv[2*v+1]);
  assert.equal(b.flat.paint[3*k+2],-mesh.e[v]);
 }
});

test('the cast loader shares pending downloads and resolves the same study files as the review',async()=>{
 const run=game(),cast=run('motorCast'),requests=[];
 run('callback=>{globalThis.fetch=callback}')(async file=>{
  requests.push(file);
  const bytes=readFileSync(file);
  return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)};
 });
 const first=cast.preload(),second=cast.preload();
 assert.equal(cast.loading(),true);
 await Promise.all([first,second]);
 assert.equal(cast.loading(),false);
 await cast.preload();
 // Each study comes with the list for its lighter figure, and each file once.
 const light=run('castLight'),studies=Object.keys(files).map(cast.path);
 assert.equal(requests.length,8);
 assert.deepEqual(requests.sort(),[...studies,...studies.map(light.file)].sort());
});

test('both fitted hands clear the plate, loop and one another through the exchange',async()=>{
 const {crossings}=await import('../scripts/play/cast-crossings.mjs');
 const {run,stage}=bench(),tag=run('Landmarks.loanerTag().p'),turn=run('V.basis(.22)');
 const corners=Array.from({length:tag.length/3},(_,i)=>i);
 const dense=process.env.ROOK_SWEEP==='1';
 const moments=dense?Array.from({length:146},(_,i)=>1.12+i/60):
  [1,1.58,2.15,2.4,2.55,2.65,2.8,2.93,3,3.09,3.23,3.55];
 for(const age of moments){
  const {room:{tag:center},seen}=stage(age,age+4.2);
  const triangles=[],ids=[],vertices=[];
  function add(pos,basis,p,t,label){
   const remap=new Map();
   function vertex(i){
    if(remap.has(i))return remap.get(i);
    const j=i*3,point=pos.map((v,k)=>1000*(v-center[k]+basis[0][k]*p[j]+basis[1][k]*p[j+1]+basis[2][k]*p[j+2]));
    const id=vertices.length;vertices.push(point);ids.push(label);remap.set(i,id);return id;
   }
   for(let i=0;i<t.length;i+=3){
    const y=p[3*t[i]+1]+pos[1];
    if(y<.83||y>1.13)continue;
    const id=vertex(t[i]),point=vertices[id];
    // Include both pilots even at the outer end of the curved path.
    if(Math.abs(point[0])>385||Math.abs(point[2])>960)continue;
    triangles.push([id,vertex(t[i+1]),vertex(t[i+2])]);
   }
  }
  add(center,turn,tag,corners,'tag');
  for(const {get,key,pos,basis} of seen){
   if(key.startsWith('cast fitter'))continue;
   const {p,castIndex}=get();
   add(pos,basis,p,castIndex,key);
  }
  assert.equal(new Set(triangles.map(t=>ids[t[0]])).size,3);
  // Discard triangles entirely outside both other objects' bounds.
  // At the start of the pass the hands are half a metre apart.
  const bounds=new Map();
  for(const tri of triangles){
   const id=ids[tri[0]];
   if(!bounds.has(id))bounds.set(id,{lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]});
   const {lo,hi}=bounds.get(id);
   for(const j of tri)for(let k=0;k<3;k++){
    lo[k]=Math.min(lo[k],vertices[j][k]);hi[k]=Math.max(hi[k],vertices[j][k]);
   }
  }
  const boxes=[...bounds];
  const possible=({t,lo,hi})=>boxes.some(([id,b])=>id!==ids[t[0]]&&
   b.lo.every((v,k)=>v<=hi[k]&&b.hi[k]>=lo[k]));
  const check=crossings({vertices,triangles},possible,(a,b)=>ids[a.t[0]]!==ids[b.t[0]]);
  assert.equal(check.hits.length,0,'intersections at '+age);
 }
});

test('the finger pads meet the enamel and carry the same shadow across the slide',()=>{
 const {stage,run,models}=bench(),cast=run('motorCast');
 const snapshots=[];
 for(const age of [1,1.45,1.85,2.12,2.35,2.55,3.23,3.55]){
  const {room,seen}=stage(age,age+1);
  const role=age<3?'kade':'rook',m=models[role],{pos,basis}=seen.find(d=>d.key.endsWith(files[role]));
  const revision=m.mesh.castRevision,map=cast.handLight(room);
  assert.equal(m.mesh.castRevision,revision,'shadow must reuse the pose');
  const {w,x0,z0,density,pixels}=map;
  const sample=(x,z)=>pixels[Math.floor((z-z0)*density)*w+Math.floor((x-x0)*density)];
  const {p}=m.mesh;
  let pad;
  for(const j of m.press.pads){
   if(!pad||p[j+1]<pad[1]){
    pad=pos.map((v,k)=>v+basis[0][k]*p[j]+basis[1][k]*p[j+1]+basis[2][k]*p[j+2]);
   }
  }
  const [x,y,z]=pad;
  // Interior patches on the printed face, clear of the eye and the folded rail.
  assert.ok(Math.abs(x-room.tag[0]+(role==='rook'?.006:.011))<.003,role+' x at '+age);
  assert.ok(Math.abs(z-room.tag[2]+(role==='rook'?.033:.017))<.003,role+' z at '+age);
  const gap=y-(room.tag[1]+.0088);
  assert.ok(gap>=0&&gap<.001,role+' separation at '+age+' = '+gap);
  assert.ok(sample(x,z)<140);
  assert.equal(sample(94.39,3.22),255);
  snapshots.push({map,revision:map.revision,first:sample(94.022,3.343)});
 }
 assert.equal(snapshots.at(-1).map,snapshots[0].map);
 assert.ok(snapshots[0].revision<snapshots.at(-1).revision);
 assert.ok(snapshots[0].first<140&&snapshots[5].first===255,'shadow should leave the first grip');
 assert.equal(cast.handLight({cast:[]}),null);
});

test('the bench and rotated tag reuse one WebGL light upload without replacing hull relief',()=>{
 const {run,stage}=bench(),{room}=stage(1.9,4);
 const result=run(`room=>{
  const uploads=[],views=[],bindings=[],targets=[];
  let unit=0,bound;
  const gl=new Proxy({TEXTURE2:2,TEXTURE3:3,activeTexture:v=>unit=v,createBuffer:()=>({}),
   createTexture:()=>({}),texImage2D:()=>targets.push(bound),
   texSubImage2D:()=>{uploads.push(unit);targets.push(bound)},bindTexture:(target,texture)=>{
    bound=texture;
    if(unit===2)bindings.push(texture)
   },uniform4f:(key,...v)=>{if(key==='deckLightUV')views.push(v)}},{get:(o,k)=>o[k]??(()=>{})});
  const r=Object.assign(Object.create(SpaceRenderer.prototype),{
   gl,cache:new Map(),lens:[1,1],cam:lookAt([94,1,5],[94,1,3]),geo:{},
   loc(p,key){return key},tex(file){return file},attr(){},use(){},project(){return {x:.5,y:.5,z:5}}
  });
  const map=motorCast.handLight(room);
  const mesh=()=>({p:[0,0,0,1,0,0,0,0,1],n:[0,1,0,0,1,0,0,1,0],c:new Array(9).fill(1),e:[0,0,0]});
  r.mesh('desk',mesh,motorPoolOrigin,1,V.basis(),17,'#ffffff',null,map);
  r.mesh('tag',mesh,room.tag,1,V.basis(.22),0,'#ffffff',null,map);
  r.mesh('other',mesh,[0,0,0],1,V.basis(),0);
  return {uploads,views,bindings,targets,expected:r.surfaceLights.get(map.layer).texture};
 }`)(room);
 assert.equal(result.uploads.join(','),'3');
 assert.equal(result.targets.length,2);
 for(const target of result.targets)assert.equal(target,result.expected,'shadow allocation and upload must target the contact texture');
 assert.ok(result.bindings.filter(name=>name==='art/material-hull-surface.webp').length>=2);
 const [desk,tag,other]=result.views;
 assert.ok(Math.abs(desk[0]+(room.tag[0]-90)*desk[2]-tag[0])<1e-6);
 assert.ok(Math.abs(desk[1]+room.tag[2]*desk[3]-tag[1])<1e-6);
 assert.equal(other[2],0);
});

test('software actor triangles carry separate vertex colours through near clipping',()=>{
 const result=game()(`(()=>{
  const basis=V.basis();
  const m={p:[-.09,.07,.08,.75,.2,1,.24,-.75,.9],n:[0,0,-1,0,0,-1,0,0,-1],
   c:[1,0,0,0,1,0,0,0,1],castIndex:[0,1,2],castRevision:1};
  const r=Object.assign(Object.create(DeckRaster.prototype),{width:73,height:41,sx:32,sy:23,
   blocks:new WeakMap(),vertices:Array.from({length:3},()=>new Float64Array(9)),
   frame:{data:new Uint8ClampedArray(73*41*4)},depth:new Float32Array(73*41)});
  r.mesh({obj:{m},mode:24,basis,scale:[1,1,1],pos:[0,0,0]}, {basis,eye:[0,0,0]});
  const pixels=r.frame.data,dominant=[0,0,0];
  for(let i=0;i<pixels.length;i+=4){
   for(let k=0;k<3;k++)if(pixels[i+k]>Math.max(pixels[i+(k+1)%3],pixels[i+(k+2)%3])+10)dominant[k]++;
  }
  return dominant;
 })()`);
 assert.ok(result.every(n=>n>4),'dominant samples per channel '+result);
});

test('material charts stay on their original surfaces and armour keeps its shape during the reach',()=>{
 const {run,stage,models}=bench(),atlas=new Set();
 for(const role of ['rook','kade']){
  const {mesh,meta}=models[role];
  assert.ok(!atlas.has(mesh.surfaceAtlas));atlas.add(mesh.surfaceAtlas);
  const path=run('SIRIUS_ART')[mesh.surfaceAtlas];
  assert.equal(readFileSync(path).toString('ascii',8,12),'WEBP');
  assert.equal(mesh.uv.length,meta.vertices*2);
  const bytes=readFileSync(run('motorCast.path("'+role+'")')),offset=8+bytes.readUInt32LE(4);
  const groups=new Map();
  for(let i=0;i<meta.vertices;i++){
   const label=meta.labels[bytes[offset+10*i+9]];
   if(!groups.has(label))groups.set(label,[]);
   groups.get(label).push(i);
  }
  for(const [label,left,top,right,bottom] of [['head',0,0,1024,640],['hand',0,640,1024,1200],
     ['jacket',0,1200,1024,2048],['sleeve',1024,640,2048,1536],['locks',1024,0,2048,640]]){
   const ids=groups.get(label);
   assert.ok(ids.some(i=>mesh.e[i]<0));
   for(const i of ids){
    const u=2048*mesh.uv[2*i],v=2048*mesh.uv[2*i+1];
    assert.ok(u>left&&u<right&&v>top&&v<bottom,role+' '+label+' at '+u+','+v);
   }
  }
  if(role==='rook')continue;
  const {xyz}=models.kade;
  const shell=groups.get('pauldron').find(i=>xyz[3*i]>0);
  const rest=mesh.uv.slice();
  const span=(p,i)=>Math.hypot(...[0,1,2].map(k=>p[3*i+k]-p[3*shell+k]));
  for(const age of [.3,1.9,2.56,3.8]){
   stage(age,age+1);
   assert.ok(mesh.uv.every((c,i)=>c===rest[i]));
   for(const name of ['pauldron','pauldron-lining','pauldron-rivet','pauldron-ink']){
    for(const i of groups.get(name))if(xyz[3*i]>0)
     assert.ok(Math.abs(span(mesh.p,i)-span(xyz,i))<1e-6,name+' bent at '+age);
   }
  }
 }
});

test('hardware poses match the software silhouettes and hand shadows without streaming the cast a second time',()=>{
 const {run,stage,models}=bench(),cast=run('motorCast');
 const {r,uploads,draws}=run(`(()=>{
  const uploads=[],draws=[],attributes={};
  const gl=new Proxy({
   createBuffer:()=>({}),bufferData:(target,data)=>uploads.push(data),
   bufferSubData:()=>{throw Error('repacked moving vertices')},
   uniform4fv:(name,v)=>{if(name.startsWith('cast'))uploads.push(v)},
   uniform4f:(name,x)=>{if(name==='castControls')uploads.push(x)},
   drawElements:()=>draws.push({...attributes})
  },{get:(o,k)=>o[k]??(()=>{})});
  const r=Object.assign(Object.create(SpaceRenderer.prototype),{
   gl,castRig:true,cache:new Map(),lens:[1,1],cam:lookAt([0,1,5],[0,1,0]),geo:{},
   loc(p,name){return name},tex(){return null},attr(p,name,n,stride,offset){attributes[name]=[stride,offset]},
   use(){},project(){return {x:.5,y:.5,z:5}}
  });
  return {r,uploads,draws};
 })()`);
 for(const age of [.09,2.94,3.55,4.8,5.2,5.4]){
  const {room}=stage(age,age===.09?4.65:age===3.55?3.18:6,age<5);
  room.cast=room.cast.map(a=>({...a,jaw:.64,speech:{round:.32,spread:.28,lipRaise:.39,bite:.11,press:.21}}));
  const actors=room.cast;
  assert.equal(actors.length,3);
  const ref={};
  for(const a of actors){
   if(age===2.94&&a.role==='kade'){
    const {chest,belt}=JSON.parse(readFileSync('docs/reference/motor-pool/fit.json')).kade;
    const key=JSON.parse(readFileSync('docs/reference/motor-pool/portraits.json')).kade.attention;
    a.marks={arms:[],chest,belt:[93+belt[0],belt[1],3+belt[2]],head:key.slice(0,3),neck:key.slice(3)};
    a.speech.tongue=.73;
   }
   cast.draw(a,room.age,run('renderer'));
   ref[a.role]=models[a.role].mesh.p.slice();
  }
  const shadow=cast.handLight(room).pixels.slice();
  assert.deepEqual(cast.handLight(room,r).pixels,shadow);
  for(const a of actors){
   uploads.length=draws.length=0;
   cast.draw(a,room.age,r);
   const {p,panelUV,castBatches,castRig:{controls,rows,stream}}=models[a.role].device;
   const fields=panelUV?21:18,stride=fields*4;
   // Two plus the frown, so a fitted face is never zero here.
   assert.ok(panelUV?rows[8]>=1&&rows[8]<=3:rows[8]===0);
   if(a.marks?.neck){
    assert.ok(rows[9]>1.59&&rows[10]>50);
    assert.ok(Math.abs(rows[11]-.73)<1e-6);
   }else assert.equal(rows[10],0);
   assert.equal(rows.length,402*4);
   // A jaw asked for .64 settles near .53 of its full travel.
   assert.ok(controls[2]>.006&&controls[2]<.0078);
   assert.ok(models[a.role].mouth.every((v,i)=>!v||p[3*i+1]>1.32),'jaw cannot drive the collar');
   assert.ok(uploads.includes(rows)&&uploads.includes(controls));
   if(age!==.09&&!(age===5.2&&a.role==='clerk'))assert.equal(uploads.length,2);
   else{
    const packed=uploads.find(t=>t.length===p.length/3*fields);
    assert.ok(packed);
    for(let i=0;i<stream.length;i+=157)assert.equal(packed[fields*Math.floor(i/6)+12+i%6],stream[i]);
    if(panelUV)for(let i=0;i<panelUV.length;i+=157)assert.equal(packed[fields*Math.floor(i/3)+18+i%3],panelUV[i]);
   }
   assert.equal(draws.length,castBatches.length);
   castBatches.forEach(([base],i)=>{
    assert.deepEqual([...draws[i].aSpeech],[stride,base*stride+48]);
    assert.deepEqual([...draws[i].aSpeechN],[stride,base*stride+60]);
    if(panelUV)assert.deepEqual([...draws[i].aPanel],[stride,base*stride+72]);
   });
   let worst=0;
   for(let i=0,j=0;i<p.length;i+=3,j+=6){
    const face=p[i+1]>1.32;
    let x=p[i]+(face?0:controls[1]*stream[j+3]);
    let y=p[i+1]+(face?-controls[2]*stream[j+3]-controls[3]*stream[j+4]:controls[1]*stream[j+4]);
    const finish=Math.round(stream[j+5]);
    if(finish!==models[a.role].finish[i/3])assert.fail('material changed under articulation');
    let z=p[i+2]+(face?0:controls[1]*(stream[j+5]-finish)),w=stream[j+2];
    if(face&&panelUV){
     const d=controls[3]*stream[j+4];
     z+=d*(p[i+1]-rows[9]-.5*d)*rows[10];
     const lift=rows[11]*4*(stream[j+5]-finish);
     y+=.0045*lift;z+=.003*lift;
     const lip=panelUV[i+2],upper=p[i+1]>1.609;
     if(upper){
      x-=Math.sign(p[i]-rows[7])*.0022*lip*(rows[8]-2);
      y+=panelUV[i+1]*rows[1]-.0036*lip*(rows[8]-2);
     }else{
     x+=panelUV[i]*(rows[0]+.62*rows[2]-.35*rows[3])-(p[i]-rows[7])*Math.abs(lip)*rows[3]*.22;
     y+=panelUV[i+1]*rows[0]-lip*rows[4]*.001+Math.max(0,lip)*rows[6]*.002-Math.min(0,lip)*rows[5]*.003;
     z+=Math.abs(lip)*(.005*rows[3]-.002*rows[0])+Math.min(0,lip)*rows[5]*.002-controls[2]*stream[j+3]*.31;
     }
    }
    for(let k=0;k<3;k++){
     const u=12*stream[j]+4*k,v=12*stream[j+1]+4*k;
     const d=rows[u]*x+rows[u+1]*y+rows[u+2]*z+rows[u+3];
     const e=rows[v]*x+rows[v+1]*y+rows[v+2]*z+rows[v+3];
     worst=Math.max(worst,Math.abs(d*(1-w)+e*w-ref[a.role][i+k]));
    }
   }
   assert.ok(worst<1e-6,a.role+' largest position error '+worst);
  }
 }
 // Each blink completes the travel measured at its own lid margin. The gaps
 // between blinks vary, so look through ten seconds for both ends of it.
 for(const [role,full] of [['rook',.0078],['kade',.0097]]){
  const actor=stage(1,1).room.cast.find(a=>a.role===role),seen=[];
  for(let t=0;t<10;t+=.01){cast.draw(actor,t,r);seen.push(models[role].device.castRig.controls[3])}
  assert.ok(Math.abs(Math.max(...seen)-full)<1e-6,role+' leaves a blink half closed');
  assert.ok(Math.min(...seen)<full*.85,role+' never opens both eyes');
  const shut=seen.flatMap((v,i)=>v>full-1e-6&&!(seen[i-1]>full-1e-6)?[i]:[]);
  assert.ok(shut.length>=2&&shut.length<=3,role+' blinks '+shut.length+' times in ten seconds');
 }
 const {room}=stage(1,1);
 const actor=room.cast.find(a=>a.role==='fitter');
 r.mesh('ordinary prop',()=>models.fitter.mesh,actor.pos,1,run('V').basis(actor.yaw),24);
 assert.ok(uploads.includes(0),'disable pose on the next ordinary draw');
});
test('measured joints stay connected, bracing hands stay planted and both sleeves clear the worktop',()=>{
 const {stage,models,run}=bench(),marks={},previous={},V=run("V");
 const point=(m,[x,y,z])=>[0,4,8].map(i=>m[i]*x+m[i+1]*y+m[i+2]*z+m[i+3]);
 const gap=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 for(let frame=0;frame<=60;frame++){
  const age=frame/10,{room,seen}=stage(age,frame*.25);
  assert.equal(room.camera.closeupDetail,true);
  for(const actor of room.cast){
   const {role}=actor,{frames,bones,mesh,palm,xyz}=models[role];
   const face=frames[1],dir=[face[2],face[6],face[10]];
   if(previous[role])assert.ok(gap(dir,previous[role])<.28,role+' head turn at '+age);
   previous[role]=dir;
   for(const {side,s,e,w,k,a} of bones){
    const arm=side<0?2:8;
    // With planted hands, 3 and 9 are now the rotating clavicles.
    // The first of the 33 forearm sections carries the elbow hinge.
    const forearm=actor.restHands&&models[role].press?(side<0?68:101):arm+1;
    const shared=[[arm,forearm,e],[forearm,arm+2,w],[arm+3,arm+4,k],[arm+4,arm+5,a]];
    if(forearm!==arm+1)shared.push([arm+1,arm,s]);
    for(const [id,neighbor,landmark] of shared){
     const error=gap(point(frames[id],landmark),point(frames[neighbor],landmark));
     assert.ok(error<.0001,role+' joint '+id+' at '+age+' gap '+error);
    }
    if(!actor.restHands)continue;
    const upper=frames[arm],lower=frames[forearm];
    const origin=point(upper,s),joint=point(upper,e),tip=point(lower,w);
    const hinge=V.unit(V.cross(V.sub(tip,joint),V.sub(joint,origin)));
    const rotate=(m,v)=>V.sub(point(m,v),point(m,[0,0,0]));
    for(const [m,axis] of [[upper,V.sub(e,s)],[lower,V.sub(w,e)]]){
     const lat=V.unit(V.cross([0,0,1],axis));
     assert.ok(gap(rotate(m,lat),hinge)<1e-5,role+' split elbow at '+age);
    }
    // Compare the forearm to the palm's two transverse axes. These
    // are limits for this gesture, with the thumb facing inward.
    const forward=V.unit(V.sub(tip,joint)),hand=frames[arm+2];
    const deviation=V.dot(forward,rotate(hand,[0,0,1]));
    const flexion=V.dot(forward,rotate(hand,[1,0,0]));
    assert.ok(Math.abs(deviation)<Math.sin(.405),role+' sideways wrist at '+age);
    assert.ok(Math.abs(flexion)<Math.sin(.61),role+' wrist flexion at '+age);
    const start=side<0?68:101;
    for(let i=start;i<=start+32;i++){
     assert.ok(gap(point(frames[i],w),tip)<1e-5);
     if(i>start)assert.ok(gap(rotate(frames[i],[1,0,0]),rotate(frames[i-1],[1,0,0]))<.1);
    }
    const ankle=point(frames[arm+5],a);
    assert.ok(gap(ankle,marks[role+side]??=ankle)<1e-6);
    if(side===-models[role].press.side){
     const shoulder=point(frames[arm],s),elbow=point(frames[arm],e);
     // The supported forearm stays low across the bench. Catch the old
     // pose with the elbow raised and pointing out past the hand.
     assert.ok(shoulder[1]-elbow[1]>.21,role+' raised brace at '+age);
     // In the earlier two-shot Rook's elbow passed through his ribs,
     // hiding most of one upper sleeve even with a correct wrist pose.
     if(role==='rook')assert.ok(-elbow[0]>.20,'left sleeve inside ribs at '+age);
     const wrist=point(frames[arm+2],w);
     assert.ok(gap(wrist,marks[role]??=wrist)<1e-6);
    }else{
     const elbow=point(frames[arm],e);
     if(actor.fold){
      // A crossed arm moves in front of the ribs. Measure perpendicular
      // clearance to the leaned spine instead of lateral spread alone.
      const base=point(frames[49],[0,.93,0]),top=point(frames[65],[0,1.404,0]);
      const axis=V.unit(V.sub(top,base)),offset=V.sub(elbow,base);
      assert.ok(V.len(V.cross(offset,axis))>.21,'fold against ribs at '+age);
     }else assert.ok(side*elbow[0]>.15,role+' elbow inside torso at '+age);
    }
   }
   if(!actor.restHands)continue;
   const {basis,pos}=seen.find(draw=>draw.key.endsWith(files[role])),p=mesh.p;
   let low=Infinity;
   for(let i=0;i<p.length;i+=3){
    const y=p[i+1];
    if(y<.893||y>1.12)continue;
    const x=pos[0]+basis[0][0]*p[i]+basis[2][0]*p[i+2];
    if(x<93.705||x>94.535)continue;
    assert.ok(y>=.97848,role+' below worktop at '+age);
    const z=pos[2]+basis[0][2]*p[i]+basis[2][2]*p[i+2];
    if(y<1.111&&Math.hypot(x-94.019,z-3.849)<.070)assert.fail(role+' hits cup at '+age);
    if(palm[i/3]&&xyz[i]*models[role].press.side<0)low=Math.min(low,y);
   }
   assert.ok(low<.9796,role+' bracing hand floats at '+age);
  }
 }
});

test('the sleeve openings clear both pilots’ hands and Rook’s wristband throughout the exchange',async()=>{
 const {crossings}=await import('../scripts/play/cast-crossings.mjs');
 const {run,stage,models}=bench(),cast=run('motorCast');
 const coats=['rook','kade'].map(role=>{
  const {xyz,meta,mesh}=models[role],bytes=readFileSync(cast.path(role));
  const offset=8+bytes.readUInt32LE(4),cloth=new Set(),indices=[],triangles=[],bins=[new Set(),new Set()];
  for(let i=0;i<meta.vertices;i++){
   const h=xyz[3*i+1],part=meta.labels[bytes[offset+10*i+9]];
   if(h<.68||h>(role==='rook'?1.255:1.04))continue;
   if(part==='sleeve'){
    cloth.add(i);
    bins[+(xyz[i*3]>0)].add(Math.floor(h*100));
   }else if(!['arm','hand','band'].includes(part))continue;
   indices.push(i);
  }
  for(const heights of bins)for(let h=90;h<=102;h++)assert.ok(heights.has(h),role+' missing sleeve at '+h+' cm');
  const include=new Set(indices),idx=mesh.castIndex;
  for(let j=0;j<idx.length;j+=3){
   const a=idx[j],b=idx[j+1],c=idx[j+2];
   if(include.has(a)&&include.has(b)&&include.has(c))triangles.push([a,b,c]);
  }
  assert.ok(triangles.some(t=>!cloth.has(t[0])));
  return {role,mesh,xyz,indices,cloth,triangles};
 });
 const moments=process.env.ROOK_SWEEP==='1'?Array.from({length:180},(_,i)=>1.5+i/60):[1.58,2.55,2.86,3.09,3.23,3.74,4.37];
 for(const age of [-1,0,...moments,5.8]){
  const {seen}=stage(Math.max(age,0),age+4.2);
  for(const {role,mesh,xyz,indices,cloth,triangles} of coats){
   const {pos,basis}=seen.find(draw=>draw.key.endsWith(files[role]));
   const vertices=[],p=age<0?xyz:mesh.p;
   let gap=Infinity;
   for(const i of indices){
    const j=3*i;
    vertices[i]=[1000*p[j],1000*p[j+1],1000*p[j+2]];
    if(role==='rook'&&xyz[j]>0&&cloth.has(i)&&pos[0]+basis[0][0]*p[j]+basis[2][0]*p[j+2]>=93.705)
     gap=Math.min(gap,p[j+1]*1000-978.5);
   }
   const {hits}=crossings({vertices,triangles},()=>true,(a,b)=>cloth.has(a.t[0])!==cloth.has(b.t[0]));
   assert.equal(hits.length,0,role+' sleeve cuts skin or wristband at '+age+' near '+hits[0]);
   if(role==='rook'&&age>=0){
    const supported=age===0||age>=3.23;
    assert.ok(gap>=-.02&&gap<(supported?1.5:8),'right sleeve gap '+gap+' mm at '+age);
   }
  }
 }
});

test('Kade clears her planted forearm, then rests on it through a breathing cycle',async()=>{
 const {crossings}=await import('../scripts/play/cast-crossings.mjs');
 const {run,stage,models}=bench(),cast=run('motorCast');
 const {mesh:{p,castIndex},palm,xyz}=models.kade;
 const moments=process.env.ROOK_SWEEP==='1'?Array.from({length:100},(_,i)=>2.9+i/60):[3.3,3.74,4.12,4.32,4.48];
 for(const age of [...moments,5.2,6.18,7.1,8.5]){
  const {room,seen}=stage(age,age+4.2);
  const {pos,basis}=seen.find(d=>d.key.endsWith(files.kade));
  // Work in mm. Split the sleeves in bind space, even when one hand
  // crosses the centre of the chest and ends up on the opposite side.
  const triangles=[],vertices=[],ids=[];
  let low=Infinity,shadow;
  for(let i=0;i<p.length;i+=3){
   if(p[i+1]<.88||p[i+1]>1.32||Math.abs(xyz[i])<.13||xyz[i+1]>1.35||xyz[i+1]<.67)continue;
   const point=pos.map((v,k)=>1000*(v+basis[0][k]*p[i]+basis[1][k]*p[i+1]+basis[2][k]*p[i+2]));
   if(point[0]<93580)continue;
   const side=xyz[i]>0?1:-1;
   vertices[i/3]=point;ids[i/3]=side;
   if(side>0&&!palm[i/3]&&point[0]>=93705&&point[1]<low){low=point[1];shadow=point}
  }
  for(let i=0;i<castIndex.length;i+=3){
   const a=castIndex[i],b=castIndex[i+1],c=castIndex[i+2],q=vertices[a];
   if(q&&vertices[b]&&vertices[c]&&q[2]>3300&&q[2]<3820&&q[1]<1200)triangles.push([a,b,c]);
  }
  const contacts=()=>crossings({vertices,triangles},()=>true,(a,b)=>ids[a.t[0]]!==ids[b.t[0]]).hits.length;
  assert.equal(contacts(),0,'sleeves cross at '+age);
  if(age<4.48)continue;
  assert.ok(low>=978.5&&low<987,'low cuff at '+age+' = '+low);
  const {x0,z0,pixels,density,w}=cast.handLight(room);
  const at=Math.floor((shadow[2]/1000-z0)*density)*w+Math.floor((shadow[0]/1000-x0)*density);
  assert.ok(pixels[at]<150,'missing elbow shadow at '+age);
  // A small downward probe distinguishes a supported arm from a
  // hovering sleeve. It never alters the game mesh.
  for(const i in vertices)if(ids[i]>0)vertices[i][1]-=3;
  assert.ok(contacts()>0,'arm floats above the other cuff at '+age);
 }
});

test('the fitter keeps a planted boot in contact during every weight transfer',()=>{
 const run=game();
 const steps=run(`(along)=>[-1,1].map(side=>motorPoolStep({along,distance:5.85},side))`);
 let prior;
 for(let i=0;i<=600;i++){
  const along=5.85*i/600,feet=steps(along);
  assert.ok(feet.some(f=>f.lift===0));
  for(const [side,f] of feet.entries()){
   if(prior&&prior[side].lift===0&&f.lift===0)
    assert.ok(Math.abs(f.reach-prior[side].reach+5.85/600)<1e-6,'sliding foot at '+along);
  }
  prior=feet;
 }
});

test('both bracing hands open to the bench without crossing other fingers',async()=>{
 const {crossings}=await import('../scripts/play/cast-crossings.mjs');
 const {models,stage}=bench(),{seen}=stage(1.58,6);
 for(const role of ['rook','kade']){
  const {meta,mesh:{p,castIndex},palm,xyz,press,support}=models[role];
  assert.ok(support);
  const {pos,basis}=seen.find(d=>d.key.endsWith(files[role]));
  const vertices=[],triangles=[];
  const tips=['thumb','index','middle','ring','pinky'].map(name=>
   meta.digits[(press.side<0?'right-':'left-')+name][3]);
  const gaps=tips.map(()=>Infinity);
  for(let i=0;i<palm.length;i++){
   const k=i*3;
   if(!palm[i]||xyz[k]*press.side>=0)continue;
   const point=vertices[i]=pos.map((v,j)=>1000*(v+basis[0][j]*p[k]+basis[1][j]*p[k+1]+basis[2][j]*p[k+2]));
   for(const [d,tip] of tips.entries()){
    if(Math.hypot(...tip.map((v,j)=>v-1000*xyz[k+j]))<12)gaps[d]=Math.min(gaps[d],point[1]-978.5);
   }
  }
  assert.ok(gaps.every(v=>v>=0&&v<8),role+' tip gaps in mm '+gaps);
  for(let i=0;i<castIndex.length;i+=3){
   const tri=[castIndex[i],castIndex[i+1],castIndex[i+2]];
   if(tri.every(j=>vertices[j]))triangles.push(tri);
  }
  assert.ok(triangles.length>5000);
  // The wrist has separate material indices on opposite sides of the
  // same edge. Recover exact shared vertices before the adjacency test.
  const shared=new Map();
  for(const tri of triangles)for(let j=0;j<3;j++){
   const key=vertices[tri[j]].join(',');
   if(!shared.has(key))shared.set(key,tri[j]);
   tri[j]=shared.get(key);
  }
  assert.deepEqual(crossings({vertices,triangles},()=>true).hits,[],role);
 }
});

test('Rook points with his right index and neither hand folds through itself during the reach',async()=>{
 const {crossings}=await import('../scripts/play/cast-crossings.mjs');
 const {models,stage}=bench(),{press,mesh,palm,meta,xyz}=models.rook;
 assert.equal(press.side,1);
 const tip=meta.digits['right-index'][3];
 assert.ok(press.pads.length>5);
 for(const j of press.pads)assert.ok(Math.hypot(...tip.map((x,k)=>x-1000*xyz[j+k]))<14.01);
 const ages=process.env.ROOK_SWEEP==='1'?Array.from({length:36},(_,i)=>2.66+i/60):[0,2.86,2.94,3.03,3.23];
 const {castIndex:t,p}=mesh;
 for(const age of ages){
  stage(age,4.2+age);
  const vertices=[],triangles=[],shared=new Map(),remap=[];
  for(let i=0;i<palm.length;i++)if(palm[i]){
   const q=[p[3*i]*1000,p[3*i+1]*1000,p[3*i+2]*1000],key=q.join();
   if(!shared.has(key))shared.set(key,vertices.push(q)-1);
   remap[i]=shared.get(key);
  }
  for(let i=0;i<t.length;i+=3){
   const a=remap[t[i]],b=remap[t[i+1]],c=remap[t[i+2]];
   if(a!=null&&b!=null&&c!=null)triangles.push([a,b,c]);
  }
  assert.ok(triangles.length>11000);
  assert.deepEqual(crossings({vertices,triangles},()=>true).hits,[],'fingers at '+age);
 }
});

test('the pointing wrist and elbow follow a continuous arc at playback rate',()=>{
 const {run,models}=bench(),{bones}=models.rook;
 const sample=run(`age=>{
  const room=motorPoolParty(p.recruitment,{age,clock:4.2+age});
  motorCast.draw(room.cast.find(a=>a.role==='rook'),room.age,{mesh(){},castRig:true});
 }`);
 const point=(m,[x,y,z])=>[0,4,8].map(i=>m[i]*x+m[i+1]*y+m[i+2]*z+m[i+3]);
 const previous={};
 for(let frame=156;frame<=198;frame++){
  sample(frame/60);
  const f=models.rook.frames;
  for(const [name,q] of [['elbow',point(f[8],bones[1].e)],['wrist',point(f[10],bones[1].w)]]){
   const old=previous[name],step=old&&q.map((v,i)=>v-old.q[i]);
   // At the fitted pace peak wrist speed is 0.52 m/s. A change in
   // contact vertex used to produce several mm of sideways jitter.
   if(step)assert.ok(Math.hypot(...step)<.011,name+' step at '+frame);
   if(old?.step)assert.ok(Math.hypot(...step.map((v,i)=>v-old.step[i]))<.0013,name+' jump at '+frame);
   previous[name]={q,step};
  }
 }
});

test('the pilots acquire the moving tag with each eye and return to their partner',()=>{
 const {stage,models}=bench();
 for(const age of [.1,.6,1.58,2.57,4.3,5.9]){
  const {room,seen}=stage(age,6);
  const pilots=room.cast.filter(a=>a.restHands);
  if(age===.6){
   const kade=pilots.find(a=>a.role==='kade'),rook=pilots.find(a=>a.role==='rook');
   assert.ok(kade.attention>rook.attention&&kade.focus>rook.focus+.1);
  }
  for(const {role,attention,sight} of pilots){
   const {orbits,frames}=models[role],{basis,pos}=seen.find(d=>d.key.endsWith(files[role]));
   const world=v=>pos.map((_,j)=>basis.reduce((s,axis,k)=>s+v[k]*axis[j],0));
   const goal=sight[0].map((v,k)=>v+(sight[1][k]-v)*attention);
   for(const [i,{center:[x,y,z]}] of orbits.entries()){
    const m=frames[66+i];
    const eye=world([0,4,8].map(j=>m[j]*x+m[j+1]*y+m[j+2]*z+m[j+3]));
    const ray=world([m[2],m[6],m[10]]);
    const to=goal.map((v,j)=>v-pos[j]-eye[j]);
    const cosine=to.reduce((s,v,j)=>s+v*ray[j],0)/(Math.hypot(...ray)*Math.hypot(...to));
    if(age!==.6)assert.ok(cosine>Math.cos(.24),role+' gaze at '+age+' '+cosine);
   }
  }
 }
});

test('each motor-pool face has separate lips, a fixed upper arch and a mobile lower arch and tongue',()=>{
 const {run,models}=bench();
 for(const [role,m] of Object.entries(models)){
  const bytes=readFileSync(run('motorCast').path(role)),off=8+bytes.readUInt32LE(4);
  const group=name=>Array.from({length:m.meta.vertices},(_,i)=>i)
   .filter(i=>m.meta.labels[bytes[off+i*10+9]]===name);
  assert.ok(m.meta.lips.upper.length>50&&m.meta.lips.lower.length>50,role);
  const lower=group('mouth-lower'),upper=group('mouth-upper'),tongue=group('mouth-tongue');
  assert.ok(upper.length>=630&&lower.length>=630&&tongue.length>=226,role);
  assert.ok(upper.every(i=>m.mouth[i]===0));
  assert.ok(lower.every(i=>m.mouth[i]===1));
  assert.ok(tongue.every(i=>m.mouth[i]>0&&m.mouth[i]<1));
  assert.ok(Math.max(...tongue.map(i=>m.mouth[i]))-Math.min(...tongue.map(i=>m.mouth[i]))>.3);
  // A merged triangle across the wet line seals the mouth when the jaw drops.
  const labels=new Int8Array(m.meta.vertices),idx=m.mesh.castIndex;
  for(const i of m.meta.lips.upper)labels[i]=1;
  for(const i of m.meta.lips.lower)labels[i]=-1;
  // The corners must stay connected. Inspect the central 30 mm.
  const x=m.meta.joints["face-13"][0];
  for(let i=0;i<idx.length;i+=3){
   const a=labels[idx[i]],b=labels[idx[i+1]],c=labels[idx[i+2]];
   if(a*b>=0&&a*c>=0&&b*c>=0)continue;
   for(let j=0;j<3;j++)assert.ok(Math.abs(m.xyz[3*idx[i+j]]-x)>.015,role+' sealed across lip centre');
  }
 }
});

test('Rook’s ribs stay behind the breast pocket when the shoulder reaches forward',async()=>{
 const {crossings}=await import('../scripts/play/cast-crossings.mjs');
 const {stage,models:{rook}}=bench();
 const bytes=readFileSync('assets/cast/rook-17.bin'),base=8+bytes.readUInt32LE(4);
 const {xyz,meta,mesh:{castIndex:idx,p}}=rook,triangles=[];
 // Select the pocket in the standing model so the test follows the
 // garment through the lean, independent of camera and texture.
 for(let j=0;j<idx.length;j+=3){
  const i=idx[j],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  const label=meta.labels[bytes[base+10*i+9]];
  if(x<.07||x>.154||y<1.20||y>1.37||z<.039||!['jacket','body'].includes(label))continue;
  const tri=Array.from(idx.subarray(j,j+3));
  tri.body=label==='body';triangles.push(tri);
 }
 assert.ok(triangles.some(t=>t.body)&&triangles.some(t=>!t.body));
 for(const age of [0,1.34,1.75,2.1,2.6,3.5]){
  stage(age,age);
  const vertices=[];
  for(const tri of triangles)for(const i of tri)vertices[i]??=p.subarray(3*i,3*i+3);
  const {hits}=crossings({vertices,triangles},()=>true,(a,b)=>a.t.body!==b.t.body);
  assert.equal(hits.length,0,'Pocket at '+age+' seconds');
 }
});
