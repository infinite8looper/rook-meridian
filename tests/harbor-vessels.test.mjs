import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Copperfield crest pass retains reflected lamps and the masked edge of the quay',()=>{
 const {run}=game();
 const rows=run(`(()=>{
  const width=4,height=11,n=4*width*height;
  const photo=new Uint8ClampedArray(n).fill(40),mask=new Uint8ClampedArray(n);
  for(let i=3;i<n;i+=4)mask[i]=255;
  const at=(x,y)=>4*(y*width+x);
  const row=at(0,5);
  photo.set([160,160,160,255,175,125,75,255,160,160,160,255,160,160,160,255],row);
  mask[at(2,1)+3]=0;mask[at(3,5)+3]=0;
  liftPaintedCrests(photo,mask,width,height,1);
  return Array.from(photo.slice(row,row+16));
 })()`);
 assert.ok(rows[0]<85&&rows[0]===rows[1]&&rows[1]===rows[2]);
 assert.deepEqual(Array.from(rows.slice(3)),[255,175,125,75,255,160,160,160,255,160,160,160,255]);
});

for(const [key,heading] of [['industrial',-1],['ember-rest',1]]){
 test(key+' boat follows its painted bow and grows according to water depth',()=>{
  const {run}=game();
  assert.ok(run(`const profile=portAtmospheres[${JSON.stringify(key)}],b={...profile.boat,phase:0};
   const at=u=>harborVesselPose(b,u*b.crossing*b.period);
   const mid=at(.5),later=at(.51),bow=harborWaterline(b,mid,b.bow),stern=harborWaterline(b,mid,b.stern);
   const water=[.25,.4,.55,.7].every(u=>{const p=at(u);return portWaterContains(profile,p.x,p.y)});
   water&&Math.sign(bow[0]-stern[0])===${heading}&&Math.sign(later.x-mid.x)===${heading}&&later.size>mid.size&&
   Math.abs(mid.size/later.size-(mid.y-b.horizon)/(later.y-b.horizon))<1e-7&&harborVesselPose(b,b.period*.92)===null`));
 });
 test(key+' water keeps a spreading wake behind the travelling stern and clears during the quiet interval',()=>{
  const {run}=game();assert.ok(run(`
   const b={...portAtmospheres[${JSON.stringify(key)}].boat,phase:0},t=b.crossing*b.period*.5,current=harborVesselPose(b,t),stern=harborWaterline(b,current,b.stern);
   let points=[];const ctx={beginPath(){},moveTo:(x,y)=>points.push([x,y]),quadraticCurveTo(){},stroke(){},ellipse(){},fill(){}};
   paintHarborWake(ctx,b,t,current);
   const trails=points.filter(([x])=>b.bowDirection*(x-stern[0])<0),old=trails.filter(([x])=>Math.abs(x-stern[0])>65);
   const quietTime=b.period*.91,previous=points.length;paintHarborWake(ctx,b,quietTime,null);
   points.length===previous&&trails.length>70&&old.length>12&&Math.max(...old.map(([x,y])=>Math.abs(y-stern[1]-current.slope*(x-stern[0]))))>2`));
 });
}

test('the bowed hulls, reflected sections and stern emitters use the water pose on both headings',()=>{
 const {run}=game();
 for(const key of ['industrial','ember-rest']){
  assert.ok(run(`(()=>{
   const profile=portAtmospheres[${JSON.stringify(key)}],b={...profile.boat,phase:0};
   const water={survey:profile.waterSurvey,pw:profile.size[0],phase:.73};
   const t=b.period*b.crossing/2,flat=harborVesselPose(b,t),floating=harborVesselPose(b,t,water);
   const later=harborVesselPose(b,t+.4,water),j=b.waterline.length>>1;
   const center=harborWaterline(b,floating,b.waterline[j]);
   const bow=harborWaterline(b,floating,b.bow),stern=harborWaterline(b,floating,b.stern);
   const rawBow=harborWaterline(b,flat,b.bow),rawStern=harborWaterline(b,flat,b.stern);
   const centerAgain=harborWaterline(b,harborVesselPose(b,t,water),b.waterline[j]);
   return Math.abs(floating.pitch)>.0001&&floating.pitch!==later.pitch
    &&Math.abs((bow[1]-rawBow[1])-(stern[1]-rawStern[1]))>.01
    &&Math.abs(Math.hypot(bow[0]-stern[0],bow[1]-stern[1])-Math.hypot(rawBow[0]-rawStern[0],rawBow[1]-rawStern[1]))<1e-8
    &&center[1]>Math.min(bow[1],stern[1])&&center.join()===centerAgain.join()
    &&b.waterline.every(([x,y])=>Math.abs(harborHullDepth(b,x)-y)<1e-8);
  })()`));
 }
});

