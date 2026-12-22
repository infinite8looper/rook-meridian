'use strict';

const surveyNames={standard:'Meridian time standard',west:'West repeater',east:'East repeater',
 north:'North listening post',rim:'Rim listening post',deep:'Deep listening post',source:'Missing weather buoy',recorder:'Sealed timing recorder'};
const surveySamples={reference:['standard'],compare:['west','east'],isolate:['west','east'],bearings:['north','rim','deep'],source:['source']};
const surveyReach=420,surveySeconds=5;

const surveyRadio={
 reference:'Two transports logged the same berth at the same second. Start at our time standard. I need a clock I can trust.',
 compare:'Read both repeaters. They stamp the same arrivals, so their clocks should agree within five hundredths of a hertz.',
 isolate:'Both traces are in your field receiver. Isolate the clock outside tolerance. The other one is still clearing traffic.',
 recover:'The spare has the circuit. Bring me the sealed recorder and I can put those landings back in order.',
 bearings:'A mailboat is holding for a weather report. Our buoy went off the chart, but the listening posts can still hear its carrier.',
 source:'Three lines cross at that fix. Take your ship in and pull the weather archive. The mailboat is still waiting.',
 clockQuestion:'I signed both clearances. One pilot was still coming down when the log put him on the ground. He should not lose his ticket over my equipment.',
 clockReceipt:'There it is. The second transport was still in the approach lane. I have corrected the record and cleared the pilot.',
 weatherQuestion:'My sister sorts the mail at the far post. Last time the boat turned back, they waited another week. I promised her a proper forecast this time.',
 weatherReceipt:'The wind at the outer marker has dropped. That is the reading we needed. I am clearing the mailboat to come in.'
};

function fieldSurveySteps(recon){
 const stages=recon?[
  ['bearings','Take carrier bearings at the three listening posts.'],
  ['source','Fly to the intersection and download the missing buoy’s weather archive.']
 ]:[
  ['reference','Read the time standard before testing the two repeaters.'],
  ['compare','Measure both repeater clocks and compare them with the standard.'],
  ['isolate','Select the repeater outside tolerance and use Interact to release its recorder.'],
  ['recover','Tractor the sealed timing recorder. Reserve one cargo unit.']
 ];
 return stages.map(([phase,text])=>({kind:'fieldSurvey',phase,text,radio:'Lane control — '+surveyRadio[phase]}));
}

// Lay out the entire array once. Coordinates and readings belong to the accepted
// contract, so landing, changing systems or reloading cannot move a remaining site.
function fieldSurveyLayout(m){
 const port=world.find(e=>e.name===m.def.steps.at(-1).targetName)||world[0];
 const rand=seeded(m.def.fieldSeed),heading=rand()*Math.PI*2,range=11500+rand()*4500;
 const offsets=m.def.kind==='Recon sweep'?{
  north:[-5100,600,-1300],rim:[5800,-950,1000],deep:[-1100,2400,6900],source:[1100,850,2700]
 }:{standard:[0,0,0],west:[-4100,450,5700],east:[4700,-600,6800]};
 const bodies=world.filter(e=>!e.dead&&['planet','station','gate','lane','rock'].includes(e.kind)).map(e=>({
  pos:e.pos,radius:hasFixedBerth(e)?berthBodyRadius(e):Math.max(e.r||0,(e.scale||0)*2)
 }));
 for(const zone of hazardZones)if(zone.star)bodies.push({pos:zone.pos,radius:zone.r});
 const origin=contactFix(port);
 let best,gap=-Infinity;
 // Some issuing ports sit between a giant and a much larger settled world.
 // Try every bearing at the usual distance before moving the entire array out.
 for(let attempt=0;gap<=1300;attempt++){
  const radius=range*2**Math.floor(attempt/16);
  const [right,up,forward]=V.basis(heading+attempt*Math.PI/8,.12);
  const sites=Object.fromEntries(Object.entries(offsets).map(([key,[x,y,z]])=>[key,
   V.add(origin,V.add(V.mul(forward,radius+z),V.add(V.mul(right,x),V.mul(up,y))))]));
  let clearance=Infinity;
  for(const pos of Object.values(sites))for(const body of bodies)clearance=Math.min(clearance,dist(pos,body.pos)-body.radius);
  if(clearance>gap){best=sites;gap=clearance}

 }
 const faulty=rand()<.5?'west':'east',nominal=30+Math.floor(rand()*50);
 const clocks={standard:nominal};
 for(const key of ['west','east'])clocks[key]=nominal+(key===faulty ? .45+rand()*.4 : .01+rand()*.02)*(rand()<.5?-1:1);
 return {sites:best,clocks,faulty,readings:{}};
}

