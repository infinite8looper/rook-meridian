import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

const root=new URL('../',import.meta.url),hash=url=>createHash('sha256').update(readFileSync(url)).digest('hex');
const at=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function bar(guests){
 const run=game(),file=path=>new Uint8Array(readFileSync(path));
 for(const role of ['rook','kade'])run('motorCast').install(role,file(run('motorCast').path(role)));
 for(const role of guests)run('storyCast').install(role,new Uint8Array(gunzipSync(file(run('storyCast').path(role)))));
 return run;
}
const talk=['envoy','introduction','free'],seconds={envoy:7,introduction:10,free:5};
// Every line in turn, at 30 frames a second.
function play(run,scene,rows,frame){
 let view=null;
 for(const [[speaker,line],length] of rows){
  view=scene.open(speaker,line,view);
  for(let i=0;i<=length*30;i++){frame(scene.party?.(view)??run('counterTalk').party(view),view,line);view.clock+=1/30;view.lineAge+=1/30;view.turnAge=view.lineAge}
 }
}
function trace(run,scene,rows,roles,look=()=>{}){
 const cast=run('motorCast'),V=run('V'),device={castRig:true,mesh(){}},traces=new Map(),last=new Map();let n=0;
 play(run,scene,rows,({cast:people},view,line)=>{
  assert.deepEqual(Array.from(people,a=>a.role),roles);
  const joints={};
  for(const a of people){
   cast.draw(a,view.clock,device);
   const m=a.fitted,where=a.role+' in "'+line.slice(0,20)+'" at '+view.lineAge.toFixed(2);
   if(!traces.has(a.role))traces.set(a.role,anchoredCastTrace(m,a.role,30));
   traces.get(a.role).sample(n);
   const axes=a.frame||V.basis(a.yaw),local=q=>axes.map(axis=>axis.reduce((sum,v,k)=>sum+v*(q[k]-a.pos[k]),0)),out=q=>V.add(a.pos,[0,1,2].map(k=>axes.reduce((sum,axis,j)=>sum+axis[k]*q[j],0)));
   for(const [k,{side,s,e,w}] of m.bones.entries()){
    const b=k?8:2,wrist=at(m.frames[b+2],w),key=a.role+k;
    assert.ok(span(wrist,local(a.hands(side).wrist))<.03,where+' could not reach '+span(wrist,local(a.hands(side).wrist)).toFixed(3));
    assert.ok(span(at(m.frames[b],s),wrist)<span(s,e)+span(e,w)-.001,where+' locked an elbow');
    if(last.has(key))assert.ok(span(last.get(key),wrist)<.075,where+' jumped');
    last.set(key,wrist);joints[a.role+(side<0?' left':' right')]=out(wrist);
   }
  }
  look(joints,view,line,people);n++;
 });
 for(const [role,row] of traces){
  const report=row.result();
  assert.ok(report.maxGap<=1e-6&&report.maxSocketGap<=1e-6,role+' '+JSON.stringify(report));
  assert.ok(report.maxHeadTurnDeg>4,role+' should respond');
 }
}

test('Petra, Kade and Rook keep fixed bones, and the two right hands meet on "pleasure"',()=>{
 const run=bar(['petra']),scene=run('barDelegation'),rows=talk.map(key=>[run('sphereTalk.'+key),seconds[key]]),[,meet]=run('sphereTalk.introduction');
 let closest=9,when=0;
 trace(run,scene,rows,['kade','rook','petra'],(hands,view,line)=>{
  if(line!==meet)return;
  const gap=span(hands['rook right'],hands['petra right']);
  if(view.lineAge>7.65&&view.lineAge<8.5)assert.ok(gap<.14,'apart by '+gap.toFixed(3)+' at '+view.lineAge.toFixed(2));
  if(gap<closest){closest=gap;when=view.lineAge}
 });
 assert.ok(closest>.07,'the hands pass through each other');
 assert.ok(when>7&&when<9);
});

