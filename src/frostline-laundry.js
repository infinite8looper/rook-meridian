'use strict';

// The shirt belongs to the yard welder. The man who wore it on the
// launch is Mina's brother. The crossed-out entry is on the second cut.
const laundryLines={
 first:'Leave your coat on the peg. I can get the salt out before your drink goes cold.',
 again:'That hook by the stove is yours. I moved the towels.',
 thanks:'My brother wanted to buy you breakfast. By the time he found his wallet you’d gone.',
 seal:'We got six envelopes with the President’s seal. My brother steamed his open so he could keep the seal.',
 find:'I found a little fox sewn inside a cuff. Somebody worked hard on those ears. Can you tell me who wore this shirt off the ward?',
 retry:'Try the voice, not the ink. The clerk had to cross a name out when the man answered.',
 owner:'Tom Sol. His sister brought his own clothes in yesterday. This one belongs to Arlen, over at the yard. His little girl sews a fox in every shirt.',
 tender:'I’ll send it on the tender. No good asking them to bring a message back. They just stamp the ticket.',
 carry:'Take it to the time clock at Silver Harbor Shipyard. He comes out there when the welding stops.',
 receipt:'The tender brought this back. One shirt, received in good order. I wish they’d told us about the fox.',
 ears:'He wrote back on the ticket? Let me see. Oh, she’s started on the tail.'
};
const laundryCrew=[
 {id:'mina',name:'Mina Sol',role:'Net mender',faction:'Independent',
  intro:'Mind the stick. The ferryman tied it to a rail and I nearly went home without it.',
  returning:'Two cups this time. My brother’s coming.',
  rumor:'Tom and I grew up in the same house. According to the ward book we’d never even met.'},
 {id:'kit',name:'Kit Linn',role:'Yard rigger',faction:'Liberty Navy',
  intro:'Take the chair. I’ve been sitting on a coil of rope all day.',
  returning:'I saved you a seat. The leg still wobbles.',
  refusal:['You’ll want the civilian desk.','I still can’t let you through.'],
  rumor:'I sat beside the pilot. There was a man asleep under his coat. Every time we banked I had to catch his boots.',
  bribes:['Liberty Navy'],bribeLines:{'Liberty Navy':'I can take your registry to the watch officer when I go back.'},
  receipts:{'Liberty Navy':'Your ship’s on the morning list. Keep the slip.'}},
 {id:'sefi',name:'Sefi Nall',role:'Tide reader',faction:'Independent',
  intro:'Listen to the ice under the pier. When it goes quiet I’ve got six minutes to get downstairs.',
  returning:'You can hear it better with your ear on the table.',
  rumor:'The medical boat went quiet right where the freight run bends. Watch for a glint in the ice on your way back.',
  knowledge:[['tideYard',350,0]],
  reportLines:{tideYard:'I’ve got a clean copy of the yard directory. Prices too, if you can read my writing.'},
  reportReceipts:{tideYard:'There you go. The blue figures are what they pay on delivery.'}}
];

const laundryYard='Juneau Shipyard',laundryFare=160;
const laundryRoom=(()=>{
 const people=[{id:'hettie',name:'Hettie March',role:'Steam fitter',faction:'Independent',
  intro:laundryLines.first,returning:laundryLines.again,rumors:[]}];
 const lines={};
 for(const person of laundryCrew){
  const id='laundry-'+person.id;
  lines[id]=person.rumor;
  people.push({...person,rumors:[[id,0]]});
 }
 return {port:'Alaska I',key:'regionalBar',people,byId:new Map(people.map(q=>[q.id,q])),
  density:3,weights:[['Independent',3],['Liberty Navy',1]],lines,
  seats:{counter:[2,4,1,0],stove:[6,3,-1,0],pier:[8,2,-1,0]},
  seatNames:{counter:'Drying rail',stove:'Stove',pier:'Pier window'},
  bounds:[0,10,0,6],reports:{tideYard:['Alaska',laundryYard]},
  publicBroker:true,publicRound:true,publicRumor:true,liveBar:anchorBarBody,aside:laundryAside,speech:laundrySpeech};
})();