function buildFieldSurvey(st){
 const m=p.mission,s=m.fieldSurvey??=fieldSurveyLayout(m);
 waitForPost(m);
 const live=surveySamples[st.phase]||[],known=new Set([...Object.keys(s.readings),...live]);
 const contacts=[];
 for(const key of known){
  if(key==='source'&&!s.acquired)continue;
  const e=add('beacon',surveyNames[key],s.sites[key].slice(),{r:14,scale:6,mission:true,surveySite:key,yaw:.8*key.length,pitch:.14});
  if(live.includes(key))contacts.push(e);
 }
 if(st.phase==='recover'){
  const relay=world.find(e=>e.surveySite===s.faulty);
  const pod=add('salvage',surveyNames.recorder,s.looseRecorder?.pos.slice()||recorderPosition(relay,s.ejectAge||0),{r:3,scale:relay.scale,mission:true,surveyRecorder:true,yaw:relay.yaw,pitch:relay.pitch});
  pod.towedCase=!!s.looseRecorder?.towed;
  if(!p.port)restoreTractorPull(pod,s.looseRecorder?.tractor);
  return pod;
 }
 if(st.phase==='source'&&!s.acquired)return add('waypoint','Carrier intersection',s.fix.slice(),{r:12,mission:true,surveyFix:true});
 return nearest(contacts.filter(e=>!s.readings[e.surveySite]))||nearest(contacts);
}
function surveyClock(s,key){return s.clocks[key].toFixed(2)+' Hz'}
function surveyBearing(s,key){
 const dir=V.sub(s.sites.source,s.sites[key]),degrees=180/Math.PI;
 const az=Math.round(Math.atan2(dir[0],dir[2])*degrees*10)/10,el=Math.round(Math.atan2(dir[1],Math.hypot(dir[0],dir[2]))*degrees*10)/10;
 (s.bearings??={})[key]=V.basis(az/degrees,el/degrees)[2];
 return ((az+360)%360).toFixed(1)+'° az / '+el.toFixed(1)+'° el';
}
function surveyFix(s){
 // Bearings are rounded by the receiver. Average the closest points between
 // each pair of sight lines to locate the carrier without using its coordinates.
 const posts=surveySamples.bearings;let sum=[0,0,0],pairs=0;
 for(let i=0;i<posts.length;i++)for(let j=i+1;j<posts.length;j++){
  const a=posts[i],b=posts[j],u=s.bearings[a],v=s.bearings[b],between=V.sub(s.sites[b],s.sites[a]);
  const c=V.dot(u,v),den=1-c*c;if(den<.0001)continue;
  const along=V.dot(between,u),across=V.dot(between,v),t=(along-c*across)/den;
  const midpoint=V.mix(V.add(s.sites[a],V.mul(u,t)),V.add(s.sites[b],V.mul(v,c*t-across)),.5);
  sum=V.add(sum,midpoint);pairs++;
 }
 return V.mul(sum,1/pairs);
}
function surveyHelmControl(){
 const m=p.mission,st=step();
 if(!m?.fieldSurvey||!st||p.port||m.system!==p.system||mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait||flight.surveySample)return;
 const selected=target(),site=surveySamples[st.phase],objective=obj();
 const control=(key,label,e)=>({key,label,action:'surveyhelm:'+key+'/'+m.step+'/'+e.id});
 // Leave the diagnosis to the pilot. Both readings and the release
 // switch are on the receiver, regardless of which relay is nearer.
 if(st.kind==='fieldSurvey'&&st.phase==='isolate'){
  if(objective&&!objective.dead&&flight.consolePage!=='Receiver')return control('Receiver','Compare clocks',objective);
  return;
 }
 const unread=e=>e&&!e.dead&&site?.includes(e.surveySite)&&!m.fieldSurvey.readings[e.surveySite];
 const e=st.kind==='fieldSurvey'&&unread(selected)?selected:objective;
 if(!e||e.dead)return;
 const dock=st.fieldHandoff&&e.name===st.targetName;
 const tow=st.livePod&&e.physicalPod||st.kind==='fieldSurvey'&&st.phase==='recover'&&e.surveyRecorder;
 if(!dock&&!tow&&!(st.kind==='fieldSurvey'&&(unread(e)||e.surveyFix)))return;
 if(e.tractor||flight.auto===e.id&&dock&&flight.autoMode==='dock')return;
 const name=DisplayNames.text(e.name);
 if(selected!==e)return control('KeyN','Select '+name,e);
 if(dock)return control('F3','Dock at '+name,e);
 if(tow&&inTractorRange(e))return control('KeyB',e.physicalPod?'Tractor pod':'Tractor recorder',e);
 if(unread(e)&&dist(flight.pos,e.pos)<=surveyReach)return control('KeyO','Scan '+name,e);
 if(flight.auto!==e.id)return control('F2','Go to '+name,e);
}

function surveyIsolationOrders(e,s){
 const relay=surveySamples.isolate.includes(e?.surveySite);
 if(relay&&dist(e.pos,flight.pos)<=surveyReach)
  return [e.name+' · '+surveyClock(s,e.surveySite),'Compare clocks · release only if outside ±0.05 Hz (E)'];
 if(relay&&flight.auto===e.id)
  return ['Closing on '+e.name,'Release within '+surveyReach+' m (E) · check ±0.05 Hz'];
 return ['Find the clock outside ±0.05 Hz','Nav → Field receiver · tap a repeater to fly there.'];
}
function surveyOrders(full=false){
 const st=step(),s=p.mission.fieldSurvey,e=target(),sampling=flight.surveySample;
 if(!s)return [st.text,'Select the marked site and engage Go To.'];
 if(sampling&&e?.id===sampling.id)return [Math.min(99,Math.floor(100*sampling.time/surveySeconds))+'% · '+e.name,'Stay within '+surveyReach+' m'];
 if(st.phase==='source'&&!s.acquired)return [e?.surveyFix&&flight.auto===e.id?'Closing on carrier intersection.':'Fly to the carrier intersection.','Three bearings plotted · search within 1.2 km for the weather buoy.'];
 if(st.phase==='recover'){
  const pod=obj();
  if(pod?.tractor)return ['Timing recorder',pod.tractor.haul==null?'Beam extending':'Reeling in · '+displayDistance(dist(flight.pos,pod.pos))];
  if(pod&&e===pod){
   if(inTractorRange(pod))return ['Timing recorder in range','Shift+B · Tractor recorder'];
   if(flight.auto===pod.id)return ['Closing on recorder','Tractor within 1.5 km'];
  }
  return [st.text,'N → F2 · Shift+B to tractor within 1.5 km.'];
 }
 if(st.phase==='isolate'){
  const orders=surveyIsolationOrders(e,s);
  if(full)orders.push('Standard '+surveyClock(s,'standard')+' · West '+surveyClock(s,'west')+' · East '+surveyClock(s,'east')+'. Release the faulty recorder within '+surveyReach+' m (E).');
  return orders;
 }
 const sites=surveySamples[st.phase],read=sites.filter(key=>s.readings[key]).length;
 const selected=sites.includes(e?.surveySite)&&!s.readings[e.surveySite];
 const count=sites.length>1?read+' / '+sites.length+' recorded · ':'';
 if(selected&&dist(e.pos,flight.pos)<=surveyReach)return ['Scan '+e.name+' (O)',count+'Stay within '+surveyReach+' m for '+surveySeconds+' s.'];
 const closing=selected&&flight.auto===e.id;
 return [closing?'Closing on '+e.name:st.text,count+(closing?'':selected?'F2 · ':'N → F2 · ')+'Scan within '+surveyReach+' m (O) · hold for '+surveySeconds+' s.'];
}

