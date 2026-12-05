'use strict';
const hearthBarOrigin=[-17.1,2.2,15.49];

// The public bar occupies the two glazed bays on the west wall of the
// rescue apron. Coordinates are shared with admissions, including its ward.
function buildHearthBar({mesh,box,tube,join,cap,quad,mean,add,panel}){
 const m=mesh(),wood='#72563e',brass='#af8c55',iron='#3c443f',hide='#774e43',glaze='#557068';
 m.surfaceAtlas='art/hearth-bar-materials.webp';m.closedSolids=true;
 const board=(p,size,swatch=0)=>panel(m,p,size,[wood,hide,brass,glaze][swatch],swatch);
 const rod=(a,b,r,tone=brass,n=12)=>tube(m,a,b,r,r,tone,n);
 const profile=(x,z,rows,color,n=24,em=0)=>{
   const rings=rows.map(([y,r])=>Array.from({length:n},(_,i)=>{
     const a=i*2*Math.PI/n;return [x+r*Math.cos(a),y,z+r*Math.sin(a)];
   }));
   for(let j=1;j<rings.length;j++)join(m,rings[j-1],rings[j],color,em);
   const inside=[x,(rows[0][0]+rows.at(-1)[0])*.5,z];
   cap(m,rings[0],color,em,inside);cap(m,rings.at(-1),color,em,inside);
 };
 function bottle(x,y,z,h,r,i){
   const glass=['#4a6749','#765239','#638182','#7d794f'][i%4];
   const bulb=i%3===1?.51:.64;
   profile(x,z,[[y,r*.81],[y+.012,r],[y+h*bulb,r],[y+h*.78,r*.53],[y+h*.81,r*.35],[y+h*.94,r*.34],[y+h*.95,r*.40],[y+h,r*.40]],glass,16);
   tube(m,[x,y+h*.23,z],[x,y+h*.49,z],r*1.023,r*1.023,i%2?'#c2b499':'#967b57',16);
   tube(m,[x,y+h*.85,z],[x,y+h*.91,z],r*.36,r*.36,i%2?'#c2b499':'#8e5c43',16);
   tube(m,[x,y+h*.98,z],[x,y+h+.012,z],r*.405,r*.405,i%2?brass:iron,12);
 }
 function mug(x,y,z,tone='#7c8176'){
   profile(x,z,[[y,.044],[y+.009,.054],[y+.112,.057],[y+.13,.061]],tone,24);
   tube(m,[x,y+.13,z],[x,y+.132,z],.050,.050,'#473a2c',24);
   const handle=[[.041,.106],[.078,.114],[.094,.090],[.09,.055],[.071,.041],[.046,.048]];
   for(let j=1;j<handle.length;j++)rod([x+handle[j-1][0],y+handle[j-1][1],z],[x+handle[j][0],y+handle[j][1],z],.008,tone,8);
 }
 function tableLamp(x,z,y){
   profile(x,z,[[y,.095],[y+.018,.099],[y+.039,.064],[y+.058,.027],[y+.22,.018],[y+.245,.043]],brass);
   profile(x,z,[[y+.247,.063],[y+.252,.106],[y+.269,.110],[y+.341,.080],[y+.367,.032]],'#d1a76f',32,.34);
   tube(m,[x,y+.246,z],[x,y+.252,z],.092,.098,'#f6d7a2',28,.78);
 }
 function boothCushions(x,end,side){
   // The rolled seat edge and the fluted back catch light in profile.
   // The padding flattens at each stitched channel and where it meets the frame.
   const first=m.p.length;
   const seat=(y,rx,rz)=>Array.from({length:40},(_,i)=>{
     const a=i*Math.PI/20,c=Math.cos(a),s=Math.sin(a);
     return [x+rx*Math.sign(c)*Math.abs(c)**.25,y,end+rz*Math.sign(s)*Math.abs(s)**.26];
   });
   const rounds=[seat(.447,.916,.318),seat(.460,.944,.346),seat(.489,.958,.355),seat(.517,.934,.345),seat(.524,.89,.309)];
   for(let j=1;j<rounds.length;j++)join(m,rounds[j-1],rounds[j],hide);
   cap(m,rounds[0],hide,0,[x,.48,end]);cap(m,rounds.at(-1),hide,0,[x,.48,end]);
   const point=(i,j,lining=false)=>{
     const u=i/48,v=j/8,along=-.949+1.898*u,y=.506+.548*v;
     const padding=.021+.055*Math.sin(Math.PI*v)**.62*(.28+.72*Math.sin(Math.PI*8*u)**2);
     const depth=lining?.39:.218-padding+.090*v;
     return [x+along,y,end+side*depth];
   };
   for(let i=0;i<48;i++)for(let j=0;j<8;j++){
     const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
     const A=point(i,j,true),B=point(i+1,j,true),C=point(i+1,j+1,true),D=point(i,j+1,true);
     const inside=[x,.78,end+side*.34];
     quad(m,a,b,c,d,hide,0,add(mean([a,b,c,d]),[0,0,side*.08]));
     quad(m,A,D,C,B,hide,0,inside);
     if(i===0)quad(m,a,d,D,A,hide,0,inside);
     if(i===47)quad(m,b,B,C,c,hide,0,inside);
     if(j===0)quad(m,a,A,B,b,hide,0,inside);
     if(j===7)quad(m,d,c,C,D,hide,0,inside);
   }
   mapSurfaceTriangles(m,first,m.p.length,(px,y,z)=>atlasQuarter(1,.50+(px-x)*.48,y>.526?.94-(y-.506)*1.56:.50+(z-end)*1.23));
   for(let i=1;i<40;i++)rod(rounds[2][i-1],rounds[2][i],.0061,'#765044',8);
   rod(rounds[2].at(-1),rounds[2][0],.0061,'#765044',8);
   for(let i=1;i<8;i++){
     const p=point(i*6,4);
     tube(m,add(p,[0,0,side*.002]),add(p,[0,0,-side*.006]),.012,.013,'#71493c',12);
   }
 }
 // One joist per bay, skirting, an inward-opening street door and a separate
 // service door behind the counter. Most of the eastern wall is the apron glass.
 for(let i=0;i<10;i++)for(let j=0;j<7;j++)board([-21.42+i*.944,-.069,9.52+j*2],[.93,.14,1.985],3);
 for(const x of [-21.90,-12.43])board([x,.41,15.5],[.16,.81,13.96]);
 for(const z of [8.45,22.53]){
   for(let j=0;j<8;j++)for(let k=0;k<4;k++)board([-21.365+j*1.2325,.545+k*1.09,z],[1.2325,1.09,.17],3);
   board([-17.05,.49,z+(z<10?.13:-.13)],[9.82,.97,.15]);
   for(let i=0;i<6;i++)board([-21.14+i*1.59,.49,z+(z<10?.227:-.227)],[1.40,.73,.076]);
 }
 for(let j=0;j<11;j++)for(let k=0;k<4;k++)board([-21.98,.55+1.10*k,9.09+j*1.28],[.18,1.10,1.28],3);
 for(let i=0;i<7;i++){
   const z=9.49+i*2;
   board([-17.10,4.48,z],[9.9,.17,1.995]);board([-17.1,4.28,z-1],[10,.26,.17]);
 }
 for(const x of [-19.2,-14.4]){
   board([x,1.10,8.59],[1.18,2.19,.19]);
   board([x,1.66,8.71],[.75,.67,.075],3);
   rod([x-.36,.91,8.78],[x-.36,1.12,8.78],.025);
 }
 // Joinery along the curved public edge, the foot rail and its feet,
 // under-counter refrigerator doors, drip tray and four brass beer pulls.
 const counterX=-18.69;
 for(let j=0;j<5;j++){
   const z=10.62+j*2.06;
   board([counterX,.50,z],[.93,.995,2.06]);board([counterX,1.034,z],[1.25,.093,2.07]);
   board([counterX+.494,.52,z],[.08,.65,1.84]);
   board([counterX+.543,.52,z],[.042,.51,1.66]);
   box(m,[counterX-.54,.54,z],[.14,.73,1.83],'#74827a');
   rod([counterX-.64,.71,z-.46],[counterX-.64,.71,z-.15],.020,iron);
   rod([counterX+.64,.18,z],[counterX+.91,.18,z],.024,brass);
 }
 rod([counterX+.91,.18,9.66],[counterX+.91,.18,19.84],.036);
 board([counterX,1.092,13.44],[.41,.033,.91],2);
 for(let i=0;i<9;i++)box(m,[counterX,1.112,13.1+i*.084],[.32,.01,.018],iron);
 for(let i=0;i<4;i++){
   const z=13.12+i*.20;
   rod([counterX-.20,1.09,z],[counterX-.20,1.49,z],.029);
   rod([counterX-.20,1.44,z],[counterX+.008,1.44,z],.025);
   rod([counterX+.008,1.44,z],[counterX+.008,1.35,z],.017);
   rod([counterX-.067,1.46,z],[counterX-.11,1.63,z],.018,i%2?wood:iron);
 }
 const ledges=[1.13,1.83,2.5],bottleTints=[0,1,1,3,2];
 for(const [level,y] of ledges.entries()){
   board([-21.54,y-.045,15.68],[.63,.09,8.86]);
   for(let j=0;j<4;j++)rod([-21.75,y-.38,12.02+j*2.36],[-21.33,y-.06,12.02+j*2.36],.025,iron);
   for(let group=0;group<6;group++){
     if((level===0&&group<3)||(level===1&&group===1))continue;
     const count=2+(group*3+level)%4,type=bottleTints[(group+2*level)%5];
     for(let j=0;j<count;j++){
       const z=11.53+group*1.44+j*.158+.033*Math.sin(j*4.71+level);
       bottle(-21.54+.084*Math.cos(j*3.45+level),y,z,.24+.042*((group+level)%4),.05+.008*type,type);
     }
   }
 }
 // Two brass group heads on a pressure brewer, with projecting portafilter
 // handles, a steam wand and a needle gauge facing the bartender.
 const brewerX=-21.48,brewerZ=12.87;
 board([brewerX,1.224,brewerZ],[.54,.18,1.18],2);
 rod([brewerX-.02,1.51,brewerZ-.47],[brewerX-.02,1.51,brewerZ+.47],.175,'#957448',28);
 for(const side of [-1,1]){
   const z=brewerZ+side*.46;
   rod([brewerX-.02,1.51,z],[brewerX-.02,1.51,z+side*.035],.187,brass,32);
   rod([brewerX-.02,1.31,z],[brewerX-.02,1.44,z],.071,iron);
   rod([brewerX+.09,1.49,z-side*.21],[brewerX+.22,1.49,z-side*.21],.046,brass);
   rod([brewerX+.22,1.49,z-side*.21],[brewerX+.22,1.428,z-side*.21],.046,iron);
   rod([brewerX+.22,1.448,z-side*.21],[brewerX+.309,1.439,z-side*.15],.014,'#4f463b');
   mug(brewerX+.18,1.314,z-side*.20,'#c8baa0');
 }
 const gauge=[brewerX+.16,1.563,brewerZ];
 rod(gauge,[gauge[0]+.017,gauge[1],gauge[2]],.059,brass,28);
 rod([gauge[0]+.017,gauge[1],gauge[2]],[gauge[0]+.020,gauge[1],gauge[2]],.049,'#c9be9d',28);
 rod([gauge[0]+.023,gauge[1],gauge[2]],[gauge[0]+.023,gauge[1]+.031,gauge[2]-.018],.004,iron,8);
 for(const z of [brewerZ-.12,brewerZ+.12])rod([brewerX-.04,1.68,z],[brewerX-.04,1.727,z],.036,brass);
 rod([brewerX+.10,1.53,brewerZ+.49],[brewerX+.23,1.48,brewerZ+.58],.013,brass);
 rod([brewerX+.23,1.48,brewerZ+.58],[brewerX+.21,1.36,brewerZ+.59],.010,brass);
 for(let i=0;i<5;i++)mug(brewerX,1.13,13.90+i*.157,'#a9afa2');
 // Shallow sinks, a drainboard, a dish rail and a till.
 board([-20.99,.90,20.19],[1.47,.12,1.78],2);
 box(m,[-21,.969,20.08],[.97,.019,.82],iron);
 rod([-21.54,.98,20.08],[-21.54,1.34,20.08],.024);
 rod([-21.54,1.34,20.08],[-21.27,1.34,20.08],.024);
 rod([-21.27,1.34,20.08],[-21.27,1.25,20.08],.020);
 for(let i=0;i<6;i++){
   const x=-21.55+i*.112;
   rod([x,.979,20.55],[x,.979,20.98],.011,'#89928a',8);
 }
 board([counterX,1.13,17.81],[.44,.10,.51],2);box(m,[counterX-.07,1.28,17.8],[.065,.26,.41],iron);
 box(m,[counterX-.109,1.291,17.8],[.016,.17,.33],'#8cb6a0',.18);
 for(let j=0;j<6;j++)mug(counterX+.18,1.081,10.10+.157*j);
 for(const z of [12.01,14.59,16.20,19.14]){
   const x=counterX+1.13;
   profile(x,z,[[.005,.246],[.029,.25],[.050,.149],[.081,.069],[.65,.055],[.69,.213]],iron);
   profile(x,z,[[.685,.204],[.707,.235],[.75,.241],[.771,.208]],hide,32);
 }
 // Each booth has a fixed upholstered bench on either side, a ribbed
 // end panel, perimeter welting, and a pedestal bolted to the tile.
 for(const z of [11.48,15.28,19.55]){
   const x=-14.34;
   for(const side of [-1,1]){
     const end=z+side*.78;
     board([x,.225,end],[1.86,.45,.68]);
     boothCushions(x,end,side);
     rod([x-.94,1.056,end+side*.34],[x+.94,1.056,end+side*.34],.016,brass,12);
   }
   profile(x,z,[[.006,.270],[.035,.282],[.066,.15],[.11,.066],[.65,.064],[.71,.24]],iron);
   board([x,.741,z],[1.75,.078,.92]);rod([x-.84,.735,z-.47],[x+.84,.735,z-.47],.014);
   tableLamp(x+.48,z,.783);mug(x-.25,.783,z+.23);mug(x-.48,.783,z-.23,'#9e9381');
 }
 // Caged amber pendants light the bar and form a line towards the last booth.
 for(const z of [11.46,15.27,19.55]){
   for(const x of [-18.44,-14.1]){
     rod([x,3.28,z],[x,4.33,z],.017,iron,8);
     profile(x,z,[[3.04,.158],[3.08,.207],[3.21,.15],[3.29,.057]],brass,24);
     tube(m,[x,3.018,z],[x,3.045,z],.142,.158,'#ffe0a1',24,.90);
     for(let k=0;k<6;k++){
       const a=k*Math.PI/3;
       rod([x+.157*Math.cos(a),3.075,z+.157*Math.sin(a)],[x+.098*Math.cos(a),2.986,z+.098*Math.sin(a)],.007,iron,6);
     }
   }
 }
 for(let i=0;i<m.p.length;i++)m.p[i]-=hearthBarOrigin[i%3];
 return m;
}

