import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const context=vm.createContext({copperfieldFlues:[]});
for(const name of ['port-water','port-atmosphere','copperfield-wave-gauge','copperfield-launch-mesh','copperfield-launch-course']){
 const file=new URL('../src/'+name+'.js',import.meta.url);
 vm.runInContext(readFileSync(file,'utf8'),context,{filename:name+'.js'});
}
const {track,period,survey,mesh,gauge,tug,tugPose,tugPoint,contains}=vm.runInContext(`({
 track:copperfieldLaunchTrack,period:makeCopperfieldLaunchCourse().period,
 survey:portWaterSurveys.industrial,mesh:copperfieldLaunchMesh(),gauge:copperfieldGaugeAnchor,
 tug:{...portAtmospheres.industrial.boat,phase:0},tugPose:harborVesselPose,tugPoint:harborWaterline,contains:portWaterContains
})`,context);

const length=Math.max(...mesh.points.map(p=>p[2]));
const radius=Math.max(...mesh.points.map(([x,,z])=>Math.hypot(x,z-length/2)));
function center({stern,forward}){
 return [stern[0]+length/2*forward[0],stern[2]+length/2*forward[2]];
}
function world([u,v]){
 const z=4120/(v-148);
 return [(u-520)*z/515,z];
}
function screen([x,,z]){
 return [520+515*x/z,148+4120/z];
}
function distance(a,b){
 return Math.hypot(a[0]-b[0],a[1]-b[1]);
}
function segment(a,b){
 return {x:a[0],z:a[1],dx:b[0]-a[0],dz:b[1]-a[1],length2:(b[0]-a[0])**2+(b[1]-a[1])**2};
}
function clearance([x,z],s){
 const f=Math.min(1,Math.max(0,((x-s.x)*s.dx+(z-s.z)*s.dz)/s.length2));
 return Math.sqrt((x-s.x-f*s.dx)**2+(z-s.z-f*s.dz)**2);
}

test('warehouse launch registers to the painted waterline on its sixth second',()=>{
 const p=track(6),bow=p.stern.map((x,k)=>x+length*p.forward[k]);
 assert.ok(distance(screen(p.stern),[576.5,179.6])<1e-8);
 assert.ok(distance(screen(bow),[610.7,178.3])<.01);
 assert.deepEqual(Array.from(p.right),[p.forward[2],0,-p.forward[0]]);
 assert.equal(p.stern[1],0);
 assert.ok(p.forward[0]>0&&p.forward[2]>0);
});

test('both turns carry the hull at its stated speed through successive and previous laps',()=>{
 const dt=1/20;
 let minX=Infinity,maxX=-Infinity,westbound=false,eastbound=false,slowest=Infinity,fastest=0;
 for(let t=6;t<=6+period;t+=dt){
  const p=track(t),next=track(t+dt),previousLap=track(t-2*period),followingLap=track(t+period);
  const c=center(p),step=distance(c,center(next))/dt;
  assert.ok(Math.abs(step-p.speed)<.006,'hull center speed '+step);
  assert.ok(p.acceleration>=-.12001&&p.acceleration<=.09001);
  slowest=Math.min(slowest,p.speed);fastest=Math.max(fastest,p.speed);
  assert.ok(distance(c,center(previousLap))<1e-8);
  assert.ok(distance(c,center(followingLap))<1e-8);
  const f=p.forward,n=next.forward,cos=f[0]*n[0]+f[2]*n[2];
  assert.ok(Math.acos(Math.min(1,cos))/dt<.40,'abrupt change of heading');
  minX=Math.min(minX,c[0]);maxX=Math.max(maxX,c[0]);
  if(f[0]<-.95)westbound=true;
  if(f[0]>.95)eastbound=true;
 }
 assert.ok(minX< -24&&maxX>74&&westbound&&eastbound);
 assert.ok(slowest<1.1&&fastest>1.69,'slows on the bends and returns to service speed');
});

test('swept launch stays in open water and clears every tug crossing phase',()=>{
 // Ignore the two interior vertices of the painted boat that moves away.
 // The fixed quay across its old berth stays in the test.
 const shore=survey.shore.filter(([x,y])=>!(x===576&&y===181)&&!(x===612&&y===180));
 const profile={waterSurvey:{...survey,shore}};
 const start=center(track(6));
 assert.ok(contains(profile,...screen([start[0],0,start[1]])));
 const edges=[shore,...survey.holes].flatMap(polygon=>{
  const p=polygon.map(world);
  return p.map((a,i)=>segment(a,p[(i+1)%p.length]));
 });
 // A capsule enclosing the live bow, stern and entire measured tug waterline
 // makes the assertion independent of which seeded crossing the pilot sees.
 const count=1024,tugs=[];
 for(let i=0;i<count;i++){
  const p=tugPose(tug,tug.period*tug.crossing*i/count);
  const axis=segment(world(tugPoint(tug,p,tug.bow)),world(tugPoint(tug,p,tug.stern)));
  const beam=Math.max(...tug.waterline.map(v=>clearance(world(tugPoint(tug,p,v)),axis)));
  tugs.push({axis,beam});
 }
 let toShore=Infinity,toTug=Infinity,toGauge=Infinity;
 for(let t=6;t<6+period;t+=.15){
  const c=center(track(t));
  for(const e of edges)toShore=Math.min(toShore,clearance(c,e)-radius);
  for(const {axis,beam} of tugs)toTug=Math.min(toTug,clearance(c,axis)-beam-radius);
  toGauge=Math.min(toGauge,distance(c,gauge)-radius);
 }
 // The fully enclosing launch disk advances <0.26 m per sample. The tug
 // advances <0.2 m per sampled phase. Margins cover both interpolations.
 assert.ok(toShore>3,'fixed shore, hull or pier '+toShore);
 assert.ok(toTug>2.5,'independent tug phase '+toTug);
 assert.ok(toGauge>16,'moored recorder '+toGauge);
});
