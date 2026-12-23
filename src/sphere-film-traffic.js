'use strict';

// M13_Hypergate_Scene, revision fccdd7c. These motion events specify POSITION
// only. The hull spins independently of the path's control orientations.
const filmTrafficPaths={
 '1':[[7.295164,-7.656593,18.995333],[9221.21582,940.112427,-8977.366211]],
 '2':[[-13.506458,-19.396461,-20.86418],[8594.472656,754.100525,-9414.62207]],
 '3':[[47.566982,16.641666,21.460083],[10023.473633,564.865845,-7952.621582]],
 '4':[[-7.13185,20.929943,-50.696342],[9705.625977,869.164551,-8607.763672]],
 '5':[[3.262619,21.028801,15.553079],[8788.414063,1408.323975,-10799.588867]],
 '6':[[33.501915,-10.477418,45.692966],[9013.966797,1208.308594,-10390.958008]],
 'far1':[[441.820129,32.175411,21.722342],[9013.966797,1208.308594,-10390.958008]],
 'far2':[[112.536041,32.174171,-396.113007],[9587.039063,414.819122,-8350.145508]],
 'far3':[[281.968384,141.005203,-139.987625],[9195.857422,961.332397,-9761.013672]],
 'far4':[[281.969696,-170.9832,-139.987808],[8856.310547,1253.050415,-10343.880859]],
 'special':[[-11.908373,7.779198,-7.433343],[1971.466309,131.951202,-731.061951],[3521.177002,350.952209,-1893.115356]],
 'battleship':[[-243.494034,-239.237854,75.706406],[9946.549805,1380.64624,-10373.195313]],
};
const filmTrafficPathAxes=[[-0.895967,0.312734,0.315342],[0.215325,0.926888,-0.30743],[-0.388431,-0.207546,-0.897801]];
const filmTrafficBodies={
 fighter:[[-0.81687,1e-06,-0.576822],[0.216525,0.926873,-0.306631],[0.534641,-0.375374,-0.757135]],
 far:[[0.836366,0.493206,-0.239249],[-0.175647,0.654557,0.735325],[0.519269,-0.572978,0.634079]],
 battleship:[[0.769914,0.634513,0.068017],[-0.481146,0.647204,-0.591292],[-0.419203,0.422518,0.803584]],
 special:[[0.220112,0.899874,-0.376534],[-0.101191,-0.362855,-0.926335],[-0.970212,0.242,0.01119]],
};
const filmTrafficRollCurves={
 fighter:[[0,0,0,0.88],[1,1,0.866667,0]],
 far:[[0,0,0,0.941176],[1,1,1,0]],
 battleship:[[0,0,0,0],[0.692308,0.285256,0.875,0],[1,0.288462,-0.117647,0]],
};
// Start, duration, last visible cue, path, local path offset, curve, and spin
// [start, duration, period, signed axis, angle in degrees].
const filmTrafficTracks={
 fighter5:{start:38.562,duration:8,end:48.562,path:'3',offset:[0,0,0],curve:[[0,0,0,0.166667],[1,0.471154,1.545455,0]],spin:[38.375,8.998,1.799,1,360]},
 far3:{start:39.625,duration:8,end:49.625,path:'far2',offset:[0,0,0],curve:[[0,0,0,0.181818],[1,0.471154,1.545455,0]],spin:[39.625,8,1,2,360]},
 fighter7:{start:42.992,duration:8,end:50.992,path:'4',offset:[0,0,0],curve:[[0,0,0,0.166667],[1,0.471154,1.545455,0]],spin:[39.27,9.937,1,2,360]},
 battleship:{start:43.5,duration:9.937,end:60.125,path:'battleship',offset:[0,0,0],curve:[[0,0,0,1.125],[0.214744,0.108974,-0.0625,-0.034483],[0.336538,0.092949,-0.058824,0.052632],[1,1,1.333333,0]],spin:[46.062,14.187,75,3,28800]},
 far4:{start:43.687,duration:8,end:51.687,path:'far2',offset:[0,-200,0],curve:[[0,0,0,0.217391],[1,0.471154,1.545455,0]],spin:[43.687,8,0.5,3,360]},
 fighter6:{start:44.061,duration:8,end:52.061,path:'3',offset:[0,-35,0],curve:[[0,0,0,0.217391],[1,0.471154,1.545455,0]],spin:[43.937,8.998,1.2,1,360]},
 fighter8:{start:44.867,duration:8,end:52.867,path:'4',offset:[0,-23,0],curve:[[0,0,0,0.181818],[1,0.471154,1.545455,0]],spin:[43.145,9.937,2,3,360]},
 far6:{start:45.277,duration:8,end:53.277,path:'far3',offset:[300,100,0],curve:[[0,0,0,0.142857],[1,0.448718,1.545455,0]],spin:[45.277,8,2,3,360]},
 fighter1:{start:46.09,duration:8,end:54.09,path:'1',offset:[0,0,0],curve:[[0,0,0,0.115385],[1,0.471154,1.545455,0]],spin:[45.312,8.81,1,1,360]},
 fighter2:{start:46.625,duration:8,end:54.625,path:'1',offset:[0,-30,0],curve:[[0,0,0,0.263158],[1,0.471154,1.545455,0]],spin:[44.75,10.187,1,2,360]},
 far5:{start:46.687,duration:8,end:54.687,path:'far3',offset:[0,0,0],curve:[[0,0,0,0.136364],[1,0.471154,1.545455,0]],spin:[46.687,8,1,2,360]},
 fighter3:{start:47.687,duration:8,end:55.687,path:'2',offset:[0,0,0],curve:[[0,0,0,0.263158],[0.496795,0.307692,2.222222,10.25],[0.512821,1,0,0],[1,1,0,0]],spin:[46,9.687,1,2,360]},
 fighter4:{start:48.25,duration:8,end:56.25,path:'2',offset:[0,32,0],curve:[[0,0,0,0.2],[1,0.471154,1.545455,0]],spin:[46.5,9.937,1.5,1,360]},
 special:{start:48.687,duration:8,end:86.5,path:'special',offset:[0,0,0],curve:[[0,0,0,0.1],[0.592949,0.208333,0.764706,0],[0.698718,1,0,0],[1,1,0,0]],spin:[48.625,8.937,-1,2,360]},
 specialBurst:{start:48.687,duration:8,end:56.687,path:'special',offset:[0,0,0],curve:[[0,0,0,0.153846],[1,0.471154,1.545455,0]],spin:null},
 far7:{start:48.715,duration:8,end:56.715,path:'far4',offset:[0,0,0],curve:[[0,0,0,0.130435],[1,0.471154,1.545455,0]],spin:[48.715,8,1.299,1,360]},
 far2:{start:48.75,duration:8,end:56.75,path:'far1',offset:[0,-150,0],curve:[[0,0,0,0.129032],[1,0.471154,1.545455,0]],spin:[48.75,8,0.75,1,360]},
 fighter11:{start:49.187,duration:8,end:57.187,path:'6',offset:[0,0,0],curve:[[0,0,0,0.125],[1,0.471154,1.545455,0]],spin:[49.027,8.998,0.6,1,360]},
 far8:{start:49.5,duration:8,end:57.5,path:'far4',offset:[-165,0,0],curve:[[0,0,0,0.181818],[1,0.471154,1.545455,0]],spin:[49.5,8,2,-2,360]},
 fighter12:{start:50.437,duration:8,end:58.437,path:'6',offset:[0,40,0],curve:[[0,0,0,0.12],[1,0.471154,1.545455,0]],spin:[50.277,8.998,1.299,1,360]},
 far1:{start:51.415,duration:8,end:59.415,path:'far1',offset:[0,0,0],curve:[[0,0,0,0.1],[1,0.471154,1.545455,0]],spin:[51.415,8,1,2,360]},
 fighter9:{start:51.43,duration:8,end:59.43,path:'5',offset:[0,-35,0],curve:[[0,0,0,0.2],[1,0.471154,1.545455,0]],spin:[51.27,8.998,1.399,2,360]},
 fighter10:{start:54.027,duration:8,end:62.027,path:'5',offset:[0,0,0],curve:[[0,0,0,0.263158],[1,0.471154,1.545455,0]],spin:[53.875,8.998,1.399,1,360]},
};
// Source attachment offsets and orientations for all three positions of the debris cluster.
const filmTrafficDebrisAnchors=[
 {pos:[-12832.86,-4889.59,9030.224],axes:[[-0.09198,-0.017342,0.99561],[0.108699,0.993698,0.027351],[-0.98981,0.110737,-0.089516]]},
 {pos:[-12856.35,-5067.596,9506.495],axes:[[-0.181352,0.012253,0.983342],[0.118492,0.99291,0.00948],[-0.976254,0.118237,-0.181518]]},
 {pos:[-12794.45,-5067.596,9146.332],axes:[[-0.093427,0.001643,0.995625],[0.118492,0.99291,0.009481],[-0.98855,0.118859,-0.092959]]},
];
// Each fragment's size class, local offset and yaw relative to its marker.
const filmTrafficDebris=[
 [30,[-467.9668,-166.9014,-11.31918],0],
 [30,[-579.1967,-16.47803,224.5426],0],
 [30,[-235.0994,-141.6494,-27.43872],-4.278073],
 [60,[-1256.557,-141.6494,418.1032],0],
 [60,[-368.904,-90.1958,-119.3768],1.449733],
 [60,[-305.9462,-115.7173,20.13281],-4.614718],
 [60,[-426.4288,-179.7813,241.167],0],
 [60,[-1587.336,-34.97949,-168.2771],-0.694948],
 [60,[-1749.986,-75.69385,-307.8723],0],
 [60,[-1785.878,-169.6533,17.18744],-0.477502],
 [60,[-269.6835,-144.4141,-131.6057],0.946912],
 [60,[-1290.705,-144.4141,753.7238],-3.461121],
 [60,[-1979.697,-51.69141,662.0607],-1.728585],
 [60,[-1182.838,-51.69141,-505.4896],0],
 [60,[-689.354,-86.95801,-274.3325],-4.361622],
 [60,[-592.4794,-172.688,92.80133],0],
 [60,[-665.1832,-86.95801,399.4168],1.064754],
 [60,[-1453.235,-86.95801,-417.8075],-0.154048],
 [60,[-286.0053,13.73145,-4.766417],-3.418375],
 [60,[-1097.542,18.7373,-220.6626],-4.425085],
 [60,[-1113.018,-60.95215,191.2786],-4.551293],
 [30,[-1596.847,-141.6494,182.6082],0],
 [30,[-1313.193,-141.6494,165.6015],0],
 [30,[-622.8269,12.15869,-193.1408],-2.189325],
 [30,[-1251.613,-114.8408,-119.9671],-3.189828],
 [30,[-1663.648,-36.20411,-424.9401],0.383153],
 [30,[-1401.619,-141.6494,-40.31871],0],
 [30,[-1080.645,-141.6494,-116.3602],0],
 [30,[-727.5952,-173.5014,20.14035],0],
 [10,[-1031.211,-141.6494,-229.8683],0],
 [10,[-810.2518,-141.6494,-166.5143],0],
 [10,[-308.0044,-45.66992,-60.59917],-3.83469],
 [60,[-1337.973,-141.6494,-166.8962],0],
 [60,[-1458.415,-123.5757,93.70656],-1.824028],
 [60,[-953.3887,-123.5757,1320.344],0],
 [60,[-1703.781,-322.7212,237.114],-1.69621],
 [60,[-513.3351,-110.3472,-78.30107],0],
 [60,[-740.3073,-126.042,286.1669],0],
 [60,[-996.4505,-31.28516,64.87365],0],
 [60,[-916.1568,-141.6494,-13.48874],0],
 [60,[-993.4313,-144.4141,-159.7614],0.946912],
 [60,[-1298.327,-141.6494,16.12116],0],
 [10,[-468.1557,-141.6494,-163.2623],0],
 [10,[-832.2224,-141.6494,105.6404],0],
 [10,[-330.1678,-141.6494,-59.97477],0],
 [10,[-1099.144,-141.6494,-234.1286],0],
 [10,[-1297.401,-141.6494,-97.70081],0],
 [10,[-1150.682,-141.6494,40.12209],-4.487816],
 [10,[-1789.218,-141.6494,-401.4731],0],
 [10,[-1944.02,-141.6494,-431.8786],0],
 [10,[-1522.75,-141.6494,-196.5614],-2.66622],
 [10,[-361.6344,-141.6494,-122.7122],0],
];

