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
  [99,28,-47.814,27],[109,25.77778,-45.69511,26.44444],[117,23.77,-45.22,26.19],
  [135,17.8,-45.22,26.19],[148,14.16,-45.22,26.19],
  [162,10.67,-45.22,26.19],[177,6.30,-45.22,26.19],[186.8,3.45,-45.22,26.19],
  [190,2.52,-35.97,19.24],[192,1.28,-27.67,12.39],[194.004,.012,-18.66,4.27]];
 const profile=[[-.66,-1],[.66,-1],[.84,-.88],[.96,-.62],[1,-.26],[1,.36],[.93,.67],[.76,.88],[.47,1],[-.47,1],[-.76,.88],[-.93,.67],[-1,.36],[-1,-.26],[-.96,-.62],[-.84,-.88]];
 // Beyond the front bulkhead the bow pinches in plan while its deck and keel
 // stay level. The last seven metres round off the leading edge of that blade.
 const ring=([z,w,b,t])=>{
  if(z<116){
   // The surveyed O2 socket stands on a narrow raised spine above a lower
   // service deck. The change in crown leaves the receiver's keel untouched.
   const shelf=z>=43.2&&z<=83.2?t-19.72:0;
   return profile.map(([x,y])=>[-.2585+x*w,(b+t)/2+y*(t-b)/2-shelf*Math.max(0,y),z]);
  }
  const crown=Math.max(.03,Math.min(.40,(187.3-z)/125)),chine=.20+.19*clamp((177-z)/60,0,1);
  const section=[[-.008,-1],[.008,-1],[chine,-.80],[.49,-.53],[.94,-.26],[1,.06],[.85,.44],[.62,.78],[crown,1],
   [-crown,1],[-.62,.78],[-.85,.44],[-1,.06],[-.94,-.26],[-.49,-.53],[-chine,-.80]];
  return section.map(([x,y])=>[x*w,(b+t)/2+y*(t-b)/2,z]);
 };
 m.surfaceAtlas='art/deck-bay-materials.webp';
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
   if(rows[j-1][0]>=-35&&rows[j][0]<=186.8&&i>=4&&i<=12){
    recoveryFerryPlating(m,{quad,cap},[a[i],a[k],b[k],b[i]],i,j,mid,color);continue;
   }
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
 // The circular seat broadens the spine only at the gun. Leave 15 cm of
 // bedding for the independently rotating O2 foundation and its contact mesh.
 const spine=[[38,2.0,28.6],[43.2,3.65,25.997],[83.2,3.65,25.997],[91,2.0,26.5]];
 const spineRing=([z,w,y])=>[[-w-1.8,19.55,z],[-w,y-.26,z],[-w+.25,y,z],[w-.25,y,z],[w,y-.26,z],[w+1.8,19.55,z]];
 for(let j=1;j<spine.length;j++){
  const a=spineRing(spine[j-1]),b=spineRing(spine[j]);
  for(let k=0;k<5;k++)quad(m,a[k],a[k+1],b[k+1],b[k],k===2?metal:k===0||k===4?dark:rail,0,[0,17,(a[0][2]+b[0][2])/2]);
 }
 tube(m,[.008,19.6,68.958],[.008,21.2,68.958],10.7,10.25,rail,32);
 tube(m,[.008,21.2,68.958],[.008,25.79,68.958],10.25,9.56,metal,32);
 tube(m,[.008,25.79,68.958],[.008,25.997,68.958],9.56,9.42,rail,32);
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
 // Four shield-generator frames straddle the low service enclosure. From the
 // launch cameras space is visible both under their crowns and between ribs.
 body(m,0,[[-33,8,1.5,32],[-30,10.1,2.8,32.8],[0,10.1,2.8,32.8],[3,7.7,1.5,32]],metal,green,dark);
 for(const z of [-30.30,-20.25,-10.36,-.18]){
  const shape=[[-14.45,31.4,31.6],[-12.55,31.3,38.65],[-9.5,32.8,45.2],[-7.2,39.6,48.25],
   [-4.0,45.2,51.3],[-1,46.7,53.0],[0,47.10,53.602],[1,46.7,53.0],[4,45.2,51.3],
   [7.2,39.6,48.25],[9.5,32.8,45.2],[12.55,31.3,38.65],[14.45,31.4,31.6]];
  const rim=([x,low,high])=>[[x,low,z-.87],[x,low+.10,z-1.20],[x,high-.23,z-1.20],[x,high,z-.88],
   [x,high,z+.88],[x,high-.23,z+1.20],[x,low+.10,z+1.20],[x,low,z+.87]];
  for(let k=1;k<shape.length;k++){
   const left=rim(shape[k-1]),right=rim(shape[k]),center=V.mix(left[0],right[4],.5);
   for(let j=0;j<left.length;j++){const n=(j+1)%left.length;
    quad(m,left[j],left[n],right[n],right[j],j===7?dark:j===1||j===5?green:j===3?plate:rail,0,center);
   }
  }
  for(const side of [-1,1])box(m,[side*12,32.5,z],[4.1,1.3,4.25],rail);
 }
 for(const side of [-1,1])for(let j=0;j<7;j++){
  const z=-118+15*j,h=rows.find(row=>row[0]>=z)[3];
  box(m,[side*9,h+.2,z],[3.8,.8,6.8],dark);
  for(let i=0;i<4;i++)box(m,[side*9,h+.75,z-2.5+i*1.6],[4.1,.65,.5],rail);
 }
 m.runningLights=[[-23,-5,-204],[23,-5,-204],[-25.2,-6.9,120.1],[25.2,-6.9,120]].map(pos=>({pos,side:Math.sign(pos[0])}));
 // Plate coordinates are metres. Use the ordinary intact-hull material at ship scale.
 m.materialScale=.025;
 return m;
}

