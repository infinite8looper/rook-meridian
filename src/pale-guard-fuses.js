'use strict';

// M03.ini tr_cap_battle lights the guard on the relief sortie. Earlier convoy
// spawns carry no burning fuses. fuse_li_dreadnought.ini:887–1013 and the
// compound's 34 running lights give the actions and coordinates below.
// ClientFuse::Read keeps a missing at_t at −1, outside Fuse::Burn's [0,1]
// window. This suppresses the first fuse's unattached fire. The remaining
// start_effect actions are persistent and have nonzero lifetimes in their ALEs.
// MSN_li_dreadnought_damage requests 192500 absolute damage on a 69300-hull
// solar. EqObj::inflict_hull_damage skips a nonlethal amount exceeding the hull.
// Running lights on the original Liberty dreadnought, in compound metres.
// Each start_effect picks one surviving socket from its own inclusive range.
const paleGuardSockets=[
 null,[-19.9,20.9,84.7],[19.9,20.9,84.7],[-19.9,20.8,41.2],[19.9,20.8,41.2],[-13.2,-44.4,57.1],[13.8,-44.4,57.1],
 [-45.5,-39.4,-145.8],[-45.5,-39.4,-110.1],[-45.5,-39.4,-74.4],[41.4,-14.7,-110.1],[41.4,-14.7,-74.4],[41.4,-14.7,-145.8],
 null,null,null,null,null,[-17.8,17.8,-160.7],[17.9,17.8,-160.7],[16.8,-29.7,-139.1],[16.8,-29.7,-104.2],
 [-16.7,-29.7,-104.2],[-16.7,-29.7,-139.1],[-16.7,34.3,-74.3],[16.8,34.3,-74.3],[16.8,21.1,-88.7],[-16.7,21.1,-88.7],
 [-19.2,33.6,-38.3],[19.2,33.6,-38.3],[19.2,33.6,28.3],[-19.2,33.6,28.3],[0,35.2,-6.8],[0,60.3,10.7],[0,35.3,21.9]
];
const paleGuardActions=[
 [0,'fire',7,12],[0,'smoke',28,34],[0,'fire',1,6],[2.5,'fire',28,34],
 [5,'smoke',18,27],[5,'fire',28,34],[5,'smoke',1,6]
];
function ignitePaleGuard(e,saved,elapsed=0){
 if(!e||e.burnEpoch!==undefined)return;
 e.burnSeed=saved?.seed??hash('Pale Reach/Bellwether/'+(p.hullRegistry??p.slot));
 const rand=seeded(String(e.burnSeed));
 e.burnSockets=paleGuardActions.map(([,,first,last])=>first+Math.floor(rand()*(last-first+1)));
 e.burnEpoch=simTime-(saved?.age??elapsed);
}
function savedPaleGuardBurn(e){
 if(e.burnEpoch===undefined)return;
 return {age:Math.max(0,simTime-e.burnEpoch),seed:e.burnSeed};
}
const paleGuardHullSockets=new WeakMap();
function fittedPaleGuardSocket(mesh,index){
 let seats=paleGuardHullSockets.get(mesh);if(!seats){seats=[];paleGuardHullSockets.set(mesh,seats)}
 if(seats[index])return seats[index];
 // Keep each lamp's side and keel station. Cast inwards onto the fitted hull
 // so the shorter Meridian ship and imported meshes emit from real plating.
 const [x,y,z]=paleGuardSockets[index],tree=contactTree(mesh),direction=V.unit([-x,y,0]);
 const keel=tree.lo[2]+(229.343-z)/496.168*(tree.hi[2]-tree.lo[2]);
 const start=[direction[0]*tree.radius,direction[1]*tree.radius,keel],inward=V.mul(direction,-1);
 const hit=meshContact(mesh,start,inward,2*tree.radius);
 if(!hit)return null;
 return seats[index]={pos:V.add(start,V.mul(inward,hit.distance)),axis:hit.normal};
}
function drawPaleGuardFuses(r,e,axes,range){
 if(e.dead||e.burnEpoch===undefined||range>3500)return;
 const mesh=vesselHullMesh(e),age=simTime-e.burnEpoch;
 for(let i=0;i<paleGuardActions.length;i++){
  const [start,kind]=paleGuardActions[i],time=age-start;if(time<=0)continue;
  const id=e.burnSockets[i],seat=fittedPaleGuardSocket(mesh,id);if(!seat)continue;
  const origin=mountToWorld(seat.pos,e.pos,axes,e.scale),axis=worldWeaponAxis(seat.axis,axes);
  if(kind==='fire'){
   // The two short additive fire streams share a 2.5–3 m animated core.
   for(let j=0;j<4;j++){
    const phase=(time*(j%2?2:3.28)+j*.239+id*.137)%1;
    if(time<phase/(j%2?2:3.28))continue;
    const pos=V.add(origin,V.mul(axis,.25+phase*1.5)),alpha=(1-phase)*Math.min(1,phase*9);
    r.card('art/fx-detonation.webp',pos,2.5+.53*Math.min(1,phase*7),id+j*.7+phase*.5,1,alpha,true);
   }
  }else{
   // Original world smoke emits around seven motes/s. Subsample the same
   // births at distance; keep the plume fixed to its own breach on Continue.
   const last=Math.floor(time*7),stride=range<600?1:range<1400?2:5;
   for(let n=last-last%stride;n>=0&&last-n<=56;n-=stride){
    const t=time-n/7,noise=Math.sin(n*78.233+id*12.9898)*43758.5453;
    const life=1.6+6.3*(noise-Math.floor(noise)),u=t/life;if(u<=0||u>=1)continue;
    const a=n*2.39996+id,radius=(.45+u)*2,offset=V.add(V.mul(axis,.15+t*3.98),
     V.add(V.mul(axes[0],radius*Math.cos(a)),V.mul(axes[2],radius*Math.sin(a))));
    const size=u<.308?3.65+5.23*u/.308:8.88+6.08*(u-.308)/.692;
    r.card('vent-smoke/'+(n%3),V.add(origin,offset),size,a-u,n%2?1:-1,
     Math.min(.79,.64*Math.min(u/.305,1,(1-u)/.36)*Math.sqrt(stride)));
   }
  }
 }
}
