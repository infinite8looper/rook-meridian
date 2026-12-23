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

const sphereCellCradles=new WeakMap();
function sphereFilmCellCradle(hull){
 if(sphereCellCradles.has(hull))return sphereCellCradles.get(hull);
 const cell=Landmarks.lairCell(),box=contactTree(cell),ratio=.145/pilotHullScale,z=-.35;
 const tree=contactTree(hull),low=mountToWorld(box.lo,[0,0,z],V.basis(),ratio);
 const high=mountToWorld(box.hi,[0,0,z],V.basis(),ratio);
 // Preserve the photographed cell centre unless the pilot's keel extends
 // into its envelope. Clip the keel to the actual footprint so distant
 // fins, wings and engine pods cannot drive the cell downwards.
 let keel=Infinity;
 function inspect(node){
  if(node.lo[1]>=keel||node.lo[0]>high[0]||node.hi[0]<low[0]||node.lo[2]>high[2]||node.hi[2]<low[2])return;
  if(node.children){for(const child of node.children)inspect(child);return}
  for(const face of node.faces){
   let clipped=face;
   for(const k of [0,2]){
    clipped=clipGunShoePolygon(clipped,k,1,high[k]);
    clipped=clipGunShoePolygon(clipped,k,-1,-low[k]);
   }
   for(const v of clipped)keel=Math.min(keel,v[1]);
  }
 }
 inspect(tree);
 const center=[0,Math.min(-.78,keel-high[1]-.06),z];
 const mesh={p:[],n:[],c:[],e:[]},base={p:[],n:[],c:[],e:[]},feet=[];
 const metal=[.58,.53,.55],bronze=[.87,.51,.185],seal=[.14,.11,.13],lamp=[.93,.53,1];
 // Four independently seated telescoping latches and two braced sleeves.
 for(const x of [-.095,.095])for(const dz of [-.09,.09]){
  const start=[x,tree.lo[1]-1,z+dz],hit=meshContact(hull,start,[0,1,0]);
  const cap=[x/ratio,box.hi[1]+1,dz/ratio],socket=meshContact(cell,cap,[0,-1,0]);
  if(!hit||!socket)continue;
  const foot=[x,center[1]+ratio*(cap[1]-socket.distance),z+dz];
  const h=start[1]+hit.distance-foot[1];
  feet.push({foot,h});
  Landmarks.turnedPart(mesh,foot,[0,1,0],[
   [-.012,0],[-.012,.042,seal],[.08*h,.042,bronze,.15],[.14*h,.033,metal],
   [.18*h,.033,seal],[.2*h,.035,bronze,.18],[.35*h,.035,bronze,.1],[.39*h,.029,metal],
   [.46*h,.029,lamp,.48],[.49*h,.029,seal],[.55*h,.029,bronze,.2],[.58*h,.029,lamp,.53],
   [.61*h,.022,bronze,.12],[.86*h,.022,metal],[.86*h,0,seal]
  ],12);
  Landmarks.turnedPart(base,foot,[0,1,0],[
   [h+.014,.024],[.74*h,.024,seal],[.74*h,.036,metal],[.8*h,.038,bronze],
   [.9*h,.049,metal],[h+.014,.049,seal],[h+.014,.024,metal]
  ],12);
 }
 for(let i=0;i+1<feet.length;i+=2){
  const a=feet[i],b=feet[i+1],from=V.add(a.foot,[0,a.h*.82,.029]);
  const axis=V.sub(V.add(b.foot,[0,b.h*.82,-.029]),from),d=V.len(axis);
  Landmarks.turnedPart(base,from,axis,[[0,0],[0,.014,metal],[d,.014,bronze],[d,0,metal]],8);
 }
 const stroke=feet.length?.5*Math.min(...feet.map(f=>f.h)):0;
 const drop=Math.max(.13,center[1]-tree.lo[1]+high[1]+.12);
 const fit={center,ratio,cell,mesh,base,feet,stroke,drop};
 sphereCellCradles.set(hull,fit);return fit;
}

const sphereCellRelease=29.093,sphereCellArrival=30.716,sphereCellExtinguish=36.153;

