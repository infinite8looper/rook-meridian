'use strict';

// Night Ferry at the New York recovery bearing. Ship-space metres, bow +Z.
// The receiving ship uses its surveyed compound origin, including the 38.57 m
// difference between the extents of its bow and stern. Berth A opens ventrally.
const recoveryFerryDock={
 inside:[.006,-10.709,63.299],mouth:[.006,-45,63.20],
 entry:[.006,-61.464,63.170],exit:[.006,-91.309,63.196]
};

function buildRecoveryFerry({mesh,box,tube,quad,cap,body,cylinderZ}){
 const m=mesh(),metal='#697779',plate='#94a19e',green='#375f58',dark='#323e43',rail='#536060',warm='#bfa77c';
 // Each frame describes the pressure hull's station, half-beam, keel and crown.
 // The central keel plate deliberately stops on all four faces of the receiver.
 const rows=[[-229.1,25,-32,18],[-225,31,-37,23],[-214,35.0155,-39,28],[-200,33,-40,27],
  [-193,15,-24,12],[-186,10,-17,4],[-151,10,-17,4],[-144,14,-22,12],[-137,25,-35,27],[-121,26,-42,32],
  [-89,27,-44,35],[-63,26,-45,36],[-35,28,-39,33],[-8,32,-34,33],
  [20,31,-35,32],[38,30,-43,29],[43.2,30,-45,29],[83.2,29,-45,28],
  [99,28,-47.814,27],[117,24,-44,26],[147,22,-37,22],[177,15,-29,14],[189,8,-21,7],[194.004,2,-15,1]];
 const profile=[[-.66,-1],[.66,-1],[.84,-.88],[.96,-.62],[1,-.26],[1,.36],[.93,.67],[.76,.88],[.47,1],[-.47,1],[-.76,.88],[-.93,.67],[-1,.36],[-1,-.26],[-.96,-.62],[-.84,-.88]];
 const ring=([z,w,b,t])=>profile.map(([x,y])=>[-.2585+x*w,(b+t)/2+y*(t-b)/2,z]);
 const at=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 for(let j=1;j<rows.length;j++){
  const a=ring(rows[j-1]),b=ring(rows[j]),mid=[0,0,(a[0][2]+b[0][2])/2];
  for(let i=0;i<a.length;i++){
   const k=(i+1)%a.length;
   if(i===0&&rows[j][0]===83.2){
    for(const [side,id] of [[-1,0],[1,1]])quad(m,a[id],[side*17.8,-45,a[0][2]],[side*17.8,-45,b[0][2]],b[id],metal,0,mid);
    continue;
   }
   const engine=rows[j][0]<-137;
   const color=i===0||i===1||i===15||engine?dark:i===4||i===12?'#49615d':i>=7&&i<=9?plate:metal;
   quad(m,a[i],a[k],b[k],b[i],color,0,mid);
   if(!engine&&(i===3||i===5||i===10||i===13)){
    const side=Math.sign(a[i][0]),surf=(u,v)=>{const p=at(at(a[i],a[k],v),at(b[i],b[k],v),u);p[0]+=side*.15;return p;};
    const count=Math.max(1,Math.round((b[0][2]-a[0][2])/8));
    for(let n=0;n<count;n++){
     const left=(n+.06)/count,right=(n+.94)/count;
     quad(m,surf(left,.09),surf(right,.09),surf(right,.79),surf(left,.93),
      (n+j)%5===0?green:(j+n)%3===0?'#80918d':'#788580',0,mid);
     if(i===5||i===10)for(let w=0;w<3;w++){
      const x=left+(right-left)*(.1+w*.28),width=(right-left)*.18;
      quad(m,surf(x,.33).map((v,k)=>v+(k===0?side*.06:0)),surf(x+width,.33).map((v,k)=>v+(k===0?side*.06:0)),
       surf(x+width,.52).map((v,k)=>v+(k===0?side*.06:0)),surf(x,.52).map((v,k)=>v+(k===0?side*.06:0)),
       (n+j+w)%4===0?'#475d59':(w+j)%3===0?'#d4b78a':'#96b6b6',.19,mid);
     }
    }
   }
  }
 }
 cap(m,ring(rows[0]),dark,0,[0,0,-200]);cap(m,ring(rows.at(-1)),metal,0,[0,0,160]);
 // Eight armored heat shutters surround an exposed reactor core. Their
 // recessed hinges and the daylight between adjacent leaves stay legible
 // from the returning convoy. Stiffeners follow each curved panel.
 const polar=(a,r,z)=>[-.2585+r*Math.cos(a),-6.2+r*Math.sin(a),z];
 for(let j=0;j<8;j++){
  const angle=j*Math.PI/4,stations=[[-197,19],[-188,25.3],[-154,25.8],[-143,22]],core=[0,-6.2,-167];
  for(let i=1;i<stations.length;i++){
   const [za,ra]=stations[i-1],[zb,rb]=stations[i];
   for(let k=0;k<4;k++){
    const ang=angle-.313+k*.1565,other=ang+.1565;
    quad(m,polar(ang,ra,za),polar(other,ra,za),polar(other,rb,zb),polar(ang,rb,zb),k===0?rail:k===3?metal:plate,0,core);
    quad(m,polar(ang,ra-1.4,za),polar(other,ra-1.4,za),polar(other,rb-1.4,zb),polar(ang,rb-1.4,zb),dark,0,polar(angle,42,-170));
    if(i===1||i===stations.length-1){
     const [z,r]=i===1?stations[0]:stations.at(-1);
     quad(m,polar(ang,r,z),polar(other,r,z),polar(other,r-1.4,z),polar(ang,r-1.4,z),rail,0,core);
    }
   }
   for(const a of [angle-.313,angle+.313]){
    quad(m,polar(a,ra,za),polar(a,ra-1.4,za),polar(a,rb-1.4,zb),polar(a,rb,zb),rail,0,core);
    tube(m,polar(a,ra-.25,za),polar(a,rb-.25,zb),.56,.56,rail,10);
   }
  }
  for(const z of [-187,-153]){
   tube(m,polar(angle,9,z-2),polar(angle,24,z+2),1.38,.95,metal,12);
   tube(m,polar(angle-.12,16,z),polar(angle+.12,16,z),1.8,1.8,rail,12);
  }
 }
 // Stepped annular nozzle. The inset throat remains open to a dark
 // combustion plate; the bright collar does not cover the centre.
 const nozzle=[[-228.8,23.1],[-230.4,24.1],[-232.574,23.5],[-232.574,19.7],[-229.4,17.6]];
 for(let j=1;j<nozzle.length;j++)for(let n=0;n<48;n++){
  const a=n*Math.PI/24,b=(n+1)*Math.PI/24,[za,ra]=nozzle[j-1],[zb,rb]=nozzle[j];
  quad(m,polar(a,ra,za),polar(b,ra,za),polar(b,rb,zb),polar(a,rb,zb),
   j===3?metal:n%4===0?rail:dark,0,[0,-6.2,-214]);
 }
 cylinderZ(m,-.2585,-6.2,-229.35,-229.13,17.6,17.6,'#243433',48);
 for(let n=0;n<24;n++){
  const a=n*Math.PI/12;
  tube(m,polar(a,12.1,-229.8),polar(a+.085,16.8,-229.7),.41,.70,'#607470',8);
 }
 // Raised blast bulkheads split the three inhabited pressure sections. The
 // plates overlap, with an exterior lip and an inboard shadow line.
 for(const [z,w,b,t] of rows.filter(row=>[-121,-35,117].includes(row[0]))){
  const a=ring([z-.70,w+.38,b-.42,t+.42]),c=ring([z+.70,w+.38,b-.42,t+.42]);
  for(let k=0;k<a.length;k++){
   const next=(k+1)%a.length;
   quad(m,a[k],a[next],c[next],c[k],k%4===0?plate:rail,0,[0,0,z]);
  }
 }
 body(m,0,[[-94,4,1,34],[-87,10,4,35],[-71,13,6,37],[-60,11,5,37],[-52,6,2,35]],plate,green,dark);
 body(m,0,[[-85,3,1,41],[-78,10,3,43],[-64,9,3,43],[-58,2,1,41]],plate,'#37565a',metal);
 for(const side of [-1,1])for(let n=0;n<6;n++)box(m,[side*9,43,-77+n*2.5],[1.6,1.4,1.6],n===2?warm:'#adc4c3',.32);
 body(m,0,[[-33,5,1,31],[-27,11,4,33],[-14,13,7,37],[-3,10,5,40],[3,4,2,35]],metal,green);
 tube(m,[0,40,-14],[0,51,-14],2.2,1.5,plate,16);
 box(m,[0,52.6015,-14],[13,2.001,3.7],rail);
 for(const side of [-1,1])for(let j=0;j<7;j++){
  const z=-118+15*j,h=rows.find(row=>row[0]>=z)[3];
  box(m,[side*9,h+.2,z],[3.8,.8,6.8],dark);
  for(let i=0;i<4;i++)box(m,[side*9,h+.75,z-2.5+i*1.6],[4.1,.65,.5],rail);
 }
 m.runningLights=[[-23,-5,-204],[23,-5,-204],[-17,1,161],[17,1,161]].map(pos=>({pos,side:Math.sign(pos[0])}));
 // Plate coordinates are metres. Use the ordinary intact-hull material at ship scale.
 m.materialScale=.025;
 return m;
}

