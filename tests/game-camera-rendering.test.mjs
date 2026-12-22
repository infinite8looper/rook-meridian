import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('launch camera hands off continuously in chase, cockpit, and turret views',()=>{
 for(const view of ['chase','cockpit','turret']){const run=game();run(`let port=world.find(e=>e.kind==='station');p.port=port.name;mode='station';flight.view='${view}';flight.turretYaw=1.4;flight.turretPitch=.25;flight.fov=1.19;stationTransition('launch',port,finishLaunch);approachFrame(flight.sequence.duration);let exitCamera=renderer.cam,nextCamera=chaseCam(0)`);
 assert.equal(run('mode'),'flight');assert.ok(run('dist(exitCamera.eye,nextCamera.eye)')<1e-8,view);assert.ok(run('exitCamera.basis.every((v,i)=>dist(v,nextCamera.basis[i])<1e-8)'),view);assert.equal(run('exitCamera.fov'),run('nextCamera.fov'));
 }
});

test('Canvas meshes respond continuously to small bank changes and nonuniform scale',()=>{
 const run=game();run(`let paths=[],current=[];let r=Object.create(SpaceRenderer.prototype);r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,1];r.canvas={width:800,height:600};r.ctx={beginPath(){current=[]},moveTo(...p){current.push(p)},lineTo(...p){current.push(p)},closePath(){},fill(){paths.push(current)}};let mesh={p:[-1,-1,0,1,-1,0,0,1,0],n:[0,0,-1,0,0,-1,0,0,-1],c:Array(9).fill(.7),e:[0,0,0]};let object={obj:{m:mesh},pos:[0,0,5],scale:[1,1,1],basis:V.basis(),mode:0};r.drawCanvasMesh(object);let initial=JSON.stringify(paths);paths=[];object.basis=V.basis(0,0,.001);r.drawCanvasMesh(object);let banked=JSON.stringify(paths);paths=[];object.basis=V.basis();object.scale=[2,1,1];r.drawCanvasMesh(object);`);
 assert.notEqual(run('initial'),run('banked'));assert.equal(run('paths[0][0][0]'),240);assert.equal(run('paths[0][1][0]'),560);
});
test('Canvas keeps the visible curved plate when its first lighting normal crosses the horizon',()=>{
 const run=game();
 run(`const r=Object.create(SpaceRenderer.prototype);let fills=0;
 r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,.625];r.canvas={width:800,height:600};
 r.ctx={beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){fills++}};
 const m={p:[-1,-1,0,0,1,0,1,-1,0],n:[.7,0,.7,0,0,-1,0,0,-1],c:Array(9).fill(.7),e:[0,0,0]};
 const o={obj:{m},pos:[0,0,5],scale:[1,.8,1.2],basis:V.basis(),mode:0};
 const planes=canvasFacingNormals(m);r.drawCanvasMesh(o);const visible=fills;
 o.basis=V.basis(Math.PI);r.drawCanvasMesh(o);const reverse=fills-visible;`);
 assert.equal(run('visible'),1);assert.equal(run('reverse'),0);
 assert.ok(run('planes===canvasFacingNormals(m)&&m.n[2]===.7'));
});
test('Canvas keeps nearby panel textures visible in nebulae and applies the local fog over them',()=>{
 const run=game();
 const result=run(`(()=>{
  const r=Object.create(SpaceRenderer.prototype),layers=[],pattern={setTransform(){}};
  r.cam=lookAt([0,0,-5],[0,0,0]);r.lens=[1,1];r.canvas={width:800,height:600};
  r.ctx={beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){layers.push(this.fillStyle)}};
  r.canvasMappedMaterial=()=>({image:{width:16,height:16},pattern,samples:new Uint8Array(64*64*4).fill(160)});
  const m={p:[-1,-1,0,0,1,0,1,-1,0],n:[0,0,-1,0,0,-1,0,0,-1],c:Array(9).fill(.7),e:[0,0,0],uv:[0,0,.5,1,1,0],surfaceAtlas:'panel'};
  const obj={obj:{m,radius:1.5},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0};
  r.fog={color:'#7766aa',density:.06};r.drawCanvasMesh(obj);
  const patternAt=layers.indexOf(pattern),haze=layers.at(-1);
  layers.length=0;r.fog=null;r.drawCanvasMesh(obj);
  return {mapped:patternAt>=0,haze,clear:layers.includes(pattern)&&!String(layers.at(-1)).startsWith('rgba(119,102,170,')};
 })()`);
 assert.equal(result.mapped,true);assert.match(result.haze,/^rgba\(119,102,170,/);assert.equal(result.clear,true);
});
test('Canvas draws both faces and the bore of the planetary landing ring from either side',()=>{
 const run=game();run(`let paths=[],current=[];let r=Object.create(SpaceRenderer.prototype);r.lens=[1,.625];r.canvas={width:1440,height:900};
 r.ctx={beginPath(){current=[]},moveTo(...p){current.push(p)},lineTo(...p){current.push(p)},closePath(){},fill(){paths.push(current)}};
 const ring=Landmarks.landingRing(),object={obj:{m:ring,radius:44},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:9,color:'#ffffff'};
 const covered=q=>{const c=r.cam.basis.map(axis=>V.dot(V.sub(q,r.cam.eye),axis)),x=720+720*c[0]/c[2],y=450-720*c[1]/c[2];
  return paths.some(path=>{let sign=0;return path.every((a,i)=>{const b=path[(i+1)%path.length],side=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(side)<1e-9)return true;if(!sign)sign=Math.sign(side);return Math.sign(side)===sign})})};
 const view=eye=>{paths=[];r.cam=lookAt(eye,[0,0,0]);r.drawCanvasMesh(object)};
 let annulus=[],bore=[];
 for(const side of [-1,1]){
  view([0,0,250*side]);let seen=0;
  for(let k=0;k<48;k++){const a=(k+.5)*2*Math.PI/48;if(covered([Math.cos(a)*32,Math.sin(a)*32,6*side]))seen++}
  annulus.push(seen);
  // Look through the opening at the far wall of the bore, between two clamps.
  const a=3.5*2*Math.PI/48,u=[Math.cos(a),Math.sin(a),0];view(V.add(V.mul(u,-150),[0,0,200*side]));bore.push(covered(V.mul(u,30)));
 }`);
 assert.equal(run('annulus.join()'),'48,48');assert.equal(run('bore.join()'),'true,true');
});
// Shared by the winding tests below. The Canvas painter fills far to near, so
// the last polygon over a pixel is the plate a pilot actually sees there.
const canvasPlateProbe=`let paths=[],current=[];let r=Object.create(SpaceRenderer.prototype);r.lens=[1,.625];r.canvas={width:1440,height:900};
 r.ctx={beginPath(){current=[]},moveTo(...p){current.push(p)},lineTo(...p){current.push(p)},closePath(){},fill(){paths.push(current)}};
 const screen=q=>{const c=r.cam.basis.map(axis=>V.dot(V.sub(q,r.cam.eye),axis));return [720+720*c[0]/c[2],450-720*c[1]/c[2]]};
 const holds=(path,[x,y])=>{let sign=0;return path.every((a,i)=>{const b=path[(i+1)%path.length],side=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(side)<1e-9)return true;if(!sign)sign=Math.sign(side);return Math.sign(side)===sign})};
 const top=q=>{const at=screen(q);return paths.findLast(path=>holds(path,at))};
 const shows=(q,plate)=>{const path=top(q),corners=plate.map(screen);return !!path&&path.every(v=>corners.some(c=>Math.hypot(c[0]-v[0],c[1]-v[1])<1e-6))};
 const view=(object,eye,target=[0,0,0])=>{paths=[];r.cam=lookAt(eye,target);r.drawCanvasMesh(object)};`;
test('Canvas draws the carrier hangar skin, lip, deck and end wall on the side a pilot sees',()=>{
 const run=game();run(canvasPlateProbe+`
 const hangar={obj:{m:Landmarks.carrierHangar(),radius:45},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:9,color:'#ffffff'};
 const hull=(w,h,z)=>[[-w+3,-h,z],[w-3,-h,z],[w,-h+2,z],[w,h-2,z],[w-3,h,z],[-w+3,h,z],[-w,h-2,z],[-w,-h+2,z]];
 const rim=hull(18,8,0),outer=hull(20,10,-1),endWall=hull(17,8,-34),inboard=hull(19,9,-35),keel=(a,b)=>[a[0],a[1],b[1],b[0]];
 let seen=[];
 view(hangar,[30,-120,10],[0,0,-17]);seen.push(shows([0,-9.5,-18],keel(outer,inboard)));
 view(hangar,[0,30,150],[0,0,-17]);seen.push(shows([0,-9,-.5],keel(rim,outer)),shows([0,-8,-10],keel(endWall,rim)),shows([2,0,-34],endWall));
 view(hangar,[0,20,-200],[0,0,-17]);seen.push(shows([0,0,-35],inboard));`);
 assert.equal(run('seen.join()'),'true,true,true,true,true');
});
test('Canvas draws the lower pole plate of a Frostline mine from beneath',()=>{
 const run=game();run(canvasPlateProbe+`
 let seen=[];
 for(const [detailed,pole] of [[false,-.85],[true,-.88]]){
  const mine={obj:{m:Landmarks.frostlineMine(detailed),radius:1.8},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:17,color:'#ffffff'};
  view(mine,[.4,-5,.3]);seen.push(!!top([0,pole*.86,0]));
  view(mine,[.4,5,.3]);seen.push(!!top([0,-pole*.86,0]));
 }`);
 assert.equal(run('seen.join()'),'true,true,true,true');
});
test('Canvas draws the research berth lining through its open mouth and its sheath from outside',()=>{
 const run=game();run(canvasPlateProbe+`
 const lab={obj:{m:Landmarks.researchLab(false),radius:1.8},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'};
 const mouth=[[-.36,-.19,1.16],[-.36,.22,1.16],[.36,.22,1.16],[.36,-.19,1.16]],endWall=mouth.map(([x,y])=>[x*.88,y*.91,.48]);
 const room=mouth.map(([x,y,z])=>[x*.985,y*.985,z]),end=endWall.map(([x,y])=>[x*.985,y*.985,.485]);
 const wall=i=>[room[i],room[(i+1)%4],end[(i+1)%4],end[i]],between=(a,b,t)=>V.add(V.mul(a,1-t),V.mul(b,t));
 let seen=[];
 // Look across the bay at each wall in turn, between its ribs and lamps.
 for(const [i,eye] of [[0,[1.2,0,4]],[1,[0,-.8,4]],[2,[-1.2,0,4]],[3,[0,.8,4]]]){
  const plate=wall(i);view(lab,eye,[0,0,.8]);seen.push(shows(between(between(plate[0],plate[3],.43),between(plate[1],plate[2],.43),i%2?.25:.5),plate));
 }
 // The pressure panel now covers the old centre sample. Check both its
 // visible face and the exposed backing plate above the gallery roof.
 view(lab,[0,0,4],[0,0,.8]);
 const panel=[[.006,-.003],[.098,-.003],[.098,.051],[.006,.051]].map(([x,y])=>[x,y,.498]);
 seen.push(shows([.055,.02,.498],panel),shows([.055,.18,.485],end));
 // The notebook turns this mesh without its rock: the sheath still closes it from behind.
 view(lab,[0,0,-4],[0,0,.8]);seen.push(shows([0,0,.48],endWall));view(lab,[-4,0,.8],[0,0,.8]);seen.push(shows([-.34,0,.82],[mouth[0],mouth[1],endWall[1],endWall[0]]));`);
 assert.equal(run('seen.join()'),'true,true,true,true,true,true,true,true');
});
test('Canvas paints the meshes of one body as a single far-to-near list, so a wing hides the gun beneath it',()=>{
 const run=game();run(canvasPlateProbe+`
 r.gl=null;r.particles=[];r.rays=[];r.cam=lookAt([0,0,0],[0,0,1]);
 const flatPlate=(corners,z)=>{const [a,b,c,d]=corners.map(([x,y])=>[x,y,z]);return {p:[a,b,c,a,c,d].flat(),n:Array(6).fill([0,0,-1]).flat(),c:Array(18).fill(.7),e:[0,0]}};
 // The wing's mesh is centred ten metres beyond its plate; the gun's centre is nearer the camera than that, yet the gun lies behind the plate.
 const wingOutline=[[-4,-1],[-4,1],[4,1],[4,-1]],gunOutline=[[2,-.4],[2,.4],[3,.4],[3,-.4]];
 const wingMesh={m:flatPlate(wingOutline,-10),radius:11},gunMesh={m:flatPlate(gunOutline.map(([x,y])=>[x-2.5,y]),0),radius:1};
 const paintPair=(hullOwner,gunOwner)=>{paths=[];r.faces=[[wingMesh,[0,0,20],hullOwner],[gunMesh,[2.5,0,10.5],gunOwner]].map(([obj,pos,owner])=>({obj,owner,proj:r.project(pos),pos,scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'}));r.finish()};
 const oneBody={},secondBody={},wingSeen=wingOutline.map(([x,y])=>[x,y,10]),gunSeen=gunOutline.map(([x,y])=>[x,y,10.5]);
 paintPair(oneBody,oneBody);const sameBody=[paths.length,shows([2.5,0,10],wingSeen)];
 // Two separate bodies keep the order of their centres.
 paintPair(oneBody,secondBody);const twoBodies=[paths.length,shows([2.5,0,10.5],gunSeen)];`);
 assert.equal(run('sameBody.join()'),'4,true');assert.equal(run('twoBodies.join()'),'4,true');
});
test('Canvas painter orders triangles exactly as a stable far-to-near comparison sort',()=>{
 const run=game();run(`let seed=7,mismatch=[];const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const count of [0,1,2,24,25,300,5000]){
  for(const spread of [1e-9,.5,4000]){
   growCanvasFaces(count);
   // Repeated depths test that equal triangles keep their mesh order.
   for(let i=0;i<count;i++)canvasFaces.depth[i]=.21+spread*Math.floor(random()*Math.max(2,count/3))/Math.max(2,count/3)+(i%7?0:random()*spread);
   const expected=Array.from({length:count},(_,i)=>i).sort((a,b)=>canvasFaces.depth[b]-canvasFaces.depth[a]);
   const order=sortCanvasFaces(count,true);
   if(expected.some((v,i)=>order[i]!==v))mismatch.push(count+'/'+spread);
  }
 }
 // A depth that is not positive falls back to the comparison sort itself.
 growCanvasFaces(40);for(let i=0;i<40;i++)canvasFaces.depth[i]=(i*7%11)-5;
 const signed=Array.from({length:40},(_,i)=>i).sort((a,b)=>canvasFaces.depth[b]-canvasFaces.depth[a]),fallback=sortCanvasFaces(40,false);
 if(signed.some((v,i)=>fallback[i]!==v))mismatch.push('signed');`);
 assert.equal(run('mismatch.join()'),'');
});
test('Canvas draws each Veil rotor blade from above and from beneath',()=>{
 const run=game();run(canvasPlateProbe+`
 const rotor={obj:{m:Landmarks.veilRotor(),radius:8},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'};
 const radial=(a,r,y,t=0)=>[Math.cos(a)*r-Math.sin(a)*t,y,Math.sin(a)*r+Math.cos(a)*t];
 let seen=[];
 for(const eye of [[0,30,.5],[0,-30,.5]]){
  view(rotor,eye);
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5,blade=[radial(a,1,0),radial(a+.12,7.4,.55),radial(a+.36,7.3,-.4),radial(a+.40,1,-.25)];
   seen.push(shows(V.mul(V.add(blade[0],V.add(blade[1],blade[2])),1/3),blade));
  }
 }`);
 assert.equal(run('seen.every(Boolean)'),true);assert.equal(run('seen.length'),20);
});
test('Canvas draws the floor of the Bellwether ore skip from beneath and its inner lip from above',()=>{
 const run=game();run(canvasPlateProbe+`
 const skip={obj:{m:Landmarks.bellOreSkip(),radius:.3},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'};
 const frame=(w,h,y)=>[[-w,y,-h],[w,y,-h],[w,y,h],[-w,y,h]],floor=frame(.08,.070,-.12),rim=frame(.115,.092,-.016),ore=frame(.09,.072,-.033);
 let seen=[];
 view(skip,[.3,-1.5,.2],[0,-.1,0]);seen.push(shows([.02,-.12,.03],floor),shows([-.05,-.12,-.04],floor));
 // Between the ore and each wall a pilot looks down on the lip, not through the hopper.
 view(skip,[-.07,1.5,.3],[0,-.03,0]);seen.push(shows([-.07,-.0245,.082],[rim[2],rim[3],ore[3],ore[2]]));
 view(skip,[-.07,1.5,-.3],[0,-.03,0]);seen.push(shows([-.07,-.0245,-.082],[rim[0],rim[1],ore[1],ore[0]]));`);
 assert.equal(run('seen.join()'),'true,true,true,true');
});
test('Canvas culls the research rock by the plates themselves, not by their smoothed normals',()=>{
 const run=game();run(canvasPlateProbe+`
 const m=Landmarks.researchLab(true),rock={obj:{m,radius:1.8},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:3,color:'#ffffff'};
 let painted=[],facing=[];
 for(const eye of [[9,2,3],[-7,5,-6],[1,-9,2],[2,3,-10],[-3,8,5],[6,-4,-7]]){
  view(rock,eye);painted.push(paths.length);
  let front=0;
  for(let i=0;i<m.p.length;i+=9){
   const a=m.p.slice(i,i+3),normal=V.cross(V.sub(m.p.slice(i+3,i+6),a),V.sub(m.p.slice(i+6,i+9),a));
   if(V.dot(normal,V.sub(eye,a))>=0)front++;
  }
  facing.push(front);
 }`);
 assert.equal(run('painted.join()'),run('facing.join()'));assert.ok(run('painted.every(count=>count>250)'));
});
test('Canvas draws both faces of a torn Alborada plate',()=>{
 const run=game();run(canvasPlateProbe+`
 let seen=[];
 for(const seed of [1,16]){
  const m=Landmarks.alboradaScrap(seed),plate={obj:{m,radius:1.4},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'};
  // The first quad is the upper skin and the second the oxidised underside.
  const corner=(triangle,k)=>m.p.slice(triangle*9+k*3,triangle*9+k*3+3),face=triangle=>[0,1,2].map(k=>corner(triangle,k));
  const middle=triangle=>V.mul(V.add(corner(triangle,0),V.add(corner(triangle,1),corner(triangle,2))),1/3);
  for(const triangle of [0,1]){const at=middle(triangle);view(plate,V.add(at,[.05,6,.05]),at);seen.push(shows(at,face(triangle)))}
  for(const triangle of [2,3]){const at=middle(triangle);view(plate,V.add(at,[.05,-6,.05]),at);seen.push(shows(at,face(triangle)))}
 }`);
 assert.equal(run('seen.every(Boolean)'),true);assert.equal(run('seen.length'),8);
});
test('Canvas draws the undersides of the upper Silt Sound shale ledges',()=>{
 const run=game();run(canvasPlateProbe+`
 let ledges=0,shown=0,inward=0;
 for(const seed of [3,11,20]){
  const m=Landmarks.siltShale(seed),shale={obj:{m,radius:1.5},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'};
  // After the 34-triangle base each of the fifteen beds is 72 riser triangles and then 72 ledge triangles.
  for(let bed=9;bed<=15;bed++)for(let k=0;k<72;k++){
   const i=9*(34+(bed-1)*144+72+k),a=m.p.slice(i,i+3),b=m.p.slice(i+3,i+6),c=m.p.slice(i+6,i+9),normal=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
   const at=V.mul(V.add(a,V.add(b,c)),1/3);
   ledges++;if(normal[1]>0||m.n[i+1]>0)inward++;
   if(ledges%9)continue;
   const out=V.unit([at[0],0,at[2]]);view(shale,V.add(at,V.add(V.mul(out,5),[0,-2.2,0])),at);
   if(shows(at,[a,b,c]))shown++;
  }
 }`);
 assert.equal(run('ledges'),1512);assert.equal(run('inward'),0);// Lower beds hide some ledges from a viewpoint beside and beneath them.
 assert.ok(run('shown')>=run('Math.floor(ledges/9)')*.8,'ledge undersides painted: '+run('shown'));
});
test('Canvas draws the Bellwether receiving shaft lining through its portal and its sheath from outside',()=>{
 const run=game();run(canvasPlateProbe+`
 const works={obj:{m:Landmarks.bellOreWorks(),radius:1.9},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'};
 const frame=z=>[[-.36,-.19,z],[.36,-.19,z],[.36,.19,z],[-.36,.19,z]],mouth=frame(1.16),endWall=frame(.48);
 const room=mouth.map(([x,y,z])=>[x*.985,y*.985,z]),end=endWall.map(([x,y])=>[x*.985,y*.985,.485]);
 const wall=i=>[room[i],room[(i+1)%4],end[(i+1)%4],end[i]];
 let seen=[];
 // Look across the shaft at its floor and roof, then straight at the receiving wall.
 view(works,[0,.9,4],[0,0,.8]);seen.push(shows([.12,-.19*.985,.62],wall(0)));
 view(works,[0,-.9,4],[0,0,.8]);seen.push(shows([.12,.19*.985,.8],wall(2)));
 // Test the exposed strip above the new seven steel panels, then a panel face.
 view(works,[0,0,4],[0,0,.8]);seen.push(shows([.12,.166,.485],end));
 seen.push(shows([.09,.11,.515],[[.05,.085,.515],[.13,.085,.515],[.13,.139,.515],[.05,.139,.515]]));
 // The notebook turns this mesh without its rock: the sheath still closes it.
 view(works,[0,0,-4],[0,0,.8]);seen.push(shows([0,0,.48],endWall));view(works,[0,4,.8],[0,0,.8]);seen.push(shows([0,.19,.82],[mouth[2],mouth[3],endWall[3],endWall[2]]));`);
 assert.equal(run('seen.join()'),'true,true,true,true,true,true');
});
test('Canvas draws the torn side plates of a Veil hull fragment from outside and from within',()=>{
 const run=game();run(canvasPlateProbe+`
 let seen=[];
 for(const [part,width,height,end] of [['flag bow',24,13,82],['cruiser stern',15,9,55]]){
  const hull={obj:{m:Landmarks.veilFragment(part),radius:end},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'};
  for(const side of [-1,1]){
   const lower=[side*width,-height*.7,-end*.48],upper=[side*width,height*.59,-end*.46],corner=[side*width*.75,height*.65,-end*.28],rag=[side*width*.81,-height*.37,-end*.49];
   const plate=[lower,upper,corner,rag],at=V.mul(V.add(lower,V.add(upper,corner)),1/3);
   // A box girder stands outside the starboard plate, so that one is checked from within only.
   for(const from of side<0?[side*90,0]:[0]){view(hull,[from,at[1],at[2]],at);seen.push(shows(at,plate))}
  }
 }`);
 assert.equal(run('seen.join()'),'true,true,true,true,true,true');
});
test('Canvas draws the walls of the Gloaming berth mouth and the prison transport nozzles from outside',()=>{
 const run=game();run(canvasPlateProbe+`
 let seen=[];
 // The berth mouth is the last band of the shell before its end cap: 72 plates, then a 70-triangle cap.
 const m=Landmarks.gloamingShell(true),shelf={obj:{m,radius:260},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'};
 const count=m.p.length/9,first=count-70-144,corner=(triangle,k)=>m.p.slice(triangle*9+k*3,triangle*9+k*3+3);
 for(const plate of [0,9,18,27,36,45,54,63]){
  const triangle=first+plate*2,face=[0,1,2].map(k=>corner(triangle,k)),at=V.mul(V.add(face[0],V.add(face[1],face[2])),1/3);
  view(shelf,[-at[0]*1.5,-at[1]*1.5,-420],at);seen.push(shows(at,face));
 }
 const transport={obj:{m:Landmarks.prisonTransport(),radius:6},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'};
 for(const side of [-1,1]){
  const nozzle=(z,r)=>Array.from({length:24},(_,i)=>[side*.62+r*Math.cos(2*Math.PI*i/24),-.08+r*Math.sin(2*Math.PI*i/24),z]),lip=nozzle(-4.76,.326),throat=nozzle(-4.30,.17);
  for(const [i,eye] of [[14,[side*.62+.5,.22,-9]],[2,[side*.62-.5,-.38,-9]]]){
   const wall=[lip[i],lip[i+1],throat[i+1],throat[i]];view(transport,eye,[side*.62,-.08,-4.5]);
   seen.push(shows(V.mul(V.add(wall[0],V.add(wall[1],wall[2])),1/3),wall));
  }
  // The lip between the outer cone and the throat faces astern.
  const rim=nozzle(-4.76,.39);view(transport,[side*.62,-.08,-9],[side*.62,-.08,-4.5]);
  seen.push(shows(V.mul(V.add(rim[5],V.add(rim[6],lip[6])),1/3),[rim[5],rim[6],lip[6],lip[5]]));
 }`);
 assert.equal(run('seen.join()'),Array(14).fill('true').join());
});
test('Canvas mesh triangles crossing the near plane clip to finite polygons',()=>{
 const run=game();run(`let vertices=[],fills=0;let r=Object.create(SpaceRenderer.prototype);r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,1];r.canvas={width:800,height:600};r.ctx={beginPath(){},moveTo(...p){vertices.push(p)},lineTo(...p){vertices.push(p)},closePath(){},fill(){fills++}};let mesh={p:[-.1,-.1,.5,.1,-.1,.5,0,.1,-.3],n:[0,0,-1,0,0,-1,0,0,-1],c:Array(9).fill(.7),e:[0,0,0]};r.drawCanvasMesh({obj:{m:mesh},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0});`);
 assert.equal(run('fills'),1);assert.equal(run('vertices.length'),4);assert.equal(run('vertices.flat().every(Number.isFinite)'),true);
});

test('civilian routes charge cruise, brake at destinations, and choose a different next stop',()=>{
 const run=game();run(`world=[];let a=add('station','A',[0,0,3000],{r:50}),b=add('station','B',[1000,0,0],{r:50}),trader=add('traffic','Route trader',[0,0,0],{r:6,model:0,yaw:0,pitch:0,vel:[0,0,0]});trader.routeDestination=a.id;for(let i=0;i<599;i++)updateNpcRoute(trader,1/120)`);
 assert.equal(run('!!trader.cruise'),false);assert.ok(run('trader.cruiseCharge')>4.98);run('updateNpcRoute(trader,.02)');
 assert.equal(run('trader.cruise'),true);assert.ok(run('trader.pos[2]')>100);
 run('for(let i=0;i<120*50&&!trader.routeWait;i++)updateNpcRoute(trader,1/120)');assert.ok(run('trader.routeWait')>0);assert.equal(run('trader.cruise'),false);assert.ok(run('dist(trader.pos,a.pos)')>run('a.r'));
 run('for(let i=0;i<120*15&&trader.npcPort;i++)updateNpcRoute(trader,1/120);updateNpcRoute(trader,.01)');assert.equal(run('trader.routeDestination'),run('b.id'));
});
test('routed traffic obeys cruise disruption and avoids a solid obstruction',()=>{
 const run=game();run(`world=[];let a=add('station','A',[0,0,4000],{r:50}),b=add('station','B',[1000,0,0],{r:50}),trader=add('traffic','Route trader',[0,0,0],{r:6,model:0,yaw:0,pitch:0,vel:[0,0,565]});trader.routeDestination=a.id;trader.cruise=true;disruptNpcCruise(trader);for(let i=0;i<480;i++)updateLocalWorld(1/120)`);
 assert.equal(run('trader.cruise'),false);assert.equal(run('trader.cruiseCharge'),0);assert.ok(run('V.len(trader.vel)')<run('U.ships[trader.model].speed+1'));
 run(`trader.pos=[0,0,0];trader.vel=[0,0,0];trader.yaw=0;trader.cruiseDisabled=0;let rock=add('rock','Blocker',[0,0,150],{r:60});for(let i=0;i<480;i++)updateNpcRoute(trader,1/120)`);assert.ok(run('dist(trader.pos,rock.pos)')>run('rock.r+trader.r'));assert.ok(run('Math.abs(trader.pos[0])')>20);
});
test('scripted traffic is not reassigned to ambient destination routes',()=>{
 const run=game();run(`let scripted={kind:'traffic',mission:true,pos:[0,0,0]}`);assert.equal(run('updateNpcRoute(scripted,1)'),false);assert.equal(run('scripted.routeDestination'),undefined);
});

test('hailing peaceful routed traffic reports its actual destination',()=>{
 const run=game();run(`world=[];let port=add('station','Destination port',[0,0,1000],{r:50}),trader=add('traffic','Merchant',[0,0,20],{faction:'Zoners',r:6});trader.routeDestination=port.id;focusId=trader.id;hail()`);assert.equal(run('radio.line'),'En route to Destination port.');run('trader.routeWait=3;hail()');assert.equal(run('radio.line'),'Holding near Destination port.');
});


test('traffic chooses useful online lanes and excludes broken or already used pairs',()=>{
 const run=game();run(`world=[];let port=add('station','Destination',[0,0,5000],{r:50}),other=add('station','Origin',[0,0,-500],{r:50}),entry=add('lane','Entry',[0,0,100],{r:42}),exit=add('lane','Exit',[0,0,4500],{r:42});entry.mate=exit.id;exit.mate=entry.id;let trader=add('traffic','Trader',[0,0,0],{r:6,model:0,yaw:0,pitch:0,vel:[0,0,0]});trader.routeDestination=port.id;`);
 assert.equal(run('npcRouteLane(trader,port).id'),run('entry.id'));run('damageLane(entry,999)');assert.equal(run('npcRouteLane(trader,port)'),null);
 run('entry.disabledUntil=0;trader.routeLaneUsed=[entry.id,exit.id]');assert.equal(run('npcRouteLane(trader,port)'),null);
});
test('NPC lane transit starts in place, ends continuously and retains destination/cargo',()=>{
 const run=game();run(`world=[];let entry=add('lane','Entry',[0,0,0],{r:42}),exit=add('lane','Exit',[0,0,1200],{r:42});entry.mate=exit.id;exit.mate=entry.id;let trader=add('traffic','Trader',[10,0,-10],{r:6,model:0,yaw:.4,pitch:0,vel:[0,0,60],cargo:{'Food':3}});trader.routeDestination=123;let initial=trader.pos.slice();startNpcLane(trader,entry);updateNpcLane(trader,0);`);
 assert.ok(run('dist(initial,trader.pos)')<1e-9);assert.equal(run('trader.yaw'),.4);
 run('let travel=trader.npcLane;updateNpcLane(trader,travel.duration-.0001);let before=trader.pos.slice();updateNpcLane(trader,.0001)');assert.equal(run('trader.npcLane'),null);assert.ok(run('dist(before,trader.pos)')<.02);assert.equal(run('V.len(trader.vel)'),90);assert.equal(run('trader.routeDestination'),123);assert.equal(run('trader.cargo.Food'),3);
});
test('disrupting either lane end releases traveling NPCs at their current position',()=>{
 const run=game();run(`world=[];let entry=add('lane','Entry',[0,0,0],{r:42}),exit=add('lane','Exit',[0,0,2000],{r:42});entry.mate=exit.id;exit.mate=entry.id;let trader=add('traffic','Trader',[0,0,0],{r:6,model:0,yaw:0,vel:[0,0,30]});startNpcLane(trader,entry);updateNpcLane(trader,.8);let before=trader.pos.slice();damageLane(exit,999);updateNpcLane(trader,.1);`);
 assert.equal(run('trader.npcLane'),null);assert.ok(run('dist(before,trader.pos)')<1e-9);assert.equal(run('V.len(trader.vel)'),90);assert.equal(run('trader.dead'),undefined);
});
test('NPC lane movement continues while the player is in transit',()=>{
 const run=game();run(`let entry=world.find(e=>e.kind==='lane'),trader=world.find(e=>e.kind==='traffic');startNpcLane(trader,entry);transitStart(entry);let before=trader.pos.slice();updateFlight(.1)`);assert.ok(run('dist(before,trader.pos)')>0);
});