const filmTrafficBursts=[
 // Effect start, duration, actor, and whether its engine socket carries the burst.
 [48.187,3,'far4',false],[48.750,3,'fighter1',false],
 [49.375,4.434,'specialBurst',false],[50.471,4.434,'fighter4',true],
 [51.625,5,'fighter9',false],[51.937,3,'special',false],
 [53.721,4.434,'fighter9',true],[56.534,4.434,'fighter10',true]
];
// A zero-offset relative-orientation attachment takes the camera's current
// origin while retaining the path's orientation relative to the camera at bind.
function sphereTrafficFrame(time,frames){
 if(frames.has(time))return frames.get(time);
 const original=sphereFilmEntityPose('Cam_6a',36.590),now=sphereFilmEntityPose('Cam_6a',time);
 const axes=filmTrafficPathAxes.map(axis=>{
  const local=original.nativeBasis.map(row=>V.dot(row,axis));
  return worldWeaponAxis(local,now.nativeBasis);
 });
 const frame={pos:now.pos,axes};frames.set(time,frame);return frame;
}
function sphereTrafficSpin(rows,spin,time,kind){
 if(!spin||time<=spin[0])return rows;
 const [start,duration,period,signedAxis,degrees]=spin,elapsed=Math.min(duration,time-start);
 const phase=period>0?(elapsed%period)/period:elapsed/duration;
 const curve=filmTrafficRollCurves[kind]||filmTrafficRollCurves.fighter;
 const angle=Math.sign(signedAxis)*degrees*Math.PI/180*sphereFilmCurve(curve,phase);
 const axis=rows[Math.abs(signedAxis)-1],c=Math.cos(angle),s=Math.sin(angle);
 return rows.map(row=>V.add(V.mul(row,c),V.add(V.mul(V.cross(axis,row),s),V.mul(axis,V.dot(axis,row)*(1-c)))));
}
function sphereFilmTrafficPose(key,time,s=null,frames=new Map()){
 const track=filmTrafficTracks[key];
 if(!track||time>=track.end)return null;
 if(time<track.start){
  if(key!=='battleship'||time<42.625)return null;
  const [x,y,z]=filmTrafficBodies.battleship;
  return {key,kind:key,role:null,pos:[0,-5768.727,0],basis:[V.mul(x,-1),y,V.mul(z,-1)]};
 }
 const age=Math.min(track.duration,time-track.start),frame=sphereTrafficFrame(track.start+age,frames);
 const u=sphereFilmCurve(track.curve,age/track.duration);
 const local=V.add(sphereFilmPathPoint(filmTrafficPaths[track.path],u),track.offset);
 const pos=mountToWorld(local,frame.pos,frame.axes,1);
 const kind=key.startsWith('far')?'far':key==='battleship'?'battleship':key.startsWith('special')?'special':'fighter';
 const rows=sphereTrafficSpin(filmTrafficBodies[kind],track.spin,time,kind);
 // Physical survivors are assigned in departure order. Several original props
 // coast after the eight-second crossing, by then purely as background traffic.
 const crossing=kind==='fighter'?s?.innerFlight?.transferShips?.[cityFighterStarts.indexOf(track.start)]:null;
 const role=crossing&&time<(crossing.start??track.start)+track.duration?crossing.role:null;
 return {key,kind,role:role||null,pos,basis:[V.mul(rows[0],-1),rows[1],V.mul(rows[2],-1)]};
}

