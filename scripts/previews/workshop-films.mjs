// Verify the film against the models submitted to the real game renderer.
export async function workshopFilm(evaluate,room,hz){
 const lab=room==='beckford',tobin=room==='tobin';
 const radio=await evaluate(`(()=>{
   if(!lastRender)lastRender=performance.now();
   const o=globalThis.workshopRecording={cast:new Set(),lines:new Set(),surfaces:new Set(),close:false,returned:false,
     lidOpen:false,receipt:false,trayUp:false,trayDown:false,
     deskSeen:false,atBenchAgain:false,pencil:false,high:-Infinity,low:Infinity,rotations:0,lastAngle:0,pulling:false,lit:false,dark:false};
   const mesh=renderer.mesh.bind(renderer);
   renderer.mesh=(key,build,pos,scale,basis,...args)=>{
     if(typeof key==='string'){
       if(key.startsWith('arrival head '))o.cast.add(key.slice(13));
       if(key==='ledger writing hand 1')o.pencil=true;
       if(key.startsWith('Kez stone '))o.surfaces.add(key.split(' ')[2]);
       if(key.startsWith('Beckford task bulb ')){o.lit||=key.endsWith('true');o.dark||=key.endsWith('false')}
       if(key==='Apprentice tin lid'&&basis[2][1]>.9)o.lidOpen=true;
       if(key==='Apprentice tin receipt')o.receipt=true;
       if(key==='Apprentice tin tray'){
         if(pos[1]>tobinCounterHeight+.20)o.trayUp=true;
         if(o.trayUp&&pos[1]<tobinCounterHeight+.012&&pos[0]>.60)o.trayDown=true;
       }
       if(key==='Lantern socket wrench'){
         o.high=Math.max(o.high,pos[1]);o.low=Math.min(o.low,pos[1]);
         const a=Math.atan2(basis[0][2],basis[0][0]);
         if(a>o.lastAngle+.002)o.pulling=true;
         else if(o.pulling&&a<o.lastAngle-.002){o.rotations++;o.pulling=false}
         o.lastAngle=a;
       }
     }
     return mesh(key,build,pos,scale,basis,...args);
   };
   const spoken=workshopVisitLines('${room}');
   return spoken.map(([s,t],i)=>({at:workshopVisits['${room}'].lines[i],path:VoiceBank.clips[VoiceBank.key(t,s)]}));
 })()`);
 return {radio,async frame(i){
   await evaluate(`workshopVisitInput('${room}',${i},${hz});
     (()=>{const o=workshopRecording,m=p.mission,near=${lab?'m.labBench?.approach':tobin?'m.tobinBench.approach':'m.seatPress.approach'};
       o.deskSeen||=m.seatPress?.deskApproach>=.99;if(o.deskSeen&&m.seatPress.deskApproach<=.01)o.atBenchAgain=true;
       o.close||=near>=.99;if(o.close&&near<.01)o.returned=true;o.lines.add(${lab?'m.labLine':'m.refugeLine||0'})})()`);
 },async finish(){
   const s=await evaluate(`(()=>{const o=workshopRecording;return {cast:[...o.cast],lines:o.lines.size,close:o.close,returned:o.returned,
     tin:o.lidOpen&&o.receipt&&o.trayUp&&o.trayDown,desk:o.deskSeen&&o.atBenchAgain&&o.pencil,angles:o.surfaces.size,switches:o.lit&&o.dark,stroke:o.high-o.low,cycles:o.rotations,
     note:Object.values(p.notebook).some(e=>e.id==='${lab?'kez-stone':tobin?'greyhaven-tool-tin':'lantern-ejector-seat'}')}})()`);
   const verified=lab?s.cast.includes('van-esch')&&s.cast.includes('kade')&&s.switches&&s.angles>=6:
     tobin?s.cast.includes('tobin')&&s.tin:s.cast.includes('mair')&&s.cast.includes('kade')&&s.desk&&s.cast.includes('lookout')&&s.cycles===15&&Math.abs(s.stroke-.018)<=.0001;
   if(!s.cast.includes('rook')||s.lines!==3||!s.close||!s.returned||!s.note||!verified)
     throw Error('Incomplete '+room+' workshop recording '+JSON.stringify(s));
   if(tobin)return 'three studio lines, released hasp, hinged lid, lifted and set-down tray, notebook entry and return to Tobin';
   return lab?'three spoken lines, illuminated and dim specimen turns, notebook discovery and return to Van Esch':
     'three spoken lines, fifteen ratchet pulls, eighteen millimetres of runner correction and the lookout marking the flight ledger';
 }};
}
