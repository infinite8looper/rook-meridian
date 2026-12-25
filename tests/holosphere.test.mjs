import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('thin cockpit ribs reflect returns and neither caption pass inherits the metal stencil',()=>{
 const run=game();
 run(`
  const copies=[],inkStack=[];
  const g={
   globalCompositeOperation:'destination-in',globalAlpha:.1,
   save(){inkStack.push([this.globalCompositeOperation,this.globalAlpha])},
   restore(){[this.globalCompositeOperation,this.globalAlpha]=inkStack.pop()},
   drawImage(layer,x,y,w,h){copies.push([layer,this.globalCompositeOperation,this.globalAlpha,w,h])}
  };
  for(const aft of [false,true]){
   finishProjectorInk(g,{aft,hudLayer:'lock'},1440,810,'contacts');
   finishProjectorInk(g,{aft},844,390,null);
  }
 `);
 assert.ok(run('projectorHullGain(0)===0&&projectorHullGain(101)===255&&projectorHullGain(255)===255'));
 assert.ok(run("copies.map(c=>c[0]).join()==='contacts,lock,lock,contacts,lock,lock'"));
 assert.ok(run("copies.every(([,op,a,w,h])=>op==='source-over'&&a>.1&&w===1440&&h===810)"));
 assert.ok(run("!inkStack.length&&g.globalCompositeOperation==='destination-in'&&g.globalAlpha===.1"));
});

test('the emergency gyro keeps a lock in front of opaque structure in both seats',()=>{
 const run=game();
 run(`
  flight.view='cockpit';renderer.canvas.width=800;
  mode='flight';simTime=100;damageProjector(1);
  const copies=[],marks=[];
  const face={save(){},restore(){},scale(){},clearRect(){},drawImage(layer){copies.push(layer)}};
  projectorLayer={hidden:false,parentNode:ui,getContext:()=>face};
  const stroke=new Proxy({translate(x,y){marks.push([x,y])}},{get:(obj,k)=>obj[k]||(()=>{})});
  const glass={};canopyProjection={layer:glass,ink:stroke};
  windshieldInk=()=>stroke;windshieldBox=()=>()=>false;
  aimAt=()=>null;focusId='lower';world.push({id:focusId,kind:'enemy',pos:[0,0,100]});
  sensorVisible=()=>true;renderer.project=()=>({x:.5,y:.75,z:100});
  drawCockpitProjector(800,500,{aft:false});
 `);
 assert.ok(run('projectorLayer.hidden&&!copies.length&&!marks.length'));
 run('simTime+=.65;for(const aft of [false,true])drawCockpitProjector(800,500,{aft})');
 assert.ok(run('!projectorLayer.hidden&&!projectorSample&&!projectorFringe&&!projectorField'));
 assert.ok(run('marks.length===2&&marks.every(([x,y])=>x===400&&y===375)'));
 assert.ok(run('copies.length===4&&copies.every(layer=>layer===glass)'));
});

test('the starter catches raised metal and leaves the view and display apertures unlit',()=>{
 const run=game();
 run(`
  const w=32,h=8,data=new Uint8ClampedArray(w*h*4),out=new Uint8ClampedArray(data.length);
  const display=new Uint8Array(w*h),at=x=>4*w+x;
  for(let i=0;i<w*h;i++)data.set([100,100,100,255],i*4);
  for(const x of [4,10,16,22])data.set([170,170,170,255],at(x)*4);
  data[at(10)*4+3]=0;data[at(16)*4+3]=128;display[at(22)]=255;
  projectorMetalResponse({width:w,height:h,data},display,out);
  const gain=x=>out[at(x)*4+3];
 `);
 assert.ok(run('gain(4)>gain(27)*8&&gain(27)>0&&gain(4)<220'));
 assert.ok(run('!gain(10)&&!gain(16)&&!gain(22)'));
});

test('the raster bows around the pilot at both resolutions and each address advances monotonically',()=>{
 const run=game();
 run(`renderer.lens=[1.07,.6];
 const lines=Array.from({length:21},(_,i)=>projectorScanRow(1920,1080,i/20));
 const small=projectorScanRow(960,540,.25);`);
 assert.ok(run(`lines[0].every(q=>q[1]<0)&&lines[20].every(q=>q[1]>1080)&&
  lines.every((row,i)=>row.every(([x,y],j)=>!i||y>lines[i-1][j][1]))`));
 assert.ok(run(`lines[5][0][1]<lines[5][24][1]-50&&lines[15][48][1]>lines[15][24][1]+50&&
  small.every((q,j)=>q.every((n,k)=>2*n===lines[5][j][k]))`));
});

