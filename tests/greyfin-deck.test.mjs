import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Greyfin seats both working guns on the outer deck without the old fixed guns protruding through the cradles',()=>{
 const {run}=game();
 run(`const hull=Models.ship(35),flag={pos:[0,0,0],yaw:0,scale:18,model:35,returnCruiser:1,capital:true};
 const cradle=Landmarks.cruiserCradle();
 const deckHeight=(x,z)=>1-meshContact(hull,[x,1,z],[0,-1,0])?.distance;
 const ledges=[0,1].flatMap(i=>{
  const {anchor,b}=defenseMount(flag,i);
  const [x,y,z]=b.map(v=>V.dot(v,anchor)/flag.scale);
  // The inboard half is sunk into the armored spine. Sample the exposed
  // half of each pedestal against the bottom of the actual gun mesh.
  return [-.048,0,.048].map(dz=>{
   const dx=Math.sign(x)*.12;
   const foot=meshContact(cradle,[dx/.27,-1,dz/.27],[0,1,0]);
   const top=deckHeight(x+dx,z+dz);
   return top-(y+.27*(foot?.distance-1));
  });
 });`);
 assert.ok(run('ledges.every(bite=>bite>0&&bite<.03)'),run('ledges.join()'));
});

test('Greyfin bridge has wraparound panes, two high aerials and supported running lamps within the recall mesh budget',()=>{
 const {run}=game();
 run(`const hull=Models.ship(35);
 const face=x=>meshContact(hull,[x,.636,0],[0,0,-1])?.distance;
 const height=x=>1.2-meshContact(hull,[x,1.2,-.722],[0,-1,0])?.distance;
 const lamps=hull.runningLights.filter(l=>l.pos[1]>.7);`);
 assert.ok(run('[-1,1].every(s=>face(s*.08)<face(s*.23)&&face(s*.23)<.61&&height(s*.134)>1)'));
 assert.ok(run('lamps.length===2&&lamps.every(l=>meshContact(hull,l.pos,[0,-1,0])?.distance<.02)'));
 // Each of the three cruisers participates in Canvas sorting. Preserve
 // the pre-refit per-ship triangle ceiling for the full detail pass.
 assert.ok(run('hull.p.length/9<=18896'));
});

test('Canvas keeps lit hull plating and the moving battery in the same depth buffer',()=>{
 const {run}=game();
 run(`const scene=Object.create(SpaceRenderer.prototype),calls=[];
 Object.assign(scene,{ctx:{},canvas:{width:960,height:540},cam:lookAt([0,0,-80],[0,0,0]),lens:[.74,.42],
  hullRaster:{width:960,height:540,drawSolid(r,hull,light,haze,extent,offset,parts){
   calls.push(parts.map(o=>[o.mode,o.lights.rays.length]));
  }}});
 const member=(m,mode)=>({obj:{m,radius:2.35},mode,lights:greyfinRelayLight(false).sample(),
  scale:[18,18,18],pos:[0,0,0],basis:V.basis(0,0)});
 // The material texture promotes the hull to mode 7 in SpaceRenderer.mesh.
 // Cradles and turret fittings retain mode 0, including under relay lights.
 const shipMember=member(Models.ship(35),7),cradle=member(Landmarks.cruiserCradle(),0);
 scene.drawCanvasBody([cradle,shipMember]);`);
 assert.equal(run('JSON.stringify(calls)'),'[[[0,2],[7,2]]]');
});

test('Canvas depth shading keeps the relay color channels and scales normals in each fitting’s frame',()=>{
 const {run}=game();
 run(`const samples=[],raster=Object.assign(Object.create(DeckRaster.prototype),{
  width:320,height:180,sx:160,sy:160,vertices:Array.from({length:3},()=>new Float64Array(9)),
  texture:()=>null,triangle(a,b,c,colors,at,levels,grain,floor,polished,opacity,wet,gloss,tone){
    samples.push([a[5]*tone[0],b[5]*tone[1],c[5]*tone[2]]);
  }});
 const part={mode:0,basis:V.basis(0,0),scale:[2,1,4],pos:[0,0,10],
  obj:{m:{p:[-1,-1,0,0,1,0,1,-1,0],n:[0,0,-1,0,0,-1,0,0,-1],c:Array(9).fill(1),e:[0,0,0]}},
  lights:{ambient:[.1,.1,.1],rays:[{axis:[0,0,-1],rgb:[.7,.4,.2]}]}};
 const view=lookAt([0,0,0],[0,0,1]);
 raster.mesh(part,view,[0,0,1]);
 part.basis=V.basis(Math.PI,0);raster.mesh(part,view,[0,0,-1]);`);
 assert.equal(run('JSON.stringify(samples.map(rgb=>rgb.map(v=>Math.round(10*v))))'),'[[8,5,3],[1,1,1]]');
});
