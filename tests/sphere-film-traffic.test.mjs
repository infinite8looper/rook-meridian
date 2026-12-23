import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const point=(a,b,tolerance=.01)=>b.forEach((v,i)=>assert.ok(Math.abs(a[i]-v)<tolerance,`${a[i]} versus ${v}`));
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);

test('the cast and each native path keep their actor slot and independent timing through a seek',()=>{
 const {run}=game({startFree:false});
 const keys=run('Object.keys(filmTrafficTracks)');
 assert.equal(keys.filter(k=>k.startsWith('fighter')).length,12);
 assert.equal(keys.filter(k=>k.startsWith('far')).length,8);
 assert.equal(keys.length,23);
 run("var roster={innerFlight:{transferShips:[{role:'innerRaider7'},{role:'innerRaider2'}]}}");
 const pose=(name,t)=>run(`sphereFilmTrafficPose('${name}',${t},roster)`);
 assert.equal(pose('fighter5',38.5619),null);
 const birth=pose('fighter5',38.562),cam=t=>run(`sphereFilmEntityPose('Cam_6a',${t})`);
 const local=[47.566982,16.641666,21.460083],basis=[[-.895967,.312734,.315342],[.215325,.926888,-.307430],[-.388431,-.207546,-.897801]];
 const bind=cam(36.590),now=cam(38.562);
 const world=local.map((_,i)=>dot(local,basis.map(row=>row[i])));
 const relative=bind.nativeBasis.map(row=>dot(row,world));
 point(birth.pos,now.pos.map((x,i)=>x+dot(relative,now.nativeBasis.map(row=>row[i]))));
 point(pose('fighter5',48.561).pos,pose('fighter5',46.563).pos);
 assert.equal(pose('fighter5',48.562),null);
 assert.equal(pose('fighter5',38.562).role,'innerRaider7');assert.equal(pose('fighter7',42.992).role,'innerRaider2');
 assert.equal(pose('fighter3',49).role,null);assert.equal(pose('far4',49).role,null);
 assert.equal(pose('battleship',42.6249),null);point(pose('battleship',42.625).pos,[0,-5768.727,0]);
 point(pose('battleship',53.4371).pos,pose('battleship',60.1249).pos);assert.equal(pose('battleship',60.125),null);
 point(pose('special',48.687).pos,pose('specialBurst',48.687).pos);
 const ship=pose('special',54.277),flash=pose('specialBurst',54.277);
 assert.ok(Math.hypot(...ship.pos.map((x,i)=>x-flash.pos[i]))>1000);
 point(pose('special',83).pos,pose('special',57).pos);
 point(pose('special',54.277).pos,ship.pos);
});

test('the three backdrop markers and explosions redraw without changing a single surviving ship or gameplay receipt',()=>{
 const {run}=game({startFree:false});
 run(`var renderCalls=[],recorded={cam:{eye:[0,0,-200000],basis:[[1,0,0],[0,1,0],[0,0,1]]},
  mesh:(key,make,pos)=>renderCalls.push([key,pos]),beam:(a,b)=>renderCalls.push(['beam',a,b]),glow:(at)=>renderCalls.push(['glow',at])};
  var cast={innerFlight:{transferShips:[{role:'x',start:33,origin:[1,2,3]}],transferred:[]},kills:2};
  var draw=t=>{renderCalls=[];drawSphereFilmTraffic(recorded,t,cast);return JSON.stringify(renderCalls)};
  var serialized=JSON.stringify(cast)`);
 const draw=t=>JSON.parse(run(`draw(${t})`)),count=(calls,key)=>calls.filter(a=>a[0]===key).length;
 const opening=draw(0),center=draw(36.812),end=draw(79.166);
 for(const shot of [opening,center,end]){
  const pieces=size=>shot.map(([key])=>key).filter(key=>key.startsWith('City film '+size+'/'));
  for(const [size,number] of [[10,13],[30,11],[60,28]]){
   const ids=pieces(size);assert.equal(ids.length,number);assert.equal(new Set(ids).size,number);
  }
 }
 assert.notDeepEqual(opening[0],center[0]);assert.notDeepEqual(center[0],end[0]);
 assert.equal(count(draw(42.625),'beam'),1);
 const before=draw(48.1869),after=draw(48.188);
 assert.equal(count(after,'glow')-count(before,'glow'),8);
 const mid=draw(50.971);assert.ok(count(mid,'City film fighter')>=7);assert.ok(count(mid,'City film far')>=3);
 assert.equal(count(mid,'City film battleship'),1);
 assert.deepEqual(draw(50.971),mid);assert.equal(run('JSON.stringify(cast)===serialized'),true);
});

