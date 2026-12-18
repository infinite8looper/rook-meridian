// The two fitted uniforms share a rig. Distances describe skin, local
// changes to the wearer's build, then clearance for each layer in mm.
// All copies of a skin vertex share its normal even at a UV seam.
// Refit the bind normals after local cheek, eyelid and smile morphs.
function fitBoothNormals(m){
 const n=hearthHeadVertices.length/8;
 const merged=new Map(),ids=new Uint16Array(n),accum=new Float32Array(n*3);
 for(let i=0;i<n;i++){
   const offset=i*8,v=hearthHeadVertices;
   const key=(v[offset]*10000+v[offset+1])*10000+v[offset+2];
   if(!merged.has(key))merged.set(key,i);
   ids[i]=merged.get(key);
 }
 const p=m.p;
 for(let i=0;i<hearthHeadFaces.length;i+=3){
   const j=i*3;
   const ab=[p[j+3]-p[j],p[j+4]-p[j+1],p[j+5]-p[j+2]];
   const ac=[p[j+6]-p[j],p[j+7]-p[j+1],p[j+8]-p[j+2]];
   const normal=V.cross(ab,ac);
   for(let k=i;k<i+3;k++){
     const offset=ids[hearthHeadFaces[k]]*3;
     for(let axis=0;axis<3;axis++)accum[offset+axis]+=normal[axis];
   }
 }
 for(let i=0;i<hearthHeadFaces.length;i++){
   const j=3*ids[hearthHeadFaces[i]];
   const length=Math.hypot(accum[j],accum[j+1],accum[j+2]);
   if(length>1e-12)for(let k=0;k<3;k++)m.n[i*3+k]=accum[j+k]/length;
 }
}
// Lift the corner and cheek together. Form this on the fitted skin, so
// the two sides of a texture seam follow the same point and normal.
// The lip opening, teeth and tongue remain on the separate speech rig.
function boothExpression(m,channel='smile'){
 const size=hearthHeadFaces.length*3;
 const pose={p:m.p.slice(0,size),n:m.n.slice(0,size)};
 for(let j=0;j<size;j+=3){
   const x=m.p[j],y=m.p[j+1],z=m.p[j+2];
   const ramp=smoothStep(clamp((z-.047)/.046,0,1));
   const oval=(u,v,w,h)=>Math.exp(-(((Math.abs(x)-u)/w)**2+((y-v)/h)**2));
   if(channel==='lipRaise'){
     // Separate the upper lip from the jaw using the donor hinge weights.
     // Both UV copies of a seam must receive the same displacement.
     const above=1-smoothStep(clamp((-m.speechShape[2*j+1]-.003)/.007,0,1));
     const lip=oval(.008,m.boothPortrait===2?.080:.068,.028,.015);
     const corner=oval(.029,m.boothPortrait===2?.081:.070,.013,.016);
     const pull=ramp*above;
     pose.p[j]+=pull*.0012*corner*Math.sign(x);
     const raise=m.boothPortrait===1?.0095:.0041;
     pose.p[j+1]+=pull*(raise*lip+.0015*corner);
     pose.p[j+2]-=pull*(.22*raise)*lip;
     continue;
   }
   if(channel==='brow'){
     // Raise the inner brow more than the tail. Keep this above the
     // lash line so the speaking actor can still close both eyes.
     const rise=ramp*smoothStep(clamp((y-.155)/.014,0,1))*oval(.028,.174,.028,.023);
     pose.p[j+1]+=.0052*rise;
     pose.p[j+2]+=.0011*rise;
     continue;
   }
   // The cheek lifts the lower lid with the smile. Keep the eyeball
   // fixed and taper out across both corners before reaching the nose.
   const uv=2*j/3;
   if(boothEyeUV(m.uv,uv))continue;
   const lid=oval(.042,boothEyeHeight.rook-.006,.019,.009);
   const liftLid=lid*smoothStep(clamp((boothEyeHeight.rook+.003-y)/.008,0,1));
   pose.p[j+1]+=.0026*ramp*liftLid;
   pose.p[j+2]+=.0007*ramp*liftLid;
   const corner=oval(.036,.071,.022,.027),cheek=oval(.056,.104,.027,.023);
   // Apply one continuous lift across both lips. Let the left side
   // lead slightly, with no sharp change of slope at the philtrum.
   const lead=smoothStep(clamp((.027-x)/.054,0,1));
   const lip=oval(0,.070,.026,.010),dimple=oval(.045,.072,.010,.013);
   const bow=oval(.038,.066,.011,.014),arch=oval(.011,.069,.015,.014);
   const relax=oval(.031,.068,.019,.019)*smoothStep(clamp((Math.abs(x)-.007)/.023,0,1));
   pose.p[j]+=ramp*((.0065*corner+.0031*cheek)*clamp(x/.022,-1,1));
   pose.p[j+1]+=ramp*((.0052+.0022*lead)*corner+.0091*cheek+.0058*lip+.0040*dimple+.0027*bow+.0030*arch-.0023*relax);
   const inside=oval(.018,.065,.019,.018)*smoothStep(clamp(-x/.013,0,1))*smoothStep(clamp((.133-z)/.024,0,1));
   pose.p[j+2]+=ramp*(-.0039*corner+.0042*cheek-.0023*dimple+.0022*inside);
 }
 fitBoothNormals(pose);
 const changes=[];
 for(let i=0;i<size;i+=3){
   const delta=[0,1,2].map(j=>pose.p[i+j]-m.p[i+j]);
   if(Math.max(...delta.map(Math.abs))<.000001)continue;
   changes.push(i*2,...delta,...[0,1,2].map(j=>pose.n[i+j]-m.n[i+j]));
 }
 return Float32Array.from(changes);
}
// Bisect the selected edges without T junctions. Each caller shares one
// midpoint between both triangles and supplies its own set of skin weights.
function splitCrewTriangle(a,b,c,edge,emit){
 let u=edge(a,b),v=edge(b,c),w=edge(c,a);
 if(!u&&!v&&!w){emit(a,b,c);return}
 if(u&&v&&w){emit(a,u,w);emit(u,b,v);emit(w,v,c);emit(u,v,w);return}
 // Rotate so AB is split and CA is whole.
 while(!u||w){[a,b,c]=[b,c,a];[u,v,w]=[v,w,u]}
 emit(a,u,c);
 if(v){emit(u,b,v);emit(u,v,c)}else emit(u,b,c);
}

