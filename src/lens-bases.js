'use strict';

// FragA and FragB share the three root-component docking frames. Each fragment has
// its own four weapon hardpoints and shape. Dimensions are in flight metres.
const lensBaseTypes={
 A:{name:'Padua Base',faction:'Liberty Rogues',radius:239,grades:[3,3,3,3],
  bounds:[[-171.29,-93.26,-180.61],[193.09,93.26,180.61]],seats:[
   [[122.3727722,14.8061705,8.1681347],[0.7159012,-0.682126,0.1489621],[0.664293,0.7311308,0.1554432]],
   [[-140.5856171,77.7632675,-2.4489558],[-0.2517166,0.9677223,-0.0123387],[-0.0238532,0.0065418,0.999694]],
   [[173.6040955,66.1473618,-31.4805851],[0.2732578,0.9559795,-0.1069273],[0.913426,-0.2927237,-0.2827823]],
   [[-23.2557964,-91.0749054,6.3458395],[-0.1190377,-0.9898237,-0.0779682],[0.9582674,-0.1350881,0.251942]]]},
 B:{name:'Leiden Base',faction:'Lane Hackers',radius:182,grades:[2,3,2,3],
  bounds:[[-118.78,-147.64,-101.04],[139.39,91.16,109.75]],seats:[
   [[-113.8466873,36.6736259,-2.8052166],[-0.8883908,-0.4357713,-0.144448],[-0.4319337,0.8999983,-0.0586198]],
   [[-24.095871,90.4875565,-3.4371357],[-0.0353418,0.9988524,-0.0323248],[-0.9909326,-0.0392203,-0.128508]],
   [[127.914856,39.40382,0.3099755],[0.6843804,0.729089,-0.0072683],[0.7112398,-0.6653649,0.2267764]],
   [[-9.6266718,-141.3874359,-18.6961174],[-0.0188599,-0.9555194,-0.2943248],[0.9986905,-0.032006,0.0399122]]]}
};
const lensDockSeats=[];
function lensDockSeat(i){
 if(lensDockSeats[i])return lensDockSeats[i];
 const h=cobaltHardpoints[i];
 return lensDockSeats[i]={local:h.mount,basis:lookAt([0,0,0],h.out,1,h.up).basis};
}