// The fifths on the scale measure real seconds. A repeated scan, a pause
// and a lost lock all follow the receiver, independent of projector refresh.
function surveyScanDial(g,x,y,r,sample){
 const fraction=clamp(sample.time/surveySeconds,0,1),turn=Math.PI*2;
 const gold='#ffda8b',ice='#98ffe3',fine=r>=48;
 g.save();g.translate(x,y);
 function stroke(col,width,light=0){
  g.strokeStyle=col;g.lineWidth=width;g.shadowColor=light?col:'#021119';g.shadowBlur=light||3;g.stroke();
 }
 // The carrier sweep is a single slender orbit. Leave the hull visible.
 if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  g.save();g.rotate(-.44);g.scale(1,.22);
  const a=fraction*turn*2;
  g.beginPath();g.arc(0,0,r*.8,a-2.25,a);stroke('#ffd899af',1.5);
  g.restore();
  const u=Math.cos(a)*r*.8,v=Math.sin(a)*r*.176;
  g.save();g.rotate(-.44);g.translate(u,v);
  g.beginPath();g.moveTo(-5,0);g.lineTo(5,0);g.moveTo(0,-3);g.lineTo(0,3);stroke('#ffefbb',1,5);g.restore();
 }
 g.rotate(-Math.PI/2);
 for(let i=0;i<4;i++){
  g.rotate(turn/4);g.beginPath();g.arc(0,0,r,.08,turn/4-.08);stroke(gold,1.4);
  g.beginPath();g.moveTo(r+6,-5);g.lineTo(r+1,0);g.lineTo(r+6,5);stroke(gold,2.5);
 }
 const ticks=fine?100:40;
 g.beginPath();
 for(let i=0;i<ticks;i++){
  const angle=i*turn/ticks,c=Math.cos(angle),s=Math.sin(angle);
  const major=i%(ticks/surveySeconds)===0,inner=major?r-7:r+3;
  if(!major&&i%(ticks/4)===0)continue;
  g.moveTo(c*inner,s*inner);g.lineTo(c*(r+5),s*(r+5));
 }
 stroke('#ffe3a6ce',1);
 if(fraction>0){
  g.beginPath();g.arc(0,0,r,0,turn*fraction);stroke(ice,3.5,6);
  g.rotate(turn*fraction);g.beginPath();g.arc(r,0,2.7,0,turn);g.fillStyle='#eefffa';g.fill();
 }
 g.restore();
}

