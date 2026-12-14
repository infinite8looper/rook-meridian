import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

test('both faces of the Choir gate share a clear bore and a lit, charge-responsive lip',()=>{
 const run=game();
 run(`const shots=[],lights=[];
 const gate={kind:'gate',id:21,yaw:.4,pitch:-.44,roll:.7,scale:84,pos:[160,300,-230],choirGate:true};
 const axis=V.basis(gate.yaw,gate.pitch,gate.roll)[2];
 const viewer={gl:true,cam:{eye:V.add(gate.pos,V.mul(axis,700))},
  mesh(key,build,pos,scale,basis,material){shots.push({mesh:build(),material})},
  glow(pos,color,size){lights.push([V.dot(V.sub(pos,gate.pos),axis),size])}};
 renderGateField(gate,viewer,6);
 viewer.gl=false;viewer.cam.eye=V.sub(gate.pos,V.mul(axis,700));
 transit={e:gate,age:2,align:1};renderGateField(gate,viewer,6);`);
 assert.ok(run('shots.every(s=>s.mesh===navigationFrameMesh(gate)&&s.mesh.canvasDepth&&s.mesh.closedSolids)'));
 assert.ok(run('shots[0].material.signal[1]===0&&shots[1].material.signal[1]===1'));
 assert.ok(run('lights.length===48&&lights.slice(0,24).every(([z,size],i)=>z>0&&lights[i+24][0]<0&&lights[i+24][1]>size)'));
 run(`viewer.cam.eye=V.add(gate.pos,V.mul(axis,4000));
 for(const gl of [false,true])renderGateField(gate,{...viewer,gl},6);`);
 assert.ok(run('shots.length===4&&shots.slice(2).every(s=>s.mesh===Models.choirGate(true)&&s.mesh!==shots[0].mesh)'));
 assert.ok(run(`shots.every(({mesh:m})=>{
  if(!m.choirCollar||m.n.length!==m.p.length||!m.e.some(v=>v>0))return false;
  for(let i=0;i<m.p.length;i+=3){
   const p=m.p.slice(i,i+3);
   if(!(Math.hypot(p[0],p[1])>1.17&&V.len(p)<3.15&&Math.abs(V.len(m.n.slice(i,i+3))-1)<1e-6))return false;
  }
  return true;
 })`));
});