// Round the lips and visible crowns before the hair and neck are added.
// The neutral skin and the open jaw have different curvature. Transfer
// the change of curvature as part of the jaw shape, including at closure.
function refineBoothMouth(m){
 const out={p:[],n:[],c:[],uv:[],e:[],speechShape:[],smile:[],brow:[],lipRaise:[],headFaces:[],mouthFaces:[],faceEdges:[]};
 const fitted=['smile','brow','lipRaise'].filter(name=>m[name]);
 const shapes=fitted.map(key=>{
   const map=new Map(),rows=m[key];
   for(let i=0;i<rows.length;i+=7)map.set(rows[i]/6,rows.slice(i+1,i+7));
   return map;
 });
 const end=hearthHeadFaces.length;
 const source=i=>{
   const skin=i<end;
   const id=skin?hearthHeadFaces[i]:crewMouthFaces[i-end];
   return {id,skin,p:m.p.slice(3*i,3*i+3),n:m.n.slice(3*i,3*i+3),
     c:m.c.slice(3*i,3*i+3),e:m.e[i],uv:m.uv.slice(2*i,2*i+2),
     jaw:m.speechShape.slice(6*i,6*i+6),fit:shapes.map(map=>map.get(i))};
 };
 const emit=(a,b,c)=>{
   for(const v of [a,b,c]){
     const at=out.speechShape.length;
     out.p.push(...v.p);out.n.push(...v.n);out.c.push(...v.c);out.uv.push(...v.uv);
     out.e.push(v.e);out.speechShape.push(...v.jaw);
     (v.skin?out.headFaces:out.mouthFaces).push(v.id);
     for(let k=0;k<fitted.length;k++)if(v.fit[k])out[fitted[k]].push(at,...v.fit[k]);
   }
 };
 const zero=[0,0,0,0,0,0],edges=new Map();
 const mean=(a,b)=>a.map((v,i)=>(v+b[i])*.5);
 const edge=(a,b)=>{
   const skin=a.skin;
   const p=mean(a.p,b.p);
   // Keep the closed seam and all points outside the mouth in place.
   if(skin){
     if(p[2]<.094||p[1]<.044||p[1]>.089||Math.abs(p[0])>.048)return null;
   }else if(crewMouthVertices[13*a.id+12]!==0)return null;
   if(dist(a.p,b.p)<(skin?.0028:.0017))return null;
   const key=(skin?1:-1)*(Math.min(a.id,b.id)*65536+Math.max(a.id,b.id));
   if(edges.has(key))return edges.get(key);
   // Cubic tangent interpolation, limited at the lip seal and tooth tips.
   const bend=(da,db)=>{
     const u=V.unit(V.add(a.n,da.slice(3))),v=V.unit(V.add(b.n,db.slice(3)));
     const d=V.add(V.sub(b.p,a.p),V.sub(db,da));
     const h=V.sub(V.mul(v,V.dot(v,d)),V.mul(u,V.dot(u,d)));
     return V.mul(h,Math.min(.125,(skin?.00042:.00019)/(V.len(h)||1)));
   };
   const rest=bend(zero,zero);
   const delta=(u=zero,v=zero)=>{
     const q=mean(u,v),change=V.sub(bend(u,v),rest);
     for(let j=0;j<3;j++)q[j]+=change[j];
     return q;
   };
   // The rigid upper arch only uses the source index to identify the
   // tissue. Skin edges also need both source IDs for the speech channels.
   const id=skin?hearthHeadVertices.length/8+out.faceEdges.length/2:a.id;
   if(skin)out.faceEdges.push(a.id,b.id);
   const v={id,skin,p:V.add(p,rest),n:V.unit(V.add(a.n,b.n)),c:mean(a.c,b.c),e:a.e,
     uv:mean(a.uv,b.uv),jaw:delta(a.jaw,b.jaw),
     fit:a.fit.map((u,k)=>u||b.fit[k]?delta(u,b.fit[k]):null)};
   edges.set(key,v);
   return v;
 };
 for(let i=0;i<m.e.length;i+=3)splitCrewTriangle(source(i),source(i+1),source(i+2),edge,emit);
 for(const key of fitted)out[key]=Float32Array.from(out[key]);
 for(const key of ['headFaces','mouthFaces','faceEdges'])out[key]=Uint16Array.from(out[key]);
 Object.assign(m,out);
}
// Anchor the lash line to the upper lid margin of the fitted Kade mesh.
// Each pair of source vertices follows the blink, including at the corners.
// Tilt the ends down as the lid rolls forward over the globe.
function boothLashes(m){
 const rims=[[63,59,54,2,1,1203,1201,1199,1195],[2436,2432,2427,2375,2376,3503,3501,3499,3497]];
 const blink=senetExpressionShapes.blink,random=seeded('kade upper lashes');
 const deltas=new Map(),stroke=[];
 for(let i=0;i<blink.length;i+=7)deltas.set(blink[i],[
   blink[i+1]*.0001*m.faceFit[0],blink[i+2]*.0001,blink[i+3]*.0001*m.faceFit[1]
 ]);
 for(const [eye,ids] of rims.entries()){
   const side=eye?1:-1;
   const anchors=ids.map(id=>{
     const i=hearthHeadFaces.indexOf(id);
     if(i<0||!deltas.has(id))throw Error('Missing upper lid landmark '+id);
     return {p:m.p.slice(3*i,3*i+3),d:deltas.get(id)};
   });
   for(let j=0;j<44;j++){
     const group=Math.floor(j/3),fan=j%3-1;
     const u=(group*3+1.28+.78*fan+.36*random())/44;
     const v=u*(anchors.length-1),k=Math.floor(v),a=anchors[k],b=anchors[k+1];
     const root=V.mix(a.p,b.p,v-k),delta=V.mix(a.d,b.d,v-k);
     const length=(.0026+.0047*Math.sin(Math.PI*u))*(.61+.46*random());
     const width=.00021+.00015*random();
     const sweep=side*(.66*u-.15+.12*Math.sin(2.4*group)-.074*fan+.08*random());
     const curl=.31+.27*random();
     const emit=(t,s)=>{
       const h=t*length,w=width*s*(1-t);
       m.p.push(root[0]+h*sweep+w,root[1]+h*(curl*t-.36),root[2]+h-.00016);
       // A dense root breaks into finer tips as the lashes curl.
       m.n.push(0,0,1);m.uv.push(-1,0);m.e.push(-7.5);
       m.c.push(.108+.17*t,.061+.096*t,.049+.064*t);
       stroke.push(m.speechShape.length,delta[0],delta[1]-.66*h,delta[2]-.17*h,0,0,0);
       m.speechShape.push(0,0,0,0,0,0);
     };
     emit(0,-1);emit(0,1);emit(.5,1);
     emit(0,-1);emit(.5,1);emit(.5,-1);
     emit(.5,-1);emit(.5,1);emit(1,0);
   }
 }
 m.lashBlink=Float32Array.from(stroke);
}

// The painting is 1672 by 941. Each row of a garment panel gives y
// and its left and right cut edges. The head, hands and table stay out
// of the cloth. Retain the original unwrap around the back and seams.
const boothPanels={
 rookChest:[[-301,837],[-835,6,-.044],[45,-652,-.194],[67,374,-.251]],
 kadeChest:[[453,801],[-667,-11,.077],[-100,-609,-.193],[-134,374,-.225]],
 rookRight:[[-541,-60],[-972,-379,-.049],[243,-804,.282],[311,-556,-.375],
   [[348,270,321],[375,227,299],[402,202,279],[437,171,272],[463,154,279],[534,100,280],[580,73,253],[612,63,150],[665,56,74]]],
 rookRoll:[[-668,193],[-392,507,-.451],[-1124,-204,.151],[29,-1058,-.245],
   [[580,124,155],[608,86,201],[625,76,203],[665,64,151],[707,60,140],[742,72,141]]],
 rookLeft:[[-115,-62],[-961,339,-.056],[-345,-757,.270],[-106,-604,-.370],
   [[350,654,690],[375,683,731],[400,694,758],[452,690,778],[485,675,784],[528,667,819],[574,654,832],[627,687,844],[698,707,837]]],
 rookCuff:[[-14,175],[-179,-913,.312],[1140,-215,.005],[-119,-683,-.418],
   [[501,730,776],[544,704,804],[595,662,835],[636,696,844],[695,702,839],[729,704,824]]],
 kadeRight:[[260,-13],[-769,67,.090],[54,-667,.195],[-203,-431,-.287],
   [[499,1083,1101],[527,1019,1112],[581,996,1118],[631,994,1124],[710,1003,1090]]],
 kadeLeft:[[608,-8],[-582,540,.106],[-399,-605,.180],[-434,-167,-.308],
   [[469,1424,1452],[497,1418,1492],[524,1434,1541],[576,1430,1597],[613,1490,1627],[697,1531,1635]]],
 kadeRightCuff:[[259,195],[-254,829,-.215],[-924,-82,.157],[-253,-536,-.357],
   [[612,1011,1082],[642,994,1161],[664,1002,1245],[722,1012,1232]]],
 kadeLeftCuff:[[766,181],[-297,70,.440],[980,61,.132],[38,-1021,.038],
   [[608,1427,1584],[630,1418,1620],[663,1424,1635],[691,1508,1635],[719,1519,1614]]],
 plateRight:[[260,-13],[-769,67,.090],[54,-667,.195],[-203,-431,-.287],
   [[394,1048,1090],[418,1014,1109],[444,997,1118],[457,994,1103],[468,992,1090],[483,989,1072],[492,988,1047]]],
 plateLeft:[[608,-8],[-582,540,.106],[-399,-605,.180],[-434,-167,-.308],
   [[388,1408,1426],[407,1408,1466],[441,1412,1493],[452,1432,1504],[480,1493,1518]]]
};
// The forearm rotates into a palm measured in a different frame. Let
// the back of the hand carry the visible skin up to the hospital band.
// Match the two end poses separately. Fade out before the finger roots.
function boothPalmHeel(p,n,closed){
 const z=p[2];
 if(z>=.058)return;
 function frame(z){
   const ramp=t=>smoothStep(clamp(t,0,1));
   // Tuck the cut edge under the narrow axis of the bracelet even
   // at maximum extension on the approach to the handle.
   const tuck=.33*(1-ramp((z+.038)/.024));
   const w=ramp((z+.038)/.025)*(1-ramp((z-.003)/.055));
   const taper=ramp((z+.014)/.035);
   const stretch=closed?.88-.67*taper:.76-.22*taper;
   const breadth=closed?.39-.36*taper:.29-.17*taper;
   const heel=closed?ramp((z+.031)/.015)*(1-ramp((z+.010)/.048)):0;
   return [1+w*breadth-tuck+.075*heel,1+w*stretch-tuck,
     -w*(closed?.004:.002)+.00045*heel,w*(closed?.011-.007*taper:.009)+.0014*heel];
 }
 const [x,y]=p,[a,b,dx,dy]=frame(z);
 const h=.0001,lo=frame(z-h),hi=frame(z+h);
 const du=(x*(hi[0]-lo[0])+hi[2]-lo[2])/(2*h);
 const dv=(y*(hi[1]-lo[1])+hi[3]-lo[3])/(2*h);
 const u=n[0]/a,v=n[1]/b;
 p[0]=a*x+dx;p[1]=b*y+dy;
 const normal=V.unit([u,v,n[2]-u*du-v*dv]);
 for(let i=0;i<3;i++)n[i]=normal[i];
}