function operateSurvey(e,isolate=false){
 const st=step(),s=p.mission?.fieldSurvey,key=e.surveySite;
 if(st?.kind!=='fieldSurvey'||!s||!world.includes(e)||e.dead)return;
 if(dist(flight.pos,e.pos)>surveyReach){
  notify(st.phase==='isolate'?'Tap a repeater in the field receiver. Release within '+surveyReach+' m (E).':'Outside receiver range · use Go To, then Scan within '+surveyReach+' m.');return;
 }
 if(st.phase==='isolate'&&isolate&&surveySamples.isolate.includes(key)){
  if(key!==s.faulty){notify(e.name+' is within tolerance. Compare each clock with the standard (±0.05 Hz).',5000);return}
  s.ejectAge=0;log('Isolation confirmed · '+e.name+' released its timing recorder.');progressStage();return;
 }
 if(s.readings[key]){notify(e.name+' · '+s.readings[key],4500);return}
 if(!surveySamples[st.phase]?.includes(key)||flight.surveySample?.id===e.id)return;
 focusId=e.id;flight.surveySample={id:e.id,time:0};sound('scan');
 notify('Receiver locked · stay within '+surveyReach+' m for '+surveySeconds+' seconds.');
}
function updateFieldSurvey(dt){
 const mission=p.mission;
 if(!mission?.fieldSurvey){if(flight.surveySample)delete flight.surveySample;return}
 const phase=step()?.phase;
 if(phase==='recover'&&mission.fieldSurvey.ejectAge<2.5){
  const s=mission.fieldSurvey,pod=obj(),relay=world.find(e=>e.surveySite===s.faulty);
  if(relay&&pod?.surveyRecorder){
   const before=s.ejectAge;
   s.ejectAge=Math.min(2.5,before+dt);
   const free=recorderPosition(relay,s.ejectAge);
   if(!pod.towedCase)pod.pos=free;
   else if(!pod.tractor)pod.pos=V.add(pod.pos,V.sub(free,recorderPosition(relay,before)));
  }
 }
 const fix=phase==='source'&&obj();
 if(fix?.surveyFix&&dist(flight.pos,fix.pos)<1200){
  const s=p.mission.fieldSurvey;s.acquired=true;
  Object.assign(fix,{kind:'beacon',name:surveyNames.source,pos:s.sites.source.slice(),surveySite:'source',yaw:.8*'source'.length,pitch:.14,r:14,scale:6});
  delete fix.surveyFix;notify('Carrier acquired · weather buoy identified.');save();
 }
 const sample=flight.surveySample;if(!sample)return;
 const m=p.mission,s=m?.fieldSurvey,e=getE(sample.id),st=step();
 if(!s||st?.kind!=='fieldSurvey'||!e?.surveySite||e.dead||focusId!==e.id||transit||warp||dist(flight.pos,e.pos)>surveyReach){
  delete flight.surveySample;notify('Receiver lock lost · reacquire the site and scan again.');return;
 }
 sample.time+=dt;if(sample.time+1e-8<surveySeconds)return;
 delete flight.surveySample;
 const key=e.surveySite,reading=st.phase==='source'?'Pressure profiles recovered · archive checksum verified':
  st.phase==='bearings'?surveyBearing(s,key):surveyClock(s,key);
 const copies=m.def.noonCopies;
 const result=!copies?reading:key==='source'?'Delay register · '+surveySamples.bearings.map(k=>k+' '+copies[k].delay+' s').join(' / '):
   reading+' · '+noonStamp(copies[key]);
 s.readings[key]=result;const receipt=e.name+' · '+result;log(receipt);sound('scan');
 const pending=world.filter(q=>surveySamples[st.phase].includes(q.surveySite)&&!s.readings[q.surveySite]);
 if(pending.length){focusId=objectiveId=nearest(pending).id;save()}
 else{
  if(st.phase==='bearings'){s.fix=surveyFix(s);if(m.def.paleSearch)m.casePod=s.fix.slice();log('Three-bearing intersection plotted in the navigation computer.')}
  progressStage();
 }
 if(m.def.paleSearch){
  const signal=['Suit 16 · Oxygen valve cycling.','Suit 16 · Manual signal. Three taps, a pause, three taps.','Fix confirmed · One heartbeat. Tractor the pod.'][Object.keys(s.readings).length-1];
  if(Object.keys(s.readings).length===2)playSuitValve();
  log(signal);notify(signal,6000);
 }else notify(key==='source'&&surveyPost()&&!surveyPost().lost?'Archive recovered · Nav → Field receiver to send the forecast ahead.':receipt,6000);
}
function rememberSurveyRecorder(){
 const m=p.mission,s=m?.fieldSurvey;
 if(!s||step()?.phase!=='recover'||m.system!==p.system)return;
 const pod=world.find(e=>e.surveyRecorder&&!e.dead);
 if(!pod)return;
 if(!pod.tractor&&!pod.towedCase){delete s.looseRecorder;return}
 s.looseRecorder={pos:pod.pos.slice(),towed:!!pod.towedCase};
 if(pod.tractor&&!warp&&!transit&&!p.port)s.looseRecorder.tractor={...pod.tractor};
}
function recoverSurveyRecorder(e){
 const m=p.mission;
 if(step()?.phase!=='recover'||!m?.fieldSurvey||e.dead||!world.includes(e))return;
 if(load()>=holdSize()){notify('Cargo hold full · free one unit for the sealed timing recorder.');return}
 observeContact(e,'Tractor recovery');delete m.fieldSurvey.looseRecorder;m.fieldSurvey.recorder=true;e.dead=true;sound('tractor');log('Timing recorder secured in the cargo hold.');progressStage();
}
function recorderPosition(relay,age){
 const b=V.basis(relay.yaw,relay.pitch),distance=relay.scale*.78+age*9;
 return V.add(relay.pos,V.add(V.mul(b[2],distance),V.mul(b[1],age*2)));
}
function visitSurveyHardware(e,mesh){
 const b=V.basis(e.yaw,e.pitch),s=p.mission?.fieldSurvey;
 if(e.surveyRecorder){mesh('timing-recorder',Landmarks.timingRecorder,e.pos,e.scale,b);return}
 const type=e.surveySite==='source'?'weather':surveySamples.bearings.includes(e.surveySite)?'listener':'clock';
 mesh('field-receiver-'+type,()=>Landmarks.fieldReceiver(type),e.pos,e.scale,b);
 const dish=V.add(e.pos,V.mul(b[1],e.scale*1.47));
 mesh('wake-tracker',Landmarks.trackingDish,dish,e.scale*(type==='listener' ? .68 : .39),V.basis(e.yaw+worldClock*.22,.42));
 if(['west','east'].includes(e.surveySite)&&(e.surveySite!==s?.faulty||s.ejectAge==null))
  mesh('timing-recorder',Landmarks.timingRecorder,recorderPosition(e,0),e.scale,b);
}
function drawSurveyReceiver(e,r,t,range){
 if(range<5000)visitSurveyHardware(e,(...part)=>r.mesh(...part));
 if(e.surveyRecorder)return;
 const b=V.basis(e.yaw,e.pitch),lamp=V.add(e.pos,V.mul(b[1],e.scale*1.14)),reading=flight.surveySample?.id===e.id;
 r.glow(lamp,reading?'#9dffdb':'#ffcf83',e.scale*(.4+.25*Math.sin(t*(reading?7:2))));
 if(range<1300&&surveySamples.bearings.includes(e.surveySite)){
  const pulse=Math.max(0,Math.cos(t*3.1))**12;
  for(const side of [-1,1])r.glow(mountToWorld([side*2.6,1.23,.56],e.pos,b,e.scale),
   side<0?'#ff5948':'#abebff',e.scale*(.22+.52*pulse));
 }
}
function surveyHardwareContact(e,against){
 let first=null;
 visitSurveyHardware(e,(_key,build,pos,size,basis)=>{
  const hit=against(build(),pos,basis,size);
  if(hit&&(!first||hit.distance<first.distance))first=hit;
 });
 return first;
}
function surveyRayContact(e,from,axis,limit=Infinity){
 const entry=raySphere(from,axis,e.pos,3.5*e.scale);
 if(entry===null||entry>limit)return null;
 return surveyHardwareContact(e,(mesh,pos,basis,size)=>orientedMeshContact(mesh,pos,basis,size,from,axis,limit));
}
function damageSurveyHardware(e,damage){
 const s=p.mission?.fieldSurvey;if(!s||e.dead)return;
 const key=e.surveySite||'recorder',wear=s.damage??={};
 wear[key]=(wear[key]||0)+damage;
 if(wear[key]>=(e.surveyRecorder?28:80)){
  burst(e.pos,'#ffaf66',28,45);soundAt('explosion',e.pos,{size:25});failContract(e.name+' destroyed. Dispatch has recalled the survey.');
 }else notify(e.name+' struck · hold fire.');
}