// The fluted housing runs forward from the exit plane into the spine.
// Its luminous throat is recessed behind the rim, never ahead of the jet.
function sphereFilmNozzle(body,origin,r,length,sides){
 const dark=[.18,.16,.31],enamel=[.46,.43,.69],band=[.68,.62,.89],hot=[.71,.87,1];
 sphereFilmTurnedPart(body,origin,[0,0,1],[
  [.4*r,0],[.36*r,.51*r,hot,1.15],[.36*r,.8*r,band,.83],
  [.07*r,.91*r,dark,.3],[0,r,hot,.7],[0,1.16*r,band,.29],
  [.14*r,1.31*r,enamel,.11],[.28*r,1.32*r,dark,.1],
  [.33*r,1.16*r,band,.22],[.56*r,1.18*r,enamel,.18],
  [.62*r,1.39*r,band,.28],[.86*r,1.42*r,enamel,.16],
  [.92*r,1.31*r,dark,.1],[length,1.04*r,enamel,.17],[length,0,dark,.08]
 ],sides);
 const [x,y,z]=origin;
 body.exhaust.push({x,y,z,r});
}

// The original 1.254 km body has a long stern, a tapered forward lobe and
// three swept claws around its waist. The film uses a separately sculpted mesh.
function sphereFilmBattleship(){
 const body={p:[],n:[],c:[],e:[],exhaust:[]};
 function loft(profile,bearing,sides,claw){
  const rings=profile.map(([z,r,w,h])=>Array.from({length:sides},(_,i)=>{
   const a=2*Math.PI*i/sides,across=w*Math.cos(a),out=r+h*Math.sin(a);
   const vein=Math.pow(Math.max(0,Math.cos(a*(claw?3:5)+Math.sin(z*.011))),10);
   return {p:[out*Math.cos(bearing)-across*Math.sin(bearing),out*Math.sin(bearing)+across*Math.cos(bearing),z],
    color:[.28+.22*vein,.24+.34*vein,.64+.27*vein],light:.24+.29*vein};
  }));
  for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++){
   const next=(i+1)%sides,a=rings[j-1][i],b=rings[j-1][next],c=rings[j][next],d=rings[j][i];
   for(const fan of [[a,c,b],[a,d,c]]){
    const normal=V.unit(V.cross(V.sub(fan[1].p,fan[0].p),V.sub(fan[2].p,fan[0].p)));
    for(const vertex of fan){body.p.push(...vertex.p);body.n.push(...normal);body.c.push(...vertex.color);body.e.push(vertex.light)}
   }
  }
 }
 const spindle=[[-586,18],[-553,21],[-520,13],[-475,16],[-359,36],[-277,48],[-234,45],
  [-140,76],[-58,87],[-11,84],[24,55],[75,32],[130,38],[160,49],[175,83],[264,93],[353,79],
  [447,47],[491,33],[510,18],[527,20],[547,17],[565,6],[641,.2]];
 loft(spindle.map(([z,w])=>[z,0,w,.92*w]),0,36,false);
 sphereFilmNozzle(body,[0,0,-612],18,36,36);
 const claws=[[-97,52,12,8],[-73,64,23,11],[-40,83,26,16],[0,102,20,15],[55,124,17,14],
  [100,132,12,13],[156,130,8,11],[221,123,5,7],[307,113,.3,.3]];
 for(const bearing of [Math.PI/2,Math.PI*7/6,Math.PI*11/6])loft(claws,bearing,18,true);
 return body;
}
function sphereFilmFighterSkin(){
 const mesh=shipMesh(38),c=Array.from(mesh.c,(channel,i)=>clamp(channel*[.92,.88,1.32][i%3]+[.07,.09,.15][i%3],0,1));
 // Leave gameplay geometry intact. The three live engine roots are inside
 // the recurved arms. Extend the liners to the stern so exhaust clears them.
 const body={...mesh,p:Array.from(mesh.p),n:Array.from(mesh.n),c,e:Array.from(mesh.e,value=>.22+.78*value),exhaust:[]};
 for(const {x,y,z,r} of mesh.exhaust||[]){
  const exit=contactTree(mesh).lo[2]-.5*r;
  sphereFilmNozzle(body,[x,y,exit],r,z-exit,14);
 }
 return body;
}

