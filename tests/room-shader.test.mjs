import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';

const source=readFileSync(new URL('../src/renderer.js',import.meta.url),'utf8');

test('the room shader keeps only the room materials and still finds every value it fixes',()=>{
 const run=game(),room=run('roomShader');
 const before=source.slice(source.indexOf('this.geo=sceneProgram('),source.indexOf('this.sky=program(')),after=room.narrow(before);
 const kept=new Set([...after.matchAll(/\bmode\s*==\s*(\d+)\b/g)].map(m=>+m[1]));
 assert.deepEqual([...kept].sort((a,b)=>a-b),Array.from(room.modes));
 // A renamed uniform would quietly stop being fixed, or a fixed one would vanish.
 for(const name of ['fogDensity','siteShadow','boothLight','pressLoad','wetYardTime','portraitFit','jawOpen','enclosedWorkroom'])
  assert.match(after,new RegExp('const float '+name+'='),name);
 for(const name of ['fault','jointRotation','cuffPlane','bellSkips','blastLight'])assert.match(after,new RegExp('const vec4 '+name+'=vec4\\(0\\.\\)'),name);
 for(const name of ['workLamps[3]','castRows[402]','deckLightUV','atlasReady','tint','hasTex'])
  assert.ok([...after.matchAll(/uniform \w+ ([^;]+);/g)].some(m=>m[1].split(',').map(s=>s.trim()).includes(name)),name+' must stay adjustable');
});

test('everything the deck draws inside the room shader uses one of its materials',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';p.ashbyQuestion='windows';
  p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,ashbyRevision:9,advancePaid:1000,prisoner:true,slateDispatch:true,transport:{reports:[]}};
  spawnLocal();Art.image=()=>({width:2048,height:2048});
  Object.defineProperty(renderer,'presentingStory',Object.getOwnPropertyDescriptor(SpaceRenderer.prototype,'presentingStory'))`);
 const cast=run('motorCast');
 for(const role of run('slateDeck.cast'))cast.install(role,readFileSync(cast.path(role)));
 run(`dockAt(receivingShip());globalThis.drawn=[];globalThis.inside=false;
  const {enter,leave}=roomShader,mesh=renderer.mesh;
  roomShader.enter=r=>{inside=true;return enter(r)};roomShader.leave=r=>{inside=false;leave(r)};
  renderer.mesh=function(key,build,pos,scale,basis,mode=0,...rest){drawn.push([String(key),typeof mode==='object'?mode.mode:mode,inside]);return mesh.call(this,key,build,pos,scale,basis,mode,...rest)};
  cinema.deckAge=3;renderCustodyDeck();`);
 const drawn=Array.from(run('drawn'),row=>Array.from(row)),room=drawn.filter(row=>row[2]);
 assert.ok(room.length>12,'the cast, trolley and room are drawn together');
 for(const [key,mode] of room)assert.ok(Array.from(run('roomShader.modes')).includes(mode),key+' uses material '+mode);
 assert.ok(drawn.some(([,,inside])=>!inside),'the ship keeps the full shader');
 assert.equal(run('inside'),false);
});

test('each set of rooms keeps its own materials and leaves its own values adjustable',()=>{
 const room=game()('roomShader');
 const before=source.slice(source.indexOf('this.geo=sceneProgram('),source.indexOf('this.sky=program('));
 for(const [kind,{modes,free}] of Object.entries(room.kinds)){
  const after=room.narrow(before,kind),kept=new Set([...after.matchAll(/\bmode\s*==\s*(\d+)\b/g)].map(m=>+m[1]));
  assert.deepEqual([...kept].sort((a,b)=>a-b),Array.from(modes),kind);
  for(const name of free){
   assert.doesNotMatch(after,new RegExp('const float '+name+'='),kind+' '+name);
   assert.ok([...after.matchAll(/uniform \w+ ([^;]+);/g)].some(m=>m[1].split(',').map(s=>s.trim()).includes(name)),kind+' '+name);
  }
 }
});

test('the Golden Anchor rooms use only the room materials, and the valley is drawn behind everything',()=>{
 const run=game(),cast=run('motorCast');
 for(const role of ['rook','kade','senet','nell','fitter','clerk'])cast.install(role,readFileSync(cast.path(role)));
 run(`p=newPilot('classic');spawnLocal();Art.image=()=>({width:2048,height:2048});globalThis.drawn=[];globalThis.inside=false;
  {const {enter,leave}=roomShader,mesh=renderer.mesh;
  roomShader.enter=(r,kind)=>{inside=true;return enter(r,kind)};roomShader.leave=r=>{inside=false;leave(r)};
  renderer.card=()=>{};renderer.finish=()=>{}; // Only the list of meshes matters here, so nothing is rasterised.
  renderer.mesh=function(key,build,pos,scale,basis,mode=0,...rest){drawn.push([String(key),typeof mode==='object'?mode.mode:mode,inside]);return mesh.call(this,key,build,pos,scale,basis,mode,...rest)}}`);
 for(const [room,cue] of [['trench','panelCut'],['pad','rackCall']]){
  run(`drawn.length=0;p.mission={goldenVisit:{room:'${room}',time:0,shotTime:7}};renderGoldenGround(p.mission.goldenVisit,'${cue}')`);
  const rows=Array.from(run('drawn'),row=>Array.from(row)).filter(row=>row[2]);
  assert.ok(rows.length>6,room);assert.equal(run('inside'),false);
  for(const [key,mode] of rows)assert.ok(Array.from(run('roomShader.modes')).includes(mode),key+' uses material '+mode);
 }
 run(`drawn.length=0;p.mission={goldenVisit:{room:'canyon',time:0,shotTime:7,travel:895,settled:3}};renderGoldenCanyon(p.mission.goldenVisit)`);
 const keys=Array.from(run('drawn'),row=>row[0]);
 assert.deepEqual(keys.slice(-2),['golden-canyon-bluff','golden-canyon-strata']);
 assert.ok(keys.includes('golden-canyon-pad'));
});

test('every screen derivative in the flight shader has a form for phones without the extension',()=>{
 const lines=readFileSync(new URL('../src/renderer.js',import.meta.url),'utf8').split('\n');
 const used=lines.map((line,i)=>[i+1,line]).filter(([,line])=>/\b(fwidth|dFdx|dFdy|texture2DGradEXT)\b/.test(line));
 assert.ok(used.length>=4);
 assert.deepEqual(used.filter(([,line])=>!line.includes('this.planetGradients?')).map(([n])=>n),[]);
});
