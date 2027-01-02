'use strict';

// One answer to "what am I doing" and "what do I press now". Each source below
// reads live mission and flight state and returns a task, or nothing. The most
// urgent one is shown by the order plate, the Orders page and the lit switch,
// so the three can never disagree. See docs/TASK-GUIDANCE.md.
//
//  goal     the current task, in a few words
//  state    act (waiting for the pilot), hold (keep doing this), wait (nothing
//           to press) or danger (act before returning to the task)
//  action   {verb, object, command}, where command names a row in taskCommands
//  progress a short count, range or percentage
const taskCommands={
 select:{code:'KeyN',key:'N',pad:'←'},
 goto:{code:'F2',pad:'LB + ↑',mode:'goto'},
 dock:{code:'F3',pad:'LB + ↓',mode:'dock'},
 battery:{code:'KeyF',key:'F',pad:'LB + A'},
 decoy:{code:'KeyY',key:'Y',pad:'LB + Y'},
 nanobots:{code:'KeyG',key:'G',pad:'LB + X'},
 // Hold the plate itself to fire on a phone.
 wing:{code:'F4',pad:'LB + →',mode:'wing'},
 interact:{code:'KeyE',key:'E',pad:'A'},
 tractor:{code:'KeyB',key:'B',pad:'B'},
 single:{code:'KeyB',modifier:'Shift+',action:'flightcmd:tractorone'},
 scan:{code:'KeyO',key:'O'},
 hail:{code:'KeyP',key:'P'},
 hostile:{code:'KeyR',key:'R',pad:'Y'},
 find:{code:'KeyT',key:'T',pad:'RB'},
 map:{code:'KeyM',key:'M',pad:'Back'},
 contacts:{code:'KeyL',key:'L',pad:'→'},
 skip:{key:'Enter',pad:'A',action:'skipapproach'},
 // A mission order without a key of its own. Enter always presses the plate.
 order:{key:'Enter',pad:'LB + L3'},
 lift:{key:'I',hold:true,action:'flighthold:KeyI'},
 lower:{key:'K',hold:true,action:'flighthold:KeyK'},
 left:{key:'A',hold:true,action:'flighthold:KeyA'},
 right:{key:'D',hold:true,action:'flighthold:KeyD'},
 ahead:{key:'W',pad:'LS ↑',hold:true,action:'flighthold:KeyW'},
 back:{key:'X',hold:true,action:'flighthold:KeyX'},
 fire:{key:'J',pad:'RT',hold:true,action:'flighthold:KeyJ'},
 mousefire:{key:'Right mouse',pad:'RT',hold:true},
 behind:{key:'V',pad:'LB + L3',hold:true,action:'flightcmd:rear'},
 forward:{key:'V',release:true,action:'taskforward'}
};
const taskUrgency={danger:3,act:2,hold:1,wait:0,idle:0};

// Enter presses the plate, so the helm orders ask for it. Their own number keys
// are on the switches, in tooltips and on the Orders page.
// Resolve the current device and keyboard layout when painting a prompt.
function taskInput(){
 if(padActive&&stick.active)return 'pad';
 const last=ui.dataset?.taskTouch;
 if(last!==undefined)return last==='true'?'touch':'keyboard';
 return navigator.maxTouchPoints>0&&globalThis.matchMedia?.('(pointer:coarse)').matches?'touch':'keyboard';
}
function taskControl(action,input=taskInput()){
 const row=action&&taskCommands[action.command];
 if(!row)return null;
 const press=action.press||row.action||(row.code?'flightcmd:'+row.code:null);
 // The Look back switch latches the rear seat. V only answers while it is held.
 const latched=row.release&&!keys.has('KeyV');
 const code=row.code||row.action?.match(/^flighthold:(Key[A-Z])$/)?.[1]||(['behind','forward'].includes(action.command)?'KeyV':null);
 const key=code?(row.modifier||'')+pilotKey(code):row.key;
 const pad=row.pad||({lift:'RS ↑',lower:'RS ↓',left:'RS ←',right:'RS →'})[action.command]||
  (press&&!row.hold&&!row.release?'LB + L3':null);
 const cap=input==='pad'&&action.command==='behind'?pad:input==='touch'||latched?(press?(press.startsWith('flighthold')?'HOLD':'TAP'):''):
  (row.hold?'HOLD ':row.release?'RELEASE ':'')+(input==='pad'&&pad||(row.mode?'Enter':key));
 return {...row,key,cap,press};
}

