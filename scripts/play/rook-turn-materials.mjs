// Fit the open cuff and exposed skin in model space. The original
// arm portrait spans too few texels to carry detail around the elbow.
import {bakeCloth,bounce,swatch} from './rook-lapel.mjs';
import {transformSurface} from './studio-volume.mjs';
import {clothStats} from './rook-drape.mjs';
import {backLeather,splitBack} from './rook-back-panel.mjs';
import {bandCrossings} from './rook-band-check.mjs';
import {grain} from './rook-canvas.mjs';

const smooth=(a,b,x)=>{
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return t*t*(3-2*t);
};
const bell=(x,w)=>Math.exp(-((x/w)**2));

function forearm(x,y,z,p,i){
 const low=smooth(1110,899,y);
 const u=x-218-20*low,v=z+35-61*low;
 const t=Math.atan2(v,u);
 const pores=grain(x*.89,y*.92,z*.89);
 const spots=grain(x*.19,y*.17,z*.19);
 const warm=grain(x*.063,y*.047,z*.063);
 // The two raised lines diverge toward the elbow and taper out before
 // reaching the printed band. Offset the highlight from the shadow.
 const d=v+.19*(y-955)+2.3*Math.sin(.071*y)+5*warm;
 const fork=d-.51*(y-978);
 const vessel=s=>10*bell(s,2.5)-11*bell(s+3,2);
 const veins=(vessel(d)+smooth(980,1005,y)*vessel(fork))*smooth(16,33,u)*
  smooth(901,934,y)*smooth(1063,1030,y);
 const edge=y-.11*u+.08*v;
 const shadow=19*smooth(1053,1091,edge)+11*bell(y-895,5);
 const value=veins+23*pores+12*spots+9*warm-shadow+6*Math.sin(3*t+.013*y)
  -15*smooth(21,-24,u)+5*smooth(5,31,u);
 p[i]=152+value+7*warm;
 p[i+1]=103+value;
 p[i+2]=79+value-4*warm;
 p[i+3]=255;
}

function lining(tag,x,y,z,p,i){
 const a=Math.atan2(z+32,x-219);
 const arc=57*a;
 const fold=y+.13*(z+30)+.21*(x-219)+6*Math.sin(3*a+.029*y);
 const slub=grain(x*.27,y*.31,z*.27);
 const ravel=grain(x*1.2,y*.79,z*1.2);
 const ridge=Math.sin(.26*fold+.8*Math.cos(2*a)+slub*.36);
 const crease=-22*bell(ridge+.94,.23)+9*bell(ridge-.72,.45);
 const seam=arc+31+.42*(y-1100)+1.6*Math.sin(y*.119);
 const stitch=smooth(-.2,.4,Math.cos(1.39*y+.3*slub));
 const tape=-25*bell(seam,1.9)+11*bell(seam-3,2)+
  24*stitch*(bell(seam+4,.9)+bell(seam-6,.9));
 const yarn=4*Math.sin(3.3*(z+.66*x)+3.8*y)+33*ravel+12*slub;
 const value=tag==='welt'?81+14*slub:tag==='thread'?165+14*slub:
  115+crease+tape+yarn-10*smooth(1135,1166,y);
 p[i]=value;p[i+1]=value-21;p[i+2]=value-36;p[i+3]=255;
}

function leather(rear,x,y,z,p,i){
 const low=smooth(1115,869,y);
 const a=Math.atan2(z+44-97*low,-x-219-13*low);
 // Two deep back panels supply the grain at its natural scale. Never
 // sample across the centre seam, belt or edge of the rear reference.
 const u=bounce(8+51*a+.08*y,-35,35);
 const v=bounce(414+.78*(1020-y)+8*Math.sin(a),326,534);
 const base=[];
 swatch(rear,274+u,v,base);
 const seam=53*a+12+.043*(y-990)+1.2*Math.sin(y*.052);
 const cuff=y-.25*z+.09*(x+229)-912;
 const thread=smooth(-.2,.34,Math.cos(1.17*y));
 const relief=-16*bell(seam,2)+9*bell(seam+3,2)+
  17*(bell(seam-4,.9)+bell(seam+6,.9))*thread-
  17*bell(cuff,2)+9*bell(cuff+3,2)+15*bell(cuff+6,1)*smooth(-.3,.5,Math.cos(58*a));
 const fleck=16*grain(x*.74,y*.78,z*.74)+9*grain(x*.21,y*.24,z*.21);
 for(let k=0;k<3;k++)p[i+k]=base[k]*.96+relief+fleck;
 p[i+3]=255;
}

// The wrist draw includes a second material for paper, ink and crimp.
// Keep its lighting, UVs and vertex order separate from the new swatch.
export function splitBand(draw){
 const m=draw.obj.m,end=m.e.indexOf(0);
 if(end!==6126||m.uv.length!==end*2||m.e.slice(0,end).some(v=>v!==-15))
  throw Error('Unexpected admission band');
 const bare={...m},band={...m};
 for(const [field,n] of Object.entries({p:3,n:3,c:3,e:1,uv:2,panelUV:3})){
  bare[field]=m[field].slice(0,end*n);
  band[field]=m[field].slice(end*n);
 }
 return [{...draw,obj:{...draw.obj,m:bare}},{...draw,key:draw.key+' band',obj:{...draw.obj,m:band}}];
}

// Ease the pinched rear quadrant over the wrist. Apply the same mapping
// to the printed ink and crimp. The underlying bones and skin stay put.
export function easeBand(x,y,z,q){
 const u=x-238,v=z-28+.25*(y-882);
 const r=Math.max(1,Math.hypot(u,v));
 const align=(.55*u-.835*v)/r;
 const f=5.5*smooth(.26,.94,align)*smooth(860,878,y)*smooth(910,897,y)/r;
 q[0]=x+u*f;q[1]=y;q[2]=z+v*f;
}

export function turnMaterials(draws,rear){
 const part=name=>{
  const found=draws.filter(d=>d.key==='fitting arrival forearm '+name);
  if(found.length!==1)throw Error('Expected forearm '+name);
  return found[0];
 };
 const roll=part('rook1 rolled'),long=part('rook-1 booth'),arm=part('rook1 rolled wrist');
 const [bare,band]=splitBand(arm);
 const original={...band,obj:{...band.obj}};
 transformSurface([band],easeBand);
 clothStats(original,band,6);
 if(bandCrossings(bare,band))throw Error('Admission band cuts the wrist');
 const jacket=draws.find(d=>d.key==='fitting arrival uniform rook bar');
 const [front,back]=splitBack(jacket);
 const tag=(d,i)=>{
  if(d===back)return 'back';
  if(d===bare)return 'skin';
  if(d===long)return 'leather';
  if(d.obj.m.e[i]===-1)return 'lining';
  return d.obj.m.c[3*i]>.35?'thread':'welt';
 };
 const atlas=bakeCloth([bare,roll,long,back],(kind,x,y,z,p,i)=>{
  if(kind==='back')backLeather(rear,x,y,z,p,i);
  else if(kind==='skin')forearm(x,y,z,p,i);
  else if(kind==='leather')leather(rear,x,y,z,p,i);
  else lining(kind,x,y,z,p,i);
 },'turn',tag);
 draws.splice(draws.indexOf(arm),1,bare,band);
 draws.splice(draws.indexOf(jacket),1,front,back);
 return atlas;
}
