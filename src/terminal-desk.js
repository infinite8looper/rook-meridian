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

// A landing permit belongs to the port. The organizations renting the
// terminal have their own hiring threshold, even at a neutral freeport.
function closedHiringDesk(desk){
 const room=residentRoom(),brokers=!room||room.publicBroker?brokerOffers():[];
 const list=desk[2].map(([index])=>{
  const name=factionLedgerNames[index],cost=brokers.includes(name)?reconciliationCost(name):null;
  return {name,cost};
 });
 const rows=list.map(({name,cost})=>{
  const standing=standingText(factionStanding(name));
  const quote=cost==null?'':' · Bar introduction '+num(cost)+' cr'+(cost>p.credits?' ('+num(cost-p.credits)+' cr short)':'');
  return '<li>'+esc(DisplayNames.text(name))+' · '+standing+quote+'</li>';
 }).join('');
 const review=list.some(e=>e.cost!=null)?button('Review introductions at the bar','dispatchbroker','smallBtn'):'';
 return '<section class="leftcard terminal-empty"><h2>Mission terminal</h2>'+
  '<p>Landing authority · '+esc(DisplayNames.text(portOwner(p.port)))+'</p><p>Each employer here requires standing above −20.</p>'+
  '<ul>'+rows+'</ul>'+review+'</section>';
}
function alternateDispatch(){
 if(p.mission||!p.port||routeEnd||p.slot!=='free'&&p.chapter<13||commissionResidents(p.port)?.length!==0)return;
 const here=laneRoutePort(p.port);if(!here)return;
 // Check known ports and standing only. The board itself rolls on arrival.
 const options=world.filter(e=>e!==here&&['station','planet'].includes(e.kind)&&hasFixedBerth(e)&&
  !e.dead&&!e.mission&&chartContactVisible(e)&&dockingAllowed(e)&&sys().ports?.some(o=>o.name===e.name)).filter(e=>{
   const residents=commissionResidents(e.name);
   return residents===null?factionStanding(portOwner(e))>-20:residents.length>0;
  });
 return nearest(options,contactFix(here));
}
function emptyCommissionDesk(){
 const residents=commissionResidents(p.port);
 if(residents?.length!==0)return '<p>No local commissions are available on this shift.</p>';
 const port=alternateDispatch(),reason='<p>No resident employer will issue a commission at your current standing.</p>';
 if(!port)return reason;
 const name=DisplayNames.text(port.name);
 return reason+'<p>Your standing meets the hiring threshold at '+esc(name)+'. Check Dispatch there for current work.</p>'+
  (p.launchTarget===port.name?'<p>'+esc(name)+' selected for launch.</p>':
   button('Select '+name+' for launch','dispatchlead:'+port.id,'smallBtn'));
}
function dispatchLead(action){
 if(mode!=='station'||lastPortTab!=='dispatch'||p.mission)return;
 if(action==='dispatchbroker'){
  stationPage('bar');
  const offers=ui.querySelector('.broker-offers');
  if(offers){
   offers.open=true;
   const names=dispatchVendorRows[p.port]?.[2].map(([index])=>'reconcile:'+encodeURIComponent(factionLedgerNames[index]))||[];
   const contact=Array.from(offers.querySelectorAll('button')).find(b=>names.includes(b.dataset.action));
   (contact?.closest('.introduction-desk')||offers).scrollIntoView?.({block:'start'});
  }
  return;
 }
 const port=alternateDispatch();
 if(!port||action!=='dispatchlead:'+port.id)return;
 cancelMailCourses();p.launchTarget=port.name;focusId=port.id;
 save();stationPage('dispatch');
}

