'use strict';

// Sight line from the university's teaching boat. Keep both bodies above
// the lane plane. A direct flight between the two border gates stays clear.
const daybell={name:'Daybell',pos:[8000,18500,3800],radius:6600,atmosphere:12100,
 lethalRadius:10400,edge:.09,damage:140,photosphere:true,color:'#ffcf88',texture:'yellowStar',
 note:'Ruth taught me to watch the edge. The amber light goes out even while the long threads above the surface stay bright.'};
const chalkFix=[-12200,2200,33100];
const chalkMoon={name:'Chalk',pos:V.mix(chalkFix,daybell.pos,.46),radius:3300,atmosphere:4040,
 lethalRadius:3590,edge:.07,damage:100,texture:'blueMoon',
 note:'I can make out the big white bowl from the university. From the teaching boat’s old mooring the whole moon turns black.'};
const inkMoon={name:'Inkpot',pos:[-32450,6900,56100],radius:5100,atmosphere:5940,
 lethalRadius:5430,edge:.06,damage:110,texture:'redMoon',
 note:'Behind the last lecture hall a second moon comes up over the campus rim. The night class traces its hot seams through red glass.'};
const scholarSky=[daybell,chalkMoon,inkMoon];
function chartedScholarSky(){return p.system==='Cambridge'&&!!p.scholarSky}
function daybellMesh(){return stellarPhotosphere(daybell,'Cambridge',[1,.76,.38])}
function placeScholarSky(restore,arrival){
 if(p.system!=='Cambridge'||!p.scholarsHorizon||!p.scholarsReachSurvey)return;
 // A prior save can have the 44 km world but no moons. Defer its first
 // survey until a landing or a clean arrival, including during an escort.
 if(!p.scholarSky&&!p.port&&!arrival&&(p.mission||restore&&p.loc))return;
 p.scholarSky=1;
 for(const body of scholarSky){
  const star=body===daybell;
  add('planet',body.name,body.pos.slice(),{scholarBody:true,daybell:star,uninhabited:true,
   r:body.radius,scale:body.radius,avoidRadius:body.atmosphere,texture:body.texture,
   spin:star?0:.91,spinRate:star?0:body===chalkMoon?.00056:-.00029,
   surveyRange:star?body.atmosphere+1350:body.radius+1450,surveySurface:!star});
 }
 // Environment setup runs before the final landing ring is placed.
 // Add these envelopes once both the surface and the ring are final.
 placeScholarHeat();
}
function placeScholarHeat(){
 const home=laneRoutePort('Cambridge');
 if(!chartedScholarSky()||!home?.orbitalChart)return;
 const surface={name:home.name,pos:home.pos,atmosphere:home.r+1100,lethalRadius:home.r+480,edge:.01,damage:120};
 home.avoidRadius=surface.atmosphere;
 scholarLighting.bodies=[chalkMoon,inkMoon,{pos:home.pos,radius:home.r}];
 for(const body of [...scholarSky,surface]){
  if(hazardZones.some(z=>z.star&&z.name===body.name))continue;
  hazardZones.push({name:body.name,kind:body===daybell?'stellar atmosphere':'planetary atmosphere',
   pos:body.pos,r:body.atmosphere,star:body});
 }
}