test('harbor shadows follow the painted sun, stay at the waterline, and clip before they cross the camera',()=>{
 const {run}=game();
 for(const key of ['industrial','ember-rest']){
  const result=run(`(()=>{
   const profile=portAtmospheres[${JSON.stringify(key)}],s=profile.waterSurvey;
   const [sunX,sunY,radius]=s.solarDisc,bottom=profile.size[1];
   const x=sunX-180,foot=s.horizon+42,tip=foot-10;
   const base=[[x-3,foot,foot],[x,tip,foot],[x+3,foot,foot]];
   const cast=(v,dx=0)=>harborSolarOutline(v,sunX+dx,sunY,s.horizon,bottom);
   const full=cast(base),left=cast(base,-radius),right=cast(base,radius);
   const throughCamera=cast([base[0],[x,foot-90,foot],base[2]]);
   const outside=cast(base.map(([u,v,f])=>[u,v-90,f]));
   return {grounded:full[0][0]===x-3&&full[0][1]===foot&&full[2][0]===x+3,
    downSun:full[1][0]<x&&full[1][1]>foot&&Math.abs((full[1][0]-sunX)*(tip-sunY)-(full[1][1]-sunY)*(x-sunX))<1e-7,
    penumbra:left[0][0]===right[0][0]&&left[1][0]>right[1][0],
    clipped:throughCamera.length===4&&throughCamera.every(p=>p.every(Number.isFinite)&&p[1]<=bottom)&&throughCamera.some(p=>p[1]===bottom),
    outside:outside.length};
  })()`);
  assert.deepEqual({...result},{grounded:true,downSun:true,penumbra:true,clipped:true,outside:0});
 }
});

