'use strict';

// The roll call is from the outward flight. The recorder never establishes
// what happened inside the cloud. Lena decides when to share the names.
const kestrelChecks=[
 {call:'Lead',name:'Suvi Pell',beats:[[0,1],[2,1],[7,1]],rhythm:'Two quick, a pause, one more',
  note:'Suvi would knock twice, give me time to hide my boots, then knock again. She’d taught me how to get the polish off the sheets.'},
 {call:'Two',name:'Gita Moss',beats:[[0,4],[6,1]],rhythm:'One long, one short',
  note:'Gita had a stiff thumb. She held the key down with the heel of her hand and tapped it once with her little finger.'},
 {call:'Three',name:'Orin Dey',beats:[[0,1],[2,1],[4,1],[6,1]],rhythm:'Four even taps',
  note:'Orin always counted us in. One for each of us, same space between. He could do that on a tin cup and make you want to dance.'}
];
function kestrelDesk(){
 if(p.slot!=='classic'||!p.homewardRecorded||p.chapter<1)return;
 const s=p.kestrelTable;
 if(!s)return p.chapter===1?'Pittsburgh':null;
 if(!s.matched)return 'Newark Station';
 if(!s.delivery)return 'Manhattan';
 if(!s.read&&(p.concordClearance||p.chapter>=2))return 'Pittsburgh';
}
function kestrelOutcome(){
 return p.kestrelTable.delivery==='table'?
  'Rook, you should have seen what they sent back. Four cups on a tray, each with a little paper lid. Suvi’s brother walked it all the way up from the kitchen without spilling a drop. He took the chair next to mine. We sat there till the tea was cold.':
  'I opened one envelope a night. On the third night I got as far as Orin’s count and heard the last beat come from the other side of the curtain. The nurse had been practising. I’ve taught her the rest.';
}
function kestrelAddress(port){
 return DisplayNames.text(port)+' · bar';
}
function kestrelHere(){
 const port=kestrelDesk();
 return !!port&&p.system===homeSys&&p.port===port;
}
function kestrelSlip(i){
 const s=p.kestrelTable,track=kestrelChecks[i],chosen=kestrelChecks[s.labels[i]];
 const marks=track.beats.map(([start,duration])=>'<i style="left:'+start*10+'%;width:'+duration*10+'%"></i>').join('');
 return '<div class="key-track"><b>Kestrel '+track.call+'</b><span class="key-trace" aria-hidden="true">'+marks+'</span>'+
  '<small>'+track.rhythm+'</small>'+button('Play '+track.call,'kestrel:play'+i,'smallBtn')+
  button(chosen?chosen.name:'Assign name','kestrel:label'+i,'act','Cycle the name for Kestrel '+track.call)+'</div>';
}
function kestrelBody(tab){
 const s=p.kestrelTable,desk=kestrelDesk();
 const card=(title,body)=>'<article class="leftcard section kestrel-mail"><span class="eyebrow">Kestrel Four · Personal mail</span><h2>'+title+'</h2>'+body+'</article>';
 if(tab==='bar'&&p.slot==='classic'&&s?.delivery&&!s.read&&p.port==='Manhattan'&&p.system===homeSys){
  const line=s.delivery==='table'?'The counterman pushes two little tables together. “I’ll put the kettle on.”':'The counterman wraps the sleeves in a clean tea towel. “I’ll take these up on my break.”';
  return card('The fourth cup','<p>'+esc(line)+'</p><p class="dim">Look for a reply at Foundry after the Ashby assignment.</p>');
 }
 if(!desk)return '';
 if(!kestrelHere()){
  if(!s||s.delivery||tab!=='bar'||p.port!==s.lastPort||p.system!==homeSys)return '';
  return card(kestrelAddress(desk),'<p>'+(s.matched?'The clerk stamps the three sleeves. “I left the bottom line blank. Nobody heard them go down.”':'Ward signed the recorder in at Waystation Nine. Ask for the outward check.')+'</p>'+
   (p.mission?'':button('Plot '+DisplayNames.text(desk),'kestrel:plot','act'))+button('Pilot log','log','smallBtn'));
 }
 const title=!s?'The fourth cup':!s.matched?'The outward check':!s.delivery?'Three sleeves':'A note in Lena’s hand';
 if(tab==='concourse')return card(title,button('Read at the bar','dock:bar','act'));
 if(!s)return card(title,
  '<p>Rook, Kade asked me for three names. I gave her the list. Then she asked what I wanted her to tell their people and I couldn’t think of a single thing.</p>'+
  '<p>Before we went out we did a key check. I’d like them to hear that. Ward took the recorder to Waystation Nine. Will you get me a copy of the first minute? I can tell you who’s who with my eyes shut.</p>'+
  '<p>Keep the bit at the end where I drop my cup. They’ll know it’s us.</p>'+button('Take Lena’s notes','kestrel:take','act'));
 if(!s.matched)return card(title,
  '<p>“The calls are on the strips. Your friend put the names on a napkin. Match them up and I can cut you three copies.”</p>'+
  '<details class="kestrel-notes"><summary>Read Lena’s napkin</summary>'+kestrelNapkin()+'</details>'+
  '<p class="dim">Play a strip or read its marks. Press each name to cycle through the crew.</p>'+
  kestrelChecks.map((_,i)=>kestrelSlip(i)).join('')+
  (s.error?'<p role="status">'+esc(s.error)+'</p>':'')+button('Check the sleeves','kestrel:check','act'));
 if(!s.delivery)return card(title,
  '<p>The counterman plays the tail of the reel. A cup clatters on a deck plate. A woman laughs. Three people try to talk at once.</p>'+
  '<p>“Lena called twice. First she asked me to set a table for the families. Then she asked if I could bring the sleeves up to the ward and let her do it. I can manage either. You heard her out there. What do you think?”</p>'+
  '<div class="actions">'+button('Set the table for the families','kestrel:table','act')+
  button('Let Lena deliver them herself','kestrel:ward','act')+'</div>');
 return card(title,'<p>'+esc(kestrelOutcome())+'</p>'+button('Keep her note','kestrel:keep','act'));
}
function kestrelNapkin(){
 return [1,2,0].map(i=>'<p>'+esc(kestrelChecks[i].note)+'</p>').join('');
}
function cancelKestrelCourse(){
 const s=p.kestrelTable;
 if(!s?.departureTarget)return;
 if(p.launchTarget===s.departureTarget)delete p.launchTarget;
 delete s.departureTarget;
}
function cancelMailCourses(){
 delete p.refitCourse;
 if(p.valeCourse){
  if(p.launchTarget===p.valeCourse)delete p.launchTarget;
  if(routeEnd==='New York')routeEnd=null;
  delete p.valeCourse;
 }
 cancelPostcardCourse();
 cancelFennCourse();
 cancelKestrelCourse();
 cancelSecondCopyCourse();
}
function kestrelAction(key){
 if(mode!=='station'||lastPortTab!=='bar'||p.system!==homeSys)return;
 const s=p.kestrelTable,desk=kestrelDesk();
 if(!desk)return;
 if(key==='plot'&&s&&!s.delivery&&!p.mission&&s.lastPort===p.port&&desk!==p.port){
  const port=laneRoutePort(desk);
  if(!port||!chartContactVisible(port))return;
  cancelMailCourses();s.departureTarget=port.name;
  routeEnd=null;p.launchTarget=port.name;focusId=port.id;save();notify('Course plotted · '+kestrelAddress(desk));return;
 }
 if(!kestrelHere())return;
 if(!s&&key==='take'){
  p.kestrelTable={labels:[null,null,null],lastPort:p.port};
  log('Kestrel Four · Collect the outward check at Waystation Nine.');
 }else if(s&&!s.matched){
  if(/^play[012]$/.test(key)){
   const i=Number(key.at(-1));
   sound('key-check',{kind:key,beats:kestrelChecks[i].beats,pan:0});
   const traces=ui.querySelectorAll?.('.key-trace')||[];
   for(const trace of traces)for(const previous of trace.getAnimations?.()||[])previous.cancel();
   traces[i]?.animate?.([{backgroundPosition:'110% 0'},{backgroundPosition:'-10% 0'}],{duration:1200});
   return;
  }
  if(/^label[012]$/.test(key)){
   const i=Number(key.at(-1));
   s.labels[i]=((s.labels[i]??1)+1)%3;delete s.error;
   const button=ui.querySelector?.('[data-action="kestrel:'+key+'"]');
   if(button){
    button.textContent=kestrelChecks[s.labels[i]].name;
    ui.querySelector('.kestrel-mail [role="status"]')?.remove();
    save();return;
   }
  }else if(key==='check'){
   if(s.labels.some(x=>x==null))s.error='There’s a blank sleeve. Give each pilot a name.';
   else if(new Set(s.labels).size<3)s.error='That puts one pilot in two ships. Check the sleeves again.';
   else if(s.labels.some((x,i)=>x!==i))s.error=s.labels[1]!==1?
    'Who had trouble letting go of the key?':'Try counting the beats. Which pilot made one for every ship?';
   else{
    s.matched=true;delete s.error;s.lastPort=p.port;
    log('Kestrel · Three copies for the Hearth arrivals bar. The crew are still missing.');
   }
  }else return;
 }else if(s?.matched&&!s.delivery&&['table','ward'].includes(key)){
  s.delivery=key;
  log(key==='table'?'I had the counterman set a table for the Kestrel families.':'I put the sleeves in Lena’s hands.');
 }else if(s?.delivery&&key==='keep')s.read=true;
 else return;
 save();stationPage('bar');
}
function kestrelLog(){
 const s=p.kestrelTable;
 if(!s)return '';
 const desk=kestrelDesk();
 const line=s.delivery?(s.delivery==='table'?'I asked for a table at Hearth.':'I left the sleeves for Lena.'):'I promised Lena a copy of their first minute out.';
 const crew=s.matched?kestrelChecks.map(e=>'<p>Kestrel '+e.call+' · '+e.name+' · missing</p>').join(''):'';
 return '<details class="section"><summary>Kestrel Four · The fourth cup</summary><p>'+line+'</p>'+crew+
  (desk?'<p>Next stop · '+esc(kestrelAddress(desk))+'</p>':s.read?'':'<p>Check at Foundry after the Ashby assignment.</p>')+
  '<details><summary>Lena’s napkin</summary>'+kestrelNapkin()+'</details>'+
  (s.read?'<p>'+esc(kestrelOutcome())+'</p>':'')+'</details>';
}