function morningPreflight(job){
 if(!job.patrolCall?.ward)return '';
 const {count}=forwardBankCheck(),slots=ship().mounts,warning=slots>count;
 const line='Forward guns '+count+'/'+slots+' · Missiles '+p.missiles+' · Shield batteries '+p.bats;
 return '<aside class="morning-preflight"><strong>'+line+'</strong><p>'+
  (warning?'Buy a compatible gun and choose Add to bank for each empty mount. ':
  'Strafe while tracking to keep clear of incoming fire. ')+
  controlText('Tractor nearby salvage (B) to build net worth.')+'</p>'+
  (warning?button('Check gun mounts','armtab:guns','smallBtn'):'')+'</aside>';
}
function postingStanding(name){
 const value=factionStanding(name);
 return '<dd class="posting-standing">Standing '+standingText(value)+' · '+factionDisposition(value)+'</dd>';
}
// Only ordinary fighter bounties can be upgraded. Rebuild the quote
// from the live board on acceptance. The save keeps the signed terms.
function fighterBounty(job){
 return job?.bountySeed&&(!job.terminal||job.terminalType==='ships')&&
  job.steps.length&&job.steps.every(st=>st.kind==='bounty');
}
function veteranBounty(job){
 if(p.slot!=='classic'||p.chapter!==13||!p.pardonGranted||!fighterBounty(job)||
    (regionalFitSteps.get(job.system)??Infinity)>=veteranPatrolStep)return;
 return {...job,veteranPatrol:true,title:job.title+' · Veteran wing',reward:Math.round(job.reward*1.5)};
}
function bountyAdvice(job){
 if(!fighterBounty(job))return '';
 const fit=patrolBenchmark(job.system);
 if(!fit||fit.tier<4)return '';
 if(fit.homeRefit){
  const {hull,weapon,standard}=fit,other=hull.mounts-1;
  const list=hull.price+weapon.price+other*standard.price;
  return '<p class="small">Suggested fit · '+esc(hull.name+' with 1 × '+weapon.name+' and '+other+' × '+standard.name)+
   ' · Hearth list price '+num(list)+' cr before trade-in</p>';
 }
 const other=fit.standard===fit.weapon?'':' and '+fit.standard.name;
 return '<p class="small">Suggested fit · '+esc(fit.hull.name+' with '+fit.weapon.name+other)+'</p>';
}
function veteranAction(job,index){
 const offer=veteranBounty(job);
 if(!offer)return '';
 const fit=progressionFits[veteranPatrolStep-1];
 const note='Heavier opposition · '+fit.hull.name+' with '+fit.weapon.name+' recommended';
 return '<span class="small" style="flex-basis:100%">'+esc(note)+'</span>'+
  button('Veteran wing · '+num(offer.reward)+' cr',(job.terminal?'vetposting:':'vetjob:')+index,'act',note,!!contractRestriction(job));
}
function terminalDeskBody(offers){
 const desk=dispatchVendorRows[p.port];
 if((!p.dispatchRevision&&!p.arrivalStandings)||!desk?.[1])return '';
 if(!offers.length){
  if(!dispatchEmployers().length)return closedHiringDesk(desk);
  const reason='No assignments at this terminal match your current flight clearance.';
  return '<section class="leftcard terminal-empty"><h2>Mission terminal</h2><p>'+esc(reason)+'</p></section>';
 }
 const index=clamp(inspectedPosting,0,offers.length-1),selected=offers[index];
 const passage=selected.terminalPassage;
 const route=passage?(passage.kind==='hole'?'Jump hole':'Jump gate')+' to '+selected.system:'Local flight in '+selected.system;
 const fix=selected.patrolFix,spec=selected.steps[0].terminalSupport;
 const allies=selected.patrolCrew?spec.count+' '+(spec.arrivals.length===3?'per wave · ':spec.count===1?'ship · ':'ships · ')+patrolArrival(spec):selected.backup?selected.employer+' wing':'Fly independently';
 const course=fix?fix.km+' km from berth · '+fix.offset+' km from '+fix.mark:route;
 const rows=offers.map((offer,i)=>'<button type="button" class="posting-row" data-action="readposting:'+i+'" aria-pressed="'+(i===index)+'" aria-controls="posting-detail">'+
  '<span class="posting-issuer">'+esc(offer.employer)+'</span><span class="posting-title">'+esc(offer.title)+'<small>'+esc(offer.targetFaction)+(offer.patrolFix?' · '+esc(offer.patrolFix.km)+' km':'')+'</small></span>'+
  '<span class="posting-level" aria-label="Difficulty '+offer.difficultyLevel+'">'+offer.difficultyLevel+'</span>'+
  '<span class="posting-pay">'+num(offer.reward)+' cr</span></button>').join('');
 const pay=num(selected.reward)+' cr';
 return '<section class="terminal-register" aria-label="Mission terminal"><div class="terminal-list"><div class="posting-heading"><h2>Mission terminal</h2>'+
  '<span>'+offers.length+' available · Select to review</span></div>'+
  '<div class="posting-columns" aria-hidden="true"><span>Issuer</span><span>Assignment</span><span>Level</span><span>Payment</span></div>'+
  '<div class="posting-scroll">'+rows+'</div></div><article class="posting-detail" id="posting-detail" aria-labelledby="posting-name" tabindex="-1">'+
  '<span class="eyebrow">'+esc(selected.kind)+' · '+esc(selected.system)+'</span><h3 id="posting-name">'+esc(selected.title)+'</h3>'+
  '<p>'+esc(controlText(selected.brief))+'</p>'+bountyAdvice(selected)+'<dl><div><dt>Employer</dt><dd data-posting-issuer>'+esc(selected.employer)+'</dd>'+postingStanding(selected.employer)+'</div>'+
  '<div><dt>Target faction</dt><dd>'+esc(selected.targetFaction)+'</dd>'+postingStanding(selected.targetFaction)+'</div>'+
  '<div><dt>Job difficulty</dt><dd>Level '+selected.difficultyLevel+'</dd></div>'+
  '<div><dt>Payment</dt><dd class="posting-amount" data-posting-pay>'+pay+'</dd></div>'+
  '<div><dt>Route</dt><dd>'+esc(course)+'</dd></div><div><dt>Support</dt><dd>'+esc(allies)+'</dd></div></dl>'+
  postingLaneHint(selected)+'<div class="posting-actions">'+
  button('Accept assignment · '+pay,'takeposting:'+index,'act primary','Accept '+DisplayNames.text(selected.title)+' · '+pay)+
  veteranAction(selected,index)+button('Back to list','postinglist','act')+'</div>'+
  '</article>'+morningPreflight(selected)+'</section>';
}

