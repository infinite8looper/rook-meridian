'use strict';

const beckfordTalk={
  door:[
    ['Van Esch','Nami. You brought a visitor. Give me both your coats. If you put them on the air intake the whole place will smell of wet wool.'],
    ['Kade','Doctor, we need a room for a night. I remembered your supply boat only comes once a month.'],
    ['Elias Rook','Those pipes outside are as big as a lane ring. What were you collecting out here?'],
    ['Van Esch','Fuel. We used to pull it straight out of the dust. The first season they sent schoolchildren to see us. After the pressure accident they took us off the school maps.'],
    ['Van Esch','There are cups for forty people on that shelf. I take one down each morning and wash it. Saves me thinking about who sat where.'],
    ['Meridian Wire','Port authorities have released the images of two suspects in the Haven loss. Patrol and licensed recovery pilots may claim a reward for their apprehension.'],
    ['Kade','They’re showing our faces before anyone’s even taken the statements. Doctor, there’s something you should see.']
  ],
  stone:[
    ['Elias Rook','A man from the Haven lift crew carried this home in his coat. He died on the apron before we could get him to a medic.'],
    ['Van Esch','Hold it against the lamp. See the little dark edge inside? It stays put when the stone turns. I’ve spent thirty years sorting core samples. I have no drawer for this.'],
    ['Kade','Can you destroy it? I watched an officer kill a man for holding it in his hand.'],
    ['Elias Rook','If we throw it away we’ve done the one thing his buyer needed. There’ll be nobody left who can tell what Kez died carrying.'],
    ['Van Esch','Rowan Quill. An archaeologist at Scholar’s Reach. We used to play chess through the supply-boat mail. Six months for a bad opening. If anybody has seen one of these, he has.']
  ],
  ticket:['Van Esch','Keep that torn ticket dry. A crystal won’t tell Quill who ordered a delivery. Two halves of the same bit of paper might.'],
  ladder:['Van Esch','Write down the child’s description of the ladder while you still remember it. Quill keeps the find and its history in the same drawer.'],
  alarm:[
    ['Ship computer','Long range contact. Military transponders approaching the array.'],
    ['Kade','They’ve followed us all the way in. Doctor, pack a bag. There’s room behind my seat.'],
    ['Van Esch','My firing board still works. So does the old survey gate out to Wayfarer. I’m sending the coordinates. Leave by the lower collar.'],
    ['Elias Rook','I’ve got them. Thank you for the room.'],
    ['Van Esch','Bring both coats next time. One of these mornings I’d like to wash three cups.']
  ]
};
function beckfordLines(){
 return [...beckfordTalk.door,...beckfordTalk.stone,p.havenStone?.evidence==='ticket'?beckfordTalk.ticket:beckfordTalk.ladder,...beckfordTalk.alarm];
}
function atBeckford(){return !!step()?.labMeeting&&p.system==='New York'&&p.port==='Beckford Research Station'}
function showBeckford(){
 if(!atBeckford())return;
 const survivors=p.mission.escapeFlight?.boats?.filter(boat=>boat.aboard).length;
 if(survivors&&!p.resoluteBoatCrews){
  p.resoluteBoatCrews=survivors;log('Beckford infirmary · handed over '+survivors+' lifeboat crew'+(survivors===1?'':'s')+' from the Resolute.');
  if(p.paleWatch?.receiver)log('To Jori Olt · They teach it on the Resolute too. There’s a whole table of people here who want to thank your sister.');
 }
 clearTimeout(notify.timer);$('#toast').classList.remove('show');
 mode='station';page='station';lastPortTab='beckford';const lines=beckfordLines(),i=p.mission.labLine||0,[speaker,line]=lines[i];
 beginBeckfordView(i,speaker,line);beckfordControls(i,lines,speaker,line);
 ensurePadFocus();AudioDeck.speak(line,speaker);save();
}
function beckfordControls(i,lines,speaker,line){
 const bench=p.mission.labBench,exam=i>=beckfordTalk.door.length&&i<lines.length-beckfordTalk.alarm.length;
 const close=exam&&bench?.inspecting;
 ui.className='hearth-meeting motor-pool-visit'+(close?' hearth-inspecting':'');
 const actions=close?button('Turn left','beckford:left','smallBtn')+button('Turn right','beckford:right','smallBtn')+
   button(bench.light===false?'Light the lamp':'Dim the lamp','beckford:lamp','smallBtn')+button('Return to Van Esch','beckford:bench','act primary'):
   button(i===lines.length-1?'Take the lower collar':'Continue','beckford:next','act primary')+
   (exam?button('Examine the stone','beckford:bench','smallBtn'):'');
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Beckford Research Station</span><h1>Collection laboratory</h1></div><nav>'+button('Flight menu','pause','smallBtn')+'</nav></header><section class="hearth-dialogue">'+
   (close?'<strong class="hearth-inspection-readout">Kez Marr’s stone · Optical bench</strong>':'<span class="eyebrow">'+esc(speaker)+'</span><p>'+esc(line)+'</p>')+
   (i===0&&p.resoluteBoatCrews&&p.paleWatch?.receiver?'<aside class="timing-strip">In the next room a sailor from the Resolute taps three times on his cup. I tap three times on the door.</aside>':'')+
   '<div class="actions beckford-controls">'+actions+'</div></section>';
}
function beckfordAction(key){
 if(!atBeckford()||mode!=='station'||lastPortTab!=='beckford')return;
 const i=p.mission.labLine||0,lines=beckfordLines();
 if(key!=='next'){
   if(i<beckfordTalk.door.length||i>=lines.length-beckfordTalk.alarm.length)return;
   const bench=p.mission.labBench??={};
   if(key==='bench')bench.inspecting=!bench.inspecting;
   else if(!bench.inspecting)return;
   else if(key==='lamp'){bench.light=bench.light===false;AudioDeck.cue('lamp-switch',-.18)}
   else if(key==='left'||key==='right'){
     bench.target=(bench.target||0)+(key==='left'?-12:12);
   }else return;
   if(key==='bench'||key==='lamp'){beckfordControls(i,lines,...lines[i]);ensurePadFocus()}
   renderBeckfordLab(0);save();return;
 }
 if(p.mission.labBench?.inspecting)return;
 if((p.mission.labLine||0)<beckfordLines().length-1){p.mission.labLine=(p.mission.labLine||0)+1;showBeckford();return}
 if(p.cressetSurvey)p.mission.collectorSurvey=true;
 p.beckfordReferral=true;log('Beckford · Van Esch referred us to Rowan Quill. He opened the old survey route into Wayfarer.');AudioDeck.stopVoice();progressStage();save();launch();
}