test('a narrow pane keeps the moving scan curved through lettering, wire return and live refresh',()=>{
 const run=game();
 run(`flight.direction=V.basis();flight.controlBank=flight.seatHeave=flight.consoleLean=0;
  renderer.lens=[16/15,.6];
  const wideRow=projectorRasterRow(74);
  function inspectScan(aft){
   const w=390,h=844;
   renderer.lens=[.6*w/h,.6];
   renderer.cam.basis=V.basis(aft?Math.PI:0);
   const optics=cockpitOptics(w,h,{aft}),middle=aft?36:0;
   for(const address of [53,74]){
    const row=projectorRasterRow(address);
    if(row!==projectorRasterRow(address+128)||row===wideRow)return false;
    if(row.some(p=>Math.abs(V.len(p)-projectorRadius)>1e-8))return false;
    const el=(address/127-.5)*Math.PI;
    const t=.5-el/(2*Math.atan(renderer.lens[1]*1.12));
    const scan=projectorScanRow(w,h,t),small=projectorScanRow(w/2,h/2,t);
    if(Math.abs(scan[0][1]-scan[24][1])<28)return false;
    if(small.some((p,i)=>Math.abs(2*p[1]-scan[i][1])>1e-6))return false;
    for(let i=-6;i<=6;i++){
     const [x,y]=optics.field(row[(middle+i+72)%72]);
     const column=48*x/w,j=Math.floor(column);
     if(j<0||j>=48)return false;
     const line=scan[j][1]+(scan[j+1][1]-scan[j][1])*(column-j);
     // The live optics also include the eye offset and lens distortion.
     if(Math.abs(y-line)>1.5)return false;
    }
   }
   return true;
  }`);
 assert.ok(run('inspectScan(false)&&inspectScan(true)'));
 assert.ok(run('renderer.lens=[.06,.6];projectorScanSpan()===Math.sqrt(5)'));
 assert.ok(run('renderer.lens=[16/15,.6];projectorScanSpan()===1&&projectorRasterRow(74).every((p,i)=>V.len(V.sub(p,wideRow[i]))<1e-9)'));
});

test('lateral head motion saturates in the harness and respects reduced motion',()=>{
 const run=game();
 assert.ok(run('projectorSway(.12)>.002&&projectorSway(.12)<.003&&projectorSway(3)<=.0045&&projectorSway(.4)===-projectorSway(-.4)'));
 run('globalThis.matchMedia=()=>({matches:true})');
 assert.equal(run('projectorSway(.4)'),0);
});

test('launch loads the harness only under thrust and leaves the contact on its bearing',()=>{
 const run=game();
 run(`renderer.lens=[16/15,.6];flight.direction=renderer.cam.basis=V.basis();
  const loadStroke=flight.sequence={kind:'launch',duration:6,launchDelay:2,start:[0,0,0],end:[0,0,440]};
  function sample(t){loadStroke.t=t;return cockpitOptics(1600,900,{aft:false})}
  const rest=sample(2),push=sample(2.45),rail=projectorScalePoint(1,0,false),markerUnderLoad={x:.87,y:.32,z:800};
  const shift=rest.field(rail)[0]-push.field(rail)[0];`);
 assert.ok(run('rest.setback===0&&sample(1).setback===0&&push.setback===.00265&&sample(5).setback===0&&sample(6).setback===0'));
 assert.ok(run('shift>5&&shift<10&&JSON.stringify(rest.contact(markerUnderLoad))===JSON.stringify(push.contact(markerUnderLoad))'));
 run('globalThis.matchMedia=()=>({matches:true})');
 assert.equal(run('sample(2.45).setback'),0);
});