// The grip closes about the local X axis. Interpolating straight through
// the palm collapsed the middle fingertip at half curl. Bow the path
// out between the two fitted poses, less along the index by the strap.
// Keep the same weights in the scene vertex shader.
function gripArc(x,z){
 return (.17+.09*smoothStep(clamp((x+.022)/.022,0,1)))*smoothStep(clamp((z-.095)/.072,0,1));
}

// The counter hand is flattened against the bar. During the reach
// use the rounded, opposed thumb from the fitted grip and swing it
// out about its base. Blend only through the web into the open palm.
function reachThumb({p,n,q,r}){
 // Stop short of the index finger as it curls behind the strap.
 const w=smoothStep(clamp((-p[0]-.027)/.022,0,1))*smoothStep(clamp((-p[1]-.002)/.017,0,1))
   *(1-smoothStep(clamp((p[2]-.103)/.012,0,1)));
 if(!w)return;
 const c=Math.cos(.16),s=Math.sin(.16);
 const swing=([x,y,z])=>[c*x-s*z,y,s*x+c*z];
 const dest=V.add([-.050,-.024,.051],swing(V.sub(q,[-.076,-.034,.050])));
 const normal=V.unit(V.mix(n,swing(r),w));
 for(let i=0;i<3;i++){p[i]+=w*(dest[i]-p[i]);n[i]=normal[i]}
}

// Split long edges before binding the paint. A shared curved midpoint
// keeps the two adjoining triangles watertight. Preserve every original
// point, especially the pads touching the strap, oak and opposing palm.
function refineBoothHand(m,mirror){
 const curl=!!m.poseShape,ids=crewHandFaces;
 const palmLight=curl?crewGripLight:mirror?kadeUpperLight:kadeLowerLight;
 const vertices=new Map(),edges=new Map();
 const source=corner=>{
   const flip=mirror&&corner%3!==0;
   const id=ids[flip?corner+(corner%3===1?1:-1):corner];
   if(!vertices.has(id)){
     const p=m.p.slice(3*corner,3*corner+3),n=m.n.slice(3*corner,3*corner+3);
     const v={id,p,n,uv:m.uv.slice(2*corner,2*corner+2)};
     v.light=palmLight[id]/255;
     v.nail=crewNails[id*2]/255;v.edge=crewNails[id*2+1]/255;
     if(curl){
       v.q=p.map((x,k)=>x+m.poseShape[6*corner+k]);
       v.r=n.map((x,k)=>x+m.poseShape[6*corner+3+k]);
       reachThumb(v);
       boothPalmHeel(v.p,v.n,false);
       boothPalmHeel(v.q,v.r,true);
     }
     vertices.set(id,v);
   }
   return vertices.get(id);
 };
 const midpoint=(a,b,na,nb)=>{
   const d=V.sub(b,a),p=V.mix(a,b,.5);
   // A cubic Hermite edge bows out over a knuckle. Taper the
   // correction to zero on the palmar side and around the nail bed.
   const w=smoothStep(clamp((p[1]+.008)/.019,0,1))*smoothStep(clamp((p[2]+.026)/.052,0,1));
   const h=V.sub(V.mul(nb,V.dot(nb,d)),V.mul(na,V.dot(na,d)));
   return V.add(p,V.mul(h,w*Math.min(.125,.00085/(V.len(h)||1))));
 };
 const edge=(a,b)=>{
   const key=Math.min(a.id,b.id)*65536+Math.max(a.id,b.id);
   if(edges.has(key))return edges.get(key);
   // The fan that closes the wrist and the flattened underside are
   // already contact surfaces. Do not add a bow across either one.
   if(Math.min(a.p[2],b.p[2])<-.012||Math.max(a.p[1],b.p[1])<-.009)return null;
   if(dist(a.p,b.p)<.0065&&(!curl||dist(a.q,b.q)<.0065))return null;
   const v={id:crewHandVertices.length/6+edges.size,p:midpoint(a.p,b.p,a.n,b.n),
     n:V.unit(V.add(a.n,b.n)),uv:[(a.uv[0]+b.uv[0])/2,(a.uv[1]+b.uv[1])/2]};
   if(curl){v.q=midpoint(a.q,b.q,a.r,b.r);v.r=V.unit(V.add(a.r,b.r))}
   v.light=(a.light+b.light)/2;
   v.nail=(a.nail+b.nail)/2;v.edge=(a.edge+b.edge)/2;
   edges.set(key,v);
   return v;
 };
 const out={p:[],n:[],c:[],e:[],uv:[],skinFaces:[]};
 if(curl)out.poseShape=[];
 const emit=(a,b,c)=>{
   for(const v of [a,b,c]){
     out.p.push(...v.p);out.n.push(...v.n);out.uv.push(...v.uv);
     // Interpolate the posed occlusion over new edges. The cup hand
     // fades into this lighting only as its fingers come together.
     out.c.push(v.light,v.nail,v.edge);
     out.e.push(-15);out.skinFaces.push(v.id);
     if(curl)out.poseShape.push(...V.sub(v.q,v.p),...V.sub(v.r,v.n));
   }
 };
 for(let i=0;i<ids.length;i+=3){
   splitCrewTriangle(source(i),source(i+1),source(i+2),edge,emit);
 }
 return Object.assign(m,out);
}

