// The picture and sound passes use these same controls on their own clocks.
const workshopVisits={
 beckford:{seconds:27,lines:[0,8,21],buttons:[[8,'next'],[9,'bench'],[11,'right'],[13,'lamp'],[14,'left'],[15,'lamp'],[16,'right'],[19,'bench'],[21,'next']]},
 lantern:{seconds:32,lines:[0,6,23],buttons:[[6,'next'],[8,'inspect'],[9,'stroke'],[13,'stroke'],[17,'stroke'],[21,'inspect'],[23,'next'],[25,'desk'],[30,'desk']]}
};
function workshopVisitBegin(location){
 p=newPilot('classic');p.chapter=3;const lab=location==='beckford';
 const stepIndex=ClassicStory[3].steps.findIndex(s=>lab?s.labMeeting:s.refugeRoom==='lantern');
 const stage=ClassicStory[3].steps[stepIndex];
 p.system=stage.system||ClassicStory[3].system;p.port=lab?'Beckford Research Station':stage.targetName;
 p.mission={source:'story',index:3,step:stepIndex,n:0,system:p.system,departureRevision:2};
 if(lab)p.mission.labLine=beckfordTalk.door.length;else p.wayfarerSurvey=1;
 spawnLocal();if(lab)showBeckford();else showOutlawRoom();
}
function workshopVisitInput(location,frame,hz){
 const room=location==='beckford'?'beckford':'refuge';
 for(const [second,action] of workshopVisits[location].buttons){
   if(frame!==second*hz)continue;
   const button=ui.querySelector('[data-action="'+room+':'+action+'"]');
   if(!button||button.disabled)throw Error('Unavailable '+room+' '+action+' at '+second+' s');
   button.click();
 }
}
