'use strict';

// The coat check at Ivory Anchor. Public counters and the two guest seats
// operate independently of Maud's request and of any signed assignment.
const ivoryRoom=(()=>{
 const cutters='Lane Hackers',crew='Liberty Rogues',union='Hogosha',shift=[1.232525,2.309614];
 const people=[
  {id:'maud',name:'Maud Oller',role:'Cloakroom keeper',faction:cutters,rumors:[['ivoryHem',0]],
   intro:'Hang your coat on the hook with the blue string. I can get that one down without fetching the steps.',
   returning:'I’ve been keeping the low hook free for you.'},
  {id:'fio',name:'Fio Wren',role:'Meter reader',faction:cutters,misn:shift,rumors:[['ivoryLift',0],['ivoryMeter',1]],
   intro:'I know everybody here by the little things they leave on. You’re the first person I’ve met who switches off a kettle at the wall.',
   returning:'I owe you for half a unit. My mistake.',
   refusal:['Accounts says I can’t speak to you.','Still on the sheet. Sorry.'],
   missionReplies:{active:'I’ve got the meter on hold until you get back.',success:'I can take my boots off. I was beginning to think I’d have to go after you.',failure:'I know. I saw the lights go out.'}},
  {id:'dari',name:'Dari Venn',role:'Freight checker',faction:crew,rumors:[['ivoryCoat',0]],bribes:[cutters,crew],
   intro:'Mind the chalk. I’ve done three holds today and I’m still wearing half the tally.',
   returning:'You’re early. Come and help me count.',
   refusal:['You’d better see the public clerk.','Keep clear of my freight, please.'],
   bribeLines:{[cutters]:'I taught the shift clerk to read a manifest. She’ll take my word for you.',[crew]:'I can send a letter up the shaft at Sable. The first reader there is my son.'},
   receipts:{[cutters]:'She put your name down in ink.',[crew]:'I signed it Mum. He’ll open that one.'}},
  {id:'nicob',name:'Nico Bell',role:'Laundry driver',faction:union,rumors:[['ivorySteam',0]],
   intro:'I’m allowed to carry six tons of linen. Still have to buy a seat for my dog.',
   returning:'He remembers your boots. Give him a minute.',
   refusal:['I’ve lost enough clients. Try the office.','Please leave the dog out of it.'],
   knowledge:[['ivorySable',650,0]],reportLines:{ivorySable:'Yesterday’s buying prices at Sable Anchor. I marked the approach sector on the back.'}}
 ];
 return {port:'Leiden Base',key:'regionalBar',people,byId:new Map(people.map(q=>[q.id,q])),
  density:3,weights:[[cutters,5],[crew,3],[union,2]],publicBroker:true,publicRound:true,publicRumor:true,
  liveBar:anchorBarBody,aside:ivoryAside,
  seats:{counter:[0,0,1,0],bench:[1,0,0,1],hatch:[2,0,-1,0]},
  seatNames:{counter:'Coat hooks',bench:'Boot bench',hatch:'Laundry chute'},
  reports:{ivorySable:['Galileo','Padua Base']},
  lines:{
   ivoryHem:'My father sewed his address inside every coat he owned. Six years after he died I got one back with a whole pay packet in the lining.',
   ivoryLift:'The little lift by the freight collar has a handle on the outside. Whoever lets you in has to wait for you to come back.',
   ivoryMeter:'There are six flats on the ground floor and one meter between them. It’s been turning backwards since they fitted the new lift.',
   ivoryCoat:'My boy at Sable still sends his coats here to be let out. Keeps me up to date with how well he’s eating.',
   ivorySteam:'The laundry used to blow steam into the shaft at eight. People complained when we fixed it. It was how they knew to get up.'
  }};
})();

