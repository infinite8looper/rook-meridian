'use strict';
function cameraQuaternion(b){const m00=b[0][0],m01=b[1][0],m02=b[2][0],m10=b[0][1],m11=b[1][1],m12=b[2][1],m20=b[0][2],m21=b[1][2],m22=b[2][2],trace=m00+m11+m22;let q,s;
 if(trace>0){s=Math.sqrt(trace+1)*2;q=[(m21-m12)/s,(m02-m20)/s,(m10-m01)/s,s/4]}
 else if(m00>m11&&m00>m22){s=Math.sqrt(1+m00-m11-m22)*2;q=[s/4,(m01+m10)/s,(m02+m20)/s,(m21-m12)/s]}
 else if(m11>m22){s=Math.sqrt(1+m11-m00-m22)*2;q=[(m01+m10)/s,s/4,(m12+m21)/s,(m02-m20)/s]}
 else{s=Math.sqrt(1+m22-m00-m11)*2;q=[(m02+m20)/s,(m12+m21)/s,s/4,(m10-m01)/s]}
 const n=Math.hypot(...q);return q.map(v=>v/n);
}
function cameraBasis(q){const [x,y,z,w]=q;return [[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)],[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]]}
function blendCamera(a,b,t){if(t<=0)return {eye:a.eye.slice(),basis:a.basis.map(v=>v.slice()),fov:a.fov};if(t>=1)return {eye:b.eye.slice(),basis:b.basis.map(v=>v.slice()),fov:b.fov};
 const qa=cameraQuaternion(a.basis);let qb=cameraQuaternion(b.basis),dot=qa.reduce((sum,v,i)=>sum+v*qb[i],0);if(dot<0){qb=qb.map(v=>-v);dot=-dot}
 let q;if(dot>.9995)q=qa.map((v,i)=>v+(qb[i]-v)*t);else{const angle=Math.acos(clamp(dot,-1,1)),den=Math.sin(angle),wa=Math.sin((1-t)*angle)/den,wb=Math.sin(t*angle)/den;q=qa.map((v,i)=>v*wa+qb[i]*wb)}
 const n=Math.hypot(...q);return {eye:V.mix(a.eye,b.eye,t),basis:cameraBasis(q.map(v=>v/n)),fov:a.fov+(b.fov-a.fov)*t};
}