// The school boat photographed one eclipse from three stations on the
// same baseline. A survey mount tracks Daybell independently of the helm.
const chalkBaseline=V.unit(V.cross([0,1,0],V.sub(daybell.pos,chalkFix)));
const chalkStations=['West crescent','Black glass','East crescent'];
// Fraction of Daybell's disc visible from a point on the flight path.
// Work in apparent radii, including partial overlap on both sides of the
// shadow. The glass, the telescope and nearby ships share the same sky.
function daybellFraction(d,r){
 if(d>=1+r)return 1;
 if(d<=Math.abs(1-r))return r>=1?0:1-r*r;
 const a=clamp((d*d+1-r*r)/(2*d),-1,1),b=clamp((d-a)/r,-1,1);
 const blocked=Math.acos(a)+r*r*Math.acos(b)-d*Math.sqrt(1-a*a);
 return clamp(1-blocked/Math.PI,0,1);
}
const scholarLighting={
 bodies:[chalkMoon,inkMoon],
 sample(pos,linear){
  return sampleDiscLight(pos,linear,daybell,this.bodies,
   linear?[.048,.069,.11]:[.22,.26,.33],linear?[1,.786,.484]:[1,.89,.70]);
 }
};
function sampleDiscLight(pos,linear,source,bodies,sky,key){
  const ray=V.sub(source.pos,pos),length=V.len(ray),axis=V.unit(ray);
  let direct=1;
  for(const body of bodies){
   const delta=V.sub(body.pos,pos),z=V.dot(delta,axis);
   if(z<=0||z>=length||length<=source.radius)continue;
   const m2=V.dot(delta,delta),r=body.radius;
   // Most contacts miss even the wide edge of the penumbra.
   if(m2<=r*r||m2-z*z>(r+z*source.radius/length)**2*1.6)continue;
   const f=chalkReading(pos,body,source);
   if(f.phase!=='Open')direct=Math.min(direct,daybellFraction(Math.hypot(f.x,f.y),f.r));
  }
  return {ambient:sky,rays:[{axis,rgb:V.mul(key,linear?direct:Math.sqrt(direct))}]};
}
function chalkReading(pos,body=chalkMoon,source=daybell){
 const star=V.sub(source.pos,pos),moon=V.sub(body.pos,pos);
 const s=V.unit(star),m=V.unit(moon),y=V.unit(V.cross(s,chalkBaseline)),x=V.cross(y,s);
 const solar=Math.asin(Math.min(1,source.radius/V.len(star)));
 const lunar=Math.asin(Math.min(1,body.radius/V.len(moon)));
 const separation=Math.acos(clamp(V.dot(s,m),-1,1)),angle=Math.atan2(V.dot(y,m),V.dot(x,m));
 const offset=separation/solar,r=lunar/solar;
 const behind=V.len(moon)>=V.len(star);
 return {x:Math.cos(angle)*offset,y:Math.sin(angle)*offset,r,
  phase:behind||offset>=1+r?'Open':r>=1+offset?'Total':offset+r<=1?'Annular':'Partial'};
}
function chalkStrips(){
 const frames=p.chalkClass?.frames;
 if(!frames?.length)return '';
 return '<div style="display:flex;gap:5px">'+frames.map((f,i)=>{
  const cx=(60+f.x*25).toFixed(2),cy=(44-f.y*25).toFixed(2);
  return '<svg width="132" viewBox="0 0 120 104" role="img" aria-label="'+chalkStations[i]+' · '+esc(f.phase)+'">'+
   '<rect width="120" height="104" rx="3" fill="#081523"/><g fill="none" stroke="#f9b967">'+
   '<circle cx="60" cy="44" r="30" opacity=".24"/><circle cx="60" cy="44" r="33" opacity=".12"/></g>'+
   '<circle cx="60" cy="44" r="25" fill="#ffda88"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(25*f.r).toFixed(2)+'" fill="#081523"/>'+
   '<path d="M8 14V8H14 M106 8H112V14 M8 75V81H14 M106 81H112V75" stroke="#7297ad" fill="none"/>'+
   '<text x="60" y="96" font-size="10" text-anchor="middle" fill="#d5e6ed">'+chalkStations[i]+'</text></svg>';
 }).join('')+'</div>';
}
function chalkOpen(){return chartedScholarSky()&&campusTrafficActive()&&!p.mission}
function placeChalkMark(){
 const i=p.chalkClass?.frames.length;
 if(!chalkOpen()||!(i<3)||world.some(e=>!e.dead&&e.chalkCamera))return;
 add('waypoint',chalkStations[i]+' · telescope',V.add(chalkFix,V.mul(chalkBaseline,(1-i)*4300)),{chalkCamera:true,r:5});
}
function chalkTarget(){
 const s=p.chalkClass;
 if(!s||s.taught||!chalkOpen()||routeEnd||flight.localCourse)return null;
 return s.frames.length===3?laneRoutePort('Cambridge'):world.find(e=>e.chalkCamera&&!e.dead);
}
function chalkOrders(){
 const mark=chalkTarget();if(!mark)return;
 if(!mark.chalkCamera)return ['Three strips of daylight','Dock at the university · Return the plates on the concourse'];
 const title=chalkStations[p.chalkClass.frames.length]+' · '+chalkReading(flight.pos).phase+' eclipse';
 if(focusId!==mark.id||dist(mark.pos,flight.pos)>150)return [title,'Objective (N) · Go To (F2) · Scan (O) within 150 m'];
 return [title,V.len(flight.vel)>=30?'Slow below 30 m/s to settle the telescope':'Scan (O) to expose the plate'];
}
function chalkNote(){
 const s=p.chalkClass;
 if(s.taught)return 'Ruth let Elsie hold the three prints up to the lamp. “So when the sun went out,” she said, “it was still on in the next street.”';
 if(s.frames.length===3)return 'Both crescents and a sliver of corona. Bring the negatives to Ruth on the university concourse.';
 return 'The telescope tracks Daybell for you. Launch, select '+chalkStations[s.frames.length]+' with Objective (N), then Go To (F2). Scan (O) within 150 m below 30 m/s. Repeat at all three marks. The Pilot log keeps each exposure.';
}
function chalkDesk(){
 if(!chalkOpen()||p.port!=='Cambridge')return '';
 const s=p.chalkClass;
 const text=s?controlText(chalkNote()):'“Elsie says an eclipse puts the whole system to bed. I want to show her how narrow the shadow is. Can you fly the teaching boat’s old line? One exposure on either side and one right in the dark. I’ve got 2,400 credits in the field fund.”';
 const action=!s?button('Take Ruth’s telescope','chalk:take','act'):s.frames.length===3&&!s.taught?button('Develop the plates with Ruth','chalk:teach','act'):'';
 return '<article class="leftcard section"><span class="eyebrow">Ruth Denby · Night school</span><h2>Three strips of daylight</h2><p>'+esc(text)+'</p>'+chalkStrips()+action+'</article>';
}
function chalkLog(){
 if(!p.chalkClass||p.chalkClass.taught)return '';
 const mark=!p.port&&chalkTarget();
 return '<article class="card"><h3>Three strips of daylight · Scholar’s Reach</h3>'+chalkStrips()+
  '<p>'+esc(controlText(chalkNote()))+'</p>'+(mark?button('Select '+DisplayNames.text(mark.name),'chalk:select','act'):'')+'</article>';
}
function chalkAction(key){
 if(key==='select'&&mode==='menu'&&page==='log'&&!p.port&&!warp&&!transit&&!flight.sequence){
  const goal=chalkTarget();
  if(goal){focusId=goal.id;enterFlight(true,true);notify(goal.name)}
  return;
 }
 if(mode!=='station'||lastPortTab!=='concourse'||!chalkDesk())return;
 const s=p.chalkClass;
 if(key==='take'&&!s){p.chalkClass={frames:[]};placeChalkMark()}
 else if(key==='teach'&&s?.frames.length===3&&!s.taught){
  s.taught=true;p.credits+=2400;notify('Field fund · 2,400 cr');
 }else return;
 log('Three strips of daylight · '+chalkNote());save();stationPage('concourse');
}
function scanChalkMark(e){
 if(!e.chalkCamera)return false;
 if(mode!=='flight'||transit||warp||flight.sequence||e!==chalkTarget())return true;
 if(dist(e.pos,flight.pos)>150){notify('Move within 150 m of the telescope mark');return true}
 if(V.len(flight.vel)>=30){notify('Slow below 30 m/s for a steady exposure');return true}
 const shot=chalkReading(flight.pos),frames=p.chalkClass.frames;
 if(shot.phase!==(frames.length===1?'Total':'Partial')){
  notify('The lunar edge is outside the guide · Move closer to the mark');return true;
 }
 frames.push(shot);
 for(const body of [daybell,chalkMoon])observeContact(laneRoutePort(body.name),'Night school telescope');
 if(flight.auto===e.id)manualFlight(false);
 e.dead=true;placeChalkMark();
 focusId=chalkTarget()?.id??null;sound('scan');
 notify(frames.length===3?'Three plates exposed · Return to the university':shot.phase+' eclipse recorded · Go To '+chalkStations[frames.length]);
 log(e.name+' · '+shot.phase+' eclipse');save();return true;
}

