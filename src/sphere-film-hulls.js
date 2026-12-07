'use strict';

// Original Level0 compound-mesh bounds at rest, in metres ahead of and behind
// the ship origin. The retail shiparch resolves each registry to its CMP.
// The scene instantiates the current player hull and three Order heavy fighters
// plus one Rheinland heavy fighter. All five keep their Meridian hull artwork.
const sphereFilmHullExtents={
 Starflier:[4.2331,9.0349],
 Startracker:[4.2331,9.0349],
 Hawk:[7.1760,8.0045],
 Falcon:[7.1760,8.0045],
 Eagle:[7.1760,10.1956],
 Patriot:[5.2300,7.4714],
 Defender:[6.4770,8.5716],
 Rhino:[14.7093,14.4978],
 Cavalier:[3.6608,9.9747],
 Crusader:[4.3119,12.1381],
 Clydesdale:[11.4028,10.7362],
 Drake:[6.5295,5.4891],
 Dragon:[6.6858,8.2877],
 Drone:[9.9370,11.1177],
 Banshee:[7.2376,6.3680],
 Valkyrie:[8.3454,8.3038],
 Humpback:[11.5635,12.1582],
 Piranha:[5.5789,6.6697],
 Barracuda:[11.4159,6.6697],
 Hammerhead:[11.4159,6.6697],
 Dagger:[11.5715,6.5948],
 Stiletto:[13.1864,6.5948],
 Sabre:[13.1864,6.5948],
 Dromedary:[17.6179,11.1101],
 Legionnaire:[4.0619,9.9686],
 Centurion:[4.0619,9.9686],
 Titan:[4.0619,9.6807],
 Bloodhound:[10.0349,8.6467],
 Wolfhound:[14.7258,11.5130],
 Mule:[9.6313,11.3258],
 Anubis:[7.6915,9.7161],
};

function sphereFilmHullPose(model,registry,pose,flightScale){
 const box=contactTree(shipMesh(model)),limits=sphereFilmHullExtents[registry];
 const length=box.hi[2]-box.lo[2];
 const scale=limits&&length>0?(limits[0]+limits[1])/length:flightScale;
 // A nose does not generally extend as far from the path origin as the tail.
 const along=limits?limits[0]-box.hi[2]*scale:0;
 return {scale,pos:V.add(pose.pos,V.mul(pose.basis[2],along)),basis:pose.basis};
}

// The regular equipment visitors fit each shoe and dispenser to the live hull
// at its own scale. Transform the completed assembly uniformly for the film so
// even a fitted adapter and the cartridge inside its rail stay in contact.
function sphereFilmFittingRenderer(r,pos,factor){
 const point=p=>V.add(pos,V.mul(V.sub(p,pos),factor));
 return {
  cam:{eye:V.add(pos,V.mul(V.sub(r.cam.eye,pos),1/factor))},
  mesh(key,model,at,size,basis,...material){
   const scale=Array.isArray(size)?V.mul(size,factor):size*factor;
   r.mesh(key,model,point(at),scale,basis,...material);
  },
  glow(at,color,size){r.glow(point(at),color,size*factor)},
  beam(a,b,color,width){r.beam(point(a),point(b),color,width*factor)}
 };
}

// Two exhaust-effect runs per native emitter. Each row is [first on, first
// off, restart]. The second run extends beyond the last film frame.
const sphereFilmEngineRuns={
 rook:[[4.437,38.687,55.375]],
 kade:[[4.436,25.373,56.659],[4.436,25.436,56.564],[4.436,25.561,56.596]],
 ward:[[4.437,19.437,56.596],[4.437,19.437,56.659],[4.437,19.437,56.659]],
 orrel:[[4.435,29.155,56.596],[4.436,29.092,56.592],[4.436,29.092,56.592]],
 otto:[[4,14,61.029],[4,14,61.029]]
};
// [start, duration, new throttle] independently of whether its emitter runs.
const sphereFilmThrottle={
 rook:[[4.375,0,.9],[6.81,0,.7],[7.012,0,.5],[7.218,0,.1],[7.281,0,.3],[8.109,0,0],
  [23.875,.811,.9],[25.812,.5,.1],[56.625,1,.5],[64.654,1,0]],
 kade:[[5.031,0,.9],[12.875,1,0]],
 ward:[[5.406,0,.9]],
 orrel:[[5.031,0,.9],[10.078,1,0],[21.656,.3,.2],[24.281,.2,0]],
 otto:[[5.406,0,.8],[59.905,0,0]]
};
function sphereFilmEnginePower(role,channel,t){
 const [begin,end,again]=sphereFilmEngineRuns[role][channel];
 if(t<begin||t>=end&&t<again)return 0;
 let throttle=0;
 for(const [start,span,target] of sphereFilmThrottle[role]){
  if(t<start)break;
  throttle=span?throttle+(target-throttle)*clamp((t-start)/span,0,1):target;
 }
 if(t>=again&&['kade','ward','orrel'].includes(role))throttle=.2;
 if(t>76.154)throttle+=(.9-throttle)*clamp(t-76.154,0,1);
 // A running particle system at zero throttle still has an idle exhaust glow.
 return .12+throttle;
}
function sphereFilmSocketPower(role,slot,ports,t){
 const runs=sphereFilmEngineRuns[role];
 if(runs.length===1)return sphereFilmEnginePower(role,0,t);
 // Spread three native channels over the rebuilt hull's available exhausts.
 // When a hull has two exits, combine the two channels served by the same exit.
 let strength=0;
 for(let i=0;i<runs.length;i++){
  if(Math.floor(i*ports.length/runs.length)===slot)strength=Math.max(strength,sphereFilmEnginePower(role,i,t));
 }
 if(ports.length>runs.length)strength=sphereFilmEnginePower(role,Math.floor(slot*runs.length/ports.length),t);
 return strength;
}

function drawSphereFilmAllies(r,s,camera){
 for(const role of ['rook','ward','kade','orrel','otto']){
  const player=role==='rook',actor=player?null:expeditionShip(role);
  if(!player&&!actor)continue;
  const model=player?ship().model:actor.model;
  const registry=player?ship().registry:role==='otto'?'Valkyrie':'Anubis';
  const flightScale=player?pilotHullScale:actor.scale||pilotHullScale;
  const pose=sphereFilmHullPose(model,registry,sphereFilmShipPose(role,s.age),flightScale);
  const {pos,basis,scale}=pose,factor=scale/flightScale;
  if(player)drawSphereFilmArtifact(r,s.age,pose,scale);
  if(!sphereFilmVisible(camera,pos,scale*12))continue;
  const power=Math.max(...sphereFilmEngineRuns[role].map((_,i)=>sphereFilmEnginePower(role,i,s.age)));
  drawShip(model,pos,scale,basis,player?ship().livery||null:skinFor(actor),power,r,false,false,s.age,(slot,ports)=>sphereFilmSocketPower(role,slot,ports,s.age));
  const fittings=sphereFilmFittingRenderer(r,pos,factor);
  if(player){
   visitPlayerEquipment({pos,direction:basis},fittings);
   if(s.age<29.093){
    const cradle=mountToWorld([0,-.78,-.35],pos,basis,scale);
    r.mesh('choir-cell',Landmarks.lairCell,cradle,.145*factor,basis);r.glow(cradle,'#cba2eb',.45*factor);
   }
  }else{
   renderNpcEquipment({...actor,pos,yaw:Math.atan2(basis[2][0],basis[2][2]),pitch:Math.asin(clamp(basis[2][1],-1,1)),
    roll:Math.atan2(basis[0][1],basis[1][1])},fittings);
  }
 }
}