// Each hand carries its own cutting pattern. Register once in the resting
// pose at the table. For the cup this is the CLOSED pose, so unfurling a
// finger carries its own crease with it. The rows keep wood, metal and the
// other hand out of the samples as the surface turns away from the lamp.
const boothSkinPatterns={
 grip:[[-412.411,251.238],[0,1046.341,.031],[-435.625,62.480,-.428],[953.823,28.536,-.195],
   [[627,521,548],[638,488,554],[646,453,542],[659,414,563],[681,401,559],
    [701,395,558],[727,394,553],[741,400,550],[753,423,549],[766,455,537]]],
 arm:[[-668.235,192.916],[-391.556,506.735,-.451],[-1123.715,-204.103,.151],[29.254,-1057.577,-.245],
   [[643,217,242],[655,204,278],[668,190,334],[688,180,351],[711,170,345],[741,177,342],[749,207,339]]],
 upper:[[547,172],[-172,-63,.435],[-221,-953,-.046],[-943,235,-.068],
   [[600,1363,1383],[610,1343,1396],[631,1310,1390],[647,1286,1377],
    [670,1272,1353],[691,1262,1336],[715,1257,1328],[726,1258,1320]]],
 lower:[[500,223],[-352,58,-.399],[0,-955,-.028],[890,23,-.158],
   [[682,1377,1419],[688,1368,1469],[698,1360,1472],[715,1356,1489],[724,1360,1493]]]
};
function fitBoothSkin(m,name){
 const [origin,x,y,z,rows]=boothSkinPatterns[name],delta=m.poseShape;
 const eye=V.unit([-x[2],-y[2],-z[2]]);
 const out=m.panelUV=new Float32Array(m.p.length);
 m.boothSurface='skin';
 m.boothArm=name==='arm';
 const ease=n=>smoothStep(clamp(n,0,1));
 for(let i=0;i<m.p.length;i+=3){
   if(m.e[i/3]!==-15)continue;
   const a=m.p[i]+(delta?.[2*i]||0),b=m.p[i+1]+(delta?.[2*i+1]||0),c=m.p[i+2]+(delta?.[2*i+2]||0);
   const d=1+x[2]*a+y[2]*b+z[2]*c;
   let u=836+(origin[0]+x[0]*a+y[0]*b+z[0]*c)/d;
   let v=470.5+(origin[1]+x[1]*a+y[1]*b+z[1]*c)/d;
   const facing=eye[0]*(m.n[i]+(delta?.[2*i+3]||0))+eye[1]*(m.n[i+1]+(delta?.[2*i+4]||0))+eye[2]*(m.n[i+2]+(delta?.[2*i+5]||0));
   let weight=ease((facing+.24)/.70);
   if(name==='grip'){
     // Wrap each outward knuckle around its own strip of skin. On
     // the far side of the handle the fingers fold toward the palm.
     const tip=ease((c-.085)/.025),thumb=ease((-a-.079)/.016);
     const center=a<-.060?658:a<-.035?688:a<-.011?723:750;
     u=470+1.06*(u-478);v=622+1.08*(v-618);
     const strip=center+6*Math.tanh((v-center)/10)+.085*(u-520);
     v+=tip*((1-thumb)*strip+thumb*(633+5*Math.tanh((v-633)/8))-v);
     weight*=1-.60*ease((-b-.005)/.019);
     weight*=1-.25*ease((c-.092)/.028);
     // Continue the wrist swatch over the heel of the palm so the
     // joint does not read as two differently coloured skin patches.
     const heel=1-ease((c+.012)/.055);
     u+=heel*(clamp(405+780*c,399,445)-u);
     v+=heel*(clamp(711+.85*(v-722),682,742)-v);
     weight*=1-.25*heel;
   }else if(name==='upper'){
     u+=8;v-=5;
     // Avoid sampling the gap next to an adjacent finger as each
     // fingertip curls toward the wood.
     const tip=ease((c-.083)/.032);
     const center=a>.015?1258:a>-.011?1279:a>-.032?1301:1323;
     u+=tip*(center+.22*(721-v)+5*Math.tanh((u-center)/14)-u);
     v-=tip*6;
     weight*=1-.39*tip;
   }else if(name==='lower'){
     u+=2;v-=3;
   }else{
     u=273+.90*(u-332);v=697+.87*(v-695);
     // Keep the same stretch of skin on both sides of the bracelet.
     if(b<=-.222){u=405+780*(-b-.241)+190*a;v=711+.85*(v-722)}
     else weight*=1-.25*ease((b+.106)/.052);
   }
   if(name==='arm'&&b<=-.222){
     out[i]=clamp(u,399,445)/1672;out[i+1]=clamp(v,682,742)/941;out[i+2]=weight;
     continue;
   }
   const low=rows[0][0],high=rows.at(-1)[0];
   v=clamp(v,low,high);
   let k=1;while(v>rows[k][0])k++;
   const l=rows[k-1],r=rows[k],t=(v-l[0])/(r[0]-l[0]);
   const left=l[1]+(r[1]-l[1])*t,right=l[2]+(r[2]-l[2])*t;
   const mid=(left+right)/2,half=(right-left)/2;
   weight*=.28+.72*ease((half+23-Math.abs(u-mid))/31);
   const rel=(u-mid)/half;
   u=mid+half*rel/Math.pow(1+rel**6,1/6);
   out[i]=u/1672;out[i+1]=v/941;out[i+2]=weight;
 }
 return m;
}

// Rounded from the underside of the fitted mandible (head vertices
// 1169 and 3317). The corners move less than the tip during speech.
function boothJawLine(role,jaw){
 const rook=role==='rook';
 const x=rook?.045:.042,y=(rook?.027:.041)-.004*jaw,z=(rook?.057:.063)-.008*jaw;
 return [[-x,y,z],[0,(rook?.01034:.02251)-.018*jaw,(rook?.09671:.09715)-.005*jaw],[x,y,z]];
}

// Jaw marks in the two coat frames at the four-second reference pose.
// Store this illumination with the skin UV so only the change in
// occlusion from a moving jaw is applied to the shaded painting.
const boothRestJaw={
 rook:[-.05860,1.37517,-.00930,-.06221,1.36664,.06175,-.00912,1.39093,.06315],
 kade:[-.01112,1.41265,.07171,.04498,1.40032,.08827,.06686,1.40741,.02894]
};

// Soft occlusion from both sides of the jaw. Depth contributes less
// than height because the pendant light falls from above and in front.
function boothJawLight(line,x,y,z){
 let d2=Infinity;
 for(let i=0;i<=3;i+=3){
   const u=x-line[i],v=y-line[i+1],w=.68*(z-line[i+2]);
   const a=line[i+3]-line[i],b=line[i+4]-line[i+1],c=.68*(line[i+5]-line[i+2]);
   const t=clamp((a*u+b*v+c*w)/(a*a+b*b+c*c),0,1);
   d2=Math.min(d2,(u-a*t)**2+(v-b*t)**2+(w-c*t)**2);
 }
 return .60+.40*smoothStep(clamp((Math.sqrt(d2)-.006)/.046,0,1));
}

// The pressed outer shell and its liner have distinct positions.
// Share lighting normals within each. Leave the cut rim, hardware
// and seams sharp by attaching them after this pass.
function smoothBoothShell(m,first){
 const normals=new Map(),indices=[];
 for(let i=first;i<m.p.length;i+=3){
   const key=m.p.slice(i,i+3).join(',');
   let n=normals.get(key);
   if(!n)normals.set(key,n=[0,0,0]);
   for(let j=0;j<3;j++)n[j]+=m.n[i+j];
   indices.push(n);
 }
 for(let i=0;i<indices.length;i++){
   const n=indices[i],length=Math.hypot(...n);
   if(length>1e-7)for(let j=0;j<3;j++)m.n[first+3*i+j]=n[j]/length;
 }
}

// The outer lip springs back as the cheek turns away. Pin the base to
// the zip and fade the bend to zero at the rear seam. Store one rest
// shape and its normal correction for both rendering paths.
function fitStormCollar(m){
 m.boothSurface='canvas';
 fitBoothPanel(dressBoothModel(m,'kade','torso'),'kadeChest');
 const delta=m.poseShape=new Float32Array(m.p.length*2);
 const lift=[.010,.025,.006];
 for(let i=0;i<m.p.length;i+=3){
   const height=Math.max(0,(m.p[i+1]-1.358)/.094);
   const t=clamp((m.p[i+2]-.034)/.054,0,1),front=smoothStep(t);
   if(!height||!front)continue;
   const gradient=[0,front/.094,height*6*t*(1-t)/.054];
   const n=m.n.slice(i,i+3);
   const normal=V.unit(V.sub(V.mul(n,1+V.dot(lift,gradient)),V.mul(gradient,V.dot(n,lift))));
   delta.set(V.mul(lift,height*front),2*i);
   delta.set(V.sub(normal,n),2*i+3);
 }
 return m;
}

