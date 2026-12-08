import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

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