let hearthBarVisit=null;
// The clinic shuttle banks over the city and descends on the near leg.
function hearthApronTraffic(clock){
 const phase=(clock+11)*.021,cs=Math.cos(phase),sn=Math.sin(phase);
 const axis=V.unit([73*sn,4.5*sn,-128*cs]);
 return {pos:[137-73*cs,20.5-4.5*cs,68-128*sn],
   basis:V.basis(Math.atan2(axis[0],axis[2]),Math.asin(axis[1]),.13*sn)};
}
function showHearthBar(place,speaker='',line=''){
 const visit=p.recruitment,prior=visit.barMoment;
 const age=prior?.place===place?prior.age:0;
 // The clock belongs to this pilot. Leaving for Equipment or restoring a
 // save mid-crossing preserves the people on both sides of the glass.
 hearthBarVisit={place,speaker,line,age,lineAge:0,clock:prior?.clock||0};
 for(const name of ['hearth-bar-head-wrap','arrival-head-wrap','family-head-wrap','survivor-head-wrap','hearth-bar-cast','hearth-bar-workwear','hearth-bar-materials','hearth-apron-materials','arrival-faces','arrival-family','arrival-survivors','arrival-workwear','arrival-travelwear','horizon-capital'])
   Art.cache('art/'+name+'.webp');
 setBackdrop('');overlay.style.display='none';
 renderHearthBar(0);
}
function hearthBarParty(place,t,speaker,line,lineAge,clock=t){
 const atDoor=place==='entrance',atCounter=place==='counter',crossing=place==='aisle',atBooth=place==='booth';
 const door=[-16.61,0,9.41],counter=[-17.72,0,15.45],booth=[-14.92,0,18.77];
 const route=[counter,[-16.64,0,15.59],[-16.37,0,18.75],[-15.56,0,18.79]];
 const walking=atCounter||crossing,stops=atCounter?[door,counter]:route;
 const lengths=stops.slice(1).map((p,i)=>dist(p,stops[i])),length=lengths.reduce((a,b)=>a+b);
 const along=walking?length*arrivalEase(t,0,atCounter?4.0:6.8):0;
 let left=along,index=0;
 while(index<lengths.length-1&&left>lengths[index])left-=lengths[index++];
 const moving=V.mix(stops[index],stops[index+1],left/lengths[index]);
 const rook=atDoor?door:atBooth?booth:moving;
 const barman=[-19.54,0,15.58],kade=[-13.98,0,20.31];
 const eyes=(p,height)=>V.add(p,[0,height,0]);
 const rag=[-19.225+.058*Math.sin(clock*2.1),1.098,15.39+.117*Math.sin(clock*1.24)];
 const target=atBooth||crossing?eyes(kade,1.25):eyes(barman,1.57);
 const heading=walking&&along<length-.09?V.sub(stops[index+1],stops[index]):V.sub(target,rook);
 const jaw=recordedJaw(hearthSpeech[VoiceBank.key(line,speaker)],lineAge);
 const cast=[
   {role:'rook',pos:rook,yaw:atBooth?.38:Math.atan2(heading[0],heading[2]),along:walking?along:0,distance:length,
    seated:atBooth,look:target,jaw:speaker==='Elias Rook'?jaw:0,phase:.11,
    grips:atBooth?s=>[rook[0]+s*.19,.807,19.20]:null},
   {role:'bartender',pos:barman,yaw:Math.PI/2,phase:.42,look:atCounter?eyes(rook,1.57):rag,
    jaw:speaker==='Bartender'?jaw:0,grips:s=>s>0?rag:[-19.218,1.10,15.80]},
   {role:'kade',pos:kade,yaw:-2.82,seated:true,phase:.26,jaw:speaker==='Kade'?jaw:0,
    look:atBooth?eyes(rook,1.22):[-4.2,1.14,21.72],grips:s=>[kade[0]-s*.19,.807,19.87]},
   {role:'kez',pos:[-14.37,0,16.06],yaw:Math.PI,seated:true,phase:.37,look:[0,1.27,21.75],jaw:0,
    grips:s=>[-14.37-s*.15,.807,15.62]},
   {role:'father',pos:[-14.65,0,12.26],yaw:Math.PI,seated:true,phase:.58,look:[-14.60,1.0,10.7],jaw:0},
   {role:'daughter',pos:[-14.60,.13,10.70],yaw:0,seated:true,scale:.77,phase:.18,look:[-14.65,1.2,12.26],jaw:0}
 ];
 let camera;
 if(atDoor)camera=lookAt([-13.71,1.85,8.88],[-17.89,1.44,15.13],1.02);
 else if(atCounter){
   const q=arrivalEase(t,1.8,4.4);
   camera=lookAt(V.mix([-15.97,1.66,10.9],[-17.64,1.61,16.57],q),V.mix([-18.59,1.22,13.69],[-19.49,1.41,15.53],q),.89);
 }else if(crossing)camera=lookAt([rook[0]+.56,1.62,rook[2]-.83],[-14.51,1.1,20.31],.92);
 else if(speaker==='Elias Rook')camera=lookAt([-16.16,1.37,19.68],[-14.90,1.12,18.88],.80);
 else camera=lookAt([-16.31,1.38,19.33],[-14.00,1.12,20.21],.84);
 return {cast,camera,rag,age:clock,lamps:[[-18.44,3.03,15.27,.69],[-14.01,2.97,19.55,.92]],
   occupants:new Set(cast.map(actor=>actor.role))};
}
function renderHearthBar(dt){
 if(!hearthBarVisit||!p?.recruitment)return;
 const view=hearthBarVisit;view.age+=dt;view.lineAge+=dt;view.clock+=dt;
 p.recruitment.barMoment={place:view.place,age:view.age,clock:view.clock};
 const room=hearthBarParty(view.place,view.age,view.speaker,view.line,view.lineAge,view.clock);
 if(view.place==='booth'&&p.recruitment.watchingWard){
   const rook=room.cast.find(actor=>actor.role==='rook');
   room.camera=lookAt(V.add(rook.pos,[.16,1.30,.17]),[0,1.48,21.80],.90);
   room.cast=room.cast.filter(actor=>actor!==rook);
 }
 renderHearthArrival(hearthArrivalEnd,room);
}

