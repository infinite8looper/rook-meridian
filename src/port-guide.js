'use strict';

// The same two answers in port and between scenes. Stations keep their own cards
// and mark one button as the next step. The order screen in the header repeats
// it beside the current task, and offers the way out when a page has no next step.
function portStep(){
 return [...ui.querySelectorAll('button.primary:not(:disabled)')].find(b=>b.offsetParent!==null&&!b.closest('.port-order'))||null;
}
// The story step that is ready to be taken up. The free slot has none.
function nextStoryStep(){
 if(p.slot==='free'||waitingForQuill()||waitingForHollis()||waitingForHasumi()||waitingForOnda())return null;
 return allStory()[p.chapter]?.steps[0]||null;
}
// A route is only a launch instruction while it still leads to the
// invitation. Pilots can change their chart bearing or take paid work.
function plottedInvitation(justPlotted=false){
 if(p.slot!=='classic'||p.mission||p.copperWork||(!justPlotted&&p.launchTarget)||earningGoal())return null;
 const story=ClassicStory[p.chapter],first=story?.steps[0],key=first?.briefing;
 if(!key||awaitingAshby()||awaitingKade()||waitingForDeparture()||!nextStoryStep())return null;
 const course={arch:'onda',president:'rescue'}[key]||key;
 if(!p[course+'Course'])return null;
 const meeting=key==='willard'?kadeMeeting():first;
 const system=key==='president'?rescueOriginSystem():key==='lair'?lairCarrierSystem():meeting.system||story.system;
 if(system===p.system?routeEnd||p.port===meeting.targetName:routeEnd!==system)return null;
 return 'Launch for '+DisplayNames.text(meeting.targetName);
}
// “Continue” names nothing by itself. Use its card's heading, or say that a
// conversation is under way.
function portStepName(button){
 const label=button.textContent.trim();
 if(!/^(Continue|Next|Open|Proceed)$/.test(label))return label;
 return button.closest?.('article,section:not(.panel)')?.querySelector('h2')?.textContent.trim()||'Hear the rest';
}
// Returns {goal, verb, action, press}. `press` is absent when the page's own
// button already carries the keycap.
function portTask(next=portStep()){
 if(mode!=='station'||!p)return null;
 const st=p.mission&&step(),here=st&&p.system===p.mission.system&&(st.targetName===p.port||st.arrestReceipt);
 const offer=st?null:nextStoryStep(),goal=st?taskGoalText(st.text):earningGoal()||(offer?taskGoalText(offer.text):'No current mission');
 // A counter's own button buys or fits something. It is not the task.
 const counterTab=['market','ships','outfit','news'].includes(lastPortTab)&&!expeditionRoom();
 if(lastPortTab==='bar'&&!p.mission&&valeRoundAvailable()&&valeRoundHome()&&!valeRoundMemory())
  return {goal:'Two drinks',label:'Choose who keeps the copy',press:null};
 if(next&&!counterTab)return {goal,label:portStepName(next),press:next.dataset.action,marked:true};
 // Launch leads to his questions while they are still unanswered.
 if(wardOnPad()&&!p.wardReply)return {goal,label:'Answer Ward before launch',press:'launch'};
 if(here&&lastPortTab!=='concourse')return {goal,label:'Return to the concourse',press:'dock:concourse'};
 if(p.mission)return {goal,label:'Launch',press:'launch'};
 const launchOrder=plottedInvitation();
 if(launchOrder)return {goal,label:launchOrder,press:'launch'};
 if(lastPortTab==='dispatch')return {goal,label:'Choose an assignment',press:null};
 return {goal,label:'See the work on offer at Dispatch',press:'dock:dispatch',quiet:true};
}
// Stores that a story fight ahead will need and the ship does not have. Advice
// only: Launch is never held back.
const quietSteps=['dock','meet','incident','scan','salvage','custody','witness','crossing','statement','relief','search','sweep','standDown','returnPatrol','wagerRace'];
function missingStores(){
 const m=p?.mission;if(m?.source!=='story'||!p.port||!ship().repairCapacity)return '';
 if(!allStory()[m.index].steps.slice(m.step,m.step+3).some(st=>!quietSteps.includes(st.kind)))return '';
 return [maxShield()&&!p.bats&&'shield batteries',!p.bots&&'nanobots'].filter(Boolean).join(' or ');
}
function markKey(button,key){
 if(!button)return;
 if(key?button.dataset.key!==key:button.dataset.key!==undefined){if(key)button.dataset.key=key;else delete button.dataset.key}
}
// Name the key on the scene controls: confirm steps on, cancel leaves.
function markSceneKeys(){
 const input=taskInput(),confirm=input==='touch'?'':input==='pad'?'A':'Enter',cancel=input==='touch'?'':input==='pad'?'B':'Esc';
 if(mode==='cine'){
  for(const b of ui.querySelectorAll('[data-action="next"]'))markKey(b,confirm);
  for(const b of ui.querySelectorAll('[data-action="skip"]'))markKey(b,cancel);
 }else if(mode==='approach')markKey(ui.querySelector('.skip-approach'),confirm);
 else if(mode==='flight')markKey(ui.querySelector('.flight-broadcast [data-action="resumeflightview"]'),cancel);
 return confirm;
}
function updatePortGuide(){
 if(typeof ui.querySelector!=='function')return;
 const confirm=markSceneKeys();
 if(mode!=='station'&&mode!=='menu')return;
 const next=portStep(),focused=document.activeElement,held=focused&&focused!==document.body&&items().includes(focused);
 for(const b of ui.querySelectorAll('button[data-key]'))if(b!==next)markKey(b,'');
 // Enter answers a focused control first. Reserve the keycap's width so
 // pressing a neighbouring button cannot move it before pointer-up.
 markKey(next,confirm);
 if(next){
  if(confirm&&held&&focused!==next)next.dataset.keyHidden='';
  else delete next.dataset.keyHidden;
 }
 const head=ui.querySelector('.panel>.viewhead'),task=mode==='station'&&head&&!head.querySelector('.launch-order,.window-order')?portTask(next):null;
 let strip=ui.querySelector('.port-order');
 if(!task){strip?.remove();return}
 if(!strip){
  strip=document.createElement('section');strip.className='port-order';strip.setAttribute('aria-label','Current task');
  const goal=document.createElement('span'),go=document.createElement('button');go.type='button';
  strip.append(goal,go);head.insertBefore(strip,head.querySelector('.row'));strip.goal=goal;strip.go=go;
 }
 setTaskText(strip.goal,DisplayNames.text(task.goal));strip.goal.title=strip.goal.textContent;
 const label=(task.marked?'Next: ':'')+DisplayNames.text(task.label);setTaskText(strip.go,label);
 const press=task.press||'';if(strip.go.dataset.action!==press)strip.go.dataset.action=press;
 if(strip.go.disabled!==!press)strip.go.disabled=!press;
 markKey(strip.go,!next&&press&&!held?confirm:'');
 strip.dataset.quiet=String(!!task.quiet);
 const short=missingStores(),shelf=lastPortTab==='outfit'&&armTab==='upgrades';
 if(!short||shelf){strip.stores?.remove();strip.stores=null;return}
 if(!strip.stores){
  const note=document.createElement('p'),text=document.createElement('span'),go=document.createElement('button');
  go.type='button';go.dataset.action='service';go.textContent='Restock';note.className='port-stores';
  note.append(text,go);strip.append(note);strip.stores=note;note.text=text;
 }
 setTaskText(strip.stores.text,'No '+short+' aboard');
}