function custodyCameraActive(){
 const s=p?.mission?.customs;
 if(s?.phase!=='statement'||p.mission.system!==p.system||s.manualCamera||s.time>=16)return false;
 const craft=watchShip('survey');return !!craft&&dist(craft.pos,flight.pos)<1200;
}
function cordonCameraActive(){
 const s=p?.mission?.escapeFlight;
 return !!(p?.hearthSurvey&&s?.phase==='launch'&&!s.manualCamera&&s.flybyAt!=null&&s.age-s.flybyAt<7&&escapeShip('Kite0'));
}
function cordonCamera(){
 const s=escapeState(),lead=escapeShip('Kite0'),home=laneRoutePort('Manhattan');
 // A remote camera tracks Kite One's starboard side. Both cuts are local
 // to the feed so the view never sweeps through intervening ships.
 const t=clamp((s.age-s.flybyAt)/7,0,1),u=smoothStep(t);
 const outward=V.unit(V.sub(lead.pos,home.pos)),forward=V.basis(lead.yaw,lead.pitch)[2];
 const side=V.unit(V.cross(outward,forward)),along=V.cross(side,outward);
 const point=(x,y,z)=>mountToWorld([x,y,z],lead.pos,[side,outward,along],1);
 const range=28.4-4.3*u,angle=.73-.34*u;
 const eye=point(Math.cos(angle)*range,.34*range,Math.sin(angle)*range);
 const {clientWidth:w,clientHeight:h}=renderer.canvas,aspect=w/h||16/9;
 // Leave the foreground wing clear of two or three lines of radio text.
 const gutter=h?1+clamp((700-h)/800,0,.52):1;
 const fov=2*Math.atan(.403*Math.max(gutter,16/9/aspect));
 const aim=point(0,-2.62,-5.1);
 return {...lookAt(eye,aim,fov,V.add(outward,V.mul(along,-.105))),kite:true};
}
function cordonLight(linear){
 // Low sunlight on the starboard plating and blue fill from Hearth.
 const lamps={ambient:[.082,.101,.149],rays:[
  {axis:V.unit([-.44,.27,-.85]),rgb:[1.75,1.02,.55]},
  {axis:V.unit([.83,-.55,.06]),rgb:[.30,.41,.64]}
 ]};
 if(!linear){
  lamps.ambient=lamps.ambient.map(Math.sqrt);
  for(const r of lamps.rays)r.rgb=r.rgb.map(v=>Math.sqrt(v)*.74);
 }
 // Local fill follows the formation. Preserve Hearth's own solar lighting.
 const center=escapeShip('Kite0').pos;
 return {sample:pos=>V.len(V.sub(pos,center))<450?lamps:null};
}
function digCameraActive(){
 const s=p?.mission?.expeditionState;
 return s?.leg==='field'&&s.phase==='reveal'&&s.digWing&&!s.digListening&&!s.manualCamera&&p.mission.system===p.system;
}
function digCamera(chase){
 const s=p.mission.expeditionState,wing=expeditionShip('fighter1');
 if(!wing)return chase;
 const aim=V.add(wing.pos,[20,0,5]),outside=V.unit(V.sub(aim,chartOrigin(laneRoutePort('Sprague'))));
 const drift=smoothStep(clamp(s.age/12,0,1));
 const height=p.goldenHorizon?49:12;
 const eye=V.add(aim,V.add(V.mul(outside,134-18*drift),[48-42*drift,height+9*drift,0]));
 const shot=frameFlightGroup(lookAt(eye,aim,.92),expeditionHostiles());
 return blendCamera(chase,shot,smoothStep(clamp(s.age/.85,0,1)));
}
function frameFlightGroup(shot,ships){
 const aspect=renderer.canvas.clientWidth/renderer.canvas.clientHeight||1.6;
 const {eye,basis:[right,up,forward]}=shot,halfHeight=Math.tan(shot.fov/2);
 let retreat=0;
 for(const fighter of ships){
  const offset=V.sub(fighter.pos,eye),depth=V.dot(offset,forward);
  const width=Math.abs(V.dot(offset,right))+fighter.r,height=Math.abs(V.dot(offset,up))+fighter.r;
  retreat=Math.max(retreat,width/(halfHeight*aspect*.91)-depth,height/(halfHeight*.85)-depth);
 }
 return {...shot,eye:V.sub(eye,V.mul(forward,retreat))};
}
// Live exterior relays share the pilot's flight clock. A new departure
// always opens on the pilot's seat, including after a change of system.
function departureRelay(){
 if(!p?.mission||p.port||flight.sequence)return '';
 if(carrierDropFeedAvailable())return 'Night Ferry';
 if(hearthFeedAvailable())return 'Gamma Six';
 if(wagerFeedAvailable())return 'Wager';
 if(examinerFeedAvailable())return 'Greyhaven';
 if(forgeFeedAvailable(p.mission.expeditionState))return 'Riveter';
 return '';
}
function flightBroadcastName(){
 const ferry=morningChannel();
 if(ferry)return ferry.early?'Morning Rounds · clearance confirmed':'Morning Rounds · returning to Pale Reach';
 if(activeSphereFilm())return 'Choir city · Hypergate';
 if(margravineSurveyActive()){
  const s=p.mission.expeditionState,run=s.margravineRun;
  return run.runAt!=null&&s.age-run.runAt>=5?'Greyhaven approach · Voll’s wing':'Greyhaven approach · battleship contact';
 }
 if(margravineChaseActive())return 'Greyhaven approach · cloaked intercept';
 if(vollHailCameraActive())return p.mission.expeditionState.wickReturn.heard.includes('defect')?'Amber Crossing · Hanne Voll':'Amber Crossing · unidentified flight';
 if(wickBreakupCameraActive())return 'Wick Sound · perimeter camera';
 if(collarCameraActive())return 'Golden Anchor · evacuation';
 if(digCameraActive())return 'Golden Anchor · landing-ring contact';
 const collector=collectorCameraShot(p?.mission?.outlaw);
 if(collector)return collector==='final'?'Beckford · pressure hull':'Beckford · inspection channel';
 if(departureCameraActive())return 'Gamma Six · Hearth departure';
 if(cordonCameraActive())return 'Hearth patrol · intercept channel';
 if(depotCameraActive())return 'Kiln wing · torpedo camera';
 if(strikeCameraActive())return 'Kiln flight · demolition camera';
 if(sphereCameraActive())return 'Alpha flight · hypergate coupling';
 if(wagerFinishCameraActive())return 'Wager race control · finish line';
 if(wagerRematchCameraActive())return 'Wager race control · rematch';
 if(wagerDepartureCameraActive())return 'Wager forward gallery · formation flight';
 if(wagerGridCameraActive())return 'Wager race control · starting grid';
 if(carrierDropCameraActive())return 'Night Ferry · recovery flight launch';
 if(rescueCameraActive())return expeditionState().phase==='sacrifice'?'Greyfin · last transmission':'Night Ferry · recovery channel';
 if(kesselCameraActive()&&forgeDepartureBroadcast(expeditionState()))return 'Riveter · press flight departure';
 if(kesselCameraActive())return expeditionLeg()==='kesselYard'?'Amber Rest · fitting slips':'Night Ferry · cloak recovery';
 if(archCameraActive())return 'Serpent flight · gallery approach';
 if(heronCameraActive())return 'Quiet Landing · cradle release';
 if(examinerCameraActive())return 'Greyhaven departure · Kade’s flight';
 if(azureHarbourActive())return 'Kade · Ferry approach';
 if(shearCameraActive())return 'Shear flight · Sundial broadside';
 if(vollCameraActive())return 'Greyhaven approach · Voll’s torpedo run';
 if(greyfinCameraActive())return 'Greyfin · private channel';
 if(returnCameraActive())return 'Copper Reach · naval identification';
 if(witnessCameraActive())return 'Sunward gate · civilian channel';
 if(custodyCameraActive())return 'Customs watch · inspection camera';
 return isarBroadcast()?'Waystation Nine · approach channel':'';
}
function leaveFlightBroadcast(reason){
 // A local control input cuts the downrange feed instantly. Never blend
 // the pilot camera across kilometres of intervening objects.
 if(morningChannel()){delete p.oltRelay;delete flight.broadcastReturn;save();updateHUD();return}
 const film=activeSphereFilm();if(film){finishSphereFilm(film);return}
 if(isarBroadcast()){leaveIsarBroadcast();return}
 const collector=collectorCameraShot(p?.mission?.outlaw);
 if(collector)p.mission.outlaw.collector[collector==='final'?'skippedFinal':'skippedOpening']=true;
 else if(departureCameraActive()){
  const s=p.mission.outbound;s.manualCamera=true;
  if(s.filmPilot&&getE(flight.auto)?.caseWing)manualFlight();
 }
 else if(cordonCameraActive()){p.mission.escapeFlight.manualCamera=true;delete flight.broadcastReturn;save();updateHUD();return}
 else if(depotCameraActive())p.mission.assault.rally.manualCamera=true;
 else if(strikeCameraActive())p.mission.strike.manualCamera=true;
 else if(wagerFinishCameraActive()){
  p.mission.wagerRace.payout.manualCamera=true;
  delete flight.broadcastReturn;save();updateHUD();return;
 }
 else if(wagerRematchCameraActive()){
  p.mission.wagerRace.regrid.manual=true;
  manualFlight();
  // Return from the remote race feed on a cut, including a manual skip.
  delete flight.broadcastReturn;save();updateHUD();return;
 }
 else if(wagerDepartureCameraActive()||wagerGridCameraActive()){
  const outbound=wagerDepartureCameraActive();p.mission.wagerRace.manualCamera=true;
  if(outbound&&getE(flight.auto)?.wagerGrid)manualFlight();
  if(!outbound&&p.mission.wagerRace.attempt===2){delete flight.broadcastReturn;save();updateHUD();return}
 }
 else if(kesselCameraActive()&&forgeDepartureBroadcast(expeditionState()))p.mission.expeditionState.forgeSortie.cameraSkipped=true;
 else if(examinerCameraActive())p.mission.expeditionState.examinerFlight.manualCamera=true;
 else if(carrierDropCameraActive()){
  delete flight.launchFeed;
  updateHUD();return;
 }
 else if(collarCameraActive()||wickBreakupCameraActive()){
  p.mission.expeditionState.manualCamera=true;delete flight.broadcastReturn;save();updateHUD();return;
 }
 else if(vollHailCameraActive()||digCameraActive()||sphereCameraActive()||rescueCameraActive()||kesselCameraActive()||archCameraActive()||heronCameraActive()||shearCameraActive()||azureHarbourActive())p.mission.expeditionState.manualCamera=true;
 else if(margravineSurveyActive()||margravineChaseActive()){
  p.mission.expeditionState.margravineRun.manual=true;
  delete flight.broadcastReturn;save();updateHUD();return;
 }
 else if(vollCameraActive()){
  const s=p.mission.expeditionState;
  s.pass.manual=true;
  // The final escort rounds can land after the fuse starts. Allow
  // two quiet seconds before the six-second camera return deadline.
  if(reason==='hit'&&s.margravineRun&&(s.margravineRun.fuseAt==null||s.age-s.margravineRun.fuseAt<=4))
   s.pass.interruption={pos:flight.pos.slice(),nose:flight.direction[2].slice()};
  delete flight.broadcastReturn;save();updateHUD();return;
 }
 else if(greyfinCameraActive())p.mission.sunwardFlight.squadron.skipRecall=true;
 else if(returnCameraActive())p.mission.sunwardFlight.manualCamera=true;
 else if(witnessCameraActive()){
  witnessState().manualCamera=true;
  if(getE(flight.auto)?.witnessFix)manualFlight();
  // The lighter can be directly between the remote lens and Rook. Switch
  // back to the real helm without flying a camera through either hull.
  if(witnessState().surveyed){delete flight.broadcastReturn;save();updateHUD();return}
 }
 else if(custodyCameraActive())p.mission.customs.manualCamera=true;
 else return;
 flight.broadcastReturn={age:0,started:simTime,cam:renderer.cam};save();updateHUD();
}
function flightCamera(dt){
 const chase=chaseCam(dt),collector=collectorCameraShot(p?.mission?.outlaw);
 if(margravineSurveyActive())return margravineSurveyCamera();
 if(margravineChaseActive())return margravineChaseCamera(chase);
 if(vollHailCameraActive()){
  const s=expeditionState(),opening=s.phase==='decloak'?smoothStep(clamp(s.age/.8,0,1)):1;
  return exposeAmberCamera(vollHailCamera(chase),opening);
 }
 if(wickBreakupCameraActive())return wickBreakupCamera(chase);
 if(collarCameraActive())return collarCamera();
 if(digCameraActive())return digCamera(chase);
 if(collector)return collectorCamera(chase,collector);
 if(departureCameraActive())return departureCamera(chase);
 if(cordonCameraActive())return cordonCamera();
 if(depotCameraActive())return depotCamera(chase);
 if(strikeCameraActive())return strikeCamera(chase);
 if(sphereCameraActive())return sphereCouplingCamera(chase);
 if(wagerFinishCameraActive())return wagerFinishCamera();
 if(wagerRematchCameraActive())return wagerRematchCamera();
 if(wagerDepartureCameraActive())return wagerDepartureCamera();
 if(wagerGridCameraActive())return wagerGridCamera(chase);
 if(carrierDropCameraActive())return carrierDropCamera();
 if(rescueCameraActive())return rescueCamera(chase);
 if(kesselCameraActive())return kesselCamera(chase);
 if(archCameraActive())return archCamera(chase);
 if(heronCameraActive())return heronCamera(chase);
 if(examinerCameraActive())return examinerCamera(chase);
 if(azureHarbourActive())return azureHarbourCamera();
 if(shearCameraActive())return shearCamera(chase);
 if(vollCameraActive())return vollCamera(chase);
 if(isarBroadcast())return isarExteriorCamera(chase);
 if(morningChannel())return morningCamera(morningChannel());
 if(greyfinCameraActive())return greyfinCamera();
 if(returnCameraActive())return returnCamera(chase);
 if(witnessCameraActive())return witnessCamera(chase);
 if(custodyCameraActive()){
   const ship=watchShip('survey'),s=p.mission.customs;if(!ship)return chase;
   const basis=V.basis(ship.yaw,ship.pitch),sweep=clamp(s.time/16,0,1),side=s.cameraSide||1;
   const offset=V.add(V.mul(basis[0],side*(16+7*sweep)),V.add(V.mul(basis[1],5+4*sweep),V.mul(basis[2],-22+20*sweep)));
   const aft=V.sub(ship.pos,V.mul(basis[2],ship.scale*1.4));
   const shot=lookAt(V.add(ship.pos,offset),aft,.91);
   const mix=smoothStep(clamp(s.time/1.7,0,1))*smoothStep(clamp((16-s.time)/1.7,0,1));
   return blendCamera(chase,shot,mix);
 }
 const back=flight.broadcastReturn;if(!back)return chase;
 back.age=Math.max(back.age+dt,simTime-back.started);
 if(back.age>=1.15){delete flight.broadcastReturn;return chase}
 const t=smoothStep(back.age/1.15),view=blendCamera(back.cam,chase,t);
 return back.cam.amber?exposeAmberCamera(view,back.cam.amber*(1-t)):view;
}