function buildRecoveryFerryBay({mesh,box,tube}){
 const m=mesh(),steel='#758487',rib='#475457',green='#45645c';
 // Coordinates are metres in the dock frame. +Z faces space. The hatch coaming
 // bridges the cut in the keel; walls continue past the parked fighter.
 for(const s of [-1,1]){
  box(m,[s*17.1,0,-22.6],[1.2,40,45.8],steel);
  box(m,[s*17.25,0,.05],[1.4,40.6,.65],rib);
  box(m,[0,s*19.5,-22.6],[34.4,1.25,45.8],steel);
  box(m,[0,s*19.8,.05],[35.5,1.1,.65],rib);
  for(let j=0;j<6;j++){
   const z=-3.1-j*7.1;
   box(m,[s*16.28,0,z],[.66,37.5,.82],rib);
   box(m,[s*16.05,14,z],[.77,2.9,1.4],j%3?'#9ab8af':'#c7a36c',.55);
   box(m,[0,s*18.55,z],[33.6,.78,.74],rib);
   box(m,[s*16,4,z-2],[.8,2,2.7],green);
  }
  for(const y of [-11,-9.5])tube(m,[s*16.05,y,-.8],[s*16.05,y,-44],.33,.33,'#b09579',12);
 }
 box(m,[0,0,-45.7],[35,40,1],rib);
 for(let j=-3;j<=3;j++)box(m,[j*4.1,0,-44.9],[.3,33,.5],steel);
 return m;
}

