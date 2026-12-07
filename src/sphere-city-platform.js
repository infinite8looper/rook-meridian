'use strict';

// ST03b uses the mission solar's native XYZ coordinates. All fifteen MsnSolar
// records and all their Act_SpawnSolar calls omit orientation (identity).
const cityPlatformBodyAxes=V.basis();
function cityPlatformBasis(){return cityPlatformBodyAxes}

// HpTurret_D1_01 through _08. The hardpoint's Y column is its hinge normal.
// The gun's neutral barrel points down its local negative Z column.
const cityPlatformSockets=[
 [[-45.86821,341.437073,9.784322],[0,0.999962,-0.008726],[-1,0,0],6.283185],
 [[87.297333,210.728485,-12.335759],[-0.000001,0.999962,-0.008726],[1,0.000001,0],2.44345],
 [[65.228561,-340.736908,15.737737],[0,-0.999962,0.008727],[1,0,0],6.283185],
 [[-67.937469,-210.434265,-8.660146],[0,-0.999962,0.008727],[-1,0,0],2.44345],
 [[4.51513,69.742912,100.094627],[0,0.848048,0.529919],[0,-0.529919,0.848048],2.09438],
 [[-10.573255,67.300064,-116.329933],[0,0.819152,-0.573576],[0,-0.573576,-0.819152],2.09438],
 [[-10.361321,-66.309998,-112.220566],[-0.043559,-0.828223,-0.558703],[0.002283,0.55915,-0.829063],2.09438],
 [[4.51515,-70.708061,102.366623],[0,-0.870356,0.492423],[0,0.492423,0.870356],2.09438]
].map(([at,normal,nose,yawLimit])=>{
 const up=V.unit(normal),right=V.unit(V.cross(up,nose));
 return {at,b:[right,up,V.cross(right,up)],yawLimit};
});
function cityPlatformFrame(entity,slot){
 const {at,b,yawLimit}=cityPlatformSockets[slot];
 return {anchor:V.add(entity.pos,at),b,yawLimit};
}
function cityPlatformMesh(){return Landmarks.sphereCityPlatform()}

