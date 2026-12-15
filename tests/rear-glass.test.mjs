import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

test('forward labels clear both raised banks in a banked landscape phone and on the scaled glass',()=>{
 const run=game();
 run(`globalThis.matchMedia=()=>({matches:true});
 const im={};windshieldMasks.set(im,new Uint16Array(161*91));
 for(const kind of ['courier','fighter','scout']){
  const fit={frame:kind,seat:0,zoom:1};
  for(const [w,h] of [[667,375],[844,390],[2100,1100]]){
   const plate={fit,im,width:w,height:h,left:-w/2,top:-h/2,roll:.022};
   const type=auxiliaryLayout(w,h,fit);
   plate.controls=projectorControls(plate,type);
   if(w<1000&&plate.controls.length<2)throw Error('Missing '+kind+' switches');
   const view=projectorLayout(w,h,plate),frame=view?.frame||plate;
   const clear=windshieldBox(view?.w||w,view?.h||h,frame);
   for(const [x,y,span,high] of plate.controls){
    const u=((x+span/2)/700-.5)*frame.width,v=((y+high/2)/394-.5)*frame.height;
    const X=u*Math.cos(frame.roll)-v*Math.sin(frame.roll),Y=u*Math.sin(frame.roll)+v*Math.cos(frame.roll);
    if(clear(X+frame.width/2,Y+frame.height/2,10,5))throw Error('Label behind '+kind+' bank');
   }
   if(!clear(frame.width/2,frame.height*.21,12,4))throw Error('Glass blocked');
  }
 }`);
});

test('the rear projection keeps the first extreme vertex for all eight bearings and skips empty ribs',()=>{
 const run=game();
 assert.equal(run(`(()=>{
  const samples=[Models.ship(30),Models.ship(15),{p:[1,0,1,1,0,1.1,-1,0,8,0,1,8]},{p:[0,0,0]}];
  for(const m of samples){
   const rows=hullWireSections(m);
   if(rows!==hullWireSections(m))return false;
   const points=[];
   for(let i=0;i<m.p.length;i+=3)points.push(m.p.slice(i,i+3));
   const lo=Math.min(...points.map(p=>p[2])),hi=Math.max(...points.map(p=>p[2]));
   let row=0;
   for(let r=0;r<6;r++){
    const rib=points.filter(p=>Math.min(5,Math.floor(6*(p[2]-lo)/Math.max(.0001,hi-lo)))===r);
    if(!rib.length)continue;
    for(let j=0;j<8;j++){
     const angle=j*Math.PI/4,score=p=>p[0]*Math.cos(angle)+p[1]*Math.sin(angle);
     const point=rib.reduce((a,b)=>score(b)>score(a)?b:a);
     if(!point.every((v,k)=>v===rows[row][j][k]))return false;
    }
    row++;
   }
   if(rows.length!==row)return false;
  }
  return true;
 })()`),true);
});

test('rear glass warms once per plate, yielding between the label and wire masks',async()=>{
 const run=game();
 await run(`(async()=>{
  const jobs=[],marks=[],fit=cockpitFit(ship()),im={naturalWidth:1600,decode:async()=>marks.push('decode')};
  globalThis.requestIdleCallback=fn=>jobs.push(fn);
  windshieldMask=image=>{windshieldMasks.set(image,true);marks.push('glass')};
  projectorMask=frame=>{if(!frame.aft||frame.im!==im||frame.fit!==fit)throw Error('Wrong seat');projectorMasks.set(frame.im,true);marks.push('shell')};
  const pending=prepareFlightGlass(im,fit,true);
  await prepareFlightGlass(im,fit,true);
  if(jobs.length!==1||marks.join()!=='decode')throw Error('Repeated or eager work');
  jobs.shift()();await Promise.resolve();
  if(jobs.length!==1||marks.join()!=='decode,glass')throw Error('Masks ran together');
  jobs.shift()();await pending;await prepareFlightGlass(im,fit,true);
  if(jobs.length||marks.join()!=='decode,glass,shell')throw Error('Redundant mask');
 })()`);
});

test('a failed decode or a pilot leaving during preparation releases the pending plate',async()=>{
 const run=game();
 assert.ok(await run(`(async()=>{
  const fit=cockpitFit(ship()),im={naturalWidth:1440,decode:async()=>{throw Error('No image')}};
  await prepareFlightGlass(im,fit,true);
  if(flightGlassPending.has(im))return false;
  im.decode=async()=>{};
  globalThis.requestIdleCallback=fn=>{p=null;fn()};
  await prepareFlightGlass(im,fit,true);
  return !flightGlassPending.has(im)&&!windshieldMasks.has(im)&&!projectorMasks.has(im);
 })()`));
});

