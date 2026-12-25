import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

const at=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);
const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function entrance(){
 const run=game(),file=path=>new Uint8Array(readFileSync(path));
 for(const role of ['rook','clerk','fitter'])run('motorCast').install(role,file(run('motorCast').path(role)));
 run('storyCast').install('marr',new Uint8Array(gunzipSync(file(run('storyCast').path('marr')))));
 const scene=run('barEntrance'),view=t=>run('t=>({scene:barEntrance,line:barEntrance.line,lineAge:t,turnAge:t,clock:t+2})')(t);
 return {run,scene,view};
}

test('everybody in the bar keeps fixed bones and reaches the counter',()=>{
 const {run,scene,view}=entrance(),cast=run('motorCast'),device={castRig:true,mesh(){}},V=run('V'),last=new Map(),traces=new Map();
 for(let i=0;i<=390;i++){
  const {cast:people}=scene.party(view(i/30));
  assert.deepEqual(Array.from(people,a=>a.role).sort(),['clerk','fitter','marr','rook']);
  for(const a of people){
   cast.draw(a,i/30+2,device);
   const m=a.fitted,where=a.role+' at '+(i/30).toFixed(2),root=V.basis(a.yaw),local=q=>root.map(axis=>axis.reduce((sum,v,k)=>sum+v*(q[k]-a.pos[k]),0));
   if(!traces.has(a.role))traces.set(a.role,anchoredCastTrace(m,a.role,30));
   traces.get(a.role).sample(i);
   for(const [k,{side,w}] of m.bones.entries()){
    const wrist=at(m.frames[(k?8:2)+2],w),key=a.role+k;
    assert.ok(span(wrist,local(a.hands(side).wrist))<.03,where+' could not reach');
    if(last.has(key))assert.ok(span(last.get(key),wrist)<.075,where+' jumped');
    last.set(key,wrist);
   }
  }
 }
 for(const [role,trace] of traces){const report=trace.result();assert.ok(report.maxGap<=1e-6&&report.maxSocketGap<=1e-6,role+' '+JSON.stringify(report))}
});

test('a raised arm carries the whole sleeve on the motor pool crew',()=>{
 const {run,scene,view}=entrance(),device={castRig:true,mesh(){}};
 for(const a of scene.party(view(2)).cast.filter(({role})=>role==='clerk'||role==='fitter')){
  run('motorCast').draw(a,4,device);
  for(const [k,{e,w}] of a.fitted.bones.entries()){
   const b=k?8:2,{frames}=a.fitted;
   assert.ok(span(at(frames[b],e),at(frames[b+1],e))<1e-6,a.role+' parted at the elbow');
   assert.ok(span(at(frames[b+1],w),at(frames[b+2],w))<1e-6,a.role+' left the cuff behind');
  }
 }
});

test('Rook walks in without sliding and stops within the time the line takes to read',()=>{
 const {scene,view}=entrance(),rook=t=>scene.party(view(t)).cast.find(({role})=>role==='rook');
 let steps=0;
 for(const k of [0,1])for(let i=1;i<=120;i++){
  const a=rook((i-1)/40).feet[k],b=rook(i/40).feet[k],floor=Math.min(...[0,1].map(j=>rook(i/40).feet[j][1]));
  assert.ok(floor<.116,'both feet left the floor');
  if(a[1]<.1151&&b[1]<.1151)assert.ok(span(a,b)<1e-6,'a planted foot slid at '+(i/40));
  if(a[1]>.1151&&b[1]<.1151)steps++;
 }
 // The first is already in the air as he comes into view.
 assert.equal(steps,5,'footfalls');
 const still=rook(3).marks.belt;
 for(const t of [5,8,12])assert.ok(span(rook(t).marks.belt,still)<1e-6,'he should stay where he stopped');
 const lens=t=>scene.party(view(t)).camera;
 assert.deepEqual(lens(10.3).basis,lens(20).basis);assert.notDeepEqual(lens(6).basis,lens(10.3).basis);
});

test('the drinkers sit at the painted stools and nobody stands on the last table',()=>{
 const {run,scene,view}=entrance(),hall=run('arrivalHall');
 const heads=Object.fromEntries(['marr','clerk','fitter','rook'].map(role=>{const {belt}=scene.blocking.entrance[role];return [role,hall.spot('entrance',belt)]}));
 for(const [role,[u,v]] of Object.entries(heads))assert.ok(u>.05&&u<.95&&v>0&&v<1,role+' is out of the picture');
 assert.ok(heads.marr[0]<heads.clerk[0]&&heads.clerk[0]<heads.fitter[0]&&heads.fitter[0]<.55);
 assert.ok(heads.rook[0]>heads.fitter[0]+.12&&heads.rook[0]<.69,'Rook hides the last table');
 assert.ok(!scene.ready(),'the painting has not loaded here');
});

test('the painting is the one on record',()=>{
 const {plate}=JSON.parse(readFileSync('docs/reference/hearth-entrance/provenance.json','utf8'));
 for(const {file,sha256} of [plate,...plate.references])assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),sha256,file);
});