test('the mantle cluster keeps distinct fault profiles inside the same shot bounds on a replay',()=>{
 const {run}=game({startFree:false});
 run(`const fits=filmTrafficDebris.map(([kind],i)=>sphereTrafficMeshFit(kind,i))`);
 assert.ok(run('new Set(fits.map(f=>f.build().p[0])).size===fits.length'));
 assert.ok(run(`fits.every(({build,scale,offset},i)=>{
  const [kind]=filmTrafficDebris[i],bounds=filmTrafficBounds[kind],mesh=build();
  const {plane,depth}=mesh.rockStrata;
  return mesh===sphereTrafficMeshFit(kind,i).build()&&mesh.n.length===mesh.p.length&&
   mesh.p.every((value,j)=>{
    const k=j%3,v=value*scale[k]+offset[k];
    if(!k&&(Math.abs(Math.hypot(...mesh.n.slice(j,j+3))-1)>1e-6||
       V.dot(plane,mesh.p.slice(j,j+3))>=depth))return false;
    return v>=bounds[k][0]-.00001&&v<=bounds[k][1]+.00001;
   });
 })`));
});

test('Kade and Otto clear the tumbling fragments at the closest passes',()=>{
 const {run}=game({startFree:false});
 run(`function clearance(role,slot,t){
  const model=Models.shipIndex(sortieOfficers.find(row=>row[0]===role)[3]);
  const hull=sphereFilmHullPose(model,role==='otto'?'Valkyrie':'Anubis',sphereFilmShipPose(role,t),pilotHullScale);
  const rock=sphereDebrisPose(slot,t),fit=sphereTrafficMeshFit(filmTrafficDebris[slot][0],slot);
  const center=mountToWorld(fit.offset,rock.pos,rock.basis,1);
  // A positive gap on one axis proves the complete meshes are disjoint.
  // Kade passes underneath. Otto clears the flank along the line of centers.
  const axis=role==='kade'?[0,1,0]:V.unit(V.sub(center,hull.pos));
  function reach(points,basis,scale,sign){
   const [x,y,z]=basis.map((v,i)=>sign*scale[i]*V.dot(axis,v));
   let far=-Infinity;
   for(let i=0;i<points.length;i+=3)far=Math.max(far,x*points[i]+y*points[i+1]+z*points[i+2]);
   return far;
  }
  return V.dot(axis,V.sub(center,hull.pos))-reach(shipMesh(model).p,hull.basis,Array(3).fill(hull.scale),1)
   -reach(fit.build().p,rock.basis,fit.scale,-1);
 }`);
 for(const [role,slot,t] of [['otto',15,6.275],['kade',16,36.812],['kade',37,61.72],
  ['kade',37,61.891],['otto',37,80.69],['otto',37,80.883]]){
  const gap=run(`clearance('${role}',${slot},${t})`);
  assert.ok(gap>1,`${role} vs fragment ${slot} at ${t}s has only ${gap} m of clearance`);
 }
});

test('the Hearth trolley carries a separate blanket mesh without enabling the fault shader',()=>{
 const {run}=game({startFree:false});
 assert.ok(run(`(()=>{
  const cart=Landmarks.hearthStretcher();
  return cart.bedding.p.length>0&&!cart.rockStrata&&!cart.bedding.rockStrata;
 })()`));
});

