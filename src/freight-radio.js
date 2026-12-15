'use strict';

const freightCrews={
 guild:{speaker:'Sal Paredes',
  first:'My sister drove the Five Bells. I used to take the other seat and peel oranges for her. She hated getting oil on the skins.',
  bearing:'She called from east of the guild, well below the chart plane. I kept the recording. Sending you the bearing now.',
  working:'See those little green bars on my side? Each one goes dark when a row of bins is empty. Give me a moment here.',
  waiting:'Nell signed for that silver at the assay works. Try one of her freight runs. She kept better books than either of us.',
  answer:'You found her ship. Thank you. Leave the silver where it is, if you like. It was the name on the hull I needed.',
  hostile:'That was my hull you hit. Clear the train.'},
 assay:{speaker:'Nell Armitage',
  first:'Sal and his sister used to argue through my weighing window. Never about the weight. Always about which of them owed me lunch.',
  bearing:'I kept the dish bearing from her last reply. Five bars of silver on board, three hundred metres below our survey plane. Here, take a copy.',
  working:'Hold your position a moment. I need both hands for the scale ticket. The old printer takes a good hard pull.',
  waiting:'There was a guard on the furnace run that night. Dara kept the last return on her scope.',
  answer:'Five Bells. I have written her position on the back of that slip. I think I can close this ledger now.',
  hostile:'We have a crew changing shifts in the receiving bay. Take your fire away from them.'},
 guard:{speaker:'Dara Ahn',
  first:'I rode escort the night we lost the Five Bells. I could hear her driver humming with the transmit switch stuck open.',
  bearing:'There was a return below the oxygen pocket. I have the bearing from my old scope. Put it beside the guild fix and they cross.',
  working:'I stay off the stern when they reverse. There is a whole ship between that driver and my little running lights.',
  waiting:'My new wing pilot hums on the same channel. I let him. It makes it easier to count us home.',
  answer:'You got close enough to read her name? Good. I spent years wondering if that last mark was just my own reflection.',
  hostile:'Break away from the freight. I have you in sight.'}
};
function assignFreightCrew(e){
 const run=claimRuns[e.claimRoute],role=run.rig!=null&&e.claimTrain?'guild':e.claimRoute===2&&e.claimTrain?'assay':e.claimRoute===3&&e.claimEscort?'guard':null;
 if(role&&!world.some(q=>q!==e&&!q.dead&&q.freightCrew===role))e.freightCrew=role;
}
function knowsFiveBells(){return Object.values(p.notebook||{}).some(entry=>entry.type==='wreck'&&entry.walkerWreck&&entry.name==='Five Bells')}
function placeFreightSearch(){
 if(!p.claimStory?.fix||!chartedWalker()||world.some(e=>e.freightSearch&&!e.dead)||knowsFiveBells())return;
 add('waypoint','Five Bells · radio cross-fix',[5470,-300,-11450],{freightSearch:true,r:5});
}
function confirmFreightWreck(wreck){
 const story=p.claimStory;if(story.identified)return;
 story.identified=true;
 const fix=world.find(e=>e.freightSearch&&!e.dead);
 if(fix){
  if(flight.auto===fix.id)flight.auto=wreck.id;
  if(focusId===fix.id)focusId=wreck.id;
  if(flight.localCourse?.destination===fix.id)flight.localCourse.destination=wreck.id;
  fix.dead=true;
 }
 log('Five Bells identified below the Saffron Bank. I have a position to take back to her crew.');
}
function freightCorrespondence(entry){
 const story=p.claimStory;
 if(!story||!(entry.claimTrain||entry.walkerWreck&&entry.name==='Five Bells'))return '';
 const rows=Object.entries(freightCrews).filter(([role])=>story[role]?.bearing||story[role]?.answered).map(([role,crew])=>{
  const text=story[role].answered?crew.answer:crew.bearing;
  return '<p><strong>'+esc(crew.speaker)+'</strong> · '+esc(text)+'</p>';
 });
 if(!rows.length)return '';
 return '<h3>Five Bells correspondence</h3>'+rows.join('')+(story.fix&&!knowsFiveBells()?'<p>The intersection is marked on my local chart.</p>':'');
}
function hailFreightCrew(e){
 if(e.chairRun)return hailWindfall(e);
 const role=e.freightCrew,crew=freightCrews[role];if(!crew)return false;
 if(isHostile(e)){say(crew.hostile,crew.speaker,1);return true}
 const story=p.claimStory??={},record=(story[role]??={}),found=knowsFiveBells();
 let key;
 if(!record.met){record.met=true;key='first'}
 else if(found&&!record.answered){
  record.answered=true;key='answer';
  log(crew.speaker+' received Rook’s positive identification of the Five Bells.');
 }else if(!record.bearing&&!found){
  record.bearing=true;key='bearing';log(crew.speaker+' · '+crew.bearing);
  if(!story.fix&&Object.keys(freightCrews).filter(k=>story[k]?.bearing).length>=2){
   story.fix=true;placeFreightSearch();notify('Two bearings intersect · Five Bells search fix added to the local chart',5000);
  }
 }else{
  const carrier=e.claimTrain?e:world.find(q=>q.claimTrain&&q.haulGroup===e.haulGroup&&!q.dead);
  key=found||carrier?.claimVisit?'working':'waiting';
 }
 say(crew[key],crew.speaker,1);save();return true;
}
