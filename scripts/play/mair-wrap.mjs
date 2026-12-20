import {grid,cord} from './tailor-coat.mjs';
import {patternRow} from './cast-pattern.mjs';
import {mairBibFront,mairBibWidth} from './mair-apron.mjs';
import {ramp} from './mair-knit.mjs';

const {PI,sin,cos,abs,max,min,sqrt}=Math;
const lerp=(a,b,t)=>a+(b-a)*t;
const panel=(name,kind,w,h,fn,flip)=>grid('Mair · '+name,kind,'apron',w,h,fn,flip);
export function seam(name,fn,n=48,r=.89,kind='wax'){
 return cord('Mair · '+name,kind,'apron',Array.from({length:n+1},(_,i)=>fn(i/n)),r);
}
// Rolled lip, inset and worn centre. Offset is relative to the
// supporting cloth. Facing determines whether the fastening is at back.
export function snap(name,fn,x,y,r,face=1,kind='brassBell'){
 const profile=[[0,1,.1],[.2,1,.5],[.42,.91,.73],[.58,.77,.77],[.69,.68,.57],[.78,.51,.49],[1,.05,.55]];
 return panel(name,kind,32,9,(u,v)=>{
  const [d,h]=patternRow(profile,v),a=2*PI*u;
  const p=x+r*d*cos(a),q=y+r*d*sin(a);
  return [p,q,fn(p,q)+face*r*h*.64];
 },face<0);
}

const drape=[
 [430,244,-166,189],[540,232,-152,177],[675,222,-138,165],
 [760,215,-131,161],[820,212,-134,161],[883,204,-136,162],
 [950,186,-120,169],[1020,173,-99,171],[1075,160,-91,169]
];
const tail=y=>.006+.305*ramp(1074,446,y);
const bound=y=>PI-tail(y);
const hem=t=>448+3.1*sin(1.7*t)+4.7*sin(3*t)+1.2*cos(10*t)+3*sin(2.2*t+1);
function roll(a,b){return .5*(a+b+sqrt((a-b)**2+9))}

// Keep Cartesian placement on the bib while the skirt drapes around
// the hips. The two tails open to reveal the older knitted layer.
export function leather(t,y,d=0){
 const [rx,b,f]=patternRow(drape,y);
 const g=cos(t),a=sin(t),c=(b+f)*.5;
 const wave=(2*sin(t*8+y*.003)+1.2*cos(17*t-y*.011)+.78*sin(37*t+.021*y))*(.24+.76*ramp(1030,480,y));
 const x=(rx+wave+d)*a*(1+.13*g*g);
 let z=c+((f-b)*.5+wave+d)*g*(1+.18*a*a);
 if(g>.04&&y>875){
  const w=mairBibWidth(max(1025,y));
  const over=mairBibFront(x,max(1025,y))+5.4+d-((max(0,abs(x)-w))**2)*.105;
  const q=ramp(875,1030,y)*ramp(.04,.51,g);
  z=lerp(z,roll(z,over),q);
 }
 return [x,y,z];
}

// Turn the hide under along the exposed edge. The inner face remains
// visible from the opposing side of the vent and below the knee.
export function folded(name,kind,w,h,fn,thickness,flip=false){
 const outer=panel(name,kind,w,h,fn,flip);
 const inner=panel(name,kind,w,h,(u,v)=>fn(u,v,-thickness),!flip);
 const {vertices,triangles}=outer,n=vertices.length;
 for(const p of inner.vertices)vertices.push(p);
 for(const t of inner.triangles)triangles.push(t.map(i=>i+n));
 const join=(a,b)=>{
  if(flip)[a,b]=[b,a];
  triangles.push([b,a,a+n],[b,a+n,b+n]);
 };
 const k=h*(w+1);
 for(let x=0;x<w;x++){join(x,x+1);join(k+x+1,k+x)}
 for(let i=0;i<k;i+=w+1){join(i+w,i+2*w+1);join(i+w+1,i)}
 return outer;
}

