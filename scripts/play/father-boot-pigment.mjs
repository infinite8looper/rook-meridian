import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

export const fatherBootColors=Object.fromEntries(['Nubuck','Guard','Rubber','Welt','Groove','Foam',
 'Edge','Thread','Mesh','Tongue','Lace','Metal','Strap'].map(name=>['shoe'+name,'#808080']));

// Native rear-1 and rear-2 coordinates in father 01. The small eyelet
// highlight supplies the metal tone only. It cannot identify an alloy.
export function fatherBootMaps(sheets){
 function patch(cell,region){
  const xs=region.map(p=>p[0]),ys=region.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
  const rect=[x+(cell-1)*543,y,Math.max(...xs)-x,Math.max(...ys)-y];
  const outline=region.map(([a,b])=>[a-x,b-y]);
  const map=pigmentIsland(sheets.rear,rect,[outline]);
  const sums=[0,0,0];
  for(let i=0;i<map.distance.length;i++)if(!map.distance[i]){
   for(let j=0;j<3;j++)sums[j]+=map.rgb[i*3+j];
  }
  return {...map,cell,region,rect,base:sums.map(x=>x/map.count)};
 }
 return {
  nubuck:patch(1,[[406,1347],[419,1335],[422,1330],[430,1331],[426,1336],[420,1340],[414,1352],[404,1353]]),
  mesh:patch(1,[[315,1329],[332,1326],[348,1320],[341,1329],[338,1338],[325,1344]]),
  guard:patch(1,[[292,1329],[303,1331],[319,1348],[305,1349],[291,1341]]),
  strap:patch(2,[[151,1334],[156,1331],[167,1348],[163,1351]]),
  foam:patch(1,[[270,1345],[285,1344],[299,1352],[298,1357],[279,1351],[269,1352]]),
  welt:patch(2,[[211,1356],[231,1346],[250,1345],[254,1349],[234,1351],[214,1361]]),
  rubber:patch(1,[[268,1363],[283,1363],[301,1374],[300,1380],[286,1377],[277,1369],[267,1370]]),
  tread:patch(2,[[106,1372],[119,1373],[117,1379],[104,1377]]),
  lace:patch(1,[[377,1304],[379,1305],[381,1309],[380,1310],[377,1307]]),
  eyelet:patch(1,[[374,1300],[376,1301],[377,1304],[375,1304],[374,1302]])
 };
}

export function fatherBootFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S=0,C=1){
 if(!textured||!sheets.rear)return;
 const m=sheets.fatherBoot??=fatherBootMaps(sheets);
 const chart={shoeNubuck:m.nubuck,shoeMesh:m.mesh,shoeGuard:m.guard,shoeStrap:m.strap,
  shoeMetal:m.eyelet,shoeThread:m.welt,shoeRubber:m.rubber,shoeLace:m.lace,shoeTongue:m.nubuck,
  shoeFoam:m.foam,shoeWelt:m.welt,shoeGroove:m.foam,shoeEdge:m.guard};
 const atlas=meshes.map(mesh=>mesh.layer==='lower'&&chart[mesh.kind]);
 const {sin,cos,abs,min,max,floor}=Math;
 const sat=x=>max(0,min(1,x)),sample=[0,0,0];
 const mirror=(x,n)=>n-abs(abs(x)%(n*2)-n);
 for(let i=0;i<w*h;i++){
  if(!depth[i]||!atlas[ids[i]])continue;
  const map=atlas[ids[i]],kind=meshes[ids[i]].kind;
  const k=i*3,x=xyz[k],y=xyz[k+1],z=xyz[k+2],p=i*4;
  const u=.86*z+.46*x,v=y+.32*x-.19*z;
  pigmentAt(map,mirror(.53*u+.27*v,map.w-1),mirror(.61*v-.26*u,map.h-1),sample);
  // Local sample size damps the open cells of the webbing at distance.
  const step=ids[i+1]===ids[i]?Math.hypot(x-xyz[k+3],y-xyz[k+4],z-xyz[k+5]):1;
  const detail=sat((2-step)/1.7);
  const hash=sin(7.69*floor(u*2.45)+25.31*floor(v*2.7)+75.33*floor(x*2.16))*32719;
  const speck=(hash-floor(hash)-.5)*(.34+.66*detail);
  // Short contact shadows under the actual sewn edges, laces and
  // tread. Scale the sampling radii down in the registered full turns.
  let shade=0;
  const radius=min(5,max(1,Math.round(1.47/max(.25,step))));
  const range=1/depth[i];
  for(const j of [i-radius,i+radius,i-radius*w,i+radius*w]){
   if(!depth[j]||!atlas[ids[j]]||ids[j]===ids[i]||abs(i%w-j%w)>radius)continue;
   const rise=range-1/depth[j];
   shade+=sat((rise-.48)/2.7)*sat((18-rise)/7);
  }
  const key=pixels[p]/128;
  const dust=.5+.29*cos(.165*v-.13*u)+.19*sin(.43*u+.3*v);
  let gain=.34+.75*key,wear=0,grain=.15,relief=.49;
  if(kind==='shoeMesh'){
   const hole=(1+cos(2.53*u+1.41*v))*(1+cos(2.68*v-1.1*u));
   gain*=1+(.95-hole)*.127*detail;
   grain=.24;
  }else if(kind==='shoeGuard'||kind==='shoeRubber'){
   const scuff=max(0,sin(1.2*v+.23*u+sin(.59*u))-.68);
   wear=dust*(.02+.04*detail+scuff*.28);
   if(kind==='shoeRubber'){
    const ground=sat((13-y)/9);
    gain*=.96-.09*ground;
    wear*=.55;
    for(let j=0;j<3;j++)sample[j]+=ground*(m.tread.base[j]-map.base[j]);
   }
  }else if(kind==='shoeMetal'){
   gain=.15+.66*key+3.92*max(0,key-.91);
   relief=.17;
  }else if(kind==='shoeLace'){
   gain*=1.17+.27*sin(2.66*x+1.21*y+2.62*z)*detail;
   wear=detail*max(0,sin(1.3*u+.64*y)-.69);
  }else if(kind==='shoeFoam'||kind==='shoeWelt'||kind==='shoeGroove'){
   gain*=kind==='shoeGroove'?.69:kind==='shoeWelt'?1.16:.98;
   grain=.084;
   relief=.34;
  }else{
   if(kind==='shoeStrap')gain*=1.13;
   if(kind==='shoeThread')gain*=1.12;
   if(kind==='shoeTongue')gain*=.88;
   wear=.12*dust;
   grain=.22;
  }
  for(let j=0;j<3;j++){
   const color=map.base[j]+relief*(sample[j]-map.base[j]);
   pixels[p+j]=(color+wear*(m.foam.base[j]-color))*gain*(1+grain*speck)*(1-.132*shade);
  }
 }
}

export const fatherBootHelpers=[pigmentIsland,pigmentAt,fatherBootMaps];
