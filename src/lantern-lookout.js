'use strict';

// The flight desk uses the lookout's standing 08 bind, in metres. Keep
// the knitted neck with the jacket and the curls and chin with the skull.
const lookoutNeck=[[0,1.410,-.020],[0,1.470,-.010],[0,1.530,0]];
function bindLanternLookout(data,materials){
 const {first,second,weight,xyz,meta,bones}=data;
 const ease=(y,a,b)=>smoothStep(clamp((y-a)/(b-a),0,1));
 const eyes=[[],[]];
 // The armhole is a continuous coat surface. Collapse matching corners
 // across material labels for weighting only. Spread the sleeve blend
 // along sewn edges, never across empty space to the opposite panel.
 const ids=new Map(),rows=[],map=new Int32Array(materials.length).fill(-1);
 const idx=data.mesh.castIndex;
 for(let i=0;i<materials.length;i++){
  const kind=meta.labels[materials[i]],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if((kind!=='coat'&&kind!=='sleeve')||y<1.083)continue;
  const key=x+','+y+','+z;
  if(!ids.has(key)){
   ids.set(key,rows.length);
   rows.push({neighbors:new Set(),u:Math.abs(x),y,count:0,sum:0});
  }
  const row=rows[map[i]=ids.get(key)];
  row.sum+=+(kind==='sleeve');row.count++;
 }
 for(let j=0;j<idx.length;j+=3)for(let k=0;k<3;k++){
  const a=map[idx[j+k]],b=map[idx[j+(k+1)%3]];
  if(a>=0&&b>=0){rows[a].neighbors.add(b);rows[b].neighbors.add(a)}
 }
 let values=rows.map(({sum,count,u,y})=>sum/count*(1-ease(y,1.315,1.422))*ease(u,.085,.15));
 const variable=[];
 for(const [i,r]of rows.entries())if(r.y>1.14&&r.y<1.427&&r.u>.064&&r.neighbors.size)variable.push(i);
 for(let pass=0;pass<28;pass++){
  const next=values.slice();
  for(const i of variable){
   let v=0;
   for(const other of rows[i].neighbors)v+=values[other];
   next[i]=.36*values[i]+.64*v/rows[i].neighbors.size;
  }
  values=next;
 }
 for(let i=0;i<materials.length;i++){
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],u=Math.abs(x);
  const tag=meta.labels[materials[i]],right=tag==='right-leg'||tag!=='left-leg'&&x>=0;
  const arm=right?8:2,{s,e,w,k,a}=bones[+right];
  // Fold the stand collar down around the back of the neck when
  // seated. Keep the sewn lower edge and the front zip in place.
  if(tag==='collar'){
   const stand=ease(y,1.435,1.502);
   xyz[i*3+1]-=.019*stand*ease(z,-.046,.042);
   xyz[i*3]+=x*.11*stand;
   xyz[i*3+2]+=z*.13*stand;
  }
  // The rib knit pulls in towards the radius at each wrist. Turn its
  // lip under the hand instead of leaving a hollow cylinder around it.
  if(tag==='sleeve'&&y<.918){
   const rib=1-ease(y,.851,.916);
   xyz[i*3]=x+(w[0]-x)*.29*rib;
   xyz[i*3+1]=y+.011*rib;
   xyz[i*3+2]=z+(w[2]-z)*.43*rib;
  }
  const between=(lo,hi,t=0)=>{first[i]=lo;second[i]=hi;weight[i]=t};
  const row=v=>between(Math.floor(v),Math.ceil(v),v%1);
  if(tag==='eyes'||tag==='eye'){
   const side=+(x<0);eyes[side].push(i);between(66+side,66+side);
  }else if(tag==='skin'){
   // Elevate the rear skin gradually. The underside of the chin
   // reaches below the skull base and must not sag with the throat.
   const chin=ease(z,.042,.073)*ease(y,1.484,1.505);
   row(16+32*Math.max(chin,ease(y,1.438,1.532)));
  }else if(/cap|hair|brow|wisp|mouth|locks/.test(tag)){
   between(1,1);
  }else if(tag==='sleeve'||tag==='coat'){
   const cap=map[i]>=0?values[map[i]]:+(tag==='sleeve');
   if(cap<.0001)row(49+16*ease(y,.92,1.205));
   else if(y>=1.159||cap<.9999)between(65,arm,cap);
   else if(y>1.039)between(arm,arm+1,ease(e[1]-y,-.060,.060));
   else between(arm+1,arm+1);
  }else if(/trousers|leg|boots/.test(tag)){
   if(y>k[1]+.074)between(49,arm+3,ease(.899-y,-.015,.16)*(1-ease(y,.73,.862)*(1-ease(u,0,.085))));
   else if(y>a[1]+.05)between(arm+3,arm+4,ease(k[1]-y,-.074,.074));
   else between(arm+4,arm+5,ease(a[1]-y,-.05,.05));
  }else if(tag==='hardware'){
   // A single pose for each press stud. Teeth follow the zip tape.
   row(49+16*ease(u>.10&&y<.96?.94:y,.92,1.205));
  }else if(tag==='collar'){
   between(65,65);
  }else row(49+16*ease(y,.92,1.205));
 }
 data.lookoutEyes=eyes.map(ids=>[0,1,2].map(k=>{
  let lo=Infinity,hi=-Infinity;
  for(const i of ids){const x=xyz[i*3+k];lo=Math.min(lo,x);hi=Math.max(hi,x)}
  return (lo+hi)/2;
 }));
}

