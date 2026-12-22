// Verify the authored dialogue shots and live props submitted by the game.
export async function workshopFilm(evaluate,room,hz){
 const lab=room==='beckford',tobin=room==='tobin';
 const art={beckford:'beckford-lab',tobin:'tobin-workshop',lantern:'lantern-workshop'}[room];
 if(!art)throw Error('Unknown workshop '+room);
 const radio=await evaluate(`(async()=>{
   if(!lastRender)lastRender=performance.now();
   if(!renderer.presentingStory)throw Error('Workshop capture requires the live renderer');
   if('${room}'==='lantern'){
     await motorCast.preload(['lookout']);
     if(!motorCast.has('lookout'))throw Error('Missing current Lantern lookout');
   }
   const o=globalThis.workshopRecording={painted:new Set(),lines:new Set(),surfaces:new Set(),close:false,returned:false,
     lidOpen:false,receipt:false,trayUp:false,trayDown:false,
     deskSeen:false,atBenchAgain:false,lookoutFrames:0,high:-Infinity,low:Infinity,rotations:0,lastAngle:0,pulling:false,lit:false,dark:false};
   const story=renderer.storyFrame.bind(renderer),mesh=renderer.mesh.bind(renderer),finish=renderer.finish.bind(renderer);
   const deskParts=new Set();
   renderer.storyFrame=file=>{
     if(file!=='art/${art}.webp'||!Art.image(file))throw Error('Wrong or unloaded workshop artwork '+file);
     const shown=story(file);
     if(!shown)throw Error('Workshop artwork not presented '+file);
     o.view='dialogue';
     return shown;
   };
   renderer.mesh=(key,build,pos,scale,basis,...args)=>{
     if(typeof key==='string'){
       if(key.startsWith('cast lookout ')){
         const body=build();
         if(!motorCast.has('lookout')||!body.castIndex||!body.study||key!=='cast lookout '+body.study)
           throw Error('Missing fitted Lantern lookout');
         deskParts.add('body');
       }else if(['lookout 08 pencil grip','lookout 08 ledger palm','Lantern tally pencil'].includes(key))deskParts.add(key);
       else if((args[0]?.mode??args[0])===24||/^(arrival |cast |lookout |ledger writing hand |resting hand |tool grip )/.test(key))
         throw Error('Retired workshop geometry '+key);
       if(key.startsWith('Kez stone ')){o.view='stone';o.surfaces.add(key.split(' ')[2])}
       if(key.startsWith('Beckford task bulb ')){o.lit||=key.endsWith('true');o.dark||=key.endsWith('false')}
       if(key==='Apprentice tin lid'&&basis[2][1]>.9)o.lidOpen=true;
       if(key==='Apprentice tin receipt')o.receipt=true;
       if(key==='Apprentice tin tray'){
         o.view='tin';
         if(pos[1]>tobinCounterHeight+.20)o.trayUp=true;
         if(o.trayUp&&pos[1]<tobinCounterHeight+.012&&pos[0]>.60)o.trayDown=true;
       }
       if(key==='Lantern socket wrench'){
         o.view='press';
         o.high=Math.max(o.high,pos[1]);o.low=Math.min(o.low,pos[1]);
         const a=Math.atan2(basis[0][2],basis[0][0]);
         if(a>o.lastAngle+.002)o.pulling=true;
         else if(o.pulling&&a<o.lastAngle-.002){o.rotations++;o.pulling=false}
         o.lastAngle=a;
       }
     }
     return mesh(key,build,pos,scale,basis,...args);
   };
   renderer.finish=(...args)=>{
     const desk=p.mission.seatPress?.atDesk;
     if(desk||deskParts.size){
       if(!desk||deskParts.size!==4)throw Error('Incomplete lookout at the ledger '+[...deskParts].join(', '));
       deskParts.clear();o.lookoutFrames++;o.view='ledger';
     }
     return finish(...args);
   };
   // Setup has already painted frame zero. Observe it again at the same
   // game time, before the capture loop advances the first control.
   ${lab?'renderBeckfordLab':tobin?'renderTobinWorkshop':'renderLanternWorkshop'}(0);
   const spoken=workshopVisitLines('${room}');
   return spoken.map(([s,t],i)=>({at:workshopVisits['${room}'].lines[i],path:VoiceBank.clips[VoiceBank.key(t,s)]}));
 })()`);
 if(radio.length!==3||radio.some(cue=>!cue.path||!Number.isFinite(cue.at)))throw Error('Missing workshop voice cue '+room);
 return {radio,async frame(i){
   await evaluate(`workshopVisitInput('${room}',${i},${hz});
     (()=>{const o=workshopRecording,m=p.mission,near=${lab?'m.labBench?.approach':tobin?'m.tobinBench.approach':'m.seatPress.approach'};
       const expected=m.labBench?.inspecting?'stone':m.tobinBench?.inside?'tin':m.seatPress?.inside?'press':m.seatPress?.atDesk?'ledger':'dialogue';
       const line=${lab?'m.labLine':'m.refugeLine||0'};
       if(o.view!==expected)throw Error('Expected '+expected+' at frame ${i}, received '+o.view);
       if(o.view==='dialogue')o.painted.add(line);
       o.deskSeen||=m.seatPress?.deskApproach>=.99;if(o.deskSeen&&m.seatPress.deskApproach<=.01)o.atBenchAgain=true;
       o.close||=near>=.99;if(o.close&&near<.01&&o.view==='dialogue')o.returned=true;
       o.lines.add(line);o.view=null})()`);
 },async finish(){
   const s=await evaluate(`(()=>{const o=workshopRecording;return {painted:o.painted.size,lines:o.lines.size,close:o.close,returned:o.returned,
     tin:o.lidOpen&&o.receipt&&o.trayUp&&o.trayDown,desk:o.deskSeen&&o.atBenchAgain,lookoutFrames:o.lookoutFrames,angles:o.surfaces.size,switches:o.lit&&o.dark,stroke:o.high-o.low,cycles:o.rotations,
     note:Object.values(p.notebook).some(e=>e.id==='${lab?'kez-stone':tobin?'greyhaven-tool-tin':'lantern-ejector-seat'}')}})()`);
   const verified=lab?s.switches&&s.angles>=6:
     tobin?s.tin:s.desk&&s.lookoutFrames>0&&s.cycles===15&&Math.abs(s.stroke-.018)<=.0001;
   if(s.painted!==3||s.lines!==3||!s.close||!s.returned||!s.note||!verified)
     throw Error('Incomplete '+room+' workshop recording '+JSON.stringify(s));
   if(tobin)return 'three studio lines, released hasp, hinged lid, lifted and set-down tray, notebook entry and return to Tobin';
   return lab?'three spoken lines, illuminated and dim specimen turns, notebook discovery and return to Van Esch':
     'three spoken lines, fifteen ratchet pulls, eighteen millimetres of runner correction and the lookout marking the flight ledger';
 }};
}
