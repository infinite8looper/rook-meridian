import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the near quay, western shore and offshore hotel clear the windshield at surveyed depths',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const route=harborAirRoutes['art/horizon-ember-rest.webp'];
  const still=emberSkyline({route,eye:[0,0,0]}),lift=emberSkyline({route,eye:[0,76,0]});
  const passed=emberSkyline({route,eye:[168,156,273]});
  return {same:['quay','west','east'].every(k=>still[k].k===1&&still[k].dy===0&&still[k].dx===0),
   offsets:[lift.quay.dy,lift.west.dy,lift.east.dy],clear:!passed.quay.visible&&passed.east.visible};
 })()`);
 assert.ok(result.same&&result.clear);
 const [close,west,east]=result.offsets;
 assert.ok(close>155&&close<157&&west>30&&west<32&&east>17&&east<18);
});

test('the measured camera move and the relative harbor traffic transform project to the same pixels',()=>{
 const {run}=game();
 const err=run(`(()=>{
  const route=harborAirRoutes['art/horizon-ember-rest.webp'];
  let worst=0;
  for(const eye of [[0,0,0],[2,76,1],[12,125,17],[38,133,59]]){
   const lift={route,eye},{k,dx,dy}=emberSkyline(lift).quay;
   for(const point of [[11,0,161],[57,5,166],[42,39,202]]){
    const [x,y]=harborAirPhoto(route,V.sub(point,harborParallax(lift,point[2])));
    const [u,v]=harborAirPhoto(route,V.sub(point,eye));
    worst=Math.max(worst,Math.hypot(x*k+dx-u,y*k+dy-v));
   }
  }
  return worst;
 })()`);
 assert.ok(err<1e-9);
});

test('the live beacon is centred on the painted lantern and drops out once it is behind the pilot',()=>{
 const {run}=game();
 assert.ok(run(`(()=>{
  const route=harborAirRoutes['art/horizon-ember-rest.webp'],plate=[.3,.22,.6,.6];
  const data=emberSkyline({route,eye:[2,76,1]}),{k,dx,dy}=data.quay;
  const signal=emberLanternSignal(data,plate),b=harborSignalBounds(signal,1440,900);
  const x=((672*k+dx)/960-.3)*2400,y=((91*k+dy)/540-.22)*1500;
  return Math.hypot(b.x-x,b.y-y)<2&&signal.range>250&&signal.range<255&&
    !emberLanternSignal(emberSkyline({route,eye:[120,160,273]}),plate);
 })()`));
});

test('a narrow lens to the right of the quay reports the offshore light at its own range',()=>{
 const {run}=game();
 assert.ok(run(`(()=>{
  const route=harborAirRoutes['art/horizon-ember-rest.webp'],plate=[.736,.12,.156,.62];
  const s=emberLanternSignal(emberSkyline({route,eye:[2,76,1]}),plate);
  const b=harborSignalBounds(s,390,844);
  return s.name==='Outer beacon'&&s.range>2400&&s.range<2600&&b.x>200&&b.x<300;
 })()`));
});
