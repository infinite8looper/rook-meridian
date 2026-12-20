import {neck,medicJacket,draper} from './medic-shirt.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// The front portrait shows dark ribbing behind both pale collar leaves.
// Refit the five facing pieces and raise the same zipper along the
// measured 05 shell, including the slider and both moving wire ends.
export function fittedZip(upper){
 const {front}=draper(medicJacket());
 const parts=[];
 for(const m of upper){
  if(!/^(Throat inset|Fold above slider|Fold thread|Zipper |Teeth |Slider|Pull )/.test(m.name)){
   parts.push(m);continue;
  }
  const vertices=m.vertices.map(([x,y,z])=>{
   if(m.kind==='under'){
    const t=(y-1413)/57,xx=1.97*x/(1+1.59*t);
    return [xx,1454+37*t+.0028*xx*xx,71.6-10.89*t-.008*xx*xx+1.37*Math.sin(4.4*t)].map(v=>+v.toFixed(3));
   }
   if(m.name.startsWith('Fold ')){
    const s=Math.sign(x),t=(y-1413)/57,b=10+21.5*t;
    const d=z-front(x,y)[2];
    return front(s*(11.8+9.12*t+(Math.abs(x)-b)),1456+23*t,d+.68).map(v=>+v.toFixed(3));
   }
   if(y<1320)return [x,y,z];
   const t=Math.min(1,(y-1320)/60),rise=56*t*t*(3-2*t);
   return front(x,y+rise,z-front(x,y)[2]).map(v=>+v.toFixed(3));
  });
  parts.push({...m,vertices});
 }
 return parts;
}

// The 03 lobe looks flat in frontal projection. Keep a sparse record
// in micrometres so the cut and the underlying 04 body can be rechecked.
export function roundLobe(base){
 const lobe=[],vertices=base.vertices.map(([x,y,z],i)=>{
  if(x<57||x>73||y<1570||y>1602||z<5||z>32)return base.vertices[i];
  const wave=(d,w)=>Math.exp(-((d/w)**2)),fade=Math.max(0,Math.min(1,(x-57)/3));
  const dy=Math.round(1000*wave(y-1583,6.3)*wave(z-19,7.1)*fade*
    (.53*wave(x-60.9,2.7)-.82*wave(x-64.6,3.27)+.27*wave(x-68.9,2.74)));
  if(!dy)return base.vertices[i];
  lobe.push([i,dy]);
  return [x,+(y+dy/1000).toFixed(3),z];
 });
 return {...base,lobe,vertices};
}
export function initialBody(body){
 const {lobe,...prior}=body;
 const vertices=[...body.vertices];
 for(const [i,dy] of lobe){
  const [x,y,z]=vertices[i];
  vertices[i]=[x,+(y-dy/1000).toFixed(3),z];
 }
 return {...prior,vertices};
}

export function collarIslands(sheet,views){
 const sample=(n,loops,accept)=>pigmentIsland(sheet,views['face-'+n].cell,loops,[],accept);
 const stone=(r,g,b)=>r>b+19&&r>g+7&&r<g+24&&r>95&&r<210;
 const moss=(r,g,b)=>g>b+5&&r<g+12&&r>47&&r<155;
 return {
  stand:sample(3,[[[138,384],[223,417],[305,459],[309,485],[270,465],[198,430],[130,405]]],stone),
  back:sample(4,[[[183,372],[238,364],[310,371],[326,399],[172,396]]],stone),
  olive:sample(4,[[[108,452],[174,409],[253,407],[361,417],[430,455],[398,479],[306,467],[183,468],[120,481]]],moss),
  tape:sample(1,[[[236,431],[268,431],[262,452],[246,453]]],(r,g,b)=>r<93&&r-b<21)
 };
}