function fitBoothPanel(m,name){
 const [origin,x,y,z,edges]=boothPanels[name];
 const chest=!edges,rook=name.startsWith('rook');
 // Project the sleeve after the shoulder has turned forward. The UVs
 // stay fixed to the leather through the entire walk and reach.
 const turn=name==='rookRight'?[.25969,0,-.08828,.96165]:
   name==='rookLeft'?[.26507,0,.07474,.96133]:null;
 const posed=turn?new DeckJointSkin(m).pose(turn):m;
 const panel=m.panelUV=new Float32Array(m.p.length);
 const eye=V.unit([-x[2],-y[2],-z[2]]);
 const ease=n=>smoothStep(clamp(n,0,1));
 for(let i=0,j=0;i<m.p.length;i+=3,j+=2){
  const a=posed.p[i],b=posed.p[i+1],c=posed.p[i+2];
  const depth=1+x[2]*a+y[2]*b+z[2]*c;
  let u=836+(origin[0]+x[0]*a+y[0]*b+z[0]*c)/depth;
  let v=470.5+(origin[1]+x[1]*a+y[1]*b+z[1]*c)/depth;
  let mask=ease((posed.n[i]*eye[0]+posed.n[i+1]*eye[1]+posed.n[i+2]*eye[2]+.08)/.54);
  if(chest&&m.e[i/3]===-14){
   // Sample the exposed throat independently of the two turned edges.
   // Keep the entire patch on bare skin, clear of the two jacket
   // openings. A larger cut on Kade's right picked up a lapel seam.
   if(rook){
     const height=clamp((1.390-b)/.151,0,1);
     const spread=1-.58*ease((height-.24)/.66);
     u=492-1020*(a-.017)*spread+4*height;
     // The beard casts a shallow crescent above the larynx.
     v=401+143*height+10*Math.tanh((u-496)/27);
   }else{
     const height=clamp((1.408-b)/.046,0,1);
     u=1269-663*a+3*height;
     v=417+46*height+9*Math.tanh((u-1261)/16);
   }
   panel[i]=u/1672;
   panel[i+1]=v/941;
   panel[i+2]=boothJawLight(rook?boothRestJaw.rook:boothRestJaw.kade,a,b,c);
   continue;
  }
  if(chest){
   // Two lapels with the undershirt between them. No sampling through
   // the throat or through the other arm across the chest.
   if(rook){
    if(m.e[i/3]===-4.25){
     const drop=clamp((1.365-b)/.18,0,1);
     // Keep the sampling islands on either side of the open V.
     const chest=clamp((1.35-b)/.143,0,1);
     const open=clamp((b-1.239)/.183,0,1);
     const seam=.0006+.060*Math.sin(1.68*open),offset=a-(.012+.003*open);
     const width=clamp((Math.abs(offset)-seam)/.044,0,1);
     panel[i]=(offset>=0?426+45*chest-18*width:546-40*chest+11*width)/1672;
     panel[i+1]=(466+drop*146)/941;
     panel[i+2]=.95;
     continue;
    }
    if(m.e[i/3]===-4){
     // A separate cutting pattern for the turned wings. Stay inside
     // the illustrated leather around the neck, away from skin and hair.
     const left=a>0,across=ease((Math.abs(a)-.075)/(left?.118:.087));
     // The upper edge turns behind the neck. Include depth so its
     // texels continue around the bend as the panel flattens out.
     const drop=clamp((1.436-b+.33*c)/.152,0,1);
     u=left?371-77*across:626+54*across;
     v=(left?357:366)+drop*113-13*across;
     mask=1;
     panel[i]=u/1672;panel[i+1]=v/941;panel[i+2]=mask;
     continue;
    }
    // Keep the open centre clear of another printed collar.
    if(Math.abs(a)<.072&&c>0){
     u=484-760*a;v=604+29*Math.tanh((1.19-b)*15);
     mask*=ease((b-1.08)/.06)*ease((.075-Math.abs(a))/.02);
     panel[i]=u/1672;panel[i+1]=v/941;panel[i+2]=m.uv?.[j]>=0?mask:0;
     continue;
    }
    v-=22;
    const left=u<478,center=left?350:616,span=left?51:34;
    mask*=ease((v-(left?342:402))/61)*ease((633-v)/42);
    mask*=ease((span+34-Math.abs(u-center))/43);
    u=center+span*Math.tanh((u-center)/span);
   }else{
    if(m.e[i/3]===-4){
     // The leather turns back from the ear. Map the dark facing
     // separately from the chest to keep the throat and window out.
     const far=a>0,depth=clamp((c+.055)/.148,0,1);
     const drop=clamp((1.453-b)/.094,0,1);
     u=far?1126+13*depth+9*drop:1331+31*depth-4*drop;
     v=far?368+13*depth+26*drop:396+20*depth+30*drop;
     panel[i]=u/1672;panel[i+1]=v/941;panel[i+2]=1;
     continue;
    }
    // Cut the two chest panels from fabric on either side of the
    // zipper. The hardware is modelled, including the gap at the top.
    mask*=ease((v-416)/57)*ease((638-v)/41);
    mask*=ease((165-Math.abs(u-1267))/42);
    const left=a>0,mid=left?1217:1340;
    u=mid+(left?29:22)*Math.tanh(((left?1212:1324)-u)/37);
    v=560+47*Math.tanh((v-551)/57);
   }
  }else{
   const lo=edges[0][0],hi=edges.at(-1)[0];
   if(name==='rookRight')u-=25*ease((v-360)/140);
   if(name==='rookRoll')u-=48;
   if(name==='rookCuff'||name==='rookLeft')u-=26*ease((v-360)/140);
   if(name==='kadeRightCuff')u-=53;
   if(name==='kadeRight')u-=33;
   if(name==='kadeLeft')u-=10;
   const plate=name.startsWith('plate');
   if(plate){
     // Bind both shoulder caps in their actual, differently rotated
     // arm frames. Roll the glaze over the edge before fading to lining.
     const left=name==='plateLeft';
     v=left?411+(v-414)*.75:433+(v-433)*.88;
     u=left?1451+(u-1458)*.81:1054+(u-1054)*.98;
     mask=ease((m.n[i]*eye[0]+m.n[i+1]*eye[1]+m.n[i+2]*eye[2]+.24)/.39);
   }
   mask*=plate?ease((v-lo+24)/30)*ease((hi+24-v)/30):ease((v-lo+21)/46)*ease((hi+21-v)/46);
   v=clamp(v,lo,hi);
   let k=1;while(edges[k][0]<v)k++;
   const l=edges[k-1],r=edges[k],t=(v-l[0])/(r[0]-l[0]);
   const start=l[1]+(r[1]-l[1])*t,end=l[2]+(r[2]-l[2])*t;
   // Roll off the print around the sides without stretching a single
   // column of the painting across the side of the sleeve.
   const center=(start+end)*.5,half=(end-start)*.5;
   if(turn){
     // Roll the inner edge around the armhole. A continuous slope
     // across the front keeps the grain from smearing into stripes.
     const across=(u-center)/Math.max(half,36);
     mask*=ease((half+34-Math.abs(u-center))/42);
     u=center+half*across/Math.pow(1+across**6,1/6);
   }else{
     mask*=plate?ease((half+65-Math.abs(u-center))/64):ease((half+34-Math.abs(u-center))/42);
     const across=(u-center)/half;
     // Fold the edge of the glaze back across a strip of intact
     // enamel. Clamping here dragged one scratch all around the rim.
     if(plate){
       const edge=Math.abs(across);
       u=center+Math.sign(across)*half*(edge<=.92?edge:.92-.65*Math.min(1.4,edge-.92));
     }else u=center+half*Math.tanh(across);
   }
  }
  panel[i]=u/1672;panel[i+1]=v/941;panel[i+2]=m.uv?.[j]>=0?mask:0;
 }
 return m;
}

// One continuous strap follows the chest, rolls over the shoulder and
// disappears into the back yoke. The web, edge binding and slider bars
// are attached before dressBoothModel applies the wearer's measurements.
// Surface codes -5 and -6 keep the fittings out of the jacket print.
function boothHarness(m,side,breast,quad,tube){
 const width=.016;
 const centre=h=>(side>0?.095:.110)+.009*(1-smoothStep(clamp((h-1.174)/.111,0,1)))+(side>0?.013:-.009)*smoothStep(clamp((h-1.285)/.090,0,1));
 function at(h,u,lift){
   const x=side*(centre(h)+u);
   if(h<=1.335)return breast(x,h,lift+.006*smoothStep(clamp((h-1.23)/.105,0,1)));
   const start=breast(x,1.335,.006);
   const turn=clamp((h-1.335)/.200,0,1)*Math.PI;
   const height=.058-.44*u;
   // The shoulder slopes away from the neck. Taper into the coat
   // at the rear attachment instead of leaving a free end behind it.
   const roll=Math.sin(turn),back=Math.cos(turn);
   return [x,1.335+(height+lift)*roll-.015*(1-back)**3,
     (start[2]+lift)*back+.020*(1-back)**2];
 }
 const cloth=-5,metal=-6;
 function web(h,u){
   const crown=.0022*(1-(u/width)**2);
   return at(h,u,.009+crown);
 }
 const edge='#473d36',face='#524e4d',binding='#282426';
 const levels=[1.021,1.113,1.185,1.234,1.283,1.335,1.535];
 for(let k=1;k<levels.length;k++){
   const a=levels[k-1],b=levels[k],count=Math.ceil((b-a)/.008);
   for(let j=0;j<count;j++){
     const l=a+(b-a)*j/count,r=a+(b-a)*(j+1)/count;
     for(let i=-2;i<2;i++){
       const u=width*i/2,v=u+width/2;
       const inside=at(l,u,-.010);
       quad(m,web(l,u),web(l,v),web(r,v),web(r,u),face,cloth,inside);
     }
     for(const s of [-1,1]){
       const u=width*s,lo=web(l,u),hi=web(r,u);
       quad(m,lo,hi,at(r,u,-.002),at(l,u,-.002),binding,cloth,web(l,0));
       tube(m,lo,hi,.0014,.0014,edge,5,cloth);
       if(l>1.16){
         const stitch=t=>at(t,u*.78,.0102);
         tube(m,stitch(l),stitch(l+.63*(r-l)),.00058,.00058,'#846d51',4,cloth);
       }
     }
   }
 }
 // Low, rolled adjustment frames. Each rung follows the convex breast
 // rather than bridging through the centre of the webbing.
 for(const h of [1.261,1.314,1.360]){
   const half=h===1.314?.006:.012;
   for(const s of [-1,1]){
     const u=s*(width+.0016);
     for(let i=-2;i<2;i++){
       const point=j=>at(h+half*j/2,u,.014);
       tube(m,point(i),point(i+1),.0022,.0022,'#625143',8,metal);
     }
   }
   for(const dh of [-half,half]){
     const join=i=>at(h+dh,i*(width+.0016)/2,.014);
     for(let i=-2;i<2;i++)tube(m,join(i),join(i+1),.0026,.0026,dh<0?'#948067':'#463b36',9,metal);
   }
   // A folded end passes through the upper slot and covers the
   // middle of the bar. Leave a sliver of metal on either side.
   for(let j=0;j<4;j++){
     const tab=(s,i)=>at(h+half-.009+i*.005,s*.014,.013+.005*Math.sin(i*Math.PI/4));
     quad(m,tab(-1,j),tab(1,j),tab(1,j+1),tab(-1,j+1),'#423a33',cloth,web(h,0));
   }
 }
}

