// Independent charts from Kez 01. The polygons below use native cell
// positions relative to row 340, the top of the lower garment crop.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {project} from './reference-tailor.mjs';
import {digest} from './reference-set.mjs';
import {kezArt} from './kez-measure.mjs';

export function lowerCharts(views){
 const hashes=JSON.parse(readFileSync(join(kezArt,'reference.json'))).hashes;
 for(const key of ['body','rear'])if(digest(readFileSync(join(kezArt,key+'.png')))!==hashes[key])
  throw Error('Expected the Kez 01 '+key+' sheet');
 const {body,rear}=readShirtArt(kezArt);
 const shifts=p=>p.map(([x,y])=>[x,y+340]);
 const island=(id,...loops)=>pigmentIsland(body,views['body-'+id].cell,loops.map(shifts),[],
  (r,g,b)=>r-g>=4&&g-b>=3&&r-b<57&&r<165);
 const front=island(1,
  [[179,22],[317,22],[316,80],[323,90],[324,167],[321,196],[326,236],[322,309],[315,325],
   [281,318],[273,280],[271,195],[262,154],[248,69],[231,154],[222,207],[220,304],[212,324],
   [177,322],[166,287],[172,205],[176,150],[171,95],[178,70]]);
 const back=island(4,
  [[84,30],[220,30],[225,110],[223,150],[230,243],[227,329],[185,329],[177,297],[173,193],
   [164,147],[150,65],[134,152],[123,198],[121,302],[114,332],[76,332],[70,296],[75,220],[80,157],[77,88]]);
 const right=island(3,[[122,76],[155,44],[155,103],[194,104],[189,180],[169,270],[162,320],
  [115,326],[110,276],[117,185],[125,162]]);
 const left=island(5,[[91,103],[131,101],[134,46],[167,78],[172,159],[184,271],
  [175,328],[126,318],[111,224],[98,163]]);
 const toe=island(1,[[179,333],[205,335],[208,358],[168,358],[168,352]],
  [[285,334],[311,332],[330,351],[332,358],[286,357]]);
 const heel=island(4,[[76,341],[110,341],[109,355],[68,355]],
  [[188,341],[222,341],[229,355],[189,355]]);
 const bootR=island(3,[[112,340],[149,339],[169,327],[189,343],[210,347],[216,355],[196,360],[112,354]]);
 const bootL=island(5,[[72,346],[99,344],[116,327],[151,340],[176,341],[176,353],[84,361],[68,356]]);
 return {views,body:hashes.body,rear:hashes.rear,grain:rear,maps:{front,back,right,left,toe,heel,bootR,bootL}};
}

const clamp=x=>Math.max(0,Math.min(x,1));
const mirror=(x,n)=>Math.floor(Math.abs(Math.abs(x)%(2*n)-n));
export function lowerDye({maps,views,grain}){
 const {abs,sin,cos}=Math;
 const edge=[0,0,0],panel=[0,0,0];
 function sample(map,id,p,dst){
  const [u,v]=project(views['body-'+id],p);
  return pigmentAt(maps[map],u-.5,v-.5,dst);
 }
 const tone={flax:29,seam:-5,patch:2,fray:42,hem:-3,under:-36,trim:-15,wax:17,lace:-44,oxide:31,rubber:-24,tread:-34};
 return (mesh,x,y,z,light,pixels,i)=>{
  const {kind,layer}=mesh,boot=layer==='boots',right=x>0;
  const centre=boot?139+.107*(z+44):134-39*clamp((y-390)/335);
  const rise=clamp((y-715)/104),middle=boot?5:-56+68*clamp((y-210)/427);
  const front=z>middle;
  const p=[x,y,z];
  const dist=sample(boot?(front?'toe':'heel'):(front?'front':'back'),front?1:4,p,panel);
  const sideDist=sample(boot?(right?'bootR':'bootL'):(right?'right':'left'),right?3:5,p,edge);
  const width=abs(abs(x)-centre);
  let lateral=clamp((width-(boot?13:28))/(boot?28:38));
  lateral*=1-rise*clamp((136-abs(x))/25);
  lateral=Math.max(lateral,clamp(1-abs(z-middle)/(boot?47:43)));
  // Rear cell one supplies the rough fabric on its near thigh, plus
  // a separate worn leather swatch at the instep.
  const u=boot?309+mirror(.85*x+.38*z,37):286+mirror(x*.79+z*.47+4.7*sin(.086*y),76);
  const v=boot?1311+mirror(y*.95-z*.61,22):789+mirror(y*.83-.53*z+2.8*sin(.06*x+.04*y),89);
  const index=(grain.w*v+u)*4,a=grain.pixels;
  const grainValue=a[index]-.25*(a[index-8]+a[index+8]+a[index-8*grain.w]+a[index+8*grain.w]);
  const seed=sin(98.7*x+53.1*y+105.7*z)*835.1;
  const speck=(seed-Math.floor(seed)-.5)*7+grainValue*.89;
  let bias=tone[kind]||0;
  if(['flax','wax','fray'].includes(kind))bias+=12*sin((x+y+z)*1.21);
  if(kind==='under')bias=-36;
  const d=clamp((dist*(1-lateral)+sideDist*lateral)/9);
  // Buffing at the toes exposes a pale grain. The instep and the
  // recess under the heel counter stay much darker than the raw edge.
  const bell=t=>Math.exp(-t*t);
  if(boot){
   const toe=clamp((z-73)/43),heel=clamp((-z-62)/39);
   if(kind==='cap'||kind==='counter'||kind==='hide'){
    const wear=.67+.22*sin(.07*x+.091*y+.7*sin(z*.08))+.15*cos(z*.26-x*.13);
    const scratch=bell((x*.51+y+.32*z+1.8*cos(.3*z))%23/1.1);
    bias+=-12+toe*wear*(12+26*bell((y-45)/11))+
     heel*(wear*34*bell((y-30)/11)-9*bell((y-57)/9))+
     13*scratch-15*bell((y-21)/3)-12*bell((y-87)/14);
   }else if(kind==='rubber'||kind==='tread'){
    bias+=5*sin(x*.695+z*.62+y*.8)+12*bell((y-4)/2)+9*bell((y-15)/1.4);
   }
   if(mesh.name==='Welt piping')bias=-3+16*sin(y*2.4);
   if(kind==='lace')bias+=5*sin(x*.9+y*.8);
  }else{
   if(kind==='hem')bias+=12*sin(y*.3-.078*z)+6*sin(x*.42+z*.38);
   if(kind==='patch')bias-=9*bell((y-754)/8);
   if(kind==='seam')bias-=5;
   bias-=9*bell((y-875)/13);
   bias-=22*bell(x/18)*bell((y-754)/55);
   if(z<0)bias-=18*bell((y-737)/12)*bell(x/90);
   if(kind==='hem')bias-=7;
  }
  const shade=boot?.54+.6*light:.71+.37*light;
  for(let c=0;c<3;c++){
   const ref=(boot?72:79)-c*(boot?11:13);
   const sample=panel[c]*(1-lateral)+edge[c]*lateral;
   pixels[i+c]=(ref+(sample-ref)*(.92-.71*d)+bias+speck*(boot?.7:.78))*shade;
  }
 };
}
