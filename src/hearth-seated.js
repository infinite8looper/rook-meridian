'use strict';
// The close-up and the wide view share the fitted seated wardrobe, contact
// targets and optical centre. The other counter (before Kade is invited)
// has its own standing pose. Never mix either person's arms between rigs.
const hearthSeated=(()=>{
 const path='assets/cast/handover-1.bin';
 const lightName=role=>'seated-'+role+'-1';
 let take,loading;
 // The seated file leaves out the code that keeps lamplight off the teeth,
 // the tongue and the lining. Without it the lining lit up as a pale chip at
 // the corner of Kade's mouth. Only the mouth has no texture around here.
 function shelterMouth({rest,uv,e,meta}){
  const lip=meta.joints['face-13'];
  for(let i=0;i<meta.vertices;i++){
   const j=3*i,depth=lip[2]-rest[j+2];
   if(uv[2*i]<0&&depth>0&&depth<.08&&Math.abs(rest[j]-lip[0])<.04&&Math.abs(rest[j+1]-lip[1])<.035)e[i]=-7.5;
  }
 }
 function install(bytes,decode){
  const length=new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true);
  let at=4+length;
  const shot=JSON.parse(decode(bytes.subarray(4,at)));
  if(shot.version!==1||shot.frames.length!==181)throw Error('Invalid seated take');
  for(const role of ['rook','kade']){
   const model=shot.cast[role],{meta}=model;
   if(meta.revision!==motorCast.revisions[role]||meta.vertices>500000)throw Error('Invalid seated cast');
   at=storyCast.unpack(model,bytes,at);
   shelterMouth(model);
   // Both hands have the same grip for the duration of this take.
   // The working hand lifts off the plate by moving at the wrist.
   storyCast.dress(model,role,'art/seated-'+role+'-1.webp');
  }
  if(at!==bytes.length)throw Error('Unexpected seated cast data');
  take=shot;
  return shot;
 }
 function preload(){
  if(take||loading||typeof fetch!=='function')return loading;
  for(const role of ['rook','kade'])Art.cache('art/seated-'+role+'-1.webp');
  const lists=['rook','kade'].map(role=>castLight.load('assets/cast/'+lightName(role)+'.bin'));
  loading=fetch(path).then(async response=>{
   if(!response.ok)throw Error('HTTP '+response.status);
   const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
   const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
   const [rook,kade]=await Promise.all(lists),{cast}=install(bytes,header=>new TextDecoder().decode(header));
   castLight.attach(cast.rook,rook);castLight.attach(cast.kade,kade);
  }).catch(error=>console.warn('Could not prepare the seated handover',error))
    .finally(()=>loading=null);
  return loading;
 }
 // Interpolate targets, never matrices or final mesh positions. The
 // clavicle and two arm segments are solved again on every display tick.
 function blend(a,b,f){
  if(typeof a==='number')return a+(b-a)*f;
  if(!a||typeof a!=='object')return a;
  const fitted=Array.isArray(a)?[]:{};
  for(const key of Object.keys(a))fitted[key]=blend(a[key],b[key],f);
  return fitted;
 }
 function bench(){
  const m=Landmarks.hearthMotorPool().bench,p=m.p.slice();
  const keys=Object.keys(m.fixtures);
  for(const [i,key] of keys.entries()){
   const [pivot,scale,delta]=take.fixtures[key];
   const stop=m.fixtures[keys[i+1]]??p.length;
   for(let j=m.fixtures[key];j<stop;j++){
    const axis=j%3;
    p[j]+=(1-scale)*(pivot[axis]-p[j])+delta[axis];
   }
  }
  for(let j=0;j<p.length;j+=3)p[j]+=take.benchShift;
  return {...m,p};
 }
 function stage(room,record,view){
  const {frames,lamps,benchShift,camera,cast}=take;
  const offer=hearthMeetings.outfit.length;
  const age=record.outfit===offer?view.age:record.outfit<offer?0:
   Number.isFinite(view.passStart)?view.clock-view.passStart:3;
  const frame=clamp(age*60,0,180),lo=Math.floor(frame);
  const {actors,tag}=blend(frames[lo],frames[Math.min(180,lo+1)],frame-lo);
  // Frame 180 catches the lift in motion. Continue the outgoing velocity
  // before lowering the fingers onto bare metal between the clasp and mug.
  if(age>3){
   const ramp=(a,b)=>smoothStep(clamp((age-a)/(b-a),0,1));
   const hand=actors.kade,arm=hand.marks.arms[1];
   const prev=frames[179].actors.kade;
   const t=clamp((age-3)/.85,0,1);
   const travel=(x,v,end)=>x+(end-x)*smoothStep(t)+(x-v)*51*t*(1-t)**2;
   for(const i of [0,2])hand.pad[i]=travel(hand.pad[i],prev.pad[i],i===0?99.848:3.299);
   hand.pad[1]+=(.9793-hand.pad[1])*ramp(3.16,3.91);
   arm.aim=travel(arm.aim,prev.marks.arms[1].aim,2.36);
   arm.pitch=travel(arm.pitch,prev.marks.arms[1].pitch,-.195);
   arm.roll=travel(arm.roll,prev.marks.arms[1].roll,-.127);
   // Transfer the load back through the shoulder rather than leaving
   // the upper body stretched over the plate after the hand comes back.
   const start=frames[0].actors;
   for(const key of ['clavicle','elbow','swivel'])
    arm[key]=blend(arm[key],start.kade.marks.arms[1][key],ramp(3.02,3.96));
   for(const key of ['chest','belt'])
    hand.marks[key]=blend(hand.marks[key],start.kade.marks[key],ramp(3.1,4.15));
   for(const role of ['rook','kade']){
    const delay=role==='rook'?.38:0;
    const a=actors[role],home=start[role];
    a.look=blend(a.look,home.look,ramp(3.64+delay,3.98+delay));
    for(const key of ['head','neck'])
     a.marks[key]=blend(a.marks[key],home.marks[key],ramp(3.75+delay,4.58+delay));
   }
  }
  room.tag=tag;room.benchShift=benchShift;room.lamps=lamps;
  const mode=record.bayView||'bench';
  if(!room.camera.inspectFitter&&(mode==='pair'||mode==='bench'&&record.outfit!==2)){
   const wide=mode==='bench';
   // Preserve both faces in narrower desktop and tablet viewports.
   const surface=renderer.canvas;
   const aspect=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9;
   const framing=Math.max(wide?1.22:1,Math.min(1.46,1.72/aspect));
   room.camera={...camera,fov:2*Math.atan(Math.tan(camera.fov/2)*framing),closeupDetail:true};
  }else if(mode==='tag'){
   room.camera=lookAt(V.add(tag,[.53,.43,.08]),tag,.56);
   room.camera.closeupDetail=true;
  }
  for(const a of room.cast){
   a.eye=room.camera.eye;
   if(!actors[a.role])continue;
   Object.assign(a,actors[a.role],{fitted:cast[a.role],sight:null,fold:0,settle:0});
   // Reserve small, independent neck movements for conversation.
   // Never perturb the calibrated reach or slip the planted fingertips.
   if(record.outfit<offer||age>4.96){
    const weight=record.outfit<offer?1:smoothStep(clamp((age-4.96)/.6,0,1));
    const t=view.clock*1.68+a.phase*13;
    a.marks.head[1]+=weight*(.012*Math.sin(t)+.022*(a.jaw||0));
    a.marks.head[0]+=weight*.013*Math.cos(t*.73);
   }
   if(a.role==='kade'&&a.speech){
    const seal=Math.min(1,(a.speech.press||0)/.7);
    a.jaw=Math.min(.92,a.jaw*1.67+.075+.049*seal);
   }
  }
  return room;
 }
 return {install,preload,ready:()=>!!take,cast:()=>take?.cast,bench,stage,path,lightName};
})();