// Nothing aboard can mend the hull. Say what will help, and leave the action
// alone: it is still the order. A timed order keeps its own line as well.
function hullAdvice(task,hull){
 const reading='Hull '+Math.ceil(hull*100)+'%';
 if(timedExit()||/\b\d+ s\b/.test((flight.order?.text||'')+' '+(flight.order?.hint||'')))return {progress:reading+', no nanobots'};
 const near=world.some(e=>radioThreat(e)&&dist(e.pos,flight.pos)<1500);
 if(near)return {goal:reading+', no nanobots. Break off and boost away'+(taskInput()==='keyboard'?' (Tab)':'')};
 const m=p.mission,bound=m&&(m.expeditionState||m.outlaw||m.escapeFlight||m.bellFlight||m.defense);
 const repairs=e=>!!e&&['station','planet'].includes(e.kind)&&!e.gasGiant&&!e.uninhabited&&dockingAllowed(e);
 // Never name a second port while the order already leads to one.
 const port=!bound&&([getE(flight.auto),obj(),task.action?.command==='dock'&&target()].find(repairs)||nearest(world.filter(repairs)));
 return {goal:reading+', no nanobots. '+(port?'Repair at '+DisplayNames.text(port.name):'Go on, but stay clear of fights')};
}
// Hazards the pilot can end with one control. They interrupt any task.
function hazardTask(){
 if(flight.sequence||transit||warp||mode!=='flight')return null;
 const held=pilotHeld('KeyJ')||mouse.fire||stick.fire;
 if(held&&simTime-(flight.gunLimitedAt??-Infinity)<.6)
  return {id:'charge',state:'danger',action:{verb:'Release the trigger',object:'and let the guns charge'},progress:'Power '+Math.floor(flight.energy)+'%'};
 const shield=p.shield/Math.max(1,maxShield()),hull=p.hull/maxHull();
 if(hull<.3&&repairDischarge(true).count)
  return {id:'hull',state:'danger',action:{verb:'Repair the hull',command:'nanobots'},progress:'Hull '+Math.ceil(hull*100)+'%'};
 if(maxShield()&&shield<.3&&!shieldCaseOffline()&&repairDischarge(false).count)
  return {id:'shield',state:'danger',action:{verb:'Recharge the shield',command:'battery'},progress:'Shield '+Math.ceil(shield*100)+'%'};
 // The computer says to deploy countermeasures. Name the key while one is still homing.
 const homing=homingMissile();
 if(homing&&p.cm>0)return {id:'missile',state:'danger',action:{verb:'Drop a decoy',command:'decoy'},progress:'Missile '+taskBearing(homing)};
 return null;
}

// Time left at the present closing speed, for legs with nothing to press. The
// port's own marker already carries the range.
function taskArrival(e){
 const delta=V.sub(pilotSightFix(e),flight.pos),range=V.len(delta),closing=range>1?V.dot(flight.vel,V.mul(delta,1/range)):0;
 if(closing<20)return displayDistance(range)+' to go';
 const seconds=range/closing;
 // Cruise takes a few seconds to build. Until then a long leg would read as
 // half an hour, when it takes two minutes.
 if(seconds>300&&closing<300)return displayDistance(range)+' to go';
 return 'about '+(seconds<90?Math.max(5,Math.ceil(seconds/5)*5)+' s':Math.round(seconds/60)+' min');
}
function taskBearing(e){
 const delta=V.sub(pilotSightFix(e),flight.pos),{yaw,pitch}=standbyBearing(delta,flight.direction);
 // Ship’s bearings. “Left” reads as distance remaining.
 const side=Math.abs(pitch)>55?(pitch<0?'below':'above'):Math.abs(yaw)>135?'astern':Math.abs(yaw)<45?'ahead':yaw<0?'to port':'to starboard';
 return displayDistance(V.len(delta))+' '+side;
}