function surveyPlot(key){
 if(mode!=='flight'||p.mission?.system!==p.system)return;
 const e=world.find(q=>!q.dead&&(q.surveySite===key||key==='source'&&q.surveyFix||key==='recorder'&&q.surveyRecorder||key==='pod'&&q.physicalPod));
 if(e)maneuver('goto',e);
}
function surveyReceiverHTML(){
 const s=p.mission.fieldSurvey,st=step();
 const sites=surveySamples[st.phase]||[];
 const live=st.livePod?['pod']:st.phase==='recover'?['recorder']:sites;
 const keys=[...new Set([...live,...Object.keys(s.readings)])];
 const rows=keys.map(key=>{
  const enabled=live.includes(key)&&p.system===p.mission.system;
  const name=key==='pod'?st.targetName:key==='source'&&!s.acquired?'Carrier intersection':surveyNames[key];
  const label=enabled?button(name,'surveyplot:'+key,'receiver-site','Go To '+name):'<span>'+esc(name)+'</span>';
  return '<div class="receiver-row">'+label+'<span>'+esc(s.readings[key]||(key==='pod'?'One heartbeat':key==='recorder'?'1 cargo unit':'Awaiting reading'))+'</span></div>';
 }).join('');
 const action=p.system!==p.mission.system?consoleControl('Select route gate','KeyN'):st.livePod?consoleControl('Tractor pod','tractorone'):st.phase==='isolate'?consoleControl('Release selected recorder','KeyE'):st.phase==='recover'?consoleControl('Tractor recorder','tractorone'):
  st.kind==='dock'?consoleControl('Select return berth','KeyN'):consoleControl('Scan selected site','KeyO');
 const post=postControls();
 const archive=post&&st.fieldHandoff?'<details class="post-readings"><summary>Recorded bearings and pressure archive</summary>'+rows+'</details>':rows;
 const spec=p.mission.def.kind==='Survey'?'Tolerance ±0.05 Hz':'Carrier direction';
 return '<div class="field-receiver"><div class="receiver-heading"><b>Field receiver</b><span>'+spec+'</span></div>'+
  (post?'<div class="receiver-row">'+post+'</div>':'')+archive+
  '<div class="receiver-action">'+action+'<output data-sample-state></output></div></div>';
}
function surveyReceiverStatus(){
 const e=target(),sample=flight.surveySample;
 if(sample&&sample.id===e?.id)return Math.min(99,Math.floor(100*sample.time/surveySeconds))+'% integrated';
 if(p.mission.system!==p.system)return 'Return to '+DisplayNames.text(p.mission.system);
 if(step()?.kind==='dock')return 'Ready to deliver';
 if(step()?.phase==='isolate'){
  if(!surveySamples.isolate.includes(e?.surveySite))return 'Tap a repeater to fly there';
  const range=dist(e.pos,flight.pos);
  if(range<=surveyReach)return e.name+' · in range (E)';
  return e.name.split(' ')[0]+' · '+displayDistance(range)+' / '+surveyReach+' m';
 }
 if(e?.surveySite||e?.surveyFix||e?.surveyRecorder||e?.physicalPod)return e.name+' · '+displayDistance(dist(e.pos,flight.pos));
 return 'Select a site';
}

function updateSurveyReceiver(host){
 host.querySelector('[data-sample-state]').textContent=surveyReceiverStatus();
 const control=host.querySelector('.receiver-action button'),e=target();
 if(control.dataset.action==='flightcmd:KeyN')return;
 if(step()?.livePod){control.disabled=!e?.physicalPod||!!e.tractor||!inTractorRange(e);return}
 const recovery=step()?.phase==='recover';
 control.disabled=recovery?(!e?.surveyRecorder||!!e.tractor||!inTractorRange(e)):
  (!surveySamples[step()?.phase]?.includes(e?.surveySite)||dist(e.pos,flight.pos)>surveyReach||flight.surveySample?.id===e.id);
}

function surveyDeskReady(){
 const m=p.mission,st=step();
 if(!st?.fieldHandoff||!m?.fieldSurvey||p.system!==m.system||p.port!==st.targetName)return false;
 if(m.def.paleSearch)return !!m.fieldSurvey.survivor;
 return m.def.kind==='Survey'?m.fieldSurvey.recorder:!!m.fieldSurvey.readings.source;
}
function surveyLandingOrders(st){
 const port=DisplayNames.text(st.targetName);
 const docking=mode==='approach'||flight.autoMode==='dock'&&flight.auto===obj()?.id;
 return [docking?'Docking at '+port:'Dock at '+port+' (N → F3)',surveyDeliveryBrief()];
}
function surveyDeliveryBrief(){
 const d=p.mission.def;
 if(d.paleSearch)return 'Open Dispatch and check the name on the survivor’s suit.';
 if(d.noonCopies)return 'Open Dispatch and compare the time on the harbour copies.';
 if(d.tideBoard){
  const s=p.mission.fieldSurvey,desk=p.port&&lastPortTab==='dispatch';
  if(s.sailing!=null)return d.tideBoard[s.sailing].time+' sailing verified. '+(desk?'Choose':'Open Dispatch and choose')+' who keeps Kade’s old card.';
  if(!desk)return 'Open Dispatch and check the sailing board with Neri.';
  const trial=tideTrial(d.tideBoard,s.missed);
  if(trial?.failure){
   const west=trial.failure==='west';
   return (west?'West ramp at '+trial.start:'East ramp at '+trial.end)+' only '+(trial[trial.failure]/10).toFixed(1)+' m. Try another departure. Both ramps need 2.4 m.';
  }
  return 'Test a departure. Look for 2.4 m or more in the west, then in the east one row later.';
 }
 if(d.berthInquiry)return 'Open Dispatch and match the seal to the recorder.';
 return d.kind==='Survey'?'Open Dispatch → Hand over recorder to collect payment.':'Open Dispatch → File weather archive to collect payment.';
}
function surveyDeskBody(){
 const m=p.mission,s=m.fieldSurvey,clock=m.def.kind==='Survey';
 if(m.def.tideBoard)return tideBoardDesk(m);
 if(m.def.noonCopies)return noonCopyDesk(m);
 if(m.def.paleSearch)return paleSearchDesk();
 if(m.def.berthInquiry)return berthInquiryDesk(s);
 const entries=Object.entries(s.readings).map(([key,value])=>'<div class="equiprow"><b>'+esc(surveyNames[key])+'</b><span>'+esc(value)+'</span></div>').join('');
 const question=clock?'Who signed the two clearances?':'Who is waiting for the mailboat?';
 const response=clock?surveyRadio.clockQuestion:surveyRadio.weatherQuestion;
 return '<article class="leftcard"><span class="eyebrow">Dispatch · field report</span><h2>'+esc(m.def.title)+'</h2>'+entries+
  (s.asked?'<p>Lane control · “'+esc(response)+'”</p>':'')+'<div class="actions">'+button(question,'surveyhandoff:ask')+
  button((clock?'Hand over recorder':'File weather archive')+' · '+num(m.def.reward)+' cr','surveyhandoff:deliver','act primary')+'</div></article>';
}
function surveyHandoff(action){
 if(mode!=='station'||lastPortTab!=='dispatch'||!surveyDeskReady())return;
 const m=p.mission,clock=m.def.kind==='Survey';
 if(m.def.tideBoard)return tideBoardHandoff(m,action);
 if(m.def.noonCopies)return noonCopyHandoff(m,action);
 if(m.def.paleSearch)return paleSearchHandoff(action);
 if(m.def.berthInquiry&&action!=='ask'){
  if(action!=='deliver')return reopenTugEntry(m.fieldSurvey,action);
  if(!m.fieldSurvey.reopened||p.fennClaim?.inquiry)return;
  settleTugEntry(m.fieldSurvey);
 }
 if(action==='ask'){
  m.fieldSurvey.asked=true;stationPage('dispatch');save();say(clock?surveyRadio.clockQuestion:surveyRadio.weatherQuestion,'Lane control',1);return;
 }
 if(action!=='deliver')return;
 const mail=surveyPost();
 if(mail){
  releasePost(mail,false);
  p.hearthPost=mail;mail.filed=true;
 }
 const line=clock?surveyRadio.clockReceipt:
  mail?.lost?'Night Sort never made it. The archive will get the relief flight through.':
  mail?.arrived?'Night Sort has landed. I hear them sorting the mail upstairs.':
  mail?.early?'Your reading reached us ahead of the reel. Night Sort already has clearance.':surveyRadio.weatherReceipt;
 p.lastFieldReport={system:p.system,port:p.port,title:m.def.title,reward:m.def.reward,line};
 // Payment may unlock Kade's invitation inside stationPage. Leave that
 // call on the channel and keep the written receipt on the counter.
 const invited=p.ashbyInvited;
 log('Dispatch · '+line);progressStage();
 if(!invited&&p.ashbyInvited)recordTransmission(line,'Lane control');
 else say(line,'Lane control',1);
}
function surveyReceiptBody(){
 const receipt=p.lastFieldReport;
 if(!receipt||receipt.port!==p.port||receipt.system!==p.system)return '';
 const call=receipt.line===oltLines['Mina Olt'].phone&&prefs.voice?button('Listen to the call','olt:phone','smallBtn'):'';
 return '<article class="leftcard"><span class="eyebrow">Last field report · '+num(receipt.reward)+' cr paid</span><h2>'+esc(receipt.title)+'</h2><p>'+esc(receipt.speaker||'Lane control')+' · “'+esc(receipt.line)+'”</p>'+call+'</article>';
}

