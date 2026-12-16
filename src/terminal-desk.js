'use strict';

let inspectedPosting=0;

// Preview only the selected posting. Use the same live lanes as Plot intercept.
// The planner's cost includes coupling and is not a distance flown in cruise.
function postingLaneHint(job){
 if(!job.patrolFix)return '';
 const home=laneRoutePort(job.issuer),site=bountyLayout(job)?.[0];
 if(!home||!site)return '';
 const {entries,exits}=npcLanePlan(home,{pos:site},true);
 if(!entries.length)return '';
 let prev=contactFix(home),distance=0;
 for(const [i,id] of entries.entries()){
  const entry=getE(id);
  distance+=dist(prev,entry.pos);
  prev=getE(exits[i]).pos;
 }
 const km=((distance+dist(prev,site))/1000).toFixed(1);
 return '<p class="posting-course">'+entries.length+' lane '+(entries.length===1?'leg':'legs')+' · about '+km+' km outside the lanes<br>Controls → Nav → Plot intercept</p>';
}

function terminalDeskBody(offers){
 const desk=dispatchVendorRows[p.port];
 if((!p.dispatchRevision&&!p.arrivalStandings)||!desk?.[1])return '';
 if(!offers.length){
  const reason=dispatchEmployers().length?'No assignments at this terminal match your current flight clearance.':'The resident factions require standing above −20 to issue a posting.';
  return '<section class="leftcard terminal-empty"><h2>Mission terminal</h2><p>'+esc(reason)+'</p></section>';
 }
 const index=clamp(inspectedPosting,0,offers.length-1),selected=offers[index];
 const passage=selected.terminalPassage;
 const route=passage?(passage.kind==='hole'?'Jump hole':'Jump gate')+' to '+selected.system:'Local flight in '+selected.system;
 const fix=selected.patrolFix,spec=selected.steps[0].terminalSupport;
 const allies=selected.patrolCrew?spec.count+' '+(spec.arrivals.length===3?'per wave · ':spec.count===1?'ship · ':'ships · ')+patrolArrival(spec):selected.backup?selected.employer+' wing':'Fly independently';
 const course=fix?fix.km+' km from berth · '+fix.offset+' km from '+fix.mark:route;
 const rows=offers.map((offer,i)=>'<button type="button" class="posting-row" data-action="readposting:'+i+'" aria-pressed="'+(i===index)+'">'+
  '<span class="posting-issuer">'+esc(offer.employer)+'</span><span class="posting-title">'+esc(offer.title)+'<small>'+esc(offer.targetFaction)+(offer.patrolFix?' · '+esc(offer.patrolFix.km)+' km':'')+'</small></span>'+
  '<span class="posting-level" aria-label="Difficulty '+offer.difficultyLevel+'">'+offer.difficultyLevel+'</span>'+
  '<span class="posting-pay">'+num(offer.reward)+' cr</span></button>').join('');
 return '<section class="terminal-register" aria-label="Mission terminal"><div class="terminal-list"><h2>Mission terminal</h2>'+
  '<div class="posting-columns" aria-hidden="true"><span>Issuer</span><span>Assignment</span><span>Level</span><span>Payment</span></div>'+
  '<div class="posting-scroll">'+rows+'</div></div><article class="posting-detail" aria-label="Selected assignment">'+
  '<span class="eyebrow">'+esc(selected.kind)+' · '+esc(selected.system)+'</span><h3>'+esc(selected.title)+'</h3>'+
  '<p>'+esc(selected.brief)+'</p><dl><div><dt>Employer</dt><dd data-posting-issuer>'+esc(selected.employer)+'</dd></div>'+
  '<div><dt>Target faction</dt><dd>'+esc(selected.targetFaction)+'</dd></div>'+
  '<div><dt>Difficulty</dt><dd>'+selected.difficultyLevel+'</dd></div>'+
  '<div><dt>Payment</dt><dd class="posting-amount" data-posting-pay>'+num(selected.reward)+' cr</dd></div>'+
  '<div><dt>Route</dt><dd>'+esc(course)+'</dd></div><div><dt>Support</dt><dd>'+esc(allies)+'</dd></div></dl>'+
  postingLaneHint(selected)+button('Accept assignment','takeposting:'+index,'act primary','Accept '+selected.title)+
  '</article></section>';
}

function terminalDeskAction(action,key){
 const ferry=action==='reviewferry';
 if(!ferry&&action!=='readposting'&&action!=='takeposting')return false;
 if(mode!=='station'||lastPortTab!=='dispatch'||p.mission)return true;
 const index=Number(key),offers=terminalJobs();
 if(!Number.isInteger(index)||!offers[index]||ferry&&!offers[index].patrolCall?.ward)return true;
 if(action==='takeposting')startMission('job',0,offers[index]);
 else{
  inspectedPosting=index;
  const scroll=ui.querySelector('.posting-scroll')?.scrollTop||0;
  refreshStation();
  const list=ui.querySelector('.posting-scroll');
  if(list)list.scrollTop=scroll;
  setFocusAction('readposting:'+index,true);
  if(ferry)ui.querySelector('.posting-detail')?.scrollIntoView?.({block:'nearest'});
 }
 return true;
}


function commissionChart(job){
 const stage=job.steps[0];
 if(job.bountySeed)return bountyBrief(job);
 if(stage.kind==='boardDisposal')return disposalChart(stage);
 if(stage.kind==='boardStrike'&&stage.sites)return contractRouteBrief(stage.issuer,stage.sites.slice(0,1),'Freight listening buoy','Read the buoy for the installation bearing.');
 return '';
}

function showCommissionBrief(index){
 if(mode!=='station'||lastPortTab!=='dispatch'||p.mission||!Number.isInteger(index))return;
 const job=jobs()[index];
 if(!job)return;
 const restriction=contractRestriction(job);
 const body='<article class="commission-brief leftcard"><span class="eyebrow">'+esc(job.kind)+' · Local contract</span>'+
  '<h2>'+esc(job.title)+'</h2><p>'+esc(job.brief)+'</p>'+custodyPrep(job)+commissionChart(job)+
  '<dl><div><dt>Employer</dt><dd>'+esc(job.employer)+'</dd></div><div><dt>Destination system</dt><dd>'+esc(job.system)+'</dd></div>'+
  '<div><dt>Pilot rank</dt><dd>'+job.rankRequired+'</dd></div><div><dt>Payment</dt><dd>'+num(job.reward)+' cr</dd></div></dl>'+
  (restriction?'<p>'+esc(restriction)+'</p>':'')+
  (!contractRestriction(job,true)?recoveryPrep(job,index,'brief'):'')+
  '<div class="actions">'+button('Accept contract','job:'+index,'act primary','Accept '+job.title,!!restriction)+button('Return to board','dock:dispatch','act')+'</div></article>';
 shell(p.system+' / '+sys().house,p.port,body,'',stationTabs(),'landing');paintBountyCharts();
}