test('Copperfield wake slopes follow the stern, spread after passage and vanish between crossings',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const profile=portAtmospheres.industrial,b={...profile.boat,phase:0};
  const w={x:0,y:190,width:1040,height:76,sx:1,sy:1,pw:1040,survey:profile.waterSurvey,phase:.4};
  const wake=w.wake=prepareHarborWake(w,b),t=b.period*b.crossing*.5;
  const stern=harborWaterline(b,harborVesselPose(b,t,w),b.stern);
  function energy(x,y){const f=[0,0,0];sampleHarborWake(w,x,y-w.y,f);return Math.hypot(...f)}
  function band(x,y){
   return Array.from({length:41},(_,i)=>energy(x,y-20+i)).filter(v=>v>.1).length;
  }
  updateHarborWake(w,t);
  const x=stern[0]+2,y=stern[1],fresh=band(x,y),ahead=band(stern[0]-35,y);
  const snapshot=wake.data.slice();
  updateHarborWake(w,t+3);
  const spreading=band(x,y);
  updateHarborWake(w,t);
  const replay=snapshot.every((v,i)=>v===wake.data[i]);
  updateHarborWake(w,b.period*.96);
  return {fresh,ahead,spreading,replay,cleared:!wake.active&&wake.data.every(v=>v===128)};
 })()`);
 assert.equal(result.ahead,0);
 assert.ok(result.fresh>0&&result.spreading>result.fresh);
 assert.ok(result.replay&&result.cleared);
});

test('Copperfield bow bends the water beside the forward hull and sheds foam that lags behind',()=>{
 const {run}=game();
 const measured=run(`(()=>{
  const profile=portAtmospheres.industrial,b={...profile.boat,phase:0},t=47.06;
  const w={x:0,y:190,width:1040,height:76,sx:1,sy:1,pw:1040,survey:profile.waterSurvey,phase:.4};
  const wake=w.wake=prepareHarborWake(w,b);
  function slopes(time){
   wake.active=false;wake.data.fill(128);addHarborBowWave(w,time);return wake.data.slice();
  }
  const field=slopes(t),contact=harborBowContact(b,t,w);
  const near=field.some(v=>v>140),far=field.some(v=>v<116);
  const bounded=field.every((v,i)=>{
   if(v===128)return true;
   const x=(Math.floor(i/2)%wake.width+.5)*w.width/wake.width;
   const aft=contact.dir*(contact.x-x)/contact.pose.size;
   return aft>=-1.7&&aft<=contact.run;
  });
  function foam(time){
   const crests=[];
   let start;
   const ctx={save(){},restore(){},beginPath(){},moveTo(x){start=x},lineTo(){},quadraticCurveTo(){crests.push(start)},stroke(){}};
   paintHarborBowFoam(ctx,b,time,w);return crests;
  }
  const first=foam(t),later=foam(t+.1),laterBow=harborBowContact(b,t+.1,w);
  const lag=Math.abs(later[4]-first[4])/Math.abs(laterBow.x-contact.x);
  const stopped={...b,route:b.route.map(([x,y])=>[0,y])};
  slopes(t+2);const restored=slopes(t);
  return {near,far,bounded,lag,packets:first.length,
   replay:field.every((v,i)=>v===restored[i])&&first.join()===foam(t).join(),
   resting:harborBowContact(stopped,t,w)===null,
   quiet:slopes(b.period*.95).every(v=>v===128)&&!wake.active&&foam(b.period*.95).length===0};
 })()`);
 assert.ok(measured.near&&measured.far&&measured.bounded);
 assert.ok(measured.packets>=8&&measured.lag<.2);
 assert.ok(measured.replay&&measured.resting&&measured.quiet);
});

test('the moored recorder measures the travelling water at its float and resumes between crests',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const profile=portAtmospheres.industrial,boat={...profile.boat,phase:0};
  const w={x:134,y:334,width:2038,height:263,sx:2172/1040,sy:724/347,pw:1040,survey:profile.waterSurvey,phase:2.052};
  w.wake=prepareHarborWake(w,boat,true);
  function sample(t){
   updateHarborWake(w,t);addHarborBowWave(w,t);
   const pose=copperfieldGaugePose(w,t),grid=w.wake.elevation;
   w.wake.elevation=null;const quiet=copperfieldGaugePose(w,t);w.wake.elevation=grid;
   if(pose.center[0]!==quiet.center[0]||pose.center[2]!==quiet.center[2])throw Error('Mooring moved');
   return [pose.center[1]-quiet.center[1],V.len(V.sub(pose.axes[1],quiet.axes[1]))];
  }
  let low=0,high=boat.crossing*boat.period-.01;
  for(let i=0;i<20;i++){
   const mid=(low+high)/2,p=harborVesselPose(boat,mid,w);
   if(harborWaterline(boat,p,boat.stern)[0]>643)low=mid;else high=mid;
  }
  const near=(low+high)/2,quiet=sample(near),pass=[];
  for(let i=0;i<40;i++)pass.push(sample(near+i*.25));
  const clear=sample(near+25);w.wake=prepareHarborWake(w,boat,true);
  const restored=sample(near+7);
  return {quiet,clear,high:Math.max(...pass.map(x=>x[0])),tilt:Math.max(...pass.map(x=>x[1])),
   restored:restored.every((v,i)=>v===pass[28][i]),ambient:copperfieldGaugePose(w,near).center[1]!==copperfieldGaugePose(w,near+.5).center[1]};
 })()`);
 assert.deepEqual(Array.from(result.quiet),[0,0]);
 assert.deepEqual(Array.from(result.clear),[0,0]);
 assert.ok(result.high>.05&&result.tilt>.05);
 assert.ok(result.restored&&result.ambient);
});
