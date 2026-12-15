'use strict';

// An optional correspondence carried in the pilot log. Addresses are
// bearings only. Read each physical record from inspection range.
const couplingTitle='The relief hand';
const couplingCedar='Holman Outpost';
const couplingCardId='milk-run-shift';
const shiftMarks=[['01','JL',4],['02','JL',6],['03','MR',3],['04','MR',2]];
const couplingText={
 offer:'They put one name on the notice for the Milk Run. My sister Min did the back half of that shift. I packed two flasks and I got both of them back. Would you look for her mark?',
 water:'The tap at Canteen reserve punches a crew number into the neck of each flask. Read the punch strip underneath the blue gantry. Leave the water sealed.',
 strip:'Two fills, eleven minutes apart. J. Lorn drew the first. M. Rhun drew the second and signed for the spare cab key.',
 train:'Find the Milk Run east of Beryl Works Two. Read the chalk on the fixed couplings. They stay on the frame even if the pods have gone.',
 chalk:shiftMarks.map(([n,hand,count])=>n+' / '+hand+' / '+count).join('    ·    '),
 match:'Which wagon did Min take over first? Select the coupling to copy its shift time.',
 miss:'That chalk mark fails the handover check. Look for the first change of initials along the train.',
 finding:'Min took the key at 02:10. Lorn was still paying off the cab and could lose his share for taking an unlisted driver. His boy lives on it.',
 local:'Crown Industrial will split the existing payment between the families today. Bring the copy to Amber Hollow. The notice will still carry just one name.',
 witness:'For a second claim, find Deep Pocket a kilometre below the mine bank. The pilot kept his cab camera running on long watches. Read the seat recorder, then carry the film through the Drift-31 gate to the Stonecutters Guild at Cedar Hollow.',
 film:'A hunter’s cab film, 02:13. Min leans out of the third wagon and holds up a broken glove. Lorn passes his own through the gap. The frame counter runs clean through the changeover.',
 private:'Dessa Rhun · We split the money at the kitchen table. His boy wanted to know which flask was hers. He took the one with the dent.',
 public:'Dessa Rhun · They paid both claims. The printer left a little gap under Lorn’s name for the date. I made them set the whole notice again. Two drivers, same size type.'
};
function couplingHome(){return p.system==='Tau-23'&&p.port===berylReceiver}
function hasCouplingCard(){return ['match','claim','done'].includes(p.reliefHand?.phase)}
function fileCouplingCard(){
 if(hasCouplingCard())recordObservation('artifact',couplingCardId,'Milk Run · Shift card','Coupling rubbings',{},'Tau-23');
}
function couplingCardNote(){
 const s=p.reliefHand;
 if(s?.choice==='private')return 'Two hands on this card. One on the notice. Dessa sent a receipt with two signatures at the foot.';
 if(s?.choice==='public')return 'I’ve tucked the corrected notice inside. The printer gave both names a line to themselves.';
 if(s?.phase==='claim')return couplingText.finding;
 return 'I laid the rubbings in wagon order. The chalk counts are on the front. Turn it over to see who signed each one. J. Lorn drew the first flask and Min Rhun the second.';
}
function couplingAnswers(){
 return shiftMarks.map(([n],i)=>button('Wagon '+n,'relief:read'+(i+1),'smallBtn')).join('');
}
function couplingCardControls(){
 const s=p.reliefHand;
 if(!hasCouplingCard())return '';
 return button('Turn the card over','relief:turn','act')+
  '<details><summary>Read both sides</summary>'+shiftMarks.map(([n,hand,count])=>'<p>Wagon '+n+' · '+count+' marks · '+hand+'</p>').join('')+'</details>'+
  (s.phase==='match'&&!p.mission?'<p aria-live="polite">'+(s.wrong?couplingText.miss:couplingText.match)+'</p>'+couplingAnswers():'');
}
function couplingUnion(){return p.system==='Tau-31'&&p.port===couplingCedar}
function couplingOffer(){
 return couplingHome()&&p.driftYards&&!p.mission&&surveyPilotEligible()&&!p.reliefHand;
}
function couplingContact(stage){
 if(p.system!=='Tau-23')return;
 return world.find(e=>!e.dead&&(stage==='water'?e.driftRack&&e.depotKey==='cistern':
  e.outerWreck&&e.kind==='wreck'&&e.name===(stage==='train'?'Milk Run':'Deep Pocket')));
}
function couplingMark(stage){
 const e=couplingContact(stage);
 if(e)rememberLocation(e,'Dessa’s coordinates',true);
}
function couplingMemo(s){
 if(s.choice)return couplingText[s.choice]+' · '+s.pay+' cr received';
 if(s.phase==='water')return couplingText.water;
 if(s.phase==='train')return couplingText.train;
 if(s.phase==='match')return couplingText.match;
 return s.film?'Take the film to Cedar Hollow in Drift-31 for a public hearing, or settle privately at Amber Hollow.':
  couplingText.local+' '+couplingText.witness;
}
function couplingDesk(){
 if(couplingOffer())return '<article class="leftcard section"><span class="eyebrow">Personal post · Dessa Rhun</span><h2>'+couplingTitle+'</h2><p>'+
  couplingText.offer+'</p><p>Follow the train’s route and inspect its last shift. Radiation and pirate patrols along the line. No cargo space required.</p>'+
  button('Look for Min’s mark','relief:accept','act')+'</article>';
 const s=p.reliefHand;
 if(!s||(!couplingHome()&&!couplingUnion())||!surveyPilotEligible())return '';
 let action='';
 if(s.phase==='claim'&&!s.choice&&!p.mission){
  if(couplingHome())action=button('Split the payment today · 1,600 cr','relief:private','act');
  else if(s.film)action=button('File both names · 2,800 cr','relief:public','act');
 }
 return '<article class="leftcard section"><span class="eyebrow">Dessa Rhun · '+couplingTitle+'</span><p>'+
  esc(couplingMemo(s))+'</p>'+action+button('Open correspondence','log','smallBtn')+'</article>';
}
function couplingRoutes(s){
 if(s.choice||p.port||transit||warp||flight.sequence||p.mission)return [];
 const here=p.system==='Tau-23',cedar=p.system==='Tau-31';
 if(!here&&!cedar)return [];
 const gates=world.find(e=>e.kind==='gate'&&e.destination===(here?'Tau-31':'Tau-23'));
 if(!here)return [s.film&&laneRoutePort(couplingCedar),gates].filter(Boolean);
 if(s.phase==='claim')return [s.film?gates:couplingContact('witness'),laneRoutePort(berylReceiver)].filter(Boolean);
 return [couplingContact(s.phase==='match'?'train':s.phase)].filter(Boolean);
}
function couplingLog(){
 const s=p.reliefHand;if(!s)return '';
 const notes=[couplingText.offer];
 if(s.phase!=='water')notes.push(couplingText.strip);
 if(s.phase==='match'||s.phase==='claim'||s.choice)notes.push(couplingText.chalk);
 if(s.phase==='claim'||s.choice)notes.push(couplingText.finding);
 if(s.film)notes.push(couplingText.film);
 if(s.wrong)notes.push(couplingText.miss);
 notes.push(couplingMemo(s));
 let controls=hasCouplingCard()?button('Inspect shift card','relief:card','smallBtn'):'';
 if(s.phase==='match'&&!p.mission){
  controls+=couplingAnswers();
 }else for(const e of couplingRoutes(s)){
  const near=e.kind==='wreck'&&inInteractionRange(e,flight.pos);
  const verb=near?'Inspect ':e.kind==='gate'?'Cross ':e.kind==='station'?'Dock at ':'Fly to ';
  controls+=button(verb+DisplayNames.text(e.name),'relief:'+(near?'scan':'fly')+e.id,'smallBtn');
 }
 return '<details class="freight-bills"'+(s.choice?'':' open')+'><summary>'+couplingTitle+' · Dessa Rhun</summary>'+
  notes.map(note=>'<p>'+esc(note)+'</p>').join('')+'<div class="actions">'+controls+'</div></details>';
}
function couplingOrders(){
 const s=p.reliefHand;
 if(!s||s.choice||p.port||transit||p.mission||routeEnd||flight.localCourse||flight.autoMode==='formation')return;
 const targets=couplingRoutes(s);
 if(!targets.length)return;
 if(p.system==='Tau-31'&&!s.film)return [couplingTitle+' · Return to Drift-23','Pilot log → Cross the gate to resume the search.'];
 if(s.phase==='match')return ['Read Min’s handover time.','Pilot log → Choose the first wagon she signed.'];
 const e=targets.find(q=>q.id===focusId)||targets[0];
 if(e.kind==='wreck')return [couplingTitle+' · '+e.name,inInteractionRange(e,flight.pos)?'Scan now · O or Inspect in Pilot log':'Pilot log → Fly to the marked position.'];
 return [couplingTitle+' · '+DisplayNames.text(e.name),'Pilot log → Choose where to file.'];
}
function inspectCoupling(e){
 const s=p.reliefHand;
 if(!s||s.choice||p.mission||p.system!=='Tau-23'||p.port||!inInteractionRange(e,flight.pos))return false;
 let stamp;
 if(s.phase==='water'&&e===couplingContact('water')){
  s.phase='train';stamp=couplingText.strip;couplingMark('train');
 }else if(s.phase==='train'&&e===couplingContact('train')){
  s.phase='match';fileCouplingCard();stamp='Shift card copied to Rook’s notebook.';
 }else if(s.phase==='claim'&&!s.film&&e===couplingContact('witness')){
  s.film=true;stamp=couplingText.film;
 }else return false;
 rememberLocation(e);observeContact(e,'Shift inspection');log(couplingTitle+' · '+stamp);
 sound('scan');notify(stamp+' · See Pilot log',6500);save();return true;
}
function couplingAction(key){
 const s=p.reliefHand;
 const card=JSON.stringify(['artifact',couplingCardId]);
 const viewing=mode==='menu'&&page==='notebook'&&notebookChoice===card&&hasCouplingCard();
 if(key==='turn'&&viewing&&counter.view?.key===couplingCardId){
  const reverse=counter.view.turn?!counter.view.turn.back:Math.cos(counter.heading)*Math.cos(counter.tilt)>=0;
  turnFieldObject(reverse,reverse?'Shift initials':'Coupling marks','relief:turn','Turn the card over');
  counter.view.turn.back=reverse;return;
 }
 if(key==='card'&&mode==='menu'&&page==='log'&&hasCouplingCard()){
  notebookGroup='artifact';notebookChoice=card;openPage('notebook');return;
 }
 if(!surveyPilotEligible()||p.mission||transit||warp||flight.sequence)return;
 if(mode==='station'&&lastPortTab==='concourse'){
  if(key==='accept'&&couplingOffer()){
   p.reliefHand={phase:'water'};couplingMark('water');log(couplingTitle+' · '+couplingText.offer);
  }else if(s?.phase==='claim'&&!s.choice&&((key==='private'&&couplingHome())||(key==='public'&&s.film&&couplingUnion()))){
   const union=key==='public';
   s.choice=key;s.phase='done';s.pay=union?2800:1600;p.credits+=s.pay;
   changeReputation(union?'Independent Miners Guild':driftYardOwner,union?6:3,couplingTitle);
   log(couplingMemo(s));
  }else return;
  save();stationPage('concourse');return;
 }
 if(mode!=='menu'||(page!=='log'&&!viewing)||!s||s.choice)return;
 if(s.phase==='match'&&/^read[1-4]$/.test(key)){
  s.wrong=key!=='read3';
  if(!s.wrong){s.phase='claim';couplingMark('witness');log(couplingTitle+' · '+couplingText.finding)}
  save();
  if(viewing){
   if(s.wrong){const feedback=ui.querySelector('#shift-card p[aria-live]');if(feedback)feedback.textContent=couplingText.miss}
   else if(stack.at(-1)==='log')back();
   else openPage('log',false);
  }else logPage();
  return;
 }
 if(viewing)return;
 const m=/^(fly|scan)(\d+)$/.exec(key);if(!m)return;
 const e=couplingRoutes(s).find(q=>q.id===+m[2]);if(!e)return;
 if(e.kind==='station'&&!canRouteToBerth(e)){notify('Docking clearance unavailable at '+DisplayNames.text(e.name));return}
 if(m[1]==='scan'){
  if(e.kind==='wreck'&&inspectCoupling(e))logPage();
  return;
 }
 stack.length=0;enterFlight(true,true);focusId=e.id;
 if(e.kind==='gate')maneuver('dock',e);
 else plotLocalCourse(e,e.kind==='station');
 save();
}

