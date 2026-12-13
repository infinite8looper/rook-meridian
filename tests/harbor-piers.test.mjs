import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('both waterfronts put every pile in open water, clear of the tug and ferry',()=>{
 const {run}=game();
 const rows=run(`Object.values(harborAirRoutes).map(route=>{
  const profile=portAtmospheres[route.profile],b={...profile.boat,phase:0};
  const models=harborPierModels(route.profile);
  const feet=models.flatMap(model=>model.posts);
  const water=feet.every(point=>portWaterContains(profile,...harborAirPhoto(route,point)));
  const vertices=models.flatMap(model=>model.faces.flatMap(f=>f.vertices));
  const span=k=>[Math.min(...vertices.map(v=>v[k])),Math.max(...vertices.map(v=>v[k]))];
  const [left,right]=span(0),[near,far]=span(2);
  let gap=Infinity;
  for(let i=0;i<400;i++){
   const p=harborVesselPose(b,b.period*b.crossing*i/400);
   for(const point of b.waterline){
    const [u,v]=harborWaterline(b,p,point);
    const z=route.focal*route.eye/(v-profile.waterSurvey.horizon);
    const x=(u-profile.size[0]/2)*z/route.focal;
    gap=Math.min(gap,Math.hypot(Math.max(0,left-x,x-right),Math.max(0,near-z,z-far)));
   }
  }
  return {water,gap,count:feet.length};
 })`);
 assert.deepEqual(Array.from(rows,row=>row.count),[10,26]);
 for(const row of rows)assert.ok(row.water&&row.gap>25,JSON.stringify(row));
});

test('the entire warehouse hull clears the rotated crane deck through a complete circuit',()=>{
 const {run}=game();
 const survey=run(`(()=>{
  const site=harborPiers.industrial[0],c=Math.cos(site.turn),s=Math.sin(site.turn);
  const mesh=copperfieldLaunchMesh(),course=makeCopperfieldLaunchCourse();
  let minimum=Infinity,near=false,far=false;
  for(let t=0;t<course.period;t+=.2){
   const {stern,right,forward}=copperfieldLaunchTrack(t);
   near ||= stern[2]<site.center[2]-10;far ||= stern[2]>site.center[2]+10;
   for(const [u,,v] of mesh.points){
    const x=stern[0]+u*right[0]+v*forward[0]-site.center[0];
    const z=stern[2]+u*right[2]+v*forward[2]-site.center[2];
    const across=Math.abs(x*c+z*s)-site.width/2,along=Math.abs(z*c-x*s)-site.depth/2;
    minimum=Math.min(minimum,Math.max(across,along));
   }
  }
  return {minimum,near,far};
 })()`);
 assert.ok(survey.near&&survey.far&&survey.minimum>8,JSON.stringify(survey));
});

test('the bridge meets both deck edges and the trolley raises its sling before traversing',()=>{
 const {run}=game();
 assert.ok(run(`const [bridge,left,right]=harborPierModels('ember-rest');
  dist(bridge.point(0,0,0),left.point(left.site.width/2,2.03,0))<1e-8&&
  dist(bridge.point(1,0,0),right.point(-right.site.width/2,2.03,0))<1e-8&&
  harborTrolley(0).bottom<harborTrolley(7).bottom&&harborTrolley(7).x===harborTrolley(0).x&&
  harborTrolley(22).x>harborTrolley(7).x+6&&harborTrolley(54).bottom===harborTrolley(0).bottom`));
});

test('rising eyes move near objects most, preserve the skyline and reproject earlier wake samples',()=>{
 const {run}=game();
 assert.ok(run(`Object.values(harborAirRoutes).every(route=>{
  const lift={route,eye:[4,12,13]},profile=portAtmospheres[route.profile];
  const b={...profile.boat,phase:0},flat=harborVesselPose(b,23),rising=harborVesselPose({...b,lift},23);
  const model=harborPierModels(route.profile).at(-1),foot=model.posts[0];
  const a=harborPierView(model,route,null,0).project(foot);
  const c=harborPierView(model,route,lift,0).project(foot);
  const mirror=harborPierView(model,route,lift,0).project(foot,true);
  const high={route,eye:[0,280,270]};
  if(route.profile==='industrial'){
   const past=copperfieldLaunchTrack(6),moved=warehouseViewedTrack(6,lift);
   const offset=harborParallax(lift,past.stern[2]);
   if(moved.elevation!==offset[1]||moved.stern[2]!==past.stern[2]-offset[2])return false;
  }
  return c[1]>a[1]&&rising.y-flat.y>c[1]-a[1]&&rising.size>flat.size&&
   dist(c,mirror)<1e-7&&V.len(harborParallax(high,260))===0&&
   !harborVesselPose({...b,lift:high},23)&&!harborPierView(model,route,high,0);
 })`));
});

test('the transponder includes the narrow bow and drops a contact outside the viewport',()=>{
 const {run}=game();
 assert.ok(run(`const signal={rings:[[{x:.45,y:.38,z:92},{x:.55,y:.42,z:94}]],outline:[{x:.62,y:.39,z:90}]};
 const {x,y,rx,ry}=harborSignalBounds(signal,1000,600);
 x-rx<=445&&x+rx>=625&&y-ry<228&&y+ry>252&&
 !harborSignalBounds({rings:[],outline:[{x:-.1,y:.5,z:30}]},390,844)&&
 !harborSignalBounds({rings:[],outline:[{x:.5,y:.5,z:-20}]},390,844)`));
});