test('Kade presents Petra without touching her coat, and wears her star',()=>{
 const run=bar(['petra']),scene=run('barDelegation'),cast=run('motorCast'),V=run('V'),[speaker,line]=run('sphereTalk.envoy');
 const view=scene.open(speaker,line);view.lineAge=view.turnAge=2.4;view.clock=3;
 const people=scene.party(view).cast,device={castRig:true,mesh(){}},world=(a,q)=>{const axes=V.basis(a.yaw);return V.add(a.pos,[0,1,2].map(k=>axes.reduce((sum,axis,j)=>sum+axis[k]*q[j],0)))};
 for(const a of people)cast.draw(a,view.clock,device);
 const by=role=>people.find(a=>a.role===role),kade=by('kade'),petra=by('petra'),{side,w}=kade.fitted.bones.find(b=>b.side<0);
 const wrist=world(kade,at(kade.fitted.frames[(kade.fitted.bones.findIndex(b=>b.side===side)?8:2)+2],w)),{p}=petra.fitted.mesh;
 let clear=9;for(let i=0;i<p.length;i+=3)clear=Math.min(clear,span(world(petra,[p[i],p[i+1],p[i+2]]),wrist));
 // Her hand is 19 cm long.
 assert.ok(clear>.22,'only '+clear.toFixed(3)+' m from wrist to coat');
 assert.ok(run('windowBooth').pinned(kade).pos.every(Number.isFinite));
});

test('whoever listens smiles with closed lips',()=>{
 const run=bar(['petra']),scene=run('barDelegation'),names={'Nami Kade':'kade','Petra Ilan':'petra','Elias Rook':'rook'};
 play(run,scene,talk.map(key=>[run('sphereTalk.'+key),seconds[key]]),({cast},view)=>{
  for(const a of cast)if(a.role!==names[view.speaker])assert.ok(a.jaw===0&&a.speech.press>.5,a.role);
 });
});

test('each line of both talks has its recording, mouth timing and cues inside the take',()=>{
 const run=bar([]),{clips,key}=run('VoiceBank'),timings={...run('hearthBoothPhones'),...run('reunionPhones')};
 for(const [rows,cues,shots] of [[talk.map(name=>run('sphereTalk.'+name)),run('barDelegation.cues'),run('barDelegation.shots')],[run('warningRooms.bar'),run('barReturn.cues'),run('counterTalk.shots')]])for(const [speaker,line] of rows){
  const id=key(line,speaker),take=timings[clips[id]],cue=cues[line];
  assert.equal(hash(new URL(clips[id],root)),take?.hash,line);
  assert.ok(run('hearthSpeech')[id]?.envelope.length>=take.seconds*20-1,line+' has no jaw');
  for(const [,phone] of take.phones)assert.ok(run('senetPhoneFamily')[phone],phone);
  for(const [shot,start] of [...cue.shot,...cue.phone||[]])assert.ok(shots[shot]&&start<take.seconds+1.5,line+' '+shot);
 }
});

test('Marr and Rook keep fixed bones through all six lines about Kade',()=>{
 const run=bar(['marr']);
 trace(run,{open:run('barReturn').open},Array.from(run('warningRooms.bar'),row=>[row,row[1].length>90?10:6]),['marr','rook']);
});