// Separate atlas halves for the obverse and reverse of the curled paper.
// Both faces and the accessible transcript use the same set of rubbings.
function couplingPaper(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=2048;
 const g=canvas.getContext('2d'),rand=seeded(couplingCardId);
 const navy='#163e4b',oxide='#913d29',chalk='#fff4d4';
 for(let side=0;side<2;side++){
  g.save();g.translate(0,side*1024);g.scale(1,1024/600);
  const paper=g.createRadialGradient(500,300,35,489,300,590);
  paper.addColorStop(0,'#fff2ce');paper.addColorStop(.77,'#e1cea3');paper.addColorStop(1,'#b09265');
  g.fillStyle=paper;g.fillRect(0,0,1024,600);
  g.strokeStyle=navy;g.lineWidth=3;g.strokeRect(39,42,946,515);
  g.fillStyle=navy;g.font='bold 57px Georgia,serif';g.fillText('MILK RUN',76,126);
  g.fillStyle=oxide;g.font='bold 31px monospace';g.fillText(side?'02   SHIFT INITIALS':'01   COUPLING MARKS',563,118);
  for(const [i,[wagon,hand,count]] of shiftMarks.entries()){
   g.save();g.translate(74+222*i,161);
   g.fillStyle=navy;g.fillRect(0,0,205,56);
   g.fillStyle=chalk;g.font='bold 26px monospace';g.fillText('WAGON  '+wagon,31,37);
   g.fillStyle=side?'#c4b598':'#354947';g.fillRect(0,64,205,223);
   if(side){
    g.fillStyle=hand==='JL'?navy:oxide;g.font='italic bold 102px Georgia,serif';
    g.translate(32,215);g.rotate(-.14+rand()*.09);g.fillText(hand,0,0);
   }else{
    g.strokeStyle=chalk;g.lineCap='round';g.lineWidth=10;
    for(let j=0;j<count;j++){
     const x=91+(j-(count-1)/2)*28;
     g.beginPath();g.moveTo(x,236+rand()*14);g.lineTo(x+19+rand()*7,95+rand()*21);g.stroke();
    }
   }
   g.restore();
  }
  g.fillStyle=navy;g.font='bold 24px monospace';g.fillText('BERYL WORKS     /     CAB  04',78,517);
  for(let j=0;j<16;j++){
   g.fillStyle=j===2||j===11?oxide:navy;g.fillRect(586+j*23,489,12,12+(j%3)*10);
  }
  for(let j=0;j<20500;j++){
   g.fillStyle=j%2?'rgba(46,32,18,.12)':'rgba(248,237,208,.18)';
   g.fillRect(rand()*1024,rand()*600,.7+rand()*3,1.4);
  }
  g.restore();
 }
 return canvas;
}
