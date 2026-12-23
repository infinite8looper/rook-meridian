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
 const m=mesh(),plate='#344656',face='#374859',shadow='#202a36',edge='#82919a',dark='#101924';
 const brass='#b97e3e',rust='#724c34',steel='#52616a',glass='#a3dcf3',warm='#ffd59a';
 m.materialScale=.062;
 m.canvasAssembly=m.canvasDepth=m.canvasLitHull=true;
 // Fit the hatches, coamings and ports to each actual plate, including
 // the steeply raked ones at the bow. Coordinate u runs across the plate,
 // v along the keel. Interpolate on the two triangles of the facing.
 function fitPanel(skin,normal,mid,facet,row,seed){
  const [a,b,c,d]=skin;
  const at=(u,v,h)=>{
   const p=u>v?V.add(V.mul(a,1-u),V.add(V.mul(b,u-v),V.mul(c,v))):
    V.add(V.mul(a,1-v),V.add(V.mul(d,v-u),V.mul(c,u)));
   return V.add(p,V.mul(normal,h));
  };
  const rect=(l,r,f,t,h)=>[at(l,f,h),at(r,f,h),at(r,t,h),at(l,t,h)];
  const paint=(l,r,f,t,h,col,light=0)=>quad(m,...rect(l,r,f,t,h),col,light,mid);
  function housing(l,r,f,t,h,col){
   const base=rect(l,r,f,t,-.07),lid=rect(l+.034,r-.034,f+.024,t-.024,h);
   quad(m,...lid,col,0,mid);
   for(let k=0;k<4;k++){
    const j=(k+1)%4;
    quad(m,base[k],base[j],lid[j],lid[k],k===3?steel:dark,0,mid);
   }
  }
  if(facet===2&&row===0&&seed%7!==0){
   // Keep the working deck at human scale as the bow plates deepen.
   const span=Math.min(.138,.62/dist(a,b)),count=Math.max(3,Math.round(dist(a,d)/2.4));
   housing(.23,.77,.03,.97,.32,dark);
   paint(.29,.32,.08,.92,.36,seed%3?edge:brass);
   for(let j=0;j<count;j++){
    const on=(seed+j*5)%11,v=.084+j*.84/count;
    paint(.5-span,.5+span,v,v+.62/count,.38,on<2?plate:on<8?warm:glass,on<2?.05:.48+.12*(on%3));
   }
   paint(.68,.71,.09,.91,.37,steel);
   paint(.84,.95,.15,.71,.06,seed%3?shadow:rust);
  }else if((facet===1||facet===3)&&seed%5<=1){
   housing(.05,.96,.06,.94,.53,dark);
   for(let q=0;q<5;q++){
    const v=.14+q*.151;
    paint(.16,.85,v,v+.068,.58,q===0?brass:steel);
    paint(.16,.85,v,v+.018,.60,edge);
   }
  }else if(seed%4===0){
   housing(.11,.92,.07,.93,.64,seed%3?plate:steel);
   paint(.21,.30,.15,.83,.7,dark);
   paint(.50,.79,.74,.81,.7,seed%3?shadow:brass);
   for(const u of [.42,.69])paint(u,u+.11,.16,.28,.7,edge);
  }else if(facet===1&&seed%3===1){
   paint(.04,.98,.07,.26,.09,rust);
   for(const u of [.09,.39,.69])paint(u,u+.19,.08,.25,.13,brass);
  }else{
   paint(.11,.22,.08,.88,.08,dark);
   paint(.12,.17,.12,.84,.10,steel);
   paint(.79,.89,.67,.90,.09,seed%2?shadow:edge);
  }
 }
 const cross=[[-.60,1],[.60,1],[1,.36],[1,-.39],[.6,-1],[-.6,-1],[-1,-.39],[-1,.36]];
 function keel(x,rows,top=plate,side=face,armoured=false){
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
     const facet=Math.min(i,8-i),row=i>4?cols-1-n:n;
     const seed=station*37+17*facet+row*13+k*7;
     const panel=[steel,'#495461','#26313d','#303a43'][seed%13]||tint,base=m.p.length;
     quad(m,...skin,panel,0,mid);
     // Hull widths and heights taper at different rates. Use the loft's
     // surface normal at each corner so a plate never acquires a diagonal
     // lighting seam from the renderer’s two triangles.
     const normals=[faceNormal(u,v),faceNormal(u2,v),faceNormal(u2,v2),faceNormal(u,v2)];
     for(let h=base;h<m.p.length;h+=3){
      const corner=skin.findIndex(q=>q[0]===m.p[h]&&q[1]===m.p[h+1]&&q[2]===m.p[h+2]);
      for(let d=0;d<3;d++)m.n[h+d]=normals[corner][d];
     }
     for(let a=0;a<4;a++){const b=(a+1)%4;quad(m,tile[a],tile[b],skin[b],skin[a],a===2?edge:dark,0,mid)}
     if(armoured&&facet>=1&&facet<=3&&c[2]<257)fitPanel(skin,normal,mid,facet,row,seed);
    }
   }
  }
  const inside=[x,rows[0][3],(rows[0][0]+rows.at(-1)[0])/2];
  cap(m,rings[0],side,0,inside);cap(m,rings.at(-1),top,0,inside);
 }
 keel(0,[[-115,31,33,-7],[-89,32,31,-10],[-65,30,30,-10],[-35,31,25,-5],
  [-28,33,32,0],[33,33,32,0],[45,29,25,-4],[58,36,29,3],[77,37,29,3],
  [96,37,21,-7],[122,27,18,-5],[147,24,19,-6],[175.7,21.5,20,-4.1],[205.5,16.2,25,-7.6],
  [226,12.5,27.5,-9.9],[244,9.4,30.5,-12.9],[258,5.4,25,-7.4],[266.825,1.4,17,.6]],plate,face,true);
 // Rear cooling leaves around the reactor and its flared exhaust skirt.
 cylinderZ(m,0,-6.9,-228.6,-188,39,22,shadow,32);
 cylinderZ(m,0,-6.9,-229.343,-224.5,47.715,46.5,plate,40);
 cylinderZ(m,0,-6.9,-218,-186,37.3,32.7,face,32);
 cylinderZ(m,0,-6.9,-195,-102,14,14,dark,24);
 for(const z of [-209,-201,-193]){
  const radius=38.4-(z+218)*.14;
  cylinderZ(m,0,-6.9,z,z+3,radius,radius-.42,dark,32);
  cylinderZ(m,0,-6.9,z,z+.8,radius+.3,radius+.22,z===-201?brass:edge,32);
 }
 for(const z of [-168,-139])cylinderZ(m,0,-6.9,z,z+4,32.8,32.8,steel,24);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,at=(r,z)=>[Math.cos(a)*r,-6.9+Math.sin(a)*r,z];
  tube(m,at(32,-187),at(35,-120),4,3.5,plate,8);
  tube(m,at(34,-121),at(29,-104),3.85,5,face,8);
  tube(m,at(31,-183),at(33,-124),1.2,1.2,edge,8);
  tube(m,at(36,-185),at(39,-120),1.1,1.1,dark,8);
  tube(m,at(36.9,-180),at(37.5,-166),.83,.83,glass,8,.53);
  for(const z of [-177,-152,-129]){
   const r=32+(z+187)*3/67;
   tube(m,at(r,z),at(r+.14,z+3),4.6,4.6,z===-152?rust:steel,8);
  }
 }
 // Sloped outrigger armour and the docking service doors set into the bow.
 for(const [x,w] of [[-32,17.944],[31.5,16.255]]){
  keel(x,[[71,7,6,-34],[81,w,7,-36],[147,w,6.5,-37.5],[169,w*.78,5.5,-35],[189,2,4,-30]],plate,face);
  // Tie the service skids to the belly with swept box spars. The gun
  // cradles above the forward hatches need a clear traverse at z=151.
  for(const z of [87,116,162]){
   tube(m,[x*.49,-14,z-8],[x,-37,z],5.2,4.4,shadow,8);
   tube(m,[x*.48,-14,z-6],[x,-37,z+2],3.9,3.9,steel,8);
  }
  for(const z of [91,108,126]){
   const center=x+Math.sign(x)*w*.28;
   box(m,[center,-30,z],[w*.58,4,15],dark);
   for(let i=-2;i<=2;i++){
    box(m,[center,-27.8,z+i*2.6],[w*.51,1.3,1.5],i===-2?brass:steel);
   }
  }
  // Keep the skids' outboard rub strips inside the surveyed beam.
  for(const z of [90,109,128]){
   const y=-36-(z-81)*1.5/66,outer=x+Math.sign(x)*(w-.18);
   box(m,[outer,y,z],[.48,3.4,16],dark);
   for(let k=-2;k<=2;k++){
    box(m,[outer,y,z+k*3],[.57,2.6,1.6],k===2?brass:steel);
   }
  }
  tube(m,[x,-32,164],[x,-31,178],2.8,1.7,shadow,8);
  tube(m,[x,-31,177],[x,-31,179],1.9,1.7,brass,8);
  tube(m,[x,-31,179],[x,-31,180],1.35,1.35,glass,8,.6);
 }
 keel(0,[[-44,10,2,-32],[-26,16,8,-38],[-16,19,9,-41],[20,19,9,-41],[37,14,6,-35]],face,plate);
 keel(0,[[-24,9,7,37],[-17,12,13,43],[-4,9,10,40],[6,6,6,36]],face,plate);
 // Forward telemetry and rangefinding decks straddle the bow battery.
 for(const z of [121,140,202,220,237]){
  const y=z<150?13:z<209?17:17.5,span=z<150?11:z<209?7:4;
  for(const side of [-1,1]){
   const x=span*.57*side;
   box(m,[x,y,z],[span*.9,3.3,15],dark);
   box(m,[x,y+1.9,z],[span*.82,1.4,13],steel);
   for(let n=-2;n<=2;n++){
    box(m,[x,y+2.8,z+n*2.3],[span*.68,.65,1.1],n===-2?brass:shadow);
   }
  }
 }
 // A pair of chart rooms around the armoured conning tower, with
 // alternating lit and dark glass. The top edge stays inside the survey.
 for(const [y,z,w,d] of [[43,-12,13,21],[54,-17,11,15]]){
  box(m,[0,y,z],[2*w,5,d],dark);
  box(m,[0,y-2.5,z],[2*w+1,1.1,d+1],plate);
  box(m,[0,y+2.7,z],[2*w+2,1.6,d+1.7],steel);
  box(m,[0,y+3.8,z],[2*w-2,1,d-1],plate);
  for(const side of [-1,1]){
   for(let k=-3;k<=3;k++){
    box(m,[side*w,y,z+k*d/8],[.36,2,d*.094],k===1?face:k%3?warm:glass,k===1?.02:.86);
    box(m,[k*w*.24,y,z+side*d*.5],[w*.18,2,.36],k===-2?glass:warm,.84);
   }
  }
 }
 for(const side of [-1,1]){
  tube(m,[side*6,57,-18],[side*6,63,-18],1.1,.35,steel,8);
  box(m,[side*6,63.3,-18],[.86,1,.86],side<0?'#ff6441':glass,.95);
 }
 tube(m,[0,57,-14],[0,61,-14],2,1.6,shadow,10);
 box(m,[0,61,-14],[7,1.9,1.8],edge);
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
