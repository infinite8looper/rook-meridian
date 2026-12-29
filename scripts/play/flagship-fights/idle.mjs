// node idle.mjs SAVE SECONDS STEP [js run each step]
const W=process.cwd();process.chdir(W);
const fs=await import('node:fs');const {manualGame}=await import(W+'/scripts/play/manual-pilot.mjs');
const [save,secs,every='20',js='']=process.argv.slice(2);
const d=JSON.parse(fs.readFileSync(process.cwd()+'/scripts/play/flagship-fights/saves/'+save+'.json'));
const {run,context,updateFlightHud}=manualGame({storage:new Map([['sirius.pilot.3.classic',JSON.stringify(d.pilot??d)]]),startFree:false});context.refreshHud=updateFlightHud;
console.log(run(`mountViewer=renderPortVista=()=>{};ui.querySelector=()=>null;Math.random=seeded('idle');startPilot('classic');renderer.cam=null;
 fitBenchmark(progressionFits[storyFitSteps[p.mission.index]-1],'mixed');p.hull=maxHull();p.shield=maxShield();
 const out=[];let said='';for(let i=0;i<${secs}*30;i++){${js};updateFlight(1/30);const line=radio?.line;if(line&&line!==said){said=line;out.push('   '+Math.round(i/30)+' '+radio.speaker+': '+line.slice(0,70))}
 if(mode!=='flight'){out.push('MODE '+mode+' @'+i/30);break}
 if(i%(${every}*30)===0){const s=p.mission?.expeditionState||{},f=expeditionShip('flag')||world.find(e=>e.veilPicket==='line');let t='';try{refreshHud();t=taskLine(currentTask(),'keyboard')+' || '+currentTask()?.goal}catch(x){t=String(x)}
  out.push(Math.round(i/30)+' '+s.phase+' me'+Math.round(p.shield)+'/'+Math.round(p.hull)+' '+(f?.gunDeck?'hull'+Math.round(f.health)+' g'+deckGunMounts(f).length:'')+(s.veilFleet?' lost'+s.lost.length+' lead '+s.veilFleet.leadShip:'')+' tgt '+(target()?.name||'-')+' | '+t+' | '+(flight.order?.text||'')+' / '+(flight.order?.hint||''))}}
 out.join('\\n')`,3e6).slice(0,6500));
