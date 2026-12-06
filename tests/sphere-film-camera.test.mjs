import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const near=(a,b,epsilon=1e-5)=>assert.ok(Math.abs(a-b)<epsilon,`${a} differs from ${b}`);
const checkVec=(a,b,epsilon)=>b.forEach((x,i)=>near(a[i],x,epsilon));

test('the moving monitor makes nine cuts and converts its measured horizontal half-angles to the actual viewport',()=>{
 const {run}=game({startFree:false});
 const cuts=[[0,'Cam_1_Fizzle_HJ'],[5.5,'Cam_2_swing_HJ'],[13.312,'Cam_3_Dolly_HJ'],[25.937,'Cam_4_Trent_Fires_HJ'],
  [36,'Cam_5'],[44.034,'Cam_6a_Shake'],[57.25,'Cam_7_Turn180_HJ'],[61.216,'Cam_8_Swoop_HJ'],[79.166,'Cam_9_Home_HJ']];
 for(const [i,[t,name]] of cuts.entries()){
  assert.equal(run(`sphereFilmCamera(${t}).shot`),name);
  if(i)assert.equal(run(`sphereFilmCamera(${t}-.0001).shot`),cuts[i-1][1]);
 }
 for(const aspect of [1.85,16/9,390/844]){
  near(run(`Math.tan(sphereFilmCamera(0,${aspect}).fov/2)*${aspect}`),Math.tan(25*Math.PI/180));
  near(run(`Math.tan(sphereFilmCamera(5.499,${aspect}).fov/2)*${aspect}`),Math.tan(20*Math.PI/180),.0003);
 }
 const first=run('sphereFilmCamera(0)');
 checkVec(first.eye,[-11623.44,-2056.267,7189.874],.01);
 const portal=run('sphereFilmCamera(38)');
 assert.equal(portal.near,5500.001);assert.equal(portal.far,35000);
 const onScreen=run(`(()=>{const cam=sphereFilmCamera(38);const delta=V.sub([-18412.025,9964.417,18983.862],cam.eye);
  return [V.dot(delta,cam.basis[0]),V.dot(delta,cam.basis[1]),V.dot(delta,cam.basis[2])].map(n=>n/V.dot(delta,cam.basis[2])/Math.tan(cam.fov/2));})()`);
 assert.ok(Math.abs(onScreen[0])<.1&&onScreen[1]>.35&&onScreen[1]<.65);
});

test('camera path ownership, look-at shake and the departing ship retain their own coordinate frames across seeks',()=>{
 const {run}=game({startFree:false});
 const swing=run('sphereFilmCamera(11)');
 checkVec(swing.eye,[-13109.25,-5176.198,8770.173]);
 const start=run("sphereFilmEntityPose('Cam_6a',36.590)");
 checkVec(start.pos,[-11864.29,5370.215,9726.97]);
 checkVec(start.nativeBasis[0],[-.814302,0,-.580441]);
 for(const t of [44.5,50,54,57.2]){
  const alignment=run(`(()=>{const c=sphereFilmCamera(${t}),aim=sphereFilmEntityPose('Cam_6_Lookat_Monkey',${t});return V.dot(V.unit(V.sub(aim.pos,c.eye)),c.basis[2])})()`);
  near(alignment,1);
 }
 for(const t of [79.166,82,86.5]){
  const d=run(`(()=>{const c=sphereFilmCamera(${t}),ship=sphereFilmShipPose('rook',${t});
   const offset=V.sub(c.eye,ship.pos);return ship.nativeBasis.map(a=>V.dot(a,offset))})()`);
  assert.ok(d[0]>4&&d[0]<125&&d[1]>28&&d[1]<141&&d[2]<-112&&d[2]>-169);
 }
 for(const role of ['rook','kade','ward','orrel','otto']){
  const get=t=>run(`JSON.stringify(sphereFilmShipPose('${role}',${t}))`),outbound=get(83),entry=get(0);
  assert.notEqual(outbound,entry);assert.equal(get(83),outbound);
  const {basis}=JSON.parse(entry);
  near(basis.reduce((sum,x,i)=>sum+x[0]*(basis[(i+1)%3][1]*basis[(i+2)%3][2]-basis[(i+1)%3][2]*basis[(i+2)%3][1]),0),1);
 }
 assert.equal(run("sphereFilmShipPose('nonexistent',2)"),null);
});

test('timing curves use the declared slopes and open paths use cumulative distance through unevenly spaced knots',()=>{
 const {run}=game({startFree:false});
 near(run('sphereFilmCurve([[0,0,0,0],[1,.5,0,0]],.25)'),.078125);
 near(run('sphereFilmCurve([[0,0,0,1],[1,1,1,0]],.67)'),.67);
 checkVec(run('sphereFilmPathPoint([[0,0,0],[1,0,0],[5,0,0]],.5)'),[2.5,0,0],.004);
 const vessel=run("sphereFilmShipPose('rook',0)");
 checkVec(vessel.pos,[-13036.18,-5158.3354,8675.383],.002);
 checkVec(vessel.basis[2],[-.449380,0,.893341]);
});