export function mairWrap(){
 const parts=[],add=(...p)=>parts.push(...p);
 const bib=(u,v,d=0)=>{
  const y=lerp(1038,1298,v),x=mairBibWidth(y)*(2*u-1);
  return [x,y,mairBibFront(x,y)+d];
 };
 const waist=t=>1074+1.8*sin(t*2+.5);
 const skirt=(u,v,d=0)=>{
  const a=2*u-1,t=a*1.415,y=lerp(hem(t),waist(a*PI),v);
  return leather(t,y,d);
 };
 add(folded('apron breast','hide',68,68,bib,2.45),
  folded('front apron','hide',116,108,skirt,1.9),
  seam('top fold',u=>bib(u,.975,1.35),56,1.05),
  seam('bound edge',u=>skirt(u,.006,1.85),340,1.55,'hideBand'),
  seam('skirt hem',u=>skirt(.01+.98*u,.043,1.55),332,1),
  seam('front belt stitch',u=>skirt(.24+.52*u,.99,2.45),96));
 for(const s of [-1,1]){
  const side=s>0?'right':'left';
  const back=(u,v,d=0)=>{
   const h=lerp(2.215,bound(445),u);
   const y=lerp(hem(h*s),1075,v);
   return leather(s*lerp(2.215-.11*v,bound(y),u),y,d);
  };
  const hip=(u,v,d=0)=>back(.034+u*.918,.492+.335*v,d+4.5+3.4*sin(u*PI)*sin(v*PI));
  add(folded(side+' back apron','hide',52,108,back,1.9,s<0),
   seam(side+' back hem',u=>back(.035+.93*u,.044,1.7),52),
   seam(side+' back flank',v=>back(.027,.91*v,1.68),120),
   seam(side+' front flank',v=>skirt(.5+s*.488,.054+.85*v,1.65),120),
   panel(side+' rear hip pocket','hidePocket',40,44,hip,s<0),
   panel(side+' back return','hideBand',40,5,(u,v)=>hip(u,.91+.09*v,2.3),s<0),
   seam(side+' back welt',u=>hip(u,.951,4),48),
   seam(side+' bottom thread',u=>hip(.03+.94*u,.023,1.7),48),
   ...[.02,.98].map(u=>seam(side+' pocket rail '+u,v=>hip(u,.04+.86*v,1.7),42)));
  add(seam(side+' bib',v=>bib(.5+s*.475,.155+v*.81,1.4),66),
   seam(side+' vent',v=>back(.978,.014+.905*v,1.65),144,1.14));
  const pouch=(u,v,d=0)=>{
   const t=.279+u*1.07;
   const y=lerp(802+3*sin(3*u),1005+3*u,v)-7*ramp(.8,1,u);
   return leather(s*t,y,3+7*sin(PI*u)*sin(PI*v)+d);
  };
  add(panel(side+' hip pocket','hidePocket',56,44,pouch,s<0),
   panel(side+' returned lip','hideBand',56,6,(u,v)=>pouch(u,.91+.09*v,2),s<0),
   seam(side+' welt',u=>pouch(.02+.96*u,.934,3.6)),
   seam(side+' lower welt',u=>pouch(.02+.96*u,.021,1.8)),
   seam(side+' near edge',v=>pouch(.022,.035+.865*v,1.6)),
   seam(side+' far edge',v=>pouch(.975,.035+.865*v,1.6)),
   panel(side+' bias reinforcement','hideBand',28,5,(u,v)=>pouch(.03+.6*u,.85-.4*u+.052*v,1.85),s<0),
   seam(side+' bias thread',u=>pouch(.04+.58*u,.869-.39*u,3.22)));
  const belt=(u,v,d=0)=>{
   const t=lerp(1.03,PI-.004,u),y=1035+35*v+2*sin(t*4);
   return leather(s*t,y,4.3+d);
  };
  add(folded(side+' waist strap','hideBand',88,8,belt,2,s<0),
   ...[.11,.88].map(v=>seam(side+' belt '+v,u=>belt(u,v,1.4),92)));
 }
 return parts;
}