test('a fitted pilot clears both approaches but hits the raised crown away from the axis',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 const gate={kind:'gate',id:24,yaw:.4,pitch:-.44,roll:.7,scale:84,pos:[160,300,-230],choirGate:true};
 const b=V.basis(gate.yaw,gate.pitch,gate.roll);
 function cross(sign,y){
  const at=z=>mountToWorld([0,y,z*sign],gate.pos,b,gate.scale),from=at(-2),pos=at(2);
  const axis=gateTravelAxis(gate,V.sub(gate.pos,from),b[2]);
  const craft={...flight,pos,direction:[V.mul(b[0],sign),b[1],axis]};
  return transitPilotContact(gate,fittedPilotSweep(from,pos,craft));
 }`);
 assert.ok(run('[-1,1].every(sign=>cross(sign,0)===null&&cross(sign,-2)?.distance>0)'));
});

test('the visor traces both gate cheeks on real shell vertices and leaves the bore clear',()=>{
 const run=game();
 assert.ok(run(`(()=>{
  const wire=Models.choirGate(true).choirWire,mesh=Models.choirGate(),vertices=new Set();
  const key=point=>point.map(v=>Math.round(v*1e6)).join(',');
  for(let i=0;i<mesh.p.length;i+=3)vertices.add(key(mesh.p.slice(i,i+3)));
  const closed=wire.filter(line=>key(line[0])===key(line.at(-1)));
  const lips=closed.filter(line=>line.every(([x,y])=>Math.hypot(x,y)<1.4));
  return closed.length===4&&lips.length===2&&lips[0][0][2]*lips[1][0][2]<0&&
   wire.every(row=>row.every(p=>vertices.has(key(p))));
 })()`));
});

test('the Canvas portal follows the projected disc on both faces, including a grazing pass',()=>{
 const run=game();
 const error=run(`(()=>{
  let worst=0;
  const f={pos:[40,320,-70],basis:V.basis(.41,.13,.22),radius:102};
  for(const [width,height] of [[1440,900],[390,844]]){
   const cam={eye:[0,0,0],basis:V.basis(.3,-.23,.4)};
   const r=Object.assign(Object.create(SpaceRenderer.prototype),{cam,canvas:{width,height},lens:[.55*width/height,.55]});
   for(const eye of [[0,0,7],[4,1,-5],[1,-1.1,1.7]]){
    r.cam=lookAt(mountToWorld(eye,f.pos,f.basis,84),mountToWorld([.25,-1.93,0],f.pos,f.basis,84));
    const [a,b,c,d,x,y]=choirAperture(r,f,r.project(f.pos).z).transform;
    for(let k=0;k<96;k++){
     const angle=k*Math.PI/48;
     const point=r.project(mountToWorld([Math.cos(angle),Math.sin(angle),0],f.pos,f.basis,f.radius));
     const u=point.x*width-x,v=point.y*height-y;
     worst=Math.max(worst,Math.abs(Math.hypot(d*u-c*v,a*v-b*u)/Math.abs(a*d-b*c)-1));
    }
   }
   r.cam=lookAt(mountToWorld([-.2,0,.1],f.pos,f.basis,84),f.pos);
   const edge=choirAperture(r,f,r.project(f.pos).z).edge;
   if(!edge?.length||edge.some(p=>p.z<.20999||!Number.isFinite(p.x+p.y)))return Infinity;
   for(const sign of [-1,1]){
    const axis=V.unit(mountToWorld([.8,0,sign*.6],[0,0,0],f.basis,1));
    function graze(clearance){
     r.cam=lookAt(V.add(f.pos,V.mul(axis,f.radius*.8+clearance)),f.pos);
     const transform=choirAperture(r,f,r.project(f.pos).z).transform;
     const [a,b,c,d]=transform;
     if(!((a*d-b*c)*sign>0))throw Error('Reversed aperture');
     return transform;
    }
    for(const cut of [.21,.25*f.radius]){
     const before=graze(cut+.000001),after=graze(cut-.000001);
     if(before.some((v,i)=>Math.abs(v-after[i])>.01))return Infinity;
    }
    graze(.1*f.radius);
   }
  }
  return worst;
 })()`);
 assert.ok(error<1e-8,'largest normalized rim error '+error);
});

test('wall plating retains its world texture pitch through long triangles in both views',()=>{
 const run=game();
 assert.ok(run(`[Landmarks.distantShell(),Landmarks.sphereShell()].every(m=>{
  if(!m.canvasRepeat||m.uv.length*3!==m.p.length*2)return false;
  let repeats=0;
  for(let i=0;i<m.p.length;i+=9){
   const a=i*2/3;
   if(m.uv[a]<0||Math.abs(m.n[i+1])<.91)continue;
   for(const j of [1,2]){
    const delta=m.uv[a+2*j]-m.uv[a];
    if(Math.abs(delta-(m.p[i+3*j]-m.p[i])/2000)>1e-7)return false;
    if(Math.abs(delta)>10)repeats++;
   }
  }
  return repeats>0;
 })`));
});

test('the crossing schedules the right wall between frames even if the next sky is still loading',()=>{
 const run=game();
 run(`
 const prepare=gl=>{
  const jobs=[],seen=[];
  Art.cache=path=>seen.push(path);
  const r={gl,tex:path=>{seen.push(path);return null},prepareArrivalSky:path=>seen.push('worker '+path),
   canvasMappedMaterial:path=>seen.push('samples '+path)};
  queueGateArrival(jobs,r);
  if(seen.length)throw Error('work ran on the caller frame');
  jobs.shift()();
  if(seen.length!==1||seen[0]!=='art/material-dyson.webp')throw Error('missing material');
  if(gl){
   jobs.shift()();jobs.shift()();
   if(seen.length!==3||seen[2]!=='art/sky-frontier.webp')throw Error('missing sky');
  }else{
   jobs.shift()();
   if(seen[1]!=='worker art/sky-frontier.webp')throw Error('missing worker');
  }
  const shell=jobs.shift()();
  jobs.shift()();
  if(seen.at(-1)!==(gl?'':'samples ')+'art/material-dyson.webp')throw Error('cold wall at exit');
  if(gl&&jobs.length)throw Error('Canvas work queued for WebGL');
  if(!gl){
   const parts=[Landmarks.outerAirlock(),Landmarks.outerDome(),...outerFeeds.map((_,i)=>Landmarks.outerSphereGenerator(i))];
   for(const part of parts){
    if(canvasFacingCache.has(part))throw Error('premature face preparation');
    jobs.shift()();
    if(!canvasFacingCache.has(part))throw Error('cold assembly on release');
   }
  }
  return shell;
 };
 `);
 assert.ok(run('prepare(false)===Landmarks.distantShell()'));
 assert.ok(run('prepare(true)===Landmarks.sphereShell()'));
 assert.ok(run('!meshContactTrees.has(Landmarks.sphereShell())'));
});

test('a straight approach keeps every projected spire within half a pixel and never uncovers an edge',()=>{
 const run=game();
 run(`
 const mesh=Landmarks.distantShell();
 const saved={mesh,material:{},w:1440,h:900,sx:750,sy:750,offset:[0,0,15000],nearest:5200,visibility:.72,key:'fixed'};
 const pose=(x,y,z,extra={})=>canvasWallView(saved,{...saved,offset:[-x,-y,15000-z],...extra});
 `);
 assert.ok(run('mesh.p.every((v,i)=>i%3!==1||v<=mesh.canvasSummit)&&Landmarks.sphereShell().canvasSummit==null'));
 assert.ok(run(`[[0,0,0],[0,0,5],[1,-.8,3],[-1,.8,3]].every(([dx,dy,dz])=>{
  const [left,top,width,height]=pose(dx,dy,dz);
  if(left>0||top>0||width+left<1440||height+top<900)return false;
  for(const x of [-720,0,720])for(const y of [-450,0,450])for(const z of [5200,12000,96000]){
   const exactX=720+(x*z-dx*750)/(z-dz),exactY=450+(y*z+dy*750)/(z-dz);
   const error=Math.hypot(exactX-left-(720+x)*width/1440,exactY-top-(450+y)*height/900);
   if(error>.45)return false;
  }
  return true;
 })`));
 assert.ok(run(`!pose(0,0,-1)&&!pose(2,0,1)&&!pose(0,1,1)&&!pose(0,0,6)&&
  [{mesh:{}},{material:{}},{key:'turn'},{visibility:.75}].every(change=>!pose(0,0,2,change))`));
});

test('three layers of tunnel mist fade as one even while the texture loads',()=>{
 const run=game();
 run(`transitCloudDisc={};
 const mist=(opacity,phase,loaded)=>{
  Art.opacity=()=>loaded;
  let clear=1;
  const g=new Proxy({createRadialGradient:()=>({addColorStop(){}}),fillRect(){clear*=1-this.globalAlpha},
    drawImage(){clear*=1-this.globalAlpha}},{get:(o,k)=>o[k]??(()=>{})});
  drawCanvasJumpTunnel(g,1280,720,{opacity,phase});
  return Math.abs(clear-(1-opacity))<1e-7;
 };`);
 assert.ok(run('[0,.16,.52,.88,1].every(a=>[0,.5,1].every(b=>[0,.9,2].every(t=>mist(a,t,b))))'));
});
