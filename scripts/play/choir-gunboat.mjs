// Fly an exported Juniper engagement in isolated memory. The input is read only.
// node scripts/play/choir-gunboat.mjs pilot.json --bank=mixed --reaction=3
// Add --pointer to steer and hold right fire without Track. The simulated
// pilot corrects towards the HUD lead five times a second with a small
// pointing error. --reaction sets the interval for choosing new contacts.
// The default keeps the pilot's actual guns, damage, charge and target lock.
import {readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';

const {values,positionals}=parseArgs({allowPositionals:true,options:{
 pointer:{type:'boolean',default:false},bank:{type:'string',default:'saved'},reaction:{type:'string',default:'3'}
}});
const reaction=Number(values.reaction);
if(positionals.length!==1||!['saved','standard','mixed','full'].includes(values.bank)||
 !(reaction>=.01&&reaction<=90))throw Error('Expected pilot.json --bank=saved|standard|mixed|full --reaction=0.01..90');
const input=JSON.parse(readFileSync(positionals[0],'utf8')),pilot=input.pilot??input;
const state=pilot.mission?.expeditionState;
if(pilot.slot!=='classic'||state?.leg!=='cellHome'||!['fight','relief'].includes(state.phase))
 throw Error('Use a story save from the Choir gunboat fight before the approach order');
const {run}=game({storage:new Map([['sirius.pilot.3.classic',JSON.stringify(pilot)]]),startFree:false});
const result=run(`
 mountViewer=renderPortVista=()=>{};ui.querySelector=()=>null;
 Math.random=seeded('watchmaker');startPilot('classic');renderer.cam=null;
 const fit=expectedCombatFit({mission:true}),bank='${values.bank}';
 if(bank!=='saved'){
  if(ship()!==fit.hull)throw Error('Use --bank=saved for a pilot outside the chapter benchmark hull');
  p.mounts=Array.from({length:fit.hull.mounts},(_,i)=>U.guns.indexOf(
   bank==='full'||bank==='mixed'&&!i?fit.weapon:fit.standard));
  p.gun=p.mounts[0];p.gunOwned=[...new Set(p.mounts)];
  p.gunStock=Object.fromEntries(p.gunOwned.map(g=>[g,p.mounts.filter(m=>m===g).length]));
  p.weaponStandby={};
 }
 const start={bank,hull:ship().name,guns:p.mounts.map(i=>U.guns[i]?.name),
  energy:flight.energy,shield:p.shield,armor:p.hull,phase:lairState().phase};
 let shots=0,cuts=0,low=p.shield,minPower=flight.energy;
 const markFn=markMountFired;
 markMountFired=(actor,...args)=>{if(actor===flight)shots++;markFn(actor,...args)};
 const pointer=${values.pointer};
 if(pointer)manualFlight(false);
 function pointAtLead(i){
  const t=target();
  mouse.steer=mouse.inside=true;mouse.fire=false;
  mouse.x=mouse.y=0;
  keys.delete('KeyW');keys.delete('KeyS');
  if(!t||!isHostile(t))return;
  // fireFrame projects using the simulation's fallback lens. No direct
  // rotation, weapon discharge, target teleport or automatic F2 lock.
  const v=fireFrame().project(aimSolution(t)||t.pos);
  mouse.x=clamp(v.x*2-1+.03*Math.sin(i*.076),-1,1);
  mouse.y=clamp(v.y*2-1+.019*Math.cos(i*.114),-1,1);
  mouse.fire=v.z>0&&Math.abs(v.x-.5)<.5&&Math.abs(v.y-.5)<.5;
  keys.add(dist(flight.pos,t.pos)>gun().range*.78?'KeyW':'KeyS');
 }
 const pollFrames=Math.max(1,Math.round(30*${reaction}));
 for(let i=0;i<180*30&&mode==='flight'&&p.hull>0&&lairState().phase!=='homeward';i++){
  if(pointer){
   if(i%pollFrames===0&&(!target()||!isHostile(target())))keyFlight('KeyN',{});
   if(i%6===0)pointAtLead(i);
  }else if(i%pollFrames===0){
   if(!target()||!isHostile(target())||flight.autoMode!=='track'){
    keyFlight('KeyN',{});
    // An early N queues the first contact while the screen is decloaking.
    // Give the pilot the same F2 + held J handoff as the browser controls.
    if(flight.colonyMark!=null?flight.auto!==flight.colonyMark:
     target()&&isHostile(target())&&(flight.autoMode!=='track'||flight.auto!==focusId))keyFlight('F2',{});
   }
   if(flight.colonyMark!=null||isHostile(target()))keys.add('KeyJ');else keys.delete('KeyJ');
  }
  updateFlight(1/30);
  if(flight.gunLimitedAt===simTime)cuts++;
  low=Math.min(low,p.shield);minPower=Math.min(minPower,flight.energy);
 }
 ;({start,pointer,reactionSeconds:pollFrames/30,mode,phase:p.mission?.expeditionState?.phase,shots,
   cutFrames:cuts,lowestShield:low,lowestEnergy:minPower,armor:p.hull,seconds:simTime})
`);
console.log(JSON.stringify(result,null,2));
if(result.mode!=='flight'||result.phase!=='homeward'||result.armor<=0)process.exitCode=1;