test('the view never turns past the edge of a painting',()=>{
 const run=bar(['petra','marr','ward']),V=run('V'),hall=run('arrivalHall'),screen=run('renderer={canvas:{}}').canvas,seats=run('hearthSeated'),first=run('hearthMeetings.bar');
 seats.install(gunzipSync(readFileSync(seats.path)),b=>new TextDecoder().decode(b));
 let booth=0;const inside=(camera,lens,shape,w,h,where)=>{
  const k=Math.tan(camera.fov/2),full=Math.tan(lens.fov/2);
  for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
   const ray=V.add(camera.basis[2],V.add(V.mul(camera.basis[0],u*k*w/h),V.mul(camera.basis[1],v*k))),[a,b,c]=lens.basis.map(axis=>V.dot(axis,ray));
   assert.ok(Math.abs(a/c)<=full*shape*1.001&&Math.abs(b/c)<=full*1.001,where+' at '+w+'x'+h);
  }
 };
 for(const [w,h] of [[1440,900],[1920,1080],[1080,676],[667,375],[844,390],[1024,768]]){
  Object.assign(screen,{clientWidth:w,clientHeight:h});
  const lens=name=>hall.camera(name,{fov:hall.plates[name].fov});
  for(const key of talk)for(const age of [0,3.2,4.8,6,8]){
   const [speaker,line]=run('sphereTalk.'+key),view={...run('barDelegation').open(speaker,line),lineAge:age};
   inside(run('barDelegation').party(view).camera,lens('delegation'),1672/941,w,h,key+' '+age);
  }
  for(const [[speaker,line],late] of [...Array.from(first,row=>[row,false]),[run('sphereTalk.medal'),true]])for(const age of [0,4,9]){
   const view={...run('windowBooth').open(speaker,line,late?[]:first,null,late),lineAge:age};if(!run('windowBooth.cues')?.[line])continue;
   inside(run('windowBooth').party(view).camera,run('boothPainting').lens,1672/941,w,h,line.slice(0,20)+' '+age);booth++;
  }
  for(const [speaker,line] of run('warningRooms.bar'))for(const age of [0,4.2,8]){
   inside(run('counterTalk').party({...run('barReturn').open(speaker,line),lineAge:age}).camera,lens('counter'),1672/941,w,h,line.slice(0,20)+' '+age);
  }
 }
 assert.ok(booth>=36,'only '+booth+' booth views');
});

test('it rains on the first evening only, in every painting of the bar',()=>{
 const run=bar([]);
 run("p=newPilot('classic');spawnLocal();beginHearthRecruitment()");
 for(const name of ['booth','entrance','counter','aisle'])assert.equal(run('hearthRain').plate('art/hearth-'+name+'.webp'),'art/hearth-'+name+'.webp');
 run("p=newPilot('classic');p.chapter=3;p.port='Manhattan';p.mission=null;mountViewer=()=>{};spawnLocal();stationPage('bar')");
 for(const name of ['booth','entrance','counter','aisle']){
  const dry=run('hearthRain').plate('art/hearth-'+name+'.webp');
  assert.equal(dry,'art/hearth-'+name+'-dry.webp');assert.ok(run('SIRIUS_ART')[dry],dry);
 }
 assert.ok(run('ui.innerHTML').includes('hearth-entrance-dry')||run('ui.innerHTML').includes('hearth-counter-dry')||run('ui.innerHTML').includes('hearth-aisle-dry'),'the Bar tab shows another room');
});

test('the painting stands in for the delegation until everybody has loaded',()=>{
 const run=bar([]);
 assert.equal(run('barDelegation.ready()'),false);
 assert.equal(run("storyCast.ready('petra')"),false);
});

test('the sheets and the painted plates keep their recorded sources',()=>{
 const read=file=>JSON.parse(readFileSync(new URL(file,root))),dir=new URL('docs/reference/hearth-petra/',root),guide=read('docs/reference/hearth-petra/guide.json'),bars=read('docs/reference/hearth-booth/plates.json');
 for(const sheet of Object.values(guide.sheets)){
  assert.equal(hash(new URL(sheet.file,dir)),sheet.sha256);assert.ok(sheet.prompt.length>200);
  for(const source of sheet.references)assert.equal(hash(new URL(source.file,root)),source.sha256);
 }
 for(const plate of [guide.plate,...bars.plates]){
  assert.equal(hash(new URL(plate.file,root)),plate.sha256,plate.file);assert.ok(plate.prompt.length>200);
  for(const source of plate.references)assert.equal(hash(new URL(source.file,root)),source.sha256,source.file);
 }
 assert.equal(hash(new URL(bars.painting.file,root)),bars.painting.sha256);
});