function buildSphereCityPlatform({mesh,quad,cap,tube}){
 const m=mesh(),dark='#425751',bronze='#828779',edge='#a8ad98',ceramic='#7c9185';
 // Octagonal upper and lower armour belts surround a recessed equatorial
 // section. Three long, tapering spars leave open space between their tips.
 const belt=[[-208,-4],[-161,-110],[-14,-155],[162,-110],[205,29],[157,115],[-15,153],[-157,115]];
 const face=(outline,y,sx=1,sz=1)=>outline.map(([x,z])=>[x*sx,y,z*sz]);
 function loft(rings,colors){
  const center=ring=>V.mul(ring.reduce((sum,q)=>V.add(sum,q),[0,0,0]),1/ring.length);
  for(let n=1;n<rings.length;n++){
   const a=rings[n-1],b=rings[n],inside=V.mix(center(a),center(b),.5);
   for(let i=0;i<a.length;i++){const j=(i+1)%a.length;quad(m,a[i],a[j],b[j],b[i],colors[n-1],0,inside)}
  }
  const first=rings[0],last=rings.at(-1);
  cap(m,first,colors[0],0,center(rings[1]));cap(m,last,colors.at(-1),0,center(rings.at(-2)));
 }
 const upperDeck=[[-123,-10],[-104,-55],[-14,-72],[126,-55],[145,8],[125,53],[-14,55],[-104,54]];
 const lowerDeck=[[-118,-10],[-104,-55],[-33,-61],[126,-74],[153,8],[128,53],[2,52],[-104,52]];
 const ring=y=>face(belt,y,1,.99);
 loft([face(lowerDeck,-98,1,.97),ring(-39),face(belt,-11,.87,.87),face(belt,10,.87,.87),ring(39),face(upperDeck,98,1,.925)],
  [bronze,ceramic,dark,ceramic,bronze]);
 // The joint between both shells is open-faced. Each sunken facet has a
 // short row of ceramic conductor covers, separate from the outer armour.
 for(let i=0;i<belt.length;i++){
  const j=(i+1)%belt.length,ends=[belt[i],belt[j]].map(([x,z])=>[x*.87,0,z*.87]);
  const normal=V.unit([ends[1][2]-ends[0][2],0,ends[0][0]-ends[1][0]]);
  const point=(t,y,depth)=>V.add(V.mix(...ends,t),V.add([0,y,0],V.mul(normal,depth)));
  for(const t of [.12,.40,.68]){
   quad(m,point(t,-5,.2),point(t+.21,-5,.2),point(t+.21,6,.2),point(t,6,.2),dark,0,[0,0,0]);
   quad(m,point(t+.015,2,.37),point(t+.18,2,.37),point(t+.18,3.2,.37),point(t+.015,3.2,.37),'#8daea0',.25,[0,0,0]);
  }
 }
 const crossSection=(center,across,up,wide,high)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>
  V.add(center,V.add(V.mul(across,x*wide),V.mul(up,y*high))));
 for(const [side,root,tip] of [
  [7,[-222,0,83],[-410.165,6.4,163.8]],[4,[211,0,92],[356.177,5,184.829]],[2,[89,0,-171],[156.2,4.7,-405.357]]]){
  const across=V.unit(V.cross([0,1,0],V.sub(tip,root))),up=[0,1,0];
  const sidePoints=[belt[side],belt[(side+1)%8]].map(([x,z])=>[x,0,z*.99]);
  sidePoints.sort((a,b)=>V.dot(V.sub(a,b),across));
  // The full-width buttress is joined to the upper/lower belt. Starting the
  // thin part of the spar at its outer shoulder would leave it disconnected.
  const [a,b]=sidePoints;
  const socket=[V.add(a,[0,-39,0]),V.add(b,[0,-39,0]),V.add(b,[0,39,0]),V.add(a,[0,39,0])];
  const slices=[[0,14,15],[.48,10,10],[.86,8.6,9.3],[1,.08,.08]].map(([t,w,h])=>{
   const center=V.mix(root,tip,t);if(t<1)center[1]=.7;
   return crossSection(center,across,up,w,h);
  });
  loft([socket,...slices],[bronze,ceramic,bronze,edge]);
 }
 // Stepped crowns support two different heights on each side. The upper and
 // lower towers exchange sides. Their terminal plates follow the hinge tilt.
 for(let slot=0;slot<4;slot++){
  const {at,b}=cityPlatformSockets[slot],sign=slot<2?1:-1;
  const base=[at[0],sign*93,at[2]-3],roof=at;
  const row=(t,w,d)=>crossSection(V.mix(base,roof,t),b[0],b[2],w,d);
  const foot=row(.12,slot%2?44:48,slot%2?36:61),neck=row(.91,34.5,34);
  loft([row(0,slot%2?45:49,slot%2?37:63),foot,neck,row(.94,34.7,34.3),row(1,slot%2?31.3:32.5,34)],
   [dark,ceramic,edge,bronze]);
  const outward=slot===0||slot===3?-1:1,span=slot%2?37:63,reach=slot%2?50:86;
  const shoulder=[base[0]+outward*(span-2),base[1],base[2]];
  const ribAt=t=>V.mix(shoulder,[at[0]+outward*32,at[1]-sign*2,at[2]],t);
  loft([[0,reach-span,slot%2?32:41],[.58,(reach-span)*.39,18],[1,.15,1]].map(([t,d,w])=>{
   const c=ribAt(t);return [V.add(c,[0,0,-w]),V.add(c,[outward*d,0,0]),V.add(c,[0,0,w])];
  }),[bronze,ceramic]);
  for(let side=0;side<4;side++){
   const j=(side+1)%4,axis=V.unit(V.sub(V.mix(foot[side],foot[j],.5),V.mix(base,roof,.12)));
   const point=(u,v,h)=>V.add(V.mix(V.mix(foot[side],foot[j],u),V.mix(neck[side],neck[j],u),v),V.mul(axis,h));
   for(const u of [.14,.82]){
    quad(m,point(u,.12,.5),point(u+.045,.12,.5),point(u+.045,.89,.5),point(u,.89,.5),dark,0,base);
    quad(m,point(u+.009,.16,.65),point(u+.026,.16,.65),point(u+.026,.83,.65),point(u+.009,.83,.65),edge,0,base);
   }
  }
 }
 // Saddle shoes on the four pitched belt faces close the slight gap between
 // their curved casing and the polygonal central shell. Each plate terminates
 // at the measured socket, giving the turret a flat contact surface.
 for(let slot=4;slot<8;slot++){
  const {at,b}=cityPlatformSockets[slot];
  tube(m,V.sub(at,V.mul(b[1],13)),V.sub(at,V.mul(b[1],.16)),32,30,dark,12);
  tube(m,V.sub(at,V.mul(b[1],2.6)),at,30.8,29,bronze,12);
 }
 return m;
}
