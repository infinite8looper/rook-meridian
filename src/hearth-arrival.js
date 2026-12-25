'use strict';

// Public broadcast, rescue apron, admission desk. Times include room for
// the rescue party to cross the apron and for the stretcher to depart.
const hearthArrivalLines=[
  [3,'Meridian Wire','Hearth port has opened its eastern apron to boats from Haven Seven. Arrivals are asked to leave the yellow lane clear.'],
  [13,'Meridian Wire','The last watch report listed a freighter and three escorts. The port authority has yet to identify the ships seen below them.'],
  [26,'Freeport survivor','Easy on that footboard. His boot catches underneath it. I had it on my knee all the way down.'],
  [34,'Elias Rook','Silas? We’re on the ground. You can let go of my sleeve.'],
  [44,'Sima Ilyan','I’m Doctor Ilyan. Tell me his name so I can put it on the bed. The paper came down wet.'],
  [52,'Elias Rook','Silas Lonner. That’s my belt around his leg. He was awake when we got him onto the bench.'],
  [61,'Sima Ilyan','I’ll have the ward send it back. Did anyone come down with him? Family, someone we can call?'],
  [70,'Elias Rook','We sold a load together. I knew his account number. Funny thing to know about a man when you don’t know where he lives.'],
  [81,'Sima Ilyan','Here. Thumb on the glass. If he asks who signed for him, whose name do I give him?'],
  [89,'Elias Rook','Elias Rook. I’m staying here until he wakes up.'],
  [96,'Sima Ilyan','Leave an address with the night desk. Even if it’s only the name of a place you’ll be sitting.'],
  [106,'Freeport survivor','The bar has windows onto this door. Last table along, you can see them coming.']
];

const hearthArrivalEnd=119;
const hearthArrivalFrames=[{at:0,shot:'arrival',speaker:'',line:''},
 ...hearthArrivalLines.map(([at,speaker,line])=>{
   const take=hearthSpeech[VoiceBank.key(line,speaker)];
   return {at,shot:'arrival',speaker,line,seconds:take.seconds,envelope:take.envelope};
 })];
