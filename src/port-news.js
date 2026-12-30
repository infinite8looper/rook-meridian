'use strict';

const portReports=[
  {id:'beacons',desk:'Traffic bulletin',place:'Meridian',title:'Controllers ask pilots to leave the lane mouth clear',
    body:['Controllers at Juniper Reach have asked ships waiting for berth clearance to hold beside the lane entrance. A heavy freighter can leave a ring with its tractor still extended, carrying loose cargo behind the hull.',
      'The station has painted a second set of approach marks for independent pilots. The white lamps lead to the berth. The green lamps belong to the through lane.']},
  {id:'haven',chapter:0,desk:'Hearth Evening Register',place:'Hearth',title:'The coats from Haven Seven',
    body:['At the end of the arrivals hall a woman has pinned a child’s blue coat to the rail. Somebody washed it before handing it in. The ink has run on the name tag.',
      'The people behind the counter have stopped asking which ship brought a passenger here. They write down one thing the passenger remembers from the station. A baker has drawn his shop window three times. He thinks somebody will recognize the street.']},
  {id:'foundry',chapter:1,desk:'Foundry Dock Record',place:'Foundry',title:'Second lamp stays lit on the freight apron',
    body:['Two lamps hang over the freight entrance. The second one used to come on only when the night foreman remembered. Now a jumper runs between the switches.',
      'Iona, who rode with the last convoy, fitted it herself. Asked what the lamp was for, she pointed down the apron. From the deck of a ship waiting in the dark, one light could be anywhere. Two meant you were home.']},
  {id:'fenn',chapter:2,desk:'Red Mesa Commercial',place:'Outer lane customs',title:'Survey pilot files a claim for a drive',
    body:['Merrit Fenn has submitted a repair bill for the drive of his gray survey fighter. The customs docket confirms that he carried twenty licensed excavation pieces. It gives the time his ship stopped and the time he was released. The carbon copy says he left under his own power.',
      'Fenn wants the docket amended before his insurer sees it. His daughter handles the invoices. He says she should be able to read the official account and recognize what happened to her father.']},
  {id:'slate',chapter:2,desk:'Meridian Wire',place:'Slate Reach Command',title:'Navy acknowledges receiving a live prisoner',
    body:['The medical watch at Slate Reach Command has confirmed that a prisoner arrived in a sealed rescue pod. The duty officer released the receiving time and withheld the name of the hospital compartment. The seal was intact.',
      'Four ships intercepted the transport near Juniper Reach. Port control records two patrol sections leaving their pads during the engagement. The Navy referred questions about the prisoner’s next hearing to the office that ordered the transfer.']},
  {id:'lonner',chapter:3,desk:'Concord Public Service',place:'Hearth',title:'Authorities identify a Haven survivor as Orrel',
    body:['The Concord security service has named Silas Lonner, a survivor of the loss of Haven Seven, as the man who used the name Orrel. A spokesman says Lonner died during an attempt to take him into custody.',
      'The announcement lists the charges against Orrel. It gives no time or place for the identification. A request for the surviving passengers to be interviewed together was referred to the officer who signed the announcement.']},
  {id:'hearth-warrant',chapter:4,desk:'Meridian Wire',place:'Hearth',title:'Two pilots named in Haven warrant',
    body:['A Concord Security commander and an independent pilot left the Hearth apron shortly before a patrol cordon closed the academy lane. The Navy named Nami Kade and Elias Rook in a warrant distributed to patrol and licensed recovery pilots.',
      'The notice lists murder, artifact trafficking and the destruction of Haven Seven. It omits the name of the mechanic who died at the foot of the boarding ladder.']},
  {id:'beckford',chapter:4,desk:'Greyhaven Harbour Chronicle',place:'Greyhaven',title:'One reader still subscribed to the Beckford weather sheet',
    body:['The Beckford receiver missed its noon report yesterday. The harbour office has kept the line open. A retired surveyor who used to take bearings off the collection booms says the numbers never varied much, but the man who signed them always spelled her name right.',
      'At the equipment shop, a kettle sat on a low step with three clean cups beside it. The owner had a customer and asked us to come back tomorrow.']}
];
let currentReport=null;
function availablePortReports(){
  const reports=p.pardonGranted?[...portReports,{id:'pardon',desk:'Meridian Wire',place:'Hearth',title:'Two pilots receive the Solitary Star',body:[sphereTalk.bulletin[1],sphereTalk.pardon[1]]}]:portReports.slice();
  if(lastCarEvidence()&&p.lastCar?.reply){
    const crew=p.lastCar.sent==='crew';
    reports.push({
      id:'fourth-lift',desk:'Hearth Evening Register',place:'Arrivals hall',
      title:crew?'Correction · Haven Seven lift roster':'Did you ride the last car down?',
      body:crew?[
        'An earlier edition listed lift attendant Kez Marr among those who left their posts before the evacuation of Haven Seven. We withdraw that account and apologise to his family.',
        'A sheet from the brake log, accepted by the inquiry on Monday, records a final descent under hand control. There were two passengers. The electric counter had stopped at the previous trip.',
        'At the request of the lift crews, the two unsigned lines on the rescue roll will stay empty until both passengers have had a chance to come forward.'
      ]:[
        'The Haven lift crews would like to hear from a father and daughter who reached the apron in car four after the power went out. The father tore a sleeve on the way aboard a rescue shuttle.',
        'A copy of the brake log has surfaced. The inquiry will hear the passengers in person if they come forward. Without their account the finding against the attendant stands.',
        'Please leave a message at the arrivals desk. The claims office has no part in collecting names.'
      ]
    });
  }
  if(p.slot==='classic'&&p.chapter>=10&&(p.amberKey==='delivered'||p.amberKey==='mail'))reports.push({
    id:'amber-shift',desk:'Amber Rest · Late edition',place:'Press hall, Forge Vale',title:'Thursday at last',
    body:[p.amberKey==='delivered'?
      'The pilot who took Otto through the survey lights brought back the morning key. Anja’s sister got the door open with a hand from him and an old trick of Niko’s. Lift as you turn.':
      'It took a pair of thread snips and most of the tea break to get the morning key out of the mailbag. Anja’s sister recognised the stitching. Otto still doubles back every fourth stitch.',
      'Jens left Wednesday in the type. We ran six copies for his mother before we changed the date. The lift boy took them up in his new gloves.',
      pressWire()]
  });
  if(p.lanternInquiry?.route==='wire'){
    const {crews,ledger}=p.lanternInquiry;
    const sought=p.wardLaunch?.sent?'A tug offered to take patients from Beckford. Did anyone hear three taps from behind the booms?':
     crews?'A pilot delivered '+(crews===1?'one crew':crews+' crews')+' from the Resolute to the infirmary. Did anyone take patients off the station?':'Did anyone see a boat leave the laboratory pressure lock?';
    reports.push({id:'beckford-enquiry',desk:'Harbour wire',place:'Missing traffic',title:'Who called at Beckford after the last noon report?',
      body:[sought+' Please send the watch time and the berth you used. Leave the passenger list out of your reply.',
        ledger?'The station log is safe. We still need the departures.':'Even an empty boat helps us account for a berth.']});
  }
  if(p.noonCopy?.filed)reports.push({
    id:'last-watch',desk:'Greyhaven Harbour Office',place:'Corrections',title:'Beckford’s last watch ran three seconds short of noon',
    body:['The noon report entered in yesterday’s register was automatic. A hand transmission left Beckford at 11:59:57. The '+surveyNames[p.noonCopy.post].toLowerCase()+' recorded its arrival at '+p.noonCopy.stamp+'.',
      'Els Linn brought in the time on the back of a bus ticket. We have amended the watch book. The ticket is here for collection. There are still two journeys on it.']
  });
  if(fennClaimAvailable()&&p.fennClaim?.decision==='print')reports.push({
    id:'tow',desk:'Red Mesa Commercial',place:'Verdant Reach',title:'Port separates customs clearance from flight clearance',
    body:['The yard at Verdant Reach will add a second box to its release slips after three stranded pilots received bills for their own recovery. Until this week, a single tick could mean either that a ship was free to go or that its engines worked.',
      'Bookkeeper Nell Fenn and independent pilot Elias Rook supplied the totals. The yard is inviting other pilots to bring their carbon copies to the tug office.']
  });
  const finding=p.fennClaim?.inquiry;
  if(finding&&p.fennClaim.decision==='print'&&fennClaimAvailable())reports.push({
    id:'berth-six',desk:'Red Mesa Commercial · Tide tables',place:'Verdant Reach',title:'Correction · Berth six',
    body:['Our shipping column reported that '+finding.tug+' landed without waiting for the berth to clear. We relied on a time supplied by the '+finding.recorder+' approach repeater.',
      'The recorder shows that the tug held outside until 14:08:48. We withdraw the report and apologise to the captain and crew.',
      'Pilots should use the clamp time on the lower half of the new slip. The tug office will exchange old pads at no charge.']
  });
  const launch=schoolBench()?.sent;
  if(launch)reports.push(launch==='roof'?{
    id:'school-roof',desk:'Boiler Court Gazette',place:'Hearth',title:'Friday wash moved to Thursday',
    body:['The tenants of Boiler Court voted last night to clear the roof on Fridays for Class Two. Anyone wanting a wind reading before setting out can ring the school.',
      'The first request came from the laundry downstairs. The answer was delivered through an upstairs window by glider.']
  }:{
    id:'school-sheds',desk:'Hearth Post',place:'Mail sheds',title:'Pilots lend Class Two a locker',
    body:['The early crew has cleared a locker by the weather office for visiting pilots from Boiler Court. The new arrivals have already asked for a lower hook.',
      'Friday’s bag included a letter carried the length of the sheds under a blue wing. The postmaster has agreed to honour the hand drawn stamp.']
  });
  if(secondCopyEligible()&&p.secondCopy?.filed)reports.push({
    id:'green-copy',desk:'Foundry Dock Record',place:'Freight yard',title:'Freight office reopens six hire accounts',
    body:['A crew tally from Sable Passage showed eighteen ordinary cases and nine sealed cases travelling on a single permit. The hire office had counted the second signature as a fresh sailing.',
      'Six more crews have brought their duplicate receipts to the counter. The yard will accept a copy with names covered if both totals and the permit number are legible.']
  });
  if(p.lastOrders?.taught)reports.push(p.lastOrders.ending==='dawn'?{
    id:'glass-band',desk:'Hollow Lantern Growers',place:'Quiet Hollow',title:'Band returns two borrowed jars',
    body:['The remaining four now carry a small painted number on the bottom. Please leave the water at the line.',
     'The apprentices will play on the way in. Bring your own cup for tea.']
  }:{
    id:'glass-watch',desk:'Night watch circular',place:'Quiet Hollow',title:'Four clicks now clear the channel',
    body:['The four clicks after the hour are the opening of a song. Anyone wishing to answer should use their running lights.',
     'Keep the channel open for the full verse. Emergency calls always take precedence.']
  });
  else if(p.lastOrders?.encore)reports.push(p.lastOrders.ending==='dawn'?{
    id:'glass-dawn',desk:'Hollow Lantern Growers',place:'Quiet Hollow',title:'Save your jam jars for the apprentice band',
    body:['Please bring clean glass to the greenhouse before first light. The apprentices need six more jars to try the lower part of the Pell duet.',
     'The bar has asked us to point out that the glasses with the little brass feet are on loan.']
  }:{
    id:'glass-close',desk:'Night watch circular',place:'Quiet Hollow',title:'Last orders extended by one tune',
    body:['Please finish your calls before the hour. The Guild has agreed to leave the public channel free for a duet recovered from two wrecks.',
     'Oren Pell will be at the counter as usual. Anyone inclined to buy him a drink should know he has run out of shelf space for the glasses.']
  });
  return reports.filter(report=>report.chapter===undefined||p.slot==='classic'&&(p.chapter>=report.chapter||report.id==='lonner'&&p.lonnerBulletin||report.id==='hearth-warrant'&&p.havenWarrant)).slice().reverse();
}
function reportNote(report){
  if(report.id==='fourth-lift')return lastCarRecord();
  if(report.id==='pardon'&&typeof p.orderContact==='boolean')return p.orderContact?'Orrel’s private number is in my flight log.':'Orrel left his number with the barman.';
  if(report.id==='beckford-enquiry')return lanternInquiryNote()+(p.beckfordLedger&&!p.lanternInquiry.ledger?' I found the log after we sent this.':'');
  if(report.id==='beckford'&&p.tobinGift){
    let note;
    if(p.lanternInquiry?.delivered)note='Tobin took my slip to Els Venn. Her answer came folded in a weather sheet. “I kept every one. If you want his handwriting, take this one.” '+(p.beckfordLedger?'Same hand as the station log.':'Van Esch signed just below the pressure reading.');
    else if(p.beckfordLedger)note='The station log is aboard my ship. I can give the harbour office the date and time of the last entry.';
    else note=p.tobinReply==='tell'?'I told Tobin the doctor’s name. He set out the third cup for him.':'Tobin let the kettle go cold while he sat with me on the step.';
    if(p.noonCopy)note+=' I found Van Esch’s last handwritten line at the '+surveyNames[p.noonCopy.post].toLowerCase()+'. It came in at '+p.noonCopy.stamp+'. He’d washed all forty cups. Els folded it twice and put it in her coat.';
    if(p.noonCopy?.filed)note+=' Els gave the harbour office the time. She kept the words.';
    if(p.lanternInquiry?.delivered&&p.wardLaunch?.answered)note+=' '+wardLaunchReply();
    if(p.noonCopy?.mail)note+=' '+p.noonCopy.mail.line;
    return note;
  }
  if(report.id==='hearth-warrant'&&p.havenStone)return 'His name was Kez Marr. You have the delivery he brought off the station.';
  if(report.id==='lonner'){
    const lead=ashbyQuestions[p.ashbyQuestion];
    if(lead)return 'On the Hearth service stairs, you asked Lonner, “'+lead.ask+'” His answer was “'+lead.reply+'”';
  }
  if(report.id==='fenn')return fennClaimAvailable()&&(!p.fennClaim||p.fennClaim.sent)?fennRecord():'';
  return report.note||'';
}
function portNewsBody(){
  const reports=availablePortReports(),selected=reports.find(report=>report.id===currentReport)||reports[0];
  currentReport=selected.id;
  const clipped=p.newsClips?.includes(selected.id),note=reportNote(selected);
  const headlines=reports.map(report=>'<button type="button" data-action="readnews:'+report.id+'" aria-pressed="'+(report===selected)+'"><small>'+
    esc(report.desk)+'</small><b>'+esc(report.title)+'</b></button>').join('');
  return '<section class="port-news"><nav aria-label="News headlines">'+headlines+'</nav><article><header><div class="eyebrow">'+esc(selected.desk)+
    '</div><h2>'+esc(selected.title)+'</h2><div class="news-dateline">'+esc(selected.place)+'</div></header>'+
    selected.body.map(paragraph=>'<p>'+esc(paragraph)+'</p>').join('')+(note?'<aside><b>Your flight record</b><p>'+esc(note)+'</p></aside>':'')+
    (selected.id==='fenn'?fennClaimBody():'')+button(clipped?'Filed in pilot log':'File clipping in pilot log','clipnews:'+selected.id,'smallBtn','',clipped)+'</article></section>';
}
function portNewsAction(action,id){
  if(mode!=='station'||lastPortTab!=='news')return;
  const report=availablePortReports().find(item=>item.id===id);
  if(!report)return;
  currentReport=id;
  if(action==='clipnews'){
    p.newsClips??=[];
    if(!p.newsClips.includes(id)){p.newsClips.push(id);log('Press clipping · '+report.desk+' · '+report.title);save()}
  }
  stationPage('news');
}

function clippingArchive(){
  const clipped=availablePortReports().filter(report=>p.newsClips?.includes(report.id));
  if(!clipped.length)return '';
  return '<section class="section"><h2>Press clippings</h2>'+clipped.map(report=>
    '<details class="card"><summary>'+esc(report.title)+'</summary><div class="eyebrow">'+esc(report.desk+' · '+report.place)+'</div>'+
      report.body.map(text=>'<p>'+esc(text)+'</p>').join('')+'</details>').join('')+'</section>';
}