// Level-zero retail mesh limits expressed in the +Z-nose model frame. Scale
// the existing Meridian art once per model; preserve the source rotation pivot.
const filmTrafficBounds={
 fighter:[[-4.766341,4.773362],[-2.744246,5.518569],[-8.611913,8.611912]],
 far:[[-4.766341,4.773362],[-2.744246,5.518569],[-9.509922,8.588852]],
 battleship:[[-138.447739,138.482910],[-94.320305,149.873795],[-612.514343,641.631592]],
 10:[[-4.163873,4.472618],[-1.852953,1.426904],[-4.842784,5.162962]],
 30:[[-10.832549,11.759771],[-2.479373,3.290096],[-8.373869,8.101092]],
 60:[[-31.720810,31.720810],[-8.602998,7.779091],[-24.921469,24.921469]]
};
const filmTrafficMeshFits=new Map();
function sphereTrafficMeshFit(kind,slot=0){
 if(kind==='special')kind='fighter';
 const rock=typeof kind==='number',id=rock?kind+'/'+slot:kind;
 if(filmTrafficMeshFits.has(id))return filmTrafficMeshFits.get(id);
 const build=rock?()=>Landmarks.mantleFragment(slot,true):
  kind==='battleship'?sphereFilmBattleship:sphereFilmFighterSkin;
 const body=build(),native=filmTrafficBounds[kind],scale=[],offset=[];
 for(let k=0;k<3;k++){
  let low=Infinity,high=-Infinity;
  for(let j=k;j<body.p.length;j+=3){low=Math.min(low,body.p[j]);high=Math.max(high,body.p[j])}
  scale[k]=(native[k][1]-native[k][0])/(high-low);
  offset[k]=native[k][0]-scale[k]*low;
 }
 const radius=Math.hypot(...native.map(([a,b])=>Math.max(-a,b)));
 // The film fits traffic independently on each axis. Carry the socket
 // centres through exactly the same fit, including the shifted pivot.
 const vents=(body.exhaust||[]).map(({x,y,z,r})=>({
  pos:[x*scale[0]+offset[0],y*scale[1]+offset[1],z*scale[2]+offset[2]],
  radius:r*Math.sqrt(scale[0]*scale[1])
 }));
 const fit={build:()=>body,key:'City film '+id,scale,offset,radius,vents};
 filmTrafficMeshFits.set(id,fit);return fit;
}
function sphereTrafficInView(r,pos,radius){
 const cam=r.cam,delta=V.sub(pos,cam.eye),depth=V.dot(delta,cam.basis[2]);
 if(depth+radius<(cam.near??0)||depth-radius>(cam.far??Infinity))return false;
 if(!r.lens)return true;
 return [0,1].every(i=>Math.abs(V.dot(delta,cam.basis[i]))<=depth*r.lens[i]+radius*Math.hypot(1,r.lens[i]));
}
function drawSphereTrafficMesh(r,kind,pos,basis,slot){
 const fit=sphereTrafficMeshFit(kind,slot);
 if(!sphereTrafficInView(r,pos,fit.radius))return;
 const rock=typeof kind==='number';
 r.mesh(fit.key,fit.build,mountToWorld(fit.offset,pos,basis,1),fit.scale,basis,rock?3:7,'#ffffff',rock?'art/material-rock.webp':'art/material-choir.webp');
}
function drawSphereTrafficExhaust(r,pose,time){
 const {key,kind,pos,basis}=pose,track=filmTrafficTracks[key];
 const big=kind==='battleship',flare=kind==='special';
 const on=big?42.625:flare?50.625:track.start,off=big?55.437:flare?52.250:track.start+track.duration;
 if(time<on||time>=off)return;
 const fit=sphereTrafficMeshFit(kind),aft=V.mul(basis[2],-1);
 const envelope=smoothStep(clamp((off-time)/.32,0,1)),phase=hash(key)%251;
 for(const [slot,{pos:local,radius}] of fit.vents.entries()){
  const vent=mountToWorld(local,pos,basis,1);
  if(!sphereTrafficInView(r,vent,radius*18))continue;
  const pulse=1+.08*Math.sin(time*15+phase+slot)+.045*Math.sin(time*24+slot*4);
  const power=envelope*pulse*(big?1.02:flare?2.4:1.45);
  // Use the film clock and a stable actor seed. A seek or save restore
  // must reproduce the same particles without inheriting gameplay wakes.
  if(r.project&&r.jets&&(r.gl||r.faces))
   queueDriveJet(r,vent,aft,radius,power,[.46,.33,1],time*9+phase,1,null,slot,time,basis[0]);
  else if(big)cityEffectBeam(r,vent,V.add(vent,V.mul(aft,radius*(2.7+4.7*power))),'#a998ff',radius*.87);
  if(V.dot(V.sub(r.cam.eye,vent),aft)>-radius)r.glow(vent,'#a39aff',radius*pulse*envelope*(big?5:3));
 }
}
function drawSphereFilmTraffic(r,time,s){
 const marker=filmTrafficDebrisAnchors[time<36.812?0:time<79.166?1:2];
 for(const [slot,[size,offset,yaw]] of filmTrafficDebris.entries()){
  const pos=mountToWorld(offset,marker.pos,marker.axes,1);
  if(!sphereTrafficInView(r,pos,size))continue;
  const c=Math.cos(yaw),sn=Math.sin(yaw);
  const axes=[[c,0,sn],[0,1,0],[-sn,0,c]].map(row=>worldWeaponAxis(row,marker.axes));
  drawSphereTrafficMesh(r,size,pos,axes,slot);
 }
 const frames=new Map(),poses=new Map();
 for(const key of Object.keys(filmTrafficTracks)){
  const pose=sphereFilmTrafficPose(key,time,s,frames);if(!pose)continue;
  poses.set(key,pose);if(key==='specialBurst')continue;
  drawSphereTrafficMesh(r,pose.kind,pose.pos,pose.basis);
  drawSphereTrafficExhaust(r,pose,time);
 }
 // Draw the authored flashes without emitting gameplay events. Seeking or
 // reopening a saved film reconstructs each pulse from time alone.
 for(const [start,duration,key,engine] of filmTrafficBursts){
  const age=time-start;if(age<0||age>=duration)continue;
  const pose=poses.get(key);if(!pose)continue;
  const socket=engine&&sphereTrafficMeshFit(pose.kind).vents[0];
  const at=socket?mountToWorld(socket.pos,pose.pos,pose.basis,1):pose.pos;
  if(!sphereTrafficInView(r,at,100))continue;
  const u=age/duration,attack=Math.min(1,age/.08),fade=(1-u)**1.3;
  r.glow(at,'#e0dcff',attack*(12+95*u)*fade);
  for(let i=0;i<7;i++){
   const a=i*2.39996+start,dir=V.unit([Math.cos(a),Math.sin(a*2.61),Math.sin(a)]);
   const chip=V.add(at,V.mul(dir,age*(15+i*3)));
   r.glow(chip,i%2?'#948bff':'#e7afbb',attack*fade*(3+i%3));
  }
 }
}
