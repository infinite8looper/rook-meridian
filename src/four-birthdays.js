'use strict';

// The forwarding list supplies the station. The successive redirections on
// the sealed envelopes supply a person and a shift. Never open the cards.
const birthdayCounter='Durham Border Station';
const birthdayMarks=[
 ['broom','Broom store','Wash house','A foreign coin has worn a circle into the corner.','“That was his first room. He used to sleep through the bell.”'],
 ['soap','Wash house','Clock loft','The stamp has a pale blue thumbprint across it.','“They paid him to wind the clock. He had to be awake before it rang.”'],
 ['bell','Clock loft','Pilot steps','A length of red thread holds one end together.','“He fixed a bell for a pilot. She put him on the boat list.”'],
 ['boat','Pilot steps','Night ferry','There’s a ferry ticket under the string. One way.','“That’s his boat. Look out the window. He’s tying up.”']
];
function birthdayAvailable(){
 return p.slot==='classic'&&p.system==='Leeds'&&p.chapter>=4&&p.noonCopy?.mail?.early&&!p.noonCopy.delivery&&!p.mission;
}
function birthdayJob(){
 if(!birthdayAvailable()||p.port!=='Leeds')return null;
 return {title:'Four birthdays',kind:'Registered post',employer:portOwner(p.port),system:p.system,
  rankRequired:8,reward:2100,birthdays:true,
  brief:'Els Linn · “Remember the boy who swept the lab? His name’s Pip Orr. The list you found puts him at '+birthdayCounter+'. Take these four cards to Dispatch. He’s moved so often they’ll need the redirections. Keep the seals intact.”',
  steps:[{kind:'dock',system:p.system,targetName:birthdayCounter,birthdayHandoff:true,
   text:'Carry Pip’s four sealed cards to '+birthdayCounter+'. Trace his old addresses at Dispatch.'}]};
}
function birthdayAtCounter(){
 return p.mission?.source==='job'&&p.mission.def?.birthdays&&step()?.birthdayHandoff&&
  p.system==='Leeds'&&p.port===birthdayCounter&&!p.noonCopy?.delivery;
}
function carryingReply(){
 const d=p.noonCopy?.delivery;
 return d?.choice==='reply'&&!d.returned&&p.system==='Leeds';
}
function birthdayDiversion(){
 if(mode!=='flight'||p.port||p.mission||(!birthdayAvailable()&&!carryingReply())||
    warp||transit||flight.sequence||flight.auto||flight.localCourse||flight.berthQueued||
    flight.gateQueued||flight.dockingWait||heldDockOrder())return;
 const e=laneRoutePort('Leeds');
 if(!canRouteToBerth(e))return;
 const reply=carryingReply();
 return {id:e.id,label:reply?'Bring Pip’s reply to Greyhaven':'Collect Pip’s cards at Greyhaven',
  action:'postroute:'+(reply?'reply/':'cards/')+e.id};
}
function birthdayHelm(){
 if(mode!=='flight'||p.port||p.mission?.source!=='job'||!p.mission.def?.birthdays||
    !step()?.birthdayHandoff||p.system!==p.mission.system||warp||transit||flight.sequence||
    flight.localCourse||flight.auto||flight.dockingWait||flight.berthQueued||flight.gateQueued||heldDockOrder())return;
 const e=obj();
 if(!e||e.dead||e!==laneRoutePort(birthdayCounter)||!dockingAllowed(e))return;
 return {id:e.id,label:'Dock · '+DisplayNames.text(e.name),action:'postdock:'+e.id};
}
function birthdayOffice(){
 const reply=carryingReply();
 if(!birthdayAvailable()&&!reply)return '';
 if(reply&&p.port==='Leeds')return '<p>Els is waiting for Pip’s reply in the bar.</p>';
 if(p.port==='Leeds')return '<p>Els has four cards for Pip Orr. Look under Local contracts at Dispatch.</p>';
 if(p.port||!canRouteToBerth(laneRoutePort('Leeds')))return '';
 return button(reply?'Dock at Greyhaven with Pip’s reply':'Dock at Greyhaven for Els’s cards','birthday:home','act');
}
function birthdayTray(){
 const rows=birthdayMarks.slice(),rand=seeded('Pip Orr/'+p.hullRegistry);
 for(let i=rows.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];
 }
 if(rows.every((r,i)=>r===birthdayMarks[i]))rows.reverse();
 return rows;
}
// Ink impressions from the four collection points, on the outside of the mail.
function birthdaySeal(id){
 const mark={
  broom:'M27 8L19 21M15 18L23 23L21 32L8 24ZM12 26L16 22M16 29L19 24',
  soap:'M7 17Q10 21 15 17T24 17T33 17M7 24Q10 28 15 24T24 24T33 24M16 10a2 2 0 1 0 .1 0',
  bell:'M10 25Q14 22 14 16A6 6 0 0 1 26 16Q26 22 30 25ZM18 28Q20 33 22 28M20 7V10',
  boat:'M7 20H33L27 27H13ZM13 20V14H24L28 20M18 14V9H22V14M10 30H30'
 }[id];
 return '<svg class="post-seal" aria-hidden="true" viewBox="0 0 40 40" stroke="currentColor" stroke-width="1.5" fill="none"><path d="'+mark+'"/></svg>';
}
function birthdayDesk(){
 const s=p.mission.postBag||{},n=s.count||0;
 const head='<article class="leftcard section birthday-desk"><span class="eyebrow">Registered post · Pip Orr</span><h2>Four birthdays</h2>';
 const chain='<ol class="post-route">'+birthdayMarks.map(([,from,to],i)=>'<li'+(i<n?' class="inked"':'')+'>'+ (i<n?to:'· · ·')+'</li>').join('')+'</ol>';
 if(n===4)return head+chain+'<p>Through the glass a man in a yellow coat lets the ferry line run round a bollard. The clerk opens the hatch. “Post for you, Pip.”</p>'+
  '<p>He weighs the envelopes in his hand. “Mum always puts a coin in. She’ll think I’ve forgotten her birthday too.”</p>'+
  '<p>He signs for all four. The ferry leaves in ten minutes.</p><div class="actions">'+
  button('Lend him the office phone','birthday:phone','act primary')+button('Take his reply to Els at the Greyhaven bar','birthday:reply')+'</div></article>';
 const wanted=birthdayMarks[n][1];
 const cards=birthdayTray().filter(row=>birthdayMarks.indexOf(row)>=n).map(([id,from,to,detail])=>
  '<button type="button" class="post-card" data-action="birthday:'+id+'" aria-label="Forward from '+from+' to '+to+'">'+
  birthdaySeal(id)+'<span class="post-name">P. Orr</span><s>'+from+'</s><b>'+to+'</b><small>'+detail+'</small></button>').join('');
 const comment=s.wrong?'“That one starts at the '+s.wrong.toLowerCase()+'. Try the one from the '+wanted.toLowerCase()+'. The seal stays on.”':
  n?birthdayMarks[n-1][4]:'“I remember the lad. Slept in the broom store at Beckford. What came after that?”';
 return head+'<p>Follow the crossed-out addresses in order. Choose the envelope sent to <strong>'+wanted+'</strong> before it was redirected.</p>'+
  chain+'<p role="status">'+esc(comment)+'</p><div class="post-tray">'+cards+'</div></article>';
}
function birthdayAction(key){
 if(key==='home'){
  if(page!=='notebook'||p.port||(!birthdayAvailable()&&!carryingReply()))return;
  const port=laneRoutePort('Leeds');
  if(!canRouteToBerth(port))return;
  stack.length=0;enterFlight();plotLocalCourse(port,true);return;
 }
 if(mode!=='station'||lastPortTab!=='dispatch'||!birthdayAtCounter())return;
 const s=p.mission.postBag??={count:0};
 if(s.count<4){
  const i=birthdayMarks.findIndex(row=>row[0]===key);
  if(i<s.count)return;
  if(i===s.count){s.count++;delete s.wrong}
  else s.wrong=birthdayMarks[i][1];
  stationPage('dispatch');save();return;
 }
 if(key!=='phone'&&key!=='reply')return;
 p.noonCopy.delivery={choice:key};
 const line=key==='phone'?'She recognised my cough. I hadn’t even said hello.':
  'Els keeps a bag for the first boat. She’ll be at the Greyhaven bar after her shift. Please get this to her when you can.';
 p.lastFieldReport={system:p.system,port:p.port,title:p.mission.def.title,reward:p.mission.def.reward,speaker:'Pip Orr',line};
 log('Pip Orr · '+line);progressStage();
}
function birthdayNote(){
 const d=p.noonCopy?.delivery;
 if(!d)return '';
 if(d.choice==='phone')return ' Pip signed for all four. His mother knew his cough over the line.';
 if(d.returned)return ' Els sent Pip’s reply on the first boat. She gave me the string from his parcel.';
 return ' I have Pip’s reply. Els will post it for him if I take it to the Greyhaven bar.';
}
function birthdayReturn(){
 if(!carryingReply()||p.port!=='Leeds')return '';
 return '<article class="leftcard section"><span class="eyebrow">Els Linn · Crew mail</span><p>“Did you catch him before he sailed?”</p>'+
  button('Give Els the reply','postreply','act primary')+'</article>';
}
function postBirthdayReply(){
 if(mode!=='station'||lastPortTab!=='bar'||!birthdayReturn())return;
 p.noonCopy.delivery.returned=true;
 const line='Els slipped Pip’s reply into the first bag out. “I kept the string for you. He learned that knot from his mum.”';
 recordPatrolMail({ship:'Four birthdays',system:p.system,port:p.port,line});log(line);stationPage('bar');save();
}