function buildRecoveryFerryDoor({mesh,box}){
 const m=mesh();box(m,[0,0,0],[2.91,39.2,.42],'#626e6b');
 for(let i=-2;i<=2;i++){
  box(m,[0,i*7.3,.25],[2.8,.7,.22],'#414c4e');
  box(m,[0,i*7.3,-.25],[2.8,.5,.16],'#65736c');
 }
 box(m,[.92,0,.24],[.30,31,.14],'#b39a6e');return m;
}

function recoveryFerryFrame(port){
 const rot=V.basis(port.yaw,port.pitch,port.roll),basis=[rot[0],rot[2],V.mul(rot[1],-1)];
 const point=v=>mountToWorld(v,port.pos,rot,1);
 const {inside,mouth,entry,exit}=recoveryFerryDock;
 return {planet:false,basis,axis:basis[2],body:port.r,mouthRadius:inside[1]-mouth[1],origin:point(inside),
  inside:point(inside),mouth:point(mouth),entry:point(entry),exit:point(exit),scale:1,mesh:Models.recoveryFerryBay,key:'recovery-ferry-bay',bound:54};
}
function recoveryFerryShutters(port,frame,visit){
 const open=shutterOpening(port);
 for(const side of [-1,1])for(let i=0;i<6;i++){
  const x=(i+.5)*2.9*(1-open)+18.8*open;
  visit(Models.recoveryFerryDoor(),mountToWorld([side*x,0,-.48-i*.68],frame.mouth,frame.basis,1),frame.basis,1);
 }
}

