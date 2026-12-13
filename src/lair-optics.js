'use strict';

// The shield and source share the first fixed effect socket on the chamber.
// Their ages follow the raid clock, including an in-flight Continue.
const coreFieldOrigin=[.24646,0,-1119.02058];
const coreFieldStreams=[
 {name:'shield',rate:3.9851,life:2}, {name:'sparks',rate:50,life:.74843},
 {name:'lower',rate:6,life:2}, {name:'upper',rate:9,life:2},
 {name:'cage',rate:9.9456,life:2}, {name:'beams',rate:3.0201,life:1.00893,initial:3},
 {name:'innerShell',rate:128.9434,life:.50273}, {name:'outerShell',rate:149.9255,life:.49678}
];
const coreShieldPulse=[[0,.107],[.331,.314],[.479,1],[.569,.311],[.736,.308],[1,.088]];
const coreCagePulse=[[0,0],[.202,.4],[.225,.892],[.244,.403],[.514,.296],[.646,.403],[1,0]];
const coreCageWidth=[[0,1],[.434,1.02],[.630,50],[.761,.988],[.927,1.482],[1,1.3]];
const coreCageLength=[[0,10],[.309,10.36],[.312,47.53],[.363,11.01],[1,10.14]];
const coreShellPulse=[[0,0],[.209,.499],[.296,.496],[.341,.999],[.357,.499],[.463,.497],[1,.007]];
function coreKeyframe(keys,t){
 let i=1;while(i<keys.length-1&&t>keys[i][0])i++;
 const [a,x]=keys[i-1],[b,y]=keys[i];
 return x+(y-x)*clamp((t-a)/(b-a),0,1);
}
function drawCoreField(r,watch){
 if(!watch?.inside||!r.gl&&!r.faces)return;
 if(p.mission.cellTaken&&(watch.cellTakenAt==null||watch.clock-watch.cellTakenAt>=2))return;
 const age=Math.max(0,watch.clock-watch.enteredAt),[right,up,forward]=r.cam.basis;
 function sprite(offset,across,along,tile,first,second,mix,alpha){
  const pos=V.add(coreFieldOrigin,offset),proj=r.project(pos);
  if(alpha<=0||proj.z+V.len(across)+V.len(along)<.15)return;
  const q={card:true,holeCloud:true,proj,pos,across,along,tile,hue:{first,second,mix},alpha};
  if(r.gl)(r.holeCloudQuads??=[]).push(q);else{q.owner=r.canvasBody;r.faces.push(q)}
 }
 for(const [layer,stream] of coreFieldStreams.entries()){
  const {rate,life}=stream,initial=stream.initial||0;
  const emittingAge=p.mission.cellTaken?Math.min(age,watch.cellTakenAt-watch.enteredAt):age;
  const last=Math.floor(emittingAge*rate),first=age<life?1-initial:Math.floor((age-life)*rate)+1;
  for(let i=first;i<=last;i++){
   const elapsed=age-Math.max(0,i/rate),u=elapsed/life,seed=7919*layer+17*i;
   const a=2*Math.PI*holeHash(seed+3),ca=Math.cos(a),sa=Math.sin(a);
   if(layer<4){
    if(layer===0){
     const radius=90+10*holeHash(seed+9);
     sprite([ca*radius,0,sa*radius],V.mul(right,30),V.mul(up,300),18,0xace2ec,0,0,coreKeyframe(coreShieldPulse,u));
    }else if(layer===1){
     // The air field accelerates toward +1000 m/s. The shutter
     // retains the leading edge and trails the projected velocity for 1/30 s.
     const decay=Math.exp(-4*elapsed),rising=(1-decay)*.25,spread=90+10*rising;
     const pos=[ca*spread,-200+1000*(elapsed-rising),sa*spread];
     const velocity=[10*decay*ca,1000*(1-decay),10*decay*sa];
     const sight=V.unit(V.sub(V.add(coreFieldOrigin,pos),r.cam.eye));
     const lateral=V.sub(velocity,V.mul(sight,V.dot(velocity,sight))),speed=V.len(lateral);
     const direction=speed>.001?V.mul(lateral,1/speed):up,trail=speed*.03333330;
     sprite(V.sub(pos,V.mul(direction,trail*.5)),V.mul(V.cross(sight,direction),1.499),
      V.mul(direction,1.499+trail*.5),18,0xffffff,0,0,1);
    }else{
     const size=layer===2?149.627:150;
     sprite([10*elapsed*ca,layer===2?-250:250,10*elapsed*sa],V.mul(right,size),V.mul(up,size),19,0x1b651b,0x20739f,u,gateGlowEnvelope(u,.2027));
    }
    continue;
   }
   if(layer<6){
    const y=2*holeHash(seed+5)-1,radial=Math.sqrt(1-y*y),axis=[radial*ca,y,radial*sa];
    const cross=V.cross(forward,axis),side=V.len(cross)>.001?V.unit(cross):right;
    const cage=layer===4,width=cage?coreKeyframe(coreCageWidth,u):6+3*u;
    const length=cage?coreKeyframe(coreCageLength,u):60;
    sprite(V.mul(axis,elapsed*(cage?.995:-.069)),V.mul(side,width*.5),V.mul(axis,length*.5),
     18,cage?0x156a6a:0x80d52b,0,0,cage?coreKeyframe(coreCagePulse,u):.6*Math.min(1,2*(1-u)));
   }else{
    // The two narrow cones turn the horizontal emission ring onto its edge.
    const axis=[0,ca,sa],side=[0,-sa,ca],size=1.8+(layer===6?2.13:3.13)*(1-Math.abs(2*u-1));
    sprite(V.mul(axis,15+.0124*elapsed),V.mul(side,size*.5),[size*.5,0,0],19,0x2fa4d0,0x6ac187,
     Math.min(1,u/.5345),coreKeyframe(coreShellPulse,u));
   }
  }
 }
}

