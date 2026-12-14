'use strict';

// St02_nomad_asteroids.ini. The same native cube seed chooses one of four
// near-half-turns on each axis. Stencil positions are in half-cubes.
const plasmaCubeAngles=[[0,178,0,184],[0,181,0,176],[190,0,170,0]];
const plasmaStencil=[
 [90,[.6,.2,-.2],[1,2,5]],[60,[.2,.8,.3],[-5,-5,3]],[200,[.4,-.7,-.2],[2,5,-4]],
 [30,[-.3,-.3,.8],[7,-5,-8]],[90,[-.2,-.1,-.6],[0,5,5]],[10,[-.6,-.8,.7],[1,2,5]]
].map(([size,offset,angles])=>({size,offset,basis:riftRockBasis(angles)}));
const plasmaFieldOffset=plasmaPoint(0,0,0);
const plasmaFieldCenter=plasmaPoint(-941,0,-1476);
const plasmaRockVoids=[
 [plasmaPoint(-5773,9663,4274),500],[plasmaPoint(-969,0,10819),500],[plasmaPoint(-1441,0,-1406),7000]
];
function plasmaRockZone(pos){
 return dist(pos,plasmaFieldCenter)<50000&&plasmaRockVoids.every(([center,r])=>dist(pos,center)>=r);
}
// Measured local VMesh extrema in metres. The dynamic chip is a separate body.
const plasmaRockBounds={
 10:[[-4.164,-1.853,-4.843],[4.473,1.427,5.163]],
 30:[[-10.833,-2.479,-8.374],[11.760,3.290,8.101]],
 60:[[-31.721,-8.603,-24.921],[31.721,7.779,24.921]],
 90:[[-45.119,-11.669,-43.776],[45.119,11.669,43.776]],
 200:[[-131.024,-25.904,-77.541],[100.709,25.904,90.502]],
 chip:[[-1.193,-.434,-1.390],[1.280,.361,1.480]]
};
const plasmaRockMeshes=new Map();
// Slate, iron oxide, serpentine, weathered chalk and violet schist. Pigment
// follows the strata in object space, so turning a stone turns its seams too.
const plasmaMinerals=[[.55,.62,.69],[.77,.51,.34],[.38,.66,.56],[.76,.73,.59],[.58,.46,.63]];
function plasmaRockSurface(size,variant,coarse=false){
 const key=size+'/'+variant+'/'+Number(coarse);
 if(plasmaRockMeshes.has(key))return plasmaRockMeshes.get(key);
 const [lo,hi]=plasmaRockBounds[size],limit=Math.hypot(...lo.map((n,i)=>Math.max(Math.abs(n),hi[i]))),
  seed=hash('plasma fossil/'+size+'/'+variant),phase=(seed%6283)*.001,columns=coarse?24:48,bands=coarse?12:24;
 const stone=plasmaMinerals[(seed>>>8)%plasmaMinerals.length],grain=3+(seed>>>12)%7;
 // A split rim and uneven upper and lower strata give the slabs a direction.
 // Radial pleats run out from displaced nodules, with olive mineral films in the folds.
 function sample(a,b){
  const cb=Math.cos(b),sb=Math.sin(b),x=cb*Math.cos(a),z=cb*Math.sin(a);
  const edge=1+.09*Math.sin(3*a+phase)+.06*Math.cos(5*a-phase*.7)+.035*Math.sin(9*a+phase);
  const u=x-.26*Math.cos(phase),v=z+.20*Math.sin(phase),ring=Math.hypot(u,v);
  const ribs=(.5+.5*Math.cos(16*Math.atan2(v,u)+6*ring+phase))**3;
  const crease=Math.exp(-9*(ring-.48)**2)*ribs;
  const shift=.12*Math.sin(3*x+phase)*Math.cos(z*2-.3)+.09*z;
  const layer=(x*Math.cos(phase)+z*Math.sin(phase)+.57*sb)*grain+.72*Math.sin(z*6+phase);
  const band=Math.pow(.5+.5*Math.cos(layer*2),5);
  return {point:[x*edge+.10*z*z,sb*(.80+.23*crease+.12*Math.sin(2.7*x+phase))+shift,z*edge],
   shade:.65+.18*crease+.08*Math.sin(9*x+4*z+phase)*Math.cos(6*z-2*x)+.12*Math.cos(layer),band};
 }
 const rows=Array.from({length:bands+1},(_,j)=>Array.from({length:columns},(_,i)=>sample(2*Math.PI*i/columns,Math.PI*(j/bands-.5))));
 const mins=[Infinity,Infinity,Infinity],maxs=mins.map(()=>-Infinity);
 for(const row of rows)for(const {point} of row)for(let k=0;k<3;k++){
  mins[k]=Math.min(mins[k],point[k]);maxs[k]=Math.max(maxs[k],point[k]);
 }
 const stretch=lo.map((a,k)=>(hi[k]-a)/(maxs[k]-mins[k])/limit),mesh={p:[],n:[],c:[],e:[]};
 for(let j=0;j<=bands;j++)for(let i=0;i<columns;i++){
  const v=rows[j][i],a=2*Math.PI*i/columns,b=Math.PI*(j/bands-.5);
  const tangent=V.sub(sample(a+.005,b).point,sample(a-.005,b).point),meridian=V.sub(sample(a,b+.005).point,sample(a,b-.005).point);
  v.normal=j===0?[0,-1,0]:j===bands?[0,1,0]:V.unit(V.cross(meridian,tangent).map((n,k)=>n/stretch[k]));
  v.point=v.point.map((n,k)=>lo[k]/limit+(n-mins[k])*stretch[k]);
 }
 const vertex=v=>{mesh.p.push(...v.point);mesh.n.push(...v.normal);
  mesh.c.push(stone[0]*v.shade+.14*v.band,stone[1]*v.shade+.15*v.band,stone[2]*v.shade+.14*v.band);mesh.e.push(0)};
 for(let j=0;j<bands;j++)for(let i=0;i<columns;i++){
  const next=(i+1)%columns,a=rows[j][i],b=rows[j+1][i],c=rows[j+1][next],d=rows[j][next];
  if(j<bands-1){vertex(a);vertex(b);vertex(c)}
  if(j>0){vertex(a);vertex(c);vertex(d)}
 }
 const result={mesh,r:limit,key:'plasma-fossil/'+key};plasmaRockMeshes.set(key,result);return result;
}
function addPlasmaRock(pos,size,model,axes,extra){
 const form=plasmaRockSurface(size,model,true);
 return add('rock',size==='chip'?'Drifting Choir fragment':'Ribbed Choir stone',pos,{fieldRock:true,plasmaRock:size,
  model,r:form.r,scale:form.r,riftAxes:axes,ore:0,hp:size==='chip'?0:Infinity,...extra});
}
function setupPlasmaRocks(arrival){
 const m=p.mission;
 // Only vary the attitude before launch. A pilot already in the field can
 // be skimming a very thin face, or continuing from inside an older rock.
 if(p.port&&!lairState().plasmaWatch.clock&&m.plasmaRocks===1)m.plasmaRocks=2;
 m.plasmaRocks??=(!p.loc||p.port)&&!lairState().plasmaWatch.clock?2:0;
 if(!m.plasmaRocks)return false;
 flight.plasmaCells=new Map();flight.plasmaDrift=[];delete flight.plasmaCellKey;
 const run=lairState().plasmaWatch;
 flight.plasmaSerial=Number.isSafeInteger(run.driftSerial)?run.driftSerial:0;
 for(const [i,e] of (Array.isArray(run.drift)?run.drift.slice(0,10):[]).entries()){
  if(!e||!Number.isInteger(e.model)||e.model<0||e.model>2||
   ![e.pos,e.vel,e.turnAxis].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||
   !Number.isFinite(e.turn)||!Number.isFinite(e.turnRate))continue;
  flight.plasmaDrift[i]=addPlasmaRock(e.pos.slice(),'chip',e.model,plasmaChipBasis(e),{
   vel:e.vel.slice(),turn:e.turn,turnRate:e.turnRate,turnAxis:e.turnAxis.slice()});
 }
 // During the airlock handoff p.loc still belongs to the chamber.
 updatePlasmaCells(arrival||(p.port?cellDrop():p.loc?.pos||cellDrop()));
 return true;
}
function updatePlasmaCells(eye,near=eye){
 const local=v=>V.sub(v,plasmaFieldOffset);
 const eyes=dist(eye,near)>100?[local(eye),local(near)]:[local(eye)];
 const signature=eyes.map(v=>v.map(n=>Math.floor(n/50)).join('/')).join(';');
 if(signature===flight.plasmaCellKey)return;
 flight.plasmaCellKey=signature;
 const cells=flight.plasmaCells,keep=new Set();
 for(const at of eyes){
  const origin=at.map(v=>Math.floor(v/400));
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++){
   const center=[origin[0]+i,origin[1]+j,origin[2]+k].map(n=>(n+.5)*400);
   if(dist(center,at)>1400)continue;
   const key=center.join('/');if(keep.has(key))continue;keep.add(key);
   if(cells.has(key))continue;
   const worldCenter=V.add(center,plasmaFieldOffset);
   const cube=plasmaRockZone(worldCenter)&&rift41Cube(center,.5,plasmaCubeAngles);
   const rocks=[];cells.set(key,rocks);if(!cube)continue;
   for(const [slot,stone] of plasmaStencil.entries()){
    const pos=mountToWorld(stone.offset,worldCenter,cube.basis,200);
    if(p.mission.plasmaRocks===1){
     const axes=stone.basis.map(axis=>worldWeaponAxis(axis,cube.basis));
     rocks.push(addPlasmaRock(pos,stone.size,(cube.id+slot)%3,axes,{plasmaCube:worldCenter}));
     continue;
    }
    // The cell fixes the centres, not the bedding planes of every rock.
    // Both contact tests and rendering use this same repeatable orientation.
    const roll=seeded('plasma tilt/'+key+'/'+slot);
    const tilt=V.basis(roll()*Math.PI,(roll()-.5)*1.8,(roll()-.5)*1.6);
    const axes=tilt.map(axis=>worldWeaponAxis(worldWeaponAxis(axis,stone.basis),cube.basis));
    rocks.push(addPlasmaRock(pos,stone.size,Math.floor(roll()*9),axes,{plasmaCube:worldCenter}));
   }
  }
 }
 for(const [key,rocks] of cells)if(!keep.has(key)){for(const rock of rocks)rock.dead=true;cells.delete(key)}
}
// Earlier Go To courses could leave the pilot inside a closed slab. Reach the
// same face from both directions to distinguish enclosure from flying beside it.
function clearRestoredPlasmaHull(){
 const craft=flight;
 for(const rocks of craft.plasmaCells.values())for(const e of rocks){
  if(dist(craft.pos,e.pos)>=e.r)continue;
  const mesh=asteroidMesh(e),up=e.riftAxes[1],span=2*e.r+1;
  function exit(axis){
   const inside=orientedMeshContact(mesh,e.pos,e.riftAxes,e.scale,craft.pos,axis,span);
   if(!inside||inside.distance<.0001)return null;
   const outside=V.add(craft.pos,V.mul(axis,span));
   const back=orientedMeshContact(mesh,e.pos,e.riftAxes,e.scale,outside,V.mul(axis,-1),span);
   return back&&Math.abs(inside.distance+back.distance-span)<.001?inside.distance:null;
  }
  const top=exit(up),down=V.mul(up,-1),bottom=exit(down);
  if(top==null||bottom==null)continue;
  const out=top<=bottom?up:down;
  const far=span+fittedPilotSweep(craft.pos,craft.pos,craft).radius;
  const start=V.add(craft.pos,V.mul(out,far));
  const hit=fittedPilotSweep(start,craft.pos,craft).mesh(mesh,e.pos,e.riftAxes,e.scale);
  if(hit)craft.pos=V.add(start,V.mul(out,-Math.max(0,hit.distance-.3)));
 }
}
function plasmaChipBasis(e){return cameraBasis([...V.mul(e.turnAxis,Math.sin(e.turn/2)),Math.cos(e.turn/2)])}
function updatePlasmaRocks(dt){
 const camera=carrierDropCameraActive()?carrierDropCamera():chaseCam(0);
 updatePlasmaCells(camera.eye,flight.pos);
 // The original client ignores placement_offset and derives 0.7*radius for its
 // forward placement centre. A point on the sphere is recycled beyond 1.05*r².
 const center=V.add(camera.eye,V.mul(camera.basis[2],105)),spawn=plasmaRockZone(center);
 for(let i=0;i<10;i++){
  let e=flight.plasmaDrift[i];
  if(e&&!e.dead){
   e.pos=V.add(e.pos,V.mul(e.vel,dt));e.turn+=e.turnRate*dt;e.riftAxes=plasmaChipBasis(e);
   if(dist(e.pos,center)**2<=1.05*150**2)continue;e.dead=true;
  }
  if(!spawn){delete flight.plasmaDrift[i];continue}
  const rand=seeded('lair fragment/'+(++flight.plasmaSerial)),y=2*rand()-1,a=2*Math.PI*rand(),h=Math.sqrt(1-y*y);
  const pos=V.add(center,[150*h*Math.cos(a),150*y,150*h*Math.sin(a)]);
  const vel=[0,0,0].map(()=>{const v=2*rand()-1;return 10*v*Math.abs(v)}),spin=[0,0,0].map(()=>(2*rand()-1)*2);
  flight.plasmaDrift[i]=addPlasmaRock(pos,'chip',Math.floor(3*rand()),V.basis(),{vel,turn:0,turnRate:V.len(spin),turnAxis:V.unit(spin)});
 }
}
function savePlasmaDrift(run){
 run.driftSerial=flight.plasmaSerial;
 run.drift=flight.plasmaDrift.map(e=>e&&!e.dead?{pos:e.pos.slice(),vel:e.vel.slice(),model:e.model,
  turn:e.turn,turnRate:e.turnRate,turnAxis:e.turnAxis.slice()}:null);
}
function plasmaRockOpacity(e,camera){
 if(e.plasmaCube){
  const depth=V.dot(V.sub(e.plasmaCube,camera.eye),camera.basis[2]);
  return clamp((1400-depth)/200,0,1);
 }
 const center=V.add(camera.eye,V.mul(camera.basis[2],105));
 return clamp((1.05-(dist(e.pos,center)/150)**2)/.35,0,1);
}
function plasmaRockLight(r,camera){
 if(!r.systemLighting)return null;
 if(r.plasmaLightEye===camera&&r.plasmaLightTime===worldClock)return r.plasmaRockLight;
 // The field samples light 100m behind the eye. Fixed-function ambient first
 // adds 70 to each display-space byte, clamps, then applies the material tint.
 const scene=r.systemLighting.sample(V.sub(camera.eye,V.mul(camera.basis[2],100)),false);
 const materialAmbient=[40/255,40/255,50/255],tint=[220/255,200/255,220/255];
 const ambient=scene.ambient.map((n,i)=>Math.min(1,n+70/255)*materialAmbient[i]);
 const rays=scene.rays.map(ray=>({...ray,rgb:ray.rgb.map((n,i)=>n*tint[i])}));
 r.plasmaLightEye=camera;r.plasmaLightTime=worldClock;
 return r.plasmaRockLight=fitSystemLights({ambient:r.gl?ambient.map(n=>n**2.2):ambient,rays});
}
function drawPlasmaRock(e,r,camera){
 if(e.plasmaCube&&dist(e.plasmaCube,camera.eye)>1400)return;
 const q=r.project(e.pos),pad=e.r;
 if(q.z < -pad||q.z>pad&&(Math.abs(q.x-.5)>.53+pad/q.z/r.lens[0]||Math.abs(q.y-.5)>.53+pad/q.z/r.lens[1]))return;
 const far=dist(camera.eye,e.pos)>Math.max(90,e.r*(r.gl?11:6));
 const form=plasmaRockSurface(e.plasmaRock,e.model,far);
 const opacity=plasmaRockOpacity(e,camera);
 if(opacity<=0)return;
 if(r.gl&&opacity<1)r.gl.uniform1f(r.loc(r.geo,'meshDissolve'),1-opacity);
 r.mesh(form.key,form.mesh,e.pos,e.scale,e.riftAxes,{mode:3,lights:plasmaRockLight(r,camera),opacity});
 if(r.gl&&opacity<1)r.gl.uniform1f(r.loc(r.geo,'meshDissolve'),0);
}
