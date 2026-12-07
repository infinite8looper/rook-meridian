import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the ship-mounted cloak emits three populations and Continue reproduces the same live particles',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,
  mission:{source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:1,plasmaDeck:'ventral'}});
  spawnLocal();enterFlight();const state=()=>lairState().plasmaWatch;
  const point=cellDrop(),cam={eye:V.add(point,[20,95,-480]),basis:V.basis()};
  const take=(webgl,depth=0)=>{
   const r={cam,gl:webgl,faces:[],fog:{density:depth,voidRadius:125},project:pos=>({x:.5,y:.5,z:pos[2]-cam.eye[2]})};
   drawMissionCarrierCloak(r);return webgl?r.holeCloudQuads||[]:r.faces;
  };
  const initial=take(false).length;state().foldAt=34;state().clock=36.75;
  const canopy=take(false),depth=take(false,.001),gpu=take(true);
  const disc=canopy.filter(q=>q.tile===19),short=canopy.filter(q=>q.hue.first===0x9898e7),mist=canopy.filter(q=>q.hue.first===0x004080);
  const stamp=a=>JSON.stringify(a.map(q=>[q.tile,q.pos,q.along,q.across,q.alpha]));
  const carrier=laneRoutePort(ferryName),early=ferryCloakPlane(carrier),bounds=contactTree(early.mesh);
  const rendered=stamp(canopy);save();startPilot('classic');const loaded=stamp(take(false));
  state().clock=38.5;const late=ferryCloakPlane(laneRoutePort(ferryName));
  state().clock=39.5;p.mission.ferryClear=true;world=world.filter(e=>!e.cellCarrier);
  const tail=take(true);state().clock=44;const extinguished=take(false).length;`);
 assert.ok(run('initial===0&&short.length>=102&&short.length<=105&&mist.length===164&&disc.length>=5&&disc.length<=8'));
 assert.ok(run('disc.every(q=>V.len(q.along)>78&&V.len(q.along)<82&&Math.abs(V.dot(q.along,q.across))<.001)'));
 assert.ok(run('canopy.length===gpu.length&&stamp(gpu)===rendered&&loaded===rendered'));
 assert.ok(run('depth.every((q,i)=>q.alpha>0&&q.alpha<canopy[i].alpha)'));
 assert.ok(run('early.cut===bounds.hi[2]&&Math.abs(late.cut-(bounds.hi[2]+bounds.lo[2])/2)<.001&&V.dot(late.axis,V.basis(carrier.yaw)[2])<-.999'));
 assert.ok(run('tail.length>0&&extinguished===0'));
});
