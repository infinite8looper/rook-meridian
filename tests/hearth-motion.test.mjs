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
     const centre=mountToWorld([0,boothEyeHeight.kade,boothEyeDepth.kade],p,a,s);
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

test('Rook tracks Kade’s eyes in the tilted head frame as they lean and speak',()=>{
 const run=observe();
 const samples=run(`[1.6,2,2.52,4,8,12.4].map((t,i)=>{
   const take=i%2?hearthMeetings.bar[2]:['',''];
   const heads=[];
   renderer.mesh=(key,b,p,s,a,m)=>{
     if(!key.startsWith('arrival head ')||!key.endsWith(' booth'))return;
     const role=key.includes('rook')?'rook':'kade';
     heads.push({a,eyes:m.eyes,at:mountToWorld([0,boothEyeHeight[role],boothEyeDepth[role]],p,a,s)});
   };
   const party=hearthBarParty('booth',t,...take,1.4,t+7);
   if(heads.length)throw Error('measuring a look target should not draw the actor');
   for(const actor of party.cast.filter(a=>a.boothPortrait))arrivalActor(actor,party.age);
   const [rook,kade]=heads,ray=V.unit(V.sub(kade.at,rook.at));
   const [x,y,z]=rook.a.map(axis=>V.dot(axis,ray));
   return [rook.eyes[0]-clamp(Math.atan2(x,z),-.42,.42),rook.eyes[1]-Math.asin(y)];
 })`);
 for(const [yaw,pitch] of samples)assert.ok(Math.hypot(yaw,pitch)<.001,JSON.stringify({yaw,pitch}));
});

test('Kade’s lashes stay rooted in the moving upper eyelids and sweep down on closure',()=>{
 const run=observe();
 const report=run(`(()=>{
   const m=Landmarks.boothHead('kade'),skin=new DeckJointSkin(m);
   const first=m.e.indexOf(-7.5),last=m.e.lastIndexOf(-7.5)+1;
   if(first<0||(last-first)%9)throw Error('incomplete lash ribbons');
   // Find actual edges of the upper eyelid in the fitted surface.
   const edges=[];
   for(let i=0;i<hearthHeadFaces.length;i+=3)for(let j=0;j<3;j++){
     const a=i+j,b=i+(j+1)%3;
     if([a,b].every(k=>m.uv[2*k]>.44&&m.uv[2*k]<.455&&m.p[3*k+1]>.153))edges.push([a,b]);
   }
   let gap=0,least=Infinity;
   const tips=[],count=[0,0];
   for(const blink of [0,.197,.4,.69,.32,0]){
     const p=skin.pose([0,0,0,1],1,{jaw:.47,blink}).p;
     const read=i=>p.slice(3*i,3*i+3);
     const rim=edges.map(([a,b])=>[read(a),V.sub(read(b),read(a))]);
     for(let i=first;i<last;i+=9){
       const root=V.mix(read(i),read(i+1),.5),tip=read(i+8);
       const d=Math.min(...rim.map(([a,v])=>{
         const t=clamp(V.dot(V.sub(root,a),v)/V.dot(v,v),0,1);
         return dist(root,V.add(a,V.mul(v,t)));
       }));
       gap=Math.max(gap,d);
       if(!tips[i]){tips[i]=tip;count[Number(root[0]>0)]++}
       if(blink===.69)least=Math.min(least,tips[i][1]-tip[1]);
       if(blink===0&&dist(tips[i],tip)>1e-6)throw Error('lash drift after blink');
     }
   }
   return {gap,least,count};
 })()`);
 assert.ok(report.count.every(n=>n>=30)&&report.gap<.0002&&report.least>.003,JSON.stringify(report));
});

test('Kade’s lids follow the band without changing her blink cues',()=>{
 const run=observe();
 const samples=run(`[2.14,2.55,4].map(t=>{
   const actor=hearthBarParty('booth',t,'','',0,t).cast.find(a=>a.role==='kade');
   const cue=actor.performance.blink;
   let blink;
   renderer.mesh=(key,b,p,s,a,m)=>{if(key==='arrival head kade booth')blink=m.performance.blink};
   arrivalActor(actor,t);
   return {blink,cue,after:actor.performance.blink};
 })`);
 for(const s of samples)assert.equal(s.after,s.cue);
 assert.equal(samples[0].blink,0);
 assert.equal(samples[1].blink,.69);
 assert.ok(samples[2].blink>.10&&samples[2].blink<.20);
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

test('Rook carries the jacket over the table without folding the shoulder inside out',()=>{
 const run=observe();
 const stats=run(`(()=>{
   renderer.canvas={width:1672,height:941};
   const {camera}=hearthBarParty('booth',4,'','',0,4);
   const [,up,forward]=camera.basis,f=470.5/Math.tan(camera.fov/2);
   let clearance=1,join=0,rotation=0;
   const tops=[];
   for(let frame=0;frame<=240;frame++){
     const t=frame/60;
     for(const {upper,fore} of boothPose('booth',t,'rook')){
       const q=upper.material.shoulder;
       if(q.length!==4||Math.abs(Math.hypot(...q)-1)>1e-6)throw Error('bad sleeve rotation');
       rotation=Math.max(rotation,2*Math.acos(q[3]));
       join=Math.max(join,dist(fore.pos,mountToWorld([0,-.295,0],upper.pos,upper.basis,upper.scale)));
       // The rolled cuff must lift before it crosses the near edge.
       // Check every frame up to first contact, before compression.
       if(t>1.5&&t<2.28&&!fore.material.cuffPlane){
         const {pos,scale,basis}=fore,p=fore.build.p;
         for(let i=0;i<p.length;i+=3){
           const coord=k=>pos[k]+scale*(p[i]*basis[0][k]+p[i+1]*basis[1][k]+p[i+2]*basis[2][k]);
           if(coord(0)<=-13.88)clearance=Math.min(clearance,coord(1)-.78);
         }
       }
       if(frame!==240)continue;
       const p=new DeckJointSkin(upper.build).pose(q).p;
       let top=941;
       for(let i=0;i<p.length;i+=3){
         const v=V.sub(mountToWorld(p.slice(i,i+3),upper.pos,upper.basis,upper.scale),camera.eye);
         top=Math.min(top,470.5-f*V.dot(up,v)/V.dot(forward,v));
       }
       tops.push(top);
     }
   }
   return {clearance,join,rotation,tops};
 })()`);
 const info=JSON.stringify(stats);
 assert.ok(stats.join<1e-6&&stats.clearance>.003&&stats.clearance<.05,info);
 assert.ok(stats.rotation>.2&&stats.rotation<.58,info);
 assert.ok(stats.tops.length===2&&stats.tops.every(y=>y>320&&y<365),info);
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
