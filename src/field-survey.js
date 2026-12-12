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
  return add('salvage',surveyNames.recorder,recorderPosition(relay,s.ejectAge||0),{r:3,scale:relay.scale,mission:true,surveyRecorder:true,yaw:relay.yaw,pitch:relay.pitch});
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
function surveyOrders(){
 const st=step(),s=p.mission.fieldSurvey,e=target(),sampling=flight.surveySample;
 if(!s)return [st.text,'Select the marked site and engage Go To.'];
 if(sampling&&e?.id===sampling.id)return ['Reading '+e.name,'Keep within '+surveyReach+' m · '+Math.min(99,Math.floor(100*sampling.time/surveySeconds))+'% integrated'];
 if(st.phase==='source'&&!s.acquired)return ['Fly to the carrier intersection.','Three bearings plotted · search within 1.2 km for the weather buoy.'];
 if(st.phase==='recover')return [st.text,'Select the recorder · Go To, then Tractor target.'];
 if(st.phase==='isolate')return [st.text,'Standard '+surveyClock(s,'standard')+' ±0.05 · West '+surveyClock(s,'west')+' · East '+surveyClock(s,'east')];
 const sites=surveySamples[st.phase],read=sites.filter(key=>s.readings[key]).length;
 return [st.text,(sites.length>1?read+' / '+sites.length+' recorded · ':'')+'Go To a site, then Scan within '+surveyReach+' m.'];
}

function operateSurvey(e,isolate=false){
 const st=step(),s=p.mission?.fieldSurvey,key=e.surveySite;
 if(st?.kind!=='fieldSurvey'||!s||!world.includes(e)||e.dead)return;
 if(dist(flight.pos,e.pos)>surveyReach){notify('Outside receiver range · use Go To, then Scan within '+surveyReach+' m.');return}
 if(st.phase==='isolate'&&isolate&&surveySamples.isolate.includes(key)){
  if(key!==s.faulty){notify(e.name+' is within tolerance. Compare the two readings under Orders.',5000);return}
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
  if(relay&&pod?.surveyRecorder){s.ejectAge=Math.min(2.5,s.ejectAge+dt);pod.pos=recorderPosition(relay,s.ejectAge)}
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
 s.readings[key]=reading;const receipt=e.name+' · '+reading;log(receipt);sound('scan');
 const pending=world.filter(q=>surveySamples[st.phase].includes(q.surveySite)&&!s.readings[q.surveySite]);
 if(pending.length){focusId=objectiveId=nearest(pending).id;save()}
 else{
  if(st.phase==='bearings'){s.fix=surveyFix(s);log('Three-bearing intersection plotted in the navigation computer.')}
  progressStage();
 }
 notify(key==='source'&&surveyPost()&&!surveyPost().lost?'Archive recovered · Nav → Field receiver to send the forecast ahead.':receipt,6000);
}
function recoverSurveyRecorder(e){
 const m=p.mission;
 if(step()?.phase!=='recover'||!m?.fieldSurvey||e.dead||!world.includes(e))return;
 if(load()>=holdSize()){notify('Cargo hold full · free one unit for the sealed timing recorder.');return}
 observeContact(e,'Tractor recovery');m.fieldSurvey.recorder=true;e.dead=true;tractorEffect(e);sound('tractor');log('Timing recorder secured in the cargo hold.');progressStage();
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
 const lamp=V.add(e.pos,V.mul(V.basis(e.yaw,e.pitch)[1],e.scale*1.14)),reading=flight.surveySample?.id===e.id;
 r.glow(lamp,reading?'#9dffdb':'#ffcf83',e.scale*(.4+.25*Math.sin(t*(reading?7:2))));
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
 const e=world.find(q=>!q.dead&&(q.surveySite===key||key==='source'&&q.surveyFix||key==='recorder'&&q.surveyRecorder));
 if(e)maneuver('goto',e);
}
function surveyReceiverHTML(){
 const s=p.mission.fieldSurvey,st=step();
 const sites=surveySamples[st.phase]||[];
 const live=st.phase==='recover'?['recorder']:sites;
 const keys=[...new Set([...live,...Object.keys(s.readings)])];
 const rows=keys.map(key=>{
  const enabled=live.includes(key)&&p.system===p.mission.system;
  const name=key==='source'&&!s.acquired?'Carrier intersection':surveyNames[key];
  const label=enabled?button(name,'surveyplot:'+key,'receiver-site','Go To '+name):'<span>'+esc(name)+'</span>';
  return '<div class="receiver-row">'+label+'<span>'+esc(s.readings[key]||(key==='recorder'?'1 cargo unit':'Awaiting reading'))+'</span></div>';
 }).join('');
 const action=p.system!==p.mission.system?consoleControl('Select route gate','KeyN'):st.phase==='isolate'?consoleControl('Release selected recorder','KeyE'):st.phase==='recover'?consoleControl('Tractor recorder','tractorone'):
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
 if(e?.surveySite||e?.surveyFix||e?.surveyRecorder)return e.name+' · '+displayDistance(dist(e.pos,flight.pos));
 return 'Select a site';
}

function updateSurveyReceiver(host){
 host.querySelector('[data-sample-state]').textContent=surveyReceiverStatus();
 const control=host.querySelector('.receiver-action button'),e=target();
 if(control.dataset.action==='flightcmd:KeyN')return;
 const recovery=step()?.phase==='recover';
 control.disabled=recovery?(!e?.surveyRecorder||dist(e.pos,flight.pos)>fieldRange(e)):
  (!surveySamples[step()?.phase]?.includes(e?.surveySite)||dist(e.pos,flight.pos)>surveyReach||flight.surveySample?.id===e.id);
}

function surveyDeskReady(){
 const m=p.mission,st=step();
 if(!st?.fieldHandoff||!m?.fieldSurvey||p.system!==m.system||p.port!==st.targetName)return false;
 return m.def.kind==='Survey'?m.fieldSurvey.recorder:!!m.fieldSurvey.readings.source;
}
function surveyDeskBody(){
 const m=p.mission,s=m.fieldSurvey,clock=m.def.kind==='Survey';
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
 return '<article class="leftcard"><span class="eyebrow">Last field report · '+num(receipt.reward)+' cr paid</span><h2>'+esc(receipt.title)+'</h2><p>Lane control · “'+esc(receipt.line)+'”</p></article>';
}
