'use strict';

// A personal request, independent of the paid contract slot. The drawings
// reveal bearings, never the wreck, its fittings or its entry in the log.
const lampWrecks={escort:'Kite String',tender:'Seventh Bell'};
const lampPorts={Kyushu:'Azure Coast','Tsushima Depot':'Willow Landing'};
const lampArchiveFee=6400;
function lampPilot(){
 return p.system==='Kyushu'&&p.azureSurvey&&(p.slot==='free'||p.slot==='classic'&&(p.tideBook||p.chapter>=8));
}
function lampHull(key){
 return world.find(e=>e.kind==='wreck'&&e.outerWreck&&!e.dead&&e.name===lampWrecks[key]);
}
function lampDesk(){
 if(!lampPilot()||!lampPorts[p.port]||residentVisit()?.selected)return false;
 if(p.thirdLamp)return true;
 return !p.mission&&!!lampHull('escort')&&!!lampHull('tender');
}
function lampMissing(){
 return Object.keys(lampWrecks).filter(k=>!p.thirdLamp[k]);
}
function lampScanKey(e){
 if(!e?.outerWreck||!p.thirdLamp||!lampPilot())return;
 return lampMissing().find(k=>lampWrecks[k]===e.name&&lampHull(k)===e);
}
function lampRange(e){return Math.min(discoveryRange(e),650)}
function copyLampTrace(e){
 const key=lampScanKey(e);if(!key)return false;
 if(dist(flight.pos,e.pos)>lampRange(e)){
  notify('Watch recorder · approach within 650 m and scan again');return true;
 }
 rememberLocation(e);observeContact(e,'Watch recorder');
 p.thirdLamp[key]=true;
 sound('scan');log(lampNotes());save();
 const next=lampMissing()[0];
 notify((key==='escort'?'Lamp plate':'Watch trace')+' copied · Controls › Nav › '+(next?lampWrecks[next]:'Willow Landing'),6500);
 return true;
}
function lampRoute(){
 if(!p.thirdLamp||p.thirdLamp.ending||!lampPilot())return [];
 return lampMissing().length?lampMissing():['willow','capital'];
}
function lampNav(){
 return lampRoute().map(k=>button(k==='willow'?'Willow Landing · Bar':k==='capital'?'Azure Coast · Bar':lampWrecks[k]+' · Scan',
  'lamplog:'+k,'receiver-open')).join('');
}
function lampNotes(){
 const s=p.thirdLamp;if(!s)return '';
 if(s.ending)return s.ending==='names'?
  'I filed two names with the Willow archive. Ise rang for Grebe until the bell battery gave out. Tam turned the freighter back for her.':
  'Neri has the five notes of Grebe’s call. They ring it before the school run now. The children know which bit to sing twice.';
 const proof=(s.escort?'Kite String · Grebe was the third freighter. ':'')+(s.tender?'Seventh Bell · I copied the last strokes of Ise’s hammer. ':'');
 return proof+(lampMissing().length?
  'Neri needs the last call from the Azure Coast convoy. In Controls → Nav plot '+lampMissing().map(k=>lampWrecks[k]).join(' and ')+'. Scan each wreck within 650 m.':
  'Both records are aboard. At the bar on Willow Landing or Azure Coast fit the two strips together and set the five signal keys.');
}
function lampLog(){
 return p.thirdLamp?'<section class="section"><h2>The third lamp</h2><p>'+esc(lampNotes())+'</p></section>':'';
}
function lampBody(){
 if(!lampDesk())return '';
 const s=p.thirdLamp;
 const panel=body=>'<article class="section leftcard lamp-office"><span class="eyebrow">Willow Landing · Watch archive</span>'+
  '<h2>The third lamp</h2>'+body+'</article>';
 if(!s)return panel('<p><b>Neri · Ferry office</b> “Before we put benches in her, the school boat was a little freighter called Grebe. Mum used to say she could pick out our bow lamp in a whole line of them.”</p>'+
  '<p>“She had the watch aboard Seventh Bell the night we lost the convoy. The inquiry said she never answered. I was six. I remember the bell.”</p>'+
  '<p>Recover the escort’s lamp plate and the tender’s last signal. You can keep your other work. The archive pays '+num(lampArchiveFee)+' cr for a complete record.</p>'+
  button('Take Neri’s two bearings','lamplog:take','act primary'));
 if(s.ending)return panel('<p>'+lampReply(s.ending)+'</p>'+
  button('Examine the casting proof','lamplog:proof','act primary'));
 if(lampMissing().length)return panel('<p>'+lampNotes()+'</p><p>Kite String · Lotus veil · escort</p>'+
  '<p>Seventh Bell · Western ferry drift · watch tender</p>');
 return panel(lampRegister(s));
}
function lampReply(choice){
 return choice==='names'?'Neri · “The engraver rang up asking whether Tam took a full stop. It was the first time anyone asked me how to spell Dad’s name.”':
  'Neri · “The little ones keep ringing it back. You have to get all the way to the engine room for a bit of peace.”';
}
function lampAction(key){
 if(key==='play'&&page==='notebook'&&p.thirdLamp?.ending&&counter.view?.key?.startsWith(lampProofId+'-')){
  lampPlayback(p.thirdLamp);return;
 }
 if(mode==='flight'){
  if(flight.consolePage!=='Nav'||!lampRoute().includes(key)||warp||transit)return;
  const berth=key==='willow'||key==='capital';
  const e=berth?laneRoutePort(key==='willow'?'Tsushima Depot':'Kyushu'):lampHull(key);
  if(!e||!chartContactVisible(e)||berth&&!canRouteToBerth(e)){notify('Check local clearance and the contact chart.');return}
  setConsolePage('close');focusId=e.id;plotLocalCourse(e,berth);return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||!lampDesk())return;
 const s=p.thirdLamp;
 if(key==='proof'&&s?.ending){
  notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact',lampProofId]);openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});return;
 }
 if(key==='play'&&s&&!lampMissing().length&&!s.open){lampPlayback(s);return}
 if(!s){
  if(key!=='take')return;
  for(const k of Object.keys(lampWrecks))rememberLocation(lampHull(k),'Ferry archive',true);
  p.thirdLamp={code:lampCall(),keys:'.....'};
  log(lampNotes());
 }else if(!lampMissing().length&&!s.ending){
  if(!lampOperate(s,key))return;
 }else return;
 save();refreshStation();
}

