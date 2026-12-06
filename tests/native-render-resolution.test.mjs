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
