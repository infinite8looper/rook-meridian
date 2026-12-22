import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Onda’s card opens in the right conversation, survives a turn and returns to the notebook',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:7,metHasumi:true,system:'New Tokyo',port:'Shinagawa Station',rank:14,credits:90000});
 spawnLocal();stationPage('concourse');
 const pass=()=>p.notebook[JSON.stringify(['artifact','onda-pass'])];
 const go=k=>doAction('yard:'+k);
 counter.heading=1.6;counter.spin=true;
 go('turn');stationPage('yard');go('turn');`);
 assert.ok(run('!pass()&&!p.ondaMarks'));
 run("for(let i=0;i<5;i++)go('next')");
 assert.ok(run("validNotebookEntry(pass())&&ui.innerHTML.includes('yard:turn')&&lastPortTab==='yard'"));
 assert.doesNotMatch(run('notebookNote(pass())'),/pencil/);
 run("go('turn');startPilot('classic');stationPage('yard')");
 assert.ok(run("p.ondaMarks&&counter.heading>3&&ui.innerHTML.includes('Read the clock stamp')"));
 run("go('turn');go('next');go('turn')");
 assert.ok(run("!p.yardPassBack&&p.ondaMarks&&counter.heading===1.6&&counter.spin"));
 run("go('next');go('next');go('roll');go('next');go('next');go('later');startPilot('classic')");
 assert.match(run('notebookNote(pass())'),/pencil.*Sumi still counts/);
 assert.ok(run("p.yardDeferred&&!p.mission&&yardLines('offer').includes('returnRoll')"));
});

test('The double-sided gate pass has a clear lanyard hole, a front stamp and handwriting on the reverse',()=>{
 const {run}=game();
 run(`const view=notebookModel(nightGatePass,{}),passMesh=view.mesh;
 const points=passMesh.p;
 let hole=Infinity,front=0,reverseCount=0;
 for(let i=0;i<points.length;i+=3){
  const x=points[i],y=points[i+1],z=points[i+2];
  hole=Math.min(hole,Math.hypot(x-1.86,y-.94));
  if(Math.abs(x)<1.5){if(z>.035)front++;if(z<-.034)reverseCount++}
 }`);
 assert.ok(run('view.desk&&view.mode===36&&hole>.092&&front>100&&reverseCount>100'));
 assert.ok(run('passMesh.n.every(Number.isFinite)&&points.length===passMesh.n.length&&points.length===passMesh.c.length&&points.length===passMesh.e.length*3'));
});

test('the pass and both inspection slips retain per-pixel depth through a turn in Canvas',()=>{
 const {run}=game();
 const checks=run(`(()=>{
  p=newPilot('classic');mode='station';
  const depths=[];
  modelRenderer={begin(){},mesh(){},finish(depthTest){depths.push(depthTest)}};
  for(const [entry,promise] of [[nightGatePass,'warn'],[heronTag,'warn'],[heronTag,'roll']]){
   p.yardPromise=promise;
   counter.view={...notebookModel(entry,modelRenderer),el:{isConnected:true}};
   counter.heading=.08;counter.tilt=.08;counter.spin=false;
   viewerFrame(0);
   counter.view.turn={from:.08,tilt:.08,delta:Math.PI,time:0};
   viewerFrame(.29);viewerFrame(.29);
  }
  return depths;
 })()`);
 assert.deepEqual(Array.from(checks),Array(9).fill(true));
});

test('Slate freight stays clear of the apron, persists through a reload and leaves the orbit after an interruption',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'New Tokyo',port:'Shinagawa Station'});
 spawnLocal();stationPage('concourse');
 const fleet=()=>world.filter(e=>e.slateQueue!=null),q=fleet(),port=laneRoutePort(p.port),b=berthFrame(port);
 const initial=q[0].pos,visible=ui.innerHTML.includes('waiting for a crane');
 for(let i=0;i<200;i++){
   for(const e of q){
    updateNpcRoute(e,1);
    if(Math.abs(V.dot(V.unit(e.vel),V.basis(e.yaw,e.pitch)[2])-1)>.00001||
       Math.abs(V.dot(V.sub(e.pos,b.inside),b.basis[1]))<=e.r+20||
       q.some(other=>other!==e&&dist(e.pos,other.pos)<e.r+other.r))throw Error(e.name);
   }
 }
 const spot=q[0].pos.slice();save();startPilot('classic');`);
 assert.ok(run('visible&&q.length===4&&dist(initial,spot)>100&&dist(fleet()[0].pos,spot)<.001'));
 assert.ok(run('const diverted=fleet()[0];diverted.pos[0]+=70;!flySlateQueue(diverted,.1)&&diverted.slateQueue==null&&dist(diverted.pos,spot)>60'));
});

test('The loaded trolley clears the pressure collar throughout the traverse and bears on both rails',()=>{
 const {run}=game();
 run(`const dock=Landmarks.slateLandingWorks(),car=Landmarks.slateFreightTrolley();
 const track=t=>{let point;visitSlateLanding({pos:[0,0,0]},{mesh:(id,mesh,pos)=>{
   if(id==='slate-freight-trolley')point=pos;
 }},V.basis(),t);return point};
 const start=track(-Math.PI/.17),end=track(Math.PI/.17),span=dist(start,end);
 const body=contactTree(car),[cx,cy,cz]=track(0);
 const gaps=[];
 for(let y=body.lo[1];y<=1.1;y+=.25)for(let z=body.lo[2];z<=body.hi[2];z+=.25){
   const hit=meshContact(dock,V.add(start,[body.lo[0],y,z]),[1,0,0],span+body.hi[0]-body.lo[0]);
   if(hit)gaps.push([y,z]);
 }
 const tread=[-1,1].every(side=>{
   const rail=meshContact(dock,[cx,cy+3.2,cz+side*3.7],[0,-1,0],2);
   return rail&&Math.abs(rail.distance-.6)<.001;
 });`);
 assert.equal(run('span'),124);
 assert.equal(run('gaps.length'),0);
 assert.ok(run('tread'));
});