// The armoured shoulders have bent channel stiffeners, lapped covers and
// short banks of viewports. Build each inside its own opening in the skin.
// A solid face behind this work would cover its fittings in the Canvas painter.
function recoveryFerryPlating(m,{quad,cap},corners,face,station,inside,base){
 const [a,b,c,d]=corners,width=dist(a,b),length=d[2]-a[2],band=Math.min(face,16-face);
 const across=Math.max(1,Math.round(width/13)),along=Math.max(1,Math.round(length/15));
 const normal=V.unit(V.cross(V.sub(b,a),V.sub(d,a))),axis=V.dot(normal,V.sub(a,inside))<0?V.mul(normal,-1):normal;
 const position=(u,v,h)=>V.add(V.mix(V.mix(a,b,u),V.mix(d,c,u),v),V.mul(axis,h));
 for(let j=0;j<along;j++)for(let i=0;i<across;i++){
  const u0=i/across,v0=j/along,key=station*17+j*5+i*3+band;
  const pt=(u,v,h=0)=>position(u0+u/across,v0+v/along,h);
  const w=dist(pt(0,.5),pt(1,.5)),l=dist(pt(.5,0),pt(.5,1));
  const boundary=[pt(0,0),pt(1,0),pt(1,1),pt(0,1)];
  // Leave the surveyed upper gun bed and bridge feet on the original skin.
  const minX=Math.max(0,...[-1,1].map(sign=>Math.min(...boundary.map(p=>p[0]*sign))));
  const near=boundary[0][2],far=boundary[2][2];
  const turret=face===8&&minX<10.4&&near<80&&far>57||band===4&&near<108&&far>93;
  if(w<1.3||l<2||face===8&&near<3){
   quad(m,...boundary,base,0,inside);continue;
  }
  if(turret){
   const start=m.p.length;
   quad(m,...boundary,base,0,inside);
   const uv=[[.527,.10],[.527+Math.min(.44,w*.0195),.10],[.527+Math.min(.44,w*.0195),.10+Math.min(.83,l*.039)],[.527,.10+Math.min(.83,l*.039)]];
   mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>uv[boundary.findIndex(p=>p[0]===x&&p[1]===y&&p[2]===z)]);
   continue;
  }
  const gapU=Math.min(.07,.16/w),gapV=Math.min(.07,.19/l),h=.21+.055*(key%4);
  const skin=(u,v,height=h)=>pt(gapU+(1-2*gapU)*u,gapV+(1-2*gapV)*v,height);
  const rim=[skin(0,0,0),skin(1,0,0),skin(1,1,0),skin(0,1,0)];
  const top=[skin(0,0),skin(1,0),skin(1,1),skin(0,1)];
  for(let k=0;k<4;k++){
   const n=(k+1)%4;
   quad(m,boundary[k],boundary[n],rim[n],rim[k],'#374344',0,inside);
   quad(m,rim[k],rim[n],top[n],top[k],k%2?'#4b5552':'#717b75',0,inside);
  }
  const bare=['#85938b','#76857b','#929b91','#7e8a87'][key%4],dark='#394a49',edge='#a5b0a5';
  // Map only manufactured faces. Variations of the unpainted steel crop are
  // sampled in metres, keeping equal texel density across the taper.
  const faceQuad=(uv,color,tile=null,em=0)=>{
   const points=uv.map(([u,v,height])=>skin(u,v,height)),first=m.p.length;
   quad(m,...points,color,em,inside);
   if(!tile)return;
   const tex=uv.map(([u,v])=>[tile[0]+u*tile[2],tile[1]+v*tile[3]]);
   mapSurfaceTriangles(m,first,m.p.length,(x,y,z)=>tex[points.findIndex(p=>p[0]===x&&p[1]===y&&p[2]===z)]);
  };
  const rect=(u0,v0,u1,v1,height,color,tile=null,em=0)=>faceQuad([[u0,v0,height],[u1,v0,height],[u1,v1,height],[u0,v1,height]],color,tile,em);
  const steel=[.515+(key%4)*.016,.035+(key%5)*.021,Math.min(.41,w*.0195),Math.min(.83,l*.039)];
  const shoulder=band===6||band===7;
  const windows=band===5&&key%4===1,service=band===6&&key%4===2;
  if(windows||service){
   const halfWidth=windows?Math.min(.21,.70/w):.31,u0=.5-halfWidth,u1=.5+halfWidth,v0=.10,v1=.90,drop=h-.13;
   rect(0,0,1,v0,h,bare);rect(0,v1,1,1,h,bare);rect(0,v0,u0,v1,h,bare);rect(u1,v0,1,v1,h,bare);
   const border=Math.min(.05,.12/w);
   const lip=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],well=[[u0+border,v0+.035],[u1-border,v0+.035],[u1-border,v1-.035],[u0+border,v1-.035]];
   for(let k=0;k<4;k++){
    const n=(k+1)%4;
    faceQuad([[...lip[k],h],[...lip[n],h],[...well[n],drop],[...well[k],drop]],k===0?edge:dark);
   }
   const [[left,near],[right],[,far]]=well;
   if(windows){
    // Opaque webs interrupt the short strip of recessed cabin lights.
    for(let pane=0;pane<6;pane++){
     const start=near+(far-near)*pane/6,end=near+(far-near)*(pane+1)/6;
     rect(left,start,right,start+(end-start)*.18,drop,dark);
     const lit=(pane+key)%5!==0;rect(left,start+(end-start)*.18,right,end,drop,lit?'#bccebf':'#677676',null,lit?.19:0);
    }
   }else{
    rect(left,near,right,far,drop,dark,[.285,.074,.182,.349]);
    // Two rigid inspection collars sit in the service cassette. Leave their
    // dark bores open and cap them below the rim.
    for(const along of [.31,.68]){
     const center=skin(.50,along,drop),radius=Math.min(.76,w*.098,l*.075);
     const tangent=V.unit(V.sub(b,a)),crosswise=V.unit(V.cross(axis,tangent));
     const circle=(r,depth)=>Array.from({length:10},(_,k)=>V.add(V.add(center,V.mul(axis,depth)),
      V.add(V.mul(tangent,r*Math.cos(k*Math.PI/5)),V.mul(crosswise,r*Math.sin(k*Math.PI/5)))));
     const foot=circle(radius,.015),lip=circle(radius*.93,.23),bore=circle(radius*.65,.23),bottom=circle(radius*.62,.025);
     for(let k=0;k<10;k++){const n=(k+1)%10;
      quad(m,foot[k],foot[n],lip[n],lip[k],'#657677',0,center);
      quad(m,lip[k],lip[n],bore[n],bore[k],edge,0,inside);
      quad(m,bore[k],bore[n],bottom[n],bottom[k],dark);
     }
     cap(m,bottom,'#273332',0,inside);
    }
   }
  }else if((shoulder||band===8||band===4)&&key%5!==2){
   // A broad diagonal stiffener changes direction at its folded knee. Stitch
   // plate, webs and ridge edge-to-edge so they share the same silhouette.
   const bent=key%2===0,mirror=face>8,levels=[0,.39,1];
   const rib=mirror?[.67,.54,bent?.29:.54]:[.32,.45,bent?.71:.45];
   const half=Math.min(.12,.38/w),crest=Math.min(.25,w*.036);
   for(let k=1;k<levels.length;k++){
    const left=rib[k-1],right=rib[k],v0=levels[k-1],v1=levels[k];
    const sides=(u)=>[0,u-half,u-half*.47,u+half*.47,u+half,1];
    const heights=[h,h,h+crest,h+crest,h,h],A=sides(left),B=sides(right);
    for(let q=0;q<5;q++)faceQuad([[A[q],v0,heights[q]],[A[q+1],v0,heights[q+1]],[B[q+1],v1,heights[q+1]],[B[q],v1,heights[q]]],
     [bare,dark,edge,'#637772',bare][q],q===0||q===4?steel:null);
   }
  }else{
   const tile=key%3===0?[.265,.055,.218,.365]:steel;
   rect(0,0,1,1,h,bare,tile);
  }
 }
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
   const x=s*16,station=z-2;
   box(m,[x,4,station],[.8,2,2.7],green);
   box(m,[s*15.58,4,station],[.09,1.63,2.38],'#1a282f');
   for(let k=-2;k<=2;k++)box(m,[s*15.49,4+k*.28,station],[.16,.09,2.1],rib);
   box(m,[s*15.53,2.93,station],[.22,.19,2.48],'#f8c27a',.85);
   for(const y of [-3,-2.65])tube(m,[s*16.08,y,z+3.55],[s*16.08,y,z-3.55],.13,.13,y===-3?'#98735c':rib,8);
   box(m,[s*15.88,-2.82,z],[.28,.85,.35],steel);
   for(const y of [-7,1,8]){
    box(m,[s*15.88,y,z],[.24,2.6,.46],'#263037');
    box(m,[s*15.73,y,z],[.12,2.12,.21],'#8bdde2',.83);
   }
  }
  for(const y of [-11,-9.5])tube(m,[s*16.05,y,-.8],[s*16.05,y,-44],.33,.33,'#b09579',12);
 }
 box(m,[0,0,-45.7],[35,40,1],rib);
 for(let j=-3;j<=3;j++)box(m,[j*4.1,0,-44.9],[.3,33,.5],steel);
 return m;
}

