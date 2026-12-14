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
 assert.ok(run('shots[0].mesh===navigationFrameMesh(gate)&&shots[1].mesh===Models.choirGate(true)'));
 assert.ok(run('shots[0].material.signal[1]===0&&shots[1].material.signal[1]===1'));
 assert.ok(run('lights.length===48&&lights.slice(0,24).every(([z,size],i)=>z>0&&lights[i+24][0]<0&&lights[i+24][1]>size)'));
 assert.ok(run(`shots.every(({mesh:m})=>{
  if(!m.choirCollar||m.n.length!==m.p.length||!m.e.some(v=>v>0))return false;
  for(let i=0;i<m.p.length;i+=3){
   const p=m.p.slice(i,i+3);
   if(!(Math.hypot(p[0],p[1])>1.17&&V.len(p)<3.15&&Math.abs(V.len(m.n.slice(i,i+3))-1)<1e-6))return false;
  }
  return true;
 })`));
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
