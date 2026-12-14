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
 assert.equal(run('tick+=5000;syncPhoneTurn();instrumentTime()'),2000);
 run('innerWidth=844;innerHeight=390;syncPhoneTurn()');
 assert.equal(run('tick+=300;instrumentTime()'),2300);
 assert.ok(run('!turn.open&&!turningPhone&&lastRender===0'));
 assert.equal(run('held.join()'),'true,false');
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