// Of the nine point lights in the core volume, four reach the traversable
// chamber. The other five are over a kilometre outside their 350 m radii.
const coreRoomLamps=[
 {pos:[0,100,-950],range:700,atten:.000033,color:[128,255,191],flicker:true},
 {pos:[0,-100,-950],range:700,atten:.000033,color:[128,255,191],flicker:true},
 {pos:[5,43,-710],range:400,atten:.0001,color:[128,255,191]},
 {pos:[3,20,566],range:1000,atten:.000016,color:[252,97,179]}
];
const coreLampCurve=[[0,0],[2/9,1],[4/9,0],[5/9,1],[6/9,0],[8/9,1],[1,0]];
const coreLighting={
 unlitSky:true,lamps:coreRoomLamps,colors:[],
 update(time){
  const k=coreKeyframe(coreLampCurve,(2*time)%1);
  this.colors=coreRoomLamps.map(lamp=>lamp.color.map((c,i)=>
   c/255*(lamp.flicker?([160,208,192][i]+k*[32,47,32][i])/255:1)));
 },
 sample(pos,linear){
  const ambient=10/255,rays=[];
  for(const [i,lamp] of this.lamps.entries()){
   const delta=V.sub(lamp.pos,pos),d=V.dot(delta,delta);
   if(d>lamp.range**2||d<1e-8)continue;
   const light=this.colors[i].map(c=>c/(1+lamp.atten*d));
   rays.push({axis:V.mul(delta,1/Math.sqrt(d)),rgb:linear?light.map(c=>c**2.2):light});
  }
  return {ambient:Array(3).fill(linear?ambient**2.2:ambient),rays};
 }
};

// Planar metre-based coordinates for repeating Canvas materials. A triangle
// keeps its full span when it crosses a tile edge, including long gallery ribs.
const coreMaterialCoords=new WeakMap();
function coreMaterialUV(m){
 if(coreMaterialCoords.has(m))return coreMaterialCoords.get(m);
 const density=m.canvasTileScale??.009;
 const uv=new Float32Array(m.p.length/3*2);
 // A smoothed vertex normal can be nearly parallel to the triangle.
 // Project on the broadest plane of the actual surface to avoid streaks.
 const planes=canvasFacingNormals(m);
 for(let i=0;i<m.p.length;i+=9){
  const n=planes||m.n,at=planes?i/3:i;
  const ax=Math.abs(n[at]),ay=Math.abs(n[at+1]),az=Math.abs(n[at+2]);
  const u=ax>=ay&&ax>=az?2:0,v=u===0&&ay>=az?2:1;
  const du=Math.floor(Math.min(m.p[i+u],m.p[i+u+3],m.p[i+u+6])*density);
  const dv=Math.floor(Math.min(m.p[i+v],m.p[i+v+3],m.p[i+v+6])*density);
  for(let k=0;k<3;k++){
   const j=2*(i/3+k);uv[j]=m.p[i+3*k+u]*density-du;uv[j+1]=m.p[i+3*k+v]*density-dv;
  }
 }
 coreMaterialCoords.set(m,uv);return uv;
}
