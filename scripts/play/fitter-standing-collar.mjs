import {depthField} from './cast-strands.mjs';
import {cord} from './tailor-coat.mjs';
import {patternRow} from './cast-pattern.mjs';

const {PI,sin,cos,abs,min,max}=Math;
const mix=(a,b,t)=>a.map((p,i)=>p+(b[i]-p)*t);
const at=pts=>{
 const rows=pts.map((p,i)=>[i,...p]);
 return t=>patternRow(rows,t*(pts.length-1));
};

// Trace the nape from face-4, the stand from both profiles, then the
// small turn at the top of the zip in the frontal and oblique paintings.
const upper=at([[0,1541,-66],[40,1543,-58],[67,1541,-39],[75,1536,-3],
 [69,1527,40],[53,1514,73],[48,1487,88],[46,1466,95],[40,1427,105]]);
const lower=at([[0,1492,-87],[43,1495,-83],[85,1505,-69],[110,1509,-29],
 [108,1490,53],[103,1464,91],[102,1450,101],[73,1453,107],[48,1419,112]]);
const inside=at([[0,1514,-61],[37,1514,-56],[63,1516,-35],[74,1515,-2],
 [67,1514,38],[54,1503,62],[49,1461,74],[47,1444,86],[41,1425,99]]);
const lip=at([[0,1495,-78],[42,1493,-74],[84,1501,-62],[108,1505,-31],
 [104,1487,46],[105,1461,76],[101,1447,91],[73,1449,97],[45,1419,91]]);
const leaf=(u,v)=>{
 const [x,y,z]=mix(lower(u),upper(u),v);
 return [x+6*sin(PI*u)*sin(PI*v),y+2.9*sin(PI*v),z+sin(PI*v)*(14*u-6.2)];
};
const turned=(u,v,top)=>{
 const p=mix(leaf(u,top?1:0),top?inside(u):lip(u),v);
 p[1]+=(top?1.31:-2.1)*sin(PI*v);
 return p;
};
function reshape(m,outer){
 const label=m.name.replace(' · reverse',''),s=label.startsWith('Left')?-1:1;
 const key=label.replace(/^(Left|Right) /,'');
 const rounded=p=>p.map(x=>+x.toFixed(3));
 const grid=(n,h,at)=>m.vertices.map((_,i)=>{
  const [x,y,z]=at(i%(n+1)/n,Math.floor(i/(n+1))/h);
  return rounded([s*x,y,z]);
 });
 const tube=(fn,r)=>{
  const n=m.vertices.length/7;
  const points=Array.from({length:n},(_,i)=>{
   const [x,y,z]=fn(i/(n-1));
   return [s*x,y,z];
  });
  return cord(m.name,m.kind,m.layer,points,r).vertices.map(rounded);
 };
 // The old yoke stops beneath the low opening. Carry both rows
 // under the higher lapel, preserving their outer shoulder joins.
 if(key.startsWith('front yoke ')){
  const [v,r]=key.endsWith('fold')?[0,1.72]:key.endsWith('edge')?[.42,.71]:[.92,.51];
  return tube(t=>{
   const a=75+137*t,y=1406-48*t-8.31*sin(7.6*t)+v*7+53*(1-t)**2;
   return [a,y,outer(s*a,y)+1.12-.89*v];
  },r);
 }
 if(key==='collar leaf')return grid(88,20,leaf);
 if(key==='point return')return grid(88,7,(u,v)=>turned(u,v,false));
 if(key==='neck stand')return grid(88,7,(u,v)=>turned(u,v,true));
 if(key==='lapel edge')return grid(12,4,(u,v)=>mix(leaf(1,u),mix(lip(1),inside(1),u),v));
 if(key==='neck piping')return tube(u=>turned(u,.24,true),1.42);
 if(key==='collar fold')return tube(u=>leaf(u,0),1.28);
 if(key==='collar stitch')return tube(u=>leaf(u,.081),.55);
 if(key==='collar point')return tube(v=>leaf(1,v),1.04);
 if(key==='Fitter · knit inset'||key.startsWith('Inset '))return m.vertices.map(([x,y,z])=>{
  const t=(y-1335)/(54+.007*x*x);
  return rounded([x,y+60*t,z-23*t]);
 });
 return null;
}

export function fitterRefit(parts){
 const outer=depthField(parts.find(m=>m.kind==='drill'),([,y,z])=>z>0&&y>1310);
 return parts.map(m=>{
  if(m.layer!=='coat')return m;
  const vertices=reshape(m,outer);
  return vertices?{...m,vertices,earlier:m.vertices}:m;
 });
}