// The long side of each wing folds over the jacket shoulder. Its inner
// edge runs behind the neck and tucks back into the original collar stand.
function boothLapel(m,side,breast,quad,tube,standing=false){
 const along=(x,y,z)=>[side*x,y,z];
 const inner=along(.079,1.329,.127),tip=along(side>0?.189:.157,1.375,.087);
 // Rook turns over his left clavicle. Fold that wing back
 // towards the shoulder to keep the seam below the moving jaw.
 const nape=side<0?along(.116,1.428,-.070):along(.094,1.437,-.014);
 const roll=side<0?along(.122,1.389,.034):along(.071,1.413,.044);
 const point=(u,v)=>{
   if(standing){
     // The open side is supported by the shirt facing. Both ends of the
     // collar turn down onto the actual chest instead of hanging over it.
     const x=.067+.078*u,y=1.291+.031*u;
     const seam=breast(side*x,y,.004);
     const lip=along(.065+.036*u,1.409-.043*u,.058-.116*u);
     const p=V.mix(seam,lip,v);
     const bow=Math.sin(Math.PI*v);
     p[0]+=side*.008*bow;
     p[2]+=(.016+.012*u)*bow;
     return p;
   }
   const p=V.mix(V.mix(inner,tip,u),V.mix(roll,nape,u),v);
   const fold=Math.sin(v*Math.PI),round=Math.sin(u*Math.PI);
   p[0]+=side*(.009*fold-.004*round);
   p[1]+=(side<0?.011:.014)*round*v-.005*round*(1-v);
   p[2]+=.022*fold+.008*round;
   return p;
 };
 const start=m.e.length,colour='#563425',edge='#291b17';
 const inside=along(.058,1.298,-.017);
 for(let i=0;i<16;i++)for(let j=0;j<12;j++){
   const a=i/16,b=(i+1)/16,c=j/12,d=(j+1)/12;
   const panel=[point(a,c),point(b,c),point(b,d),point(a,d)];
   const lining=panel.map(p=>V.add(p,[0,-.004,-.005]));
   quad(m,...panel,colour,-4,inside);
   quad(m,...lining,edge,-5,[0,1.55,.3]);
   for(const k of [0,1,2,3]){
     if(![!j,i===15,j===11,!i][k])continue;
     const l=(k+1)%4;
     quad(m,panel[k],panel[l],lining[l],lining[k],edge,-5,point(.5,.5));
   }
 }
 for(let i=start;i<m.e.length;i++){
   if(m.e[i]!==-4)continue;
   // The amber trim runs along the long axis on the old workwear atlas.
   const x=m.p[i*3],y=m.p[i*3+1];
   const uv=atlasQuarter(0,.48+x*1.62,.117+(1.45-y)*1.33);
   m.uv[2*i]=uv[0];m.uv[2*i+1]=uv[1];
 }
 for(const line of [(t,h)=>point(t,h),(t,h)=>point(1-h,t)]){
   for(let i=0;i<19;i++){
     const a=i/19,b=(i+1)/19;
     tube(m,line(a,0),line(b,0),.0021,.0021,'#39261f',7,-5);
     const stitch=t=>V.add(line(t,.056),[0,.0007,.0006]);
     tube(m,stitch(a),stitch(a+.034),.00061,.00061,'#b68453',5,-5);
   }
 }
 if(standing)return;
 // The open zip tape is sewn down on the other side of the notch.
 const zip=(t,off)=>{
   const spread=smoothStep(clamp((t-.67)/.33,0,1));
   const turn=side>0?.026*spread:.003*spread;
   return breast(side*(.064+.013*Math.sin(3.6*t)+turn+off),1.154+.171*t,.013);
 };
 for(let j=0;j<34;j++){
   const a=j/34,b=(j+1)/34;
   quad(m,zip(a,-.008),zip(a,.008),zip(b,.008),zip(b,-.008),edge,-5,inside);
   const tooth=u=>V.add(zip(a,u),[0,0,.002]);
   tube(m,tooth(-.005),tooth(-.002),.0011,.0011,'#897054',6,-6);
   tube(m,zip(a,.008),zip(b,.008),.0015,.0015,colour,6,-5);
 }
}

// Shallow paired ridges run from the collarbones up toward the
// ears. Round out the larynx, then recede under the mandible.
function boothThroat(x,y,width){
 const h=smoothStep(clamp((y-1.307)/.105,0,1));
 const tendon=(Math.abs(x)-width*(.22+.74*h))/.010;
 const hollow=Math.exp(-((x/.014)**2));
 return .0038*Math.exp(-tendon*tendon)+.003*hollow*Math.exp(-(((y-1.355)/.016)**2))-.002*hollow*(1-h);
}

// The black facing behind the open zip is part of the garment. Both
// tapes, teeth and the pull follow the same curved front as the harness.
function boothZip(m,breast,quad,tube){
 const split=y=>smoothStep(clamp((y-1.28)/.107,0,1));
 const radius=y=>.002+.062*split(y);
 const at=(y,x,z)=>breast(x,y,z);
 const inside=[0,1.23,0];
 for(const side of [-1,1]){
   const tape=(y,w,h)=>at(y,side*(radius(y)+w),h);
   const facing=(y,n)=>at(y,side*radius(y)*n/4,.010+.002*Math.cos(n*Math.PI/2));
   // A rounded throat rolls back under the jaw. Stagger the ends of
   // the strips so no horizontal cut is visible as Kade looks down.
   const neck=(row,n)=>{
     // Her base layer crosses high on the sternum and falls toward
     // the far clavicle. Both halves share the same offset centreline.
     const t=(row-1.328)/.090;
     const open=smoothStep(clamp((t+.035)/.82,0,1));
     const y=1.362+.056*t+side*(n/4)*.009*Math.sin(Math.PI*t);
     const x=-.017*(1-open)+side*n*(.011+.0028*smoothStep(clamp((y-1.372)/.031,0,1)))*open;
     const base=at(Math.min(y,1.379),x,.018+.003*(1-n/4));
     const rise=smoothStep(clamp((y-1.379)/.043,0,1));
     const turn=(n/4)**2;
     const muscle=boothThroat(x,y,.045);
     return [x,y+rise*.009*(1-n/4),base[2]+open*(muscle-.002*turn)-(.040+.018*turn)*rise];
   };
   for(let i=0;i<72;i++){
     const a=1.018+i*.005,b=a+.005;
     if(a>=1.278)for(let j=0;j<4;j++){
       quad(m,facing(a,j),facing(a,j+1),facing(b,j+1),facing(b,j),'#151824',-5,inside);
       // The edge of the undershirt curves down to the hollow at
       // the throat. Carry a narrower skin patch up beneath the chin.
       if(a>=1.328){
         const panel=h=>{
           for(let k=0;k<4;k++){
             const u=j+k/4;
             quad(m,neck(h,u),neck(h,u+.25),neck(h+.005,u+.25),neck(h+.005,u),'#8f5941',-14,inside);
           }
           if(j===3&&h<1.398){
             // Fold the edge of the lining up to the neckline.
             const edge=(row,w=0)=>{
               const flare=smoothStep(clamp((row-1.328)/.049,0,1));
               return V.add(neck(row,4),[side*(.001+flare*w),-(1-flare)*w,.001-.3*w]);
             };
             const end=h+.005;
             quad(m,edge(h),edge(end),edge(end,.009),edge(h,.009),'#23232d',-5,inside);
             tube(m,edge(h),edge(end),.0017,.0017,'#292835',8,-5);
             tube(m,edge(h,.006),edge(h+.003,.006),.0005,.0005,'#706660',5,-5);
           }
         };
         panel(a);
         if(i===71)for(let k=0;k<8;k++)panel(b+k*.005);
       }
     }
     quad(m,tape(a,0,.011),tape(b,0,.011),tape(b,.008,.009),tape(a,.008,.009),'#27212a',-5,inside);
     tube(m,tape(a,0,.012),tape(a,.0045,.012),.0013,.0013,'#84735b',6,-6);
     tube(m,tape(a,.008,.009),tape(b,.008,.009),.0011,.0011,'#342d2d',5,-5);
   }
 }
 const top=at(1.279,0,.018),eye=at(1.269,0,.021);
 tube(m,top,eye,.0058,.004,'#725943',10,-6);
 for(const side of [-1,1]){
   const corner=at(1.248,.004*side,.022);
   tube(m,eye,corner,.0016,.0016,'#655746',7,-6);
   tube(m,corner,at(1.248,0,.022),.0017,.0017,'#88755d',7,-6);
 }
}

