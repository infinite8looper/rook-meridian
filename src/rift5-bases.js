'use strict';

// Root-component native mounting centres, approach fixes and orientation in metres.
const rift5Bases={
 ronneburg:{name:'Ronneburg Base',faction:'Red Hessians',bays:2,radius:164,bounds:[[-105.727, -98.002, -118.665], [136.443, 128.655, 113.019]],docks:[
  {mount:[-29.17842,-42.39141,7.80173],p1:[-84.40903,-60.30253,7.78328],p2:[-115.80135,-70.66452,7.78452],
   up:[-0.30631,0.94951,-0.06788],out:[-0.9517,-0.30704,-0.00042]},
  {mount:[47.64968,-17.02056,-1.37026],p1:[90.31052,-54.67514,10.18438],p2:[114.48139,-76.25296,16.73902],
   up:[0.64044,0.75691,0.13008],out:[0.73118,-0.65274,0.19828]},
  {mount:[-119.51965,-1.04131,7.61985],p1:[-370.18329,-1.62152,6.60209],p2:[-421.65933,-1.74068,6.39309],
   up:[-0.00221,0.99964,-0.02674],out:[-0.99999,-0.00231,-0.00406]},
  {mount:[126.77443,2.67799,81.12705],p1:[385.84708,1.9839,232.10855],p2:[430.32214,1.86475,258.02756],
   up:[-0.01146,0.99964,0.02426],out:[0.86399,-0.00231,0.50351]}
 ]},
 cadiz:{name:'Cadiz Base',faction:'Corsairs',bays:3,radius:1060,bounds:[[-916.238, -580.943, -582.322], [916.238, 580.943, 582.322]],docks:[
  {mount:[-811.92004,313.27707,178.78429],p1:[-953.36841,362.22638,225.1241],p2:[-1034.06274,390.15128,251.56038],
   up:[0.30806,0.94931,-0.06243],out:[-0.90274,0.3124,0.29575]},
  {mount:[413.1814,-298.95023,346.24521],p1:[506.44574,-272.30106,475.29648],p2:[558.42975,-257.4472,547.22742],
   up:[-0.08635,0.9862,-0.14125],out:[0.57771,0.16507,0.79938]},
  {mount:[-117.91565,-295.41202,-364.09509],p1:[-141.95726,-355.327,-511.71008],p2:[-155.42949,-388.90158,-594.42926],
   up:[-0.02174,0.92759,-0.37296],out:[-0.14922,-0.37188,-0.91621]},
  {mount:[-876.44446,549.81732,215.81656],p1:[-1115.73291,546.38397,291.06589],p2:[-1212.51331,544.9953,321.50058],
   up:[-0.00262,0.9993,0.03725],out:[-0.95385,-0.01369,0.29996]},
  {mount:[-911.12848,212.14417,-189.5479],p1:[-1172.01831,212.14417,-340.1727],p2:[-1263.13257,212.14417,-392.77765],
   up:[0.0,1.0,0.0],out:[-0.86603,0.0,-0.5]}
 ]},
};
function prepareRift5Docks(type){
 const spec=rift5Bases[type];
 for(const [i,h] of spec.docks.entries()){
  h.basis??=lookAt([0,0,0],h.out,1,h.up).basis;
  h.depth=i<spec.bays?(type==='cadiz'?32:34):0;
 }
 return spec;
}
function setupRift5Bases(restore,arrival){
 if(!restore||arrival)p.rift5BaseSurvey=1;
 if(!p.rift5BaseSurvey)return;
 for(const [key,spec] of Object.entries(rift5Bases)){
  const port=laneRoutePort(spec.name);if(!port)continue;
  prepareRift5Docks(key);
  Object.assign(port,{rift5Docks:key,scale:1,yaw:0,pitch:0,roll:0,r:spec.radius,faction:spec.faction,shield:0,damageId:'station/Omega-5/'+port.name,
   stationGuns:rift5GunSeats[key].map(()=>3),gunIndex:reliefGunIndex(true)});
 }
}
function saveRift5Ports(){
 if(!chartedRift5()||!p.rift5BaseSurvey)return;
 p.rift5Ports={};
 for(const port of world.filter(e=>e.rift5Docks)){
  p.rift5Ports[port.name]={doors:saveCobaltDoors(port),visitors:saveCobaltVisitors(port),...saveRift5Battery(port)};
 }
 p.rift5GunRounds=bolts.filter(b=>b.iceGunSource&&b.age<b.ttl).map(({source,victim,gunSpec,...round})=>round);
}
function restoreRift5Ports(restore,arrival){
 const rounds=p.rift5GunRounds;delete p.rift5GunRounds;
 if(!chartedRift5()||!p.rift5BaseSurvey)return;
 for(const port of world.filter(e=>e.rift5Docks)){
  const state=p.rift5Ports?.[port.name];if(!state)continue;
  restoreRift5Battery(port,state,restore&&!arrival);
  if(restore&&!arrival){restoreCobaltVisitors(port,state.visitors);restoreCobaltDoors(port,state.doors)}
 }
 if(restore&&!arrival)restoreRift5Rounds(rounds);
}

