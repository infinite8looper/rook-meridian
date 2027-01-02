'use strict';

// KU05 gas_miner_old. Coordinates below are root hardpoints in metres, in
// the original solar axes. All three stations have zero chart rotation.
const winterGasSites=[[17960,300,13713],[16992,300,14823],[15927,300,16007]];
const winterGasOwner='Samura Industries';
const winterGasName=slot=>'Shiden H-fuel extractor '+slot;
function winterGasCounter(system,name){
 return system==='Hokkaido'&&winterGasSites.some((_,i)=>winterGasName(i+1)===name);
}
function isGasRefinery(port){return port?.veil19Miner!=null||!!port?.winterRig}
function fieldGasRefinery(port){return port?.veil19Miner>0||!!port?.winterRig}
function placeWinterGasRigs(restore,arrival){
 if(p.mission?.source==='story')return;
 if(!p.winterGasSurvey&&restore&&!arrival&&p.loc&&!p.port)return;
 p.winterGasSurvey=1;
 for(const [i,pos] of winterGasSites.entries()){
  const name=winterGasName(i+1);
  add('station',name,nativeWreckPoint('Hokkaido',pos),{winterRig:i+1,scale:1,r:248.356003,shield:0,
   owner:winterGasOwner,faction:winterGasOwner,vesselClass:'H-fuel extractor',damageId:'station/Hokkaido/'+name,
   stationGuns:Array(9).fill(3),gunIndex:reliefGunIndex(true)});
 }
}
const winterGasDocks=[
 {mount:[-115.5595,-100.1271,178.6],p1:[-287.3495,-199.3101,178.6],p2:[-365.0779,-244.1867,178.6],up:[-0.5,0.866,0.0],out:[-0.866,-0.5,0.0]},
 {mount:[116.1384,-100.1271,178.6],p1:[288.1389,-199.4316,178.5999],p2:[366.3382,-244.58,178.5999],up:[0.5,0.866,0.0],out:[0.866,-0.5,0.0]},
 {mount:[45.9567,-158.9371,178.6],p1:[110.226,-345.5889,178.5999],p2:[139.8489,-431.62,178.6],up:[0.9455,0.3256,0.0],out:[0.3256,-0.9455,0.0]},
 {mount:[-45.5958,-159.2268,178.6],p1:[-112.9841,-344.3745,178.6],p2:[-143.8243,-429.1072,178.6],up:[-0.9397,0.342,0.0],out:[-0.342,-0.9397,0.0]},
 {mount:[26.1689,142.6506,-225.1085],p1:[26.1689,142.6506,-527.6139],p2:[26.1689,142.6506,-629.9133],up:[0.0,1.0,0.0],out:[0.0,0.0,-1.0]},
];
const winterGasGunSeats=[
 [[-76.3039,-27.789,172.6079],[0.0,1.0,0.0],[-1.0,-0.0,-0.0],[-1.5708,2.35618]],
 [[76.0088,-27.789,172.6079],[0.0,1.0,0.0],[1.0,-0.0,-0.0],[-2.3562,1.57078]],
 [[26.0208,15.5626,-208.3777],[0.0,1.0,0.0],[-0.0,-0.0,-1.0],[-1.5708,1.57078]],
 [[26.0208,8.5434,-212.3841],[0.0,-0.7071,-0.7071],[-0.0,0.7071,-0.7071],[-2.0944,2.09438]],
 [[0.0431,102.2582,-137.4543],[0.0,0.0,1.0],[-0.0,1.0,-0.0],[-2.3562,2.35618]],
 [[0.0431,-149.5316,178.7728],[0.0,-1.0,0.0],[-0.0,-0.0,-1.0],[-6.28319,6.28319]],
 [[0.0443,-22.969,200.2276],[0.0,0.891,0.454],[-0.0,-0.454,0.891],[-1.5708,1.57078]],
 [[-18.9677,-86.4259,139.4467],[-0.2192,-0.3796,-0.8988],[-0.3084,-0.847,0.433],[-1.91987,1.91986]],
 [[18.0251,-86.7638,139.1405],[0.1655,-0.4135,-0.8953],[0.3275,-0.8333,0.4454],[-1.91987,1.91986]],
];
const winterGasLamps=[
 [-22.0025,-50.5147,-213.9175],
 [21.2708,-50.5147,-213.9175],
 [-22.0025,-50.5147,208.3085],
 [21.2708,-50.5147,208.3085],
 [34.4228,348.5589,-166.7263],
 [31.8083,348.5589,-166.7263],
 [60.3211,184.7436,-167.0207],
 [5.7911,184.7436,-167.0207],
];