test('model fits preserve the original rotation pivots and the camera admits only intersecting traffic volumes',()=>{
 const {run}=game({startFree:false});
 for(const [kind,depth] of [['fighter',17.223825],['far',18.098774],['battleship',1254.145935]]){
  const [minimum,maximum]=run(`(()=>{const fit=sphereTrafficMeshFit('${kind}'),p=fit.build().p;
   let lo=Infinity,hi=-Infinity;for(let i=2;i<p.length;i+=3){const z=p[i]*fit.scale[2]+fit.offset[2];lo=Math.min(z,lo);hi=Math.max(z,hi)}return [lo,hi]})()`);
  assert.ok(minimum<0&&maximum>0);assert.ok(Math.abs(maximum-minimum-depth)<.0001);
 }
 run('var viewing={cam:{eye:[0,0,0],basis:[[1,0,0],[0,1,0],[0,0,1]],near:100,far:300},lens:[1,.5]}');
 const visible=(x,y,z,r)=>run(`sphereTrafficInView(viewing,[${x},${y},${z}],${r})`);
 assert.equal(visible(0,0,90,10),true);assert.equal(visible(0,0,89.99,10),false);
 assert.equal(visible(0,0,310,10),true);assert.equal(visible(0,0,310.01,10),false);
 assert.equal(visible(210,0,200,10),true);assert.equal(visible(215,0,200,10),false);
 assert.equal(visible(0,110,200,10),true);assert.equal(visible(0,112,200,10),false);
});