test('pitch moves the near grid independently of aim at any frame rate, even over the pole',()=>{
 const run=game();
 run(`renderer.lens=[16/15,.6];
  function lift(hz){
   const f={pitch:1.46,yaw:0,roll:0};
   for(let i=0;i<hz;i++)steerPilot(f,0,1/hz,0,1/hz);
   return f.seatHeave;
  }
  flight.direction=renderer.cam.basis=V.basis();
  const lens=aft=>cockpitOptics(1600,900,{aft});
  const center=lens(false),mark=[0,0,projectorRadius],rock={x:.2,y:.8,z:10};
  flight.seatHeave=lift(30);`);
 assert.ok(run('Math.abs(lift(144)-lift(30))<1e-10&&lift(30)>-.002&&lift(30)<-.0015'));
 assert.ok(run('lens(false).rise===lens(true).rise&&center.field(mark)[1]-lens(false).field(mark)[1]>4'));
 assert.ok(run('V.len([lens(false).contact(rock)[0]-320,lens(false).contact(rock)[1]-720,0])<.001'));
 run('globalThis.matchMedia=()=>({matches:true})');
 assert.equal(run('lens(false).rise'),0);
});

test('the narrow helm starts its charge on the inboard NAV lamp across the four cockpit families',()=>{
 const run=game();
 run(`flight.direction=V.basis(.7,.2);renderer.cam.basis=flight.direction;
  flight.controlBank=.12;
  function lampError(w,h){
   renderer.lens=[.6*w/h,.6];
   return Math.max(...Object.keys(flightDecks).map(frame=>{
    const width=w*2.48,height=h*1.04,roll=.003;
    const f={fit:{frame},width,height,left:-width/2,top:-height/2,roll};
    const optics=cockpitOptics(w,h,f);
    const [sx,sy]=optics.field(V.mul(optics.source,projectorRadius));
    const x=width*(313/700-.5),y=height*((flightDecks[frame].center[0][1]-21)/394-.5);
    const c=Math.cos(roll),s=Math.sin(roll);
    const angle=optics.emitterAngle(2*sx/w-1,1-2*sy/h);
    return Math.max(Math.abs(w/2+x*c-y*s-sx),Math.abs(h/2+x*s+y*c-sy),angle*1000);
   }));
  }`);
 for(const size of ['320,640','390,844','768,1024'])assert.ok(run('lampError('+size+')<.1'));
});

test('the lamp and windings stay in the seat frame while the harbour gives way to orbit',()=>{
 const run=game();
 run(`renderer.lens=[.96,.6];flight.direction=V.basis(1.9,.3);
  renderer.cam.basis=flight.direction;
  function canopySample(){
   const optics=cockpitOptics(1440,900,{aft:false});
   return [optics.emitterAngle(0,0),...projectorGraticule().map(arc=>optics.field(arc[0]))];
  }
  const orbit=canopySample();
  flight.sequence={kind:'launch',surfaceAge:0};
  renderer.cam.basis=V.basis(-.2,-.14);`);
 assert.ok(run(`const matches=()=>canopySample().flat().every((n,i)=>Math.abs(n-orbit.flat()[i])<1e-7);
  matches()`));
 assert.ok(run('flight.sequence.surfaceAge=8;renderer.cam.basis=flight.direction;matches()'));
 assert.ok(run('delete flight.sequence.surfaceAge;matches()'));
 assert.ok(run('renderer.cam.basis=V.basis(-.2,-.14);!matches()'));
});

test('the holosphere wraps above and below the forward glass and rear lookout without folding',()=>{
 const run=game();
 run(`flight.direction=V.basis();flight.controlBank=0;flight.consoleLean=0;
  function inspect(aft,w=1440,h=900){
   renderer.lens=[.6*w/h,.6];
   renderer.cam.basis=V.basis(aft?Math.PI:0);
   const {field}=cockpitOptics(w,h,{aft});
   const middle=aft?48:0;
   const bow=clamp((h/w)**2,1,5);
   const windings=projectorGraticule(false,bow);
   const rows=windings.slice(windings.length/2);
   // The second line above the sight and its reflection below.
   const a=rows[rows.length/2+1],b=rows[rows.length/2-2];
   const point=(path,step)=>field(path[(middle+step+96)%96]);
   for(const side of [-1,1]){
    const step=side*(w<h?4:8);
    const upper=point(a,step),lower=point(b,step);
    if(upper[0]<0||upper[0]>w||lower[0]<0||lower[0]>w)return false;
    if(upper[1]-point(a,0)[1]<24)return false;
    if(point(b,0)[1]-lower[1]<24)return false;
   }
   for(const minor of [false,true])for(const arc of projectorGraticule(minor,bow)){
    for(const p of arc)if(Math.abs(V.len(p)-projectorRadius)>1e-8)return false;
    const vertical=Math.abs(arc[0][0])>1e-6;
    const coord=vertical?1:0;
    for(let i=1;i<=14;i++){
     // Both halves must advance away from the centre, including at the corners.
     for(const side of [-1,1]){
      const center=point(arc,0)[coord];
      const edge=point(arc,i*side),prev=point(arc,(i-1)*side);
      if(edge&&prev&&Math.abs(edge[coord]-center)<=Math.abs(prev[coord]-center))return false;
     }
    }
   }
   return true;
  }`);
 assert.ok(run('inspect(false)'));
 assert.ok(run('inspect(false,390,844)'));
 assert.ok(run('inspect(true,390,844)'));
 assert.ok(run('inspect(true)'));
});