// Use independent face-sheet samples for the rim and yoke close-ups.
// The zipper teeth follow the original inset edges and leave the knit
// visible between them. Every sample is tied to a point in rest space.
export function collarFinish(parts,pixels,ids,xyz,depth,sheets,views){
 const maps=sheets.medicTrim??=collarIslands(sheets.face,views);
 const {min,max,sin,cos,abs,atan2,exp,floor}=Math;
 const sat=x=>max(0,min(1,x)),bell=(x,w)=>exp(-((x/w)**2));
 const tile=(x,n)=>abs(x-2*n*floor(.5+x/(2*n)));
 const out=[],spare=[];
 for(let i=0;i<depth.length;i++)if(depth[i]&&xyz[3*i+1]>1340){
  const m=parts[ids[i]];
  if(m.layer!=='jacket')continue;
  const {kind}=m,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],a=abs(x),k=i*4;
  const along=atan2(x,z-7)*65,h=neck(x,z)-y;
  const noise=sin(38.72*x+87.311*y+29.73*z)*8883;
  let mix=0,lit=1,detail=(noise-floor(noise)-.5)*16;
  if(kind==='slider'||kind==='track'||kind==='teeth'||m.name.startsWith('Zipper stitch')){
   const pull=kind==='slider',accent=pull&&m.name==='Slider';
   const shine=accent?28*bell(x+3,1.52)*bell(y-1458,7.3):0;
   const value=pull?.691:kind==='teeth'?.89:.822;
   for(let c=0;c<3;c++)pixels[k+c]=value*pixels[k+c]+shine;
   continue;
  }
  if(kind==='stand'||kind==='under'||m.name.startsWith('Turned collar rim')&&kind==='welt'){
   const u=154+tile(1.41*along+.242*h,111),v=386+.447*(u-154)+.614*tile(h,35);
   pigmentAt(maps.stand,u,v,out);
   const f=sat((-z+6)/51);
   if(f>0){
    pigmentAt(maps.back,255+1.04*x,369+tile(.76*h+.045*x,26),spare);
    for(let c=0;c<3;c++)out[c]+=f*(spare[c]-out[c]);
   }
   if(kind==='under'){
    const t=a-11;
    mix=.89;
    lit=.93-.21*bell(t-6,2)+.152*bell(t-9,1.7)*cos(y*.92);
    pigmentAt(maps.tape,249+tile(.98*x,8),434+tile(.9*y,12),out);
    detail+=5*cos(1.61*x)-23*bell(y-1482,1.39)+12*bell(y-1486,1);
   }else{
    mix=kind==='stand'?.71:.64;
    lit=.986+.041*sin(.27*h+.076*along)-.06*bell(h-34,3);
    detail+=17*bell(h-3,1.1)-29*bell(h-5.8,1.08)+24*bell(h-8.1,1.24)*cos(1.72*along);
    detail+=13*bell(h-2,.92)*cos(1.52*along)-17*bell(h-32.2,1.14);
    detail+=bell(a-21,2.23)*sat((z-49)/11)*(-20+16*cos(1.34*y));
    detail+=17*bell(h-32,1.3)*cos(1.37*along)+13*bell(h-28,1.3);
   }
  }else if(kind==='linen'){
   const cut=z<0?1383-29*(x/169)**2:1460-86*(a/166)**.96;
   const shoulder=155-9*sat((57-z)/88);
   if(y<=cut||a>shoulder)continue;
   pigmentAt(maps.olive,187+tile(.91*x+.49*z+.35*y,141),421+tile(.91*y-.17*z+.33*x,33),out);
   mix=.87*sat((shoulder-a)/6)*sat((y-cut)/9);
   lit=.955+.071*sin(.026*x+.057*z+.051*y)-.144*bell(y-cut,3.91);
   const join=z>0?y-cut-7:a-87-(y-1411)*.287;
   detail+=17*bell(join,1.17)*cos(1.19*y+.085*z+.66*x)-22*bell(join+3,1.38)+7*bell(join+5,1.1);
  }else continue;
  for(let c=0;c<3;c++)pixels[k+c]+=mix*(out[c]*lit+detail-pixels[k+c]);
 }
}