// The creation emitter is inside the city. Use the first physical surface
// below it for the receiver so the arrival flash is visible under the hub.
function sphereCellReceiver(){
 const city=world.find(e=>e.spherePart==='sphereCity');
 if(!city)return cityCreationEmitter;
 const port=V.add(city.pos,[0,-city.r*2,0]);
 const hit=orientedMeshContact(sphereGeometry(city),city.pos,spherePartBasis(city),city.scale,port,[0,1,0]);
 return hit?V.add(port,[0,hit.distance,0]):cityCreationEmitter;
}
function sphereCellPath(fit,pose,receiver){
 const {pos,basis,scale}=pose;
 // Withdraw the locks, drop below the deepest keel, then accelerate along
 // the rail. The high order term takes over only beyond the bow. All points
 // are measured on the mission clock so a reload restores the same wake.
 const start=mountToWorld(fit.center,pos,basis,scale);
 // The ship banks during the approach. Stop the highest point of the
 // rigid casing at the bottom of the receiver, not its centre.
 let rise=0;
 const v=fit.cell.p;
 for(let i=0;i<v.length;i+=3)
  rise=Math.max(rise,v[i]*basis[0][1]+v[i+1]*basis[1][1]+v[i+2]*basis[2][1]);
 const end=V.add(receiver,[0,-rise*fit.ratio*scale,0]);
 const duration=sphereCellArrival-sphereCellRelease;
 return u=>{
  const seconds=u*duration;
  const down=fit.drop*scale*smoothStep(clamp((seconds-.02)/.29,0,1));
  const ahead=5*scale*Math.pow(Math.max(0,seconds-.09)/.49,2.4);
  const rail=V.add(start,V.sub(V.mul(basis[2],ahead),V.mul(basis[1],down)));
  return V.mix(rail,end,u**9);
 };
}
function drawSphereCellWake(r,point,scale,t,u){
 const fade=clamp((sphereCellExtinguish-t)/.85,0,1);
 const gain=fade*smoothStep(clamp((t-sphereCellRelease)/.25,0,1));
 if(gain<=0)return;
 // The exhaust forms behind the cell after disengagement. Leave a soft
 // tail rather than drawing a right angle at the empty socket.
 const tail=Math.min(u*.9,.125);
 let prev=point(tail);
 for(let i=1;i<=32;i++){
  const v=tail+(u-tail)*i/32,next=point(v);
  const width=gain*(.025*scale+v**5*17)*(.07+.93*smoothStep(i/21));
  cityEffectBeam(r,prev,next,'#8042ce',width);
  if(i>7)cityEffectBeam(r,prev,next,'#d7b4ff',width*.26);
  if(i%3===0)r.glow(next,'#ce96ff',width*3.2);
  prev=next;
 }
 // Short discharges peel away from the locks and die near the rail.
 for(let i=0;i<17;i++){
  const phase=((t-sphereCellRelease)*1.4+i*.618)%1;
  const at=point(tail+(u-tail)*(1-phase));
  const a=i*2.39996,d=scale*.095*phase;
  const spark=V.add(at,[d*Math.sin(a),d*Math.cos(a),0]);
  r.glow(spark,'#efdbff',scale*.084*gain*(1-phase));
 }
}
function drawSphereCellImpact(r,receiver,t){
 const elapsed=t-sphereCellArrival;
 if(elapsed<0)return;
 const fade=clamp((sphereCellExtinguish-t)/.85,0,1);
 const power=fade*(.28+.72*Math.exp(-elapsed*3));
 const center=V.add(receiver,[0,-88,0]);
 r.glow(center,'#c278ff',1240*power);
 r.glow(center,'#fff2ff',620*power);
 // A short reflection runs across the underside of the receiving disk,
 // followed by a pressure front facing the camera.
 if(elapsed<1.4&&r.cam){
  const flash=Math.sin(Math.PI*elapsed/1.4);
  r.field({pos:center,basis:lookAt(center,r.cam.eye).basis,radius:190+elapsed*710,kind:'folioCorona',phase:elapsed*3,charge:flash*.9});
 }
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,ray=[Math.cos(a),0,Math.sin(a)];
  const radius=335*(1-Math.exp(-elapsed*8)),tail=V.add(center,V.mul(ray,radius*.64));
  const tip=V.add(center,V.mul(ray,radius));
  r.glow(tip,'#e1bdff',75*power);
  if(elapsed>0&&elapsed<1.35){
   const speed=1-Math.exp(-elapsed*2);
   const spread=650*speed*(.5+.4*Math.cos(i*3.16));
   const spark=V.add(tip,[spread*ray[0],-350*speed*(1+.6*Math.cos(i*2.4)),spread*ray[2]]);
   cityEffectBeam(r,V.mix(tip,spark,.8),spark,'#ffd8ac',19*(1-elapsed/1.35));
   r.glow(spark,'#ffdfb4',120*(1-elapsed/1.35));
  }
  if(elapsed>0&&elapsed<1)cityEffectBeam(r,tail,tip,'#df9eff',11*power*(1-elapsed));
 }
}
function sphereCellFrame(fit,pose,time){
 const launch=time>=sphereCellRelease&&time<sphereCellExtinguish;
 const receiver=launch?sphereCellReceiver():null;
 const path=launch?sphereCellPath(fit,pose,receiver):null;
 const u=clamp((time-sphereCellRelease)/(sphereCellArrival-sphereCellRelease),0,1);
 const center=path?path(u):mountToWorld(fit.center,pose.pos,pose.basis,pose.scale);
 return {receiver,path,u,center};
}
function drawSphereFilmCell(r,model,pose,time,frame){
 const {pos,basis,scale}=pose;
 const fit=sphereFilmCellCradle(shipMesh(model)),release=sphereCellRelease;
 // A common drive withdraws the pins without scaling the collars or
 // moving the fixed sockets. The shortest ram limits the shared stroke.
 const travel=fit.stroke*smoothStep(clamp((time-release)/.52,0,1));
 if(fit.feet.length){
  r.mesh('choir-cell-base-'+model,()=>fit.base,pos,scale,basis);
  r.mesh('choir-cell-cradle-'+model,()=>fit.mesh,V.add(pos,V.mul(basis[1],travel*scale)),scale,basis);
 }
 if(time>=sphereCellExtinguish)return;
 const {receiver,path,u,center}=frame||sphereCellFrame(fit,pose,time);
 if(time<sphereCellArrival){
  r.mesh('choir-cell',()=>fit.cell,center,fit.ratio*scale,basis);
  r.glow(center,'#cba2eb',.45*scale/pilotHullScale+u**6*320);
 }
 if(path){
  drawSphereCellWake(r,path,scale,time,u);
  drawSphereCellImpact(r,receiver,time);
 }
}