test('the advancing charge reaches each bearing once before fine lines and tags',()=>{
 const run=game();
 const angles=run(`Array.from({length:121},(_,i)=>{
  simTime=.2+i/100;return projectorIgnition(0).front;
 })`);
 assert.equal(angles[0],0);
 assert.equal(angles.at(-1),Math.PI);
 for(let i=1;i<angles.length;i++){
  assert.ok(angles[i]>angles[i-1]&&angles[i]-angles[i-1]<.09);
 }
});

test('readback winds from aft to port and closes before the first caption',()=>{
 const run=game();
 const trace=run(`Array.from({length:101},(_,i)=>{
  simTime=1.4+i/100;
  return projectorIgnition(0);
 })`);
 assert.equal(trace[0].readback,Math.PI);
 assert.equal(trace.at(-1).readback,0);
 for(let i=1;i<trace.length;i++){
  assert.equal(trace[i].front,Math.PI);
  assert.equal(trace[i].labels,0);
  assert.ok(trace[i].readback<trace[i-1].readback);
 }
 assert.ok(trace[50].readback>.5&&trace[50].readback<1);
});

test('the charge splits at the brow, rounds both sides and clears before tags',()=>{
 const run=game();
 run(`flight.direction=renderer.cam.basis=V.basis();
  function crestAt(t){simTime=t;return projectorCrownPass(projectorIgnition(0))}
  function checkCrest(w,h,aft){
   renderer.lens=[.6*w/h,.6];renderer.cam.basis=V.basis(aft?Math.PI:0);
   const optics=cockpitOptics(w,h,{aft}),contact={x:.6,y:.4,z:120};
   let previous=75;
   for(let n=0;n<=134;n++){
    const pass=crestAt(.93+n*.01);
    if(!pass||pass.index>=previous||pass.power<=0||pass.power>1)return false;
    previous=pass.index;
    for(const side of [-1,1]){
     const [x,y]=optics.field(projectorScalePoint(side,pass.index,aft));
     const u=x/w-.5,v=y/h-.5;
     if(u*side*(aft?-1:1)<=0||Math.hypot(u,v)<.39)return false;
     if(n===0&&(Math.abs(u)>.02||v>-.4))return false;
     if(n===76&&Math.abs(u)<.42)return false;
     if(n===114&&v<.35)return false;
     if(n===134&&(Math.abs(u)>.02||v<.46||v>=.5))return false;
    }
    const mark=optics.contact(contact);
    if(mark[0]!==.6*w||mark[1]!==.4*h)return false;
   }
   return true;
  }`);
 assert.ok(run('!crestAt(.91)&&!crestAt(2.4)&&!crestAt(2.5)&&!crestAt(6)'));
 assert.ok(run('crestAt(2.29).index===-75&&crestAt(2.29).power>crestAt(2.36).power'));
 assert.ok(run('crestAt(1.4).power===1&&crestAt(1.7).power===1'));
 for(const size of ['390,844','1600,900'])for(const aft of [true,false])
  assert.ok(run('checkCrest('+size+','+aft+')'));
});