// Transverse profiles describe the high western shoulder and taper of the
// Corsair ice ridge, and the shorter, rounded Hessian mining fragment.
const rift5IceProfiles={
 cadiz:[[70,.37,.50],[150,.72,.72],[35,.88,.78],[-80,.82,.80],[-105,.84,.91],[-115,.97,1],[-115,.93,.93],[-95,.80,.82],[-90,.62,.64],[-90,.42,.48],[-70,.20,.31]],
 ronneburg:[[28,.42,.53],[26,.64,.73],[15,.85,.90],[8,.94,.99],[13,1,1],[21,.97,.99],[21,.9,.94],[19,.79,.81],[15,.63,.62],[17,.45,.45],[25,.14,.28]]
};
function buildRift5Base(type,part,tools){
 const {mesh,tri,quad,box,tube}=tools,m=mesh(),spec=rift5Bases[type],big=type==='cadiz';
 if(part==='gun mounts')return buildRift5GunFoundations(type,tools);
 if(part==='ice'){
  const [lo,hi]=spec.bounds,profile=rift5IceProfiles[type],sides=24,rings=[],points=[],palette=['#7896a4','#849fab','#8fa6ae','#93adb5','#76919e','#a0b7bd'];
  for(let j=0;j<=20;j++){
   const u=j/2,i=Math.floor(u),a=profile[i],b=profile[Math.min(i+1,10)],shape=V.mix(a,b,u-i),ring=[];
   for(let k=0;k<sides;k++){
    const angle=(k+.34*(j%2)+.19*Math.sin(j*1.47+k*.62))*2*Math.PI/sides,facet=1+.045*Math.sin(3*angle+j*.53)+.048*Math.cos(5*angle-j*.22)+.023*Math.cos(k*4.7+j*3.1);
    const x=lo[0]+(hi[0]-lo[0])*(j+.28*Math.sin(k*2.01+j*.3)*Math.sin(Math.PI*j/20))/20;
    const y=shape[0]+shape[1]*Math.sin(angle)*facet*(hi[1]-lo[1])*.5;
    const z=shape[2]*Math.cos(angle)*facet*(hi[2]-lo[2])*.5+(big?35:4)*Math.sin(j*.4);
    const vertex=[x,y,z];ring.push(vertex);points.push(vertex);
   }
   rings.push(ring);
  }
  const min=V.basis().map((_,i)=>Math.min(...points.map(p=>p[i]))),max=V.basis().map((_,i)=>Math.max(...points.map(p=>p[i])));
  for(const pt of points)for(let i=1;i<3;i++)pt[i]=lo[i]+(hi[i]-lo[i])*(pt[i]-min[i])/(max[i]-min[i]);
  let faces=[];
  for(let j=0;j<20;j++)for(let k=0;k<sides;k++){
   const n=(k+1)%sides,a=rings[j][k],b=rings[j+1][k],c=rings[j+1][n],d=rings[j][n],col=palette[(7*k+j*3+Math.floor(k/4)+Math.floor(j/3))%palette.length];
   if((j+k)%2)faces.push([[a,b,c],col],[[a,c,d],col]);
   else faces.push([[a,b,d],col],[[b,c,d],col]);
  }
  for(const j of [0,20]){
   const cap=V.mul(rings[j].reduce((a,b)=>V.add(a,b),[0,0,0]),1/sides);
   for(let k=0;k<sides;k++)faces.push([[cap,rings[j][(k+1)%sides],rings[j][k]],palette[(k+j)%palette.length]]);
  }
  for(const [i,h] of spec.docks.entries()){
   const moor=i>=spec.bays,half=moor?(i===spec.bays?23:35):big?83:24;
   faces=cutLensPocket(faces,h.mount,h.basis,half,moor?half:big?78:19,moor?-44:big?-38:-24,'#738c97','#566f7e');
  }
  if(!big)for(const [point,up,forward] of rift5GunSeats[type]){
   const pad=lookAt([0,0,0],up,1,forward).basis;
   faces=cutLensPocket(faces,point,pad,10,10,-2,'#738c97','#566f7e');
  }
  for(const [poly,color] of faces)for(let i=1;i+1<poly.length;i++)tri(m,poly[0],poly[i],poly[i+1],color,0,[0,0,0]);
  // The rock is drawn in metres. Give deep veins a geological scale on
  // WebGL and project the ice plate onto the same faces on Canvas.
  m.materialScale=big?.006:.019;m.uv=[];
  const mirror=t=>1-Math.abs((t-2*Math.floor(t/2))-1);
  for(let i=0;i<m.p.length;i+=9){
   const a=Math.abs(m.n[i]),b=Math.abs(m.n[i+1]),c=Math.abs(m.n[i+2]);
   const axes=b>=a&&b>=c?[0,2]:a>=c?[2,1]:[0,1];
   for(let v=i;v<i+9;v+=3)for(const axis of axes)m.uv.push(mirror(m.p[v+axis]*m.materialScale*.74+.27));
  }
 }else if(part==='gallery'){
  const rock=Landmarks.rift5Base(type,'ice');
  for(const [slot,h] of spec.docks.entries()){
   const moor=slot>=spec.bays,face=h.depth-1,b=h.basis,to=(x,y,z)=>mountToWorld([x,y,z],h.mount,b,1);
   const steel=big?'#465963':'#4e5356',trim=big?'#a2a593':'#a99876',light=big?'#d7bf81':'#f8a56b';
   const width=moor?(slot===spec.bays?6:10):big?50:22,height=moor?width:big?50:16;
   // Anchor each gallery and mooring head to a real ice surface. Ribs sit
   // outside the arriving hull and expose a visible load path on rough faces.
   for(const side of [-1,1])for(const top of [-1,1]){
    const seat=to(side*(width+2.7),top*(height+2.7),moor?-4:face-6);
    const casting=V.unit(V.sub([0,0,0],seat)),hit=orientedMeshContact(rock,[0,0,0],V.basis(),1,seat,casting,2500);
    if(hit)tube(m,seat,V.add(seat,V.mul(casting,hit.distance+3)),moor?2.1:2.8,moor?3.9:4.4,steel,8);
   }
   if(moor)continue;
   // A pressurised lined chamber ends behind the socket. Parallel rings keep
   // the floor, walls and light strips outside the widest supported fighter.
   const rim=(scale,z)=>Array.from({length:12},(_,i)=>{
    const angle=i*Math.PI/6;return to(scale*width*Math.sign(Math.cos(angle))*Math.abs(Math.cos(angle))**.65,
     scale*height*Math.sign(Math.sin(angle))*Math.abs(Math.sin(angle))**.65,z);
   });
   const outer=rim(1.12,face+2),lip=rim(1,face+2),back=rim(1,-(big?30:19));
   for(let i=0;i<12;i++){
    const n=(i+1)%12;quad(m,outer[i],outer[n],lip[n],lip[i],trim);
    quad(m,lip[i],lip[n],back[n],back[i],i%2?steel:'#394951');
    tri(m,to(0,0,-(big?30:19)),back[i],back[n],steel);
    tube(m,outer[i],outer[n],big?1.8:.7,big?1.8:.7,steel,5);
    if(i%2===0)tube(m,V.mix(lip[i],lip[n],.30),V.mix(lip[i],lip[n],.68),big?.85:.38,big?.85:.38,light,5,.38);
   }
  }
 }else if(part==='door'){
  if(big){
   // Three 120-degree leaves meet at the axis. Each slides radially 40 m.
   const a=[0,0,1],corners=[],inside=[26,0,-.5],rear=v=>V.add(v,[0,0,-3]);
   for(let j=-3;j<=3;j++){const theta=j*Math.PI/9;corners.push([52*Math.cos(theta),52*Math.sin(theta),1])}
   for(let j=0;j+1<corners.length;j++){
    const b=corners[j],c=corners[j+1],paint=j%2?'#667c7e':'#758886';
    tri(m,a,b,c,paint,0,inside);
    tri(m,rear(a),rear(b),rear(c),paint,0,inside);
    quad(m,b,c,rear(c),rear(b),'#3b4b51',0,inside);
   }
   for(const end of [corners[0],corners.at(-1)])quad(m,a,end,rear(end),rear(a),'#3b4b51',0,inside);
   tube(m,[5,0,1.4],[42,0,1.4],.38,.79,'#b0a784',6);tube(m,[30,-13,1.4],[30,13,1.4],.58,.58,'#384a4f',6);
  }else{
   box(m,[0,0,0],[44,32,2.2],'#59676a');
   for(let i=-3;i<=3;i++)box(m,[0,i*4.2,1.3],[42,.63,.7],'#39494e');
   for(const x of [-16,16])box(m,[x,0,1.55],[1.2,31,.65],'#ae9668');
  }
 }
 return m;
}
function visitRift5Base(port,r,axes){
 const type=port.rift5Docks,spec=rift5Bases[type],big=type==='cadiz';
 r.mesh('Rift-5 '+type+' ice',()=>Landmarks.rift5Base(type,'ice'),port.pos,1,axes,10,'#ffffff','art/orbital-ice.webp');
 r.mesh('Rift-5 '+type+' galleries',()=>Landmarks.rift5Base(type,'gallery'),port.pos,1,axes,17);
 for(let slot=0;slot<spec.docks.length;slot++){
  const frame=cobaltDockFrame(port,slot,null),b=frame.basis;
  if(slot<spec.bays){
   const open=shutterOpening(port,slot);
   if(big){
    for(let i=0;i<3;i++){
     const angle=(i*120+(slot===2?153:162))*Math.PI/180,side=V.add(V.mul(b[0],Math.cos(angle)),V.mul(b[1],Math.sin(angle)));
     const up=V.unit(V.cross(frame.axis,side)),pos=V.add(frame.mouth,V.mul(side,40*open));
     r.mesh('Rift-5 iris leaf',()=>Landmarks.rift5Base(type,'door'),pos,1,[side,up,frame.axis],17);
    }
   }else r.mesh('Rift-5 mine shutter',()=>Landmarks.rift5Base(type,'door'),V.add(frame.mouth,V.mul(b[1],43.69027*open)),1,b,17);
  }else{
   const size=slot===spec.bays?3.8:5.4,root=V.sub(frame.mount,V.mul(frame.axis,10*size));
   r.mesh('Rift-5 freight head',()=>Landmarks.freightCoupler(10),root,size,b,17);
   visitFreightJaws(r,'Rift-5 mooring jaw',frame.mount,b,size,cobaltJawClosure(port,slot));
  }
 }
 visitRift5StationGuns(port,r,axes);
}
