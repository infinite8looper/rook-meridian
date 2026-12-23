import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function visit(){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:'Cali Base',chapter:6,
  mission:{source:'story',index:6,step:8,n:0,system:'Tau-23',krellRevision:3,krellLine:1}});
  spawnLocal();stationPage('concourse');doAction('dock:krell')`);
 return run;
}

test('Krell presents two keys. Only the names question opens the crew register',()=>{
 for(const question of ['names','debt']){
  const run=visit();
  assert.equal(run('chartShot?.frame'),'keys');
  run("doAction('krell:next')");
  assert.equal(run('chartShot'),null);
  assert.equal(run('storyBackdrop'),'krell-chart-room');
  run("doAction('krell:next');doAction('krell:next');doAction('krell:"+question+"')");
  if(question==='names'){
   assert.equal(run('chartShot?.frame'),'ledger');
   run('chartShot.elapsed=3.8');
  }else assert.equal(run('chartShot'),null);
  run("doAction('krell:next')");
  if(question==='names'){
   assert.equal(run('chartShot.elapsed'),3.8);
   run("chartShot=null;resume();doAction('dock:krell')");
   assert.equal(run('chartShot?.key'),'list');
   assert.equal(run('chartShot.elapsed'),5);
  }else assert.equal(run('chartShot'),null);
  run("doAction('krell:next')");
  assert.equal(run('chartShot?.frame'),'museum');
  assert.equal(run("chartShot.elapsed=4;doAction('krell:next');chartShot.elapsed"),4);
  assert.equal(run("doAction('krell:next');chartShot"),null);
  assert.equal(run("chartDeskCue(krellLines('archiveVisit')[0])"),question==='names'?'ledger':null);
 }
});

test('desk props sit above the walnut, with shadow under both key bows and bare table beyond',()=>{
 const run=wagerVisit();
 run(`const desk=Landmarks.chartDesk(), sh=desk.shadow;
 const shade=(x,z)=>sh.pixels[Math.round((z-sh.z0)*.5)*sh.w+Math.round((x-sh.x0)*.5)]`);
 assert.ok(run('desk===Landmarks.chartDesk()'));
 for(const key of ['fittings','paper','lamp','table']){
  assert.ok(run(`(m=>m.e.length%3===0&&m.p.length===3*m.e.length&&m.p.every(Number.isFinite)
   &&m.uv.every(x=>x>=0&&x<=1))(desk.${key})`),key);
 }
 assert.ok(run("[desk.paper,desk.fittings].every(m=>m.p.every((v,i)=>i%3!==1||v>=-1e-6))"));
 assert.ok(run('shade(386,171)>200&&shade(514,129)>200&&shade(-600,340)<40&&shade(355,340)<40'));
});

test('the keys, circled absences and museum stay clear of the dialogue on both layouts',()=>{
 const run=wagerVisit();
 run(`const {paper,shadow}=Landmarks.chartDesk(),dots=[.327,.466,.644].map(v=>{
 let best=1,point;
 for(let i=0;i<paper.uv.length;i+=2){
 const gap=Math.hypot(paper.uv[i]-.894,paper.uv[i+1]-v);
 if(gap<best){point=paper.p.slice(1.5*i,1.5*i+3);best=gap}
 }
 return point;
});
function optics(frame,t,width,height){
 const aspect=width/height,c=chartDeskCamera(frame,t,aspect,false,height<=540);
 return point=>{const v=V.sub(V.mul(point,.001),c.eye),[x,y,z]=c.basis.map(axis=>V.dot(v,axis)),scale=height/(2*z*Math.tan(c.fov/2));return [Math.round(width/2+x*scale),Math.round(height/2-y*scale)]}
}

 const shots={keys:[[386,10,171],[514,8,129],[436,19,-102],[555,15,-76]],ledger:dots,museum:[[579,3,-209]]};
 function clearCaption(w,h){
  for(const [frame,points] of Object.entries(shots)){
   for(const t of [0,2.5,5,7,9]){
    for(const [x,y] of points.map(optics(frame,t,w,h))){
     if(x<w*.04||x>w*(h<=540 ? .525:.96)||y<h*(h<=540 ? .19:.04)||y>h*.73)return [frame,t,x,y].join();
    }
   }
  }
  return 'ok';
 }`);
 for(const [w,h] of [[568,320],[812,375],[1360,765],[1680,780]])
  assert.equal(run(`clearCaption(${w},${h})`),'ok',w+'x'+h);
 assert.ok(run(`Object.keys(shots).every(f=>JSON.stringify(chartDeskCamera(f,0,1.8,true))===
  JSON.stringify(chartDeskCamera(f,9,1.8)))`));
});
