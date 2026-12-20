'use strict';
// The west opening passes through the runway workshop already visible from
// admissions. The ship, work platforms and rails share the same metre scale.
const motorPoolOrigin=[90,0,0];
function buildHearthMotorPool({mesh,box,tube,join,cap,quad,panel}){
 let m=mesh();const room=m,steel='#50595b',yellow='#ba9046',iron='#333d40',light='#dbd3b6';
 m.surfaceAtlas='art/hearth-motor-pool-metals.webp';m.closedSolids=true;
 const deck=mesh();deck.surfaceAtlas=m.surfaceAtlas;deck.closedSolids=true;m.floor=deck;
 const plate=(at,size,tone='#7c817b',swatch=3)=>panel(m,at,size,tone,swatch);
 const rod=(a,b,r,tone=steel,n=12)=>tube(m,a,b,r,r,tone,n);
 function post(x,z){
   plate([x,.09,z],[.52,.18,.48]);box(m,[x,4.07,z],[.098,8.05,.335],steel);
   for(const dz of [-.17,.17])box(m,[x,4.07,z+dz],[.29,8.05,.042],steel);
   for(const dx of [-.18,.18])for(const dz of [-.15,.15])
     tube(m,[x+dx,.178,z+dz],[x+dx,.205,z+dz],.034,.034,iron,6);
 }
 function beamX(x,y,z,length,d=.32){
   box(m,[x,y,z],[length,d,.055],steel);
   for(const dy of [-d/2,d/2])box(m,[x,y+dy,z],[length,.04,.23],steel);
 }
 function catwalk(x0,x1,z){
   const x=(x0+x1)/2,span=x1-x0,y=3.92;
   for(const dz of [-.68,.68])beamX(x,y,z+dz,span,.22);
   for(let at=x0+.04;at<x1;at+=.12)box(m,[at,y+.075,z],[.049,.11,1.38],steel);
   for(let side of [-1,1]){
     const rail=z+side*.67;
     for(let at=x0;at<=x1+.01;at+=1.5)rod([at,y+.14,rail],[at,y+1.10,rail],.026,yellow);
     for(const h of [.62,1.10])rod([x0,y+h,rail],[x1,y+h,rail],.024,yellow);
   }
 }
 // The high strip windows alternate with insulated wall panels. The roof
 // trusses have top and bottom chords, diagonals, bearing seats and purlins.
 for(let ix=0;ix<9;ix++)for(let iz=0;iz<7;iz++){
   panel(deck,[-9.36+ix*2.48,-.082,-7.70+iz*2.56],[2.47,.164,2.55],'#797973',1);
 }
 // The sill bridges the 95 mm undercut at the wall. The slab below
 // the expansion joints prevents the exterior showing through a seam.
 box(deck,[1,-.195,0],[23.28,.075,18.12],iron);
 for(let j=0;j<7;j++)panel(deck,[12.11,-.082,-7.70+j*2.56],[.80,.164,2.55],"#797973",1);
 for(const z of [-9,9]){
   box(m,[.61,.043,z],[22.13,.10,.28],iron);
   for(let ix=0;ix<8;ix++){
     const x=-9.03+ix*2.96;
     const inside=Math.sign(z);
     for(let j=0;j<3;j++){
       plate([x,1.055+2.11*j,z],[2.95,2.10,.18],'#6b7872',j===0?2:0);
       box(m,[x,.07+2.11*j,z-inside*.102],[2.86,.032,.045],iron);
       for(const dx of [-1.35,1.35]){
         const at=[x+dx,.15+2.11*j,z-inside*.105];
         tube(m,at,[at[0],at[1],at[2]-inside*.019],.029,.025,steel,6);
       }
     }
     plate([x,7.94,z],[2.96,.83,.21],'#7c817b',3);
     box(m,[x,6.94,z],[2.84,1.12,.09],ix%3?'#758b93':'#8fa6aa',.14);
     for(const dx of [-1.43,-.47,.47,1.43])box(m,[x+dx,6.94,z],[.055,1.20,.18],iron);
   }
 }
 for(let iz=0;iz<6;iz++){
   const z=-7.50+3*iz;
   for(let iy=0;iy<4;iy++)plate([12.66,1.055+2.11*iy,z],[.20,2.10,2.99],'#6f7473',3);
 }
 box(m,[12.62,.052,0],[.24,.12,18],iron);
 // Returns around the opening connect to the smaller workshop on the apron.
 for(const z of [-7.52,7.52])plate([-10.57,3.94,z],[.28,7.88,3.04],'#657d72',2);
 plate([-10.57,7.35,0],[.29,1.90,12.2]);
 for(const x of [-10,-4.5,1,6.5,12]){
   for(const z of [-8.62,8.62])post(x,z);
   rod([x,7.21,-8.66],[x,7.21,8.66],.094,steel);
   for(const side of [-1,1]){
     rod([x,8.02,side*8.69],[x,9.51,0],.12,iron);
     for(let j=0;j<6;j++){
       const z=j*1.44,high=9.5-z*.171;
       rod([x,7.21,side*z],[x,high,side*z],.051,steel,10);
       rod([x,7.21,side*(z+1.44)],[x,high,side*z],.055,steel,10);
     }
   }
 }
 for(let iz=0;iz<12;iz++){
   const z=-8.30+iz*1.51,top=9.62-Math.abs(z)*.171;
   for(let j=0;j<8;j++)plate([-9.14+j*2.9125,top,z],[2.905,.12,1.53],'#66716e',0);
   beamX(1.05,top-.18,z,23.2,.12);
 }
 catwalk(-8,11.5,-7.82);
 for(const x of [-6.8,5.7])for(const z of [-4.15,4.12]){
   rod([x,7.22,z],[x,6.67,z],.019,iron);
   plate([x,6.61,z],[1.83,.12,.42]);
   box(m,[x,6.539,z],[1.66,.032,.34],light,.85);
   for(const dx of [-.65,-.33,0,.33,.65])box(m,[x+dx,6.515,z],[.018,.024,.36],iron);
 }
 // Load rails, a traversing bridge and its twin sheaves and chain block.
 for(const z of [-5.80,5.8])beamX(.8,6.27,z,21.7,.37);
 for(const x of [-2.88,-2.40]){
   box(m,[x,6.05,0],[.051,.47,12.03],yellow);
   for(const dy of [-.23,.23])box(m,[x,6.05+dy,0],[.21,.038,12.03],yellow);
 }
 for(let j=0;j<7;j++){
   const z=-5.49+j*1.67;
   rod([-2.83,6.22,z],[-2.42,5.87,z+1.40],.033,steel,8);
 }
 plate([-2.65,5.73,-2.14],[.87,.28,.73]);
 for(const z of [-2.32,-1.96]){
   tube(m,[-2.91,5.58,z],[-2.41,5.58,z],.13,.13,iron,32);
   for(const x of [-2.88,-2.45])tube(m,[x,5.58,z],[x+.024,5.58,z],.149,.149,yellow,32);
   for(const x of [-2.80,-2.56])rod([x,5.49,z],[x,4.15,z],.012,steel,8);
 }
 plate([-2.68,4.13,-2.14],[.40,.25,.53],yellow);
 let last=[-2.68,4.06,-2.14];
 for(let i=0;i<=12;i++){
   const a=-Math.PI/2-i*1.64*Math.PI/12,next=[-2.68,3.87+.132*Math.sin(a),-2.00+.132*Math.cos(a)];
   rod(last,next,.03,steel);last=next;
 }
 // Low yellow inset stripes lead into the open lane at the west door.
 for(const z of [-3.08,7.38]){
   for(let x=-10;x<=.3;x+=1.20)box(m,[x,.004,z],[.87,.007,.074],yellow);
 }
 for(let i=0;i<14;i++)box(m,[1.64,.004,1.12+i*.46],[.12,.008,.25],yellow);
 // The maintenance trench has separate leaves, lifting eyes and ribbed edges.
 for(let i=0;i<10;i++){
   const x=-7.25+i*.71;
   plate([x,.012,-.9],[.68,.022,1.18],'#6b6d64',3);
   for(const z of [-1.41,-.39])box(m,[x,.030,z],[.15,.010,.042],iron);
 }
 // Tool chests and drawer pulls under a suspended hose reel.
 for(let chest=0;chest<3;chest++){
   const x=2.72+2.06*chest,z=-7.26;
   plate([x,.658,z],[1.88,1.15,.80],'#758578',2);
   for(let j=0;j<5;j++){
     const h=.25+j*.191;
     box(m,[x,h,z+.42],[1.74,.162,.055],'#77837d');
     rod([x-.53,h+.041,z+.47],[x+.53,h+.041,z+.47],.013,iron);
   }
   plate([x,1.28,z],[1.99,.09,.93]);
 }
 const reel=[7.79,2.45,-8.53];
 tube(m,[reel[0],reel[1],-8.58],[reel[0],reel[1],-8.18],.30,.30,iron,28);
 for(let i=0;i<8;i++)tube(m,[7.79,2.45,-8.55+i*.045],[7.79,2.45,-8.53+i*.045],.32,.32,'#716f51',32);
 rod([7.49,2.45,-8.29],[7.49,.62,-8.29],.027,'#555846',12);
 // A removed drive sits across the aisle on its shipping cradle. The broad
 // flange opens onto swept rotor blades behind the rim.
 const engineZ=-6.85,engineY=1.32;
 const rim=(x,r,a)=>[x,engineY+r*Math.sin(a),engineZ+r*Math.cos(a)];
 for(const dz of [-.69,.69])plate([-1.62,.12,engineZ+dz],[3.7,.22,.15],steel);
 for(const x of [-2.79,-.40]){
   plate([x,.24,engineZ],[.21,.18,1.52],steel);
   for(const side of [-1,1]){
     rod([x,.32,engineZ+side*.62],[x,.95,engineZ+side*.50],.072,yellow);
     tube(m,[x,.88,engineZ+side*.50],[x,1.02,engineZ+side*.50],.10,.10,iron,16);
   }
 }
 for(const [x0,x1,r0,r1,tone] of [[-3.38,-2.99,.40,.53,iron],[-2.99,-2.42,.53,.60,'#857668'],
   [-2.42,-1.71,.60,.67,'#746f67'],[-1.71,-.77,.67,.60,'#839087'],[-.77,-.17,.60,.66,steel]]){
   tube(m,[x0,engineY,engineZ],[x1,engineY,engineZ],r0,r1,tone,40);
   tube(m,[x0,engineY,engineZ],[x0+.045,engineY,engineZ],r0+.033,r0+.033,'#9ca59a',40);
 }
 for(let i=0;i<32;i++){
   const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
   const back=rim(-.18,.66,a),backB=rim(-.18,.66,b),front=rim(.14,.71,a),frontB=rim(.14,.71,b);
   const inner=rim(.14,.635,a),innerB=rim(.14,.635,b);
   quad(m,back,backB,frontB,front,steel,0,[-.02,engineY,engineZ]);
   quad(m,front,frontB,innerB,inner,'#acb0a2',0,[-.1,engineY,engineZ]);
   quad(m,inner,innerB,rim(-.155,.60,b),rim(-.155,.60,a),iron,0,rim(0,.9,(a+b)/2));
   // Convex cross-sections give each twisted blade two reflective faces and
   // a thin leading edge visible in both renderers.
   const foil=(x,r,t)=>[rim(x,r,t),rim(x-.03,r,t+.068),rim(x-.085,r,t+.13)];
   const root=foil(.045,.18,a-.15),tip=foil(-.065,.626,a+.15);
   join(m,root,tip,i%4===0?'#a4ada3':'#7b8987');
   cap(m,tip,steel,0,root[0]);cap(m,root,steel,0,tip[0]);
 }
 tube(m,[-.17,engineY,engineZ],[.055,engineY,engineZ],.24,.20,iron,32);
 tube(m,[.055,engineY,engineZ],[.24,engineY,engineZ],.20,.050,'#a9ac9c',32);
 for(let i=0;i<9;i++){
   const a=i*Math.PI*2/9;
   const path=[rim(-2.90,.55,a),rim(-2.70,.715,a+.09),rim(-1.78,.752,a+.13),rim(-1.55,.69,a+.13)];
   for(let j=1;j<path.length;j++)rod(path[j-1],path[j],.024,i%3?'#85765f':'#a9a89b');
   for(const x of [-2.53,-1.98])rod(rim(x,.687,a+.13),rim(x,.758,a+.13),.041,iron,8);
 }
 // Oil filters, shipping tins and gasket bins are stored on separate shelves.
 for(const x of [3.8,6,8.2])for(const z of [7.75,8.50])plate([x,1.48,z],[.058,2.96,.064],steel);
 for(const [level,y] of [.29,1.14,2.0].entries()){
   plate([6,y,8.13],[4.46,.085,.84]);
   for(let j=0;j<9-level;j++){
     const x=4.04+j*.48,z=8.10+(j%2)*.07,h=y+.044;
     if((j+level)%3===0){
       plate([x,h+.17,z],[.38,.34,.51],'#797b65',2);
       box(m,[x,h+.26,z-.262],[.17,.064,.012],'#c9c5a5');
     }else{
       tube(m,[x,h,z],[x,h+.37,z],.144,.144,j%3?'#807e6c':'#83958d',20);
       for(const dy of [.035,.315,.366])tube(m,[x,h+dy,z],[x,h+dy+.012,z],.151,.151,steel,20);
     }
   }
 }
 room.platform=h=>buildHearthLadder({mesh,box,tube,panel},h);
 room.bench=buildHearthBench({mesh,box,tube,join,cap,quad,panel},room.surfaceAtlas);
 return room;
}

