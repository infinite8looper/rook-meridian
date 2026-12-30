'use strict';

// Socket positions relative to the service hall, in 45 m modules. The
// receiver, the rendered fittings and collision tests use the same survey.
const watchSockets={lamps:[4.74,2.29,2.6],clock:[-.08,1.16,-1.86],radiator:[-.06,.59,2.8]};
const watchNames={lamps:'Scaffold warning lamps',clock:'Night watch time clock',radiator:'North radiator'};
const watchPulse=1.6,watchGap=.9;
function watchAddress(s){
 if(p.yardPromise!=='roll')return 'lamps';
 return s.heartwaterFlight?.shortRoll?'radiator':'clock';
}
function watchContact(s){
 const yard=laneRoutePort('Yukawa Shipyard'),id=watchAddress(s);
 const active=world.find(e=>e.yardWatch&&!e.dead);
 if(active?.watchAddress===id)return active;
 if(active)active.dead=true;
 const axes=V.basis(yard.yaw||0,yard.pitch||0,yard.roll||0);
 const pos=mountToWorld(watchLens(id),yardWorksCenter(yard,axes),axes,yard.scale);
 return add('beacon',watchNames[id],pos,{mission:true,yardWatch:true,watchAddress:id,r:10,scale:3});
}
function watchPulseAge(s){
 return s.age-s.heartwaterFlight.firstFlash;
}
function watchNext(s){
 const r=s.heartwaterFlight;
 if(p.yardPromise==='roll')return r.shortRoll?
  ['Sweep radiator','Scan the north radiator for the missing apprentice.','11 / 12 · ONE MISSING']:
  ['Read time clock','Compare the time clock with Sumi’s paper roll.','NIGHT ROLL · 12 KEYS'];
 if(r.firstFlash==null)return ['Warn the crew','Warn the yard crew first. The boarding car waits for your signal while Onda takes fire.','SCAFFOLD · WARN CREW'];
 return [null,'Warning in progress. Cover the pressure bridge.',watchPulseAge(s)<watchPulse?'LAMP 1 · SENDING':'LAMP 2 · QUEUED'];
}
function watchOrders(s){
 const [action,line]=watchNext(s);
 return action?line+' Scan (O) within 650 m.':line;
}
function watchSensor(s,locked,d){
 const label=watchNext(s)[0];
 return ['sensorcmd:KeyO',label||'Lamps cycling',locked||!label||d>650];
}
function operateWatch(s,e){
 const r=s.heartwaterFlight;
 if(e.dead||e.watchAddress!==watchAddress(s))return false;
 if(!watchNext(s)[0]){notify('Scaffold warning already sent');return false}
 if(e.watchAddress==='clock'){
  r.shortRoll=true;e.dead=true;
  log('Quiet Landing · Twelve keys punched out. Sumi has eleven faces at the gate. One heat trace behind the north radiator.');
  notify('One apprentice missing · Scan the north radiator (O)',4800);
  sound('scan');selectExpedition();save();return true;
 }
 if(e.watchAddress==='lamps'&&r.firstFlash==null){
  r.firstFlash=s.age;
  notify('Sending both flashes · Cover the pressure bridge',2600);
  sound('watch-key',{long:true});save();return true;
 }
 return finishWatch(s,e);
}
function finishWatch(s,e){
 const r=s.heartwaterFlight,roll=e.watchAddress==='radiator';
 sound(roll?'scan':'watch-key',{long:true});
 log(roll?'Quiet Landing · The missing apprentice was asleep behind the radiator. Sumi counted all twelve across.':
  'Quiet Landing · Two long flashes. Onda’s sister taught them well. The scaffold emptied before the doors shut.');
 notify(roll?'12 of 12 accounted for · Watch clear':'Two long flashes · Scaffold clearing',3300);
 e.dead=true;p.mission.yardWatchConfirmed=true;
 p.yardWatchResult=roll?'roll':'warn';
 queueFlightOrders(r,roll?'count':'signal');yardCheckpoint('assault');return true;
}

// The first pulse starts on the player's signal. The second starts at
// the transition to assault. Both run on the saved simulation clock.
function yardLampLevel(s){
 if(p.yardPromise==='roll'||!s?.heartwaterFlight)return 0;
 const age=s.phase==='watch'?watchPulseAge(s):s.phase==='assault'?s.age:Infinity;
 return age>=0&&age<watchPulse?smoothStep(Math.min(1,age/.09,(watchPulse-age)/.16)):0;
}
function drawWatchMarks(w,h,g,visible,occupied,s){
 const [action,,line]=watchNext(s);
 const e=getE(objectiveId);if(!e?.yardWatch||e.dead)return;
 const meters=Math.ceil(dist(e.pos,flight.pos)),close=meters<=650;
 const size=clamp(Math.round(w/115),11,14),half=Math.ceil(size*7.4);
 const prompt=!action?'COVER THE BRIDGE':!close?'CLOSE TO 650 m':target()!==e?'SELECT OBJECTIVE':'['+pilotKey('KeyO')+'] '+action.toUpperCase();
 const color=close&&action?'#85fce6':'#ffca7c';
 const opts=[[.29,.33],[.71,.33],[.31,.41],[.69,.41],[.5,.29],[.5,.39]];
 const place=opts.find(([a,b])=>a*w>half&&(1-a)*w>half&&(!visible||visible(a*w,b*h,half,size*2)));
 if(!place)return;
 const x=w*place[0],y=h*place[1];
 g.save();g.textAlign='center';g.font='700 '+size+'px ui-monospace,monospace';
 for(const [text,dy,ink] of [[line,-.42,'#d3e4ed'],[prompt,1.43,color]]){
  g.fillStyle=ink;projectedText(g,text,x,y+size*dy);
  occupied.push({x,y:y+size*dy,half,clearance:size+5});
 }
 const roll=p.yardPromise==='roll',n=roll?12:2,span=size*10;
 for(let i=0;i<n;i++){
  const lit=roll?s.heartwaterFlight.shortRoll&&i<11:!i&&s.heartwaterFlight.firstFlash!=null;
  g.fillStyle=lit?color:'#405967';
  g.fillRect(x-span/2+span*i/n,y,span/n-2,3);
 }
 g.restore();
}

