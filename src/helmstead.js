'use strict';

// M11's li_bshipA. The CMP's nose is −Z. The survey rotates about world Y,
// so a half-turn about Y puts both the nose and the asymmetric fittings in
// the same right-handed frame as the live ship.
const helmsteadBounds=[[-47.755,-54.615,-266.825],[49.944,63.803,229.343]];
const helmsteadFrame=v=>[-v[0],v[1],-v[2]];
const helmsteadGuns=tidalGunModels.map((spec,i)=>({...spec,name:'Helmstead L'+(i+1)+' turret'}));
const helmsteadFlak={...helmsteadGuns[3],name:'Helmstead L4 flak turret',kind:'missile',width:6.15,
 muzzles:[[-.05280,.03489,11.13089]],muzzle:83.300003,motorAccel:166.666702,motorBurn:1,lifetime:5,
 range:83.300003*5+166.666702*4.5,fuse:4,blast:16,warheadEnergy:0,...retailGunDamage(81.5)};
const helmsteadLayout={bounds:helmsteadBounds,foundation:helmsteadFoundation,mounts:[
 ['l101',1,[.0052,-50.3976,1.256],[0,-1,0],[0,0,-1],[-360,360]],
 ['l201',2,[.0052,-44.0026,68.0136],[0,-1,0],[0,0,1],[-160,160]],
 ['l301',3,[.0052,33.9346,-66.0318],[0,1,0],[0,0,-1],[-155,155]],
 ['l401',4,[-10.4598,20.0661,66.7453],[0,1,0],[-1,0,0],[-50,50]],
 ['l402',4,[10.4712,20.0661,66.7453],[0,1,0],[1,0,0],[-50,50]],
 ['l403',9,[-15.5312,30.0806,-8.3978],[0,1,0],[-1,0,0],[-80,90]],
 ['l404',9,[15.7386,30.0806,-8.3978],[0,1,0],[1,0,0],[-90,80]],
 ['l405',4,[.0052,16.2486,-175.7054],[0,1,0],[0,0,-1],[-160,160]],
 ['l406',4,[-32.1846,-29.0679,-151.0195],[-.67559,.73728,0],[-.73728,-.67559,0],[-100,90]],
 ['l407',4,[29.9863,-27.0028,-151.0195],[-.67559,.73728,0],[.73728,.67559,0],[-90,100]]
].map(([key,type,origin,up,forward,yaw])=>({key,label:'L'+key[1]+'-'+key.slice(2),type,origin,up,forward,yaw,turret:true,
 spec:type===9?helmsteadFlak:helmsteadGuns[type-1]}))};

function helmsteadFoundation(e,mount){
 if(mount.bed)return mount.bed;
 const anchor=helmsteadFrame(mount.origin),basis=cedarSeatBasis(helmsteadFrame(mount.up),helmsteadFrame(mount.forward));
 const width=mount.spec.width*1.025,mesh=vesselHullMesh(e);
 const heights=Array.from({length:48},(_,i)=>{
  const angle=i*Math.PI/24,point=mountToWorld([width*Math.cos(angle),0,width*Math.sin(angle)],anchor,basis,1);
  const hit=meshContact(mesh,V.add(point,V.mul(basis[1],15)),V.mul(basis[1],-1),120);
  return hit?Math.min(.02,15-hit.distance):-2;
 });
 return mount.bed={anchor,basis,unit:1,model:Landmarks.tidalFoundation(width,heights)};
}