// A folding platform reaches the sill from the port side. The shorter
// braced legs keep the flight of steps clear of the adjacent service lane.
function buildHearthLadder({mesh,box,tube,panel},height){
 const m=mesh(),gold='#d19a39',lip='#dfb75a',steel='#666564',dark='#343537';
 m.surfaceAtlas='art/hearth-motor-pool-metals.webp';m.closedSolids=true;
 const rod=(a,b,r,tone=steel,n=10)=>tube(m,a,b,r,r,tone,n);
 const steps=Math.ceil(height/.244),run=height*.43;
 const front=t=>-.235-run*(1-t),back=t=>.225+.087*(1-t);
 const half=.305;
 m.feet=[];
 for(const side of [-1,1]){
  const z=side*half;
  for(const at of [front,back]){
   const foot=at(0);
   m.feet.push([foot,0,z]);
   box(m,[foot,.026,z],[.141,.052,.099],dark);
   box(m,[foot,.062,z],[.102,.027,.080],steel);
   rod([foot,.065,z],[at(1),height-.025,z],.032,gold,8);
   rod([at(.055),.055*height,z],[at(.107),.107*height,z],.036,dark,8);
   rod([at(1),height-.09,z-side*.038],[at(1),height-.09,z+side*.042],.065,steel,16);
   rod([at(1),height-.09,z+side*.041],[at(1),height-.09,z+side*.054],.026,lip,6);
  }
  const knee=[-.162,height*.49,z];
  for(const at of [front,back])rod([at(.415),height*.415,z],knee,.018);
  rod([knee[0],knee[1],z-.034],[knee[0],knee[1],z+.034],.025,dark);
  // Small folding grab rails, with an open exit toward the cabin.
  const grip=[[front(.74),height*.74],[front(.74),height+.134],[-.314,height+.19],[.044,height+.19],[.09,height+.14],[.09,height-.012]];
  for(let i=1;i<grip.length;i++)rod([...grip[i-1],z],[...grip[i],z],.018,gold);
  rod([-.256,height+.19,z],[.003,height+.19,z],.022,dark);
 }
 for(const t of [.14,.61])rod([back(t),t*height,-half],[back(t),t*height,half],.024);
 for(const side of [-1,1])rod([back(.14),height*.14,half*side],[back(.61),height*.61,-half*side],.011);
 for(let i=1;i<steps;i++){
  const t=i/steps,y=t*height-.017,x=front(t);
  box(m,[x,y,0],[.14,.034,.605],steel);
  box(m,[x-.065,y,0],[.017,.035,.61],lip);
  for(const offset of [-.032,.006,.044])box(m,[x+offset,y+.018,0],[.013,.005,.54],dark);
  for(const sign of [-1,1])rod([x,y,sign*.326],[x,y,sign*.347],.014,steel,6);
 }
 panel(m,[0,height-.024,0],[.54,.048,.642],'#817766',3);
 for(const x of [-.267,.267])box(m,[x,height-.027,0],[.022,.055,.654],gold);
 return m;
}

