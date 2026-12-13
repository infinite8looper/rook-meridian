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
   text:'Bring the sealed recorder to Verdant Reach. Compare the two tow slips at Dispatch.'});
 return {title:'One berth, two tugs',kind:'Survey',employer:portOwner(p.port),system:p.system,
   brief:tugLead()+' Both crews have a clearance for berth six at exactly the same second. One captain has been grounded. Check the traffic clocks and bring the faulty recorder back to the yard. Keep one cargo unit free.',
   rankRequired:4,reward:3900,berthInquiry:true,fieldSeed:'Verdant Reach/tow/'+p.hullRegistry,steps};
}
const towSlips={west:['Sedge','W','41'],east:['Marigold','E','73']};
function berthInquiryDesk(s){
 const [tug,tell]=towSlips[s.faulty],slips=Object.values(towSlips);
 const rows=slips.map(([name,key,no])=>'<div class="equiprow"><b>'+name+'</b><span>14:08:11 · '+key+'–'+no+'</span></div>').join('');
 const buttons=slips.map(([name])=>button('Reopen '+name,'surveyhandoff:'+name,'act')).join('');
 return '<article class="leftcard section"><span class="eyebrow">Nell Fenn · Berth six</span><h2>One berth, two tugs</h2>'+
  '<p>“Both slips say landed. The seal tells you which repeater signed it. W is west, E is east.”</p>'+rows+
  '<p>Recovered '+tell+' recorder · Outer approach sensor still occupied at 14:08:11. Clamps closed 37 seconds later.</p>'+
  (s.asked?'<p>Lane control · “'+esc(surveyRadio.clockQuestion)+'”</p>':'')+
  (s.reopened?'<p>'+tug+' was still on approach. Its captain was holding short of the occupied berth.</p>':
    '<p>Which entry put a tug on the ground too soon?</p>')+
  (s.disputed?'<p role="status">That clearance came from the clock that passed inspection. Match the seal to the recorder.</p>':'')+
  '<div class="actions">'+(!s.asked?button('Who signed both clearances?','surveyhandoff:ask'):'')+
  (s.reopened?button('File corrected arrival · '+num(p.mission.def.reward)+' cr','surveyhandoff:deliver','act primary'):buttons)+'</div></article>';
}
function reopenTugEntry(s,name){
 if(s.reopened||!Object.values(towSlips).some(([tug])=>tug===name))return;
 const [correct]=towSlips[s.faulty];
 if(name===correct){s.reopened=correct;delete s.disputed}
 else s.disputed=true;
 save();stationPage('dispatch');
}
function settleTugEntry(s){
 const claim=p.fennClaim;
 claim.inquiry={tug:s.reopened,recorder:s.faulty};
 log('Verdant Reach · '+s.reopened+' was still in the approach lane. Captain cleared to fly again.');
}
function tugOfficeReply(){
 const claim=p.fennClaim;
 if(!claim?.kept||!fennAtCounter())return '';
 if(!claim.inquiry)return p.mission||!fennClaimAvailable()?'':
  '<article class="leftcard section fenn-counter"><span class="eyebrow">Nell Fenn · Accounts</span><h2>One berth, two tugs</h2>'+
  '<p>'+tugLead()+' “Look at the times. Unless one tug landed on top of the other, I think we’ve found our next mistake.”</p>'+
  button('See the tug contract at Dispatch','dock:dispatch','act')+'</article>';
 const tug=esc(claim.inquiry.tug);
 const line=claim.decision==='print'?
  '“I sent the correction to the paper. They printed it over the tide tables. First time I’ve ever seen a captain frame a weather page.”':
  '“Only the captain and the adjuster got copies. This morning he sent me a photograph of the view from the pilot’s seat.”';
 return '<article class="leftcard section"><span class="eyebrow">Nell Fenn · Accounts</span><h2>'+tug+' is flying again</h2>'+
  '<p>'+line+'</p><p>There’s a new entry on the last page of the ledger. Under time of arrival, in three different hands, it says “when the clamps close.”</p></article>';
}
