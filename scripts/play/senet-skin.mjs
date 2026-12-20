// Undressed anatomy. All measurements in the standing solve's 1743 unit
// space. The tied hair is outside these bounds.
import {eyes} from './tailor-layers.mjs';
import {refineSkin} from './cast-subdivide.mjs';
const {exp,abs,sign,sin,cos,hypot}=Math;
const bell=x=>exp(-x*x);
const smooth=t=>{const u=Math.min(1,Math.max(0,t));return u*u*(3-2*u)};

// Offset between the donor render and Senet's two outer profile picks
// from forehead to chin, after lifting the bridge and nose tip. Do not
// push the whole head forward to match the projecting lips.
const profile=[
 [1641,0],[1619,.6],[1608,.6],[1595,2.7],[1584,.1],
 [1574,-.3],[1559,3.89],[1549,5.28],[1543,1.39],[1536,-6.78],[1530,-4.53],
 [1522,.8],[1518,.56],[1511,-1.1],[1504,1.66],[1497,.02],
 [1491,1.24],[1481,2.6],[1474,-.8],[1465,0]
];
function offset(y){
 let sum=0,total=0;
 for(const [h,d] of profile){
  const k=bell((y-h)/(h>1550?6.2:4.7));
  sum+=k*d;total+=k;
 }
 return sum/(total+.001);
}

function cranium([x,y,z],axis){
 if(y<1390)return [x,y,z];
 const a=abs(x-axis),side=sign(x-axis);
 const jaw=bell((y-1503)/24)*smooth((z-14)/39);
 const chin=bell((y-1481)/18)*smooth((z-48)/42);
 const neck=smooth((1507-y)/41)*smooth((y-1390)/52)*smooth((65-z)/29);
 const ridge=bell((y-1595)/8)*bell((a-21)/19)*smooth((z-84)/19);
 const cheek=bell((y-1550)/16)*bell((a-46)/20)*smooth((z-40)/34);
 const bridge=bell((y-1542)/18)*bell(a/14)*smooth((z-99)/24);
 const mouth=bell((y-1510)/12)*bell(a/26)*smooth((z-83)/24);
 const edge=bell((y-1502)/11)*bell((a-54)/16)*smooth((z-12)/30);
 const ear=smooth((a-59)/28)*smooth((50-z)/30)*smooth((z+48)/39)
  *smooth((1619-y)/36)*smooth((y-1494)/28);
 const tip=ear*bell((y-1529)/11);
 const earTop=ear*bell((y-1582)/13);
 const dx=-(9.1*ear+1.7*tip)+.46*edge+.006*a*jaw
  -.024*a*neck+1.25*cheek+1.39*chin*bell((a-26)/14);
 const dy=2.69*bell((y-1569)/6)*bell(a/10)*smooth((z-107)/13)-1.57*bridge+.32*mouth+1.43*chin-1.42*tip+.9*earTop;
 const span=15+9*bell((y-1592)/24)+10*bell((y-1497)/34);
 const philtrum=bell((y+dy-1534)/4.8)*bell(a/8)*smooth((z-110)/16);
 const dz=-4.46*philtrum+offset(y+dy)*bell(a/span)*smooth((z-82)/26)+1.7*cheek+1.1*ridge
  -.9*jaw*bell((a-45)/12)-6*ear+1.65*tip;
 const lip=bell((y-1507)/5)*bell((a-2)/18)*smooth((z-102)/16);
 const jawline=bell((y-1503)/26)*smooth((a-18)/30)*smooth((82-z)/48);
 return [x+side*(dx-1.48*jawline),y+dy-.18*lip,z+dz+1.23*lip];
}

function orbit([x,y,z],centres){
 const [cx,cy,cz]=centres[x>0?0:1];
 const side=sign(cx),u=(x-cx)*side,v=y-cy,w=z-cz;
 if(w< -4||abs(v)>26||abs(u)>25)return [x,y,z];
 const rim=bell((v/10)**2)*smooth((w+4)/12)*smooth((25-abs(u))/6);
 const angle=rim*(.253*bell((u-11.7)/6.9)-.19*bell((u+10.5)/5.2));
 const dx=u*(cos(angle)-1)+w*14.8/16*sin(angle);
 const dz=w*(cos(angle)-1)-u*16/14.8*sin(angle);
 const dy=.75*bell((u-10)/6)*bell(v/5)-.82*bell((u+10)/5)*bell(v/6);
 const upper=1.88*bell((v-4.91)/3.2)*bell(u/9)*smooth((w-5)/8);
 const lower=.48*bell((v+4.62)/2.22)*bell((u+1)/8)*smooth((w-5)/8);
 return [x+side*dx,y+dy*rim,z+dz+upper+lower];
}

export function senetSkin({body}){
 const axis=(body.eyes[0][0]+body.eyes[1][0])/2;
 // Lift only the first two inner rows on the upper lip. The first
 // Senet solve had 16 crossings inside the closed mouth.
 const vertices=body.vertices.slice();
 for(const [i,d] of [[520,.87],[521,.75],[7267,.75],[522,.43],[7268,.43],
  [537,.61],[538,.45],[7282,.45],[539,.29],[7283,.29]]){
  const [x,y,z]=vertices[i];
  vertices[i]=[x,y+d,z];
 }
 const skin=refineSkin({...body,vertices},([,y])=>y>1430 ? .58 : null);
 const centres=body.eyes.map(p=>cranium(p,axis));
 return [{...skin,layer:'base',name:'Senet • anatomical surface',kind:'skin',
  eyes:centres,vertices:skin.vertices.map(p=>orbit(cranium(p,axis),centres))},
 ...eyes(centres).map(m=>({...m,name:'Senet • '+m.name,layer:'base'}))];
}

// A recessed oral surface behind the inner lip seam prevents glimpses of
// the back of the neck through the narrow central opening.
export function senetMouth(){
 const vertices=[],triangles=[];
 for(let i=0;i<=18;i++){
  const u=i/9-1;
  for(const v of [-1,1])vertices.push([-1.37+24*u,1509+4*v,115-13*u*u]);
  if(i){
   const a=i*2;
   triangles.push([a-2,a,a-1],[a,a+1,a-1]);
  }
 }
 return {name:'Senet • inner mouth',layer:'base',kind:'throat',vertices,triangles};
}