function laundryOpen(){
 const w=p.wardPost;
 return p.slot==='classic'&&p.chapter>=13&&p.folioStudy?.source==='tape'&&
  !!w?.reply&&w.read&&['laundry','ivers'].includes(w.to)&&!!p.artifacts?.[wardSpool.id];
}
function laundryStage(){
 if(!laundryOpen())return '';
 const stage=p.wardPost.shirt;
 return ['find','retry','owner','carry','tender','receipt','ears'].includes(stage)?stage:
  p.wardPost.to==='laundry'?'thanks':'seal';
}
function laundrySpeech(person){
 const stage=laundryStage();
 return person.id==='hettie'&&stage?[laundryLines[stage]]:[];
}
function laundryNote(){
 const key=laundryStage();
 if(!key)return '';
 if(key==='carry')return 'I have Arlen’s shirt. Find the time clock on the concourse at Silver Harbor Shipyard in Frostline. No deadline.';
 if(key==='tender')return 'The shirt went on the tender. Hettie will have the ticket when I next land at Cedar Harbor.';
 if(key==='receipt')return 'The tender delivered the shirt. '+(p.wardPost.shown?'Hettie kept the stamped receipt.':'Pick up the receipt at the drying rail in the Cedar Harbor bar.');
 if(key==='ears')return 'Arlen’s daughter sewed the tail of the fox on my ticket. '+(p.wardPost.shown?'Hettie counted all six stitches.':'Show Hettie the ticket at the Cedar Harbor bar.');
 if(key==='owner')return 'I found the owner. Hettie is holding Arlen’s shirt until I decide how to send it back.';
 return 'Hettie March is at the drying rail in the Cedar Harbor bar. She has a question about the laundry launch.';
}
// The tag is the only piece the pilot gets to keep. The six stitches
// are on paper, aligned with the embroidery when the two are held together.
function laundrySample(stage){
 const returned=stage==='ears',stamped=stage==='receipt';
 const thread=(d,color,width=3)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-linecap="round" stroke-width="'+width+'"/>';
 const stitch=(d,color)=>thread(d,'#1a12119e',4.7)+thread(d,color)+thread(d,'#fff2bc95',.8);
 // Satin stitch runs from the spine toward the belly. Leave room on
 // the right for the tail that isn't on the original shirt.
 const fox=stitch('M68 60L86 49 98 51 109 59 116 73 111 84 91 84 92 76 99 76 92 68 81 68 77 83 70 83 71 69 62 66','#c35f25')+
  stitch('M76 63L83 53M81 64L89 52M86 64L95 53M91 64L100 55M96 65L104 58M100 68L108 62M103 71L111 66M104 75L113 71M103 79L112 76M99 82L110 81M76 67L74 77','#fc993c')+
  stitch('M44 56L45 33 60 46 70 45 82 32 80 55 85 61 72 69 60 78 47 67 36 61 44 56M48 41L50 55 56 48 63 50 71 49 78 41 76 59 68 61 60 71 53 61 45 60M54 53L69 53 62 58 59 64 57 56','#f68530')+
  stitch('M39 61L50 62 60 71 70 62 81 61 60 76 39 61M49 48L48 42M75 49L77 42M65 84h11M91 84h8','#fff2cd')+
  thread('M50 56l4 2 M69 56l-4 2 M57 71h6l-3 3z M45 35l3 3 M82 33l-3 4','#191d20',3.5);
 const cuff=`<svg aria-hidden="true" viewBox="0 0 360 116" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="rm-denim" x2=".12" y2="1">
   <stop stop-color="#182329"/><stop offset=".17" stop-color="#617883"/><stop offset=".26" stop-color="#1c3743"/><stop offset=".58" stop-color="#37596c"/><stop offset=".89" stop-color="#172934"/><stop offset=".96" stop-color="#66828c"/><stop offset="1" stop-color="#20333f"/>
  </linearGradient>
  <pattern id="rm-twill" width="5" height="4" patternUnits="userSpaceOnUse">
   <path d="M-1 3L2 0M0 5L5 0M3 5L6 2" stroke="#fdf8cc" stroke-opacity=".26" stroke-width=".65"/>
   <path d="M0 1H5M1 0V4" stroke="#070e13" stroke-opacity=".4" stroke-width=".55"/>
  </pattern>
  <radialGradient id="rm-brass" cx=".32" cy=".2" r=".88">
   <stop stop-color="#ffe9af"/><stop offset=".35" stop-color="#b89157"/><stop offset=".7" stop-color="#634529"/><stop offset=".9" stop-color="#d7b576"/><stop offset="1" stop-color="#56381e"/>
  </radialGradient>
 </defs>
 <path fill="url(#rm-denim)" d="M0 0H360V116H0Z"/>
 <path d="M0 21Q160 12 360 25M0 100Q190 109 360 97" fill="none" stroke="#071620" stroke-width="4"/>
 <path d="M0 25Q160 16 360 29M0 97Q190 105 360 94" fill="none" stroke="#d6b47b" stroke-dasharray="5 2" stroke-width="1.6"/>
 <g transform="translate(140 39) rotate(-2)">
  <path d="M1 4H130V51H1Z" fill="#06131ab3"/>
  <path d="M0 0L128 2V47L0 46Z" fill="#e5ddbb"/>
  <path d="M4 4L124 6V43L4 42Z" fill="none" stroke="#95523b" stroke-dasharray="3 2"/>
  <text x="15" y="31" fill="#343b37" style="font: bold 21px monospace">ARLEN 47</text>
 </g>
 <path fill="url(#rm-twill)" d="M0 0H360V116H0Z"/>
 <g transform="translate(316 62)">
  <circle cy="4" r="24" fill="#05151cd9"/><circle r="22" fill="url(#rm-brass)"/>
  <circle r="16" fill="none" stroke="#503620"/><circle r="14" fill="none" stroke="#f7dbab"/>
  <circle r="8" fill="#261e18"/><circle r="6" fill="url(#rm-brass)"/>
 </g>${fox}</svg>`;
 const tail=['M117 76Q125 84 132 82','M133 82Q146 81 147 74','M147 73Q152 60 146 55','M145 54Q134 40 125 44','M124 44Q128 53 131 59','M131 60Q139 72 119 71'];
 const ticket=`<svg aria-hidden="true" viewBox="0 0 360 116">
 <path fill="#ece1be" d="M0 0H360V116H0Z"/>
 <path stroke="#748688" stroke-width=".8" d="M0 26H360M0 51H360M0 76H360M0 101H360"/>
 <path stroke="#ab6e5e" d="M165 0V116M168 0V116"/>
 <g style="font: 15px monospace" fill="#30373a">
 <text x="21" y="21">WARD / 0047</text><text x="184" y="45">ARLEN · SHIRT</text>
 <text x="184" y="70">1  /  ${returned?'HAND':stamped?'TENDER':'HOLD'}</text>
 <text x="184" y="95">SILVER HARBOR</text></g>
 ${returned?'<g opacity=".38">'+fox+'</g>'+tail.map(d=>stitch(d,'#e25d1a')).join(''):
 stamped?'<g transform="translate(18 62) rotate(-9)" fill="#974339"><rect width="130" height="33" y="-8" fill="none" stroke="#974339" stroke-width="3"/><text x="12" y="15" style="font: bold 22px monospace">RECEIVED</text></g>':
 '<text x="25" y="72" style="font: italic 23px serif" fill="#494f68">Tom Arlen</text><path d="M65 69L132 56M72 75L128 61" stroke="#763b35" stroke-width="2"/>'}</svg>`;
 if(stamped||returned)return '<div class="shirt-sample" role="img" aria-label="'+(returned?'Six orange stitches complete the tail on the tracing of the fox':'A plain ticket stamped received')+'">'+ticket+'</div>';
 return '<details class="shirt-sample"><summary><span class="cuff">'+cuff+'Turn over the fox cuff</span><span class="slip">'+ticket+'Tom’s surname is crossed out. Turn back</span></summary></details>';
}
function laundryAside(person){
 const [line]=laundrySpeech(person);
 if(!line)return '';
 const stage=laundryStage();
 let body='';
 if(stage==='thanks'||stage==='seal')body=button('Look at the shirt','laundry:find','act primary');
 if(stage==='find'||stage==='retry'){
  const choices=[0,1,4].map(i=>button('Bed '+(i+1)+' · '+wardTransfers[i][0],'laundry:bed'+i,'smallBtn')).join('');
  body='<p>Hettie can check the laundry manifest against the nurse’s records.</p>'+
   button('Ask Hettie to identify the owner','laundry:check','act primary')+
   '<details class="laundry-statements"><summary>Compare the three statements</summary>'+[0,1,4].map(i=>
    '<p><b>Bed '+(i+1)+'</b> · “'+esc(wardTransfers[i][2])+'”</p><p>'+esc(wardTransfers[i][3])+'</p>'+
    (prefs.voice?button('Play bed '+(i+1),'laundry:play'+i,'smallBtn'):'')).join('')+'</details>'+
   '<div class="actions">'+choices+'</div>';
 }else if(stage==='owner'){
  const short=laundryFare-p.credits;
  body='<p>The tender brings back a stamped ticket on your next visit. Carry it yourself to meet Arlen at the yard. The flat parcel fits beside the pilot’s seat and leaves the hold free.</p>'+
   (short>0?'<p>Short by '+num(short)+' cr for the tender.</p>':'')+
   '<div class="actions">'+button('Carry it to Silver Harbor Shipyard','laundry:carry','act primary')+
   button('Pay the tender · '+num(laundryFare)+' cr','laundry:tender','act','',short>0)+'</div>';
 }else if(stage==='ears'||stage==='receipt'){
  body='<p>'+esc(laundryNote())+'</p>';
 }
 return '<section class="laundry-ticket"><header>Infirmary laundry <b>ARLEN · 47</b></header>'+
  (['find','retry','owner','receipt','ears'].includes(stage)?laundrySample(stage):'')+
  '<p>“'+esc(line)+'”</p>'+body+'</section>';
}
function laundryDesk(){
 const stage=laundryStage();
 if(!stage||p.system!=='Alaska')return '';
 if(stage==='carry'&&p.port===laundryYard){
  return '<article class="leftcard section"><span class="eyebrow">Welding shop · Time clock</span><h2>The borrowed shirt</h2>'+
   '<p>A man is lifting a little girl up to punch his card. She’s wearing a scarf with two pointed ears.</p>'+
   button('Give Arlen the parcel','laundry:deliver','act primary')+'</article>';
 }
 if(p.wardPost.shown)return '';
 if(stage==='ears'&&p.port===laundryYard)return '<article class="leftcard section"><h2>On the back of the ticket</h2>'+
  laundrySample(stage)+'<p>Arlen writes, “Tell Tom he can keep the boots.” His daughter asks to borrow the ticket. She puts in six orange stitches, then holds it against the cuff. The fox has a tail now.</p>'+
  '<p>Show Hettie the ticket at the Cedar Harbor bar.</p></article>';
 if(p.port!==laundryRoom.port)return '';
 if(stage==='carry'||stage==='tender')return '<article class="leftcard section"><h2>The borrowed shirt</h2><p>'+esc(laundryNote())+'</p></article>';
 return '<article class="leftcard section"><span class="eyebrow">Infirmary laundry</span><h2>The borrowed shirt</h2>'+
  '<p>'+esc(stage==='ears'?'Hettie March is still by the drying rail. Show her the ticket.':laundryNote())+'</p>'+
  button('See Hettie at the bar','laundry:meet','act')+'</article>';
}
function laundryAction(key){
 const stage=laundryStage();
 if(!stage||mode!=='station'||p.system!=='Alaska')return;
 if(lastPortTab==='concourse'){
  if(key==='deliver'&&stage==='carry'&&p.port===laundryYard){
   p.wardPost.shirt='ears';log('The borrowed shirt · '+laundryNote());save();stationPage('concourse');
  }else if(key==='meet'&&p.port===laundryRoom.port){
   stationPage('bar');quietBarAction('talkresident','hettie');
  }
  return;
 }
 if(lastPortTab!=='bar'||residentRoom()!==laundryRoom||residentVisit()?.selected!=='hettie')return;
 if(prefs.voice&&['find','retry'].includes(stage)&&/^play[014]$/.test(key)){
  AudioDeck.playConversation(wardRecorder,[wardTrack(Number(key.slice(-1))).line]);
  return;
 }
 let next;
 if(key==='find'&&['thanks','seal'].includes(stage))next='find';
 else if(['find','retry'].includes(stage)&&key==='check')next='owner';
 else if(['find','retry'].includes(stage)&&['bed0','bed1','bed4'].includes(key))next=key==='bed1'?'owner':'retry';
 else if(stage==='owner'&&key==='carry')next=key;
 else if(stage==='owner'&&key==='tender'&&p.credits>=laundryFare){
  p.credits-=laundryFare;next=key;
 }else return;
 p.wardPost.shirt=next;
 if(['carry','tender'].includes(next))log('The borrowed shirt · '+laundryNote());
 save();stationPage('bar');
 AudioDeck.playConversation('Hettie March',[laundryLines[next]]);
}