function terminalDeskAction(action,key){
 if(action==='vetposting'||action==='vetjob'){
  if(mode!=='station'||lastPortTab!=='dispatch'||p.mission||!/^\d+$/.test(key))return true;
  const offers=action==='vetposting'?terminalJobs():jobs();
  const offer=veteranBounty(offers[Number(key)]);
  if(offer)startMission('job',0,offer);
  return true;
 }
 const ferry=action==='reviewferry';
 if(!ferry&&action!=='readposting'&&action!=='takeposting'&&action!=='postinglist')return false;
 if(mode!=='station'||lastPortTab!=='dispatch'||p.mission)return true;
 if(action==='postinglist'){
  const row=ui.querySelector('.posting-row[aria-pressed="true"]');
  row?.focus?.({preventScroll:true});row?.scrollIntoView?.({block:'center'});
  return true;
 }
 const index=Number(key),offers=terminalJobs();
 if(!Number.isInteger(index)||!offers[index]||ferry&&!offers[index].patrolCall?.ward)return true;
 if(action==='takeposting')startMission('job',0,offers[index]);
 else{
  inspectedPosting=index;
  const scroll=ui.querySelector('.posting-scroll')?.scrollTop||0;
  refreshStation();
  const list=ui.querySelector('.posting-scroll');
  if(list)list.scrollTop=scroll;
  // Stacked displays put the briefing beyond the visible list. Open it
  // immediately and return to the same row when the pilot backs out.
  const detail=ui.querySelector('.posting-detail');
  if(detail?.querySelector('[data-action="postinglist"]')?.offsetWidth){
   detail.focus({preventScroll:true});
   detail.scrollIntoView({block:'start'});
  }else{
   setFocusAction('readposting:'+index,true);
   detail?.scrollIntoView?.({block:'nearest'});
  }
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
  '<h2>'+esc(job.title)+'</h2><p>'+esc(controlText(job.brief))+'</p>'+bountyAdvice(job)+custodyPrep(job)+commissionChart(job)+
  '<dl><div><dt>Employer</dt><dd>'+esc(job.employer)+'</dd></div><div><dt>Destination system</dt><dd>'+esc(job.system)+'</dd></div>'+
  '<div><dt>Pilot rank</dt><dd>'+job.rankRequired+'</dd></div><div><dt>Payment</dt><dd>'+num(job.reward)+' cr</dd></div></dl>'+
  (restriction?'<p>'+esc(restriction)+'</p>':'')+
  (!contractRestriction(job,true)?recoveryPrep(job,index,'brief'):'')+
  '<div class="actions">'+button('Accept contract','job:'+index,'act primary','Accept '+job.title,!!restriction)+veteranAction(job,index)+button('Return to board','dock:dispatch','act')+'</div></article>';
 shell(p.system+' / '+sys().house,p.port,body,'',stationTabs(),'landing');paintBountyCharts();
}