// A previously saved pilot can be beside the smaller stern hatch, inside the
// new pressure hull. Complete that particular visit with its original layout.
function besideLegacyFerry(pos,origin,oldYaw,hullYaw){
 if(!pos)return false;
 const offset=V.sub(pos,origin);
 // The old stern approach and the replacement hull have slightly different
 // headings. A pilot close to either must finish this visit on the old layout.
 return [oldYaw,hullYaw].some(yaw=>{
  const local=localWeaponAxis(offset,V.basis(yaw,0,0));
  return Math.abs(local[0])<50&&Math.abs(local[1])<65&&local[2]>-248&&local[2]<208;
 });
}
function placeRecoveryFerry(port,returnRun){
 const fix=[64810,235,18400],heading=[.85,0,.35,0];
 const pose=surveyFormation(fix,heading.map(v=>v/Math.hypot(...heading)));
 if(returnRun&&returnRun.ferryDeck==null){
  const close=besideLegacyFerry(p.loc?.pos,frostlineRecovery(),surveyFormation(fix,heading).yaw,pose.yaw);
  returnRun.ferryDeck=returnRun.revealAt!=null&&close?'stern':'ventral';
 }
 const record=p.campaignPorts?.find(q=>q.name===ferryName&&q.system==='New York');
 if(returnRun&&record)record.recoveryFerry=returnRun.ferryDeck==='ventral';
 port.pos=frostlineRecovery().slice();
 port.recoveryFerry=!!record?.recoveryFerry;
 port.scale=port.recoveryFerry?1:43;port.r=port.recoveryFerry?242:88;
 port.yaw=port.recoveryFerry?pose.yaw:returnRun?surveyFormation(fix,heading).yaw:.73;
}

function nearRecoveryFerry(port,pos){
 const b=recoveryFerryFrame(port),local=localWeaponAxis(V.sub(pos,b.mouth),b.basis);
 return dist(pos,b.exit)<48&&local[2]>13;
}
// Flight control hands the ship to the berth at the published outer light.
// Keep both approach points in the trace; a shortcut from the hull centre
// would cross the pressure deck. Brake lateral motion before entering the bay.
function recoveryFerryDockRoute(port,craft){
 const frame=recoveryFerryFrame(port),from=craft.pos.slice(),velocity=craft.vel?.slice()||[0,0,0];
 if(!nearRecoveryFerry(port,from))return null;
 const speed=V.len(velocity),hit=speed>1&&berthSurface(port,from,V.mul(velocity,1/speed),speed*.46+12);
 const brake=hit?Math.min(.46,Math.max(.001,hit.distance-12)*2/speed):.46;
 const pivot=V.add(from,V.mul(velocity,brake*.5)),hold=Math.max(.4,shutterTravelTime*(1-shutterOpening(port))-brake);
 const still=[0,0,0],inward=V.mul(frame.axis,-18);
 const outerLeg={from:pivot,end:frame.exit,startVelocity:still,finishVelocity:still,duration:Math.max(.2,dist(pivot,frame.exit)/20)};
 const final={from:frame.exit,end:frame.entry,startVelocity:still,finishVelocity:inward,duration:dist(frame.exit,frame.entry)/20};
 final.receiving={from:frame.entry,end:frame.inside,startVelocity:inward,finishVelocity:still,duration:dist(frame.entry,frame.inside)/20};
 return {frame,from,velocity,brake,hold,pivot,arcTime:0,outerLeg,final,
  duration:brake+hold+outerLeg.duration+final.duration+final.receiving.duration};
}