// Original geometry built from the measured pressure-shell sections. The
// forward fan feeds the four belly hoses; the off-centre mast serves moor G.
function buildWinterGasHull(fine,{mesh,box,tube,join,cap}){
 const m=mesh(),steel='#716f65',panel='#a39b84',shadow='#43484a',rust='#835c45',brace='#66685f',brass='#b39a65';
 const pipe=(a,b,r,s=r,color=brace,n=fine?14:10)=>tube(m,a,b,r,s,color,n);
 const block=(p,size,color)=>box(m,p,size,color);
 const sides=fine?32:16;
 const section=(z,x,y,rx,ry)=>Array.from({length:sides},(_,i)=>{
  const a=2*Math.PI*(i+.5)/sides;return [x+rx*Math.cos(a),y+ry*Math.sin(a),z];
 });
 const profile=[[-212,24,-49,20,26],[-196,0,-25,31,56],[-145,0,-5,34,74],[-124,0,0,34,80],
  [-83,0,0,43,89],[-45,0,0,34,75],[0,0,-1,43,88],[42,0,0,34,75],[82,0,0,43,89],
  [124,0,0,34,79],[145,0,-48,53,38],[165,0,-65,54,50],[197,0,-64,43,39],[206,0,-55,24,25]];
 const bands=profile.map(args=>section(...args));cap(m,bands[0],shadow,0,[24,-49,-200]);
 for(let i=1;i<bands.length;i++)join(m,bands[i-1],bands[i],i%3?steel:panel);
 cap(m,bands.at(-1),panel,0,[0,-55,196]);
 for(const z of [-110,-84,-55,-28,0,28,55,84,110]){
  const v=Math.max(0,1-(Math.abs(Math.abs(z)-83)/40)),rx=35+v*8,ry=79+v*10;
  join(m,section(z-1.4,0,0,rx+1.8,ry+1.8),section(z+1.4,0,0,rx+1.8,ry+1.8),brace);
 }
 // Transverse intakes, their concentric lips and the four return pipes.
 for(const side of [-1,1])for(const z of [-42,41]){
  const point=(x,y)=>[side*x,y,z];
  pipe(point(30,-1),point(67,5),20,23,steel,16);
  pipe(point(65,5),point(79,7.6),23,18,panel,20);
  pipe(point(78.5,7.6),point(80,7.9),14,14,shadow,20);
  if(fine)for(let i=-2;i<=2;i++)pipe([side*80,7+i*4,z-9],[side*80,7+i*4,z+9],.8,.8,brace);
  pipe(point(38,-16),[side*40,-4,z*2],3,3,rust);
 }
 // The accommodation tower is displaced to starboard. The mast tapers
 // through the 247, 297 and 325 m platforms to the pair of white tip lamps.
 block([25,12,-169],[53,143,69],steel);block([33,112,-168],[48,159,61],panel);
 for(const y of [43,72,98,126,155,182]){
  block([33,y,-168],[51,3.6,65],shadow);
  if(fine)for(const x of [13,23,33,43,53])for(const z of [-199, -137])box(m,[x,y-4,z],[6,2,1.4],'#c6ae71',.25);
 }
 for(const x of [11,55])for(const z of [-191,-143]){
  pipe([x,189,z],[33+(x-33)*.53,247,-167+(z+167)*.53],2.8,1.8,panel);
  pipe([33+(x-33)*.53,247,-167+(z+167)*.53],[33,344,-167],1.8,.8,panel);
 }
 for(const [y,r] of [[194,21],[247,12],[297,7],[304,18],[329,7],[345,4]]){
  pipe([33,y-1.5,-167],[33,y+1.5,-167],r,r,brace,8);
 }
 // Large bow coupling has its own shelf on the tower; the belly carries
 // a forward manifold and four raked transfer arms on the same Z plane.
 block([26,141,-200],[23,10,36],steel);
 // The four fuel lines start in this manifold, slung under the belly.
 block([0,-98,151],[46,11,11],shadow);
 for(const x of [-15,15])block([x,-88,151],[8,20,8],steel);
 for(const dock of winterGasDocks){
  const h=dock.mount,root=h[2]<0?[26,142,-204]:[h[0]*.45,-62,178.6];
  const end=V.sub(h,V.mul(dock.out,4));
  pipe(root,end, h[2]<0?6:9,4.8,panel,12);
  pipe(V.sub(h,V.mul(dock.out,9)),V.sub(h,V.mul(dock.out,2.8)),6.8,5.9,shadow,16);
  if(h[2]>0)pipe([h[0]*.17,-101,151],[h[0]*.88,h[1]+8,178.6],3.1,2.2,rust);
 }
 const gunSupports=[[-36,-54,168],[36,-54,168],[26,0,-189],[26,-5,-194],
  [12,102,-156],[0,-100,179],[0,-52,185],[-17,-75,150],[17,-75,150]];
 for(const [i,[seat,up]] of winterGasGunSeats.entries()){
  const root=V.sub(seat,V.mul(up,15));
  pipe(gunSupports[i],root,10,7.7,steel,12);
  pipe(root,V.sub(seat,V.mul(up,.45)),7.7,6.7,brace,12);
 }
 if(fine){
  for(const side of [-1,1])for(const y of [-41,-13,16,42]){
   pipe([side*32,y,-126],[side*32,y,125],1.6,1.6,rust);
   for(const z of [-105,-66,-23,23,66,105])block([side*32,y,z],[5,5,2],brass);
  }
 }
 return m;
}
function visitWinterGasRig(port,r,rot,range=0,t=worldClock){
 const fine=range<2400;
 r.mesh('Winter Lotus gas refinery '+fine,()=>Landmarks.winterGasHull(fine),port.pos,1,rot,17);
 if(!fine)return;
 visitRift5StationGuns(port,r,rot);
 for(let i=2;i<=6;i++){
  const frame=cobaltDockFrame(port,i,null);
  visitFreightJaws(r,'Winter gas coupling '+(i===6?'large':'medium'),frame.mount,frame.basis,i===6?4.6:3.5,cobaltJawClosure(port,i));
 }
 if(!r.glow)return;
 const phase=(t+port.winterRig*.21)%2,slow=clamp(1-Math.abs(phase-.5)*3,0,1);
 for(const [i,point] of winterGasLamps.entries()){
  const intensity=i>=6?1:slow;
  if(intensity>.01)r.glow(mountToWorld(point,port.pos,rot,1),i<4?'#76d898':'#f2e7ce',(i>=6?4.5:3)*intensity);
 }
}