// Excavate the authored stone around each measured mouth. Return the surviving
// polygons, the cut walls and the receiving face; these same faces take contact.
function cutLensPocket(faces,origin,basis,width,height,back,wall='#766e64',floorColor='#554f4b'){
 const planes=[[basis[0],-width],[V.mul(basis[0],-1),-width],[basis[1],-height],[V.mul(basis[1],-1),-height],[basis[2],back]];
 const out=[],depth=v=>V.dot(V.sub(v,origin),basis[2]),floor=v=>V.add(v,V.mul(basis[2],back-depth(v)));
 for(const [polygon,color] of faces){
  let points=polygon;
  for(const [n,level] of planes){
   const inside=[],outside=[];
   for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],da=V.dot(V.sub(a,origin),n)-level,db=V.dot(V.sub(b,origin),n)-level;
    (da>=0?inside:outside).push(a);
    if((da>=0)!==(db>=0)){const meet=V.mix(a,b,da/(da-db));inside.push(meet);outside.push(meet)}
   }
   if(outside.length>=3)out.push([outside,color]);
   points=inside;if(points.length<3)break;
  }
  if(points.length<3)continue;
  out.push([points.map(floor),floorColor]);
  if(wall===null)continue;
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];
   if(planes.slice(0,4).some(([n,d])=>Math.abs(V.dot(V.sub(a,origin),n)-d)<1e-5&&Math.abs(V.dot(V.sub(b,origin),n)-d)<1e-5))
    out.push([[a,b,floor(b),floor(a)],wall]);
  }
 }
 return out;
}
function buildLensFragment(type,{mesh,tri}){
 const {bounds,seats}=lensBaseTypes[type],rings=[],steps=88,layers=44,phase=type==='A'?1.3:3.7;
 const stone=type==='A'?[.40,.338,.304]:[.37,.38,.357];
 // The same folded strata shape the silhouette, the rock face and the
 // collision mesh. Sample in local space so the seam and poles stay closed.
 const strata=([x,y,z])=>Math.sin(32*y+9*z-4*x+phase+1.6*Math.sin(6*x+7*z-3*y));
 for(let j=0;j<=layers;j++){
  const lat=(j/layers-.5)*Math.PI,row=[];
  for(let k=0;k<steps;k++){
   const lon=(k+.23*Math.sin(j*1.2))*Math.PI*2/steps;
   const v=[Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)];
   const [x,y,z]=v,fracture=Math.abs(strata(v)),block=Math.sin(12*z+5*y+phase)*Math.cos(14*x-8*y);
   const modulation=1+.09*Math.sin(lon*3+lat*2+phase)*Math.cos(lat)+.06*Math.cos(lon*5-lat*3+phase)*Math.cos(lat)+
    .05*Math.sin(lat*5+phase)+.061*block+.035*fracture+.019*Math.sin(25*x-19*z)*Math.cos(27*y+11*z);
   row.push(v.map(n=>Math.abs(n)<1e-10?0:modulation*Math.sign(n)*Math.abs(n)**.82));
  }
  rings.push(row);
 }
 const points=rings.flat(),lo=[0,1,2].map(i=>Math.min(...points.map(v=>v[i]))),hi=[0,1,2].map(i=>Math.max(...points.map(v=>v[i])));
 for(const v of points)for(let i=0;i<3;i++)v[i]=bounds[0][i]+(bounds[1][i]-bounds[0][i])*(v[i]-lo[i])/(hi[i]-lo[i]);
 let faces=[];
 for(let j=0;j<layers;j++)for(let i=0;i<steps;i++){
  const next=(i+1)%steps,a=rings[j][i],b=rings[j+1][i],c=rings[j+1][next],d=rings[j][next];
  const bed=strata(V.mul(V.unit(V.add(a,c)),.83)),vein=Math.pow(Math.max(0,bed),6);
  const col=stone.map((channel,n)=>channel*(.93+.13*bed+.11*Math.sin(a[2]*.16+a[1]*.18))+vein*(.075-.019*n));
  if(j!==layers-1)faces.push([[a,b,c],col]);if(j!==0)faces.push([[a,c,d],col]);
 }
 for(let i=0;i<3;i++){
  const s=lensDockSeat(i);
  // The freight shaft is fully lined from its back plate to the flared
  // rim. Its steel is also the contact surface. Extruding another wall of
  // buried stone here makes long triangles cross the liner on Canvas.
  faces=i===2?cutLensPocket(faces,s.local,s.basis,16,16,-43,null):
   cutLensPocket(faces,s.local,s.basis,23,15,-15);
 }
 for(const [p,up,forward] of seats){
  const axis=lookAt([0,0,0],up,1,forward).basis;
  faces=cutLensPocket(faces,p,axis,10,10,-2);
 }
 const rock=mesh(),samples=new Map();
 // Share shading across natural stone only. The cut walls and floor use
 // their own face normals so machined edges don't melt into the hillside.
 for(const [poly,col] of faces)for(let n=1;n<poly.length-1;n++){
  const start=rock.p.length;
  tri(rock,poly[0],poly[n],poly[n+1],col);
  if(!Array.isArray(col)||rock.p.length===start)continue;
  // Adjacent faces intersecting a pocket plane get independent copies
  // of the same corner. Match their positions, including the pole fan.
  // Weight by corner angle so cuts don't change the shading of the face.
  const corners=[poly[0],poly[n],poly[n+1]];
  for(const [offset,vertex] of corners.entries()){
   const key=vertex.map(x=>Math.round(x*1e5)).join(',');
   const a=V.sub(corners[(offset+1)%3],vertex),b=V.sub(corners[(offset+2)%3],vertex);
   const angle=Math.atan2(V.len(V.cross(a,b)),V.dot(a,b));
   if(!samples.has(key))samples.set(key,[]);
   samples.get(key).push({i:start+offset*3,angle});
  }
 }
 for(const indices of samples.values()){
  if(indices.length<2)continue;
  const total=indices.reduce((v,s)=>v+s.angle,0);
  if(!total)continue;
  const mean=data=>[0,1,2].map(k=>indices.reduce((v,s)=>v+data[s.i+k]*s.angle,0)/total);
  const normal=V.unit(mean(rock.n)),color=mean(rock.c);
  for(const {i} of indices){
   const face=rock.n.slice(i,i+3),blend=V.dot(face,normal)>.34?1:.48;
   const smooth=V.unit(V.mix(face,normal,blend));
   for(let k=0;k<3;k++){
    rock.n[i+k]=smooth[k];rock.c[i+k]=color[k];
   }
  }
 }
 // Lay out the terraces before this stone is uploaded. Bake the soft
 // occlusion beneath their footprints into the same vertices in both renderers.
 rock.materialScale=.36;
 rock.canvasTileScale=type==='A'?.00864:.0107;
 rock.decks=lensDeckPlan(type,rock);
 const seat=lensDockSeat(2);
 for(let i=0;i<rock.p.length;i+=3){
  const rel=V.sub(rock.p.slice(i,i+3),seat.local),z=V.dot(rel,seat.basis[2]);
  if(z< -115)continue;
  const x=V.dot(rel,seat.basis[0]),y=V.dot(rel,seat.basis[1]);
  let shade=0;
  for(const d of rock.decks){
   const dx=Math.abs(d.x-x)-8,dy=Math.abs(d.y-y)-d.height/2;
   if(dx>16||dy>16)continue;
   const distance=Math.hypot(Math.max(0,dx),Math.max(0,dy),Math.max(0,d.base-4-z,z-d.z));
   shade=Math.max(shade,.78*(1-smoothStep(Math.min(1,distance/15))));
  }
  const rim=type==='A'?49:1;
  const gap=Math.hypot(Math.max(0,Math.hypot(x,y)-30),Math.max(0,z-rim,-40-z));
  shade=Math.max(shade,.67*(1-smoothStep(Math.min(1,gap/12))));
  for(let k=0;k<3;k++)rock.c[i+k]*=1-shade;
 }
 return rock;
}
function lensDeckPlan(type,rock){
 const s=lensDockSeat(2),decks=[],random=seeded('Veil terraces '+type);
 const depth=(x,y)=>{
  const ray=mountToWorld([x,y,160],s.local,s.basis,1);
  const hit=meshContact(rock,ray,V.mul(s.basis[2],-1),450);
  return hit?160-hit.distance:null;
 };
 for(const side of [-1,1]){
  const runs=type==='A'?(side<0?5:6):3;
  for(let k=0;k<runs;k++){
   const x=side*(40+17*k),y=(side<0?5:-6)+3*Math.floor(k/2),base=depth(x,y);
   if(base==null)break;
   const levels=k===2?5:2+Math.floor(random()*3),height=levels*3.8,top=y+height/2;
   const z=Math.max(base+6,...[-7,7].flatMap(u=>[-1,1].map(v=>depth(x+u,y+v*height/2)??base)))+3;
   decks.push({side,k,x,y,z,levels,height,top,base,foot:depth(x,y-14),last:k===runs-1});
  }
 }
 return decks;
}
// Habitation terraces flanking the external berth. Work in dock coordinates,
// then bake the castings into the same local mesh used by the contact visitor.
function buildLensQuarter(type,{mesh,box,tube,quad},linerOnly=false){
 const s=lensDockSeat(2),rock=linerOnly?null:Landmarks.lensFragment(type),m=mesh(),anchor=type==='A';
 const depth=(x,y)=>{
  const ray=mountToWorld([x,y,160],s.local,s.basis,1);
  const hit=meshContact(rock,ray,V.mul(s.basis[2],-1),450);
  return hit?160-hit.distance:null;
 };
 const trim=anchor?'#b07742':'#538b9c',lamp=anchor?'#ffcd86':'#acf0ff',iron='#27313a',alloy='#778382',joint='#151d22';
 const random=seeded('Veil windows '+type),point=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
 const shifts=seeded('Veil shift '+type),fittings=seeded('Veil fittings '+type);
 m.materialScale=2.15;
 m.rooms=[];
 const beam=(a,b,r,col,glow=0)=>tube(m,a,b,r,r,col,6,glow);
 const rim=anchor?49:1,flare=rim-3;
 // The fallback painter sorts by triangle depth. A single 88 m face
 // cuts across ribs, lamps and the near plane as the ship leaves. Unroll
 // just the inner barrel in short courses, with a continuous 8 m tile.
 // The closest possible pilot is 8 m forward of the mount. Keep one
 // course behind the eye and preserve the full mesh's texture origin.
 const lining=[],pitch=2,first=linerOnly?6:-42;
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
  const u0=i/2,u1=(i+1)/2,color=i%3?(anchor?'#43546c':'#3b5259'):'#52627b';
  for(let z=first;z<flare;z+=pitch){
   const end=Math.min(z+pitch,flare),v0=(z+42)/8,v1=(end+42)/8;
   quad(m,point(15.8,a,z),point(15.8,a,end),point(15.8,b,end),point(15.8,b,z),color);
   lining.push(u0,v0,u0,v1,u1,v1,u0,v0,u1,v1,u1,v0);
  }
 }
 m.canvasPanelUV=new Float32Array(lining);
 // The liner stays inside the cut, with 14.9 m clear to the nearest
 // light rail. Flare the mouth above the highest point of the surrounding rock.
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,b=(i+1)*Math.PI/12,mid=(a+b)/2;
  const outer=i%3?30:32,front=rim+(i%3?0:1.6);
  const strip=(r,z,R,Z,col,e=0)=>quad(m,point(r,a,z),point(R,a,Z),point(R,b,Z),point(r,b,z),col,e);
  strip(15.8,flare,19,rim+1.3,i%3?'#5a6670':trim);
  strip(19,rim+1.3,22,rim+1.3,joint);
  strip(22,rim+1.3,23,front,alloy);
  if(!linerOnly){
   const back=Math.min(...[a,b,mid].map(t=>depth(...point(26,t,0))??rim-18))-4;
   strip(23,back,23,front,iron);strip(outer,front,outer,back,joint);
   strip(4.4,-39,15.8,-39,iron);
  }
  if(i%3===0){
   for(let z=linerOnly?6:-38;z<flare;z+=4)
    beam(point(15.5,a,z),point(15.5,a,Math.min(flare,z+4)),.43,alloy);
   for(let z=flare-2;z>(linerOnly?5:-36);z-=9)
    beam(point(15.24,a,z-3),point(15.24,a,z),.27,i%6?'#ffb65d':'#b2edff',2.1);
  }
  for(let z=flare-6;z>(linerOnly?5:-38);z-=12)beam(point(15.5,a,z),point(15.5,b,z),.28,iron);
  beam(point(20.5,a+.02,rim+1.5),point(20.5,b-.02,rim+1.5),.46,i%6?alloy:trim);
  beam(point(15.6,a,flare),point(15.6,b,flare),.36,i%3?lamp:'#72e8ff',1.55);
  if(linerOnly)continue;
  strip(23,front,24,front+.6,i%3?alloy:trim);
  strip(24,front+.6,outer,front,i%3?'#48545b':'#798182');
  beam(point(23,a,front+.7),point(outer,a,front+.7),.35,joint);
  beam(point(26,a+.03,front+1),point(26,b-.03,front+1),.46,i%3?lamp:'#65ddfb',1.7);
  if(i%3===0)beam(point(29,mid,front),point(29,mid,front+3),.8,trim);
 }
 if(linerOnly){place(0,s);return m}
 // Vary deck lengths with the actual shape of the fragment. The innermost
 // end of each piling penetrates its own patch of rock by three metres.
 for(const side of [-1,1]){
  let previous=null;
  for(const deck of rock.decks){
   if(deck.side!==side)continue;
   const {k,x,y,z,base,levels,height,top,foot,last}=deck;
   box(m,[x,y,(z+base-3)/2],[16,height+1,z-base+3],iron);
   box(m,[x,y,z],[15,height,1.8],'#465660');
   const observatory=k===2,service=k===1||last&&!observatory;
   const lower=y-height/2;
   for(let l=0;l<levels;l++){
    const dy=top-1.9-l*3.8;
    box(m,[x,dy,z+1],[14,2.2,.5],joint);
    if(observatory&&l<2){
     // Projecting observation gallery with angled end panes.
     const pane=(u,v)=>[x+u,dy+v,z+3.4-Math.max(0,Math.abs(u)-4)*.65];
     for(let j=-3;j<=3;j++){
      const a=2*j-1,b=a+2;
      quad(m,pane(a,-1.32),pane(b,-1.32),pane(b,1.32),pane(a,1.32),'#1a3447',-1);
      beam(pane(a,-1.35),pane(a,1.35),.15,alloy);
      beam(pane(a,.89),pane(b,.89),.08,j%2?iron:lamp,j%2?0:1.05);
      for(const h of [-1.35,1.35]){
       quad(m,pane(a,h),pane(b,h),[x+b,dy+h,z+.78],[x+a,dy+h,z+.78],iron);
       beam(pane(a,h),pane(b,h),.19,trim);
      }
     }
     beam(pane(7,-1.35),pane(7,1.35),.15,alloy);
     continue;
    }
    for(let j=-3;j<=3;j++){
     const lit=random()>.26;
     if(service&&Math.abs(j)<2){
      box(m,[x+1.8*j,dy,z+1.45],[1.45,2.35,.6],j===0?trim:iron);
     }else{
      const occupied=lit&&!(l===levels-1&&Math.abs(j)===2);
      const tone=random()<.66?'#ffc578':'#b6e0f5',w=service ? .74 : 1.1;
      const cx=x+j*1.9;
      box(m,[cx,dy,z+1.32],[1.35,w,.22],occupied?tone:'#243544',occupied ? .08+random()*.38 : 0);
      // Recessed panes, with a sill, side returns and a blind at a
      // different height in each cabin. Keep the switched pane behind it.
      const inset=(u,v)=>[cx+u,dy+v,z+1.47],lip=(u,v)=>[cx+u,dy+v,z+1.77];
      for(const d of [-1,1]){
       const a=.66*d,b=.80*d;
       quad(m,inset(a,-w/2),inset(a,w/2),lip(b,w/2+.1),lip(b,-w/2-.1),d<0?iron:alloy);
      }
      quad(m,inset(-.66,-w/2),lip(-.8,-w/2-.1),lip(.8,-w/2-.1),inset(.66,-w/2),alloy);
      // Leave the centre line of the two switched panes unobstructed.
      const blind=fittings()**2*w*.42;
      if(blind>.06)quad(m,lip(-.8,w/2+.1),lip(-.8,w/2-blind),lip(.8,w/2-blind),lip(.8,w/2+.1),iron);
      if(!service&&fittings()>.4)box(m,[cx-.24,dy,z+1.55],[.082,w,.17],joint);
     }
    }
    if(l===levels-1){
     // Each ground-floor pair shares a room. Keep the dark glazing on
     // the physical structure and switch just its lit surface.
     const light=mesh(),period=17+shifts()*48;
     for(const j of [-2,2]){
      const pane=(u,v)=>mountToWorld([x+j*1.9+u,dy+v,z+1.46],s.local,s.basis,1);
      const h=service ? .35 : .53;
      quad(light,pane(-.65,-h),pane(.65,-h),pane(.65,h),pane(-.65,h),lamp,.39);
     }
     m.rooms.push({light,period,start:shifts()*period,duty:.25+.5*shifts()});
    }
    box(m,[x,dy-1.55,z+1.36],[16,.52,2.3],l===0?trim:iron);
    // Inspection grating and the handrail on its outboard edge.
    if(l===levels-1||l===0&&!service){
     const deckY=dy-1.28;
     box(m,[x,deckY-.09,z+2.85],[15.2,.19,1.4],joint);
     for(const u of [-7.4,-4.5,-1.5,1.5,4.5,7.4])
      box(m,[x+u,deckY+.53,z+3.42],[.10,1.06,.10],u===side*7.4?trim:alloy);
     for(const h of [.47,1.05])box(m,[x,deckY+h,z+3.42],[14.9,.085,.09],h>1?trim:iron);
     for(const u of [-6,6])box(m,[x+u,deckY-.17,z+3.55],[.58,.12,.08],lamp,1);
    }
    box(m,[x,dy+1.17,z+1.48],[14,.28,1.45],alloy);
   }
   for(const u of [-7.3,7.3]){
    box(m,[x+u,y,z+1.1],[.82,height+1.2,2.4],iron);
    const cap=[x+u,top+.45,z+2.57],toe=[x+u,lower-.35,z+2.57];
    beam(toe,cap,.20,fittings()<.25?trim:alloy);
    for(let i=0;i<=levels;i++)
     box(m,[x+u,top-i*3.8,z+2.48],[.81,.34,.72],i%2?joint:alloy);
   }
   box(m,[x,top+.5,z-2.4],[16,.85,7.5],iron);
   // Close the roof edge with a drip rail, two corner beacons and
   // independently serviced louvres above the observation gallery.
   box(m,[x,top+.62,z+1.48],[15.7,.17,.37],alloy);
   for(const u of [-7.35,7.35]){
    box(m,[x+u,top+1.1,z+.85],[.58,.58,.58],joint);
    box(m,[x+u,top+1.44,z+.85],[.4,.18,.4],u*side>0?'#e06b45':lamp,.8);
   }
   if(observatory)for(let j=-3;j<=3;j++){
    const cx=x+1.68*j;
    const depth=fittings()*.4+.52;
    box(m,[cx,top+.16,z+2.38],[1.59,.23,2.4],iron);
    box(m,[cx,top+.2,z+3.52],[1.55,.3,.26],alloy);
    box(m,[cx,top+.36,z+1.1],[1.2,depth,.74],joint);
   }
   if(service){
    // Paired heat exchangers on the service roofs, piping down to the lower bus.
    for(const d of [-1,1]){
     const a=x+d*2.6;
     tube(m,[a,top+.9,z-2],[a,top+3.7,z-2],2.55,1.9,alloy,12);
     tube(m,[a,top+3.7,z-2],[a,top+4,z-2],1.8,1.8,joint,12);
     beam([a,top+2,z-2],[a,top+2,z+2.2],.49,trim);
     beam([a,top+2,z+2.2],[a,lower-2,z+2.2],.49,trim);
     for(let i=0;i<=levels;i++){
      const h=top-3.8*i+.5;
      tube(m,[a,h-.23,z+2.2],[a,h+.23,z+2.2],.59,.59,iron,8);
     }
     beam([a,lower-2,z+2.2],[a,lower-2,base-2],.49,iron);
    }
   }else{
    for(let j=-3;j<=3;j++)
     box(m,[x+j*1.7,top+1.68,z-2.4],[.45,2.2,5],j%3?iron:alloy);
   }
   for(const d of [-1,1]){
    const a=x+d*6.6;
    beam([a,lower-4,base-3],[a,lower,z+.7],.68,iron);
    beam([a,lower-4,base-3],[a,lower,base],.49,trim);
   }
   if(previous){
    // The cliff steps back sharply at Ivory. Carry the passage between
    // the side walls at the deeper of the two foundations, behind both
    // window planes. A sloping bridge would exit through the nearer panes.
    const back=Math.min(previous.z,z)-3,mid=(previous.y+y)/2;
    const landing=[(previous.x+x)/2,mid,back];
    box(m,landing,[4,3.8,4],iron);
    for(const d of [-1,1]){
     const h=mid+d*1.35;
     beam([previous.x,h,back],[x,h,back],.55,alloy);
    }
   }
   previous=deck;
   if(service){
    const tip=top+8+k*2;
    beam([x,top,z],[x,tip,z],.36,alloy);beam([x-5,top,z],[x,top+6,z],.23,iron);
    box(m,[x,tip,z],[1,1.2,1],'#ff6743',2.3);
   }
   if(k%2===0){
    if(foot==null)continue;
    for(const u of [-4,0,4]){
     const floor=Math.min(z-3,foot-3);
     tube(m,[x+u,y-14,floor],[x+u,y-14,z],1.89,1.89,alloy,10);
     tube(m,[x+u,y-14,z],[x+u,y-14,z+1],1.82,1.32,iron,10);
     tube(m,[x+u,y-14,z+1],[x+u,y-14,z+1.18],1.14,1.04,alloy,12);
     tube(m,[x+u,y-14,z+1.18],[x+u,y-14,z+1.23],.91,.91,joint,12);
     for(let j=-2;j<=2;j++)
      box(m,[x+u,y-14+j*.27,z+1.27],[1.51-j*j*.073,.093,.14],j===0?trim:iron);
     for(const dz of [-2,-5])tube(m,[x+u,y-14,z+dz],[x+u,y-14,z+dz+.45],2,2,joint,10);
     beam([x+u,y-14,z-2],[x+u,y,z-2],.55,iron);
    }
   }
  }
 }
 function place(start,seat){
  // Record each gallery's axes before moving its parts onto the asteroid.
  // The fallback renderer can then keep panel seams level on all three.
  (m.canvasDeckRuns??=[]).push({start,end:m.p.length,seat});
  for(const [data,origin] of [[m.p,seat.local],[m.n,[0,0,0]]]){
   for(let i=start;i<data.length;i+=3){
    const v=mountToWorld(data.slice(i,i+3),origin,seat.basis,1);
    data[i]=v[0];data[i+1]=v[1];data[i+2]=v[2];
   }
  }
 }
 place(0,s);
 // The fighter galleries end 27 metres out from the mount. Follow the
 // irregular excavation beyond them with separately seated liner panels.
 for(const i of [0,1]){
  const seat=lensDockSeat(i),start=m.p.length;
  for(const side of [-1,1])for(const ceiling of [true,false]){
   const axis=ceiling?1:0,wall=ceiling?15:23,across=ceiling?5:3;
   const normal=V.mul(seat.basis[axis],side);
   const vec=(u,v,z)=>ceiling?[u,v,z]:[v,u,z];
   const plate=(u,inset,z,w,h,d,color,e=0)=>
    box(m,vec(u,side*(wall-inset),z),vec(w,h,d),color,e);
   for(let k=0;k<across;k++){
    const u=(k-(across-1)/2)*9;
    for(let z=31;z<160;z+=8){
     const p=mountToWorld(vec(u,0,z),seat.local,seat.basis,1);
     const face=meshContact(rock,p,normal,wall+.1);
     if(!face||Math.abs(face.distance-wall)>.01)break;
     // Bury the back of every tile in a measured wall. Rails sit
     // outside the gallery's 40 by 26 metre central passage.
     plate(u,.16,z,9,.65,8,joint);
     plate(u,.5,z,8.62,.18,7.45,(k+z)%3?iron:'#414c52');
     const edge=k===0||k===across-1;
     if(edge){
      plate(u,.68,z,2.7,.34,8,alloy);
      plate(u,.92,z,1.9,.22,7.5,joint);
      plate(u,1.08,z-.7,.8,.14,4.4,ceiling?lamp:'#67d6fe',1.7);
     }else{
      plate(u,.75,z+3.5,8.9,.5,.6,alloy);
      if(k===2)plate(u,.63,z,1.3,.14,5.4,trim);
     }
    }
   }
  }
  place(start,seat);
 }
 return m;
}
// Preserve the cylindrical unwrap of the freight shaft. Broad sheet metal
// outside it uses a twelve-metre repeating plate in the local gallery frame.
// Negative UVs leave glass, lights and fine fittings in their own colours.
function lensDeckUV(m){
 if(m.deckUV)return m.deckUV;
 const uv=new Float32Array(m.p.length/3*2).fill(-1);
 uv.set(m.canvasPanelUV);
 for(const {start,end,seat} of m.canvasDeckRuns){
  const {basis,local}=seat;
  for(let i=Math.max(start,m.canvasPanelUV.length*1.5);i<end;i+=9){
   if(m.e[i/3])continue;
   const a=m.p.slice(i,i+3),ab=V.sub(m.p.slice(i+3,i+6),a),ac=V.sub(m.p.slice(i+6,i+9),a);
   const normal=V.cross(ab,ac);
   if(V.dot(normal,normal)<9)continue;
   const [x,y,z]=basis.map(axis=>Math.abs(V.dot(axis,normal)));
   const u=x>=y&&x>=z?2:0,v=u===0&&y>=z?2:1;
   for(const [j,axis] of [basis[u],basis[v]].entries()){
    const p=V.dot(V.sub(a,local),axis)/12,q=p+V.dot(ab,axis)/12,r=p+V.dot(ac,axis)/12;
    const base=Math.floor(Math.min(p,q,r)),at=i/3*2+j;
    uv[at]=p-base;uv[at+2]=q-base;uv[at+4]=r-base;
   }
  }
 }
 return m.deckUV=uv;
}
// The hull artwork is independent. Fit each fixed steel foundation to the
// exposed rock beneath the measured mounting ring, including its outer edge.
function buildLensFoundations(type,{mesh,tube,tri}){
 const stone=Landmarks.lensFragment(type),steel=mesh();
 for(const [origin,up,forward] of lensBaseTypes[type].seats){
  const basis=lookAt([0,0,0],forward,1,up).basis,top=[],bottom=[];
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,at=mountToWorld([8.1*Math.cos(a),-.5,8.1*Math.sin(a)],origin,basis,1);
   let axis=V.mul(basis[1],-1),hit=orientedMeshContact(stone,[0,0,0],V.basis(),1,at,axis,400);
   if(!hit){axis=V.unit(V.mul(at,-1));hit=orientedMeshContact(stone,[0,0,0],V.basis(),1,at,axis,400)}
   const foot=V.add(at,V.mul(axis,(hit?.distance||0)+.8));
   top.push(at);bottom.push(foot);
   if(i%4===0)tube(steel,foot,at,.7,1.0,'#a09580',8);
  }
  for(let i=0;i<16;i++){
   const n=(i+1)%16;
   tri(steel,top[i],top[n],bottom[n],'#534f49',0,origin);
   tri(steel,top[i],bottom[n],bottom[i],'#534f49',0,origin);
  }
 }
 return steel;
}
function buildLensStationGun(part,{mesh,tube,box}){
 const m=mesh();
 if(part==='foot'){
  tube(m,[0,-2,0],[0,.6,0],7.9,7.9,'#5b605e',16);
  tube(m,[0,.6,0],[0,3.9,0],7.4,6.2,'#818782',16);
  for(const x of [-4.3,4.3])box(m,[x,4.9,-.3],[2.8,6.3,7.8],'#727772');
 }else{
  box(m,[0,0,.6],[5.8,4.6,9.3],'#696e6e');
  tube(m,[0,0,4],[0,0,16.3],2,1.25,'#535d60',12);
  tube(m,[0,0,15.8],lensGunBore,1.4,.93,'#858b87',12);
 }
 return m;
}
const lensGunBore=[.00241168,.01802954,21.87662315];
function lensGunPose(port,i){
 const [local,up,forward]=lensBaseTypes[port.lensDocks].seats[i],rot=V.basis(port.yaw,port.pitch,port.roll);
 const seat=mountToWorld(local,port.pos,rot,1),base=lookAt([0,0,0],forward,1,up).basis.map(v=>worldWeaponAxis(v,rot));
 return stationTurretPose(seat,base,port.batteries?.[i]||base[2]);
}
function stationTurretPose(seat,base,axis){
 const level=V.sub(axis,V.mul(base[1],V.dot(axis,base[1])));
 const cradle=lookAt([0,0,0],V.len(level)>1e-7?V.unit(level):base[2],1,base[1]).basis;
 const pivot=mountToWorld([-.02794761,7.69246387,.26909630],seat,cradle,1);
 const aim=[cradle[0],V.unit(V.cross(axis,cradle[0])),axis];
 return {seat,base,cradle,pivot,axis,aim,center:pivot,anchor:seat,muzzle:mountToWorld(lensGunBore,pivot,aim,1)};
}
function lensRoomLit(room,t){
 const cycle=Math.floor((t+room.start)/room.period);
 const length=room.duty+.16*Math.sin(cycle*13.78+room.start);
 return (t+room.start)-cycle*room.period<room.period*length;
}
const lensPreparation=new Map();
function prepareLensDeparture(port,space){
 const type=port.lensDocks;
 if(lensPreparation.has(type)||!space?.prepareMesh)return;
 const keys=['Lens fragment '+type,'Veil habitation '+type,'Lens turret foundations '+type];
 const upload=parts=>{
  if(!space.gl)return;
  if(space!==renderer||!world.includes(port))return;
  // Only retain local geometry. Flight still computes shutter travel,
  // lighting, latch state and object transforms at the time of the draw.
  const pending=new Map();
  function mesh(key,build){if(!space.cache.has(key))pending.set(key,build)}
  keys.forEach((key,i)=>mesh(key,parts[i]));
  visitCobaltDocks(port,{mesh});
  parts[1].rooms.forEach((room,i)=>mesh('Veil room '+type+i,room.light));
  if(!pending.size)return;
  lensPreparation.set(type,pending);
  function next(){
   if(space===renderer&&world.includes(port)){
    const start=performance.now();
    for(const [key,part] of pending){
     pending.delete(key);
     if(!space.cache.has(key))space.prepareMesh(key,part);
     if(performance.now()-start>=2)break;
    }
    if(pending.size){requestAnimationFrame(next);return}
   }
   lensPreparation.delete(type);
  }
  requestAnimationFrame(next);
 };
 const ready=Landmarks.preparedLens(type);
 if(ready){upload(ready);return}
 if(typeof Worker==='undefined')return;
 let worker,timer;
 function finish(){
  clearTimeout(timer);worker?.terminate();lensPreparation.delete(type);
 }
 try{
  worker=new Worker(new URL('src/lens-worker.js',document.baseURI));
  lensPreparation.set(type,worker);
  timer=setTimeout(finish,12000);
  worker.onerror=event=>{event.preventDefault();finish()};
  worker.onmessageerror=finish;
  worker.onmessage=({data})=>{
   finish();
   // A quick launch, a collision test or a notebook preview may have
   // already requested one of these meshes. Retain each original.
   if(data?.length===3&&Array.isArray(data[1]?.rooms)&&data.every(m=>m?.p?.length))upload(Landmarks.preparedLens(type,data));
  };
  worker.postMessage(type);
 }catch{finish()}
}
// The deep freight collar has no door. Until the nose reaches the flare,
// the launch view can only see the shaft and its rim. A cold departure
// uses those same castings while the worker excavates the rock around them.
function drawLensLaunchLiner(port,r,camera,basis){
 const s=flight.sequence;
 if(s?.kind!=='launch'||s.port!==port||!s.mooring||flight.view!=='cockpit'||
    port.lensDocks!=='A'||!lensPreparation.has('A'))return false;
 // A worker message can precede several frames of GPU uploads. Keep
 // the lining in view until the habitation buffer is actually available.
 if(r.cache?.has('Veil habitation A')&&r.cache.has('Lens fragment A'))return false;
 const bay=cobaltDockFrame(port,2,null),delta=V.sub(camera.eye,bay.mount);
 const [right,up,axis]=bay.basis,z=V.dot(delta,axis);
 // Radius 15.8 at 46 m limits sight through the shaft. Keep a
 // conservative margin for the cockpit offset and flared rim.
 if(z<8||z>19||Math.hypot(V.dot(right,delta),V.dot(up,delta))>1.5||
    V.dot(axis,camera.basis[2])<.999)return false;
 r.mesh('Lens departure lining',Landmarks.lensLaunchLiner,port.pos,1,basis,17,'#ffffff','art/material-hull.webp');
 return true;
}
function visitLensBase(port,r,basis){
 const type=port.lensDocks;
 r.mesh('Lens fragment '+type,()=>Landmarks.lensFragment(type),port.pos,1,basis,16,'#ffffff','art/material-rock.webp');
 const quarter=Landmarks.lensQuarter(type);
 r.mesh('Veil habitation '+type,()=>quarter,port.pos,1,basis,17,'#ffffff','art/material-hull.webp');
 for(const [i,room] of quarter.rooms.entries())if(type==='B'?ivoryRoomLight(i,room,worldClock):lensRoomLit(room,worldClock))
  r.mesh('Veil room '+type+i,()=>room.light,port.pos,1,basis,17);
 r.mesh('Lens turret foundations '+type,()=>Landmarks.lensFoundations(type),port.pos,1,basis,17);
 visitCobaltDocks(port,r);
 for(let i=0;i<4;i++){
  const gun=lensGunPose(port,i);
  r.mesh('Lens gun foot',()=>Landmarks.lensStationGun('foot'),gun.seat,1,gun.cradle,17);
  r.mesh('Lens station gun',()=>Landmarks.lensStationGun('barrel'),gun.pivot,1,gun.aim,17);
 }
}
function lensObstructed(port,index,from,course,range){
 let blocked=false;
 const against=(key,build,at,size,basis)=>{
  if(!blocked)blocked=!!orientedMeshContact(build(),at,basis,size,from,course,range);
 };
 const basis=V.basis(port.yaw,port.pitch,port.roll);
 against(null,()=>Landmarks.lensFragment(port.lensDocks),port.pos,1,basis);
 if(blocked)return true;
 against(null,()=>Landmarks.lensQuarter(port.lensDocks),port.pos,1,basis);
 against(null,()=>Landmarks.lensFoundations(port.lensDocks),port.pos,1,basis);
 visitCobaltDocks(port,{mesh:against});
 for(let i=0;i<4&&!blocked;i++)if(i!==index){
  const pose=lensGunPose(port,i);
  against(null,()=>Landmarks.lensStationGun('foot'),pose.seat,1,pose.cradle);
  against(null,()=>Landmarks.lensStationGun('barrel'),pose.pivot,1,pose.aim);
 }
 return blocked;
}
function updateLensBaseGuns(e,target,dt){
 e.batteries??=[];e.batteryReload??=[];
 for(let i=0;i<4;i++){
  const pose=lensGunPose(e,i),lead=intercept(target,1000,pose.pivot)||target.pos;
  const desired=V.unit(V.sub(lead,pose.pivot));
  e.batteries[i]=trackRockTurret(pose.axis,desired,pose.base,dt,0);
  e.batteryReload[i]=Math.max(0,(e.batteryReload[i]||0)-dt);
  if(e.batteryReload[i]>0)continue;
  const gun=lensGunPose(e,i),course=V.unit(V.sub(lead,gun.muzzle));
  if(dist(gun.muzzle,target.pos)>=1200||V.dot(course,gun.axis)<Math.cos(3*Math.PI/180))continue;
  if(lensObstructed(e,i,gun.muzzle,course,dist(gun.muzzle,target.pos)))continue;
  const damage=retailGunDamage(e.stationGuns[i]===2?158:263.5);
  launchBolt(gun.muzzle,V.mul(course,1000),{...damage,who:target===flight?'enemy':'ally',victim:target.id,source:e.id,lensGunSource:e.name,gunSpec:damage,
   mount:'t'+i,weaponIndex:e.gunIndex,weaponKind:'laser',radius:1.3,col:'#ffc0a1',ttl:1.2});
  e.batteryReload[i]=.5;
 }
}
function setupLensBases(restore,arrival){
 if(!restore||arrival)p.lensDockLayout=1;
 if(!p.lensDockLayout)return;
 for(const [type,base] of Object.entries(lensBaseTypes)){
  const port=laneRoutePort(base.name);if(!port)continue;
  Object.assign(port,{lensDocks:type,shelfBerth:true,damageId:'station/'+p.system+'/'+port.name,r:base.radius,scale:1,faction:base.faction,stationGuns:base.grades,gunIndex:reliefGunIndex(true)});
 }
}
function saveLensPorts(){
 if(p.system!=='Galileo'||!p.lensDockLayout)return;
 p.lensPorts??={};
 for(const port of world.filter(e=>e.lensDocks)){
  p.lensPorts[port.name]={doors:saveCobaltDoors(port),visitors:saveCobaltVisitors(port),batteries:port.batteries,
   batteryReload:port.batteryReload,scanned:port.scanned,scanReport:port.scanReport,aggressed:port.aggressed};
 }
 p.lensStationRounds=bolts.filter(b=>b.lensGunSource&&b.age<b.ttl).map(({source,victim,...round})=>round);
}
function restoreLensPorts(restore,arrival){
 const rounds=p.lensStationRounds;delete p.lensStationRounds;
 if(p.system!=='Galileo'||!p.lensDockLayout)return;
 for(const port of world.filter(e=>e.lensDocks)){
  const state=p.lensPorts?.[port.name];if(!state)continue;
  const {doors,visitors,...battery}=state;
  if(restore&&!arrival){
   Object.assign(port,battery);restoreCobaltDoors(port,doors);restoreCobaltVisitors(port,visitors);
  }else Object.assign(port,{scanned:state.scanned,scanReport:state.scanReport});
 }
 if(restore&&!arrival)for(const b of rounds||[]){
  const owner=laneRoutePort(b.lensGunSource);if(owner?.lensDocks)bolts.push({...b,source:owner.id});
 }
}
