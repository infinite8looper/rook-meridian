import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';
import {scenes} from '../scripts/previews/scenes.mjs';

test('a phone holds the game and clears its controls until the viewport is landscape',()=>{
 const run=game();
 run(`const held=[],turn=document.getElementById('phone-turn');
 AudioDeck.holdForTurn=on=>held.push(on);
 turn.showModal=()=>turn.open=true;turn.close=()=>turn.open=false;
 globalThis.screen={width:390,height:844};
 let tick=2000;globalThis.performance={now:()=>tick};
 innerWidth=390;innerHeight=844;
 navigator.maxTouchPoints=0;syncPhoneTurn()`);
 assert.equal(run('turningPhone'),false);
 run('navigator.maxTouchPoints=5;screen.width=768;screen.height=1024;syncPhoneTurn()');
 assert.equal(run('turningPhone'),false);
 run(`screen.width=390;screen.height=844;keys.add("ArrowUp");mouse.fire=true;touchShot={};motionHelm.yaw=.5;
 syncPhoneTurn();syncPhoneTurn()`);
 assert.ok(run('turn.open&&turningPhone&&!keys.size&&!mouse.fire&&!touchShot&&motionHelm.yaw===0'));
 // The on-screen keyboard shortened the viewport, but the pilot is still upright.
 run('innerHeight=280;syncPhoneTurn()');
 assert.ok(run('turn.open&&turningPhone'));
 run("screen.orientation={type:'portraitPrimary'};syncPhoneTurn()");
 assert.ok(run('turn.open&&turningPhone'));
 assert.equal(run('tick+=5000;syncPhoneTurn();instrumentTime()'),2000);
 run('innerWidth=844;innerHeight=390;syncPhoneTurn()');
 assert.equal(run('tick+=300;instrumentTime()'),2300);
 assert.ok(run('!turn.open&&!turningPhone&&lastRender===0'));
 assert.equal(run('held.join()'),'true,false');
});

test('the turn prompt offers fullscreen only with orientation support and waits for a real turn',async()=>{
 const run=game();
 run(`const turnKey=document.getElementById('turn-fullscreen'),root=document.documentElement;
 globalThis.performance={now:()=>2000};
 const prompt=document.getElementById('phone-turn');
 prompt.showModal=()=>prompt.open=true;prompt.close=()=>prompt.open=false;
 let tap,change,requests=0,lock='',deny=true;
 turnKey.addEventListener=(event,callback)=>tap=callback;
 document.addEventListener=(event,callback)=>{if(event==='fullscreenchange')change=callback};
 globalThis.screen={width:390,height:844,orientation:{}};
 navigator.maxTouchPoints=5;innerWidth=390;innerHeight=844;
 document.fullscreenEnabled=true;
 root.requestFullscreen=async()=>{requests++;if(deny)throw Error();document.fullscreenElement=root};
 document.exitFullscreen=async()=>{document.fullscreenElement=null};
 installPhoneLayout()`);
 assert.ok(run('turningPhone&&turnKey.hidden&&!requests'));
 run(`screen.orientation.lock=async value=>{lock=value;throw Error()};updateTurnButton()`);
 assert.ok(run('!turnKey.hidden&&!requests'));
 await run('tap()');
 assert.ok(run('requests===1&&turningPhone&&!turnKey.disabled&&!lock'));
 await run('deny=false;tap()');
 await run('change()');
 assert.ok(run("lock==='landscape'&&turningPhone&&turnKey.textContent==='Exit fullscreen'"));
 await run('tap()');
 await run('change()');
 assert.ok(run("!document.fullscreenElement&&turningPhone&&turnKey.textContent==='Fullscreen landscape'"));
 await run('tap()');
 await run('screen.orientation.lock=async()=>{};change()');
 assert.ok(run('turningPhone'));
 assert.ok(run('innerWidth=844;innerHeight=390;syncPhoneTurn();!turningPhone&&!prompt.open'));
});

test('a direct landscape flip cancels both fingers and a pending shot without pausing on a toolbar resize',()=>{
 const run=game();
 run(`const listeners={},released=[];
 globalThis.screen={width:844,height:390,orientation:{type:'landscapePrimary',angle:90,
  addEventListener:(event,fn)=>listeners[event]=fn}};
 navigator.maxTouchPoints=5;innerWidth=844;innerHeight=390;
 document.addEventListener=(event,fn)=>listeners[event]=fn;
 ui.hasPointerCapture=()=>true;ui.releasePointerCapture=id=>released.push(id);
 installPhoneLayout();
 flightPointer=17;touchPress={drag:true};mouse.steer=true;secondTouch={id:21};touchShot={};motionHelm.yaw=.6;
 let repaints=0;page='map';drawChart=()=>repaints++;
 innerHeight=310;syncPhoneTurn()`);
 assert.ok(run('mouse.steer&&touchPress.drag&&touchShot&&secondTouch.id===21&&motionHelm.yaw===.6'));
 run(`screen.orientation.angle=270;listeners.change();listeners.change()`);
 assert.equal(run('released.sort().join()'),'17,21');
 assert.equal(run('repaints'),1);
 assert.ok(run('!turningPhone&&!touchPress&&!touchShot&&!secondTouch&&!mouse.steer&&motionHelm.yaw===0'));
 run(`document.hidden=true;innerWidth=390;innerHeight=844;listeners.visibilitychange()`);
 assert.equal(run('turningPhone'),false);
 run(`globalThis.performance={now:()=>2000};document.hidden=false;listeners.visibilitychange()`);
 assert.equal(run('turningPhone'),true);
});

test('tilt steering recenters and responds in the same direction in either landscape orientation',()=>{
 const run=game();
 run(`globalThis.screen={width:844,height:390,orientation:{type:'landscapePrimary',angle:90}};
 navigator.maxTouchPoints=5;innerWidth=844;innerHeight=390;
 let tick=2000;Date.now=()=>tick;
 const motion=(x,y,z)=>{tick+=150;readHelmMotion({accelerationIncludingGravity:{x,y,z}})};
 motionHelm.mode='on';motion(0,0,9.81);motion(2,3,9.1);
 const before=[motionHelm.yaw,motionHelm.pitch]`);
 assert.ok(run('before.every(v=>v>.2)'));
 run(`screen.orientation={type:'landscapeSecondary',angle:270};syncPhoneTurn();motion(0,0,9.81)`);
 assert.ok(run('!turningPhone&&motionHelm.yaw===0&&motionHelm.pitch===0'));
 run('motion(-2,-3,9.1)');
 assert.ok(run('Math.abs(before[0]-motionHelm.yaw)<.001&&Math.abs(before[1]-motionHelm.pitch)<.001'));
});

test('every phone gallery recipe uses a landscape viewport and orientation',()=>{
 const phone=Object.entries(scenes).filter(([,scene])=>scene.viewport?.mobile);
 assert.ok(phone.length>=16);
 for(const [name,{viewport:v}] of phone){
  assert.ok(v.width>v.height,name);
  assert.match(v.screenOrientation.type,/^landscape/,name);
  assert.equal(v.screenOrientation.angle%180,90,name);
 }
});