// Five marks on one carriage. The two surviving strips share the centre
// mark. Keep the assigned call on the pilot when they change ships.
function lampCall(){
 const calls=['.-..-','-..-.','.--..','-.-..','..--.','--..-','.-.--','-.--.'];
 return calls[Math.floor(seeded('Grebe/'+p.hullRegistry)()*calls.length)];
}
function lampRegister(s){
 const names=['short','long'];
 function trace(title,marks){
  return '<div class="lamp-tape"><span>'+title+'</span>'+[...marks].map(m=>m==='?'?
   '<i aria-label="Gap">×</i>':'<b class="'+(m==='-'?'long':'short')+'">'+(m==='-'?'Long':'Short')+'</b>').join('')+'</div>';
 }
 const third=s.code.slice(0,3)+'??',last='??'+s.code.slice(2);
 const keys=[...s.keys].map((v,i)=>'<button type="button" data-action="lamplog:key'+i+'" aria-pressed="'+(v==='-')+
  '" aria-label="Mark '+(i+1)+' long"><i></i><span>'+names[Number(v==='-')]+'</span></button>').join('');
 const plate='<section class="lamp-instrument" aria-label="Watch bell contacts">'+
  '<div class="lamp-fascia"><b>GREBE</b><span>Willow · No. 03</span></div>'+
  trace('Escort',third)+trace('Tender',last)+
  '<div class="lamp-rockers">'+keys+'</div></section>';
 if(s.open)return '<p><b>Watch log · Ise</b> “Grebe answered on the third pass. Tam got all nine of us off. He’s down below with the children trying to make a bed out of flour sacks.”</p>'+
  '<p><b>Neri</b> “I remember those sacks. We woke up white as ghosts. I never knew Dad had turned back for her.”</p>'+
  '<p>Willow will pay '+num(lampArchiveFee)+' cr to preserve the recording. Neri has enough brass for a memorial plate or a new bell on the school boat.</p>'+
  '<div class="actions">'+button('Cut their names into the plate','lamplog:names','act primary')+
  button('Cast a bell for the children','lamplog:bell','act')+'</div>';
 return '<p>Kite String logged Grebe’s lamp under the third switch. Seventh Bell caught the tail of that same call. Each × is a gap. Use the other strip to fill it.</p>'+
  plate+'<p role="status">'+(s.miss==='escort'?'The first three marks don’t match the escort plate.':
   s.miss==='tender'?'The first three fit. Check the last two on the tender strip.':
   'Tap each switch to set a short or long mark. Then try the archive lock.')+'</p>'+
  '<div class="actions">'+button('Play setting','lamplog:play','act')+
  button('Try archive lock','lamplog:unlock','act primary')+'</div>';
}
function lampOperate(s,key){
 if(s.open){
  if(!['names','bell'].includes(key))return false;
  s.ending=key;p.credits+=lampArchiveFee;fileLampProof();
  log('The third lamp · '+num(lampArchiveFee)+' cr · '+lampNotes());pilotRank();sound('reward');return true;
 }
 if(/^key[0-4]$/.test(key)){
  const i=Number(key[3]),mark=s.keys[i]==='-'?'.':'-';
  s.keys=s.keys.slice(0,i)+mark+s.keys.slice(i+1);delete s.miss;
  sound('watch-key',{long:mark==='-',pan:(i-2)*.25});return true;
 }
 if(key!=='unlock')return false;
 if(s.keys===s.code){s.open=true;delete s.miss;sound('scan')}
 else {s.miss=s.keys.slice(0,3)===s.code.slice(0,3)?'tender':'escort';sound('select')}
 return true;
}
function lampPlayback(s){
 const row=$('.lamp-rockers');if(!row||row.dataset.running)return;
 row.dataset.running='yes';
 const buttons=[...row.querySelectorAll('button')];
 const play=i=>{
  if(!row.isConnected)return;
  if(i===buttons.length){delete row.dataset.running;return}
  const long=s.keys[i]==='-',b=buttons[i];
  if(page==='notebook'&&counter.view?.hammer){
   counter.view.hammer.strike=performance.now();counter.view.hammer.damping=long?5:16;
  }
  b.classList.add('lit');sound('watch-key',{long,pan:(i-2)*.25});
  setTimeout(()=>b.classList.remove('lit'),long?510:175);
  setTimeout(()=>play(i+1),670);
 };
 play(0);
}

