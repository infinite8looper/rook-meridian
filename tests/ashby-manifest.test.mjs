import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('the folded register and the open copy use the same physical hinge and printed coordinates',()=>{
 const run=game();
 run(`const a=AshbyPaper,fold=.655;
 const base=a.build('manifest'),open=a.build('marked'),flap=a.build('flap'),reversePage=a.build('back');`);
 assert.ok(run('base.p.every((n,i)=>n===open.p[i])&&base.uv.every((n,i)=>n===open.uv[i])'));
 assert.ok(run(`[base,flap,reversePage].every(m=>m.p.length===m.n.length&&m.p.length===m.uv.length*1.5&&
  m.p.every(Number.isFinite)&&m.uv.every(n=>n>=0&&n<=1))`));
 // Validate all flap vertices over the full swing, including the recoil.
 assert.ok(run(`(()=>{
  for(let i=0;i<=72;i++){
   const turn=a.pose(true,i/30,16/9,false).flap;
   for(let k=0;k<=60;k++){
    const q=a.corner(k/60,fold);
    if(dist(q,mountToWorld(q,[0,0,0],turn,1))>1e-7)return false;
    for(let j=0;j<=22;j++){
     const v=a.corner(k/60,fold+(1-fold)*j/22,true);
     if(mountToWorld(v,[0,0,0],turn,1)[2]>=.138)return false;
    }
   }
  }
  return true;
 })()`));
});

test('the manifest never prints the marked row until the final equipment clerk exchange',()=>{
 const run=game();
 run(`const labels=[],surfaces=[],brush=document.createElement('canvas').getContext('2d');
 const type={fillText:s=>labels.push(s),ellipse:()=>labels.push('pencil circle')};
 document.createElement=()=>({getContext:()=>new Proxy(type,{get:(o,k)=>o[k]||brush[k]})});
 const original=Art.image;
 Art.image=function(path){return path.startsWith('art/ashby-')?{width:1280,height:720}:original.call(this,path)};
 renderer.mesh=(key,build)=>{
  const mesh=build();surfaces.push(mesh.surfaceAtlas);
  if(!Art.image(mesh.surfaceAtlas))throw Error('Missing '+mesh.surfaceAtlas);
 };
 const review=(room,i,age)=>{
  const id=ashbyProp(room,ashbyRooms[room][i][1]);
  renderAshbyManifest({id,age,elapsed:age});
 };
 review('pad',4,2)`);
 assert.ok(run(`labels.includes('SHUTTLE MANIFEST')&&labels.includes('LONNER, SILAS')&&
  !labels.includes('ROOK, ELIAS')&&!labels.includes('pencil circle')`));
 assert.ok(run("ashbyRooms.witness.slice(0,-1).every(([,line])=>ashbyProp('witness',line)!=='mark')"));
 run("review('witness',3,3)");
 assert.ok(run("labels.includes('ROOK, ELIAS')&&labels.includes('pencil circle')"));
 run("surfaces.length=0;review('pad',4,9)");
 assert.ok(run("surfaces.every(path=>!path.endsWith('/marked'))"));
});

test('the shuttle heading and the marked row clear both navigation and subtitle bands',()=>{
 const run=game();
 run(`function readable(mark,t,ratio){
  const {camera:{eye,basis,fov}}=AshbyPaper.pose(mark,t,ratio,false);
  const project=(u,v)=>{
   const point=V.add(AshbyPaper.corner(u,v),[0,0,10]);
   const [x,y,z]=basis.map(axis=>V.dot(V.sub(point,eye),axis));
   const k=.5/(z*Math.tan(fov/2));
   return [.5+x*k/ratio,.5-y*k];
  };
  if(mark&&t>=2&&[.3,.7].some(u=>project(u,.04)[1]<.05))return false;
  for(const u of mark?[.102,.59]:[.14,.86])for(const v of mark?[.375,.53]:[.04,.30]){
   const [x,y]=project(u,v);
   if(x<.25||x>.75||y<.27||y>.53)return false;
  }
  return true;
 }`);
 for(const ratio of [1280/720,844/390,1024/768]){
  for(const t of [0,1.2,2,8,30]){
   assert.ok(run(`readable(false,${t},${ratio})`),`manifest ${ratio} at ${t}s`);
   if(t>=1.2)assert.ok(run(`readable(true,${t},${ratio})`),`mark ${ratio} at ${t}s`);
  }
 }
});