test('the first city survivor starts, saves and crosses with fighter five before its decorative tail clears',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();updateFlight(.05);
  hurt(expeditionShip('crystal0'),1e6);hurt(expeditionShip('crystal2'),1e6);
  expeditionState().innerFlight.heard.push('innerSecond');updateFlight(.05);
  const film=()=>activeSphereFilm(),first=film().innerFlight.transferShips[0].role;
  const sample=()=>sphereFilmTrafficPose('fighter5',film().age,film());
  const go=t=>updateFlight(t-film().age);
  go(38.561);`);
 assert.equal(run('sample()'),null);
 run('go(38.563)');
 assert.equal(run('sample().role===first&&!!expeditionShip(first)'),true);
 run(`go(44.125);var expected=JSON.stringify([sample(),expeditionShip(first).pos,film().innerFlight.transferShips]);save();startPilot('classic')`);
 assert.equal(run('expected===JSON.stringify([sample(),expeditionShip(first).pos,film().innerFlight.transferShips])'),true);
 run('go(46.563)');
 assert.equal(run('sample().role===null&&!expeditionShip(first)&&film().lost.filter(role=>role===first).length===1'),true);
 run("save();startPilot('classic')");
 assert.equal(run('sample().role===null&&!expeditionShip(first)&&film().lost.filter(role=>role===first).length===1'),true);
});

test('the three claws and the capital stern carry recessed throats clear of the hull',()=>{
 const {run}=game({startFree:false});
 run(`const source=shipMesh(38),before=JSON.stringify([source.p.length,source.exhaust])`);
 for(const kind of ['fighter','far','battleship']){
  const rows=run(`(()=>{
   const fit=sphereTrafficMeshFit('${kind}'),body=fit.build();
   return fit.vents.map(({pos,radius},i)=>{
    const {x,y,z,r}=body.exhaust[i];
    const at=pos.map((v,k)=>(v-fit.offset[k])/fit.scale[k]);
    const rear=meshContact(body,at,[0,0,-1]);
    const core=meshContact(body,at,[0,0,1]),lip=meshContact(body,[x+1.08*r,y,z-r],[0,0,1],2*r);
    return {error:dist([x,y,z],at),clear:!rear,throat:core?.distance/r,lip:lip?.distance/r,radius};
   });
  })()`);
  assert.equal(rows.length,kind==='battleship'?1:3);
  for(const row of rows)assert.ok(row.clear&&row.error<1e-6&&row.radius>0&&
   Math.abs(row.lip-1)<1e-6&&Math.abs(row.throat-.4)<1e-6,JSON.stringify(row));
 }
 assert.ok(run('JSON.stringify([source.p.length,source.exhaust])===before'));
});

test('traffic exhaust follows the fitted rotating sockets, changes over time and repeats after seeking',()=>{
 const {run}=game({startFree:false});
 run(`function burn(key,t,canvas=false){
  const pose=sphereFilmTrafficPose(key,t,null,new Map()),fit=sphereTrafficMeshFit(pose.kind);
  const {pos,basis}=pose,aft=V.mul(basis[2],-1);
  const cam=lookAt(V.add(pos,V.mul(aft,fit.radius*2.5)),pos);
  const r={cam,lens:[1,.65],canvas:{height:1080},gl:!canvas,jets:[],faces:[],glow(){},
   project(point){return {x:.5,y:.5,z:V.dot(V.sub(point,cam.eye),cam.basis[2])}}};
  drawSphereTrafficExhaust(r,pose,t);
  const jets=canvas?r.faces.map(x=>x.jet):r.jets;
  return jets.map((jet,i)=>{
   const vent=fit.vents[i],packets=[];
   visitDrivePackets(jet,(at,dir,w,h,rgb,alpha)=>{if(alpha>0)packets.push(at)});
   return {error:dist(jet.origin,mountToWorld(vent.pos,pos,basis,1)),radius:jet.radius-vent.radius,
    aft:V.dot(jet.axis,aft),length:jet.length,first:packets[0],time:jet.time};
  });
 }`);
 for(const [key,t,n] of [['battleship',45.3,1],['fighter8',45.3,3],['special',51.1,3],['far6',46.3,3]]){
  const draw=(time,canvas=false)=>run(`burn('${key}',${time},${canvas})`);
  const jets=draw(t);
  assert.equal(jets.length,n);
  for(const j of jets)assert.ok(j.error<1e-5&&Math.abs(j.radius)<1e-8&&j.aft>.9999&&j.time===t&&j.first?.every(Number.isFinite),JSON.stringify(j));
  assert.notEqual(jets[0].length,draw(t+.075)[0].length);
  assert.deepEqual(draw(t),jets);
  assert.deepEqual(draw(t,true),jets);
 }
 assert.equal(run("burn('special',50.624).length+burn('special',52.25).length+burn('battleship',55.437).length"),0);
});

test('the capital has complete plates with unit normals facing out of each facet',()=>{
 const {run}=game({startFree:false});
 run(`const fit=sphereTrafficMeshFit('battleship'),body=fit.build();
 const valid=()=>{
  const {p,n,c,e}=body;
  if(p.length!==n.length||p.length!==c.length||p.length!==3*e.length||p.length%9)return false;
  if(![p,n,c,e].every(a=>a.every(Number.isFinite)))return false;
  for(let i=0;i<p.length;i+=9){
   const [a,b,d]=[0,3,6].map(k=>p.slice(i+k,i+k+3));
   const face=V.cross(V.sub(b,a),V.sub(d,a));
   if(V.len(face)<1e-5)return false;
   for(const k of [0,3,6]){
    const normal=n.slice(i+k,i+k+3);
    if(Math.abs(V.len(normal)-1)>1e-5||V.dot(normal,face)<=0)return false;
   }
  }
  return true;
 };`);
 assert.ok(run('valid()'));
 assert.ok(run('body===fit.build()&&body.e.some(e=>e>1)&&body.materialScale<.02'));
});

test('mantle stones tumble rigidly on the film clock and have closed, outward facets',()=>{
 const {run}=game({startFree:false});
 const seek=t=>run(`filmTrafficDebris.map((_,i)=>sphereDebrisPose(i,${t}))`);
 const first=seek(62.85),later=seek(66);
 assert.deepEqual(first,seek(62.85));
 first.forEach(({pos,basis},i)=>{
  assert.deepEqual(pos,later[i].pos);
  assert.notDeepEqual(basis,later[i].basis);
  basis.forEach((u,j)=>basis.forEach((v,k)=>assert.ok(Math.abs(dot(u,v)-(j===k?1:0))<5e-6)));
 });
 for(const close of [false,true]){
  const {p,n}=run(`Landmarks.mantleFragment(37,${close})`),edges=new Set();
  assert.equal(p.length,9*(close?2048:512));
  for(let i=0;i<p.length;i+=9){
   for(let j=0;j<3;j++){
    const start=i+3*j,end=i+3*((j+1)%3);
    const a=p.slice(start,start+3),b=p.slice(end,end+3);
    assert.ok(Math.hypot(...a)<1&&dot(a,n.slice(start,start+3))>0);
    if(!edges.delete(b+'|'+a)){
     assert.ok(!edges.has(a+'|'+b));
     edges.add(a+'|'+b);
    }
   }
  }
  assert.equal(edges.size,0);
 }
});