function ivoryOpen(){
 return p.system==='Galileo'&&surveyPilotEligible()&&!!p.lensDockLayout;
}
function ivoryNote(){
 const s=p.ivoryPrint;
 if(!s)return 'Maud wants two views of the homes on either side of the freight shaft. She offers 900 cr for the pair.';
 if(s.ending==='file')return 'The housing office has both photographs. The six front rooms are on the residential circuit again.';
 if(s.ending==='shade')return 'Maud kept the photographs. Both end flats now draw their blinds when the yard lights come on.';
 if(s.views.length===2)return 'Return to Maud Oller at the Ivory Anchor bar in Lens Reach. Decide who gets the two photographs.';
 const side=s.views.length?'east':'west';
 return 'Lens Reach · Fly to the '+side+' camera mark at Ivory Anchor. Select it here in flight or use Objective (N) when off duty. Go To (F2), then Scan (O) within 120 m at less than 35 m/s. The camera faces the houses for you.';
}
function ivoryPrints(){
 const s=p.ivoryPrint;
 if(!s?.views.length)return '';
 return s.views.map((v,i)=>'<p class="small">'+(i?'East':'West')+' terrace · '+
  v.lamps.map((on,j)=>'Flat '+(1+j+i*3)+' '+(on?'lit':'dark')).join(' · ')+'</p>').join('');
}
function ivoryLog(){
 const s=p.ivoryPrint;
 if(!s||s.ending)return '';
 const goal=!p.port&&ivoryDestination();
 return '<article class="card"><h3>Six windows</h3>'+ivoryPrints()+'<p>'+esc(controlText(ivoryNote()))+'</p>'+
  (goal?button('Select '+(goal.ivoryCamera?goal.name:'Ivory Anchor'),'ivory:select','act'):'')+'</article>';
}
function ivoryAside(person){
 const s=p.ivoryPrint;
 if(!ivoryOpen())return '';
 if(person.id!=='maud'){
  if(!s||!quietCanTalk(person))return '';
  if(person.id==='fio')return '<p>“'+(s.ending==='file'?'Look. Six new account numbers. Maud’s downstairs framing the bill.':
    s.ending==='shade'?'They’ve pooled their wages for a private line. I read it once a month and leave the total under the door.':
    'You can tell the office which flats are occupied, but they’ll ask for the names on the leases. Two of those families came here under other names.')+'”</p>';
  if(person.id==='dari')return '<p>“My boy was born in the room at the far end. I still know which window to look for.”</p>';
  return '';
 }
 let story='',actions='';
 if(!s){
  story='“The power office has us down as cold storage. They’re cutting the heat on Friday. Can you get the whole row into a picture? The shaft gets in the way from here.”';
  actions=button('Take the camera','ivory:take','act primary');
 }else if(s.ending){
  const later=p.regionalBarArrivals?.[ivoryRoom.port]>s.arrival;
  story=s.ending==='file'?(later?'“You know what I missed? Wet mittens drying on the pipes. The whole hall smells like sheep.”':'“I’ll walk the forms round myself. They can write in whatever name they like.”'):
   (later?'“We had supper with the curtains shut. First time in years nobody looked up when a ship went by.”':'“We’ll buy our own line. You should see how much money turns up in these pockets.”');
 }else if(s.views.length===2){
  story='Maud slips the prints into a frame. “Six flats, six signatures. The office wants a name to go with each window. Two families here changed their names to get away. If we file these, we’ll get the heat back. Otherwise we’ll have to run a line from the laundry.”';
  actions=button('File the photographs · restore public heat','ivory:file','act primary')+
   button('Give Maud the originals · keep the names private','ivory:shade','act');
 }else story=s.views.length?'“The end of the row is round the other side. Take the camera back out.”':'“Keep the sills in the picture. Every one of those pots has something growing in it.”';
 return '<section class="quiet-offer"><h3>Six windows</h3><p>'+esc(story)+'</p>'+ivoryPrints()+
  '<p>'+esc(controlText(ivoryNote()))+'</p>'+ivoryViewer()+(actions?'<div class="actions">'+actions+'</div>':'')+'</section>';
}
function ivoryAction(key){
 if(key==='select'&&mode==='menu'&&page==='log'&&!p.port&&!warp&&!transit&&!flight.sequence){
  const mark=ivoryDestination();
  if(mark){focusId=mark.id;enterFlight(true,true);notify(mark.name)}
  return;
 }
 if(!ivoryOpen()||mode!=='station'||lastPortTab!=='bar'||residentRoom()!==ivoryRoom||residentVisit()?.selected!=='maud')return;
 const s=p.ivoryPrint;
 if(key.startsWith('print-')){
  const i=Number(key.slice(6)),view=counter.view;
  if(!Number.isInteger(i)||i<0||!s?.views[Math.floor(i/4)]||!view?.ivory)return;
  view.ivory.index=i;
  view.el.setAttribute('aria-label',ivoryCaption(i));
  view.el.querySelector('.vlabel').textContent=ivoryCaption(i);
  viewerFrame(0);return;
 }
 if(key==='take'&&!s){
  p.ivoryPrint={views:[]};placeIvoryMark();
 }else if(['file','shade'].includes(key)&&s?.views.length===2&&!s.ending){
  s.ending=key;s.arrival=p.regionalBarArrivals[ivoryRoom.port];
  p.credits+=900;notify('Maud paid 900 cr for the two prints');
 }else return;
 log('Six windows · '+ivoryNote());save();stationPage('bar');
}

