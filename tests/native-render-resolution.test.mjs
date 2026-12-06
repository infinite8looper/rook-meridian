import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('native rendering follows display density, respects both GPU limits, and keeps the camera aspect',()=>{
 const {run}=game();
 run(`devicePixelRatio=3;const panel={clientWidth:400,clientHeight:300};
  const surface={canvas:panel,cam:{fov:Math.PI/2},
   gl:{MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,getParameter:k=>k===1?[2048,1600]:1800}};
  const size=q=>{SpaceRenderer.prototype.resize.call(surface,q);return [panel.width,panel.height]};
  const high=size(1),native=size('native');panel.clientWidth=800;const gpu=size('native');
  panel.clientWidth=400;panel.clientHeight=900;const tall=size('native');
  surface.gl=null;delete surface.nativeLimits;panel.clientWidth=2048;panel.clientHeight=1024;
  const software=size('native');`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([high,native,gpu,tall,software])')),[
  [720,540],[1200,900],[1800,675],[711,1600],[4096,2048]
 ]);
 assert.ok(Math.abs(run('surface.lens[0]/surface.lens[1]')-2)<1e-9);
});

test('the projected HUD tracks both dimensions of a hardware-limited portrait buffer',()=>{
 const {run}=game();
 run(`prefs.quality='native';devicePixelRatio=3;
  renderer={canvas:{clientWidth:281,clientHeight:2001,width:575,height:4096}};
  overlay.clientWidth=281;overlay.clientHeight=2001;
  resizeOverlay(true);const first=[overlay.width,overlay.height];
  renderer.canvas.clientWidth=overlay.clientWidth=332;renderer.canvas.width=680;
  resizeOverlay(true);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(first)')),[575,4096]);
 assert.deepEqual(JSON.parse(run('JSON.stringify([overlay.width,overlay.height])')),[680,4096]);
});

test('the default close-up uses the display density and shares the software sample budget across portrait and landscape',()=>{
 const {run}=game();
 run(`devicePixelRatio=3;const surface={cam:{fov:1,closeupDetail:true},canvas:{clientWidth:390,clientHeight:844},
  gl:{MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,getParameter:k=>k===1?[8192,8192]:8192}};
  const size=q=>{SpaceRenderer.prototype.resize.call(surface,q);return [surface.canvas.width,surface.canvas.height]};
  const hardware=size(1);surface.gl=null;delete surface.nativeLimits;const portrait=size(1);
  Object.assign(surface.canvas,{clientWidth:844,clientHeight:390});const landscape=size(1),native=size('native');
  const low=size(.6);surface.cam.closeupDetail=false;const flightSize=size(1);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(hardware)')),[1170,2532]);
 assert.ok(run('portrait[1]>2100&&Math.abs(portrait[0]*portrait[1]-1920*1080)<2000'));
 assert.ok(run('landscape[0]===portrait[1]&&landscape[1]===portrait[0]'));
 assert.deepEqual(JSON.parse(run('JSON.stringify([native,low,flightSize])')),[[2532,1170],[912,421],[1519,702]]);
});

test('the chart renders at display density and a scrolled map still picks the visible system',()=>{
 const {run}=game();
 run(`devicePixelRatio=3;
  const canvas=document.querySelector('#chart');
  let top=140;
  canvas.getBoundingClientRect=()=>({left:20,top,width:351,height:360.90625});
  canvas.setPointerCapture=()=>{};
  const ctx=new Proxy({}, {get:(_,k)=>k==='createRadialGradient'?()=>({addColorStop(){}}):
   k==='measureText'?()=>({width:28}):()=>{}});
  canvas.getContext=()=>ctx;
  mapChoice=p.system;chart.level='sector';paintChart();
  const node=projectedNodes.find(n=>n.e.name==='Colorado');
  top-=90;
  const tap={pointerId:1,clientX:20+node.pt[0],clientY:top+node.pt[1]};
  canvas.onpointerdown(tap);canvas.onpointerup(tap);`);
 assert.equal(run('mapChoice'),'Colorado');
 assert.deepEqual(JSON.parse(run('JSON.stringify([canvas.width,canvas.height])')),[1053,1083]);
});