const motorPoolHullAxes=V.basis(2.12),motorPoolStand=[84.5,0,3.22];
let loanerBerth;
function parkedLoaner(){
 // Recruitment precedes the first outfitting visit. A restored pilot gets
 // a fresh pose measured around that pilot's own mounted equipment.
 if(loanerBerth?.pilot!==p){
   // Lower the jacks for service, keeping 26 cm under the lowest fitting.
   const clearance=parkedEnvelope(motorPoolHullAxes).clearance-.32;
   loanerBerth={pilot:p,clearance,pos:V.add(motorPoolStand,[0,clearance,0]),direction:motorPoolHullAxes};
 }
 return loanerBerth;
}
let motorPoolVisit=null;
function showMotorPool(speaker,line){
 motorCast.preload();
 const record=p.recruitment,prior=record.bayMoment;
 const sameLine=prior?.line===line;
 motorPoolVisit={speaker,line,age:sameLine?prior.age:0,clock:prior?.clock||0};
 for(const name of ['waylark-airframe','waylark-writ','hearth-handover','hearth-motor-pool-metals','hearth-apron-materials','deck-engineering','deck-bay-materials','rook-skin','arrival-faces','arrival-workwear','hearth-bar-workwear','hearth-bar-cast','kade-skin','horizon-capital'])
   Art.cache('art/'+name+'.webp');
 setBackdrop('');overlay.style.display='none';renderMotorPool(0);
}
function motorPoolParty(record,view){
 const {pos,direction,clearance}=parkedLoaner();
 const cameraMode=record.bayView||'bench',invited=!!p.hearthConcern;
 const rook=[93.48,0,2.72],officer=[93.48,0,3.62];
 const push=5.85*arrivalEase(view.clock,1.2,11.3),battery=[94.20-push,0,-5.10],cartAxes=V.basis(Math.PI/2);
 const fitter=V.add(battery,[1.45,0,0]),rails=s=>mountToWorld([-s*.18,1.03,1],battery,cartAxes,1);
 const stage=record.outfit,offer=hearthMeetings.outfit.length;
 const slide=stage>offer?1:stage===offer?arrivalEase(view.age,1.15,2.65):0;
 const release=stage>offer?1:stage===offer?arrivalEase(view.age,2.55,3.45):0;
 // Let the clasp pass under Kade’s fingertips before Rook closes his hand.
 const receive=stage>offer?1:stage===offer?arrivalEase(view.age,2.40,3.23):0;
 const tag=[93.91,.980,3.36-.39*slide],speaking=s=>view.speaker===s?recordedJaw(hearthSpeech[VoiceBank.key(view.line,s)],view.age):0;
 const glance=arrivalEase(view.age,.4,1.15)*(1-arrivalEase(view.age,3.15,4.05));
 const rookLook=V.mix(V.add(officer,[0,1.48,0]),stage===1||stage===2?pos:tag,glance);
 const officerLook=V.mix(V.add(rook,[0,1.52,0]),stage===2?pos:tag,glance);
 const cast=[
   {role:'rook',pos:rook,yaw:1.04,phase:.11,seatLean:-.24,restHands:true,look:rookLook,jaw:speaking('Elias Rook'),
    pad:[93.894+.031*receive,.979+.0106*receive+.024*Math.sin(Math.PI*receive),2.78+.174*receive],press:receive,
    palmPitch:s=>s<0?-.21*receive:0,
    grips:s=>s<0?[93.87,1.004+.015*receive,2.77+.195*receive]:[93.84,1.004,2.48]},
   {role:'fitter',pos:fitter,yaw:-Math.PI/2,phase:.55,along:push,distance:5.85,seatLean:-.10,
    look:V.mix(V.add(fitter,[-3,1.35,0]),pos,arrivalEase(view.clock,11.1,12.4)),jaw:0,grips:rails}
 ];
 if(invited)cast.push({role:'kade',pos:officer,yaw:2.02,phase:.24,seatLean:-.22,restHands:true,look:officerLook,jaw:speaking('Kade'),
   pad:[93.916,.9896+.055*Math.sin(Math.PI*release)-.0106*release,tag[2]-.013+.31*release],
   press:1-release,reachAcross:slide*(1-release),
   palmPitch:s=>s>0?-.24*(1-release):0,
   grips:s=>s<0?[93.84,1.004,3.84]:[93.87,1.019+.004*(1-release)+.05*Math.sin(release*Math.PI)-.015*release,3.39-.39*slide+.31*release]});
 else cast.push({role:'clerk',pos:officer,yaw:2.02,phase:.47,look:V.add(rook,[0,1.5,0]),jaw:0});
 let camera;
 if(cameraMode==='airframe')camera=lookAt([88.40,3.06,-5.44],pos,.72);
 else if(cameraMode==='gun'){
   const mount=weaponMounts().find(m=>!m.key.startsWith('t'));
   if(mount){
     const axis=playerMountPose(+mount.key,false,U.guns[mount.index],{pos,direction});
     const point=axis.center,eye=V.add(point,V.add(V.mul(axis.socketBasis[1],1.25),
       V.add(V.mul(axis.socketBasis[0],.83),V.mul(axis.axis,1.41))));
     eye[1]=Math.max(.24,eye[1]);camera=lookAt(eye,point,.84);
   }
   camera??=lookAt([80.66,1.13,-1.79],[83.92,1.58,-.42],.74);
 }else if(cameraMode==='tag')camera=lookAt([94.48,1.39,3.12],tag,.55);
 else if(invited&&stage===2){
   const q=arrivalEase(view.age,.20,2.85);
   camera=lookAt(V.mix([91.52,1.48,1.94],[90.78,1.88,.67],q),pos,.91);
 }else camera=lookAt([95.34,1.45,3.48],[93.53,1.26,3.16],.82);
 return {motorPool:true,camera,cast,tag,pos,direction,battery,cartAxes,push,age:view.clock,clearance,
   lamps:hearthBenchLamps};
}
function hearthLadderPose(hull,room){
 if(!hull.boardingSill)return null;
 const [x,y,z]=V.mul(hull.boardingSill,pilotHullScale),height=room.clearance+y-.45;
 const origin=mountToWorld([-x-.43,0,z],[room.pos[0],0,room.pos[2]],room.direction,1);
 return {height,origin};
}
function drawParkedLoaner(room){
 const r=renderer,pose={pos:room.pos,direction:room.direction};
 const floor=[room.pos[0],0,room.pos[2]],model=ship().model,hull=shipMesh(model),sockets=parkedGearSockets(hull);
 r.mesh('motor pool gear '+model+' '+room.clearance.toFixed(3),()=>Landmarks.parkedUndercarriage(sockets,room.clearance),floor,1,room.direction);
 drawShip(model,room.pos,pilotHullScale,room.direction,ship().livery||null,0,r);
 visitPlayerEquipment(pose,r);
 const step=hearthLadderPose(hull,room);
 if(step)r.mesh('Hearth ladder '+step.height.toFixed(3),()=>Landmarks.hearthMotorPool().platform(step.height),
   step.origin,1,room.direction,17);
}
function drawMotorPool(room){
 const r=renderer;
 drawParkedLoaner(room);
 r.mesh('motor pool floor cart',()=>Landmarks.apronServiceCart('power',1),room.battery,1,room.cartAxes);
 for(const side of [-1,1])for(const z of [-.65,.65]){
   const pos=mountToWorld([side*.649,.20,z],room.battery,room.cartAxes,1);
   const axes=V.basis(0,room.push/.20).map(axis=>worldWeaponAxis(axis,room.cartAxes));
   r.mesh('motor pool rolling hub '+side,()=>Landmarks.cartHub(side),pos,1,axes,17);
 }
 r.mesh('motor pool supply cart',()=>Landmarks.apronServiceCart('samples',0),[99.12,0,6.85],1,V.basis(.24));
 r.mesh('motor pool tag shadow',()=>Landmarks.loanerTag().shadow,room.tag,1,V.basis(.22));
 r.mesh('motor pool ignition tag',Landmarks.loanerTag,room.tag,1,V.basis(.22),0,'#ffffff',null,room.handLight);
 for(const actor of room.cast)if(!motorCast.draw(actor,room.age,r))arrivalActor(actor,room.age);
}
function renderMotorPool(dt){
 if(!p?.recruitment||!motorPoolVisit||motorCast.loading())return;
 const view=motorPoolVisit;view.age+=dt;view.clock+=dt;
 p.recruitment.bayMoment={age:view.age,clock:view.clock,line:view.line};
 renderHearthArrival(hearthArrivalEnd,motorPoolParty(p.recruitment,view));
}

