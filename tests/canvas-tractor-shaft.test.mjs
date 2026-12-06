import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function rendererFixture(){
 const {run}=game();
 run(`const r=Object.create(SpaceRenderer.prototype),fills=[],strokes=[];
  r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,.75];r.canvas={width:800,height:600,clientHeight:600};
  let path=[];r.ctx={save(){},restore(){},beginPath(){path=[]},moveTo(x,y){path.push([x,y])},
   lineTo(x,y){path.push([x,y])},closePath(){},stroke(){strokes.push(path)},
   fill(){fills.push({path,color:this.fillStyle,alpha:this.globalAlpha})}};
  function draw(from,to,tractor=true){
   fills.length=0;strokes.length=0;r.rays=[];r.beam(from,to,'#b3b3ff',.65,tractor);r.drawBeams();
  }
  function sections(){
   const path=fills[0].path;
   return path.slice(0,path.length/2).map(([x,y],i)=>{
    const [u,v]=path[path.length-1-i];
    return {x:(x+u)/2,y:(y+v)/2,r:Math.hypot(x-u,y-v)/2};
   });
  }`);
 return run;
}

test('the Canvas tractor tapers along the clipped physical endpoints in either direction',()=>{
 const run=rendererFixture();
 run(`const origin=[-4,0,-4],cargo=[180,0,750];
  draw(origin,cargo);const forward=sections(),pa=r.project(r.clipBeam(r.rays[0]).from),pz=r.project(cargo);
  const paints=fills.map(f=>[f.color,f.alpha]);
  draw(cargo,origin);const reverse=sections().reverse();`);
 assert.ok(run('Math.abs(forward[0].x-pa.x*800)<1e-7&&Math.abs(forward.at(-1).x-pz.x*800)<1e-7'));
 assert.ok(run('forward.every((s,i)=>Math.abs(s.x-reverse[i].x)<1e-7&&Math.abs(s.r-reverse[i].r)<1e-7)'));
 assert.ok(run('forward.length===4&&Math.abs(forward[0].r-forward[1].r)<1e-8&&forward[1].r>forward[2].r&&Math.abs(forward[2].r-forward[3].r)<1e-8'));
 assert.ok(run('forward[0].r<=18&&forward.at(-1).r>=2&&pa.x<0'));
 assert.ok(run("paints[0][0]==='#b3b3ff'&&paints[0][1]<.25&&paints.at(-1)[0]==='#fff'"));
 run('draw([0,0,-3],[1,0,-1])');assert.equal(run('fills.length'),0);
 run('draw(origin,cargo,false)');assert.ok(run('strokes.length===1&&fills.length===0'));
});

test('tractor width on high-density displays follows camera depth and retains the same CSS footprint',()=>{
 const run=rendererFixture();
 run(`const a=[-3,0,30],z=[12,0,90];draw(a,z);const normal=sections();
  r.canvas.width*=2;r.canvas.height*=2;draw(a,z);const native=sections();`);
 assert.ok(run('normal.length===2&&Math.abs(normal[0].r/normal[1].r-3)<1e-8'));
 assert.ok(run('normal.every((p,i)=>Math.abs(p.r-native[i].r/2)<1e-8&&Math.abs(p.x-native[i].x/2)<1e-8)'));
});