test('the docked forward plate prepares both masks and its finish on separate idle turns',async()=>{
 const run=game();
 await run(`(async()=>{
  p.port='Pueblo Station';
  const jobs=[],marks=[],fit=cockpitFit(ship()),im={naturalWidth:1600,decode:async()=>{}};
  globalThis.requestIdleCallback=fn=>jobs.push(fn);
  windshieldMask=image=>{windshieldMasks.set(image,true);marks.push('glass')};
  projectorMask=frame=>{if(frame.aft!==false||frame.im!==im||frame.fit!==fit)throw Error('Wrong seat');projectorMasks.set(frame.im,true);marks.push('shell')};
  coatedCanopy=(image,f)=>{if(image!==im||f!==fit)throw Error('Wrong canopy');marks.push('paint')};
  const pending=prepareFlightGlass(im,fit,false);
  await Promise.resolve();
  for(const step of ['glass','shell','paint']){
   if(jobs.length!==1)throw Error('Expected an idle callback for '+step);
   jobs.shift()();await Promise.resolve();
   if(marks.pop()!==step||marks.length)throw Error('Preparation order');
  }
  await pending;
  if(jobs.length||flightGlassPending.has(im))throw Error('Preparation pending');
 })()`);
});

test('a late worker keeps the pilot’s active stencil and releases unused bitmaps',async()=>{
 const run=game();
 assert.ok(await run(`(async()=>{
  const fit=cockpitFit(ship()),im={src:'deck.webp'},jobs=[];
  let closed=0,stopped=0;
  document.baseURI='https://example.org/game/';
  globalThis.URL=class{constructor(path){this.path=path}};
  globalThis.Worker=class{
   constructor(url){if(url.path!=='src/glass-worker.js')throw Error('Wrong worker');jobs.push(this)}
   terminate(){stopped++}
   postMessage(message){this.message=message}
  };
  const layer={close(){closed++}},shell={edge:layer,core:layer,sight:layer,field:layer,metal:layer};
  const plot={},send=(index,glass)=>jobs[index].onmessage({data:{glass,shell,plot:index?null:plot}});
  const first=warmGlassStencils(im,fit,false,()=>true);
  if(jobs[0].message.deck!==flightDecks[fit.frame]||jobs[0].message.aft)return false;
  const vertices=Models.ship(ship().model,ship().livery).p;
  if(!vertices.length||jobs[0].message.points.length!==vertices.length||jobs[0].message.points===vertices)return false;
  send(0,1);await first;
  if(projectorMasks.get(im)!==shell||windshieldMasks.get(im)!==1||hullPlot(ship())!==plot)return false;
  const rear={src:'rear.webp'},second=warmGlassStencils(rear,fit,true,()=>true);
  projectorMasks.set(rear,'active');send(1,2);await second;
  if(projectorMasks.get(rear)!=='active'||!jobs[1].message.aft||jobs[1].message.points)return false;
  const third=warmGlassStencils(im,fit,false,()=>false);
  send(2,3);await third;
  return stopped===3&&closed===10&&windshieldMasks.get(im)===1;
 })()`));
});

test('an unavailable worker releases the idle fallback for the forward and rear plates',async()=>{
 const run=game();
 assert.ok(await run(`(async()=>{
  const fit=cockpitFit(ship());p.port='station';
  let terminated=0,prepared=0;
  globalThis.OffscreenCanvas=class{transferToImageBitmap(){}};
  globalThis.URL=class{};
  globalThis.Worker=class{
   postMessage(){this.onmessage({data:null})}
   terminate(){terminated++}
  };
  globalThis.requestIdleCallback=fn=>fn();
  windshieldMask=im=>{windshieldMasks.set(im,true);prepared++};
  projectorMask=frame=>{projectorMasks.set(frame.im,true);prepared++};
  coatedCanopy=()=>{};
  for(const aft of [false,true]){
   const im={src:'deck.webp',naturalWidth:1440,decode:async()=>{}};
   await prepareFlightGlass(im,fit,aft);
   if(flightGlassPending.has(im))return false;
  }
  return terminated===2&&prepared===4;
 })()`));
});

test('the home deck prepaints its own courier levers and drops pending work on pilot selection',async()=>{
 const run=game();
 assert.ok(await run(`(async()=>{
  mode='home';p=null;
  const fit=cockpitFit(ship()),marks=[];
  globalThis.requestIdleCallback=fn=>fn();
  windshieldMask=()=>{};
  projectorMask=()=>{};
  coatedCanopy=(im,fit)=>{marks.push('plate');cachedCanopy={fit,image:im,plate:{}};return cachedCanopy.plate};
  courierLeverSprites=im=>{if(im===cachedCanopy.plate)marks.push('levers')};
  const plate=()=>({naturalWidth:1600,decode:async()=>{}});
  await prepareFlightGlass(plate(),fit,false,true);
  if(marks.join()!=='plate,levers')return false;
  globalThis.requestIdleCallback=fn=>{mode='flight';fn()};
  await prepareFlightGlass(plate(),fit,false,true);
  return marks.length===2;
 })()`));
});