const lampProofId='grebe-foundry';
function fileLampProof(){
 const ending=p.thirdLamp?.ending;
 if(ending==='names'||ending==='bell')recordObservation('artifact',lampProofId,
  ending==='bell'?'Grebe’s school bell':'Grebe’s memorial plate','Willow Landing · casting proof',{},'Kyushu');
}
function lampProof(s){
 return '<section class="lamp-proof">'+button('Play Grebe’s call','lamplog:play','smallBtn')+
  '<div class="lamp-rockers" aria-label="Recovered watch call">'+[...s.code].map(k=>
   '<button type="button" disabled><span>'+(k==='-'?'Long':'Short')+'</span></button>').join('')+'</div></section>';
}
function lampSwing(hammer,now){
 const dt=(now-hammer.strike)*.001;
 return dt>=0&&dt<1.5?.49*Math.cos(dt*22)*Math.exp(-dt*hammer.damping):0;
}
function lampProofModel(r){
 const s=p.thirdLamp,plate=s.ending==='names',key=lampProofId+'-'+s.ending+'-'+s.code;
 const view={key,mesh:Landmarks.lampCast(s.ending,s.code),mode:35,desk:true,depthTest:true,fitOrbit:true,fov:.42};
 if(!plate){
  const hammer=view.hammer={},part=(emit,angle)=>emit(lampProofId+'-clapper',Landmarks.lampHammer(),[0,.61,0],1,V.basis(0,0,angle),35);
  // Include the moving part in the orbit fit. Use the same pin for
  // the bounds and the actual swing, even when viewed from below.
  view.inspectionParts=emit=>{for(const angle of [0,.245,.49])part(emit,angle)};
  view.extra=()=>part((...args)=>r.mesh(...args),lampSwing(hammer,performance.now()));
 }
 return view;
}