function placeIvoryMark(){
 const s=p.ivoryPrint;
 if(!s||s.ending||s.views.length>=2||!ivoryOpen())return;
 const port=laneRoutePort(ivoryRoom.port);
 if(!port?.lensDocks||world.some(e=>e.ivoryCamera&&!e.dead))return;
 const bay=cobaltDockFrame(port,2,null),east=s.views.length===1;
 const pos=mountToWorld([east?480:-480,80,720],bay.mount,bay.basis,1);
 add('waypoint',(east?'East':'West')+' terrace · camera',pos,{ivoryCamera:true,r:5});
}
function ivoryDestination(){
 const s=p.ivoryPrint;
 if(!s||s.ending||!ivoryOpen())return null;
 return s.views.length<2?world.find(e=>e.ivoryCamera&&!e.dead):laneRoutePort(ivoryRoom.port);
}
function ivoryTarget(){
 return p.mission||routeEnd||flight.localCourse?null:ivoryDestination();
}
function ivoryOrders(){
 const goal=ivoryTarget();
 if(!goal)return null;
 if(goal.ivoryCamera&&goal.id===focusId&&dist(flight.pos,goal.pos)<=120)
  return ['Six windows · '+goal.name,V.len(flight.vel)>=35?'Slow below 35 m/s for a sharp exposure':'Camera steady · Scan (O) to take the photograph'];
 return goal.ivoryCamera?['Six windows · '+goal.name,'Objective (N) · Go To (F2) · Scan (O) within 120 m below 35 m/s']:
  ['Bring both photographs to Maud','Objective (N) · Dock (F3) · Ivory Anchor bar'];
}
function scanIvoryMark(e){
 if(!e.ivoryCamera)return false;
 const s=p.ivoryPrint;
 if(!s||s.ending||s.views.length>=2||!ivoryOpen()||e.dead||mode!=='flight'||warp||transit||flight.sequence)return true;
 if(dist(flight.pos,e.pos)>120){notify('Go To the camera mark · Scan within 120 m');return true}
 if(V.len(flight.vel)>=35){notify('Slow below 35 m/s for a sharp exposure');return true}
 // Capture the switched ground-floor panes in their draw order. The
 // saved strips must survive a change of shift or a reload.
 const rooms=Landmarks.lensQuarter('B').rooms,start=s.views.length*3;
 const port=laneRoutePort(ivoryRoom.port),delta=V.sub(flight.pos,port.pos);
 const eye=V.basis(port.yaw,port.pitch,port.roll).map(axis=>V.dot(axis,delta));
 s.views.push({eye,lamps:rooms.slice(start,start+3).map(room=>lensRoomLit(room,worldClock))});
 if(flight.auto===e.id||flight.localCourse?.destination===e.id)manualFlight(false);
 e.dead=true;placeIvoryMark();
 focusId=ivoryDestination()?.id??null;
 sound('scan');notify(s.views.length===1?'West terrace recorded · Fly to the east camera mark':'Both views recorded · Return to Maud at Ivory Anchor');
 log('Six windows · '+ivoryNote());save();return true;
}
// The two end flats use a private circuit or a restored hall lamp.
// Leave the other four windows on their independent shift clocks.
function ivoryRoomLight(index,room,t){
 const ending=p?.ivoryPrint?.ending;
 if(ending&&(index===2||index===5))return ending==='file';
 return lensRoomLit(room,t);
}