// The Choir gunboat fight, from the aperture to the landing ring at Juniper.
const choirGoals={start:'Stay with Kade',fight:'Fight off the Choir',relief:'Clear the remaining Choir',
 homeward:'Return to Juniper Beacon',berth:'Land at Juniper Beacon'};
function choirPursuitTask(){
 const s=p.mission?.expeditionState;
 if(!s?.colonyRescue||!step()?.lair||p.system!==p.mission.system||!choirGoals[s.phase])return null;
 const task={id:'choir-'+s.phase,orders:true,goal:choirGoals[s.phase]},behind=lookingBack();
 // Press the mission's own control when it offers the same step. It checks the
 // phase and the contact, which the general key does not.
 const offered=flight.order?.control&&offeredAction(flight.order.control);
 const say=(state,verb,object,command,progress)=>Object.assign(task,{state,
  action:{verb,object,command,...(state==='act'&&offered?.command===command?{press:offered.press}:{})},progress});
 if(flight.sequence)return say('wait','Port control has the helm','','','');
 if(transit||warp)return say('wait','In transit','','','');
 const e=colonyObjective(s);
 if(s.phase==='homeward'||s.phase==='berth'){
  if(!e||e.dead)return null;
  const name=DisplayNames.text(e.name),range=displayDistance(dist(flight.pos,pilotSightFix(e)))+' to go';
  if(target()!==e)return say('act','Select',name,'select',range);
  if(s.phase==='berth'){
   if(flight.auto===e.id&&flight.autoMode==='dock')return say('wait','Hold course','for the landing ring','',taskArrival(e));
   return say('act','Request landing',name,'dock',range);
  }
  if(flight.auto===e.id)return say('wait','Hold course','on autopilot','',taskArrival(e));
  return say('act','Go to',name,'goto',range);
 }
 const foes=colonyFoes().filter(visibleColonyFoe),count=foes.length?foes.length+(foes.length===1?' ship left':' ships in sight'):'';
 if(!visibleColonyFoe(e)){
  if(flight.colonyMark!=null&&target()?.id===flight.colonyMark){
   return flight.auto===flight.colonyMark?say('hold','Fire','on sight','fire',''):say('act','Track the first contact','on sight','goto','');
  }
  if(s.phase==='start'&&!behind)return say('act','Check the aperture','behind you','behind','');
  return say('wait','Watch for ships','breaking cloak','','');
 }
 const name=DisplayNames.text(e.name),where=taskBearing(e);
 task.contact=e.id;
 // The phone's glareshield only has room for the part that tells ships apart.
 const aim=(...args)=>{say(...args).action.short=name.replace(/^Choir /,'');return task};
 if(target()!==e)return aim('act','Target',name,'select',count);
 if(flight.auto===e.id&&flight.autoMode==='track'){
  // Track turns the ship but the bank only follows it from the forward seat.
  if(behind)return say('act','Face forward','to fire','forward',where);
  if(dist(flight.pos,e.pos)>gun().range)return aim('wait','Closing on',name,'',where);
  return aim('hold',pilotHeld('KeyJ')?'Keep firing on':'Fire on',name,'fire',where);
 }
 if(!behind&&flight.mouseFlight&&!pilotHeld('KeyJ')&&taskInput()==='keyboard')
  return aim('act',dist(flight.pos,e.pos)>gun().range?'Close on':'Aim at the lead of',name,'mousefire',where);
 if(!canTrackContact(e))return aim('wait','Close on',name,'',where+' · out of sensor range');
 return aim('act','Track',name,'goto',where);
}
// Mission sources in order. Each later mission adds one function here.
const taskSources=[choirPursuitTask];

