import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the two pontoons cross open water outside the near tug lane',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const shared=portAtmospheres.industrial,channel=eisenmarkFairway(shared);
  const mesh=eisenmarkBargeMesh(),feet=mesh.points.filter(p=>p[1]===.3);
  let visible=0,clearance=Infinity;
  for(let i=-100;i<820;i++){
   const t=i/10,track=eisenmarkBargeTrack(t);
   for(const [s,,a] of feet){
    const [x,y]=bargeWaterPoint(track,s,a);
    if(x<100||x>960)continue;
    if(!portWaterContains(channel,x,y))return {t,x,y};
    visible++;
    // Bound the near boat by its surveyed route at this screen column.
    let lo=0,hi=1,p;
    for(let j=0;j<12;j++){
     const mid=(lo+hi)/2;
     p=harborVesselPose({...shared.boat,phase:0},mid*shared.boat.crossing*shared.boat.period);
     if(p.x>x)lo=mid;else hi=mid;
    }
    clearance=Math.min(clearance,p.y-y);
   }
  }
  return {visible,clearance,was:portWaterContains(shared,811,180),now:portWaterContains(channel,811,180)};
 })()`);
 assert.ok(result.visible>2500&&result.clearance>10,JSON.stringify(result));
 assert.equal(result.was,false);assert.equal(result.now,true);
});
test('the lighter turns through the survey, rides the waves and returns only outside the frame',()=>{
 const {run}=game();
 run(`const barge=eisenmarkBargeMesh(),w={survey:eisenmarkFairway(portAtmospheres.industrial).waterSurvey,phase:.5};
 const pose=t=>harborLoadedPose(eisenmarkBargeTrack(t),t,w,1,24,2.6);
 const view=t=>warehouseProjection(barge,pose(t),1);`);
 assert.ok(run("new Set(barge.faces.map(f=>JSON.stringify(f.ids.map(i=>barge.points[i])))).size===barge.faces.length"));
 assert.ok(run("pose(28).axes[2][2]<-.45&&pose(68).axes[2][2]>-.1"));
 assert.ok(run("pose(28).axes[1][0]!==pose(28.5).axes[1][0]"));
 assert.ok(run("view(83.99).every(([x])=>x<0)&&view(84).every(([x])=>x>1040)"));
 const limits=run("(()=>{const p=view(28);return [Math.min(...p.map(v=>v[0])),Math.max(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[1]))]})()");
 for(const [i,v] of [778,865,156,186].entries())assert.ok(Math.abs(limits[i]-v)<5,JSON.stringify(limits));
});
test('the cabin lamps travel with the near side and break up in moving water',()=>{
 const {run}=game();
 run(`const lighter=eisenmarkBargeMesh(),surface={survey:eisenmarkFairway(portAtmospheres.industrial).waterSurvey,phase:.5,sx:2,sy:2,x:0,y:0};
 // Skip the Canvas raster only. Project the real pose and let the frame
 // choose the visible lamps before checking their broken reflections.
 warehouseLaunchFrame=({mesh},pose)=>({points:warehouseProjection(mesh,pose,warehousePhotoScale)});
 function reflection(at,clock){
  const frame=eisenmarkBargeFrame({mesh:lighter},surface,at),hits=[];
  if(frame.lights.length!==2)throw Error('Expected two visible lamps');
  const ink={save(){},restore(){},fillRect(x,y,w,h){hits.push([x+w/2,y,this.globalAlpha])}};
  eisenmarkLampReflections(ink,frame,surface,clock);
  return hits;
 }`);
 const first=run('reflection(28,28)'),later=run('reflection(36,36)');
 assert.ok(first.length>0&&first.every(([x,y,a])=>x>800&&x<830&&y>182&&y<215&&a>=0&&a<=1));
 assert.ok(Math.max(...later.map(v=>v[0]))<Math.min(...first.map(v=>v[0])));
 assert.notDeepEqual(first,run('reflection(28,28.5)'));
 assert.deepEqual(first,run('reflection(28,28)'));
});
test('a repeatable wake reaches astern, fades and never draws a stripe across the pass boundary',()=>{
 const {run}=game();
 run(`const w={width:1040,height:124,x:0,y:148,sx:1,sy:1};
 const wash=t=>{
  w.wake=prepareHarborWake(w,{},true);w.wake.data.fill(128);
  eisenmarkBargeWash(w,t);
  return w.wake.data;
 };`);
 assert.ok(run("const pixels=wash(28);pixels.some(x=>x!==128)"));
 assert.ok(run("const repeat=wash(28);pixels.every((v,i)=>v===repeat[i])"));
 assert.ok(run("pixels.some((v,i)=>v!==128&&Math.floor(i/2)%520>440)"));
 assert.ok(run("pixels.every((v,i)=>v===128||Math.floor(i/2)%520>375)"));
 assert.ok(run("[83.99,84,84.2].every(t=>wash(t).every(x=>x===128))"));
});