const boothBuilds={
 rook:{base:'male',shoulders:1.055,ribs:1.06,waist:1.02,hips:.99,biceps:1.10,calves:1.02,coat:19},
 kade:{base:'female',shoulders:1.02,ribs:1.015,waist:1.01,hips:.984,biceps:1.025,calves:1.04,coat:23}
};
function crewSection(table,row,a){
 row=clamp(row,0,table.length-1);
 const j=Math.floor(row),n=table[0].length,k=(a/(2*Math.PI)%1+1)%1*n;
 const i=Math.floor(k),f=k-i;
 const sample=r=>table[r][i]*(1-f)+table[r][(i+1)%n]*f;
 return sample(j)*(1-row+j)+sample(Math.min(j+1,table.length-1))*(row-j);
}

// A padded yoke rises from the back of Rook's jacket to the sleeve.
// Raise the outer fabric without pulling the V or throat into the jaw.
function boothYoke(mesh){
 const ease=x=>smoothStep(clamp(x,0,1));
 function lift(x,y,z){
   const edge=ease((Math.abs(x)-.073)/.081);
   const shoulder=ease((y-1.175)/.175);
   const lapel=ease((z-.052)/.078);
   return .028*edge*shoulder*(1-.84*lapel)*(1-ease((y-1.312)/.096));
 }
 for(let i=0;i<mesh.p.length;i+=3){
   const x=mesh.p[i],y=mesh.p[i+1],z=mesh.p[i+2],h=.0005;
   const dy=lift(x,y,z);
   if(!dy)continue;
   mesh.p[i+1]+=dy;
   const slope=(u,v,w)=>(lift(x+u,y+v,z+w)-lift(x-u,y-v,z-w))/(2*h);
   const ny=mesh.n[i+1]/(1+slope(0,h,0));
   const normal=V.unit([mesh.n[i]-ny*slope(h,0,0),ny,mesh.n[i+2]-ny*slope(0,0,h)]);
   for(let k=0;k<3;k++)mesh.n[i+k]=normal[k];
 }
}

// Sample the same deformation field for the cloth, seams, fasteners
// and harness. The bones keep their lengths and their pivot positions.
function dressBoothModel(mesh,role,part,side=1){
 if(!role||part==='boot')return mesh;
 const fit=boothBuilds[role],body=crewBodies[fit.base];
 const torso=part==='torso',hip=part==='pelvis',arm=part==='sleeve'||part==='forearm';
 const table=body[hip?'torso':part],length=arm?(part==='sleeve'?.295:.241):.405;
 const ramp=(a,b,x)=>smoothStep(clamp((x-a)/(b-a),0,1));
 function scaleAt(y,a){
   if(hip||torso){
     const h=hip?.88+y:y;
     const row=32*(h-.88)/.439;
     const rib=ramp(1.04,1.21,h),pelvis=1-ramp(.90,1.045,h);
     const breadth=fit.waist+(fit.ribs-fit.waist)*rib+(fit.hips-fit.waist)*pelvis;
     const across=Math.abs(Math.cos(a)),front=Math.max(0,Math.sin(a));
     // In the last few sections the arm joins the chest. Stop at the
     // armhole on that side instead of following the ray into a sleeve.
     const shoulder=ramp(1.19,1.31,h)*across**4;
     const radius=crewSection(table,row,a);
     const trunk=crewSection(table,Math.min(24,row),a);
     const skin=radius+(Math.min(radius,trunk+13)-radius)*shoulder;
     const girth=skin*(breadth+(fit.shoulders-breadth)*shoulder);
     const ease=hip?8:fit.coat+5*front*rib;
     const baseWidth=hip?153:165+32*rib;
     const baseDepth=hip?98:113+(role==='kade'?25:6)*rib;
     const stock=1/Math.hypot(Math.cos(a)/baseWidth,Math.sin(a)/baseDepth);
     const blend=hip?.60*ramp(-.09,.01,y):.79*ramp(.855,.963,h)*(1-ramp(1.255,1.364,h));
     // The padded vest spans the space beneath the armholes. Carry
     // its webbing and hardware on the same surface as the shell.
     const vest=torso&&role==='kade'?ramp(1.03,1.17,h)*(1-ramp(1.25,1.34,h))
       *(.12*across+.08*front):0;
     const jacket=torso&&role==='rook'?ramp(.99,1.102,h)*(1-ramp(1.19,1.30,h))
       *(.184*across+.043*front):0;
     return 1+blend*clamp((girth+ease)/stock-1,-.15,.18)+vest+jacket;
   }
   const t=-y/length;
   const weight=ramp(.15,.30,t)*(1-ramp(.76,.92,t));
   if(!weight)return 1;
   const row=(t-.20)*20;
   const radius=crewSection(table,row,a);
   const average=crewSection(table,row,0)+crewSection(table,row,Math.PI)+
     crewSection(table,row,Math.PI/2)+crewSection(table,row,-Math.PI/2);
   const local=arm?fit.biceps:part==='shin'?fit.calves:fit.hips;
   const relief=clamp(radius/(average*.25)-1,-.28,.28);
   return 1+weight*((arm?.26:.44)*relief+.55*(local-1));
 }
 // Quantize the smooth field, not the geometry. Interpolation also
 // keeps the two sides of the wrap continuous across the back seam.
 const low=hip?-.13:torso?.8:-length,high=hip?.09:torso?1.45:.06;
 const radial=Array.from({length:64},(_,j)=>Array.from({length:64},(_,i)=>
   scaleAt(low+(high-low)*j/63,2*Math.PI*i/64)));
 const sample=(x,y,z)=>crewSection(radial,63*(y-low)/(high-low),Math.atan2(z,side*x));
 for(let i=0;i<mesh.p.length;i+=3){
   const x=mesh.p[i],y=mesh.p[i+1],z=mesh.p[i+2],s=sample(x,y,z);
   if(s===1)continue;
   mesh.p[i]=x*s;mesh.p[i+2]=z*s;
   // Apply the inverse transpose of the local radial deformation.
   const h=.001;
   const dx=(sample(x+h,y,z)-sample(x-h,y,z))/(2*h);
   const dy=(sample(x,y+h,z)-sample(x,y-h,z))/(2*h);
   const dz=(sample(x,y,z+h)-sample(x,y,z-h))/(2*h);
   const nx=mesh.n[i],ny=mesh.n[i+1],nz=mesh.n[i+2];
   const dot=(x*nx+z*nz)/Math.max(.05,s+x*dx+z*dz);
   const norm=V.unit([(nx-dot*dx)/s,ny-dot*dy,(nz-dot*dz)/s]);
   mesh.n[i]=norm[0];mesh.n[i+1]=norm[1];mesh.n[i+2]=norm[2];
 }
 if(torso&&role==='rook')boothYoke(mesh);
 return mesh;
}

// Stature is applied once by arrivalActor. All measurements here are in
// metres in the character's local frame, including the wrist targets.
const hearthFittings=Object.freeze({
 rook:Object.freeze({head:.836,upperArm:.298,forearm:1.062,coatWidth:.957,sleeve:.735,cuff:.788,legs:1.02}),
 kade:Object.freeze({head:.847,upperArm:.285,forearm:1.025,coatWidth:1.016,sleeve:.91,cuff:.945,legs:.919}),
 bartender:Object.freeze({head:.844,upperArm:.295,forearm:1.045,coatWidth:1,sleeve:.93,cuff:.97,legs:1.04})
});
function hearthRestActor(role){
 if(!Object.hasOwn(hearthFittings,role))throw Error('No neutral fitting for '+role);
 const fitting=hearthFittings[role],scale=arrivalBuilds[role].stature;
 const target=1.412-fitting.upperArm-.241*fitting.forearm+.016;
 return {role,fitting,pos:[0,0,0],yaw:0,stance:[0,0],seatLean:.022,
   look:[0,1.628*scale,1],jaw:0,boothPortrait:role!=='bartender',
   barCollar:role==='rook',upperArm:fitting.upperArm,coatWidth:fitting.coatWidth,
   grips:s=>V.mul([s*(role==='rook'?.223:.285),target,role==='rook'?.018:.052],scale),
   elbowAt:s=>V.mul([s*(role==='rook'?.218:.26),1.13,-.095],scale)};
}