// Project the two apparent discs into the telescope's own field stop.
// The orbiting camera can track the star even while the pilot steers.
function drawChalkFinder(w,h,g,visible,occupied){
 if(!p.chalkClass||flight.sequence||transit||warp||!target()?.chalkCamera||target()!==chalkTarget())return;
 const radius=clamp(Math.min(w,h)*.074,26,58),margin=radius+8;
 const slot=[[.72,.33],[.28,.33],[.64,.30],[.36,.30]].find(([x,y])=>
  !visible||visible(w*x,h*y,margin,margin+10));
 if(!slot)return;
 const x=w*slot[0],y=h*slot[1],f=chalkReading(flight.pos),disc=radius*.52;
 const steady=dist(flight.pos,target().pos)<=150&&V.len(flight.vel)<30;
 const circle=(dx,dy,r)=>{g.beginPath();g.arc(x+dx,y+dy,r,0,Math.PI*2)};
 g.save();
 circle(0,0,radius);g.fillStyle='rgba(5,16,28,.83)';g.fill();
 g.save();g.clip();
 const halo=g.createRadialGradient(x,y,disc*.8,x,y,radius);
 halo.addColorStop(0,'#fff5bf');halo.addColorStop(.32,'#ef9f4285');halo.addColorStop(1,'#c66f1c00');
 g.fillStyle=halo;g.fillRect(x-radius,y-radius,radius*2,radius*2);
 circle(0,0,disc);g.fillStyle='#ffdd92';g.fill();
 if(f.phase!=='Open'){
  circle(disc*f.x,-disc*f.y,disc*f.r);g.fillStyle='#091421';g.fill();
  g.strokeStyle='#90867877';g.lineWidth=.8;g.stroke();
 }
 g.restore();
 g.strokeStyle=steady?'#9fffee':'#84c8d4bb';g.lineWidth=1;circle(0,0,radius);g.stroke();
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6,dx=Math.cos(angle),dy=Math.sin(angle);
  g.beginPath();g.moveTo(x+dx*(radius-3),y+dy*(radius-3));
  g.lineTo(x+dx*(radius+(i%3?1:5)),y+dy*(radius+(i%3?1:5)));g.stroke();
 }
 g.fillStyle=steady?'#9fffee':'#d4e7f3';g.textAlign='center';g.font='bold 11px ui-monospace,monospace';
 projectedText(g,steady?'SCAN':'PLATE '+(p.chalkClass.frames.length+1)+'/3',x,y+radius+16);
 g.restore();
 occupied.push({x,y:y+6,half:margin,clearance:radius*2+22});
}
