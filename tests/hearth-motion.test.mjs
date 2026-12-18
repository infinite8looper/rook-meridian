import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// Capture the transforms sent to the renderer. A grip target alone can
// look correct even when IK leaves a straight elbow and a folded wrist.
function observe(){
 const {run}=game({startFree:false});
 run(`function boothPose(place,t,role,clock=t){
   const actor=hearthBarParty(place,t,'Kade','',t,clock).cast.find(a=>a.role===role);
   const parts={};
   renderer.mesh=(key,build,pos,scale,basis,material)=>{parts[key]={build,pos,scale,basis,material}};
   arrivalActor(actor,t);
   return [-1,1].map(side=>{
     const limb=k=>parts['arrival '+k+' '+role+side+' bar'];
     const hand=parts['resting hand crossed '+side]||parts['resting hand oak '+side]||parts['booth walking hand '+side]||parts['booth cup grip'];
     const upper=parts['arrival sleeve '+role+side+' booth'];
     const fore=parts['arrival forearm '+role+side+(actor.barCollar&&side===1?' rolled':' booth')];
     const head=parts['arrival head '+role+' booth'];
     return {upper,fore,hand,head,boot:limb('boot'),thigh:limb('thigh'),shin:limb('shin')};
   });
 }
 const degrees=(a,b)=>Math.acos(clamp(V.dot(a,b),-1,1))*180/Math.PI;`);
 return run;
}

test('Kade follows the moving admission band in head space as Rook presents it',()=>{
 const run=observe();
 const samples=run(`[2.14,2.38,2.61,3.03,4].map(t=>{
   let band,eyes,target;
   renderer.mesh=(key,build,p,s,a,m)=>{
     if(key==='arrival forearm rook1 rolled')band=mountToWorld([0,-.21,0],p,a,s);
     if(key!=='arrival head kade booth')return;
     eyes=m.eyes;
     const centre=mountToWorld([0,boothEyeHeight.kade,.096],p,a,s);
     target=V.unit(V.sub(band,centre));
     target=Math.asin(V.dot(target,a[1]));
   };
   const party=hearthBarParty('booth',t,'','',t,t);
   for(const actor of party.cast)arrivalActor(actor,t);
   const focus=party.cast.find(a=>a.role==='kade').watchBand;
   return {pitch:eyes[1],target,error:focus?dist(band,focus.at):null};
 })`);
 assert.ok(samples[0].pitch>0);
 for(let i=1;i<samples.length;i++){
   assert.ok(samples[i].error!==null&&samples[i].error<.0001);
   if(i<4)assert.ok(samples[i].pitch<samples[i-1].pitch);
   if(i>=3)assert.ok(samples[i].pitch<-.25&&Math.abs(samples[i].pitch-samples[i].target)<.001);
 }
});

test('the aisle and booth use the same planted legs, wrists and eyelines at the cut',()=>{
 const run=observe();
 const report=run(`(()=>{
   let gap=0,turn=0;
   for(const role of ['rook','kade']){
     const start=boothPose('aisle',7,role),end=boothPose('booth',0,role,7);
     for(const i of [0,1])for(const key of Object.keys(start[i])){
       const a=start[i][key],b=end[i][key];
       gap=Math.max(gap,dist(a.pos,b.pos));
       for(let j=0;j<3;j++)turn=Math.max(turn,degrees(a.basis[j],b.basis[j]));
     }
   }
   return {gap,turn};
 })()`);
 assert.ok(report.gap<.005&&report.turn<1,JSON.stringify(report));
});

test('both pilots keep elbow flexion, wrist bend and sideways deviation in range through the reach',()=>{
 const run=observe();
 const report=run(`(()=>{
   const stats={};
   for(const role of ['rook','kade']){
     let low=180,high=0,wrist=0,lateral=0,turn=0,seam=0,knee=0,boothTurn=0,handSpeed=0;
     for(const place of ['aisle','booth']){
       let prior;
       for(let frame=0;frame<=60*(place==='aisle'?7:5);frame++){
         const arms=boothPose(place,frame/60,role);
         arms.forEach(({upper,fore,hand,shin,thigh},i)=>{
           const elbow=degrees(upper.basis[1],fore.basis[1]);
           low=Math.min(low,elbow);high=Math.max(high,elbow);
           knee=Math.max(knee,degrees(shin.basis[1],thigh.basis[1]));
           const direction=V.unit(V.sub(hand.pos,fore.pos));
           wrist=Math.max(wrist,degrees(direction,hand.basis[2]));
           lateral=Math.max(lateral,Math.abs(90-degrees(direction,hand.basis[0])));
           seam=Math.max(seam,dist(hand.pos,mountToWorld([0,-.241,0],fore.pos,fore.basis,fore.scale)));
           if(prior)for(const key of ['upper','fore','hand','head']){
             // The trace of the relative rotation sees a twist about any axis.
             const a=arms[i][key],b=prior[i][key];
             const trace=a.basis.reduce((n,axis,j)=>n+V.dot(axis,b.basis[j]),0);
             const rotation=Math.acos(clamp((trace-1)/2,-1,1))*180/Math.PI;
             turn=Math.max(turn,rotation);
             if(place==='booth'){
               boothTurn=Math.max(boothTurn,rotation);
               if(key==='hand')handSpeed=Math.max(handSpeed,dist(a.pos,b.pos)*60);
             }
           }
         });
         prior=arms;
       }
     }
     stats[role]={low,high,wrist,lateral,knee,turn,seam,boothTurn,handSpeed};
   }
   return stats;
 })()`);
 for(const [role,s] of Object.entries(report)){
   const detail=role+' '+JSON.stringify(s);
   assert.ok(s.low>=21.99&&s.high<=138.01&&s.knee<105,detail);
   assert.ok(s.wrist<=35&&s.lateral<=17.01&&s.seam<1e-6,detail);
   assert.ok(s.turn<7&&s.boothTurn<6&&s.handSpeed<1.6,detail);
 }
});

test('the hanging fingers clear the oak corner and seat before reaching for the cup',()=>{
 const run=observe();
 const report=run(`(()=>{
   let seat=1,edge=1;
   for(let i=0;i<=120;i++){
     for(const {hand} of boothPose('booth',i/60,'rook')){
       const mesh=hand.build();
       // The curl begins later. The separate strap check exercises the
       // deformed fingers through contact with the handle.
       for(let j=0;j<mesh.p.length;j+=3){
         const [x,y,z]=mountToWorld(mesh.p.slice(j,j+3),hand.pos,hand.basis,hand.scale);
         if(Math.abs(z-20.30)<.875)edge=Math.min(edge,Math.max(x+13.88,y-.780));
         if(Math.abs(z-20.30)<.958&&Math.abs(x+13.56)<.355)seat=Math.min(seat,y-.524);
       }
     }
   }
   return {seat,edge};
 })()`);
 assert.ok(report.seat>.003&&report.edge>.003,JSON.stringify(report));
});
