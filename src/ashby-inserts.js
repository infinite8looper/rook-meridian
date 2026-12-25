'use strict';
// Determine the insert by the original line. Either callback can be present,
// so a fixed cue number would sometimes show the wrong side of the key.
let ashbyInsert=null;
// The acted conversation between close-ups, with its own scene and clocks.
let ashbyStage=null;
function ashbyProp(room,line){
 const lines=ashbyRooms[room];
 if(room==='after'&&line===lines[0][1])return 'lift';
 if(room==='pad'&&line===lines[4][1])return 'manifest';
 if(room==='witness'&&line===lines[3][1])return 'mark';
 if(room==='bar'){
  const index=lines.findIndex(row=>row[1]===line);
  return ['scan','crossing','terms'][index-4]||null;
 }
 return null;
}
function showAshbyProp(id){
 const tracking=id&&ashbyInsert&&ashbyInsert.case&&['scan','crossing','terms'].includes(id);
 const elapsed=tracking?ashbyInsert.elapsed:0;
 ashbyInsert=id?{id,age:0,elapsed,case:['scan','crossing','terms'].includes(id)}:null;
 if(!id)return;
 setBackdrop('');
 overlay.style.display='none';
 if(!tracking)cutPicture();
}
function updateAshbyInsert(dt){
 const cue=ashbyInsert;
 if(!cue)return;
 cue.elapsed+=dt;cue.age+=dt;
 if(cue.id==='lift')return HearthLift.render(cue,dt);
 if(!cue.case)return renderAshbyManifest(cue);
 const r=renderer;
 if(!Art.image(SlateCase.art)||!Art.image('art/ashby-counter.webp'))return r.storyFrame('art/hearth-customs-key.webp');
 const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const aspect=(r.canvas.clientWidth||16)/(r.canvas.clientHeight||9);
 const cam=ashbyIssueCamera(cue.elapsed,aspect,still);
 r.fog=null;r.spaceDust=null;r.canvasBody=null;r.projectorContacts=null;r.projectorContact=null;
 r.begin(cam,null,'#1b1109',prefs.quality);
 const message=ashbyIssueMessage(cue.id).join('|');
 for(const [i,part] of ['table','lid','lining','shell','key','display'].entries()){
  const table=part==='table',display=part==='display';
  // Retain the key, foam, latch, lid and hinges exactly as they will be
  // seen later. Only the work surface and the authorization have changed.
  const key=table?'ashby-counter':'slate-case-'+part+(display?message:'');
  r.mesh(key,()=>{
   const m=SlateCase.mesh(part);
   if(display)m.surfaceAtlas='paper/slate-auth/'+message;
   if(table)m.surfaceAtlas='paper/ashby-counter';
   return m;
  },[0,0,0],1,V.basis(),r.gl&&['key','shell','lid'].includes(part)?43:30,'#ffffff',null,null,null,[0,i,0]);
 }
 const k=still?1:clamp(cue.age/.85,0,1);
 if(k<1)r.glow(SlateCase.pane(k,.51,.16),'#fca34f',.51*Math.sin(Math.PI*k));
 r.glow(SlateCase.lid(1365,255,.145),'#73ff96',.25+.4*(1-k));
 r.finish(true);
}
function ashbyIssueMessage(id){
 if(id==='terms')return ['CONCORD  /  CUSTODY','LIVE TRANSFER','REQUIRED'];
 if(id==='crossing')return ['CONCORD  /  GATES','RED MESA','ONLY'];
 return ['HEARTH  /  CUSTOMS','BONDED SCAN','POD LINK'];
}
function ashbyIssueCamera(elapsed,aspect,still){
 // Fitted against thirteen common landmarks in the two reference frames.
 const k=still?0:1-Math.exp(-elapsed/12);
 const basis=V.basis(-.387553+.058*k,-.641766+.038*k,-.001112-.008*k);
 const aim=[.05*k,-.876468+.15*k,1.007863];
 const eye=V.sub(aim,V.mul(basis[2],84.68885-6.17*k));
 const fov=2*Math.atan(SlateCase.H/(2*SlateCase.F)*clamp(SlateCase.W/(aspect*SlateCase.H),1,1.19));
 return {eye,basis,fov,closeupDetail:true,serviceInspection:true};
}
