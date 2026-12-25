import {pigmentAt,pigmentIsland} from './cast-islands.mjs';

// Clean rectangles inside the native panels. The high-resolution
// rear-1 turn carries the twill, the elbow patch and the quilt pile.
export function guardUniformMaps(sheets,views){
 const result={};
 for(const [name,id,x,y,w,h]of [
  ['back','rear-1',189,281,36,43],['pad','rear-1',170,393,61,18],
  ['sleeve','rear-1',374,361,28,37],['elbow','rear-1',381,513,25,30],
  ['cuff','rear-1',246,557,35,11],['tab','body-1',172,159,39,8],
  ['flap','body-1',258,157,19,7],['metal','body-1',157,260,6,11],
  ['stand','face-1',185,444,41,21],['web','face-1',87,443,33,31],
  ['track','face-1',268,472,7,22]
 ]){
  const loop=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],sheet=sheets[id.split('-')[0]];
  const olive=['tab','web','metal'].includes(name);
  const map=pigmentIsland(sheet,views[id].cell,[loop],[],(r,g,b)=>olive?r>b+2:b>=r-1);
  result[name]={map,id,x,y,w,h};
 }
 return result;
}
export const guardUniformHelpers=[pigmentAt,pigmentIsland,guardUniformMaps];

export function guardUniformFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const atlas=sheets.guardUniform??=guardUniformMaps(sheets,views);
 const {sin,cos,abs,floor,min,max,exp}=Math;
 const tile=t=>abs(2*(t-floor(t))-1);
 const ease=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 const bell=t=>exp(-t*t);
 const take=[],dark=[25,24,29],colors={
  canvas:[49,49,56],quilt:[42,42,49],collar:[33,33,40],inside:[18,18,23],
  bound:[33,33,38],sewn:[78,76,76],welt:[46,46,54],web:[94,89,77],
  webEdge:[72,68,61],khaki:[123,117,101],loop:[39,39,44],
  brass:[124,113,87],hardware:[91,89,90],tooth:[68,67,67],zip:[34,34,39],
  rubber:[19,19,22],flap:[57,56,62],packet:[37,36,41],packetEdge:[26,25,29],
  shade:[37,35,32],reinforced:[52,53,62]
 };
 for(let i=0;i<ids.length;i++){
  if(!depth[i])continue;
  const mesh=meshes[ids[i]];
  if(mesh.layer!=='coat')continue;
  const p=4*i,kind=mesh.kind;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],a=abs(x);
  const fabric=colors[kind];
  const web=kind==='web'||kind==='webEdge'||kind==='khaki';
  const metal=kind==='hardware'||kind==='brass'||kind==='tooth';
  const arm=a>182;
  const key=web?z>82&&y<1369?'tab':'web':metal?kind==='brass'?'metal':'track':
   kind==='collar'?'stand':kind==='quilt'?'pad':kind==='packet'||kind==='flap'?'flap':
   kind==='welt'?'cuff':kind==='reinforced'?'elbow':arm?'sleeve':'back';
  const swatch=atlas[key];
  const u=x+.63*z+.026*y,v=y-.26*z+.029*x;
  const repeat=key==='web'?1.49:key==='flap'||key==='tab'?.41:.85;
  pigmentAt(swatch.map,swatch.x+(swatch.w-1)*tile(u*repeat/(2*swatch.w)),swatch.y+(swatch.h-1)*tile(v*repeat/(2*swatch.h)),take);
  const fine=tile(sin(33.71*floor(2*x)+53.67*floor(2*y)+17.31*floor(2*z))*17111)-.5;
  const weave=web?3.81*sin(6.22*v)+3.9*cos(6.67*u):2.03*sin(5.31*u+.82*v)*cos(4.92*v);
  const creases=2.22*cos(.127*u+.046*v+.47*cos(.109*x))*sin(.139*v-.083*u)+1.98*sin(.072*z+.084*x+.051*y);
  let shade=1;
  if(kind==='canvas'||kind==='quilt'){
   const buckle=bell((y-1083)/30)*ease(121,169,a);
   const waist=bell((y-1049)/14);
   const dart=bell((a-(z>0?131:146))/12)*ease(1321,1271,y);
   const webFoot=z<0?bell((a-112)/19)*ease(1044,1060,y):bell((a-112)/21)*ease(1370,1411,y);
   const pouch=z>20?ease(58,34,abs(x+98))*ease(1200,1224,y)*ease(1382,1351,y):0;
   const panel=z>20?bell((a-12)/9):0;
   const shoulder=arm?0:bell((y-1390)/54)*ease(98,157,a);
   const fold=arm?bell((y-922)/21)+.57*bell((y-1121)/45):0;
   shade-=.21*buckle+.15*waist+.14*dart+.33*webFoot+.43*pouch+.36*panel+.12*shoulder+.18*fold;
  }
  const light=pixels[p]/128;
  if(kind==='web'&&!arm&&a<149){
   if(y>1200&&y<1400&&z>66)shade*=.82;
   shade*=1-.31*bell((y-1226)/7)*bell((x+96)/21);
  }
  if(kind==='canvas')shade*=1-.29*bell((a-205)/19)*ease(1330,1421,y);
  if(kind==='collar')shade*=1-.35*ease(1411,1465,y)*ease(1470,1438,y);
  if(kind==='packet'||kind==='flap')shade*=1-.27*bell((y-1284)/5)-.26*bell((x+100)/12);
  const hard=metal?1.93*max(0,light-.73)**2:.09*max(0,light-.92);
  const lobe=(metal?.21+.97*light:web?.55+.51*light:.51+.57*light)+hard;
  const stitch=kind==='sewn'||kind==='khaki'?tile((v+.8*x+z)/4.21):1;
  for(let c=0;c<3;c++){
   const color=(fabric[c]+(take[c]-fabric[c])*(metal?.26:.41))*stitch+dark[c]*(1-stitch);
   pixels[p+c]=max(6,(color+weave+creases+fine*(web?20:13))*shade*lobe);
  }
 }
}