// The extra pulse belongs to a person, not to the ship on the watch sheet.
// One suit and two names came out of the same shift change.
const suitTaps=[0,.22,.43,1.28,1.48,1.72];
function playSuitValve(pan=0){
 sound('suit-valve',{taps:suitTaps,pan});
}
const oltLines={
 'Mina Olt':{
  phone:'Dad? It’s me. Yes, both of us. He’s asleep. I’m going to sit here until he wakes up.',
  name:'That’s my name you’re about to send. Look underneath.',
  disc:'Jori Olt. My brother. He’s a head taller than me. I let the cuffs out while they were sealing the doors.'
 },
 'Jori Olt':{
  signal:'I heard you looking for me. My mike was dead. I squeezed the air valve three times, took a breath, then did it again. They teach us that on the boats.',
  cradle:'Most receivers throw those little pressure drops away. Mina pulled my pattern from the suit. She says you can teach your cradle to listen for it.',
  wash:'Mina brought my cuff back from the wash.',
  pie:'Dad’s still got your plate on the table. Mina says I can have your pie.',
  ferry:'They turned our ferry back. Mina’s asleep under my chair and I can’t feel my left foot. I think she’s lying on it.'
 }
};
function paleSearchJob(){
 if(!atPaleWatch()||p.paleWatch.rescue||p.mission)return null;
 const {hulls,copy}=p.paleWatch;
 const missing=['guard','cruiser1','cruiser2'].find(role=>hulls[role]===0);
 const origin=({guard:'Bellwether',cruiser1:'Downriver',cruiser2:'Mercer'})[missing]||'the lab';
 const clue=copy==='yard'?'The freight crew found a pulse under the yard carrier.':
  copy==='control'?'Control marked a fourth pulse on my copy of the register.':'The rescue desk has one pulse it can’t account for.';
 const steps=[
  {kind:'fieldSurvey',phase:'bearings',text:'Scan three listening posts to locate the suit transmitter.'},
  {kind:'salvage',livePod:true,count:1,targetName:'Escape pod · Suit 16',text:'Tractor the escape pod at the three-bearing fix.'},
  {kind:'dock',fieldHandoff:true,targetName:p.port,text:'Bring the survivor to Pale Reach. Check the suit tag at Dispatch.'}
 ].map(st=>({...st,system:p.system}));
 return {title:'A borrowed suit',kind:'Recon sweep',employer:portOwner(p.port),system:p.system,
  rankRequired:6,reward:4600,paleSearch:origin,fieldSeed:'Pale Reach/suit/'+p.hullRegistry,steps,
  brief:clue+' Suit 16 came off '+origin+'. The woman it belongs to is standing here beside me. Take bearings, bring the pod in on the rescue cradle and find out whose family we should call.'};
}
function paleSearchDesk(){
 const {fieldSurvey:s,def}=p.mission;
 const mina=oltLines['Mina Olt'];
 return '<article class="leftcard section"><span class="eyebrow">Pale Reach / Infirmary</span><h2>A borrowed suit</h2>'+
  '<p>The medic rolls the stretcher through the double doors. The woman at the desk is picking stitches out of the collar.</p>'+
  '<div class="equiprow"><b>Suit 16 · '+esc(def.paleSearch)+'</b><span>Issued to Mina Olt</span></div>'+
  (s.checkedTag?'<p>Under Mina’s tape there’s a brass disc on a thread. “'+mina.disc+'”</p>':
   '<p>The clerk has a notice ready to send to Mina’s family. She asks me for a knife.</p>')+
  (s.badName?'<p role="status">Mina holds out her hand for the knife. “'+mina.name+'”</p>':'')+
  (prefs.voice&&(s.badName||s.checkedTag)?button('Hear Mina again','surveyhandoff:listen','smallBtn'):'')+
  '<div class="actions">'+(s.checkedTag?button('Report Jori safe · '+num(def.reward)+' cr','surveyhandoff:jori','act primary'):
   button('Cut the stitches','surveyhandoff:tag')+button('File the printed name','surveyhandoff:mina'))+'</div></article>';
}
function paleSearchHandoff(action){
 const {fieldSurvey:s,def}=p.mission;
 const mina=oltLines['Mina Olt'];
 if(action==='listen'&&(s.checkedTag||s.badName)){
  AudioDeck.playConversation('Mina Olt',[s.checkedTag?mina.disc:mina.name]);return;
 }
 if(action==='jori'&&s.checkedTag&&!p.paleWatch.rescue){
  p.paleWatch.rescue=def.paleSearch;
  p.lastFieldReport={system:p.system,port:p.port,title:def.title,reward:def.reward,speaker:'Mina Olt, on the family line',
   line:mina.phone};
  log('Pale Reach · Jori Olt came home in his sister’s suit. Mina made the call herself.');
  const invited=p.ashbyInvited;
  progressStage();
  if(invited===p.ashbyInvited)AudioDeck.playConversation('Mina Olt',[mina.phone]);
  return;
 }
 if(s.checkedTag||!['tag','mina'].includes(action))return;
 s.badName=action==='mina';s.checkedTag=action==='tag';
 save();stationPage('dispatch');
 AudioDeck.playConversation('Mina Olt',[s.checkedTag?mina.disc:mina.name]);
}