// Deform a private copy of the bind mesh. UVs stay attached to the same
// vertices. Never tailor the shared production mesh or a projected frame.
const hearthCutCache=new WeakMap();
function hearthBindingUV(rook,x,y,z){
 return atlasQuarter(rook?2:1,.33+x*.77,.49+(1.37-y)*1.2-.32*z);
}
function hearthCut(mesh,role,part){
 let cuts=hearthCutCache.get(mesh);
 if(!cuts)hearthCutCache.set(mesh,cuts=new Map());
 const key=role+' '+part;
 if(cuts.has(key))return cuts.get(key);
 const fit=hearthFittings[role],kade=role==='kade',rook=role==='rook';
 const ramp=(a,b,x)=>smoothStep(clamp((x-a)/(b-a),0,1));
 const cut=(x,y,z)=>{
   if(part==='thigh'||part==='shin'){
     // Ease the calf back to the boot diameter. The knee ends of both
     // pieces have the same allowance and a little cloth over the joint.
     const thigh=part==='thigh',knee=thigh?y+.405:y;
     const ankle=thigh?1:ramp(-.34,-.19,y);
     const girth=1+(fit.legs-1)*ankle+.065*(1-ramp(0,.065,Math.abs(knee)));
     return [x*girth,y,z*girth];
   }
   if(part==='boot'){
     // Keep the sole grounded as the upper and all its laces come down.
     return [x,-.128+(y+.128)*.812,z];
   }
   if(part==='wrist'&&rook){
     // Continue the skin below the paper cuff into the heel of the
     // hand. The forearm frame meets the palm with its long axis in Z.
     const taper=ramp(-.206,-.094,y);
     return [x*(.82-.050*taper),Math.max(y,-.223),z*(.84-.078*taper)];
   }
   if(part==='head'){
     // The cheek change stops below the orbit. Recess the dental arch
     // with the lips, keeping the nose tip and the corners of the jaw.
     const lower=ramp(.002,.050,y)*(1-ramp(.099,.138,y))*ramp(.035,.091,z);
     const pad=ramp(.023,.054,Math.abs(x))*(1-ramp(.060,.087,Math.abs(x)));
     const jaw=ramp(-.010,.043,y)*(1-ramp(.062,.088,y))*ramp(.050,.107,z);
     const chin=ramp(-.005,.022,y)*(1-ramp(.036,.071,y))*ramp(.029,.083,z);
     const mouth=ramp(.024,.052,y)*(1-ramp(.080,.106,y))*ramp(.042,.099,z);
     // Restore volume between the outer brow and the temple. The
     // globe, lid edges and lashes follow the same field. Widen the
     // lower jaw at the angles without pushing the lip plane forward.
     const orbit=rook?ramp(.022,.074,z)*ramp(.090,.133,y)*(1-ramp(.157,.203,y)):0;
     const side=Math.abs(x),dy=y-boothEyeHeight.rook;
     const lid=orbit*(1-ramp(.013,.024,Math.abs(side-.042)))*(1-ramp(.007,.020,Math.abs(dy)));
     const temple=rook?ramp(.050,.079,side)*ramp(-.012,.056,z)*ramp(.085,.14,y)*(1-ramp(.165,.227,y)):0;
     const angle=rook?ramp(.004,.036,y)*(1-ramp(.058,.096,y))*ramp(.002,.047,z)*ramp(.011,.052,side):0;
     return [x+Math.sign(x)*(.005*temple+.002*angle+.006*orbit*ramp(.008,.032,side)-(kade?.006:.0014)*pad*lower)+(kade?.002:.0035)*clamp(x/.023,-1,1)*chin,
       y+(kade?.002:-.005)*chin-.001*jaw-.002*angle+.24*dy*lid-(rook?.0038:0)*mouth,
       z+.008*orbit+.004*temple+(rook?.009:0)*ramp(.063,.118,z)-(kade?.004:.009)*jaw-(kade?.004:.002)*lower*pad-(kade?.004:.004)*mouth];
   }
   if(part==='hand'&&!rook){
     const heel=(1-ramp(-.008,.042,z))*ramp(-.040,-.001,z);
     const curl=Math.max(0,z-.084);
     return [x*(1+.23*heel),y*(1+.23*heel)+.007*(1-ramp(.00,.05,z))-2.3*curl*curl,z-.5*curl*curl];
   }
   if(part==='hand'){
     // The scanned palm tapers inside the wrist. Broaden the heel and
     // centre it on the forearm before letting the fingers curl inwards.
     const heel=1-ramp(-.015,.049,z);
     const curl=Math.max(0,z-.084);
     const across=x*(.81+.32*heel),depth=(y+.008*heel)*(1+.27*heel);
     return [across,depth-3.2*curl*curl,z-1.3*curl*curl];
   }
   if(part==='coat'){
     const neck=ramp(1.314,1.421,y);
     if(rook){
       const shoulder=ramp(.066,.185,Math.abs(x))*ramp(1.22,1.35,y);
       const waist=(1-ramp(.95,1.11,y));
       const chest=ramp(1.02,1.16,y)*(1-ramp(1.21,1.342,y));
       return [x*(1-.048*neck-.05*chest+.044*waist),
         y-.022*shoulder+.017*waist,
         z*(1-.08*neck)-ramp(0,.13,z)*chest*.020];
     }
     if(role==='bartender')return [x,y+neck*(.023-.018*ramp(-.045,.070,z)),z];
     const chest=ramp(1.02,1.21,y)*(1-ramp(1.215,1.345,y));
     const height=Math.max(0,y-1.364);
     return [x*(1-neck*.16),
       y-height*(.14+.28*ramp(.00,.1,x)),
       z*(1-.11*neck)-ramp(0,.13,z)*chest*.031];
   }
   const sleeve=part==='sleeve';
   const width=sleeve?fit.sleeve:fit.cuff;
   // Keep the seam under the armhole and grade the sleeve down the
   // outside of the upper arm. Wrist jewellery follows the same cut.
   const factor=1+(width-1)*(sleeve?1-ramp(.022,.105,Math.abs(x))*(1-ramp(.018,.15,-y)):ramp(-.235,-.135,y));
   if(!rook)return [x*factor,y,z*width];
   const shoulder=sleeve?ramp(-.068,.065,y):0;
   const gather=sleeve?1:1-.088*ramp(-.20,-.04,y);
   const pleat=sleeve?1:1+.032*Math.sin(145*y+14*z)+.026*Math.sin(93*y-29*x);
   return [x*width*gather*pleat,y-.025*shoulder,z*width*gather*pleat];
 };
 const m={...mesh,p:mesh.p.slice(),n:mesh.n.slice(),openCloth:part==='coat'};
 const h=.0001;
 for(let i=0;i<m.p.length;i+=3){
   const x=mesh.p[i],y=mesh.p[i+1],z=mesh.p[i+2],at=cut(x,y,z);
   const a=V.sub(cut(x+h,y,z),at),b=V.sub(cut(x,y+h,z),at),c=V.sub(cut(x,y,z+h),at);
   const n=V.unit(V.add(V.add(V.mul(V.cross(b,c),mesh.n[i]),V.mul(V.cross(c,a),mesh.n[i+1])),V.mul(V.cross(a,b),mesh.n[i+2])));
   for(let j=0;j<3;j++){m.p[i+j]=at[j];m.n[i+j]=n[j]}
 }
 if(part==='coat'&&mesh.panelUV&&mesh.e.includes(-14)){
   m.e=m.e.slice();m.uv=m.uv.slice();m.panelUV=m.panelUV.slice();
   // Use an unbroken textile insert in place of the seated skin patch.
   for(let j=0;j<m.e.length;j++)if(m.e[j]===-14){
     const uv=hearthBindingUV(rook,m.p[3*j],m.p[3*j+1],m.p[3*j+2]);
     m.e[j]=-1;m.panelUV[3*j+2]=0;
     m.uv[2*j]=uv[0];m.uv[2*j+1]=uv[1];
   }
 }
 if(part==='hand'&&role==='bartender'){
   m.uv=m.uv.slice();
   for(let i=0;i<m.e.length;i++){
     const uv=atlasQuarter(1,.493+.73*m.p[i*3],.714+.48*m.p[i*3+2]-.32*m.p[i*3+1]);
     m.uv[2*i]=uv[0];m.uv[2*i+1]=uv[1];
   }
 }
 cuts.set(key,m);
 return m;
}
