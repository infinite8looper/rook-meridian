// Five pairs of eyelets are particularly clear on the near boot in
// rear-1. The pointed quarter, arched counter and rolled vamp seam
// follow the overlapping panels in body-3 and body-5.
import {grid} from './tailor-coat.mjs';
import {patternRow} from './cast-pattern.mjs';
import {mairBootPoint} from './mair-boots.mjs';
const {PI,cos,sin,abs,min,max}=Math;
const springs=[
 [.31,85],[.45,82],[.65,78],[.91,79],[1.2,77],[1.5,68],
 [1.73,55],[1.92,42],[2.09,28]
];
const counter=[[0,31],[.09,55],[.28,73],[.48,83],[.71,88],[1,89]];
function front(y){return .299+.055*cos(.054*y)}
function station(a){return patternRow(springs,a)[0]}
function wrap(m,n){
 const map=i=>i-Math.floor(i/(n+1))-(i%(n+1)===n?n:0);
 m.triangles=m.triangles.map(t=>t.map(map));
 m.vertices=m.vertices.filter((_,i)=>i%(n+1)!==n);
 return m;
}

export function mairBootDetails(s){
 const out=[],name=s>0?'Right boot · ':'Left boot · ';
 function panel(label,kind,n,h,fn,flip=false){
  const m=grid(name+label,kind,'lower',n,h,(u,v)=>mairBootPoint(s,...fn(u,v)),flip!==(s<0));
  out.push(m);
  return m;
 }
 panel('tongue','bootTongue',22,30,(u,v)=>{
  const y=83+75*v+6*(1-v)*(2*u-1)**2;
  return [(2*u-1)*(front(y)-.018),y,1.47+.13*sin(y*.53)+2.41*min(1,v*11)*sin(PI*u)];
 });
 panel('toe cap cord','bootBinding',64,4,(u,v)=>{
  const t=2*u-1;
  return [1.23*t,73.5-18*t*t-27*t**6+v*1.25,1.01+.88*sin(PI*v)];
 });
 panel('shaped counter','bootCounter',64,28,(u,v)=>{
  const t=1-abs(2*u-1),high=patternRow(counter,t)[0];
  return [2.11+u*(2*PI-4.22),27+v*(high-27),1.35+.2*sin(PI*v)];
 });
 panel('counter piping','bootWelt',72,4,(u,v)=>[
  2.11+u*(2*PI-4.22),patternRow(counter,1-abs(2*u-1))[0]-v*2.25,1.97+.53*sin(PI*v)
 ],true);
 panel('rear stitch','bootThread',4,32,(u,v)=>[PI+.024*(2*u-1),90+67*v,.41+.42*sin(PI*u)]);
 for(const e of [-1,1]){
  const edge=e>0?'outer ':'inner ';
  const at=(u,v)=>{
   const a=.31+1.77*u,low=station(a),y=low+(158-low)*v;
   return [e*(a+(front(y)-.31)*(1-u)**3),y];
  };
  panel(edge+'quarter','bootQuarter',44,36,(u,v)=>[...at(u,v),1.19+.28*sin(PI*v)],e<0);
  panel(edge+'vamp welt','bootBinding',66,4,(u,v)=>[...at(u,.012+.022*v),1.98+.56*sin(PI*v)],e<0);
  panel(edge+'eyelet facing','bootBinding',10,44,(u,v)=>{
   const y=88+67*v;
   return [e*(front(y)+.016+.275*u),y,2.2+.27*sin(PI*u)];
  },e<0);
  panel(edge+'facing thread','bootThread',3,38,(u,v)=>{
   const y=87.5+66*v;
   return [e*(front(y)+.291+.022*u),y,2.72+.34*sin(PI*u)];
  },e<0);
  for(let i=0;i<5;i++){
   const y=92+i*11.1,a=front(y)+.151;
   const profile=[[0,4.45,2.78],[.18,4.38,3.43],[.53,3.41,4.08],[.74,2.82,3.94],[1,2.37,2.88]];
   wrap(panel(edge+'eyelet '+(i+1),'bootBrass',16,5,(u,v)=>{
    const [r,d]=patternRow(profile,v);
    return [e*(a+r*cos(PI*2*u)/51),y+r*sin(PI*2*u)*.74,d];
   },e<0),16);
  }
 }
 // Tubes in the curved facing coordinates. Distinct over and under
 // levels keep the two laces separate at each crossing.
 function lace(label,side,y0,y1,over){
  wrap(panel(label,'bootLace',8,30,(u,t)=>{
   const a=PI*2*u,w=sin(PI*t);
   const l=y0+(y1-y0)*t;
   const y=l+1.89*cos(a)*(.29+.71*w)+.74*sin(t*2*PI)*w;
   const d=3.9+2.42*min(1,9*w)-.9*w+(over?3.31:.18)*w*w+1.19*sin(a)*(.76+.24*w);
   return [side*(front(l)+.151)*(1-2*t),y,d];
  },side>0),8);
 }
 lace('bar lace',1,90.93,90.93,false);
 for(let i=0;i<4;i++)for(const side of [1,-1]){
  const y=92+i*11.1;
  lace((side>0?'cross over ':'cross under ')+(i+1),side,y+.92,y+10.18,side>0);
 }
 return out;
}