function buildWorkshopHub(side,{mesh,tube}){
 const m=mesh();
 for(let i=0;i<6;i++){
   const a=i*Math.PI/3,y=.084*Math.sin(a),z=.084*Math.cos(a);
   tube(m,[-side*.006,y,z],[side*.010,y,z],.013,.013,'#979c8f',6);
 }
 tube(m,[0,.123,.024],[side*.022,.123,.024],.005,.006,'#b69c63',8);
 return m;
}

let motorPoolFloorMap;
function motorPoolFloorLight(room){
 const density=18,w=427,h=331;
 if(!motorPoolFloorMap){
   const base=new Uint8Array(w*h),x0=-10.65,z0=-9.15;
   const map={w,h,density,x0,z0,base,pixels:new Uint8Array(base),revision:0,layer:'motor pool'};
   for(let z=0;z<h;z++)for(let x=0;x<w;x++){
     const atX=x/density+x0,atZ=z/density+z0;
     const opening=(1-arrivalEase(atX,-9,6))*(1-arrivalEase(Math.abs(atZ),4.1,8));
     base[z*w+x]=Math.round(175+67*opening);
   }
   const shadow=(...args)=>shadeDeckFootprint(map,base,...args);
   for(const x of [-10,-4.5,1,6.5,12])for(const z of [-8.62,8.62])shadow(x+.14,z,.72,.59,.56);
   for(const x of [2.72,4.78,6.84])shadow(x,-7.26,1.4,.79,.57);
   shadow(4.12,3.17,.8,1.9,.49);
   for(const dx of [-.325,.325])for(const dz of [-1.29,1.29])shadow(4.12+dx,3.17+dz,.14,.16,.77);
   motorPoolFloorMap=map;
 }
 const map=motorPoolFloorMap,frame=room?Math.floor(room.age*18):-1;
 if(map.frame===frame&&map.pilot===p)return map;
 map.frame=frame;map.pilot=p;map.pixels.set(map.base);
 const shade=(x,z,rx,rz,power)=>shadeDeckFootprint(map,map.pixels,x-90,z,rx,rz,power);
 if(room){
   const floor=[room.pos[0],0,room.pos[2]];
   for(let z=-1.5;z<1.7;z+=.58){
     const at=mountToWorld([0,0,z],floor,room.direction,pilotHullScale);
     shade(at[0]+.33,at[2]+.16,z<.81?2.4:1.37,z<.81?2.6:1.26,.34);
   }
   const step=hearthLadderPose(shipMesh(ship().model),room);
   if(step){
     shade(step.origin[0],step.origin[2],1.13,.84,.40);
     for(const x of [.312,-.235-step.height*.43])for(const z of [-.305,.305]){
       const foot=mountToWorld([x,0,z],step.origin,room.direction,1);
       shade(foot[0],foot[2],.19,.16,.76);
     }
   }
   for(const socket of parkedGearSockets(shipMesh(ship().model))){
     const at=mountToWorld(socket,floor,room.direction,1);shade(at[0],at[2],.55,.52,.74);
   }
   for(const [x,,z] of [room.battery,[99.12,0,6.85]])shade(x,z,1.28,.86,.63);
   for(const actor of room.cast){
     shade(actor.pos[0]+.10,actor.pos[2],.42,.55,.44);
     for(const side of [-1,1]){
       const f=custodyFoot(actor.along||0,actor.phase+(side<0?.65:0),actor.distance||1);
       const at=mountToWorld([.108*side,0,f.reach+.044],actor.pos,V.basis(actor.yaw),1);
       shade(at[0],at[2],.15,.16,.73);
     }
   }
 }
 map.revision++;return map;
}