// Every source words its own order. A pilot docks at a port, takes a gate or
// a hole, and enters a lane, whatever the helm control is called.
function naturalOrder(action){
 let {verb,object}=action;if(!object)return action;
 if(verb==='Go To')verb='Go to';
 if(/^Dock (with|at)$/.test(verb)){
  if(/^Enter /.test(object)){verb='Enter';object=object.slice(6)}
  else if(/\b(gate|hole|passage)$/i.test(object)&&!/^Verdant Gate$/.test(object))verb='Take';
  else if(/\b(lane|relay|ring \d+)$/i.test(object))verb='Enter';
 }
 if(/^(Go to|Approach|Fly to|Dock at|Take|Enter|Meet)$/.test(verb)&&/^[a-z]/.test(object)&&!/^(the|a|an|customs)\b|\d/.test(object))object='the '+object;
 return {...action,verb,object};
}
function currentTask(){
 if(!['flight','approach'].includes(mode)||!p||!flight||flightBroadcastName())return null;
 let task=null;
 for(const source of taskSources)if(task=source())break;
 if(!task)return null;
 task={...task,action:naturalOrder(task.action)};
 const hazard=hazardTask();
 // With nothing aboard to end the damage, say so beside the task.
 if(!hazard&&mode==='flight'&&!flight.sequence&&task.state!=='danger'){
  const hull=p.hull/maxHull();
  if(hull<.3)task={...task,...hullAdvice(task,hull)};
  else if(homingMissile())task={...task,progress:'No decoys left'};
  else if(simTime-(flight.missileClearAt??-Infinity)<3)task={...task,progress:'Missile clear'};
  else if(flight.energy<12&&task.state!=='hold')task={...task,progress:'Power '+Math.floor(flight.energy)+'%'};
 }
 // The goal stays put underneath, so the pilot knows what to return to.
 return hazard&&taskUrgency[hazard.state]>taskUrgency[task.state]?{...task,...hazard,mission:task.id}:{...task,mission:task.id};
}
// The Orders page and screen readers get the same order as one sentence, in the
// wording the rest of the Orders cards use, with the order's own key beside
// Enter: "Choir gunboat 1 · [Enter] or [1] to track".
function taskCue({cap,key,mode},input=taskInput()){
 if(input!=='keyboard'||!cap||/^(?:TAP|HOLD)$/.test(cap))return cap;
 if(mode)return '[Enter] or ['+key+']';
 return cap.replace(/^(HOLD |RELEASE )?(.+)$/,(_,act='',name)=>act.slice(0,1)+act.slice(1).toLowerCase()+'['+name+']');
}
function taskLine(task,input){
 const {verb,object,command}=task.action,control=taskControl(task.action,input),cap=control&&taskCue(control,input);
 const whole=[verb,object].filter(Boolean).join(' ');
 if(!cap)return whole;
 if(command==='fire')return object+' · Aim and fire · '+cap;
 const deed=verb==='Go to'?'go there':verb[0].toLowerCase()+verb.slice(1);
 if(['select','goto','dock'].includes(command)&&object&&/^(Select|Target|Track|Go to|Request landing)$/.test(verb))return object+' · '+cap+' to '+deed;
 return cap+' to '+whole[0].toLowerCase()+whole.slice(1);
}