test('one residual charge bridges the lower join to the first label field and clears before wires',()=>{
 const run=game();
 run(`function joinAt(t){simTime=t;return projectorJoinLight(projectorIgnition(0))}`);
 assert.ok(run('joinAt(2.275)===0&&joinAt(2.32)>0&&joinAt(2.37)>.99'));
 assert.ok(run('joinAt(2.4)>.95&&joinAt(2.5)>.5&&joinAt(2.7)===0&&joinAt(5.5)===0'));
 assert.ok(run('Array.from({length:32},(_,i)=>2.37+i*.01).every(t=>joinAt(t)>=joinAt(t+.01))'));
});

test('peripheral graduations bow inward on the shell in either seat at phone and capped raster sizes',()=>{
 const run=game();
 run(`flight.direction=V.basis();flight.consoleLean=0;flight.controlBank=0;
  function inspectScale(w,h,aft){
   renderer.lens=[.6*w/h,.6];
   renderer.cam.basis=V.basis(aft?Math.PI:0);
   const layout=projectorLayout(w,h,{left:0,top:0,width:w,height:h})||{w,h};
   const optics=cockpitOptics(layout.w,layout.h,{aft});
   if(optics.width!==layout.w||optics.height!==layout.h)return false;
   for(const side of [-1,1]){
    const distance=(i,tick=0)=>{
     const p=projectorScalePoint(side,i,aft,tick),q=optics.field(p);
     if(!q||Math.abs(V.len(p)-projectorRadius)>1e-8)return NaN;
     return Math.abs(2*q[0]/layout.w-1);
    };
    const mid=distance(0);
    if(!(mid>.8&&mid<.95&&distance(0,.022)<mid))return false;
    if(!(distance(-32)<mid-.12&&distance(32)<mid-.12))return false;
   }
   return true;
  }`);
 for(const aft of [false,true])for(const [w,h] of [[390,844],[1600,900],[2560,1440]]){
  assert.ok(run(`inspectScale(${w},${h},${aft})`));
 }
});

test('the upper winding connects both panes without leaving the viewport or folding across the compass',()=>{
 const run=game();
 run(`function browCheck(w,h,aft){
  renderer.lens=[.6*w/h,.6];
  flight.direction=V.basis();
  renderer.cam.basis=V.basis(aft?Math.PI:0,0);
  const optics=cockpitOptics(w,h,{aft});
  const points=Array.from({length:151},(_,i)=>projectorScalePoint(1,i,aft));
  const projected=points.map(optics.field);
  return points.every(point=>Math.abs(V.len(point)-projectorRadius)<1e-8)&&
   projected.every(([x,y],i)=>x>0&&x<w&&y>0&&y<h&&(!i||
    ((x-projected[i-1][0])*(aft?1:-1)>0&&(y-projected[i-1][1])*(i>75?1:-1)>0)))&&
   projected[75][1]>.06*h&&projected[75][1]<.07*h&&Math.abs(projected[75][0]-w*.5)<1;
 }`);
 for(const size of ['390,844','1440,900','2560,1440'])for(const aft of [true,false])
  assert.ok(run('browCheck('+size+','+aft+')'));
});

test('the lower winding closes below the switch bank and stays in view under thrust',()=>{
 const run=game();
 run(`function lowerCheck(w,h,aft,bank){
  renderer.lens=[.6*w/h,.6];flight.direction=V.basis();flight.controlBank=bank;
  renderer.cam.basis=V.basis(aft?Math.PI:0);
  flight.sequence={kind:'launch',t:1.2,start:[0,0,0],end:[0,0,900],duration:8};
  const optics=cockpitOptics(w,h,{aft});
  const arc=Array.from({length:151},(_,i)=>optics.field(projectorScalePoint(1,-i,aft)));
  const seam=optics.field(projectorScalePoint(1,225,aft));
  return Math.hypot(arc[75][0]-seam[0],arc[75][1]-seam[1])<1e-6&&
   arc[75][1]>.94*h&&arc.every(([x,y],i)=>x>0&&x<w&&y>0&&y<h&&
    (!i||(x-arc[i-1][0])*(aft?1:-1)>0));
 }`);
 for(const size of ['390,844','1600,900','2560,1440'])for(const aft of [true,false])
  for(const bank of [-1,0,1])assert.ok(run('lowerCheck('+size+','+aft+','+bank+')'),[size,aft,bank].join());
});