// The plate is a camera pose and the state of the six panes in its
// field of view. Reproject the station at that instant at any resolution.
function ivoryCaption(i){
 return (i<4?'West':'East')+' · '+(i%4?'Flat '+(Math.floor(i/4)*3+i%4):'Whole terrace');
}
function ivoryViewer(){
 const s=p.ivoryPrint;
 if(!s?.views.length)return '';
 return '<div class="modelbox" id="modelbox" data-ivory-print role="img" style="cursor:default;touch-action:pan-y" aria-label="'+ivoryCaption(0)+'"><span class="vlabel">'+ivoryCaption(0)+'</span></div>'+
  s.views.map((view,i)=>'<div class="actions">'+button(i?'East':'West','ivory:print-'+i*4,'smallBtn')+
   view.lamps.map((_,j)=>button('Flat '+(1+i*3+j),'ivory:print-'+(i*4+j+1),'smallBtn')).join('')+'</div>').join('');
}
function ivoryCamera(eye,index,aspect,rooms){
 const start=Math.floor(index/4)*3,flat=index%4;
 const panes=flat?[rooms[start+flat-1]]:rooms.slice(start,start+3);
 const centers=panes.map(({light:{p}})=>V.mul(V.add(p.slice(0,3),p.slice(24,27)),.5));
 const focus=V.mul(centers.reduce(V.add),1/centers.length),up=lensDockSeat(2).basis[1];
 const halfSpan=flat?Math.max(3.6,8/aspect):Math.max(20,40/aspect);
 return lookAt(eye,focus,2*Math.atan(halfSpan/dist(eye,focus)),up);
}
function drawIvoryPrint(cv,r){
 const {index}=cv.ivory,i=Math.floor(index/4),plate=p.ivoryPrint?.views[i];
 if(!plate)return;
 // A static exposure needs a new draw on a lens change, a resize or
 // a material arriving. Avoid redrawing the entire rock every tick.
 const width=cv.el.clientWidth,height=cv.el.clientHeight;
 if(!width||!height)return;
 const sky='art/sky-'+regionArt()+'.webp';
 const stamp=[index,width,height,devicePixelRatio,prefs.quality,r.images.size,
  ...[sky,'art/material-hull.webp','art/material-hull-surface.webp','art/material-rock.webp','art/material-rock-surface.webp'].map(path=>Art.readyAt.get(path))].join('/');
 if(cv.ivory.stamp===stamp)return;
 const quarter=Landmarks.lensQuarter('B'),basis=V.basis(),origin=[0,0,0];
 const cam=ivoryCamera(plate.eye,index,width/height,quarter.rooms);
 // The lamps sit just 3 cm in front of the dark glass. At a range of
 // 800 m those depths alias in a 24-bit buffer. Scale the camera and
 // set together while keeping the original local material coordinates.
 const scale=1/512;
 cam.eye=V.mul(cam.eye,scale);
 r.begin(cam,sky,'#152634',prefs.quality,null,notebookGlobeLight(cam));
 r.mesh('Lens fragment B',()=>Landmarks.lensFragment('B'),origin,scale,basis,16,'#ffffff','art/material-rock.webp');
 r.mesh('Veil habitation B',()=>quarter,origin,scale,basis,17,'#ffffff','art/material-hull.webp');
 for(let j=0;j<3;j++)if(plate.lamps[j]){
  const slot=i*3+j;
  r.mesh('Veil room B'+slot,()=>quarter.rooms[slot].light,origin,scale,basis,17);
 }
 r.finish();
 cv.ivory.stamp=stamp;
}
