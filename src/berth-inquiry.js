'use strict';

// An extra job from the tug office. The flight uses working traffic clocks.
// Which of the two crews can be cleared depends on the recovered recorder.
function tugLead(){
 return p.fennClaim.decision==='print'?
  'Two tug crews brought slips to the Commercial after they saw your names.':
  'The adjuster sent two more slips to Nell in a sealed envelope.';
}
function berthInquiry(){
 const claim=p.fennClaim;
 if(!claim?.kept||claim.inquiry||!fennAtCounter()||!fennClaimAvailable())return null;
 const steps=fieldSurveySteps(false);
 for(const step of steps)step.system=p.system;
 steps.push({kind:'dock',fieldHandoff:true,system:p.system,targetName:p.port,
   text:'Bring the sealed recorder to Verdant Reach. File the corrected arrival at Dispatch.'});
 return {title:'One berth, two tugs',kind:'Survey',employer:portOwner(p.port),system:p.system,
   brief:tugLead()+' Both crews have a clearance for berth six at exactly the same second. One captain has been grounded. Check the traffic clocks and bring the faulty recorder back to the yard. Keep one cargo unit free.',
   rankRequired:4,reward:3900,berthInquiry:true,fieldSeed:'Verdant Reach/tow/'+p.hullRegistry,steps};
}
const towSlips={west:['Sedge','W','41'],east:['Marigold','E','73']};
function berthInquiryDesk(s){
 const [tug,tell]=towSlips[s.faulty],slips=Object.values(towSlips);
 const rows=slips.map(([name,key,no])=>'<div class="equiprow"><b>'+name+'</b><span>14:08:11 · '+key+'–'+no+'</span></div>').join('');
 return '<article class="leftcard section"><span class="eyebrow">Nell Fenn · Berth six</span><h2>One berth, two tugs</h2>'+
  '<p>“Both slips say landed. I checked the seal on your recorder against the tug logs.”</p>'+rows+
  '<p>Recovered '+tell+' recorder · Outer approach sensor still occupied at 14:08:11. Clamps closed 37 seconds later.</p>'+
  (s.asked?'<p>Lane control · “'+esc(surveyRadio.clockQuestion)+'”</p>':'')+
  '<p>'+tug+' was still on approach. Its captain was holding short of the occupied berth.</p>'+
  '<div class="actions">'+(!s.asked?button('Who signed both clearances?','surveyhandoff:ask'):'')+
  button('File corrected arrival · '+num(p.mission.def.reward)+' cr','surveyhandoff:deliver','act primary')+'</div></article>';
}
function settleTugEntry(s){
 const [tug]=towSlips[s.faulty];
 p.fennClaim.inquiry={tug,recorder:s.faulty};
 log('Verdant Reach · '+tug+' was still in the approach lane. Captain cleared to fly again.');
}
function tugOfficeReply(){
 const claim=p.fennClaim;
 if(!claim?.kept||!fennAtCounter())return '';
 if(!claim.inquiry)return p.mission||!fennClaimAvailable()?'':
  '<article class="leftcard section fenn-counter"><span class="eyebrow">Nell Fenn · Accounts</span><h2>One berth, two tugs</h2>'+
  '<p>'+tugLead()+' “'+esc(fennLine('lead').line)+'”</p>'+
  button('See the tug contract at Dispatch','dock:dispatch','act')+fennListen()+'</article>';
 return fennFamilyCard(claim);
}