// Keep film gas history out of the saved battle state. Estimate translation
// from the actual path, so exhaust shed in a turn keeps its old heading and
// forward momentum. A camera cut never changes the carrier's velocity.
const sphereFilmDrives=new WeakMap();
function sphereFilmDrive(s,role){
 let drives=sphereFilmDrives.get(s);
 if(!drives){drives={};sphereFilmDrives.set(s,drives)}
 const body=drives[role]??={id:hash(role)%256};
 const t0=Math.max(0,s.age-1/120),t1=Math.min(sphereFilmDuration,s.age+1/120);
 const a=sphereFilmShipPose(role,t0),b=sphereFilmShipPose(role,t1);
 body.vel=V.mul(V.sub(b.pos,a.pos),1/(t1-t0));
 return body;
}

function drawSphereFilmAllies(r,s,camera){
 for(const role of ['rook','ward','kade','orrel','otto']){
  const player=role==='rook',actor=player?null:expeditionShip(role);
  if(!player&&!actor)continue;
  const model=player?ship().model:actor.model;
  const registry=player?ship().registry:Models.names[model];
  const flightScale=player?pilotHullScale:actor.scale||pilotHullScale;
  const pose=player&&camera.cellPose||sphereFilmHullPose(model,registry,sphereFilmShipPose(role,s.age),flightScale);
  const {pos,basis,scale}=pose,factor=scale/flightScale;
  if(player)drawSphereFilmArtifact(r,s.age,pose,scale);
  if(!sphereFilmVisible(camera,pos,scale*12))continue;
  const power=Math.max(...sphereFilmEngineRuns[role].map((_,i)=>sphereFilmEnginePower(role,i,s.age)));
  const finish=player?pilotHullFinish():npcHullFinish(actor);
  drawShip(model,pos,scale,basis,player?ship().livery||null:skinFor(actor),power,r,false,false,s.age,
   (slot,ports)=>sphereFilmSocketPower(role,slot,ports,s.age),finish,0,sphereFilmDrive(s,role));
  const fittings=sphereFilmFittingRenderer(r,pos,factor);
  if(player){
   visitPlayerEquipment({pos,direction:basis},fittings);
   drawSphereFilmCell(r,model,pose,s.age,camera.cellFrame);
  }else{
   // The battle can finish during recoil or a tracking pass. Stow the
   // weapons relative to the craft without mutating the saved encounter.
   renderNpcEquipment({...actor,pos,mountAim:null,mountAxes:null,mountFired:null,mountShots:null,
    yaw:Math.atan2(basis[2][0],basis[2][2]),pitch:Math.asin(clamp(basis[2][1],-1,1)),
    roll:Math.atan2(basis[0][1],basis[1][1])},fittings);
  }
 }
}
