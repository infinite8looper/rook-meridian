'use strict';

// Three emitter/appearance connections in no_cloakeffect06. The two cones
// share HpCloak01 and sweep up and down the length of the hull as they emit.
const carrierCloakStreams=[
 {life:3.04513,rate:[[0,60],[4.98557,60],[6.00053,60.1042],[6.13732,0]]},
 {life:.20823,rate:[[0,498.511],[4.99686,498.511],[5.98720,505.315],[6.13732,0]]},
 {life:6.02235,rate:[[0,19.285],[.16689,19.2668],[.49604,.06303]]}
];
const carrierCloakSweep=[[.01904,-250],[1.08316,-84.0694],[2.01328,-248.8332],
 [3.42782,117.7974],[5.19116,-247.2204],[6.04214,197.5197]].map(([t,v])=>[t,v,0,0]);
const carrierSparkAspect=[[0,.48217],[.28284,.71588],[.52735,.15012],[.85228,.85881],[.98740,.22457]];
function carrierCloakBirths(stream){
 if(stream.births)return stream.births;
 const births=[],keys=stream.rate;
 // Invert the integrated Hermite frequency once. The same emission index
 // gives identical placement at any frame rate and after loading a save.
 let count=0;
 for(let i=1;i<keys.length;i++){
  const [start,from]=keys[i-1],[end,to]=keys[i],span=end-start;
  const segment=u=>span*(from*u+(to-from)*u*u*u*(1-.5*u));
  const limit=count+segment(1);
  for(let n=births.length+1;n<=limit;n++){
   let lo=0,hi=1;
   for(let j=0;j<20;j++){const u=(lo+hi)/2;if(count+segment(u)<n)lo=u;else hi=u}
   births.push(start+span*(lo+hi)/2);
  }
  count=limit;
 }
 return stream.births=births;
}
function paintCarrierFlareTiles(g){
 // The small flare has a tight core. The perpendicular travelling disc
 // has the softer shoulder of a lens flare. Both are rendered from scratch.
 const pixels=g.createImageData(256,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const u=(x-63.5)/63.5,v=(y-63.5)/63.5,r=Math.hypot(u,v);
  const small=Math.exp(-6*r*r)*(1-smoothStep(clamp(r,0,1)));
  const edge=clamp((r-.20)/.80,0,1);
  const disc=.918*(1-edge)**1.18;
  for(let tile=0;tile<2;tile++){
   const i=(256*y+tile*128+x)*4;
   pixels.data[i]=tile?248-136*edge:255;pixels.data[i+1]=tile?240-144*edge:255;pixels.data[i+2]=tile?184-136*edge:255;
   pixels.data[i+3]=Math.round(255*(tile?disc:small));
  }
 }
 g.putImageData(pixels,0,128);
}
function carrierCloakElapsed(s){
 if(!s)return -1;
 if(s.leg==='cellRaid'&&s.plasmaWatch?.foldAt!=null)return s.plasmaWatch.clock-s.plasmaWatch.foldAt;
 if(s.leg==='rescueHome'&&s.prisonReturn?.revealAt!=null)return s.prisonReturn.clock-s.prisonReturn.revealAt-3;
 if((s.leg==='kesselFerry'||s.leg==='rescueHome')&&s.phase==='reveal')return s.age;
 if(s.leg==='kesselFerry'&&s.phase==='berth')return 8+s.age;
 return -1;
}
function drawMissionCarrierCloak(r){
 const s=p?.mission?.expeditionState,time=carrierCloakElapsed(s);
 if(time<=0||time>=9.19||(!r.gl&&!r.faces))return;
 if(s.leg==='cellRaid'&&!inLairPocket())return;
 const port=laneRoutePort(ferryName),departed=s.leg==='cellRaid'&&p.mission.ferryClear;
 if(!port&&!departed)return;
 const origin=port?.pos||s.carrierPos||cellDrop();
 const physical=port?port.recoveryFerry:p.mission.plasmaDeck==='ventral';
 const yaw=port?.yaw??tidehavenBearing(physical?plasmaFerryQuaternion:[.75,0,.6,0]).yaw;
 const basis=V.basis(yaw,port?.pitch||0,port?.roll||0),unit=physical?1:181/426.58;
 drawCarrierCloakParticles(r,origin,basis,unit,time);
}
function drawCarrierCloakParticles(r,origin,basis,unit,time){
 const eye=r.cam.eye,right=r.cam.basis[0];
 const local=(x,y,z)=>mountToWorld([(.50020+x)*unit,(-7.011+y)*unit,(-6.08318+z)*unit],origin,basis,1);
 for(let layer=0;layer<3;layer++){
  const stream=carrierCloakStreams[layer],births=carrierCloakBirths(stream);
  // Only the particles still alive at this instant reach the renderer.
  let lo=0,hi=births.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(births[mid]<time-stream.life)lo=mid+1;else hi=mid}
  for(let i=lo;i<births.length&&births[i]<=time;i++){
   const age=time-births[i],u=age/stream.life;
   let pos,along,across,alpha,hue;
   if(layer===2){
    // Perpendicular appearances specify a diameter; basic appearances specify a radius.
    const size=(u<.88123?163.011-3.044*u/.88123:159.968*(1-u)/.11877)*unit*.5;
    pos=local(0,0,220.914-79.8164*age);
    across=V.mul(basis[0],size);along=V.mul(basis[1],size);
    alpha=u<.10294?.00124+.49256*u/.10294:u<.84584?.4938+.00769*(u-.10294)/.7429:.50149-.37047*(u-.84584)/.15416;
    hue={first:0x401d63,second:0x9d9de1,mix:u};
   }else{
    const seed=i*1907+layer*103981,angle=holeHash(seed+23)*2*Math.PI;
    const cone=(49.804+.35723*holeHash(seed+7))*Math.PI/180;
    const travel=80+10*holeHash(seed+13)+13.98495*age;
    const dx=Math.cos(angle)*Math.sin(cone),dy=Math.sin(angle)*Math.sin(cone),dz=-Math.cos(cone);
    pos=local(travel*dx,travel*dy,travel*dz-sphereFilmCurve(carrierCloakSweep,births[i]));
    const radius=(13.9778+(layer?37.3905:86.0222)*u)*unit;
    const direction=mountToWorld([dx,dy,dz],[0,0,0],basis,1);
    const ray=V.unit(V.sub(eye,pos)),side=V.cross(ray,direction);
    const x=V.len(side)>.0001?V.unit(side):right,y=V.cross(x,ray);
    let aspect=.54442;
    if(layer){let j=1;while(j<4&&u>carrierSparkAspect[j][0])j++;
     const [a,first]=carrierSparkAspect[j-1],[b,last]=carrierSparkAspect[j];
     aspect=first+(last-first)*clamp((u-a)/(b-a),0,1);
    }
    along=V.mul(y,radius);across=V.mul(x,radius*aspect);
    alpha=gateGlowEnvelope(u,layer?.141285:.112332);
    hue=layer?{first:0x9898e7,second:0,mix:0}:{first:0x004080,second:0x631d63,mix:u};
   }
   const proj=r.project(pos),reach=V.len(along)+V.len(across);
   if(proj.z+reach<.15||alpha<=0)continue;
   if(r.fog?.density){
    const cloudPath=Math.max(0,dist(eye,pos)-(r.fog.voidRadius||0));
    alpha*=Math.exp(-r.fog.density*.65*cloudPath);
   }
   const card={card:true,holeCloud:true,proj,pos,along,across,tile:layer===2?19:18,hue,alpha};
   if(r.gl)(r.holeCloudQuads??=[]).push(card);else r.faces.push(card);
  }
 }
}
