import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function survey(){
 const {run}=game();
 run(`const route=harborAirRoutes['art/horizon-industrial.webp'];
 const liftAt=t=>({route,eye:copperfieldLaunchPose(t).offset});
 const view=t=>copperfieldSkyline(liftAt(t));`);
 return run;
}

test('the two cooling tower outlets remain registered to their moving plumes throughout launch',()=>{
 const r=survey();
 const result=r(`(()=>{
  let worst=0;
  for(let t=0;t<9.25;t+=.0625){
   const sky=view(t);
   for(const tower of sky.towers){
    const {dx,dy,k}=tower.plane,[x,y]=copperfieldFlues[tower.index].mouth;
    const p=harborAirPhoto(route,V.sub(tower.center,sky.eye));
    worst=Math.max(worst,Math.hypot(p[0]-dx-k*x,p[1]-dy-k*y));
   }
  }
  return worst;
 })()`);
 assert.ok(result<1e-9);
 assert.ok(r(`view(0).towers.every(t=>t.plane.k===1&&!t.plane.dx&&!t.plane.dy)&&
  view(5).quay.dy>view(5).shops.dy&&view(5).shops.dy>view(5).towers[0].plane.dy&&
  view(5).towers[0].plane.dy>view(5).towers[1].plane.dy&&
  !view(9).quay.visible&&view(9).furnaces.visible`));
});

test('the industrial quay completes the same camera projection as the warehouse launch and earlier wake points',()=>{
 const r=survey();
 assert.ok(r(`[0,.3,1.1,2.7,4.8].every(t=>{
  const sky=view(t),{k,dx,dy}=sky.quay;
  return [[24,0,114],[-12,1,136],[15,3,172]].every(pt=>{
   const a=harborAirPhoto(route,V.sub(pt,harborParallax(sky,pt[2])));
   const b=harborAirPhoto(route,V.sub(pt,sky.eye));
   return Math.hypot(k*a[0]+dx-b[0],k*a[1]+dy-b[1])<1e-9;
  });
 })`));
});

test('factory yard samples project to the same ground points as the visible moving camera',()=>{
 const r=survey();
 assert.ok(r(`[.3,1,3,5,7].every(t=>{
  const sky=view(t);
  return [[19,0,255],[-85,0,445],[120,0,990]].every(([x,y,z])=>{
   const [u,v]=harborAirPhoto(route,V.sub([x,y,z],sky.eye));
   const row=worksGroundSample(sky,v);
   return Math.abs(row.source-148-63*route.focal/z)<1e-9&&
     Math.abs((520+x*route.focal/z)*row.k+row.dx-u)<1e-9;
  });
 })`));
});

test('tower signals follow the rim and switch to the eastern outlet in a narrow crop',()=>{
 const r=survey();
 assert.ok(r(`(()=>{
  const sky=view(5.4);
  return [[0,0,1,1],[.564,.09,.093,.6]].every((plate,i)=>{
   const s=harborLandmarkSignal(sky,plate),tower=sky.towers[i];
   return s?.name===['West stack','East stack'][i]&&
    s.rings[0].every((q,j)=>{
     const p=harborAirPhoto(route,V.sub(copperfieldRim(tower,0,j*Math.PI/12),sky.eye));
     return Math.hypot((q.x*plate[2]+plate[0])*1040-p[0],(q.y*plate[3]+plate[1])*347-p[1])<1e-9;
    });
  })&&!harborLandmarkSignal(sky,[.1,.3,.1,.4]);
 })()`));
});

test('a late industrial or resort backdrop cannot switch camera projection in midair',()=>{
 const r=survey();
 assert.ok(r(`Object.values(harborAirRoutes).every(route=>{
  const camera={atmosphere:{}},lift={eye:[1,15,11],route};
  if(harborLiftSkyline(camera,lift))return false;
  camera.atmosphere[route.profile==='industrial'?'works':'bay']={};
  if(harborLiftSkyline(camera,lift))return false;
  harborLiftSkyline(camera,null);
  return !!harborLiftSkyline(camera,lift);
 })`));
});