// Work in the actor's local space. Transport each neck link from its
// parent's endpoint and interpolate rotations on either side of the
// joint. No independent head translation and no moving the collar.
function poseLanternLookout(data,actor,time,{transform,segment,bend}){
 const {pos,yaw,lookTravel:turn,eyeTravel:focus}=actor;
 const root=V.basis(yaw),local=v=>root.map(axis=>V.dot(axis,V.sub(v,pos)));
 const mix=(a,b,t)=>a+(b-a)*t;
 const breathing=Math.sin(time*1.65+.6);
 const chestYaw=.025+.108*turn,chestPitch=-.155+.081*turn+.005*breathing;
 const pivot=[0,.9,.008],belt=[0,.61,0],frames=[];
 for(let i=0;i<=16;i++){
  const t=i/16;
  frames[49+i]=transform(pivot,belt,V.basis(t*chestYaw,t*chestPitch));
 }
 const torso=V.basis(chestYaw,chestPitch);
 const chest=q=>mountToWorld(V.sub(q,pivot),belt,torso,1);
 const [base,mid,skull]=lookoutNeck;
 const at=chest(base),page=local(actor.lookFrom),board=local(actor.look);
 const sight=p=>{
  const [x,y,z]=V.sub(p,chest([0,1.615,.075]));
  return [Math.atan2(x,z),Math.atan2(y,Math.hypot(x,z))];
 };
 const down=sight(page),up=sight(board);
 const az=mix(.57*down[0],Math.min(chestYaw+.70,.73*up[0]),turn);
 const pitch=mix(Math.max(chestPitch-.325,down[1]*.50),Math.min(.094,up[1]*.55),turn);
 const axes=t=>V.basis(mix(chestYaw,az+.012*Math.sin(time*.83)+.008*Math.sin(time*1.9),t),mix(chestPitch,pitch+.010*Math.sin(time*.61+1)+.006*breathing,t),.012*Math.sin(time*.47)*t);
 const lower=axes(.32),upper=axes(.69),gaze=axes(1);
 const middle=mountToWorld(V.sub(mid,base),at,lower,1);
 const head=mountToWorld(V.sub(skull,mid),middle,upper,1);
 frames[1]=transform(skull,head,gaze);
 for(let i=0;i<=32;i++){
  const j=i<10?base:i<23?mid:skull;
  const p=i<10?at:i<23?middle:head;
  const t=i<10?i*.032:i<23?.32+(i-10)*.37/13:.69+(i-23)*.31/9;
  frames[16+i]=transform(j,p,axes(t));
 }
 data.neck=[at,middle,head];
 const goal=V.mix(page,board,focus);
 for(const [i,eye] of data.lookoutEyes.entries()){
  const centre=mountToWorld(V.sub(eye,skull),head,gaze,1);
  const [x,y,z]=gaze.map(axis=>V.dot(V.sub(goal,centre),axis));
  const aim=V.basis(clamp(Math.atan2(x,z),-.35,.35),clamp(Math.atan2(y,Math.hypot(x,z)),-.38,.23));
  frames[66+i]=transform(eye,centre,aim.map(axis=>worldWeaponAxis(axis,gaze)));
 }
 const blink=Math.abs((time+.62)%3.17-1.585);
 data.lid=.0065*(1-smoothStep(clamp(blink/.097,0,1)))+.0014*(1-focus);
 data.hands=[];
 for(const {side,s,e,w,h,k,a} of data.bones){
  const i=side<0?2:8,writing=side>0;
  const arm=chest(s),hip=V.add(belt,V.sub(h,pivot));
  const palm=writing?V.basis():V.basis(actor.palmYaw(side)-yaw,actor.palmPitch(side));
  const anchor=writing?[-.031,-.037,.117]:[0,0,.085];
  const scale=arrivalBuilds.lookout.stature;
  const target=mountToWorld(anchor,local(actor.grips(side)),palm,-scale);
  const pole=V.sub(local(actor.elbowAt(side)),arm);
  const [elbow,wrist]=bend(arm,target,dist(s,e),dist(e,w),pole);
  const [knee,ankle]=bend(hip,[side*.126,a[1],.322+.035*side],dist(h,k),dist(k,a),[side*.12,0,1]);
  frames[i]=segment(s,e,arm,elbow,torso);
  frames[i+1]=segment(e,w,elbow,wrist);
  frames[i+2]=transform(w,wrist,palm);
  frames[i+3]=segment(h,k,hip,knee);
  frames[i+4]=segment(k,a,knee,ankle);
  frames[i+5]=transform(a,ankle,V.basis());
  data.hands.push({side,pos:mountToWorld(wrist,pos,root,1),scale,axes:palm.map(v=>worldWeaponAxis(v,root))});
 }
 return frames;
}