// A folded wiping cloth sits between the bartender's right palm and the oak.
function buildBarTowel({mesh,quad,tube}){
 const m=mesh(),w=.185,d=.136,rows=8,columns=12;
 const point=(i,j)=>{
   const u=i/columns,v=j/rows;
   return [(u-.5)*w+.009*Math.sin(v*6.2),
     .004+.003*(1+Math.cos(u*23+v*3))*(.25+v*.75)+.008*Math.exp(-(((u-.72)/.11)**2)),
     (v-.5)*d+.007*Math.sin(u*6.5+.5*v)];
 };
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
   const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),e=point(i,j+1);
   const underside=p=>[p[0],p[1]-.004,p[2]],lo=[a,b,c,e].map(underside);
   const tone=i===2||i===3?'#83918a':'#c9c4af';
   quad(m,a,b,c,e,tone,-1,[0,-.1,0]);
   quad(m,...lo,tone,-1,[0,.10,0]);
   for(const [edge,k] of [[i===0,3],[i===columns-1,1],[j===0,0],[j===rows-1,2]]){
     if(!edge)continue;
     const top=[a,b,c,e],next=(k+1)%4;
     quad(m,top[k],top[next],lo[next],lo[k],tone,-1,[0,.006,0]);
   }
 }
 for(let j=0;j<rows;j++)for(const i of [0,columns])tube(m,point(i,j),point(i,j+1),.0025,.0025,'#a8a799',6);
 return m;
}
