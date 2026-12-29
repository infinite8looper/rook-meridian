import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

const at=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function aisle(){
 const run=game(),file=path=>new Uint8Array(readFileSync(path));
 for(const role of ['rook','kade'])run('motorCast').install(role,file(run('motorCast').path(role)));
 run('storyCast').install('marr',new Uint8Array(gunzipSync(file(run('storyCast').path('marr')))));
 run('hearthSeated').install(gunzipSync(file(run('hearthSeated').path)),b=>new TextDecoder().decode(b));
 return {run,scene:run('barAisle')};
}

test('the walk stays inside the painted room on every screen',()=>{
 const {run,scene}=aisle(),V=run('V'),hall=run('arrivalHall');
 for(const [w,h] of [[1440,900],[667,375],[1024,768],[1920,1080]]){
  run('(w,h)=>{renderer.canvas={width:w,height:h,clientWidth:w,clientHeight:h}}')(w,h);
  for(let t=0;t<scene.cut;t+=.1){
   const {camera:{fov,basis:[right,up,forward]},shot}=scene.party(t,t+5);assert.equal(shot,'walk');
   const eye=hall.plates.aisle.eye,k=Math.tan(fov/2);
   for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    const ray=V.add(forward,V.add(V.mul(right,x*k*w/h),V.mul(up,y*k)));
    // Bring the ray back into the plate's own axes.
    const axes=[[1,0,0],[0,1,0],[0,0,1]].map(a=>V.sub(hall.toWorld(a),hall.toWorld([0,0,0])));
    const [u,v]=hall.spot('aisle',V.add(eye,axes.map(a=>V.dot(ray,a))));
    assert.ok(u>=0&&u<=1&&v>=0&&v<=1,`${w}x${h} at ${t.toFixed(1)}: ${u.toFixed(3)},${v.toFixed(3)}`);
   }
  }
 }
});

test('Rook, Kade and Marr keep fixed bones on the walk to the last table',()=>{
 const {run,scene}=aisle(),cast=run('motorCast'),device={castRig:true,mesh(){}},V=run('V'),traces=new Map(),last=new Map();
 for(let i=0;i/30<scene.cut;i++){
  const {cast:people}=scene.party(i/30,i/30+5);
  assert.deepEqual(Array.from(people,a=>a.role).sort(),['kade','marr','rook']);
  for(const a of people){
   cast.draw(a,i/30+5,device);
   const root=V.basis(a.yaw),local=q=>root.map(axis=>axis.reduce((sum,v,k)=>sum+v*(q[k]-a.pos[k]),0));
   if(!traces.has(a.role))traces.set(a.role,anchoredCastTrace(a.fitted,a.role,30));
   traces.get(a.role).sample(i);
   if(a.role==='rook')continue;
   for(const [k,{side,w}] of a.fitted.bones.entries()){
    const wrist=at(a.fitted.frames[(k?8:2)+2],w),key=a.role+k;
    assert.ok(span(wrist,local(a.hands(side).wrist))<.03,`${a.role} lost the table at ${(i/30).toFixed(2)}`);
    if(last.has(key))assert.ok(span(last.get(key),wrist)<.05,a.role+' jumped');
    last.set(key,wrist);
   }
  }
 }
 for(const [role,trace] of traces){const report=trace.result();assert.ok(report.maxGap<=1e-6&&report.maxSocketGap<=1e-6,role+' '+JSON.stringify(report))}
});

test('Rook walks to the last table without sliding, and the shot always cuts to her badge',()=>{
 const {run,scene}=aisle(),cast=run('motorCast'),device={castRig:true,mesh(){}},V=run('V'),last=new Map();let planted=0;
 for(let i=0;i/40<scene.cut;i++){
  const a=scene.party(i/40,i/40+5).cast.find(({role})=>role==='rook'),root=V.basis(a.yaw);
  cast.draw(a,i/40+5,device);
  for(const [k,bone] of a.fitted.bones.entries()){
   const q=at(a.fitted.frames[(k?8:2)+5],bone.a),foot=[0,1,2].map(j=>a.pos[j]+root.reduce((sum,axis,n)=>sum+axis[j]*q[n],0)),before=last.get(k);
   last.set(k,foot);
   if(before&&foot[1]<bone.a[1]+1e-4&&before[1]<bone.a[1]+1e-4){assert.ok(span(foot,before)<.0015,`foot ${k} slid ${span(foot,before)} at ${(i/40).toFixed(2)}`);planted++}
  }
 }
 assert.ok(planted>40,'only '+planted+' planted frames');
 for(const t of [scene.cut,9,60,600]){const stage=scene.party(t,t+5);assert.equal(stage.shot,'badge');assert.deepEqual(Array.from(stage.cast,a=>a.role),['kade'])}
});

test('the first evening at Hearth is wet until the launch, and a save comes back to it',()=>{
 const run=game();
 run(`mountViewer=()=>{};p=newPilot('classic');spawnLocal();beginHearthRecruitment();hearthAction('skip');hearthAction('lonner');stationPage('outfit')`);
 const wet='art/horizon-capital-rain.webp',dry='art/horizon-capital.webp',sky=()=>run('hearthRain.horizon()');
 assert.equal(sky(),wet);
 run(`let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
 assert.equal(run('p.recruitment?1:0'),1);assert.equal(sky(),wet,'the reloaded bay is dry');
 run(`for(let i=0;i<20&&p.recruitment.outfit<=hearthMeetings.outfit.length;i++)hearthAction('next');hearthAction('accept');stored=JSON.stringify(p);startPilot('classic')`);
 assert.equal(run('p.recruitment?1:0'),0);assert.equal(sky(),wet,'the apron dried before the launch');
 assert.equal(run(`hearthRain.over('art/horizon-ember-rest.webp')`),'art/horizon-ember-rest.webp');
 run('p.mission.step=1');assert.equal(sky(),dry);
 run("p=newPilot('classic');p.port='Manhattan'");assert.equal(sky(),dry,'rain follows the evening, not the port');
});

test('the paintings and the boards are the ones on record',()=>{
 const {study,plate,materials}=JSON.parse(readFileSync('docs/reference/hearth-aisle/provenance.json','utf8'));
 for(const {file,sha256} of [study,plate,materials].flatMap(entry=>[entry,...entry.references]))assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),sha256,file);
});
