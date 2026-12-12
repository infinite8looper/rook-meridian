'use strict';

const bellWatchRoster=[
 {name:'Tavi Moss',job:'Hoist electrician',note:'Pike says Moss can tell which skip is coming down by the whine on the radio.'},
 {name:'Bea North',job:'Assay-room sampler',note:'She keeps a piece of the first paying seam in the pocket of her flight suit.'},
 {name:'Ivo Page',job:'Night-shift dispatcher',note:'He bought the watch its spare receiver when the company stopped paying for parts.'},
 {name:'Lena Vey',job:'Pressure-door fitter',note:'She fitted the doors we fought over. Her stamp is still on the inside latch.'}
];
// These three fly out with Quill. The four pilots on the shift roll above
// stay at Bellwether. The saved escort slots are also the call numbers.
const bellEscortRoster=[
 {name:'Orla Pike',call:'Lead',note:'Knows which gauge on Rowan’s panel sticks. She could reach over and set it right without looking up.'},
 {name:'Ned Carrow',call:'Two',note:'He mends the canvas sleeves on the ore chutes. Rowan’s map case has the same double row of yellow stitches.'},
 {name:'Dinah Holt',call:'Three',note:'She made me say my ship’s name twice for the card. Said her brother at the print shop would set it wrong if she let him guess.'}
];
function bellLandingCard(){
 const active=p.mission?.bellFlight;
 const landed=p.quillReturned||bellRoom()==='home';
 if(!landed&&!['convoy','inbound'].includes(active?.leg))return '';
 const lost=(p.quillReturned?p.mineWatchLost:p.mission.lostWatch)||[];
 const tally=bellEscortRoster.filter((_,i)=>!lost.includes(i)).length;
 const note=!landed?'':!lost.length?'Tobin counted three call signs and put the pencil back behind his ear.':
  lost.includes(2)?'Dinah had written the name of my ship in block capitals. I used the same hand for hers.':
  lost.includes(1)?'Rowan sat picking at a yellow stitch until Tobin put a hand on his wrist.':
  'I took Orla’s name down to the dispatch desk myself.';
 return '<details class="mine-watch-roll"><summary>Long Measure · '+(landed?'Landing card':'Escort roll')+' · '+tally+'/3</summary><dl>'+
  bellEscortRoster.map(({name,call,note},i)=>'<dt>'+call+' · '+name+' · '+(lost.includes(i)?'Lost on escort':landed?'Reached Greyhaven':'On escort')+'</dt><dd>'+note+'</dd>').join('')+
  '</dl>'+(note?'<p>'+note+'</p>':'')+'</details>';
}
function bellLossCaption(key){
 if(!['lostPike','lostWing','losses'].includes(key))return '';
 const names=bellEscortRoster.filter((_,i)=>p.mission.lostWatch?.includes(i)&&(key==='losses'||(key==='lostPike')===(i===0)));
 return names.length?'<div class="eyebrow">Lost on escort · '+names.map(e=>e.name).join(' · ')+'</div>':'';
}
function mineWatchNotes(entry){
 if(!Array.isArray(entry.watchRoll)||entry.watchRoll.length!==bellWatchRoster.length)return '';
 const states={lost:'Lost at Bellwether',returning:'Survived the defense',berthed:'Back aboard'};
 return '<details class="mine-watch-roll"><summary>Pike’s shift roll</summary><dl>'+bellWatchRoster.map(({name,job,note},i)=>
  '<dt>'+name+' · '+states[entry.watchRoll[i]]+'</dt><dd>'+job+'. '+note+'</dd>').join('')+'</dl></details>';
}
function releaseMineWatch(){
 const crew=world.filter(e=>!e.dead&&e.bellRole?.startsWith('mine'));
 p.bellMineFriend=true;
 recordObservation('station',['Dublin','Bellwether Mine'],'Bellwether Mine','Pike’s watch channel',{bellStation:true});
 p.notebook[hollisChartKey].watchRoll=bellWatchRoster.map((_,i)=>crew.some(e=>e.bellRole==='mine'+i)?'returning':'lost');
 const landing=p.mission.mineWatch={phase:crew.length?'orders':'landed',age:0,members:[]};
 for(const e of crew){
  const slot=Number(e.bellRole.slice(4));
  landing.members.push({slot,name:e.name});
  e.mineWatchSlot=slot;e.mission=false;delete e.bellRole;
 }
 rememberMineWatch();
}
function rememberMineWatch(){
 const watch=p?.mission?.mineWatch,port=watch&&p.system==='Dublin'&&bellPort();
 if(!port||watch.phase==='landed')return;
 for(const member of watch.members){
  const e=world.find(q=>q.mineWatchSlot===member.slot);
  if(!e)continue;
  member.lost=!!e.dead;member.landed=!!e.docked;
  const {pos,vel,yaw,pitch,roll,health,shield}=e;
  member.pose={pos,vel,yaw,pitch,roll,health,shield};
  member.berth=e.npcPort?{...e.npcPort,port:port.name}:null;
 }
 const cycle=port.shutterCycle;
 watch.shutters=cycle&&{from:cycle.from,start:cycle.start-worldClock,until:cycle.until-worldClock};
}
function restoreMineWatch(){
 const watch=p.mission?.mineWatch,port=watch&&p.system==='Dublin'&&bellPort();
 if(!port||watch.phase==='landed')return;
 const pending=watch.members.filter(m=>!m.landed&&!m.lost&&m.pose);
 for(const member of pending.sort((a,b)=>(a.berth?.ticket??Infinity)-(b.berth?.ticket??Infinity))){
  const e=add('traffic',member.name,member.pose.pos.slice(),{...member.pose,mineWatchSlot:member.slot,
   model:27,r:8,scale:3,maxHealth:160,gunSlots:2,turretSlots:0,fitClass:2,gunIndex:4,faction:'IMG'});
  if(member.berth)e.npcPort={...member.berth,port:port.id,ticket:++portQueueTicket};
 }
 if(watch.shutters){
  const {start,until,from}=watch.shutters;
  port.shutterCycle={from,start:worldClock+start,until:worldClock+until};
 }
}
function flyMineWatchSlot(e,point,margin,dt){
 const gap=dist(e.pos,point);
 if(gap<=margin)return true;
 const detour=npcSceneryDetour(e,null,V.unit(V.sub(point,e.pos)),gap);
 steerPatrol(e,detour?V.add(e.pos,V.mul(detour,180)):point,Math.min(132,Math.max(10,gap*.85)),dt);
 return false;
}
function updateMineWatch(dt){
 const watch=p?.mission?.mineWatch;
 if(!watch||watch.phase==='landed'||p.system!=='Dublin')return;
 const port=bellPort();if(!port)return;
 const ships=world.filter(e=>e.mineWatchSlot!=null&&!e.dead&&!e.docked);
 const roll=p.notebook?.[hollisChartKey]?.watchRoll;
 for(const m of watch.members){
  if(!m.landed&&!m.lost&&!ships.some(e=>e.mineWatchSlot===m.slot)){
   m.lost=true;if(roll)roll[m.slot]='lost';
  }
 }
 if(!ships.length){rememberMineWatch();watch.phase='landed';if(mode==='station'||mode==='flight')save();return}
 const initialPhase=watch.phase;let berthed=false;
 watch.age+=dt;
 if(watch.phase==='orders'&&watch.age>=3){watch.phase='rally';watch.age=0}
 const frame=berthFrame(port),slots=[[0,0,0],[45,0,14],[-45,0,14],[90,0,26]];
 const rally=mountToWorld([0,0,1000],port.pos,frame.basis,1);
 let assembled=true;
 for(const e of ships){
  const formationSlot=watch.members.filter(m=>!m.lost).findIndex(m=>m.slot===e.mineWatchSlot),slot=slots[formationSlot];
  if(watch.phase==='orders'){
   const decay=Math.exp(-dt*1.6);e.pos=V.add(e.pos,V.mul(e.vel,(1-decay)/1.6));e.vel=V.mul(e.vel,decay);
  }else if(watch.phase==='land'){
   const staging=mountToWorld([slot[0],42,245+slot[2]],frame.mouth,frame.basis,1);
   if(!e.npcPort&&flyMineWatchSlot(e,staging,12,dt))queueNpcBerth(e,port,true);
   if(e.npcPort)updateNpcPort(e,dt);
   if(e.docked){berthed=true;if(roll)roll[e.mineWatchSlot]='berthed';delete e.npcPort;watch.members.find(m=>m.slot===e.mineWatchSlot).landed=true}
  }else{
   const point=mountToWorld(slot,rally,frame.basis,1);
   if(!flyMineWatchSlot(e,point,6,dt))assembled=false;
   else{
    e.vel=[0,0,0];
    const inbound=V.mul(frame.axis,-1),blend=1-Math.exp(-dt*1.7);
    e.yaw+=normAngle(Math.atan2(inbound[0],inbound[2])-e.yaw)*blend;
    e.pitch+=(Math.asin(inbound[1])-e.pitch)*blend;e.roll*=1-blend;
   }
  }
 }
 if(watch.phase==='rally'&&assembled){watch.phase='hold';watch.age=0}
 else if(watch.phase==='hold'&&watch.age>=20){watch.phase='land';watch.age=0}
 if((berthed||initialPhase!==watch.phase)&&(mode==='station'||mode==='flight'))save();
}
