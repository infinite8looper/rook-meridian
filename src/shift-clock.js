'use strict';

// The balance on a shift clock stopped in the middle of a rescue.
// Room temperature readings would lose the frost and volatile traces.
// Take the spectrum at the tractor throat while the sample comes aboard.
const clockFields=[
 {name:'Greywether Drift',good:'Niobium',mark:'An alloy tooth',line:'The curl caught in the spring matches Greywether alloy. Nell filed a tooth by hand. It fits.'},
 {name:'Lampblack Bank',good:'Hydrocarbons',mark:'A trace of oil',line:'Lampblack oil in the bearing. A dirty fix, but it would have kept the wheel turning for hours.'},
 {name:'Washhouse Shelf',good:'Water',mark:'A ring of salt',line:'Washhouse salt under the hands in a perfect arc. The clock was running when the rescue pump flooded the cabinet.'}
];
function clockOpen(){return chartedGreyhavenSky()&&surveyPilotEligible()&&!p.mission}
function clockPending(){
 const s=p.shiftClock;
 return s&&!s.choice&&clockOpen()?clockFields.filter(q=>!s.samples.includes(q.name)):[];
}
function placeClockMarks(){
 for(const job of clockPending()){
  if(world.some(e=>!e.dead&&e.clockField===job.name))continue;
  const f=liveMining.find(q=>q.field===job.name);
  if(f)add('waypoint',job.name+' · assay',f.pos.slice(),{clockField:job.name,r:6});
 }
}
function clockMark(){
 const s=p.shiftClock;
 if(!s||s.choice||!clockOpen()||routeEnd)return;
 const fields=clockPending();
 if(!fields.length)return laneRoutePort('Leeds');
 const current=fields.find(q=>q.name===s.next)||fields[0];
 return world.find(e=>!e.dead&&e.clockField===current.name);
}
function clockRock(name){
 const candidates=world.filter(q=>q.miningDrifter===name&&!q.dead&&q.ore>0&&sensorVisible(q));
 const forward=flight.direction[2],rating=q=>{
  const d=V.sub(q.pos,flight.pos);
  return V.len(d)-120*V.dot(V.unit(d),forward);
 };
 return candidates.sort((a,b)=>rating(a)-rating(b))[0];
}
function clockOrders(){
 const mark=clockMark();if(!mark)return;
 if(!mark.clockField)return ['Soot on the clock','Dock at Greyhaven · Meet the timekeeper on the concourse'];
 const title=mark.clockField+' · '+p.shiftClock.samples.length+'/3 spectra';
 if(load()>=holdSize())return [title,'Free a cargo space before taking a sample'];
 if(world.some(q=>q.assaySource===mark.clockField&&!q.dead&&inTractorRange(q)))return [title,'Tractor the fragment (B)'];
 if(target()?.miningDrifter===mark.clockField&&target().ore>0)return [title,flight.autoMode==='track'&&flight.auto===focusId?
  'Fire at the cyan circle (J) · Tractor (B)':'Track (F2) · Aim at cyan circle · Fire (J) · Tractor (B)'];
 if(flight.miningDrift?.site.field===mark.clockField)return [title,'Select Objective (N) · Scan (O) for a rich fragment'];
 return [title,'Pilot log · Plot to the field, or use Objective (N) and Go To (F2)'];
}
function scanClockField(t){
 if(!t.clockField)return false;
 if(!clockOpen()||transit||warp||flight.sequence)return true;
 const s=p.shiftClock;
 if(!s||s.choice)return true;
 s.next=t.clockField;
 if(flight.miningDrift?.site.field!==s.next){notify('Enter '+s.next+' before scanning');return true}
 manualFlight(false);flight.throttle=0;
 const rock=clockRock(s.next);
 sound('scan');
 if(rock){
  focusId=rock.id;
  notify('Rich '+rock.good+' contact · Track (F2) or aim at the cyan circle, fire (J) and tractor (B)',5500);
 }else notify('No rich contact · Move through the field and scan again',4000);
 return true;
}
function clockSample(e){
 if(!e.assaySource)return;
 const job=clockPending().find(f=>f.name===e.assaySource&&e.good===f.good);
 if(!job)return;
 const s=p.shiftClock;
 s.samples.push(job.name);
 const flag=world.find(q=>!q.dead&&q.clockField===job.name);
 if(flag){
  if(flight.auto===flag.id||flight.localCourse?.destination===flag.id){manualFlight(false);flight.throttle=0}
  flag.dead=true;
 }
 if(s.next===job.name)delete s.next;
 log('Soot on the clock · '+job.mark+' · '+job.line);
 notify(s.samples.length===3?'Three spectra · Return to the Greyhaven concourse':job.mark+' · Spectrum '+s.samples.length+' of 3 · Pilot log for the next field',5500);
 save();
}
function clockNotes(){
 const s=p.shiftClock;
 if(s?.choice==='crew')return 'Iven · The crew got their missing hours. Nell came in to sign and left her thumbprint right over my name. She always did press too hard.';
 if(s?.choice==='wall')return 'Iven · We hung the stopped clock over the pay window. By morning there were forty names chalked underneath. The office opened the books before lunch.';
 if(s?.samples.length===3)return 'Iven · The bosses blamed my daughter and docked the crew four hours. She kept it running until the water came through. Should we send the readings straight to payroll, or put the clock up where the whole shift can see it?';
 return 'Iven · They’re taking the washhouse clock apart tomorrow. It stopped the night the pump crew went back for my Nell. They blame her repair. There’s grit under the glass. My scope can compare it to fresh cuts from the three workings. Will you take it up?';
}
function clockSheet(){
 const s=p.shiftClock;
 return (s?.samples||[]).map(name=>{
  const job=clockFields.find(q=>q.name===name);
  return job?'<p><b>'+job.mark+'</b> · '+job.line+'</p>':'';
 }).join('');
}
function clockDesk(){
 if(!clockOpen()||!['Leeds','Stokes Mining Station'].includes(p.port))return '';
 const s=p.shiftClock;
 let controls='';
 if(!s)controls=button('Take the clock · 5,200 cr on return','clock:take','act');
 else if(!s.choice&&s.samples.length===3)controls=p.port==='Leeds'?
  button('Send the readings to payroll','clock:crew','act')+button('Hang the clock at the pay window','clock:wall','smallBtn'):
  '<p>Meet Iven at the Greyhaven planetary concourse.</p>';
 else if(!s.choice)controls=button('Read the sample list','log','act');
 return '<article class="leftcard section"><span class="eyebrow">Iven Moss · Timekeeper</span><h2>Soot on the clock</h2><p>'+
  esc(clockNotes())+'</p>'+clockSheet()+(!s?'<p>Leave five spaces for the full haul. One fragment per field is enough for a reading. Launch and plot each field in the Pilot log. Bring the readings back to Greyhaven and keep the cargo.</p>':'')+controls+'</article>';
}
function clockLog(){
 const s=p.shiftClock;if(!s||s.choice)return '';
 const fields=clockPending(),travel=clockOpen()&&!routeEnd&&!p.port&&!transit&&!warp&&!flight.sequence;
 const rows=fields.map(q=>travel?button('Plot '+q.name+' · '+q.good,'clock:'+clockFields.indexOf(q),'smallBtn'):'<p>'+q.name+' · '+q.good+'</p>');
 if(travel&&!fields.length)rows.push(button('Return to Greyhaven','clock:home','act'));
 const instructions=p.system!=='Leeds'?'Return to Greyhaven to continue.':!clockOpen()?'Finish the current assignment to resume sampling.':
  routeEnd?'Finish or clear your plotted route to resume sampling.':!fields.length?'Take the three readings to Iven on the planetary concourse.':
  'Enter each field. Use Objective (N) and Scan (O) to select a rich rock. Track (F2) or steer by hand. Fire at the cyan circle (J), then tractor the fragments (B). Short on space? Select one fragment and use Tractor target (Shift+B). You can sell it after the reading.';
 return '<details class="freight-bills" open><summary>Soot on the clock · '+s.samples.length+' of 3</summary><section>'+esc(flightHint(instructions))+
  '<div class="actions">'+rows.join('')+'</div>'+clockSheet()+'</section></details>';
}
function clockAction(key){
 if(!clockOpen()||transit||warp||flight.sequence)return;
 const s=p.shiftClock;
 if(mode==='menu'&&page==='log'&&!routeEnd&&!p.port&&s&&!s.choice){
  const f=clockFields[key];
  if(f&&clockPending().includes(f))s.next=f.name;
  else if(key!=='home'||s.samples.length!==3)return;
  const target=clockMark();if(!target)return;
  p.greyhavenWatch='clock';
  stack.length=0;enterFlight();
  plotLocalCourse(target,key==='home');return;
 }
 if(mode!=='station'||lastPortTab!=='concourse'||!clockDesk())return;
 if(key==='take'&&!s){p.greyhavenWatch='clock';p.shiftClock={samples:[]};placeClockMarks()}
 else if(['crew','wall'].includes(key)&&s?.samples.length===3&&!s.choice&&p.port==='Leeds'){
  s.choice=key;p.credits+=5200;notify('Timekeeper’s fee · 5,200 cr');
 }else return;
 log('Soot on the clock · '+clockNotes());save();stationPage('concourse');
}
