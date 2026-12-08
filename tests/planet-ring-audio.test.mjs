import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the two planetary berth mechanisms sound from their own lane at the actual drive position',()=>{
 const {run}=game();
 run(`p=newPilot('free');p.system='Omicron Gamma';spawnLocal();enterFlight();
 const port=laneRoutePort('Crete'),b=berthFrame(port),get=()=>planetRingAudioState()||[];
 const at=distance=>{flight.pos=mountToWorld([0,0,12+distance],b.ringCenter,b.basis,1);flight.direction=lookAt(flight.pos,b.ringCenter).basis};
 at(200);reservePlanetRing(port,10,0);worldClock+=1.25;reservePlanetRing(port,12,1);`);
 assert.ok(run('get().length===2&&get()[0].pan>0&&get()[1].pan<0&&get()[0].gain===.29&&get()[0].age===1.25&&get()[1].age===0'));
 run(`worldClock+=3;const lone=get();worldClock+=7.55;const close=get();reservePlanetRing(port,8,0);const reverse=get();`);
 assert.ok(run('lone.length===1&&lone[0].slot===1'));
 assert.ok(run('close.find(q=>q.slot===0).closing&&Math.abs(close[0].age-1)<1e-7'));
 assert.ok(run('!reverse[0].closing&&Math.abs(reverse[0].age-3)<1e-7'));
 assert.ok(run('at(800);get()[0].gain>0&&get()[0].gain<.29'));
 assert.ok(run("at(1400);get().length===0"));assert.ok(run("at(200);mode='menu';get().length===0"));
});

test('each recorded stroke resumes at its own offset, follows panning and stops on reversal, pause or range exit',()=>{
 const {run}=game();
 run(`const sources=[],parameter=()=>({calls:[],cancelScheduledValues(){},setTargetAtTime(v){this.calls.push(v)}});
 const node=()=>({connect(){},disconnect(){}});
 const ctx={currentTime:11,createBufferSource(){const source={...node(),start(...args){this.started=args},stop(){this.stopped=true}};sources.push(source);return source},
 createGain:()=>({...node(),gain:parameter()}),createStereoPanner:()=>({...node(),pan:parameter()})};
 const bank=Object.assign(Object.create(SampleAudio.prototype),{ctx,buffers:new Map(['open','close'].map(name=>['effects/landing-ring-'+name,{duration:4}]))});
 const state=(slot,closing,age,pan)=>({slot,closing,age,pan,gain:.2});const play=(...s)=>bank.ringDoors({},s);
 play(state(0,false,1.5,-.2),state(1,true,.8,.6));`);
 assert.ok(run("sources.length===2&&sources[0].started[1]===1.5&&sources[1].started[1]===.8"));
 run('ctx.currentTime+=.1;play(state(0,false,1.6,.3),state(1,false,3.1,.6));');
 assert.ok(run("sources.length===3&&!sources[0].stopped&&sources[1].stopped&&sources[2].started[1]===3.1&&bank.berthVoices.get(0).pan.pan.calls.at(-1)===.3"));
 run('play();ctx.currentTime+=6;play(state(0,false,2,.1))');
 assert.ok(run('sources[0].stopped&&sources[2].stopped&&sources[3].started[1]===2&&bank.berthVoices.size===1'));
});
