// Additional returns at the open shirt for father 07. All points are
// measured in the frozen 04 stance and match the existing 05 folds.
import {fatherRow} from './father-shirt.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {grid} from './tailor-coat.mjs';
import {seam} from './senet-stitch.mjs';

const {sin,cos,PI}=Math;
const mix=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t);

// Replace the old returns and neckbands with the joined facing. The
// original lapels tuck beneath the new roll up to y=1409 mm. Above it
// they would stick through the checks in the opposite oblique view.
export function fatherCollarBase(parts){
 return parts.filter(m=>!/^(Right|Left) (checked return|neckband)( inside)?$/.test(m.name)).map(m=>
  /^(Right|Left) (storm collar( inside)?|lapel edge .*)$/.test(m.name)?trimPanel(m,(x,y)=>1409-y):m);
}

// Share the mesh along each pattern line, including the top roll and
// the turn under the lapel. This also shares the smooth edge normals.
function joinPanels(panels,name,kind,layer){
 const indices=new Map(),vertices=[],triangles=[];
 for(const panel of panels){
  const ids=panel.vertices.map(p=>{
   const key=p.map(v=>Math.round(1e6*v)).join('/');
   if(!indices.has(key))indices.set(key,vertices.push(p)-1);
   return indices.get(key);
  });
  for(const t of panel.triangles)triangles.push(t.map(i=>ids[i]));
 }
 return {name,kind,layer,vertices,triangles};
}

export function fatherCollar(){
 const pieces=[],shirt=[];
 function add(p){
  pieces.push(p,{...p,name:p.name+' inside',kind:p.layer==='coat'?'lining':p.kind,
   triangles:p.triangles.map(([a,b,c])=>[a,c,b])});
 }
 for(const s of [1,-1]){
  const side=(s>0?'Right':'Left')+' ',lapel=[];
  function edge(name,kind,n,fn,r,layer='shirt'){
   pieces.push(seam(side+name,kind,layer,n,fn,r));
  }
  // Curl the checked stand inwards at the back of the neck. Leave
  // space for the edge of the jacket above the rear of this band.
  const stand=(u,v,d=0)=>{
   const lower=patternRow([[0,74,1457,46],[.21,87,1468,31],[.45,104,1489,-8],
    [.67,84,1489,-52],[.85,46,1489,-70],[1,0,1489,-74]],u);
   const top=patternRow([[0,57,1471,68],[.21,66,1498,45],[.45,77,1506,0],
    [.67,64,1509,-38],[.85,33,1510,-55],[1,0,1510,-59]],u);
   const [x,y,z]=mix(lower,top,v);
   const radius=d+2.3*sin(v*PI);
   return [s*(x+radius*sin(PI*(1-u)*.75)),y,z-radius*cos(PI*(1-u)*.75)];
  };
  shirt.push(grid(side+'stand','checkCollar','shirt',72,14,stand,s<0));
  edge('checked stand fold','checkCollar',112,u=>stand(u,1),1.05);
  // The lower edge of the placket feeds behind the 05 button tab.
  // Turn the side into the opening above it to hide the cut selvage.
  const placket=(u,v,d=0)=>{
   const q=(v-.2)/.8;
   const inside=q<0?patternRow([[0,.5,1373,92],[.1,7,1382,100],[.2,16,1393,106]],v):
    [16+41*q,1393+78*q,106-38*q+10.2*sin(PI*q)];
   const outside=patternRow([[0,3,1373,90],[.2,30,1380,83],[.48,54,1408,70],
    [.82,71,1441,65],[1,74,1457,46]],v);
   const [x,y,z]=mix(inside,outside,u);
   const fullness=6*sin(PI*v)**2;
   const q1=2.3*sin(PI*u)*Math.SQRT1_2;
   return [s*(x-fullness*sin(PI*u)+q1*v**4),y,z+1.5*sin(PI*u)*(1-v**4)+q1*v**4+d];
  };
  shirt.push(grid(side+'V facing','checkCollar','shirt',14,70,placket,s<0));
  edge('V lip','checkCollar',84,t=>placket(0,t),.81);
  // Pick up both storm leaves at the 05 turn seam. Raise the edge out
  // of the waterproof where the upper part used to disappear inside.
  const roll=(u,v,d=0)=>{
   const t=.36+.64*v;
   const inner=patternRow([[0,34,1280,160],[.36,61,1371,132],[.68,78,1442,100],[1,79,1503,17]],t);
   const outer=patternRow([[0,72,1311,151],[.36,164,1396,104],[.68,128,1443,64],[1,113,1498,-38]],t);
   const [base,height,z]=mix(inner,outer,u);
   const x=base-(1-u)**2*5.2*sin(.62*v*PI)**2+u*u*9.5*Math.exp(-(((v-.26)/.2)**2))*sin(v*PI)**.74;
   const y=height+2.6*sin(u*PI)+1.8*s-7.1*Math.exp(-(((t-.39)/.16)**2))*u-5*(1-u)*v**3;
   const field=fatherRow(y,true);
   let lo=24,hi=165;
   for(let j=0;j<14;j++){
    const mid=(lo+hi)/2;
    if(field(s*x,mid)>0)hi=mid;else lo=mid;
   }
   const rim=hi+4.3;
   const edge=z+9*sin(u*PI)+6.2*sin(9*t+u)+8.6*Math.exp(-(((t-.45)/.24)**2));
   const h=Math.max(edge+2,rim)+Math.max(0,15-Math.abs(rim-edge-2))**2/60;
   const fade=Math.min(1,v/.21),weight=fade*fade*(3-2*fade);
   return [s*x,y,h*weight+(edge-.63)*(1-weight)+d];
  };
  lapel.push(grid(side+'roll','shellCollar','coat',28,65,roll,s<0));
  for(const t of [.01,.063,.945,.993])edge('roll seam '+t,'stitch',72,u=>roll(t,u,1),t>.99?1.28:.5,'coat');
  const fold=(u,v)=>{
   const [x,y,z]=roll(u,1);
   return [x,y+1.7*sin(PI*v)-4*v,z-9*v];
  };
  lapel.push(grid(side+'tip','shellCollar','coat',28,8,fold,s<0));
  for(const k of [0,1]){
   const facing=(u,v)=>{
    const [x,y,z]=roll(k,v);
    return [x,y+1.7*sin(PI*u)*v**6-4*u*v**6,z-u*(2+7*v)];
   };
   lapel.push(grid(side+'facing '+k,'shellCollar','coat',8,65,facing,(k===1)===(s<0)));
  }
  add(joinPanels(lapel,side+'lapel roll','shellCollar','coat'));
  edge('roll edge','stitch',45,u=>fold(u,.17),.76,'coat');
 }
 add(joinPanels(shirt,'Folded V facing and stand','checkCollar','shirt'));
 return pieces;
}
