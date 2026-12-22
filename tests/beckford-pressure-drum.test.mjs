import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Beckford drum has six real collector saddles and two clear roof gun seats',()=>{
 const {run}=game();
 const contacts=run(`(()=>{
  const m=Landmarks.collectionStation(-1);
  const saddles=[0,1,2].flatMap(i=>{
   const a=.4+i*2*Math.PI/3,axis=[Math.cos(a),0,Math.sin(a)];
   return [.126,-.23].map(h=>{
    const start=V.add([0,h,0],V.mul(axis,.6));
    const hit=meshContact(m,start,V.mul(axis,-1),.25);
    return hit&&.6-hit.distance;
   });
  });
  const seats=[-1,1].flatMap(side=>Array.from({length:9},(_,j)=>{
   const a=j*Math.PI/4,r=j?.052:0;
   const p=[side*.18+r*Math.cos(a),.85,(side>0?.10:-.12)+r*Math.sin(a)];
   const hit=meshContact(m,p,[0,-1,0],.5);
   return hit&&.85-hit.distance;
  }));
  return {saddles,seats,triangles:m.p.length/9,depth:m.canvasDepth&&m.canvasAssembly&&m.canvasLitHull};
 })()`);
 for(const [i,radius] of contacts.saddles.entries()){
  const seat=i===5?.514:.462; // aft lower leg clears the access collar
  assert.ok(Math.abs(radius-seat)<1e-5,'arm root at '+radius);
 }
 for(const y of contacts.seats)assert.ok(Math.abs(y-.5)<1e-5,'gun socket at '+y);
 assert.ok(contacts.depth&&contacts.triangles<8000);
});

test('collector passage is continuous at the pressure drum and clear through the shutter stop',()=>{
 const {run}=game();
 const survey=run(`(()=>{
  const port={kind:'station',pos:[0,0,0],yaw:0,pitch:0,roll:0,collectorBerth:true,r:83};
  const berth=berthFrame(port),m=Landmarks.collectionStation(),scale=port.r*.82;
  const inward=V.mul(berth.axis,-1);
  return [0,8,13].flatMap(r=>[0,1,2,3,4,5,6,7].map(k=>{
    const start=mountToWorld([r*Math.cos(k*Math.PI/4),r*.52*Math.sin(k*Math.PI/4),0],berth.mouth,berth.basis,1);
    return orientedMeshContact(m,port.pos,V.basis(),scale,start,inward,120)?.distance;
  }));
 })()`);
 // The berth is a separate model. Its 61-unit access neck must actually
 // overlap the pressure drum, with the first obstruction behind the gallery.
 for(const d of survey)assert.ok(d>32*.82,'clear behind the rear wall at '+d);
 assert.ok(survey[0]<61*.82,'neck reaches the pressure collar');
});