// Els has the receiving times. Only the missing buoy has the queue delays.
// Store both with the accepted contract so a different visit cannot reroll it.
function noonCopyJob(){
 if(p.slot!=='classic'||p.system!=='Leeds'||p.port!=='Leeds'||p.chapter<4||!p.tobinGift||p.noonCopy||p.mission)return null;
 const fieldSeed='Greyhaven/noon/'+p.hullRegistry,rand=seeded(fieldSeed);
 const keys=surveySamples.bearings,manual=keys[Math.floor(rand()*keys.length)];
 const copies={};
 for(const key of keys){
  const delay=8+Math.floor(rand()*38);
  copies[key]={delay,received:delay-(key===manual?3:0)};
 }
 const greeting=p.lanternInquiry?.delivered?'I got the paper you brought from the mine.':
   p.lanternInquiry?.relay?'I saw your question on the harbour wire.':'Tobin says you knew the man who sent me the weather.';
 const steps=[
  {kind:'fieldSurvey',phase:'bearings',text:'Scan three listening posts for Els Venn. Record the arrival times.'},
  {kind:'fieldSurvey',phase:'source',text:'Locate the weather buoy and scan its delay register.'},
  {kind:'dock',fieldHandoff:true,targetName:p.port,text:'Return to Greyhaven. Compare the three copies with Els at Dispatch.'}
 ].map(step=>({...step,system:p.system}));
 return {title:'Three seconds to noon',kind:'Recon sweep',employer:portOwner(p.port),system:p.system,
  rankRequired:8,reward:4800,noonCopies:copies,fieldSeed,steps,
  brief:'Els Venn · “'+greeting+' The automatic sheets went out at noon. Van Esch used to slip me a line in the last three seconds before the clock struck. Find the buoy that relayed his last report. I’d like to know if he wrote.”'};
}
function noonStamp(copy){return '12:00:'+String(copy.received).padStart(2,'0')}
function noonRegister(key,copy,s){
 const name=surveyNames[key],stamp=noonStamp(copy),sent=copy.received-copy.delay;
 const wound=s.rewound?.includes(key);
 const clock=wound?(sent<0?'11:59:'+String(60+sent).padStart(2,'0'):noonStamp({received:sent})):stamp;
 const turn=(wound?sent:copy.received)*6;
 // Leave the brass witness at receipt time. The white hand travels backwards
 // through noon, even for a delay longer than half a turn.
 const face='<span class="noon-dial" aria-hidden="true" style="--receipt:'+copy.received*6+'deg;--hand:'+turn+'deg">'+
  '<i>60</i><i>15</i><i>30</i><i>45</i><span></span></span>';
 const wind=button(wound?'Reset clock':'Wind back '+copy.delay+' s','surveyhandoff:wind-'+key,'smallBtn',
   (wound?'Reset to receipt time':'Subtract '+copy.delay+' seconds')+' · '+name);
 return '<section data-clock="'+key+'" class="noon-slip'+(s.rejected===key?' printed':'')+'"><div class="noon-head"><b>'+esc(name)+'</b>'+
   '<span>'+stamp+' · '+copy.delay+' s delay</span></div>'+face+
   '<div class="noon-time" aria-live="polite"><small>'+(wound?'Sent':'Received')+'</small> '+clock+'</div>'+
   '<div class="noon-keys">'+wind+button(s.rejected===key?'Printed copy':'Read copy','surveyhandoff:'+key,'smallBtn',
    'Read '+key+' copy',s.rejected===key)+'</div></section>';
}
function noonCopyDesk(m){
 const s=m.fieldSurvey,copies=m.def.noonCopies;
 const head='<article class="leftcard section noon-desk"><span class="eyebrow">Greyhaven / Els Venn</span><h2>'+esc(m.def.title)+'</h2>';
 if(!s.personal)return head+
  '<p>Wind each clock back by the relay delay. Read the copy sent at <b>11:59:57</b>. The brass hand marks when it arrived.</p>'+
  (s.rejected?'<p role="status">'+esc(surveyNames[s.rejected])+' · Sent at noon. Pressure, temperature and a printed signature. Els slides it aside.</p>':'')+
  '<div class="noon-bank">'+surveySamples.bearings.map(key=>noonRegister(key,copies[key],s)).join('')+'</div></article>';
 const copy=copies[s.personal];
 return head+'<div class="noon-paper"><b>'+esc(surveyNames[s.personal])+' · '+noonStamp(copy)+' − '+copy.delay+' s · 11:59:57</b>'+
  '<p>Els, I took the forty cups down and washed the lot today. You were right. It was easier with the radio on.</p></div>'+
  '<p>“Forty people used to come in for the noon reading. He kept laying out their cups.” Els folds the sheet. “The harbour office can have the time if you like. I’ll keep the rest.”</p>'+
  '<p>Els keeps the original either way. Fee · '+num(m.def.reward)+' cr</p><div class="actions">'+
  button('Keep it between us','surveyhandoff:deliver','act primary')+button('File the time with the harbour','surveyhandoff:record')+'</div></article>';
}
function noonCopyHandoff(m,key){
 const s=m.fieldSurvey;
 if(s.personal){
  if(!['deliver','record'].includes(key)||p.noonCopy)return;
  const line=key==='record'?'I’ll walk the time over myself. They’ve been using the arrival bell to set the end of his watch.':
   'I sent him a little radio one winter. He told me it was a waste of batteries.';
  p.noonCopy={post:s.personal,stamp:noonStamp(m.def.noonCopies[s.personal]),filed:key==='record'};
  p.lastFieldReport={system:p.system,port:p.port,title:m.def.title,reward:m.def.reward,speaker:'Els Venn',line};
  log('Els Venn · '+line);progressStage();return;
 }
 if(key?.startsWith('wind-')){
  const post=key.slice(5);
  if(!surveySamples.bearings.includes(post))return;
  const set=new Set(s.rewound);
  if(set.has(post))set.delete(post);else set.add(post);
  s.rewound=[...set];
  const slip=ui.querySelector('[data-clock="'+post+'"]');
  if(slip?.dataset?.clock===post){
   const face=slip.querySelector('.noon-dial'),before=face.style.getPropertyValue('--hand');
   const focused=slip.contains(document.activeElement);
   slip.outerHTML=noonRegister(post,m.def.noonCopies[post],s);
   const changed=ui.querySelector('[data-clock="'+post+'"]');
   changed.style.setProperty('--before',before);changed.classList.add('winding');
   if(focused)changed.querySelector('button').focus({preventScroll:true});
  }else stationPage('dispatch');
  save();return;
 }
 if(!surveySamples.bearings.includes(key))return;
 const copy=m.def.noonCopies[key];
 if(copy.received-copy.delay===-3)s.personal=key;
 else s.rejected=key;
 stationPage('dispatch');save();
}