// The foundry uses the same five raised marks on either casting.
function buildLampCast({mesh,box,tube,join,cap,shade,grow},ending,code){
 const m=mesh(),rand=grow(23318);
 const brass='#be8c49',polish='#eabd72',oxide='#544129',black='#271f18',enamel='#284644';
 const tau=2*Math.PI;
 function rod(a,b,r,c,n=8){tube(m,a,b,r,r,c,n)}
 function turned(profile,steps){
  const rings=profile.map(([r,y])=>Array.from({length:steps},(_,i)=>[r*Math.sin(tau*i/steps),y,r*Math.cos(tau*i/steps)]));
  // Walk up the outside and down the bore. Smooth around the axis,
  // leaving a crisp change of normal at each tool cut.
  for(let j=0;j<profile.length-1;j++){
   const [r,y,c]=profile[j],[r2,y2]=profile[j+1],len=Math.hypot(r2-r,y2-y);
   const normals=rings[j].map((_,i)=>[(y2-y)*Math.sin(tau*i/steps)/len,(r-r2)/len,(y2-y)*Math.cos(tau*i/steps)/len]);
   for(let i=0;i<steps;i++){
    const k=(i+1)%steps,paint=shade(c,.945+.085*rand());
    for(const [row,col] of [[j,i],[j,k],[j+1,k],[j,i],[j+1,k],[j+1,i]]){
     m.p.push(...rings[row][col]);m.n.push(...normals[col]);m.c.push(...paint);m.e.push(0);
    }
   }
  }
 }
 if(ending==='hammer'){
  turned([[.001,-1.64,brass],[.058,-1.621,oxide],[.079,-1.575,brass],[.061,-1.54,brass],
   [.039,-1.49,oxide],[.04,-1.29,polish],[.094,-1.267,brass],[.144,-1.218,brass],[.169,-1.153,polish],
   [.166,-1.09,brass],[.132,-1.025,oxide],[.071,-.987,brass],[.042,-.97,black],[.042,-.10,oxide],
   [.078,-.046,brass],[.079,.04,brass],[.039,.085,black],[.001,.09,black]],32);
  return m;
 }
 const glyphs={
  I:['0060','3039','0969'],S:['60100103146465685909'],E:['60000969','0464'],
  T:['0060','3039'],A:['09205069','1555'],M:['0900356069'],
  G:['601001081959686545'],R:['09005061635404','3469'],B:['09005061635404','5465685909']
 };
 // Each letter is a set of round-ended foundry strokes. The positive Z
 // face reads from positive to negative X in the notebook camera.
 function relief(word,u,point,ink){
  for(let i=0;i<word.length;i++){
   const coord=(x,y)=>point(((i-(word.length-1)/2)*8+x-3)*u,(4.5-y)*u);
   for(const path of glyphs[word[i]]){
    for(let j=2;j<path.length;j+=2)rod(coord(+path[j-2],+path[j-1]),coord(+path[j],+path[j+1]),.61*u,ink);
   }
  }
 }
 if(ending==='names'){
  function bevel(x,y,z,d){
   return [[-x+d,y,z],[x-d,y,z],[x,y-d,z],[x,-y+d,z],[x-d,-y,z],[-x+d,-y,z],[-x,-y+d,z],[-x,y-d,z]];
  }
  const profiles=[[1.6,.89,-.115,oxide],[1.64,.93,-.083,brass],[1.64,.93,.057,polish],
   [1.598,.89,.102,brass],[1.56,.852,.104,oxide],[1.548,.84,.094,brass],
   [1.52,.812,.111,polish],[1.5,.792,.113,oxide],[1.465,.757,.072,enamel]];
  const rings=profiles.map(([x,y,z])=>bevel(x,y,z,.14));
  for(let i=1;i<rings.length;i++)join(m,rings[i-1],rings[i],profiles[i-1][3]);
  cap(m,rings[0],oxide,0,[0,0,0]);cap(m,rings.at(-1),enamel,0,[0,0,0]);
  for(const x of [-1.332,1.332])for(const y of [-.612,.612]){
   tube(m,[x,y,.071],[x,y,.10],.079,.069,oxide,24);
   tube(m,[x,y,.1],[x,y,.129],.062,.054,polish,18);
   const a=rand()*Math.PI,dx=.041*Math.cos(a),dy=.041*Math.sin(a);
   rod([x-dx,y-dy,.13],[x+dx,y+dy,.13],.009,black);
  }
  relief('GREBE',.023,(x,y)=>[-x,y+.49,.079],polish);
  for(const [name,dx] of [['ISE',.69],['TAM',-.69]]){
   relief(name,.045,(x,y)=>[dx-x,y-.014,.085],brass);
   relief(name,.042,(x,y)=>[dx-x,y,.103],polish);
  }
  tube(m,[0,0,.073],[0,0,.096],.08,.059,oxide,4);
  tube(m,[0,0,.096],[0,0,.11],.058,.041,polish,4);
  for(const y of [-.315,.286])rod([-1.19,y,.076],[1.19,y,.076],.012,brass);
  for(let i=0;i<5;i++){
   const x=(2-i)*.40,d=code[i]==='-'?.144:.038;
   rod([x-d,-.528,.085],[x+d,-.528,.085],.042,polish,16);
  }
  for(const side of [-1,1])for(let j=0;j<7;j++){
   const x=side*(.62+.083*j),h=.035+.083*Math.sin(j/6*Math.PI);
   rod([x,.49-h,.078],[x,.49+h,.078],.011,shade(polish,.96-.06*j));
  }
  // Reinforcing webs, locating bosses and a serial on the back.
  for(const y of [-.61,.61]){
   box(m,[0,y,-.145],[2.58,.064,.086],brass);
   for(const x of [-1.33,1.33])tube(m,[x,y,-.11],[x,y,-.229],.123,.081,oxide,12);
  }
  for(let i=0;i<17;i++)box(m,[(i-8)*.05,0,-.119],[.026,.12+.18*rand(),.016],oxide);
  return m;
 }
 turned([[.917,-.802,oxide],[.985,-.81,brass],[1.008,-.795,polish],[1.009,-.758,brass],[.993,-.734,oxide],
  [.965,-.722,brass],[.959,-.695,polish],[.967,-.677,brass],[.96,-.65,oxide],[.942,-.642,brass],
  [.899,-.554,brass],[.841,-.469,brass],[.792,-.36,brass],[.754,-.265,brass],[.719,-.16,brass],
  [.687,-.041,oxide],[.694,-.028,polish],[.686,.005,brass],[.67,.015,brass],[.615,.435,oxide],
  [.627,.447,polish],[.628,.468,brass],[.61,.49,oxide],[.606,.536,brass],[.617,.546,polish],[.606,.575,brass],
  [.561,.661,brass],[.493,.72,brass],[.37,.758,brass],[.234,.78,oxide],[.234,.815,polish],[.21,.836,brass],
  [.001,.836,oxide],[.001,.7,oxide],[.27,.694,black],[.41,.655,oxide],[.493,.601,oxide],[.536,.5,oxide],
  [.594,.016,oxide],[.639,-.175,oxide],[.709,-.383,oxide],[.76,-.494,oxide],[.845,-.666,brass],[.917,-.802,oxide]],112);
 const arc=(x,y,extra=0)=>{
  const r=.672-.131*y+extra,a=x/.65;
  return [-r*Math.sin(a),y,r*Math.cos(a)];
 };
 relief('GREBE',.034,(x,y)=>arc(x,y+.23,.003),oxide);
 relief('GREBE',.034,(x,y)=>arc(x,y+.23,.014),polish);
 for(let i=0;i<5;i++){
  const angle=(i-2)*.365,d=code[i]==='-'?.103:.028;
  const mark=a=>[-.799*Math.sin(a),-.36,.799*Math.cos(a)];
  rod(mark(angle-d),mark(angle+d),.029,polish,12);
 }
 for(let i=0;i<40;i++){
  const a=tau*i/40;
  rod([.60*Math.sin(a),.515,.60*Math.cos(a)],[.62*Math.sin(a),.515,.62*Math.cos(a)],.013,polish);
 }
 for(const z of [-.045,.045])for(let j=0;j<24;j++){
  const pt=a=>[.181*Math.cos(a),.813+.228*Math.sin(a),z];
  rod(pt(j*Math.PI/24),pt((j+1)*Math.PI/24),.057,brass,12);
 }
 rod([0,.94,-.18],[0,.94,.18],.059,oxide,20);
 rod([0,.94,-.197],[0,.94,-.17],.09,brass,12);
 rod([0,.94,.17],[0,.94,.197],.09,polish,12);
 rod([0,.605,-.12],[0,.605,.12],.048,oxide,20);
 for(const z of [-.09,.09])rod([0,.61,z],[0,.735,z],.039,brass);
 return m;
}
