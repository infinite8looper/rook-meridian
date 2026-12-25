import {refineSkin} from './cast-subdivide.mjs';
import {eyes} from './tailor-layers.mjs';

const bell=t=>Math.exp(-t*t);
function fade(a,b,t){
 const q=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return q*q*(3-2*q);
}

// Smooth through the attachment without treating the cheek's far
// outline as ear. Each band is part of the original weighted topology.
function earWeights(body){
 const adj=body.vertices.map(()=>new Set());
 for(const f of body.triangles)for(const i of f)for(const j of f)if(i!==j)adj[i].add(j);
 let w=adj.map((_,i)=>+(i>=5412&&i<5544||i>=5564&&i<=5770||i>=12011&&i<12143||i>=12161&&i<=12367));
 for(let pass=0;pass<11;pass++)w=w.map((a,i)=>{
  let d=0;
  for(const j of adj[i])d+=w[j]-a;
  return a+.63*d/(adj[i].size||1);
 });
 return w;
}

function frame([x,y,z],ear){
 if(y<1400)return [x,y,z];
 const side=Math.sign(x),a=Math.abs(x);
 const jaw=bell((y-1536)/28)*fade(12,48,a)*fade(-2,50,z);
 const neck=fade(1390,1485,y)*fade(1552,1500,y);
 const cheek=bell((y-1575)/23)*fade(33,61,a)*fade(22,76,z);
 const brow=fade(1560,1625,y)*fade(1700,1640,y)*fade(30,68,a);
 const lobe=bell((y-1567)/12);
 return [x+side*(4.7*jaw+4.2*neck*fade(14,50,a)-2.2*cheek-3.5*brow-ear*(13.3-2.6*lobe)),
  y-ear*(5.3+2.4*lobe)-2*jaw,
  z+ear*(.23*(z-13)-6.5+6*lobe)+neck*(11.5*fade(-8,40,z)-7.1*fade(0,-34,z))];
}

// Shape corrections use the oblique-free mean of the two profiles.
// The chin in the first solve was about 9 px too far forward and
// the nose tip 7 px too low. Narrow the gonial angle independently.
function features([x,y,z],eyes){
 if(y<1430)return [x,y,z];
 const a=Math.abs(x),s=Math.sign(x);
 const outer=fade(22,55,a)*fade(0,42,z);
 const jaw=bell((y-1533)/31);
 const cheek=bell((y-1572)/23);
 const lobe=bell((y-1560)/16)*fade(51,66,a)*fade(38,19,z);
 const nasal=bell(a/13)*fade(104,122,z)*bell((y-1568)/15);
 const muzzle=fade(76,106,z)*fade(45,20,a);
 const chin=fade(66,101,z)*bell((y-1516)/17);
 const lip=bell((y-1543)/7)*fade(86,112,z)*fade(29,19,a);
 const corner=bell((a-19)/9)*bell((y-1543)/7)*fade(79,96,z);
 let dx=s*(-7.9*outer*jaw-2.6*outer*cheek-2.2*lobe),
  dy=5.85*nasal+lip*(.29*(1544-y)+1.1)-1.05*corner+1.8*chin+3.4*lobe,
  dz=-6.2*chin-2.85*bell((y-1530)/13)*muzzle-1.1*lip+1.7*corner+1.04*nasal-5.57*bell((y-1561)/4.5)*fade(115,125,z);
 // Two soft lid rolls over the fixed ocular inserts. Hold back the
 // inner corner and raise the lower lid toward the outer canthus.
 if(y>1584&&y<1630&&z>80){
  const [cx,cy,cz]=eyes[x>0?0:1],u=(x-cx)*s,v=y-cy;
  const rim=fade(0,8,z-cz)*fade(22,13,Math.abs(u))*fade(22,12,Math.abs(v));
  const upper=bell((v-4)/4),lower=bell((v+4.5)/4.2);
  const wing=bell((u-12)/4),tear=bell((u+11)/4);
  dx+=s*rim*(1.5*wing-1.45*tear);
  dy+=rim*(-.12*upper+.5*lower-.4*wing-.36*tear);
  dz+=rim*(.77*upper+.55*lower+.62*wing+.73*bell((v+9)/4));
  dz-=fade(5,16,u)*fade(42,25,u)*bell((v+1)/8)*fade(70,89,z)*5.2;
 }
 return [x+dx,y+dy,z+dz];
}

export function mairMouth(){
 const vertices=[],triangles=[];
 for(let i=0;i<=36;i++){
  const x=(i-18)*1.18;
  for(const h of [-3,3])vertices.push([x,1544.2+h-.005*x*x,111-.039*x*x]);
  const j=i*2;
  if(i)triangles.push([j-2,j,j+1],[j-2,j+1,j-1]);
 }
 return {kind:'mouth',layer:'base',name:'Mair Bell · lip recess',vertices,triangles};
}

export function mairSkin({body}){
 const weights=earWeights(body);
 const vertices=body.vertices.map((p,i)=>frame(p,weights[i]));
 const base=refineSkin({...body,vertices},([,y])=>y>1430?.61:null);
 const skin=refineSkin(base,([,y,z])=>y>1470&&z>-47?.56:null);
 skin.vertices=skin.vertices.map(p=>features(p,body.eyes));
 return [{...skin,kind:'skin',name:'Mair Bell · skin',layer:'base'},
  ...eyes(body.eyes.map(([x,y,z])=>[x,y-.25,z+1.64])).map(m=>({...m,name:'Mair Bell · '+m.name,layer:'base'}))];
}