// ---- the order plate -------------------------------------------------------
// Seats on the 700 × 394 plates, on the glareshield between the window and the
// centre screen: left, right, top and bottom.
const orderPlateSeats={fighter:[236,464,221,251],courier:[238,462,228,262],hauler:[236,464,229,262],scout:[242,458,228,253]};
const taskConfirmSeconds=1.8;
let taskPressedAt=0;
function orderPlate(){
 let plate=ui.orderPlate;
 if(plate?.isConnected)return plate;
 plate=ui.orderPlate=document.createElement('section');
 plate.className='order-plate';plate.setAttribute('aria-label','Current task');
 const part=(tag,name,host=plate)=>{const node=document.createElement(tag);node.className=name;host.appendChild(node);return node};
 const button=part('button','order-action');button.type='button';
 const cap=part('kbd','order-cap',button),verb=part('b','order-verb',button),object=part('span','order-object',button);
 const line=part('div','order-goal'),goal=part('span','',line),progress=part('small','',line);
 plate.parts={button,cap,verb,object,goal,progress};
 // Announce a new instruction once. Ranges tick too often to be read aloud.
 plate.live=document.createElement('span');plate.live.className='order-live';plate.live.setAttribute('role','status');
 plate.appendChild(plate.live);
 fitCockpitSwitch(button);
 // The rear seat already has a Face forward control that clears both the
 // held key and the latched switch.
 // Space and Enter stay with the helm after a click.
 button.addEventListener('mousedown',e=>e.preventDefault());
 button.addEventListener('pointerdown',()=>{plate.pressed=button.dataset.action});
 button.addEventListener('click',e=>{
  // The order can change under a finger. Lifting off the trigger must not
  // answer whatever replaced it.
  const changed=e.pointerType&&plate.pressed!==button.dataset.action;
  if(!changed&&button.dataset.action!=='taskforward')return;
  e.stopPropagation();if(!changed)ui.aftReturn?.click();
 });
 ui.appendChild(plate);
 return plate;
}
// Enter carries out whatever the plate asks, unless it asks for a held control.
function followOrder(){
 const button=ui.orderPlate?.parts.button,press=button?.dataset.action;
 if(press&&!press.startsWith('flighthold'))button.click();
 else if(currentTask()?.state==='wait')notify('Nothing to press yet · '+(flight.order?.hint||currentTask().goal));
}
function setTaskText(node,text){if(node.textContent!==text)node.textContent=text}
// The order must be readable whole. Shorten the words the marker repeats, then
// the type, and only then the goal's trailing clause. The full text stays in the
// label. Texts and width are compared first, so a steady order costs one read.
const shorterName=text=>text.split(' · ')[0];
function shorterGoals(text){
 const cuts=[text];
 for(const mark of [/ · .*$/,/\. .*$/,/, .*$/,/ (?:to|and|before|for|from|at|aboard|in|until|with|while) (?!.* (?:to|and|before|for|from|at|aboard|in|until|with|while) ).*$/])
  for(let last=cuts.at(-1),next;(next=last.replace(mark,''))!==last&&next.split(' ').length>1;last=next)cuts.push(next);
 return cuts;
}
const shorterVerbs={'Join formation':'Join','Hold formation':'Stay','Hold course':'Wait','Request landing':'Dock','Keep firing on':'Fire on'};
const taskTypeFloor={action:11.5,goal:10};
function fitOrderPlate(plate,want){
 const {button,cap,verb,object,goal,progress}=plate.parts,line=goal.parentNode,key=JSON.stringify(want)+button.clientWidth;
 if(plate.fitted===key)return;
 plate.fitted=key;
 const cut=node=>node.scrollWidth>node.clientWidth;
 const shrink=(node,floor,over)=>{
  node.style.fontSize='';
  if(!over())return true;
  for(let size=Math.floor(parseFloat(getComputedStyle(node).fontSize)*2)/2;size>=floor;size-=.5){
   node.style.fontSize=size+'px';if(!over())return true;
  }
  return false;
 };
 setTaskText(cap,want.cap);cap.hidden=!want.cap;
 const name=shorterName(want.short||want.object),brief=shorterVerbs[want.verb]||want.verb;
 const plain=(brief==='Join'?name.replace(/^with /,''):name).replace(/^.* → /,'lane to ');
 for(const [act,text] of [[want.verb,want.object],[want.verb,want.short||want.object],[want.verb,name],[brief,plain],[brief,plain.replace(/ (?:Station|Research Station|Command)$/,'')]]){
  setTaskText(verb,act);setTaskText(object,text);
  if(shrink(button,taskTypeFloor.action,()=>cut(object)||cut(button)))break;
 }
 // A few names are long by themselves.
 if(cut(object)||cut(button))shrink(button,taskTypeFloor.goal,()=>cut(object)||cut(button));
 // The marker shows the range as well, so the goal has first call on the line.
 const over=()=>cut(goal)||!!line&&cut(line);
 setTaskData('taskLines',null);setTaskText(goal,want.goal);
 for(const reading of new Set([want.progress,''])){
  setTaskText(progress,reading);
  if(!line||shrink(line,taskTypeFloor.goal,over))return;
 }
 // The switches either side leave a phone's forward plate narrow. Give a long
 // goal a second line there, and drop its last clause only beyond that.
 if(!plate.view&&innerHeight<=540)setTaskData('taskLines','2');
 for(const text of shorterGoals(want.goal)){setTaskText(goal,text);if(!over()&&goal.scrollHeight<=2.5*taskTypeFloor.goal)return}
}
function setTaskData(key,value){
 if(value==null){if(ui.dataset[key]!==undefined)delete ui.dataset[key]}
 else if(ui.dataset[key]!==value)ui.dataset[key]=value;
}
function clearOrderPlate(){
 ui.orderPlate?.remove();delete ui.orderPlate;
 for(const key of ['task','taskMode','taskLines','rearDeck','deckFrame'])setTaskData(key,null);
}
// Give a finished task a moment on the plate without delaying the next order.
function taskConfirmation(task){
 const last=flight.taskGoal;
 if(last?.mission!==task.mission){
  flight.taskGoal={mission:task.mission,goal:task.goal,done:task.mission.startsWith('free-')||last?.mission.startsWith('free-')?null:last?.goal,at:simTime};
 }else last.goal=task.goal; // a step can change its goal before it ends
 const {done,at}=flight.taskGoal;
 return done&&simTime-at<taskConfirmSeconds?done:null;
}
function updateTaskGuidance(){
 const task=currentTask();
 if(!task||typeof ui.appendChild!=='function'){if(ui.orderPlate)clearOrderPlate();return null}
 const plate=orderPlate(),{parts}=plate,control=taskControl(task.action),done=taskConfirmation(task);
 // A refused order explains itself here. The forward console prints the
 // same notice on its centre glass unless a call is using it.
 const forward=flight.view==='cockpit'&&!lookingBack(),sent=flight.deckNotice;
 const line=taskLine(task),seat=forward?null:flight.view==='cockpit'?'behind':'outside';
 // A command that worked has already changed the order or the view. Print the
 // answer only when nothing changed, which is when the pilot needs a reason.
 // Passing news, such as loose ore, waits until nothing is being asked.
 if(sent&&!sent.source)sent.source=Date.now()-taskPressedAt>=500?'news':plate.line===line&&plate.view===seat?'refusal':'done';
 plate.line=line;plate.view=seat;
 const shown=sent&&Date.now()<sent.until&&(!forward||radio?.time>0)&&(sent.source==='refusal'||sent.source==='news'&&taskUrgency[task.state]<2);
 const notice=shown?sent.text:null;
 fitOrderPlate(plate,{cap:control?.cap||'',verb:task.action.verb,object:DisplayNames.text(task.action.object||''),short:task.action.short&&DisplayNames.text(task.action.short),
  goal:flightHint(DisplayNames.text(notice||(done?'Done: '+done.replace(/ · \d+ (remaining|left)$/,''):task.goal))),progress:notice?'':flightHint(DisplayNames.text(task.progress||''))});
 const press=control?.press||'';
 if(parts.button.dataset.action!==press)parts.button.dataset.action=press;
 if(parts.button.disabled!==!press)parts.button.disabled=!press;
 if(parts.button.title!==line){parts.button.title=line;parts.button.setAttribute('aria-label',line)}
 const spoken=flightHint(task.goal)+'. '+line;
 setTaskText(plate.live,spoken);
 if(plate.dataset.state!==task.state)plate.dataset.state=task.state;
 const note=notice?'notice':done?'done':'';
 if(plate.dataset.note!==note)plate.dataset.note=note;
 setTaskData('task',task.state);
 // Light the switch that carries out the order, never one that is already on.
 setTaskData('taskMode',task.state==='act'&&control?.mode||null);
 const fit=cockpitFit(ship());
 setTaskData('deckFrame',fit.frame);
 if(ui.taskPaint!==fit.accent){ui.taskPaint=fit.accent;ui.style.setProperty('--task-paint',fit.accent)}
 setTaskData('rearDeck',seat);
 if(seat){
  seatOrderPlate(null);
  measureRearDeck(plate);
 }
 return task;
}
// The target screen stands on the weapon screen, and the outside compass hangs
// under whichever part of the overhead console is showing.
function measureRearDeck(plate){
 const gear=ui.querySelector('.gear'),call=ui.querySelector('.comms:not(.hidden)');
 const height=gear?.offsetHeight||0;
 if(height&&ui.gearHeight!==height){ui.gearHeight=height;ui.style.setProperty('--gear-height',height+'px')}
 const box=node=>node?.getBoundingClientRect?.();
 const low=box(call||plate)?.bottom;
 ui.orderConsole=Number.isFinite(low)?low:0;
 // Outside, the contact names move clear of the consoles.
 ui.rearBoxes=[plate,call,ui.querySelector('.tele'),ui.querySelector('.targetpanel'),gear,ui.querySelector('.maneuvers'),ui.querySelector('.hudlocation'),...ui.querySelectorAll('.hudtop .iconbtn,.console-open')].map(box).filter(r=>r?.width&&r.height);
}
function reserveRearConsoles(occupied){
 if(!ui.orderPlate||flight.view==='cockpit')return;
 for(const r of ui.rearBoxes||[])occupied.push({x:(r.left+r.right)/2,y:(r.top+r.bottom)/2,half:r.width/2,clearance:r.height/2});
}
// The projector passes in front of the rear consoles. It crosses their metal
// faintly and stops at the glass, so no scale runs through a word. A stylesheet
// mask would cost a full-window pass.
function thinRearProjection(){
 if(ui.dataset.rearDeck!=='behind'||!projectorLayer||projectorLayer.hidden)return;
 // Keep the order plate below the projection. Other panels still mask
 // decorative lines, so their instrument readings stay legible.
 const panels=(ui.rearBoxes||[]).slice(1);
 const g=projectorLayer.getContext('2d'),scale=projectorLayer.width/ui.clientWidth;
 if(!Number.isFinite(scale))return;
 g.save();g.setTransform(scale,0,0,scale,0,0);g.globalCompositeOperation='destination-out';g.fillStyle='#000c';
 for(const r of panels)g.fillRect(r.left,r.top,r.width,r.height);
 g.fillStyle='#000';
 for(const r of panels)g.fillRect(r.left+7,r.top+5,Math.max(0,r.width-14),Math.max(0,r.height-10));
 g.restore();
}
// An open control page is read, not flown through. Cut the projection away from
// the page, and from the plate once the page has lifted it into the reticle.
function clearOpenConsole(){
 if(ui.dataset.rearDeck||!flight.consolePage||!projectorLayer||projectorLayer.hidden)return;
 const panel=ui.deck?.center?.querySelector('.flight-console');if(!panel)return;
 const scale=projectorLayer.width/ui.clientWidth;if(!Number.isFinite(scale))return;
 const risen=panel.offsetHeight>ui.deck.center.offsetHeight+1;
 const g=projectorLayer.getContext('2d');
 g.save();g.setTransform(scale,0,0,scale,0,0);g.globalCompositeOperation='destination-out';g.fillStyle='#000';
 for(const node of [panel,risen&&ui.orderPlate]){
  const r=node&&node.getBoundingClientRect();
  if(r)g.fillRect(r.left,r.top,r.width,r.height);
 }
 g.restore();
}
// Outside, a marker under the overhead console counts as out of view, and its
// arrow stays below the metal.
function outsideViewTop(x,radius=0){
 if(!ui.orderPlate||flight.view==='cockpit')return 40;
 // Leave room for the brackets and the name above them.
 const room=radius?radius+24:26,side=Math.max(24,radius+4);
 return (ui.rearBoxes||[]).reduce((top,r)=>r.top<innerHeight/3&&x>r.left-side&&x<r.right+side?Math.max(top,r.bottom+room):top,Math.max(40,room));
}
function rearCompassTop(){return ui.orderPlate&&ui.orderConsole?Math.max(76,ui.orderConsole+34):76}
// Where an open console that has risen out of the centre glass now ends, in the
// frame's own pixels. Consoles inside the glass leave the plate alone.
function openConsoleTop(frame){
 const panel=flight.consolePage&&ui.deck?.center?.querySelector('.flight-console'),deep=ui.deck?.center?.offsetHeight;
 if(!(panel?.offsetHeight>deep+1))return Infinity;
 const edge=flightDecks[frame.fit.frame].center.map(q=>q[1]),low=Math.max(...edge),high=Math.min(...edge);
 return frame.top+frame.height/394*(low-(low-high)*panel.offsetHeight/deep);
}
// Follow the painted glareshield, including its bank. The rear views fix the
// plate to the overhead console in the stylesheet instead.
function seatOrderPlate(frame,w=0,h=0){
 const plate=ui.orderPlate;if(!plate)return;
 let seat='';
 if(frame&&!frame.aft){
  const [l,r,t,b]=orderPlateSeats[frame.fit.frame],{width,height,left,top,roll}=frame;
  // A landscape phone paints the glareshield about twenty-five pixels high. Keep
  // the lower edge on the metal and let the plate stand up to a readable size. A second line
  // also grows upward, clear of the speaker's name on the screen below.
  const wide=Math.max(232,(r-l)/700*width),two=ui.dataset.taskLines?9:0,risen=openConsoleTop(frame);
  let tall=Math.max(44+two,(b-t)/394*height),y=top+height*b/394-tall/2;
  // An open touch console rises over the glareshield. Stand on its upper edge,
  // so neither the order nor the console's tabs are covered.
  if(risen<y+tall/2){tall=44+two;y=risen-tall/2}
  const x=left+width*(l+r)/1400;
  const c=Math.cos(roll),s=Math.sin(roll);
  const px=w/2+x*c-y*s,py=h/2+x*s+y*c;
  plate.box={left:px-wide/2,right:px+wide/2,top:py-tall/2,bottom:py+tall/2};
  seat='left:'+(w/2+x*c-y*s).toFixed(1)+'px;top:'+(h/2+x*s+y*c).toFixed(1)+'px;width:'+wide.toFixed(1)+'px;height:'+tall.toFixed(1)+
   'px;transform:translate(-50%,-50%) rotate('+roll.toFixed(4)+'rad);--order-size:'+((tall-two)/60).toFixed(3);
 }
 if(!seat)plate.box=null;
 if(plate.seat!==seat){plate.seat=seat;plate.style.cssText=seat}
}
// Contact names on the forward projector keep off the order. The wireframes and
// scales still pass in front of it.
function overOrderPlate(left,right,y){
 const box=ui.orderPlate?.box;
 return !!box&&right>box.left-4&&left<box.right+4&&y>box.top-9&&y<box.bottom+9;
}
// Only these keys can be refused with a reason. Steering, the trigger and the
// view keys are pressed all the time and would claim unrelated news.
const refusable=new Set(['F2','F3','F4','KeyC','KeyN','KeyF','KeyG','KeyB','KeyT']);
// Which pointer was used last decides between keycaps and tap labels.
document.addEventListener('pointerdown',e=>{
 if(e.target?.closest?.('button'))taskPressedAt=Date.now();
 if(ui?.dataset)ui.dataset.taskTouch=String(e.pointerType==='touch');
},true);
document.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(refusable.has(flightKeyCode(e)))taskPressedAt=Date.now();
 if(ui?.dataset)ui.dataset.taskTouch='false';
},true);
