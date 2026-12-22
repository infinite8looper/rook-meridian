'use strict';
// The close-up and the wide view share the fitted seated wardrobe, contact
// targets and optical centre. The other counter (before Kade is invited)
// has its own standing pose. Never mix either person's arms between rigs.
const hearthSeated=(()=>{
 const path='assets/cast/handover-1.bin';
 let take,loading;
 function install(bytes,decode){
  const length=new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true);
  let at=4+length;
  const shot=JSON.parse(decode(bytes.subarray(4,at)));
  if(shot.version!==1||shot.frames.length!==181)throw Error('Invalid seated take');
  for(const role of ['rook','kade']){
   const model=shot.cast[role],{meta,fields}=model;
   const size=meta.vertices;
   if(meta.revision!==motorCast.revisions[role]||size>500000)throw Error('Invalid seated cast');
   for(const [name,kind,count,scale] of fields){
    const Type={Uint8Array,Uint16Array,Int32Array,Uint32Array,Int16Array}[kind];
    const width=Type.BYTES_PER_ELEMENT;
    if(at+width*count>bytes.length)throw Error('Incomplete seated cast');
    const values=new Type(count),raw=new Uint8Array(values.buffer);
    for(let n=0;n<width;n++)for(let i=n;i<raw.length;i+=width)raw[i]=bytes[at++];
    if(scale===1)model[name]=values;
    else{
     const decoded=new Float32Array(count);
     for(let i=0;i<count;i++)decoded[i]=values[i]/scale;
     model[name]=decoded;
    }
   }
   const {castShorts,uv,e,rest}=model,castIndex=new Uint32Array(castShorts.length);
   let next=0;
   for(const [base,count] of meta.batches){
    const stop=next+count;
    for(;next<stop;next++){
     const index=base+castShorts[next];
     if(index>=size)throw Error('Invalid seated triangle');
     castIndex[next]=index;
    }
   }
   if(next!==castShorts.length||rest.length!==3*size)throw Error('Invalid seated mesh');
   model.role=role;
   model.mesh={p:new Float32Array(size*3),n:new Float32Array(size*3),c:new Float32Array(size*3),
    castIndex,castShorts,castBatches:meta.batches,castRevision:0,study:meta.study,openCloth:true,
    surfaceAtlas:'art/seated-'+role+'-1.webp',uv,e};
   // Both hands have the same grip for the duration of this take.
   // The working hand lifts off the plate by moving at the wrist.
   model.xyz=rest;
   model.support={rest};
   model.press={rest,end:rest,side:model.side};
  }
  if(at!==bytes.length)throw Error('Unexpected seated cast data');
  take=shot;
  return shot;
 }
 function preload(){
  if(take||loading||typeof fetch!=='function')return loading;
  for(const role of ['rook','kade'])Art.cache('art/seated-'+role+'-1.webp');
  loading=fetch(path).then(async response=>{
   if(!response.ok)throw Error('HTTP '+response.status);
   const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
   const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
   install(bytes,header=>new TextDecoder().decode(header));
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
 return {install,preload,ready:()=>!!take,bench,stage,path};
})();