test('warming the display during the grid pass never puts a test bearing on the windshield',()=>{
 const run=game();
 run(`let charts=0,copies=0,showing=false,glass=false;
 const ctx={save(){},restore(){},scale(){},clearRect(){showing=false}};
 const ink={save(){},restore(){},setTransform(){},clearRect(){glass=false}};
 document.createElement=()=>({getContext:()=>ctx});
 windshieldInk=()=>{canopyProjection={layer:{width:overlay.width,height:overlay.height},ink};return ink};
 drawFlightInstruments=()=>{charts++;glass=true};
 exposeWindshield=(w,h,frame,progress,output)=>{if(output!==ctx||!glass)throw Error('Wrong test surface');copies++;showing=true};
 prepareProjectorLabels(800,500,800,500);
 prepareProjectorLabels(800,500,800,500);`);
 assert.ok(run('charts===1&&copies===1&&!showing&&!glass'));
 assert.ok(run('prepareProjectorLabels(640,320,640,320);charts===2&&copies===2&&!showing&&!glass'));
 assert.ok(run('glass=true;startLaunchSeat(0);!glass'));
});

test('each light stud lies on both curved grid lines in either seat',()=>{
 const run=game();
 run(`flight.direction=V.basis();flight.controlBank=.21;flight.seatHeave=.001;
 function inspectNodes(aft,w,h){
  renderer.lens=[.6*w/h,.6];renderer.cam.basis=V.basis(aft?Math.PI:0);
  const optics=cockpitOptics(w,h,{aft}),bow=clamp((h/w)**2,1,5);
  const points=projectorCrossings(optics,aft,bow),paths=projectorGraticule(false,bow);
  const winding=paths.map(path=>path.map(optics.field));
  function follows(arcs,x,y){
   for(const row of arcs)for(let i=1;i<row.length;i++){
    const a=row[i-1],b=row[i];if(!a||!b)continue;
    const u=b[0]-a[0],v=b[1]-a[1];
    const t=clamp(((x-a[0])*u+(y-a[1])*v)/(u*u+v*v),0,1);
    if(Math.hypot(x-a[0]-u*t,y-a[1]-v*t)<1.25)return true;
   }
   return false;
  }
  const mid=winding.length/2;
  return points.length>=12&&points.every(([x,y])=>follows(winding.slice(0,mid),x,y)&&follows(winding.slice(mid),x,y));
 }`);
 for(const dims of ['1440,810','844,390','390,844']){
  for(const aft of [false,true])assert.ok(run('inspectNodes('+aft+','+dims+')'),dims+' aft '+aft);
 }
});

test('a range callout avoids instruments and stays inline on shallow glass',()=>{
 const run=game();
 run(`const slots=[],clear=()=>true;
  const first=routeRangeSlot(clear,slots,510,370,38,32,1440);
  const second=routeRangeSlot(clear,slots,510,370,38,32,1440);`);
 assert.ok(run('first.dir===-1&&second.dir===1&&slots.length===2'));
 assert.ok(run('!routeRangeSlot(clear,slots,510,370,38,32,1440)&&slots.length===2'));
 assert.ok(run('!routeRangeSlot(()=>false,[],510,370,38,32,1440)'));
 assert.ok(run('!routeRangeSlot(clear,[],310,170,29,18,844)'));
});

// The glass only holds part of a scale while the pilot looks to the side. One
// surviving point is not a curve, and drawing it stopped the whole game loop.
test('a side scale slipping out of view never leaves the running light without a path',()=>{
 const run=game();
 run(`globalThis.Path2D??=class{moveTo(){}lineTo(){}closePath(){}};
 const ink=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:()=>true});
 const [w,h]=[1440,900];let partial=0,drawn=0;
 for(const aft of [false,true])for(let turn=0;turn<Math.PI*2;turn+=.004){
  renderer.cam.basis=V.basis(flight.yaw+turn,flight.pitch);
  const races=projectorRaces(cockpitOptics(w,h,{aft}),aft,w,h);
  if(races.sparks.every(wave=>wave.length===61))continue;
  partial++;
  for(const t of [0,2.6,5.1]){simTime=t;lightProjectorRaces(ink,races,w,h,1,null,true);drawn++}
 }`);
 assert.ok(run('partial>20&&drawn===partial*3'));
});