// The ferry crosses two shallows twenty minutes apart. Read the near end
// at departure and the far end one row later on the recovered strip.
function tideBoardJob(){
 if(p.slot!=='classic'||!p.metHasumi||p.tideBook||p.mission||p.system!=='Kyushu'||p.port!=='Kyushu')return null;
 const fieldSeed='Azure Coast/tide/'+p.hullRegistry,rand=seeded(fieldSeed);
 const peak=1+Math.floor(rand()*3),start=5+Math.floor(rand()*3);
 const tideBoard=Array.from({length:6},(_,i)=>{
  const height=()=>Math.max(12,27-4*Math.abs(i-peak-.5)+Math.floor(rand()*3)-1);
  return {time:'0'+(start+Math.floor(i/3))+':'+['00','20','40'][i%3],west:height(),east:height()};
 });
 const steps=fieldSurveySteps(false).map(step=>({...step,system:p.system}));
 // The regular introduction is about two transports disputing a berth.
 delete steps[0].radio;
 steps[0].text='Scan the time standard above the ferry channel.';
 steps[1].text='Scan both repeaters to find which tide board is out of sync.';
 steps.push({kind:'dock',fieldHandoff:true,system:p.system,targetName:p.port,text:'Take the recorder to Azure Coast. Find a crossing for the school ferry at Dispatch.'});
 return {title:'The shallow crossing',kind:'Survey',employer:portOwner(p.port),system:p.system,
  rankRequired:13,reward:7200,tideBoard,fieldSeed,steps,
  brief:'Neri · Ferry office · “The school boat ran aground on Monday. I had to carry sixteen children over the mud in their good shoes. The boards on the approach lane disagree. Bring me the bad clock’s recorder and help me get them across tomorrow.” Reserve one cargo unit.'};
}
function tideBoardDesk(m){
 const s=m.fieldSurvey,rows=m.def.tideBoard;
 const header='<article class="leftcard section tide-office"><div class="tide-sheet"><span class="eyebrow">Azure Coast / Ferry office</span><h2>'+esc(m.def.title)+'</h2>';
 const model='</div>'+tideTablePanel(m)+'</article>';
 if(s.sailing!=null)return header+'<p>'+rows[s.sailing].time+' · Neri slips the sailing card into the rack. “Turn it over. See the little pencil boat? Captain Kade used to draw one on every card her father checked. Always put herself at the wheel.”</p>'+
  '<p>The new cards go up tonight. Neri holds out the old one.</p><div class="actions">'+
  button('Send it to Kade · '+num(m.def.reward)+' cr','surveyhandoff:kade','act primary')+
  button('Leave it on the school boat · '+num(m.def.reward)+' cr','surveyhandoff:boat')+'</div>'+model;
 const depth=n=>'<td><span style="--depth:'+(100*n/30)+'%">'+(n/10).toFixed(1)+' m</span></td>';
 return header+'<p>Use the corrected '+s.faulty+' strip to test a school run. The boat needs 2.4 m at departure in the west and at landing in the east, one row later.</p>'+
  '<table class="ferry-strip" aria-label="Ramp depths"><thead><tr><th>Time</th><th>West</th><th>East</th><th>Departure</th></tr></thead><tbody>'+
  rows.map((row,i)=>'<tr'+(s.missed===i?' class="tested"':'')+'><th scope="row">'+row.time+'</th>'+depth(row.west)+depth(row.east)+'<td>'+
    (i===rows.length-1?'End of strip':button('Test '+row.time,'surveyhandoff:sail'+i,'smallBtn'))+'</td></tr>').join('')+'</tbody></table>'+model;
}
function tideBoardHandoff(m,key){
 if(p.tideBook)return;
 const s=m.fieldSurvey,rows=m.def.tideBoard;
 if(s.sailing==null){
  const i=rows.findIndex((row,n)=>key==='sail'+n);
  if(i<0||!rows[i+1])return;
  if(tideTrial(rows,i).failure)s.missed=i;
  else {s.sailing=i;delete s.missed}
  stationPage('dispatch');save();
  $('#tide-trial')?.scrollIntoView?.({block:'nearest',behavior:'instant'});
  return;
 }
 if(!['kade','boat'].includes(key))return;
 const time=rows[s.sailing].time;
 const line=key==='boat'?'I’ll put it under the glass by the wheel. They take turns up there, two children a day.':
  'I put it in the captain’s pigeonhole. Funny how I still think of that as her father’s box.';
 p.tideBook={time,card:key,relay:s.faulty};
 p.lastFieldReport={system:p.system,port:p.port,title:m.def.title,reward:m.def.reward,speaker:'Neri',line};
 log('School ferry · '+time+' from the west ramp. '+line);progressStage();
}
function tideLetterWaiting(){
 return p.tideBook&&!p.tideBook.letter&&p.system==='New Tokyo'&&p.port==='Shinagawa Station';
}
function tideLetter(){
 return p.tideBook.card==='boat'?
  'Neri · “Sixteen dry pairs of shoes. There’s a second boat on the card now. Little Toma drew a tug alongside in case she ever needs a tow.”':
  'Kade · “You see the funny little mark under the hull? Dad put that there. I’d drawn the ferry all the way across and forgotten to put the water in.”';
}