// Authored naval plating. The carrier deckhouse, swept lower skids, ventral
// bridge, segmented reactor and tall blade bow each have a physical surface.
function buildHelmstead({mesh,quad,cap,box,tube,cylinderZ}){
 const m=mesh(),plate='#283445',face='#364352',shadow='#202a36',edge='#667381',dark='#1d2633';
 m.materialScale=.035;
 const cross=[[-.60,1],[.60,1],[1,.36],[1,-.39],[.6,-1],[-.6,-1],[-1,-.39],[-1,.36]];
 function keel(x,rows,top=plate,side=face){
  const rings=rows.map(([z,w,h,y])=>cross.map(([u,v])=>[x+u*w,y+v*h,z]));
  for(let station=1;station<rows.length;station++){
   const lo=rings[station-1],hi=rings[station],mid=V.mix([x,rows[station-1][3],rows[station-1][0]],[x,rows[station][3],rows[station][0]],.5);
   for(let i=0;i<8;i++){
    const j=(i+1)%8,tint=i===0?top:i>=3&&i<=5?shadow:side;
    const point=(u,v)=>V.mix(V.mix(lo[i],lo[j],u),V.mix(hi[i],hi[j],u),v);
    function faceNormal(u,v){
     const du=V.sub(V.mix(lo[j],hi[j],v),V.mix(lo[i],hi[i],v));
     const dv=V.sub(V.mix(hi[i],hi[j],u),V.mix(lo[i],lo[j],u));
     const normal=V.unit(V.cross(du,dv));
     return V.dot(normal,V.sub(point(u,v),mid))<0?V.mul(normal,-1):normal;
    }
    const width=dist(lo[i],lo[j]),length=rows[station][0]-rows[station-1][0];
    const cols=Math.max(1,Math.round(width/9)),steps=Math.max(1,Math.round(length/13));
    for(let k=0;k<steps;k++)for(let n=0;n<cols;n++){
     const u=n/cols,v=k/steps,u2=(n+1)/cols,v2=(k+1)/steps;
     // A continuous metre-scale armour mesh. Each raised face shares its
     // outer edge with the adjoining plate, including on the tapered bow.
     const tile=[point(u,v),point(u2,v),point(u2,v2),point(u,v2)];
     const c=V.mul(tile.reduce(V.add),.25),normal=faceNormal((u+u2)/2,(v+v2)/2);
     const skin=tile.map(q=>V.add(V.mix(q,c,.035),V.mul(normal,.12)));
     const panel=(n+k+station+i)%7===0?'#34404f':tint,base=m.p.length;
     quad(m,...skin,panel,0,mid);
     // Hull widths and heights taper at different rates. Use the loft's
     // surface normal at each corner so a plate never acquires a diagonal
     // lighting seam from the renderer’s two triangles.
     const normals=[faceNormal(u,v),faceNormal(u2,v),faceNormal(u2,v2),faceNormal(u,v2)];
     for(let h=base;h<m.p.length;h+=3){
      const corner=skin.findIndex(q=>q[0]===m.p[h]&&q[1]===m.p[h+1]&&q[2]===m.p[h+2]);
      for(let d=0;d<3;d++)m.n[h+d]=normals[corner][d];
     }
     for(let a=0;a<4;a++){const b=(a+1)%4;quad(m,tile[a],tile[b],skin[b],skin[a],a===2?edge:shadow,0,mid)}
    }
   }
  }
  const inside=[x,rows[0][3],(rows[0][0]+rows.at(-1)[0])/2];
  cap(m,rings[0],side,0,inside);cap(m,rings.at(-1),top,0,inside);
 }
 keel(0,[[-115,31,33,-7],[-89,32,31,-10],[-65,30,30,-10],[-35,31,25,-5],
  [-28,33,32,0],[33,33,32,0],[45,29,25,-4],[58,36,29,3],[77,37,29,3],
  [96,37,21,-7],[122,27,18,-5],[147,24,19,-6],[175.7,21.5,20,-4.1],[205.5,16.2,25,-7.6],
  [226,12.5,27.5,-9.9],[244,9.4,30.5,-12.9],[258,5.4,25,-7.4],[266.825,1.4,17,.6]]);
 // Rear cooling leaves around the reactor and its flared exhaust skirt.
 cylinderZ(m,0,-6.9,-228.6,-188,39,22,shadow,32);
 cylinderZ(m,0,-6.9,-229.343,-224.5,47.715,46.5,plate,40);
 cylinderZ(m,0,-6.9,-218,-186,37.3,32.7,face,32);
 cylinderZ(m,0,-6.9,-195,-102,14,14,dark,24);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,at=(r,z)=>[Math.cos(a)*r,-6.9+Math.sin(a)*r,z];
  tube(m,at(32,-187),at(35,-120),4,3.5,plate,8);
  tube(m,at(34,-121),at(29,-104),3.85,5,face,8);
  tube(m,at(31,-183),at(33,-124),1.2,1.2,edge,8);
 }
 // Sloped outrigger armour and the docking service doors set into the bow.
 for(const [x,w] of [[-32,17.944],[31.5,16.255]]){
  keel(x,[[71,7,6,-34],[81,w,7,-36],[147,w,6.5,-37.5],[169,w*.78,5.5,-35],[189,2,4,-30]],plate,face);
  for(const z of [84,105,127,150,168])box(m,[x,-36,z],[w*1.63,8,1.2],shadow);
 }
 keel(0,[[-44,10,2,-32],[-26,16,8,-38],[-16,19,9,-41],[20,19,9,-41],[37,14,6,-35]],face,plate);
 keel(0,[[-24,9,7,37],[-17,12,13,43],[-4,9,10,40],[6,6,6,36]],face,plate);
 box(m,[0,54.5,-17],[16,6.5,13],dark);box(m,[0,58,-17],[19,2,16],edge);
 box(m,[2,60,-13],[2.7,7.606,2.5],plate);
 for(const side of [-1,1]){
  box(m,[side*9.7,53,-18],[.6,1.1,11],'#adc6cb',.42);
  for(const z of [47,70,87,113,136,160,175,197]){
   const half=z<90?34:z<114?30:z<150?24:z<178?20:17;
   box(m,[side*half,0,z],[1.1,1.45,7.5],'#a4b4bd',.35);
  }
 }
 return m;
}

function updateRecoveryCapitalGuns(e,target,dt,run=null){
 updateCedarGunBattery(e,!!run||!!target,dt,target,run);
}
function saveRecoveryGunRounds(r){
 r.gunRounds=bolts.filter(b=>b.recoveryGun&&b.age<b.ttl).map(b=>{
  const {gunSpec,warhead,source,victim,...shot}=b;
  return {...shot,pos:shot.pos.slice(),vel:shot.vel.slice()};
 });
}
function restoreRecoveryGunRounds(r){
 if(!r.gunRounds)return;
 bolts=bolts.filter(b=>!b.recoveryGun);
 for(const shot of r.gunRounds){
  const owner=expeditionShip(shot.cedarGunRole);
  const layout=shot.cedarGunRole==='helmstead'?helmsteadLayout:typeof recoveryCruiserLayout!=='undefined'?recoveryCruiserLayout:null;
  const m=layout?.mounts.find(q=>q.key===shot.mount);if(!m)continue;
  const victim=shot.victimRole==='ferry'?laneRoutePort(ferryName):expeditionShip(shot.victimRole);
  bolts.push({...shot,pos:shot.pos.slice(),vel:shot.vel.slice(),source:owner?.id,victim:victim?.id,
   ...(shot.track&&shot.victimRole!=='pilot'&&!victim?{track:0}:{}),
   ...(m.spec.blast?{warhead:m.spec}:{gunSpec:m.spec})});
 }
 delete r.gunRounds;
}
