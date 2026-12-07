import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function scene(){
 const {run}=game();
 run(`
 const spans=[], sky={width:2,height:2};
 const draws=[], gradient={addColorStop(){}};
 const ctx={save(){},restore(){},beginPath(){},ellipse(){},clip(){},fillRect(){},createRadialGradient:()=>gradient,
  drawImage(tile){draws.push(tile===sky?'shelf':tile===cloudTile?'partial':'other')}};
 const cloudTile={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})};
 const r={ctx,canvas:{width:256,height:256},cam:{eye:[0,0,0],basis:V.basis(0,0,0)},lens:[.5,.5],orbitalCloudTile:cloudTile,
  shelfSky:{tile:sky,pixels:{data:new Uint8ClampedArray([20,120,60,255,160,50,20,255,20,120,60,255,160,50,20,255])}}};
 const c=veil19Clouds[1],body={pos:[0,0,350],scale:[100,100,100],proj:{x:.5,y:.5,z:350},texture:'art/planet-ice.webp',color:'#aaccee'};
 const weather={key:c.name,axis:[0,1,0],power:0,strength:1,drift:0,puff:0,background:0};
 const fog={density:Math.log(20)/(.65*1400),color:c.color,shelfWeather:weather};
 drawCanvasPlanetSurface=()=>draws.push('terrain');paintOrbitalLightMap=()=>{};
 const scatter=shelfScatter;shelfScatter=(s,e,ray,sight)=>{spans.push(sight);return scatter(s,e,ray,sight)};
 function paint(range){body.pos[2]=body.proj.z=range;draws.length=0;spans.length=0;drawCanvasGlobe(r,body);return draws.join('/')}
 `);
 return run;
}

test('opaque shelf rays use the sky tile and still occlude farther objects; clear and nearer worlds show their surface',()=>{
 const run=scene();
 assert.equal(run('paint(13000)'),'terrain');
 assert.equal(run('r.fog=fog;paint(13000)'),'shelf');
 assert.equal(run('spans.length'),0);
 assert.equal(run('paint(350)'),'terrain/partial');
 assert.ok(run('Math.min(...spans)>=250&&Math.min(...spans)<251'));
 assert.ok(run('Math.max(...spans)>330&&Math.max(...spans)<351'));
 assert.equal(run('paint(1600)'),'terrain/partial');
 assert.equal(run('spans.length'),0,'full-depth scatter comes from the current sky tile');
 assert.ok(run('r.orbitalCloudPixels.data[3]>240&&r.orbitalCloudPixels.data[3]<255'));
 assert.ok(run('r.orbitalCloudPixels.data[0]<r.orbitalCloudPixels.data[4*6]'),'bank colours vary with the screen ray');
 assert.equal(run('r.fog={...fog,density:0};paint(13000)'),'terrain');
});

test('a clearing or shallow sheet preserves foreground contrast along its actual ray',()=>{
 const run=scene();
 assert.equal(run('orbitalCloudPath({voidRadius:100,voidOffset:[0,0,150]},[0,0,1],160)'),50);
 assert.equal(run('orbitalCloudPath({voidRadius:100,voidOffset:[0,0,150]},[1,0,0],160)'),160);
 assert.equal(run('orbitalCloudPath({sheet:[.01,0,0,0,.01,0,0,0,.01],sheetEye:[0,0,0]},[0,0,1],1500)'),100);
 assert.equal(run('r.fog={...fog,voidRadius:20000,voidOffset:[0,0,0]};paint(13000)'),'terrain/partial');
 assert.equal(run('r.orbitalCloudPixels.data[3]'),0);
});
