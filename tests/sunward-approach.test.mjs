import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a relayed permit leads through the lanes and both of Kade’s calls to the Copper Reach canteen',()=>{
 const {run}=game({startFree:false});
 const journey=run(`(()=>{
  mountViewer=()=>{};
  p=newPilot('classic');
  Object.assign(p,{chapter:2,rank:5,copperSurvey:1,borderSurvey:1,willardInvited:true,
    ashbyQuestion:'windows',concordClearance:true,system:'California',port:null});
  p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:7};
  spawnLocal();enterFlight();placeWitnessArrival('New York');updateFlight(.05);
  doAction('rell:join');
  for(let i=0;i<1800&&step().kind==='witness';i++){
   const s=witnessState();
   if(s.heard===6&&s.link?.seal&&!s.link.filed)doAction('rell:file');
   updateFlight(.05);
  }
  const actions=[];
  let last,rodeLane=false;
  for(let i=0;i<3000&&mode==='flight';i++){
    const control=copperHelmControl();
    if(control&&control.action!==last){
     last=control.action;actions.push(control.key);doAction(last);
    }
    updateFlight(.05);
    if(transit?.lane)rodeLane=true;
  }
  const heard=p.mission.copperComms?.heard||[];
  if(mode==='approach')finishApproach();
  const concourse=lastPortTab,invite=ui.innerHTML.includes('dock:bar');
  doAction('dock:bar');
  return {actions,rodeLane,heard,mode,port:p.port,receipt:p.rellReceipt?.seal,
    concourse,invite,table:ui.innerHTML.includes('warning:open'),
    meeting:step()?.willardMeeting,page};
 })()`);
 assert.ok(journey.receipt&&journey.rodeLane,JSON.stringify(journey));
 assert.deepEqual([...journey.actions],['course','F3']);
 assert.deepEqual([...journey.heard],['outer','inner']);
 assert.equal(journey.mode,'station');
 assert.equal(journey.port,'California Minor');
 assert.equal(journey.meeting,'moon');
 assert.equal(journey.concourse,'concourse');
 assert.ok(journey.invite&&journey.table,JSON.stringify(journey));
});
