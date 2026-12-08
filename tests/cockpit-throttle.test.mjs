import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

const consoleScript=readFileSync(new URL('../src/flight-console.js',import.meta.url),'utf8');

function controls(){
 const {run}=game();
 // Install the normal delegated console listeners on an event-recording HUD.
 run(`const listeners={};ui.addEventListener=(type,fn)=>(listeners[type]??=[]).push(fn);
 (function(){${consoleScript}})();
 const range=(type,value,button=0,pointerType='touch')=>{const target={matches:selector=>selector==='[data-helm-throttle]',valueAsNumber:value};
  for(const fn of listeners[type]||[])fn({target,button,pointerType})};
 const notices=[];notify=text=>notices.push(text);`);
 return run;
}

test('a completed tap at idle re-engages the engines and brakes a drifting pilot',()=>{
 const run=controls();
 run(`flight.throttle=0;flight.vel=V.mul(flight.direction[2],80);flight.speed=80;
 keyFlight('KeyZ',{});range('pointerup',0,2);const stayedCut=flight.engineKill;range('pointerup',0);updateFlight(.1)`);
 assert.ok(run("stayedCut&&flight.throttle===0&&!flight.engineKill&&flight.speed<78&&notices.at(-1)==='Engines engaged'"));
});

test('the full-power detent takes over cruise, while a locked helm ignores taps and slider movement',()=>{
 const run=controls();
 run(`flight.throttle=1;flight.cruise=true;range('pointerup',100);
 const tookOver=!flight.cruise&&flight.charge===0&&flight.throttle===1;
 flight.sequence={kind:'dock'};flight.engineKill=true;range('pointerup',100);range('input',25);
 const protectedDrive=flight.engineKill&&flight.throttle===1;
 flight.sequence=null;range('input',25);range('pointerup',25);`);
 assert.ok(run('tookOver&&protectedDrive&&!flight.engineKill&&flight.throttle===.25'));
 assert.equal(run("notices.filter(n=>n==='Engines engaged').length"),1);
});


test('a canceled grip or an unrelated mouse release leaves the helm engaged',()=>{
 const run=controls();
 run(`flight.throttle=1;flight.cruise=true;range('pointercancel',100);range('pointerup',100,0,'mouse');
 const stillCruising=flight.cruise;range('click',100,0,'mouse');`);
 assert.ok(run('stillCruising&&!flight.cruise&&flight.throttle===1'));
});