function buildRecoveryFerryDoor({mesh,box,quad},leaf){
 // Six telescoping leaves each side. Stay inside ±.33 m on the .68 m
 // track pitch, including the gaskets, repeater lamps and roller plates.
 const m=mesh(),seal='#17232b',rail='#47565b',brass='#d69a52';
 m.doorKey='recovery-ferry-door-'+leaf;
 m.materialScale=3.8+leaf*.29;
 box(m,[0,0,0],[2.91,39.2,.39],seal);
 for(const face of [-1,1]){
  const part=(x,y,z,w,h,d,color,lit=0)=>box(m,[x,y,face*z],[w,h,d],color,lit);
  part(-1.29,0,.23,.19,39.1,.068,leaf?rail:brass);
  part(1.32,0,.23,.14,39.1,.068,'#869594');
  for(let i=-3;i<=3;i++){
   const y=i*5.56,key=(i+3+leaf*3)%5;
   part(.04,y,.217,2.35,5.32,.044,['#506269','#67777b','#43585b','#52696b','#667674'][key]);
   part(.04,y+2.54,.249,2.24,.12,.03,'#8b9793');
   part(0,y-2.66,.246,2.52,.19,.081,rail);
   part(-.83,y,.25,.14,4.91,.032,'#283b41');
   if(leaf===0)continue; // Leave the light trough and safety stripes clear.
   if(key===1||key===3){
    part(.42,y+.82,.25,1.06,1.44,.022,seal);
    for(let l=0;l<5;l++)part(.42,y+.32+l*.23,.283,.89,.09,.045,rail);
   }else{
    part(.53,y-1.17,.254,.88,.56,.03,rail);
    part(.53,y-1.17,.275,.61,.11,.021,brass);
   }
   if(i%2===0){
    part(-1.04,y-2.62,.287,.63,.58,.06,'#738288');
    part(-1.04,y-2.62,.32,.38,.16,.014,seal);
   }
  }
  if(leaf===0){
   part(-.91,0,.28,.95,39.12,.04,seal);
   for(let j=-12;j<=12;j++){
    const y=j*1.5,z=face*.305;
    quad(m,[-1.35,y-.6,z],[-.48,y+.02,z],[-.48,y+.65,z],[-1.35,y+.03,z],brass,.08,[0,y,0]);
   }
   for(let j=-2;j<=2;j++){
    part(.41,j*7,.277,.76,3.53,.046,seal);
    part(.41,j*7,.31,.34,3.04,.02,'#ffb968',.95);
   }
  }
 }
 return m;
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
 const [right,up,axis]=frame.basis;
 for(const side of [-1,1]){
  const axes=side>0?frame.basis:[V.mul(right,-1),V.mul(up,-1),axis];
  for(let i=0;i<6;i++){
   const x=(i+.5)*2.9*(1-open)+18.8*open;
   visit(Models.recoveryFerryDoor(i),mountToWorld([side*x,0,-.48-i*.68],frame.mouth,frame.basis,1),axes,1);
  }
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
