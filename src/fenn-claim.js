'use strict';

// Preserve the record only once the stop ends. A failed interception can be
// retried and should leave neither a claim nor telemetry from the lost ship.
function recordFennRelease(s,ship){
 if(!ship?.driveOut||p.fennStop)return;
 p.fennStop={
  reader:s.wardScan?'Ward':s.scans.includes('survey')?'Rook':null,
  held:Math.floor(s.time),pieces:ship.cargo?.Artifacts,
  hull:Math.ceil(100*ship.health/ship.maxHealth),camera:!!surveyedRedMesa()
 };
}
function fennClaimAvailable(){
 // The original detention can scroll out of an older pilot's 50-entry log.
 // The signed correction remains evidence even without newer flight telemetry.
 return p.slot==='classic'&&p.chapter>=2&&(p.fennTestimony||p.fennClaim?.sent||p.log.some(line=>line.includes('Detention record · Merrit Fenn')));
}
function fennAtCounter(){
 return p.system==='Colorado'&&p.port==='Pueblo Station';
}
function fennCanPlot(){
 const s=p.fennClaim;
 return p.port&&s?.sent&&fennClaimAvailable()&&!s.decision&&!fennAtCounter()&&!p.mission&&
  p.chapter===2&&!p.willardInvited&&knownSystems().has('Colorado');
}
function fennMapLink(){
 if(!fennCanPlot())return '';
 return p.fennClaim.course?'<p>Verdant Reach marked · Launch when ready.</p>':
  button('Show Verdant Reach on map','fenn:map','act');
}
function fennChartAction(){
 if(mapChoice!=='Colorado'||!fennCanPlot())return '';
 return '<p>Nell Fenn · Verdant Reach bar</p>'+
  button('Plot to Verdant Reach','fenn:course','act','',!chartedPath(p.system,'Colorado').length);
}
function cancelFennCourse(){
 if(!p.fennClaim?.course)return;
 delete p.fennClaim.course;
 if(routeEnd==='Colorado')routeEnd=null;
}
function fennLocalTarget(){
 return p.fennClaim?.course&&!p.mission&&p.system==='Colorado'&&!routeEnd&&laneRoutePort('Pueblo Station');
}
function fennRecord(){
 const stop=p.fennStop;
 // A pilot imported from before the recorder has the signed testimony.
 // Never manufacture a timestamp, condition or scanner attribution for it.
 if(!stop)return 'Signed testimony · Fenn held a carriage license. His drive was offline when the patrol released him.';
 const manifest=stop.reader?stop.reader+' read the cargo bond. ':'';
 const count=stop.pieces==null?'':stop.pieces+' licensed pieces. ';
 return manifest+count+'At release · '+stop.held+' s since surrender · hull '+stop.hull+'% · drive offline · recovery requested.';
}
function fennLog(){
 if(!fennClaimAvailable())return '';
 const s=p.fennClaim;
 const line=!s?.sent?'Open the survey pilot’s claim in Station news. I owe Fenn a copy of the stop.':
  !s.met?'I sent the correction. His daughter has the yard ledger at the Verdant Reach bar.':
  !s.decision?'The ledger has a blank space for a witness. Meet Nell at the Verdant Reach bar.':
  s.decision==='print'?'Nell and I put the yard figures in the Commercial. We kept the family seal out of it.':
  'Nell took my signed copy to the adjuster. The yard ledger stayed in her hands.';
 const finding=s?.inquiry;
 const carbon=finding?'<p>Berth six · '+esc(finding.tug)+' · '+esc(finding.recorder)+' recorder. The log said 14:08:11. The clamps closed at 14:08:48.</p>'+
  (s.decision==='print'?'<p>The Commercial ran a correction above the tide tables.'+(p.newsClips?.includes('berth-six')?' I kept the clipping.':' I can file it from Station news.')+'</p>':
    '<p>Private enclosure · “I got my seat back. You can see my street from up here. Third light in from the lock.”</p>'):
  s?.kept?'<p>Two slips with the same arrival time. Ask at Verdant Reach Dispatch about One berth, two tugs.</p>':'';
 return '<details class="section"><summary>Red Mesa · The missing tow</summary><p>'+esc(fennRecord())+'</p><p>'+esc(line)+'</p>'+carbon+(s?.family?.home?'<p>The first turn · '+s.family.seconds+' s alongside Merrit. Cold and warm readings returned to Nell.</p>':'')+'</details>';
}
function fennClaimBody(){
 if(!fennClaimAvailable())return '';
 const s=p.fennClaim;
 if(s?.decision)return '<p>Signed correction received · Carbon copy in the pilot log.</p>';
 if(s?.sent)return '<aside><b>Signed correction received</b><p>“'+esc(fennLine('letter').line)+'” · Nell Fenn</p>'+fennMapLink()+'</aside>';
 if(!s)return button('Compare the release docket','fenn:open','act');
 const camera=p.fennStop?.camera;
 const proof=(key,title,selected)=>'<button type="button" class="act" aria-pressed="'+!!selected+'" data-action="fenn:'+key+'">'+(selected?'✓ ':'＋ ')+esc(title)+'</button>';
 return '<aside class="fenn-claim"><b>From Nell Fenn · Accounts</b>'+
  '<p>“'+esc(fennLine('docket').line)+'”</p>'+
  '<p><b>Docket</b> · M. Fenn · Left under own power</p>'+
  '<p><b>My flight record</b> · '+esc(fennRecord())+'</p>'+
  '<div class="actions">'+proof('bond','Carrier license',s.bond)+proof('drive','Drive at release',s.drive)+
  (camera?proof('seal','Seal photo',s.seal):'')+proof('pod','Prisoner transfer',s.pod)+'</div>'+
  (s.error?'<p role="status">'+esc(s.error)+'</p>':'')+
  button('Sign and send to Nell','fenn:send','act')+'</aside>';
}
function fennCounter(tab){
 if(!fennClaimAvailable()||p.fennClaim?.kept)return '';
 const s=p.fennClaim;
 if(p.system===homeSys&&p.port==='Battleship Platte'&&!s?.met&&tab==='concourse')
  return '<article class="leftcard section"><h2>Nell Fenn · Accounts</h2>'+
   (s?.sent?'<p>She’s asked me to meet her at the Verdant Reach bar in Red Mesa.</p>'+fennMapLink():
    '<p>The Commercial has a story about a drive repair. I know the name on the bill.</p>'+button('Read Fenn’s claim','fenn:story','act'))+'</article>';
 if(!s?.sent||!fennAtCounter())return '';
 let body;
 if(tab==='concourse')body=button('Find Nell at the bar','dock:bar','act');
 else if(!s.met)body='<p>A woman has drawn a row of tiny houses up the margin of a ledger. She’s using the roof of the last one to point at a figure.</p>'+
  '<p>“'+esc(fennLine('meet').line)+'”</p>'+
  button('Give her my seat and look at the figures','fenn:meet','act');
 else if(!s.decision)body='<p>“'+esc(fennLine('slips').line)+'”</p>'+
  '<p>“'+esc(fennLine('choice').line)+'”</p>'+
  '<div class="actions">'+button('Sign the private appeal','fenn:appeal','act')+button('Put our names to the figures','fenn:print','act')+'</div>';
 else body='<p>'+esc(s.decision==='print'?
  'Nell folds the slip into a paper house. “'+esc(fennLine('print').line)+'”':
  'The adjuster stamps the third slip. Nell goes out to the corridor. A minute later a man leans round the door. “Thank you for putting the time down,” he says.')+'</p>'+
  button('Keep the carbon copy','fenn:keep','act');
 return '<article class="leftcard section fenn-counter"><span class="eyebrow">Verdant Reach · Nell Fenn</span><h2>The missing tow</h2>'+body+(prefs.voice?button('Listen to '+(s.decision==='appeal'?'Merrit':'Nell'),'fenn:listen','act'):'')+'</article>';
}
function fennClaimAction(action){
 if(action==='course'&&mode==='menu'&&page==='map'&&chart.level==='sector'&&mapChoice==='Colorado'&&fennCanPlot()&&chartedPath(p.system,'Colorado').length){
  cancelMailCourses();delete p.launchTarget;
  p.fennClaim.course=true;
  routeEnd=p.system==='Colorado'?null:'Colorado';
  const next=routeTarget();
  if(next)focusId=next.id;
  save();back();notify('Course plotted · Verdant Reach bar');return;
 }
 if(mode!=='station'||!fennClaimAvailable())return;
 const s=p.fennClaim;
 if(lastPortTab==='bar'&&residentVisit()?.selected)return;
 if(s?.kept||action==='listen')return fennFamilyAction(action,s);
 if(action==='map'&&fennCanPlot()){
  mapChoice='Colorado';chart.level='sector';chart.zoom=1;chart.offset=[0,0];chart.query='';
  openPage('map');return;
 }
 if(action==='story'&&lastPortTab==='concourse'&&p.system===homeSys&&p.port==='Battleship Platte'){
  currentReport='fenn';stationPage('news');return;
 }
 if(lastPortTab==='news'&&currentReport==='fenn'&&!s?.sent){
  if(action==='open'&&!s)p.fennClaim={};
  else if(!s)return;
  else if(['bond','drive','pod','seal'].includes(action)){
   if(action==='seal'&&!p.fennStop?.camera)return;
   s[action]=!s[action];delete s.error;
  }else if(action==='send'){
   if(s.pod||s.seal)s.error=s.pod?'That was a different pilot. Leave his transfer out.':'The picture belongs to the family. The license identifies the ship.';
   else if(!s.bond||!s.drive)s.error='Nell needs both the carrier’s identity and the condition of the drive.';
   else{
    p.fennClaim={sent:true};
    log('Merrit Fenn · Sent the corrected release record. Meet Nell at the Verdant Reach bar in Red Mesa.');
   }
  }else return;
 }else if(lastPortTab==='bar'&&fennAtCounter()&&s?.sent&&!s.kept){
  if(action==='meet'&&!s.met)s.met=true;
  else if(s.met&&!s.decision&&['appeal','print'].includes(action)){
   s.decision=action;
   log(action==='print'?'Red Mesa Commercial · Nell and I signed the yard figures.':'Verdant Reach · The adjuster accepted Fenn’s tow slip.');
  }else if(action==='keep'&&s.decision)s.kept=true;
  else return;
 }else return;
 save();refreshStation();
 if(['open','send','meet','appeal','print','keep'].includes(action)){
  if(action==='open')hearFenn('docket');
  if(action==='send'&&p.fennClaim.sent)hearFenn('letter');
  if(action==='meet')hearFenn('slips','choice');
  if(action==='print'||action==='appeal')hearFenn(action==='print'?'print':'thanks');
  if(action==='keep'&&!p.mission)hearFenn('lead');
  const card=lastPortTab==='news'?'.port-news article aside':'.fenn-counter';
  ui.querySelector(card)?.scrollIntoView?.({block:'center'});
 }
}