function drawLanternHands(renderer,data){
 for(const {side,pos,scale,axes} of data.hands){
  const writing=side>0;
  renderer.mesh(writing?'lookout 08 pencil grip':'lookout 08 ledger palm',
   ()=>lanternPressureHand(side,writing,!writing),
   pos,scale,axes,24,'#c2aeaa','art/lantern-lookout.webp');
 }
}

// The seat press and the traffic book use different contact planes.
// Keep the fixed shadows under the phone, book and folded pages. Only
// update the writing hand and the small, hard shadow under the point.
let ledgerShade;
function lanternLedgerShadow(t,occupied){
 if(!ledgerShade){
  const w=192,h=322,base=new Uint8Array(w*h).fill(255);
  const map={w,h,planeY:.829,x0:-2.76,z0:-2.45,density:300,pixels:base.slice(),revision:1};
  for(const args of [[-2.45,-2.25,.33,.18,.76],[-2.522,-1.802,.245,.237,.46],[-2.52,-1.802,.025,.32,.27]])
   shadeDeckFootprint(map,base,...args);
  ledgerShade={map,base};
 }
 const {map,base}=ledgerShade;
 map.pixels.set(base);
 if(occupied){
  const [x,y,z]=lanternLedgerPencil(t),h=y-lanternGraphiteY;
  const shade=(...args)=>shadeDeckFootprint(map,map.pixels,...args);
  shade(-2.547,-1.700,.127,.074,.56);
  shade(-2.485,-1.722,.069,.057,.63);
  // The five low points of the supported hand, measured on the fitted
  // skin. The finger pads sit between the raised rules on the book.
  for(const [px,pz] of [[-2.5631,-1.7654],[-2.4901,-1.7538],[-2.4727,-1.7174],[-2.4728,-1.6847],[-2.5023,-1.6562]]){
   shade(px-.006,pz,.026,.015,.44);
   shade(px,pz,.011,.009,.74);
  }
  shade(x-.046,z-.038,.133,.103,.50-7*h);
  shade(x-.012,z-.007,.069,.054,.50-9*h);
  shade(x,z,.008+h,.009+h,.85-27*h);
 }
 map.revision++;
 return map;
}