function arrivalEase(t,start,end){return smoothStep(clamp((t-start)/(end-start),0,1))}
function hearthStretcherPose(t){
 // Split the walks at the admission desk so both steps end with feet planted.
 const leaving=t>=96,distance=leaving?21:17;
 const along=distance*(leaving?arrivalEase(t,96,117):arrivalEase(t,20,44));
 return {z:(leaving?4:-13)+along,along,distance,travel:along+(leaving?17:0)};
}
function hearthArrivalCamera(t,z){
 if(t<21){
   const q=arrivalEase(t,0,20.9);
   return lookAt(V.mix([2.2,3.26,-19.4],[5.5,2.22,-17.2],q),V.mix([20,3.6,1.8],[2.2,1.4,-9],q),.94);
 }
 if(t<43)return lookAt([3.27,1.65,z-2.0],[-.3,1.17,z+.04],.84);
 if(t<60){
   const q=arrivalEase(t,44,58);
   return lookAt([-4.61+.18*q,1.60,4.13],[-2.20,1.43,5.35],.81);
 }
 if(t<80)return lookAt([-1.38,1.65,6.29],[-2.38,1.47,4.55],.78);
 if(t<96)return lookAt([-4.27,1.60,3.48],[-2.40,1.34,5.12],.85);
 // Kez speaks from just outside the shot while Rook watches the patient
 // cross the ward sill. Return to the waiting group once the wheels are inside.
 if(t<114)return lookAt([3.87,1.75,1.15],[.26,1.26,z],.8);
 const q=arrivalEase(t,114,119);
 return lookAt(V.mix([2.94,1.83,2.13],[3.8,2.15,-.4],q),V.mix([-1.68,1.38,4.3],[-1.01,1.32,6.68],q),.86);
}
function arrivalLimbAxes(parent,root,joint,end){
 const first=swingDeckBone(parent,V.unit(V.sub(root,joint)));
 const second=swingDeckBone(first,V.unit(V.sub(joint,end)));
 return [first,second];
}
function arrivalSpeech(t,role){
 const speaker=({rook:'Elias Rook',doctor:'Sima Ilyan',kez:'Freeport survivor'})[role];
 if(!speaker)return 0;
 const frame=hearthArrivalFrames.findLast(f=>f.at<=t);
 if(frame?.speaker!==speaker||t-frame.at>=frame.seconds)return 0;
 return recordedJaw(frame,t-frame.at);
}
function recordedJaw(take,elapsed){
 if(!take||elapsed<0||elapsed>=take.seconds)return 0;
 const sample=elapsed*20,i=Math.floor(sample);
 const read=j=>((take.envelope.charCodeAt(j)||35)-35)/63;
 return read(i)+(read(i+1)-read(i))*(sample-i);
}
const admissionPad=[-2.56,1.086,4.87];
function arrivalThumb(elbow,forearm,sign){
 const at=local=>mountToWorld(local,elbow,forearm,1);
 const base=at([.028,-.265,.014]),rest=at([.038,-.307,-.004]);
 // The pad meets the etched glass while the four fingers stay curled above it.
 const tip=V.mix(rest,V.add(admissionPad,[0,.008,0]),sign);
 const finalAxis=V.unit(V.mix(worldWeaponAxis([-.40,.08,-.91],forearm),[-.18,-.90,.39],sign));
 const joint=V.sub(tip,V.mul(finalAxis,.023)),direction=V.unit(V.sub(joint,base));
 const span=Math.min(.0679,dist(joint,base)),pole=forearm[0];
 const outside=V.unit(V.sub(pole,V.mul(direction,V.dot(direction,pole))));
 const knuckle=V.add(V.add(base,V.mul(direction,span*.5)),V.mul(outside,Math.sqrt(Math.max(0,.034**2-(span*.5)**2))));
 const points=[base,knuckle,V.add(base,V.mul(direction,span)),V.add(V.add(base,V.mul(direction,span)),V.mul(finalAxis,.023))];
 for(let i=0;i<3;i++){
   const radius=.0125-i*.0012,len=dist(points[i],points[i+1]);
   const axes=swingDeckBone(forearm,V.unit(V.sub(points[i],points[i+1])));
   renderer.mesh('Rook thumb '+i,Landmarks.admissionThumb,points[i],[radius,len,radius],axes,24,'#ffffff','art/arrival-faces.webp');
 }
}
// Head width in the shared mesh was fitted at 0.124 m per donor unit.
// The body is about 1.75 m tall (0.105 m per unit). Fit around the neck
// hinge and place the shoulder joint under the individual coat's armhole.
const arrivalBuilds={
 rook:{stature:1,chest:1,depth:1,head:.915},kade:{stature:.984,chest:.946,depth:.97,head:.895},
 senet:{stature:.939,chest:.908,depth:.94,head:.896},tobin:{stature:1,chest:.978,depth:.98,head:.906},
 doctor:{stature:.988,chest:.927,depth:.97,head:.90},mair:{stature:1,chest:.967,depth:.98,head:.904},
 lookout:{stature:1.018,chest:.933,depth:.965,head:.896},'van-esch':{stature:1,chest:.952,depth:.97,head:.91},
 bartender:{stature:1.014,chest:1.02,depth:1.035,head:.92}
};
// Degrees in the parent frame. These are working limits for two
// dressed adults, with some travel left before the anatomical extremes.
// Unarticulated axes are fixed by the rig. See docs/CREW-MOTION.md.
const crewMotion={
 spine:[0,38],spineYaw:[-25,25],neckYaw:[-70,70],neckPitch:[-45,50],neckRoll:[-35,35],
 shoulder:[-55,155],abduction:[-32,145],shoulderRoll:[-90,90],elbow:[22,138],forearmRoll:[-78,78],
 wristBend:[-35,35],wristSide:[-17,17],
 hip:[-18,118],hipSide:[-15,35],knee:[0,132],ankle:[-40,18],ankleSide:[-10,10],
};
const crewRadians=degrees=>degrees*Math.PI/180;
// Carry the palm with the forearm until the hand is ready to reach.
// Project the requested bend onto a cone narrower across the knuckles
// than through the palm. Keep the exact authored axes at safe contacts.
function boothWristAxes(upper,forearm,palm,side,reach){
 const axis=V.mul(forearm[1],-1);
 const [x,y,z]=palm.map(v=>V.dot(axis,v)),off=Math.hypot(x,y);
 const angle=Math.atan2(off,z);
 const tangent=off>1e-7?V.mul(V.sub(palm[2],V.mul(axis,z)),1/off):forearm[0];
 // Roll about the arm, then carry the resulting frame along the shortest
 // arc to the bent wrist. This avoids flipping a palm at 90 degrees.
 const flat=z<-.99999?palm[0]:swingDeckBone([palm[0],palm[2]],axis)[0];
 // In neutral rotation the thumb points up when the elbow bends
 // forward. Measure roll against the actual elbow hinge, independent
 // of the texture seam or the arm's orientation in the room.
 const hinge=V.unit(V.cross(upper[1],forearm[1]));
 const idle=V.mul(V.cross(axis,hinge),side);
 const roll=Math.atan2(V.dot(axis,V.cross(idle,flat)),V.dot(idle,flat))*reach;
 const twist=clamp(roll,crewRadians(crewMotion.forearmRoll[0]),crewRadians(crewMotion.forearmRoll[1]));
 const across=V.add(V.mul(idle,Math.cos(twist)),V.mul(V.cross(axis,idle),Math.sin(twist)));
 // Measure the cone in the current rolled frame, not the final pose.
 // Allow 17 degrees of deviation and 35 degrees of flexion/extension.
 const limit=1/Math.hypot(V.dot(tangent,across)/crewRadians(crewMotion.wristSide[1]),V.dot(tangent,V.cross(axis,across))/crewRadians(crewMotion.wristBend[1]));
 if(reach===1&&roll===twist&&angle<=limit)return palm;
 const bend=Math.min(angle,limit*reach);
 const aim=V.add(V.mul(axis,Math.cos(bend)),V.mul(tangent,Math.sin(bend)));
 const right=swingDeckBone([across,axis],aim)[0];
 return [right,V.cross(aim,right),aim];
}
// Rock onto the toe before the trailing shin reaches the limit of
// dorsiflexion. Rotate around the welt, then re-solve the knee. Doing
// this in reverse would push the boot through the deck.
function boothStep(hip,ankle,lateral){
 const limit=crewRadians(crewMotion.ankle[1]);
 const solve=roll=>{
   const c=Math.cos(roll),s=Math.sin(roll);
   // As the foot lifts, the ankle becomes the centre of rotation.
   // Spend only the available clearance under the lowest welt vertex.
   const lift=.128*(c-1)+.170*s;
   const support=1-arrivalEase((ankle[1]-.13)/Math.max(.001,lift),0,1.55);
   const y=ankle[1]+Math.max(lift-(ankle[1]-.13),lift*support);
   const z=ankle[2]+(.170*(1-c)+.128*s)*support;
   const [a,b]=deckJointAngles(Math.hypot(hip-y,lateral),z,.405,1);
   return {a,b,y,z,roll};
 };
 let step=solve(0);
 if(-step.b<=limit)return step;
 let lo=0,hi=.96;
 for(let i=0;i<13;i++){
   const angle=(lo+hi)/2;
   step=solve(angle);
   if(-step.b-angle>limit)lo=angle;
   else hi=angle;
 }
 return solve(hi);
}
// Keep both end points of the reach. The elbow can slide along
// their intersection circle without changing either bone length.
function boothElbow(body,shoulder,axis,pole,projection,upperLength){
 const center=V.add(shoulder,V.mul(axis,projection));
 const radius=Math.sqrt(Math.max(0,upperLength**2-projection**2));
 const tangent=V.cross(axis,pole);
 const limit=Math.cos(crewRadians(crewMotion.shoulderRoll[1]));
 function tryRoll(a){
   const normal=V.add(V.mul(pole,Math.cos(a)),V.mul(tangent,Math.sin(a)));
   const elbow=V.add(center,V.mul(normal,radius));
   const upper=swingDeckBone(body,V.unit(V.sub(shoulder,elbow)));
   const hinge=V.cross(normal,axis);
   return {elbow,fit:-V.dot(hinge,upper[0])};
 }
 const start=tryRoll(0);
 if(start.fit>=limit)return start.elbow;
 const sign=tryRoll(.01).fit>tryRoll(-.01).fit?1:-1;
 let hi=.13,lo=0;
 while(hi<2&&tryRoll(hi*sign).fit<limit)hi*=2;
 for(let i=0;i<11;i++){
   const mid=(hi+lo)/2;
   if(tryRoll(mid*sign).fit<limit)lo=mid;
   else hi=mid;
 }
 return tryRoll(hi*sign).elbow;
}
function arrivalActor(actor,t,{measureEyes=false,measureHead=false}={}){
 // The old rig is available only to offline fitting tools.
 if(renderer.presentingStory)return;
 const {role,pos,yaw,along=0,distance=1,phase=0,look}=actor,fit=arrivalBuilds[role];
 const scale=(actor.scale??1)*(fit?.stature??1),chest=(fit?.chest??1)*(actor.coatWidth??1);
 // Keep derived geometry out of the renderer’s production mesh cache.
 const r=actor.fitting?{mesh:(key,...args)=>renderer.mesh('fitting '+key,...args)}:renderer;
 const root=V.basis(yaw),world=local=>mountToWorld(local,pos,root,scale);
 const worldAxes=local=>local.map(a=>worldWeaponAxis(a,root));
 const seated=Number(actor.seated)||0;
 const feet=[custodyFoot(along,phase+.65,distance),custodyFoot(along,phase,distance)];
 // The doorway is a standing mark. The offset of the walking cycle alone
 // would put one boot 35 cm forward in mid-swing for the entire speech.
 const plant=actor.stance?1-arrivalEase(along,0,.38):0;
 if(plant)for(let i=0;i<2;i++){
  feet[i].reach+=(actor.stance[i]-feet[i].reach)*plant;
 }
 for(let i=0;i<2;i++){feet[i].lift*=1-seated;feet[i].reach+=(.32+.07*i-feet[i].reach)*seated}
 const gait=clamp(Math.min(along,distance-along)/.42,0,1);
 const weight=gait*Math.sin((along+phase)*Math.PI*2/1.3);
 const lateral=weight*.025+(actor.hipShift||0);
 // Use the same hip-to-ankle offset for reach, knee flexion and leg tilt.
 // The gait moves the pelvis over a planted foot even with no hipShift.
 const highHip=Math.min(.924+.011*plant+.009*weight,...feet.map(f=>f.lift+.13+Math.sqrt(Math.max(0,(.80+.007*plant)**2-f.reach**2-lateral**2))));
 const hip=actor.fitting?.939:highHip+((actor.seatHeight??.60)-highHip)*seated;
 const lean=(role==='porter'?-.095:-.022)+(actor.seatLean||0),breath=.0023*Math.sin(t*1.56+phase*4);
 const body=V.basis(weight*.035+(actor.chestTurn||0),lean,weight*.012),waist=[lateral,hip+.034+breath,0];
 const origin=V.sub(waist,V.mul(body[1],.88)),neck=mountToWorld([0,1.392,0],origin,body,1);
 const family=role==='father'||role==='daughter';
 const pub=role==='kade'||role==='bartender';
 const lookout=role==='lookout',shipwright=role==='tobin',fieldworker=role==='senet';
 const skin='art/deck-heads.webp',scientist=role==='van-esch',fitter=role==='mair',civil=role==='rook'||role==='doctor'||scientist||fitter||lookout||shipwright||fieldworker,tailored=civil||role==='kez'||family||pub;
 const clothes=fieldworker?'art/senet-garment-materials.webp':shipwright?'art/greyhaven-shipwright.webp':lookout?'art/lantern-lookout.webp':fitter?'art/lantern-fitter.webp':scientist?'art/beckford-researcher.webp':pub?'art/hearth-bar-workwear.webp':role==='kez'||family?'art/arrival-travelwear.webp':civil?'art/arrival-workwear.webp':'art/deck-uniforms.webp';
 const portrait=fieldworker?'art/senet-fieldwork.webp':scientist||fitter||lookout||shipwright?clothes:pub?'art/hearth-bar-cast.webp':family?'art/arrival-family.webp':civil?'art/arrival-faces.webp':role==='kez'?'art/arrival-survivors.webp':skin;
 const headTexture=pub||civil?'art/'+role+'-skin.webp':family?'art/family-head-wrap.webp':role==='kez'?'art/survivor-head-wrap.webp':portrait;
 const clinical=role==='doctor'||role==='porter'||role==='orderly',medicalMesh=role==='rook'||!civil&&clinical;
 const color=role==='kez'?'#a8a77d':role==='porter'?'#b1c4bc':role==='orderly'?'#c8bcaa':'#ffffff';
 // A raised shoulder carries the garment and its armhole together. Anchor
 // the shirt at the belt so the harness follows the motion over the clavicle.
 const shoulderRise=actor.shoulderRise||0,belt=.995,armhole=1.319;
 // The collar follows the sternum. When reaching over a table the
 // clavicle lifts the sleeve before the rest of the coat comes forward.
 const shirtStretch=1+(actor.collarRise??shoulderRise)/(armhole-belt);
 const shirtOrigin=V.add(origin,V.mul(body[1],belt*(1-shirtStretch)));
 const wearer=actor.boothPortrait?role:'';
 const eye=world(V.add(neck,[0,.143,.07]));
 const torsoYaw=weight*.035+(actor.chestTurn||0),neckLimit=actor.neckLimit??1.08;
 function sight(target,limit=neckLimit){
  const delta=V.sub(target,eye);
  const yaw=normAngle(Math.atan2(V.dot(delta,root[0]),V.dot(delta,root[2]))-torsoYaw);
  const elevation=Math.atan2(delta[1],Math.hypot(delta[0],delta[2]));
  return {headYaw:clamp(yaw,-limit,limit),headPitch:clamp(elevation,-.57,.36),
   gazeYaw:clamp(yaw,-limit-.42,limit+.42),gazePitch:clamp(elevation,-.77,.56)};
 }
 const aim=sight(look,actor.lookPose?Infinity:neckLimit);
 const start=actor.lookPose||(actor.lookFrom&&sight(actor.lookFrom));
 if(start){
  // Across two rearward targets a world-space chord can cross the neck's
  // angle wrap. Carry each reachable endpoint through the front of the chest.
  const blend=(from,to,t)=>from+(to-from)*t;
  // When the feet turn during a handoff, keep the starting gaze in the
  // room's frame. Limit the interpolated neck turn against the moving chest.
  const offset=actor.lookPose?start.bodyYaw-(yaw+torsoYaw):0;
  aim.headYaw=clamp(blend(start.headYaw+offset,aim.headYaw,actor.lookTravel),-neckLimit,neckLimit);
  aim.headPitch=blend(start.headPitch,aim.headPitch,actor.lookTravel);
  aim.gazeYaw=clamp(blend(start.gazeYaw+offset,aim.gazeYaw,actor.eyeTravel),-neckLimit-.42,neckLimit+.42);
  aim.gazePitch=blend(start.gazePitch,aim.gazePitch,actor.eyeTravel);
 }
 // Let Kade lower her chin with the raised wrist. The eyes still
 // lead and remain inside the fitted orbit at the end of the nod.
 const nod=actor.boothPortrait&&!actor.fitting?(role==='rook'?-.155*seated:-.038-.007*(actor.watchBand?.weight||0)):0;
 const head=V.basis(torsoYaw+aim.headYaw,aim.headPitch+nod+(actor.speechPitch||0),.01*weight+(actor.headTilt||0));
 const eyeYaw=clamp(aim.gazeYaw-aim.headYaw,-.42,.42),eyePitch=clamp(aim.gazePitch-aim.headPitch-nod-(actor.speechPitch||0),-.20,.20);
 // Senet's portrait has a wide rectangular eye island. Scale the texture
 // excursion so the dark iris reaches her scene partner before the head.
 const eyes=actor.eyeLead?[eyeYaw*(fieldworker?1.15:1),eyePitch]:null;
 const neckSkin=deckCounterRotation(head.map(axis=>body.map(parent=>V.dot(axis,parent))));
 const headOrigin=fit?V.add(neck,V.mul(body[1],fieldworker?.003:.018)):neck;
 const portraitScale=actor.fitting?.head??(actor.boothPortrait?(role==='rook'?1.076:1.092):fit?.head??(role==='daughter'?1.16:1));
 const eyeTarget=actor.watchBand||actor.partnerGaze;
 const socket=measureEyes||eyeTarget?mountToWorld([0,boothEyeHeight[role],boothEyeDepth[role]],world(headOrigin),worldAxes(head),scale*portraitScale):null;
 if(measureEyes)return socket;
 if(measureHead)return {origin:world(headOrigin),basis:worldAxes(head),scale:scale*portraitScale};
 // The throat is tucked into the shirt. Carry the articulated chin
 // and both jaw corners into that frame before drawing either mesh.
 const shirtSize=fit?[chest,shirtStretch,fit.depth]:null;
 let shirt=24;
 if(wearer){
   const jaw=actor.performance?.jaw??actor.jaw??0;
   const jawLine=boothJawLine(role,jaw).flatMap(point=>{
     const v=V.sub(mountToWorld(point,headOrigin,head,portraitScale),shirtOrigin);
     return body.map((axis,k)=>V.dot(v,axis)/shirtSize[k]);
   });
   shirt={mode:24,jawLine};
 }
 const cut=(m,part)=>actor.fitting?hearthCut(m,role,part):m;
 r.mesh('arrival uniform '+role+(wearer?' bar':''),()=>tailored?cut(Landmarks.hearthCoat(role,!!wearer,!!actor.fitting&&role==='rook'),'coat'):Landmarks.deckUniform(medicalMesh?'medic':'guard'),world(shirtOrigin),fit?V.mul(shirtSize,scale):scale,worldAxes(body),shirt,color,clothes);
 if(actor.fitting&&wearer)r.mesh('arrival binding '+role,()=>Landmarks.hearthBinding(role),world(shirtOrigin),V.mul(shirtSize,scale),worldAxes(body),24,color,clothes);
 if(wearer==='kade'){
   // Follow the near jaw corner in jacket space, including speech.
   const release=smoothStep(clamp((shirt.jawLine[0]+.033)/.020,0,1));
   r.mesh('arrival storm collar kade',()=>cut(Landmarks.hearthCoat(role,true).stormCollar,'coat'),
     world(shirtOrigin),V.mul(shirtSize,scale),worldAxes(body),{mode:24,poseWeight:actor.fitting?0:release},color,clothes);
 }
 let faceMotion=actor.performance;
 if(eyeTarget&&eyes){
   // Resolve the gaze in the rolled skull frame. Merely subtracting
   // pitch angles leaves her looking above the wrist on a tilted head.
   const ray=V.unit(V.sub(eyeTarget.at,socket));
   const [x,y,z]=worldAxes(head).map(axis=>V.dot(axis,ray)),w=eyeTarget.weight;
   eyes[0]+=w*(clamp(Math.atan2(x,z),-.42,.42)-eyes[0]);
   eyes[1]+=w*(clamp(Math.asin(clamp(y,-1,1)),-.31,.20)-eyes[1]);
   // Follow the eye after resolving pitch in skull space. Preserve
   // the existing blink peak and leave the cast's timed cues intact.
   if(actor.watchBand&&faceMotion&&eyes[1]<0){
     const follow=.99*w*-eyes[1];
     faceMotion={...faceMotion,blink:faceMotion.blink+(.69-faceMotion.blink)*follow};
   }
 }
 r.mesh('arrival head '+role+(actor.boothPortrait?' booth':''),()=>actor.boothPortrait?cut(Landmarks.boothHead(role,!!actor.fitting&&role==='rook'),'head'):Landmarks.deckHead(role),world(headOrigin),scale*portraitScale,worldAxes(head),{mode:24,neck:neckSkin,eyes,performance:faceMotion,jaw:actor.jaw??arrivalSpeech(t,role)},'#ffffff',headTexture);
 const trouserTile=['senet','mair','van-esch','doctor','lookout'].includes(role)?0:1;
 const workHips=fit?.chest??1,halfStance=actor.fitting?.094:.108;
 const continuous=actor.fitting&&role==='rook';
 if(continuous)r.mesh('arrival trouser seat '+role,()=>hearthTrousers(role),
    world([lateral,hip,0]),scale,root,24,'#ffffff','art/deck-workwear.webp');
 else if(fit)r.mesh('arrival trouser seat '+role+(wearer?' bar':''),()=>Landmarks.crewTrousers('pelvis',1,trouserTile,wearer),
    world([lateral,hip,0]),[scale*workHips,scale,scale],root,24,'#ffffff','art/deck-workwear.webp');
 // Fit the rolled jacket and admission bracelet to the same arm
 // length used by the solver, including during the walk to the seat.
 const upperLength=actor.upperArm??.295;
 const forearmFit=actor.fitting?.forearm??(actor.barCollar?1.178:actor.crossed?1.076:1);
 const limb=(part,at,basis,side)=>{
   if(fit&&['thigh','shin','boot'].includes(part)){
     if(continuous&&part!=='boot')return;
     r.mesh('arrival '+part+' '+role+side+(wearer?' bar':''),()=>{
         const leg=Landmarks.crewTrousers(part,side,trouserTile,wearer);
         return !continuous&&part==='boot'?leg:cut(leg,part);
       },
       world(at),scale,worldAxes(basis),24,'#ffffff','art/deck-workwear.webp');return;
   }
   const jacket=part==='sleeve';
   const sleeveScale=part==='forearm'?scale*forearmFit:jacket?scale*(upperLength/.295):scale;
   let material=jacket?sleeveMaterial(basis,body):24;
   if(part==='forearm'&&actor.tableEdge&&(actor.gripWeight??1)>.78){
     // The cloth yields at the wrist, while the hand and wrist joint
     // stay together. Express the support plane in forearm coordinates.
     // The open edge of the window table runs along Z. Its top
     // extends toward the aisle, on the negative X side of the lip.
     const axes=worldAxes(basis),joint=world(at);
     material={mode:24,cuffPlane:[...axes.map(v=>v[1]),(.780-joint[1])/sleeveScale],
       cuffEdge:[...axes.map(v=>-v[0]),(joint[0]-actor.tableEdge)/sleeveScale]};
   }
   if(tailored&&(jacket||part==='forearm')){
     const rolled=!jacket&&actor.barCollar&&role==='rook'&&side===1;
     const key='arrival '+part+' '+role+side+(rolled?' rolled':actor.boothPortrait?' booth':'');
     if(rolled&&actor.admissionBand){
       actor.admissionBand.at=mountToWorld([0,-.21,0],world(at),worldAxes(basis),sleeveScale);
     }
     const sleeve=rolled?Landmarks.admissionsSleeve():actor.boothPortrait?Landmarks.boothSleeve(part,role,side):Landmarks.hearthSleeve(part,role,side);
     // The plate straps close around the upper arm. Keep the padded
     // lining in its fitted frame so it cannot rotate through the shell.
     if(sleeve.plate)material=24;
     if(jacket&&actor.barCollar){
       // The loose leather slides over the deltoid. Limit its counter-
       // rotation across the 125 mm armhole blend. At full reach a rigid
       // attachment makes the inner surface double back through itself.
       const q=material.shoulder,half=Math.acos(clamp(q[3],-1,1));
       const angle=.285*Math.tanh(half/.285);
       if(half>1e-6)material.shoulder=[...V.mul(q.slice(0,3),Math.sin(angle)/Math.sin(half)),Math.cos(angle)];
     }
     r.mesh(key,cut(sleeve,part),world(at),sleeveScale,worldAxes(basis),material,'#ffffff',fieldworker&&jacket?'art/senet-sleeve-twill.webp':clothes);
     if(sleeve.plate){
       r.mesh(key+' plate',cut(sleeve.plate,part),world(at),sleeveScale,worldAxes(basis),24,'#ffffff',clothes);
     }
     if(sleeve.wrist)r.mesh(key+' wrist',cut(sleeve.wrist,rolled?'wrist':part),world(at),sleeveScale,worldAxes(basis),rolled?material:24,'#ffffff',portrait);
     if(sleeve.elbow)r.mesh(key+' elbow',cut(sleeve.elbow,part),world(at),sleeveScale,worldAxes(basis),24,'#ffffff',clothes);
     if(!jacket&&!actor.restHands&&!actor.boothPortrait&&!actor.fitting)r.mesh(key+' hand',sleeve.hand,world(at),sleeveScale,worldAxes(basis),24,'#ffffff',portrait);
     return;
   }
   r.mesh('arrival '+part+' '+role+side,()=>Landmarks.deckLimb(part,jacket?medicalMesh:false,side),
     world(at),scale,worldAxes(basis),material,color,jacket?clothes:'art/deck-workwear.webp');
 };
 for(const side of [-1,1]){
   const f=feet[side<0?0:1],thigh=[side*halfStance*workHips+lateral,hip,0],ankle=[side*halfStance*workHips,.13+f.lift,f.reach];
   const step=actor.boothPortrait?boothStep(hip,ankle,lateral):null;
   const [a,b]=step?[step.a,step.b]:deckJointAngles(Math.hypot(hip-ankle[1],lateral),f.reach,.405,1);
   if(continuous)ankle[0]+=side*.012;
   if(step){ankle[1]=step.y;ankle[2]=step.z}
   const tilt=V.basis(0,0,-Math.atan2(lateral,hip-ankle[1]));
   const leg=angle=>V.basis(0,angle).map(axis=>worldWeaponAxis(axis,tilt));
   const upper=leg(a),knee=mountToWorld([0,-.405,0],thigh,upper,1);
   limb('thigh',thigh,upper,side);limb('shin',knee,leg(b),side);limb('boot',ankle,V.basis(continuous?side*.21:0,-(step?.roll||0)),side);
   const shoulder=mountToWorld([side*(tailored?.185*chest:.211),armhole+shoulderRise,0],origin,body,1);
   let hand=[side*.248,shoulder[1]-.54,.075-.45*f.reach];
   if(actor.boothPortrait)hand[1]+=.055;
   if(actor.armFollow){
    // The hanging wrist follows the clavicle during the shoulder check.
    // Weight shifts to the grip solver as she brings both hands to the cart.
    const hanging=mountToWorld([side*.014,side>0?-.496:-.532,side>0?.182+(actor.wristTravel||0):.068],shoulder,body,1);
    hand=V.mix(hand,hanging,actor.armFollow);
   }
   // The wrist and the palm have distinct orientations when a hand rests
   // on the table. Solve to the heel and let the fingers lie along the wood.
   const tool=actor.toolHands?.(side),writing=actor.writingHand===side;
   let palmBasis=writing?V.basis():tool?tool.map(axis=>root.map(parent=>V.dot(axis,parent))):V.basis(actor.palmYaw?actor.palmYaw(side)-yaw:-side*(role==='bartender'?.12:.18),actor.palmPitch?.(side)??0,side>0?actor.wipeRoll||0:0);
   const cup=side===1&&actor.cup;
   if(cup)palmBasis=cup.axes.map(axis=>root.map(parent=>V.dot(axis,parent)));
   if(actor.grips){
     const local=V.sub(actor.grips(side),pos);
     let target=root.map(axis=>V.dot(axis,local)/scale);
     if(tool&&!actor.fixedToolRoll){
       // A socket handle constrains the grip along its shaft but the operator
       // rolls her hand around it. Aim the knuckles away from the bent elbow.
       const shaft=palmBasis[0],elbowHint=V.add(shoulder,[side*.045,-.26,-.035]);
       const reach=V.sub(target,elbowHint),across=V.sub(reach,V.mul(shaft,V.dot(reach,shaft)));
       if(V.len(across)>.01){
         const forward=V.unit(across);
         palmBasis=[shaft,V.cross(forward,shaft),forward];
       }
     }
     if(actor.restHands)target=V.sub(target,writing?[-side*.031,-.037,.117]:tool?mountToWorld([0,-.035,.09],[0,0,0],palmBasis,1):V.mul(palmBasis[2],.085));
     hand=V.mix(hand,target,actor.gripWeight??1);
     if(actor.wristLift)hand[1]+=actor.wristLift;
     if(actor.wristRetreat)hand[2]-=actor.wristRetreat;
   }else if(actor.hand&&side===actor.hand.side){
     const local=V.sub(actor.hand.at,pos);
     hand=V.mix(hand,root.map(axis=>V.dot(axis,local)/scale),actor.hand.weight);
   }
   const lower=(actor.fitting||actor.restHands||actor.boothPortrait ? .241 : .295)*forearmFit;
   const axis=V.unit(V.sub(hand,shoulder));
   let span=clamp(dist(shoulder,hand),Math.abs(upperLength-lower)+.00001,upperLength+lower);
   if(actor.boothPortrait){
     // Keep a slight bend even at full extension so the elbow pole
     // cannot switch sides as the wrist comes back from the bench.
     const armSpan=degrees=>Math.sqrt(upperLength**2+lower**2+2*upperLength*lower*Math.cos(degrees*Math.PI/180));
     span=clamp(span,armSpan(crewMotion.elbow[1]),armSpan(crewMotion.elbow[0]));
   }
   const hint=actor.elbowAt?.(side),relaxed=[side*.35,-.77,-.50];
   const pole=hint?V.mix(relaxed,V.sub(root.map(parent=>V.dot(parent,V.sub(hint,pos))/scale),shoulder),actor.elbowWeight??1):
     actor.armFollow?V.mix(relaxed,worldWeaponAxis(relaxed,body),actor.armFollow):relaxed;
   const outside=V.unit(V.sub(pole,V.mul(axis,V.dot(pole,axis))));
   const projection=(span*span+upperLength**2-lower**2)/(2*span);
   const elbow=actor.boothPortrait?boothElbow(body,shoulder,axis,outside,projection,upperLength):
     V.add(V.add(shoulder,V.mul(axis,projection)),V.mul(outside,Math.sqrt(Math.max(0,upperLength**2-projection**2))));
   const wrist=V.add(shoulder,V.mul(axis,span));
   const [sleeve,forearm]=arrivalLimbAxes(body,shoulder,elbow,wrist);
   if(actor.fitting){
     // Even at full elbow extension the palms face the thighs, with
     // thumbs forward. No dependence on a vanishing elbow cross product.
     const down=V.mul(forearm[1],-1),across=V.mul(V.unit(V.cross(down,body[0])),-side);
     const inward=V.cross(down,across),turn=continuous?-.285*side:0;
     const thumb=V.add(V.mul(across,Math.cos(turn)),V.mul(inward,Math.sin(turn)));
     palmBasis=[thumb,V.cross(down,thumb),down];
   }else if(actor.boothPortrait)palmBasis=boothWristAxes(sleeve,forearm,palmBasis,side,arrivalEase(actor.gripWeight??1,.04,.61));
   limb('sleeve',shoulder,sleeve,side);limb('forearm',elbow,forearm,side);
   if(actor.fitting)r.mesh('resting hand neutral '+role+side,()=>cut(Landmarks.restingCrewHand(side),'hand'),world(wrist),scale,worldAxes(palmBasis),24,'#ffffff',portrait);
   else if(cup)r.mesh('booth cup grip',Landmarks.boothCupHand,world(wrist),scale,worldAxes(palmBasis),{mode:24,poseWeight:cup.bend},'#ffffff',portrait);
   else if(actor.boothPortrait&&!actor.restHands)r.mesh('booth walking hand '+side,()=>Landmarks.boothHand(side),world(wrist),scale,worldAxes(palmBasis),24,'#ffffff',portrait);
   else if(actor.crossed)r.mesh('resting hand crossed '+side,()=>Landmarks.crossedHand(side),world(wrist),scale,worldAxes(palmBasis),24,'#ffffff',portrait);
   else if(actor.restHands){
     const key=writing?'ledger writing hand ':tool?(actor.pressGrip?'tool grip press ':'tool grip '):
       role==='bartender'?'Marr hand ':actor.tableEdge?'resting hand oak ':'resting hand ';
     const shape=()=>writing?(actor.ledgerGrip?lanternPressureHand(side,true):Landmarks.ledgerWritingHand(side)):
       tool?(actor.pressGrip?lanternPressureHand(side):Landmarks.lanternToolHand(side)):
       actor.tableEdge?Landmarks.boothHand(side):Landmarks.restingCrewHand(side,role==='bartender');
     r.mesh(key+side,shape,world(wrist),scale,worldAxes(palmBasis),24,'#ffffff',portrait);
   }
   else if(role==='rook'&&side<0)arrivalThumb(world(elbow),worldAxes(forearm),actor.hand?.weight||0);
 }
 aim.bodyYaw=yaw+torsoYaw;
 return aim;
}
// Shared with the apron shadow pass. The last cart parks past the
// family bench, where both the wheels and handrail clear its end.
const apronSupplies=[[6.1,-9,'bottles'],[6.7,-6.3,'samples'],[-6.06,18.08,'ward']];
// The hatch faces the gap between pillars from the window seat. All
// cameras, shadows and sight lines use the same parking position.
const hearthBoatStand=[26,0,-1.4],hearthBoatYaw=-.28;
function hearthBoatLanding(){
 const boat=Landmarks.hearthReliefBoat(),axes=V.basis(hearthBoatYaw);
 const pos=V.add(hearthBoatStand,[0,-contactTree(boat).lo[1]-.016,0]);
 const stair=mountToWorld([-6.21-.365,0,5.62-.32],hearthBoatStand,axes,1);
 return {boat,pos,axes,stair,steps:Landmarks.boardingStair(pos[1]-1.63,-1)};
}
let arrivalFloorLight;
function hearthApronLight(t,cart,actors){
 const density=8,w=480,h=400,x0=-15,z0=-21;
 if(!arrivalFloorLight){
   const base=new Uint8Array(w*h);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const x=x0+(i+.5)/density,z=z0+(j+.5)/density;
     const shelter=(1-arrivalEase(x,7,11))*arrivalEase(z,-20.2,-18.6)*(1-arrivalEase(z,24.6,26));
     base[j*w+i]=255-57*shelter;
   }
   const map={density,w,h,x0,z0,base,pixels:new Uint8Array(base),revision:0};
   const shade=(...args)=>shadeDeckFootprint(map,base,...args);
   for(const x of [-10.8,9.8])for(const z of [-15,-5,5,15,24]){
     shade(x-.75,z+.58,2.85,1.65,.5);shade(x,z,1.43,1.38,.45);
   }
   for(const z of [-12,-5,9,15]){
     shade(-7.38,z+.15,.84,1.99,.56);
     for(const end of [-1,1])shade(-7.205,z+1.18*end,.51,.30,.91);
   }
   shade(-3.21,5.38,1.16,1.34,.52);
   for(const [i,[x,z]] of apronSupplies.entries()){
     shade(x-.20,z+.17,1.16,1.34,.52);
     const axes=V.basis(.22-i*.13);
     for(const side of [-1,1])for(const offset of [-.65,.65]){
       const wheel=mountToWorld([side*.55,0,offset],[x,0,z],axes,1);
       shade(wheel[0],wheel[2],.21,.18,.83);
     }
   }
   // The runner contact patches sit inside the much wider shadow of the boat.
   const {axes,stair,steps}=hearthBoatLanding();
   for(const wheel of steps.wheelCentres){
     const q=mountToWorld(wheel,stair,axes,1);
     shade(q[0],q[2],.19,.18,.88);
   }
   for(let k=-12;k<=12;k+=2){
     const q=mountToWorld([0,0,k],V.add(hearthBoatStand,[-2,0,1.4]),axes,1);
     shade(q[0],q[2],6.4,3.4,.53);
   }
   for(const side of [-1,1])for(let k=-9;k<=5;k+=1){
     const q=mountToWorld([side*4.3,0,k],hearthBoatStand,axes,1);shade(q[0],q[2],.58,.91,.71);
   }
   arrivalFloorLight=map;
 }
 const map=arrivalFloorLight,frame=Math.floor(t*24);
 if(map.frame===frame&&map.people===actors.length)return map;
 map.frame=frame;map.people=actors.length;map.pixels.set(map.base);
 const shade=(...args)=>shadeDeckFootprint(map,map.pixels,...args);
 if(actors.length){
   shade(-.12,cart.z+.18,.72,1.53,.56);
   for(const x of [-.338,.338])for(const dz of [-.83,.83])shade(x,cart.z+dz,.17,.24,.70);
 }
 for(const actor of actors){
   const [x,,z]=actor.pos,basis=V.basis(actor.yaw),size=actor.scale||1;
   shade(x-.20,z+.15,.47*size,.71*size,.46);
   for(const side of [-1,1]){
     const f=custodyFoot(actor.along||0,(actor.phase||0)+(side<0?.65:0),actor.distance||1);
     const q=mountToWorld([.108*side,0,f.reach+.05],actor.pos,basis,size);
     shade(q[0],q[2],.125+f.lift*.18,.236+f.lift*.25,.78-f.lift*2.9);
   }
 }
 map.revision++;return map;
}
// The bar and motor pool open on the same apron. Keep the evacuation at
// its completed mark and advance the harbour and the remaining staff together.
let hearthHarbour;
function hearthApronTime(bar){
 const visit=p.recruitment;
 return bar.age+((bar.motorPool?visit?.barMoment:visit?.bayMoment)?.clock||0);
}
function hearthAfterAdmission(clock){
 // Ilyan scans the incoming lane and the rescue boat, then
 // checks the admission pad. The eyes lead the head and the torso catches up last.
 const phase=clock%26;
 const turn=(a,b,duration)=>arrivalEase(phase,a,a+duration)*(1-arrivalEase(phase,b,b+duration));
 const boat=V.add(hearthBoatStand,[0,2,0]),lane=[-2.38,1.51,-8];
 const board=V.add(admissionPad,[0,.05,0]);
 return {role:'doctor',pos:[-2.11,0,5.87],yaw:2.89,phase:.52,scale:.99,jaw:0,
   stance:[-.075,.10],chestTurn:-.29*turn(7.6,12.6,1.1)+.18*turn(16.7,23.4,.88),
   lookFrom:lane,look:phase<15?boat:board,
   eyeTravel:turn(7,12,.18)+turn(16,23,.16),
   lookTravel:turn(7.12,12.12,.68)+turn(16.12,23.12,.56)};
}
// Cut on the existing arrival clock so loading halfway through the doctor's
// question shows admissions immediately, without replaying the walk.
function hearthArrivalStill(t){
 if(t<21)return 'art/hearth-landing-rain.webp';
 if(t<43)return 'art/hearth-footboard.webp';
 if(t<96)return 'art/hearth-admissions.webp';
 if(t<106)return 'art/hearth-footboard.webp';
 return 'art/bar.webp'; // Kez points out the window overlooking the ward.
}
function renderHearthArrival(t,bar=null){
 const r=renderer,live=r.presentingStory;
 if(live&&!bar)return arrivalTalk.ready(t)?arrivalTalk.render(t):r.storyFrame(hearthArrivalStill(t));
 const cart=hearthStretcherPose(t),z=cart.z,camera=bar?.camera||hearthArrivalCamera(t,z),up=V.basis();
 const clock=bar?hearthApronTime(bar):0;
 // The family and Kez went inside. The porters and patient are behind
 // the closed doors and Rook is already in the selected room.
 const actors=live?[]:bar?[hearthAfterAdmission(clock)]:hearthArrivalCast(t,cart);
 camera.surfacePan=clamp(.47+Math.atan2(camera.basis[2][0],camera.basis[2][2])*.14,0,1);camera.surfaceZoom=.78;
 if(bar&&!bar.motorPool){
   camera.paneTime=clock;
   // The sightline from the window is fixed. Give the skyline the full
   // height of the harbour painting instead of enlarging a short crop.
   if(live)camera.surfaceZoom=1;
 }
 camera.workLamps=bar?.lamps||[[-1.85,3.30,3.6,.68],[1.50,3.8,6.6,.52]];
 // The bar's own lamps stay on its side of the glass.
 if(live&&bar&&!bar.motorPool)camera.roomLamps=Landmarks.hearthArrivalHall();
 // The bar and its view of the ward share one rainy evening.
 const rain=live&&bar&&!bar.motorPool&&bar.place!=='stairs';
 const horizon=rain?hearthRain.horizon:'art/horizon-capital.webp',image=Art.image(horizon);
 if(image){
   if(hearthHarbour?.base!==image)hearthHarbour=prepareAtmosphere(image,portAtmospheres.capital,'New York/Manhattan');
   camera.atmosphere=hearthHarbour;
 }
 r.fog=null;r.spaceDust=null;r.begin(camera,horizon,'#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,t+clock);
 roomShader.around(r,'hearth',()=>{
 r.mesh('Hearth eastern apron',Landmarks.hearthArrivalHall,[0,0,0],1,up,{mode:5,cityTime:t+clock},'#ffffff',null,hearthApronLight(t,cart,actors));
 if(live&&bar&&!bar.motorPool){
   for(const x of [-6.2,6.2])r.glow([x-.13,2.19,21.70],'#ff903c',2.48);
 }
 // No shot in the motor pool or on the service stairs has the bar in view.
 if(!bar?.motorPool&&bar?.place!=='stairs'){
  r.mesh('Hearth arrivals bar',Landmarks.hearthBarRoom,hearthBarOrigin,1,up,26,'#ffffff',null,bar&&hearthBarFurnitureLight(bar));
  r.mesh('Hearth bottle stock',()=>Landmarks.hearthBarRoom().labels,hearthBarOrigin,1,up,26);
  if(bar)r.mesh('Hearth pressure glass',()=>Landmarks.hearthBarRoom().panes,hearthBarOrigin,1,up,25);
  if(rain)hearthRain.draw(r,clock);
 }
 r.mesh('Hearth motor pool',Landmarks.hearthMotorPool,motorPoolOrigin,1,up,17);
 r.mesh('Hearth motor pool deck',()=>Landmarks.hearthMotorPool().floor,motorPoolOrigin,1,up,5,'#ffffff',null,motorPoolFloorLight(bar?.motorPool?bar:null));
 if(bar?.motorPool)bar.handLight=motorCast.handLight(bar);
 if(bar?.seated)r.mesh('Hearth seated bench',hearthSeated.bench,motorPoolOrigin,1,up,17,'#ffffff',null,bar.handLight);
 else r.mesh('Hearth loaner bench',()=>Landmarks.hearthMotorPool().bench,motorPoolOrigin,1,up,17,'#ffffff',null,bar?.handLight);
 const reader=t<84.7?'waiting':t<86.4?'reading':'signed';
 r.mesh('Hearth reader '+reader,()=>Landmarks.admissionReader(reader),[0,0,0],1,up,24);
 if(reader==='reading')r.glow([-2.56,1.088,4.87+.059*Math.sin((t-84.7)*8)],'#efc581',.021);
 const landing=hearthBoatLanding();
 const lit=bar?.place==='stairs'&&!r.gl;
 r.mesh('Hearth relief boat'+(lit?' lit':''),lit?serviceStairs.mooredBoat(landing.boat):landing.boat,landing.pos,1,landing.axes,17);
 r.mesh('Hearth rescue boarding stair',landing.steps,landing.stair,1,landing.axes,17);
 const shuttle=bar?hearthApronTraffic(clock):havenTrack([64,16,68],[120,23,-80],2.7,t);
 drawShip(5,shuttle.pos,1.65,shuttle.basis,'#948f79',.28,r);
 for(const [i,[x,d,type]] of apronSupplies.entries()){
   r.mesh('arrival supply '+i,()=>Landmarks.apronServiceCart(type,i),[x,0,d],1,V.basis(.22-i*.13),type==='ward'?5:0);
 }
 const opening=arrivalEase(t,103,107)*(1-arrivalEase(t,116,119));
 for(const s of [-1,1])r.mesh('Hearth ward door',Landmarks.hearthWardLeaf,[s*(1.19+2.26*opening),0,22.12],1,up,17);
 // The ward doors have closed by the time the pilot visits the bar or
 // motor pool. Keep the original cast only for offline pose comparisons.
 if(!live){
   r.mesh('Hearth ambulance trolley',Landmarks.hearthStretcher,[0,0,z],1,up,17);
   r.mesh('Hearth rescue blankets',()=>Landmarks.hearthStretcher().bedding,[0,0,z],1,up,11,'#ffffff','art/deck-twill.webp');
   for(const x of [-.338,.338])for(const dz of [-.83,.83])
     r.mesh('custody-wheel',Landmarks.custodyWheel,[x,.138,z+dz],.60,V.basis(0,-cart.travel/.138));
   // The supine patient faces the canopy, with the raised pillow under his occiput.
   r.mesh('arrival head patient',()=>Landmarks.deckHead('patient'),[0,1.008,z-.666],1,V.basis(0,Math.PI/2),24,'#ffffff','art/survivor-head-wrap.webp');
   for(const actor of actors)arrivalActor(actor,t+clock);
 }
 if(bar?.motorPool)drawMotorPool(bar);
 else{
   // The parked ship can be seen from the apron through both workshop doors.
   const towardBay=V.sub(V.add(motorPoolStand,[0,2,0]),camera.eye);
   if(camera.eye[0]<79.45&&V.dot(camera.basis[2],towardBay)>0){
     const entry=V.add(camera.eye,V.mul(towardBay,(79.45-camera.eye[0])/towardBay[0]));
     if(Math.abs(entry[2])<9.2&&entry[1]<8)drawParkedLoaner(parkedLoaner());
   }
   if(bar&&!live){
     r.mesh('Hearth counter cloth',Landmarks.hearthBarTowel,[bar.rag[0],1.081,bar.rag[2]],1,up,11,'#ffffff','art/deck-twill.webp');
     for(const actor of bar.cast)arrivalActor(actor,bar.age);
   }
   bar?.dress?.();
 }
 });
 r.finish(true);
}
function hearthArrivalCast(t,cart){
 const z=cart.z,actors=[];
 const rookWalk=15*arrivalEase(t,23,46),rook=[-2.38,0,-10.46+rookWalk];
 const doctor=[-2.11,0,5.87],kez=[1.56,0,4.14];
 const look=(a,y=1.53)=>V.add(a,[0,y,0]),patient=[0,1.05,z-.80];
 const signing=arrivalEase(t,83,85)*(1-arrivalEase(t,89,91));
 const rookYaw=-.38*signing+.35*arrivalEase(t,97,105);
 actors.push({role:'rook',pos:rook,along:rookWalk,distance:15,yaw:rookYaw,phase:.08,
   look:V.mix(t<43?patient:t<96?look(doctor):patient,[-2.56,1.08,4.87],signing),
   hand:{at:V.add(admissionPad,[.005,.050,.012]),side:-1,weight:signing}});
 actors.push({role:'doctor',pos:doctor,yaw:2.89,phase:.52,scale:.99,look:t<40?patient:look(rook)});
 const kezWalk=11.7*arrivalEase(t,25,47);kez[2]-=11.7-kezWalk;
 actors.push({role:'kez',pos:kez,yaw:-.90*arrivalEase(t,44,48),along:kezWalk,distance:11.7,phase:.34,
   look:V.mix(patient,look(rook),arrivalEase(t,96,104))});
 for(const [role,end,phase] of [['porter',-1,.20],['orderly',1,.51]]){
   const pos=[0,0,z+end*1.455];
   actors.push({role,pos,yaw:0,along:cart.along,distance:cart.distance,phase,look:t>43&&t<96?look(doctor):[0,1.38,z+4.7],
     grips:s=>[s*.18,.98,z+end*1.07]});
 }
 // The girl and her father cross before the stretcher reaches the lane.
 // Their joined hands share a target in metres despite the different strides.
 const familyWalk=15*arrivalEase(t,7,33),fx=9.2-familyWalk;
 const father=[fx,0,1.77],daughter=[fx+.07,0,1.15],together=[fx-.045,.972,1.419];
 actors.push({role:'father',pos:father,yaw:-Math.PI/2,along:familyWalk,distance:15,phase:.27,
   look:V.mix([fx-2.2,1.56,1.8],look(daughter,1.19),arrivalEase(t,23,27)*(1-arrivalEase(t,32,35))),
   hand:{side:-1,at:together,weight:1}});
 actors.push({role:'daughter',pos:daughter,yaw:-Math.PI/2,along:familyWalk/.77,distance:15/.77,phase:.1,scale:.77,
   look:V.mix([fx-.68,.42,1.1],look(father),arrivalEase(t,27,30)*(1-arrivalEase(t,33,36))),
   hand:{side:1,at:together,weight:1}});
 return actors;
}

function hearthArrivalElapsed(){return Math.min(hearthArrivalEnd,cinema.frames[cinema.index].at+cinema.age)}
function beginHearthArrival(){
 const t=clamp(Number(p.hearthArrival?.at)||0,0,hearthArrivalEnd);
 const finish=()=>{delete p.hearthArrival;beginHearthRecruitment()};
 if(t===hearthArrivalEnd){finish();return}
 const index=hearthArrivalFrames.findLastIndex(f=>f.at<=t);
 p.port='Manhattan';p.hearthArrival={at:t};
 if(renderer.presentingStory){
   arrivalTalk.preload();Art.cache(hearthArrivalStill(t));
   for(const frame of hearthArrivalFrames)if(frame.at>t)Art.cache(hearthArrivalStill(frame.at));
 }else for(const art of ['rook-skin','doctor-skin','family-head-wrap','survivor-head-wrap','arrival-faces','arrival-survivors','arrival-family','arrival-workwear','arrival-travelwear','hearth-apron-materials','horizon-capital','deck-heads','deck-uniforms','deck-workwear','deck-bay-materials'])Art.cache('art/'+art+'.webp');
 playScene(hearthArrivalFrames,{title:'The east apron',location:'Hearth',hearthArrival:true},finish,{index,age:t-hearthArrivalFrames[index].at});
 save();
}
function updateHearthArrival(dt,draw=true){
 const old=hearthArrivalElapsed();cinema.age+=dt;worldClock+=dt;
 const t=hearthArrivalElapsed();
 if(t>=hearthArrivalEnd){advanceScene(true);return}
 const next=cinema.frames[cinema.index+1];
 if(next&&t>=next.at)advanceScene(false,t-next.at);
 const frame=cinema.frames[cinema.index],sub=ui.querySelector('.cinesub');
 if(sub)sub.style.display=cinema.age>frame.seconds+.45?'none':'';
 if(Math.floor(old/3)!==Math.floor(t/3))save();
 if(draw){renderHearthArrival(t);resizeOverlay()}
}
