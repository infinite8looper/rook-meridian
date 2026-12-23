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
 // The two waist mounts graze the adjacent belt at full depression.
 // Their mechanical stops are measured in the local hinge frame.
 const minElevation=slot===4?-6*Math.PI/180:slot===6?-8*Math.PI/180:-.17454;
 return {anchor:V.add(entity.pos,at),b,yawLimit,minElevation};
}
function cityPlatformMesh(){return Landmarks.sphereCityPlatform()}

function buildSphereCityPlatform({mesh,quad,cap,tube}){
 const m=mesh(),dark='#171e26',bronze='#947350',edge='#e6bc78',ceramic='#37404b';
 m.choirPlatform=m.canvasDepth=m.canvasAssembly=true;m.canvasTileScale=.009;
 const steel='#626568',warm='#ffd38a',cold='#a7ebe8',center=[0,0,0];
 const centroid=ring=>V.mul(ring.reduce((sum,q)=>V.add(sum,q),[0,0,0]),1/ring.length);
 // Fit a raised panel to a pair of corresponding edges of the loft, so
 // the backing and its light strip share the taper on every tower face.
 function cladding(a,b,i){
  const j=(i+1)%a.length;
  const u=V.sub(a[j],a[i]),v=V.sub(b[i],a[i]);
  const origin=V.mix(centroid(a),centroid(b),.5);
  const n=V.unit(V.cross(u,v)),normal=V.dot(n,V.sub(a[i],origin))<0?V.mul(n,-1):n;
  const at=(x,y,h)=>V.add(V.mix(V.mix(a[i],a[j],x),V.mix(b[i],b[j],x),y),V.mul(normal,h));
  function strip(x0,x1,y0,y1,h,col,e=0){
   quad(m,at(x0,y0,h),at(x1,y0,h),at(x1,y1,h),at(x0,y1,h),col,e,origin);
  }
  function rib(x0,x1,y0,y1,h,col){
   const rim=d=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>at(x,y,d));
   const foot=rim(-.5),top=rim(h),inside=at((x0+x1)/2,(y0+y1)/2,h*.5);
   for(let k=0;k<4;k++){
    const l=(k+1)%4;
    quad(m,foot[k],foot[l],top[l],top[k],k%2?dark:bronze,0,inside);
   }
   cap(m,top,col,.045,inside);
  }
  return {strip,rib};
 }
 // Octagonal upper and lower armour belts surround a recessed equatorial
 // section. Three long, tapering spars leave open space between their tips.
 const belt=[[-208,-4],[-161,-110],[-14,-155],[162,-110],[205,29],[157,115],[-15,153],[-157,115]];
 const face=(outline,y,sx=1,sz=1)=>outline.map(([x,z])=>[x*sx,y,z*sz]);
 function loft(rings,colors){
  for(let n=1;n<rings.length;n++){
   const a=rings[n-1],b=rings[n],inside=V.mix(centroid(a),centroid(b),.5);
   for(let i=0;i<a.length;i++){const j=(i+1)%a.length;quad(m,a[i],a[j],b[j],b[i],colors[n-1],0,inside)}
  }
  const first=rings[0],last=rings.at(-1);
  cap(m,first,colors[0],0,centroid(rings[1]));cap(m,last,colors.at(-1),0,centroid(rings.at(-2)));
 }
 const upperDeck=[[-123,-10],[-104,-55],[-14,-72],[126,-55],[145,8],[125,53],[-14,55],[-104,54]];
 const lowerDeck=[[-118,-10],[-104,-55],[-33,-61],[126,-74],[153,8],[128,53],[2,52],[-104,52]];
 const ring=y=>face(belt,y,1,.99);
 const decks=[face(lowerDeck,-98,1,.97),ring(-39),face(belt,-11,.87,.87),face(belt,10,.87,.87),ring(39),face(upperDeck,98,1,.925)];
 loft(decks,[ceramic,bronze,dark,bronze,ceramic]);
 // The four pitched cases occupy the middle of the long faces. Run the
 // armour jambs up their sides and keep their bearing surfaces bare.
 for(const [a,b] of [[decks[1],decks[0]],[decks[4],decks[5]]]){
  for(let i=0;i<belt.length;i++){
   const {strip,rib}=cladding(a,b,i),nearEnd=i===1||i===5,nearStart=i===2||i===6;
   rib(nearStart?.47:.015,nearEnd?.53:.985,.016,.092,2.8,edge);
   if(!nearStart)rib(.05,.124,.09,.98,3,bronze);
   if(!nearEnd)rib(.87,.944,.09,.98,3,bronze);
   const bays=nearEnd?[.15]:nearStart?[.55]:[.15,.54];
   for(const x of bays){
    rib(x,x+.29,.19,.91,2,dark);
    strip(x,x+.29,.27,.32,2.36,edge,.11);
    for(let k=0;k<4;k++){
     const u=x+.025+.066*k;
     strip(u,u+.038,.47,.8,2.5,k===0?cold:warm,.45);
    }
   }
  }
 }
 // The joint between both shells is open-faced. Each sunken facet has a
 // short row of ceramic conductor covers, separate from the outer armour.
 for(let i=0;i<belt.length;i++){
  const j=(i+1)%belt.length,ends=[belt[i],belt[j]].map(([x,z])=>[x*.87,0,z*.87]);
  const normal=V.unit([ends[1][2]-ends[0][2],0,ends[0][0]-ends[1][0]]);
  const point=(t,y,depth)=>V.add(V.mix(...ends,t),V.add([0,y,0],V.mul(normal,depth)));
  for(const t of [.12,.40,.68]){
   quad(m,point(t,-5,.2),point(t+.21,-5,.2),point(t+.21,6,.2),point(t,6,.2),dark,0,[0,0,0]);
   quad(m,point(t+.015,-1,.7),point(t+.18,-1,.7),point(t+.18,4,.7),point(t+.015,4,.7),t===.40?cold:warm,.68,center);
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
  loft([socket,...slices],[ceramic,steel,bronze,edge]);
  for(let side=0;side<4;side++){
   const {strip,rib}=cladding(socket,slices[0],side);
   rib(.09,.25,.04,.96,2.2,bronze);rib(.75,.91,.04,.96,2.2,bronze);
   strip(.43,.57,.08,.89,1.5,edge,.26);
   for(let k=0;k<2;k++){
    const rail=cladding(slices[k],slices[k+1],side);
    rail.rib(.07,.93,.08,.19,1.7,edge);
    rail.strip(.26,.74,.23,.95,.55,dark);
    rail.strip(.415,.585,.26,.87,.88,cold,.36);
   }
  }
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
  if(slot%2===0){
   // The two tall stations have wraparound watch galleries. They project
   // past the tapered buttress and stop well below the turret bearing.
   const seat=V.mix(base,roof,.705),axis=b[1];
   const deck=h=>V.add(seat,V.mul(axis,h));
   for(const [low,high,r0,r1,col,e] of [
    [-30,-19,48,65,steel,.02],[-19,-15,65,66,edge,.16],[-15,13,61,59,dark,0],
    [13,17,70,70,edge,.23],[17,20,70,65,bronze,0],[20,28,65,45,steel,.04]
   ])tube(m,deck(low),deck(high),r0,r1,col,24,e);
   const rail=(i,h,r)=>mountToWorld([Math.cos(i*Math.PI/12)*r,h,Math.sin(i*Math.PI/12)*r],seat,b,1);
   for(let k=0;k<24;k++){
    const pane=(u,y)=>rail(k+u,y,61-y/14);
    quad(m,pane(.14,-12),pane(.86,-12),pane(.86,11),pane(.14,11),k%6?warm:cold,.52,seat);
    tube(m,rail(k,-15,62),rail(k,13,65),2.3,1.5,bronze,5,.08);
   }
  }
  for(let side=0;side<4;side++){
   const {strip,rib}=cladding(foot,neck,side);
   for(const u of [.025,.85]){
    rib(u,u+.125,.01,.985,4.3,bronze);
    strip(u+.011,u+.037,.02,.98,4.8,edge,.19);
   }
   // Double-height observation deck over stacked service floors. Pillars
   // and eaves end below the swivel plate, leaving the whole bore arc clear.
   rib(.15,.85,.04,.96,1.25,dark);
   const floors=slot%2?3:6;
   for(let k=0;k<floors;k++){
    const v=.08+.59*k/floors;
    strip(.15,.85,v,v+.022,1.8,steel);
    for(let n=0;n<5;n++){
     const u=.18+n*.134,lit=(slot*3+k+n+side)%5;
     strip(u,u+.102,v+.035,v+.058,1.88,lit?warm:steel,lit?.58:0);
    }
   }
   rib(.01,.99,.65,.71,7,edge);
   rib(.01,.99,.91,.973,8,bronze);
   strip(.012,.988,.934,.955,8.5,edge,.28);
   for(let n=0;n<7;n++){
    const u=.168+n*.097;
    strip(u,u+.063,.73,.89,1.95,n%3?warm:cold,.64);
   }
   for(const u of [.26,.55,.75])rib(u,u+.04,.71,.91,4,bronze);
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