// A contact sits on the fixture itself. The other two cranes mirror the
// signal so a pilot coming down either side can see the response.
function watchLens(id){
 return V.add(watchSockets[id],[0,{lamps:.205,clock:.237,radiator:.343}[id],0]);
}
function fitWatchHardware(m,{box,tube}){
 const dark='#26343f',rim='#a89d87',brass='#ba7c3f',glass='#e78a39';
 const [lx,ly,lz]=watchLens('lamps');
 for(const z of [-lz,0,lz]){
  const at=(dy,dx=0,dz=0)=>[lx+dx,ly+dy,z+dz];
  box(m,at(-.18),[.194,.05,.23],dark);
  for(const side of [-1,1])for(const end of [-1,1]){
   const bolt=at(-.15,.074*side,.085*end);
   tube(m,bolt,at(-.167,.074*side,.085*end),.012,.012,rim,6);
  }
  for(const [a,b,r,R,c] of [[-.16,-.10,.089,.057,dark],[-.10,-.079,.077,.077,brass],
   [-.079,-.06,.077,.095,rim],[-.06,.06,.084,.084,glass],[.06,.081,.097,.097,dark],[.081,.118,.089,.039,rim]]){
   tube(m,at(a),at(b),r,R,c,16,c===glass?.36:0);
  }
  for(let j=0;j<6;j++){
   const x=.09*Math.sin(j*Math.PI/3),d=.09*Math.cos(j*Math.PI/3);
   tube(m,at(-.065,x,d),at(.068,x,d),.006,.006,dark,5);
  }
 }
 const [x,y,z]=watchLens('clock');
 tube(m,[x,y,z-.048],[x,y,z+.048],.194,.194,dark,32);
 for(const sign of [-1,1]){
  const face=(u,v,d)=>[x+sign*u,y+v,z+sign*d];
  box(m,face(.115,-.18,0),[.04,.114,.078],brass);
  box(m,face(.115,-.232,0),[.091,.016,.149],dark);
  tube(m,face(0,0,.046),face(0,0,.057),.187,.176,rim,32);
  tube(m,face(0,0,.057),face(0,0,.061),.16,.16,'#d2dfcf',32,.44);
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6,mark=r=>face(r*Math.sin(a),r*Math.cos(a),.063);
   tube(m,mark(.15),mark(j%3?.132:.113),.007,.007,dark,6);
  }
  for(const [u,v] of [[-.052,.069],[.092,.065]])tube(m,face(0,0,.065),face(u,v,.065),.01,.007,dark,7);
  tube(m,face(0,0,.06),face(0,0,.077),.019,.019,brass,10);
 }
 const [rx,ry,rz]=watchSockets.radiator;
 box(m,[rx,ry+.122,rz],[.233,.244,.59],dark);
 for(let i=-6;i<=6;i++)box(m,[rx,ry+.151,rz+i*.045],[.306,.265,.014],i%3?rim:brass);
 for(const side of [-1,1]){
  const pipe=[rx+.108*side,ry+.264,rz];
  tube(m,V.add(pipe,[0,0,-.324]),V.add(pipe,[0,0,.324]),.026,.026,brass,8);
  for(const end of [-1,1]){
   const a=V.add(pipe,[0,0,end*.321]);
   tube(m,a,V.add(a,[0,-.258,0]),.025,.025,rim,8);
  }
 }
 box(m,[rx,ry+.294,rz],[.146,.035,.12],dark);
 box(m,watchLens('radiator'),[.104,.064,.076],glass,.45);
}
function drawWatchHardware(r,e,rot,s){
 if(!s?.heartwaterFlight||!['watch','assault'].includes(s.phase))return;
 const pos=v=>mountToWorld(v,e.pos,rot,e.scale);
 if(p.yardPromise==='roll'){
  const done=s.phase==='assault';
  if(!done||s.age<2)r.glow(pos(watchLens(watchAddress(s))),done?'#8afec8':'#ffac5d',done?14*(1-s.age/2):7+2*Math.sin(5*s.age));
 }else{
  const light=yardLampLevel(s),[x,y,z]=watchLens('lamps');
  for(const d of [-z,0,z])r.glow(pos([x,y,d]),light?'#ffcf77':'#c37148',2+light*17);
 }
}
