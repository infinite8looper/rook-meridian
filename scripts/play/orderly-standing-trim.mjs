import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// The portrait cells resolve the folded collar and two lines of
// stitching better than the rear sheet. Stay inside each cloth panel.
export function orderlyTrimMaps(face,views){
 const warm=(r,g,b)=>r>61&&r>b+9&&r<g+38;
 const cut=(n,region,filter=warm)=>pigmentIsland(face,views['face-'+n].cell,[region],[],filter);
 return {
  fold:cut(3,[[108,354],[155,366],[225,392],[317,442],[308,485],[226,444],[164,421],[101,406]]),
  tape:cut(4,[[165,366],[212,356],[270,355],[345,362],[368,404],[148,403]]),
  moss:cut(3,[[74,477],[136,426],[194,441],[205,497],[145,487],[67,504]],(r,g,b)=>g>45&&r<g+9&&b<g-5),
  helix:cut(1,[[120,181],[133,186],[139,210],[143,258],[136,267],[126,260],[117,230],[115,194]],(r,g,b)=>r>g+23&&g>b+7)
 };
}

export function orderlyTrim(parts,pixels,ids,xyz,depth,sheets,views){
 const maps=sheets.orderlyTrim??=orderlyTrimMaps(sheets.face,views);
 const {abs,min,max,sin,cos,exp,atan2,PI,floor}=Math;
 const bell=(d,w)=>exp(-((d/w)**2));
 const ramp=(v,a,b)=>{const t=min(1,max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
 const tile=(v,w)=>abs(v-2*w*floor(v/(2*w)+.5));
 const rgb=[],sample=[];
 for(let i=0;i<depth.length;i++)if(depth[i]&&xyz[3*i+1]>1363){
  const m=parts[ids[i]],k=4*i;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],r=abs(x);
  if(m.kind==='stand'||m.kind==='linen'){
   const a=atan2(x,z),d=1537-.32*z-26*bell(x,31)*ramp(z,0,47)-y;
   const grain=sin(71.8*x+41.2*y+23.31*z)*7869;
   const dust=(grain-floor(grain)-.5)*13;
   const bottom=49+5*ramp(z,0,52),edge=bottom-d;
   const dash=ramp(sin(123*a+.45*sin(.13*y)),.12,.64);
   if(m.kind==='stand'){
    const u=1-abs(a)/PI;
    const v=110+198*u;
    pigmentAt(maps.fold,v,355+48*u+34*u*u+.862*d+1.21*sin(.11*x),rgb);
    pigmentAt(maps.tape,163+tile(76*a+79,177),364+.69*d,sample);
    const mix=.08+.61*ramp(z,-28,-68);
    const seam=17*bell(edge-4.6,1.1)-47*bell(edge-2.8,.98)-14*bell(edge-6.2,1.3);
    const stitch=(dash*25-10)*(bell(d-6.1,.78)+bell(edge-6.2,.78));
    const crease=-21*bell(r-16-.11*d,1.6)*ramp(z,37,67);
    for(let c=0;c<3;c++){
     const pigment=rgb[c]*(1-mix)+sample[c]*mix;
     pixels[k+c]=pixels[k+c]*.28+pigment*.679+(seam+stitch+crease)*(1-.073*c)+dust;
    }
   }else{
    const line=z<0?1414-39*(r/190)**2:1458-69*(r/173)**.93;
    if(r>=185||y<line)continue;
    const seam=31*bell(y-line-7,1.28)-18*bell(y-line-4,.93);
    const inset=ramp(89-r,0,7)*ramp(-z,21,58);
    pigmentAt(maps.moss,105+tile(.88*x-.51*z,86),453+tile(.77*y+.19*x,28),rgb);
    pigmentAt(sheets.orderlyUniform.twill,183+tile(x*1.27+z*.73,54),360+tile(y*1.19+x*.22,167),sample);
    const join=(bell(r-84,1.5)+.67*bell(r-76,1.4))*ramp(-z,24,63);
    const thread=ramp(sin(.92*y+.21*x+.47*z),.12,.56)*bell(r-81,1.11)*ramp(-z,24,63);
    for(let c=0;c<3;c++){
     const linen=sample[c]*.83+pixels[k+c]*.29;
     const moss=pixels[k+c]*.31+rgb[c]*.56;
     const top=-19*bell(edge+1,2.1)+21*bell(edge+4,.89);
     pixels[k+c]=linen*inset+moss*(1-inset)+dust+top+seam*(.37+.63*dash)-join*49+thread*21;
    }
   }
  }else if(m.kind==='skin'){
   const q=abs(x+1.53);
   if(y<1595){
    const neck=ramp(r,4,36)*ramp(z,95,70)*ramp(z,-42,5)*ramp(y,1493,1524)*ramp(y,1595,1554);
    const lift=bell(y-1548+.33*(z-36),21)*ramp(r,21,49);
    const c=ramp(z,67,101)*ramp(y,1557,1532);
    const under=bell(y-1538+.25*(z-64),10)*ramp(z,8,46)*ramp(z,116,96);
    pigmentAt(sheets.orderly.neck[x<0?1:0],(x<0?262:251)+.18*(z-52),339+.69*(1547-y),rgb);
    for(let j=0;j<3;j++){
     const value=pixels[k+j];
     const target=rgb[j]*.92+lift*(10-2*j);
     pixels[k+j]=value+.31*neck*(target-value)-(.113*c+.137*under)*value;
    }
   }
   if(r>66&&z<21&&z>-28&&y>1584&&y<1648){
    const axis=abs(x-2.32);
    const u=140.5-(axis-69)*1.47+.13*(1615-y);
    const v=182+(1641-y)*1.56;
    const gap=pigmentAt(maps.helix,u,v,rgb);
    const strength=.38*ramp(axis,66,73)*ramp(z,-20,-3)*ramp(y,1584,1596)*ramp(y,1648,1637)*ramp(gap,13,1);
    const glow=bell(axis-84,2.9)*bell(y-1634,12);
    for(let c=0;c<3;c++)pixels[k+c]+=strength*(rgb[c]-pixels[k+c])+glow*(9-c*2);
   }else if(z>79&&y>1586&&y<1658){
    const tip=bell(q,8.7)*bell(y-1606,6.9)*ramp(z,109,126);
    const roll=bell(q-17,3.9)*bell(y-1601,5.2)*ramp(z,105,122);
    const arch=bell(y-1642+.024*(q-31)**2,1.22)*bell(q-31,16)*ramp(z,78,92);
    for(let c=0;c<3;c++){
     const shine=[176,104,82][c];
     pixels[k+c]+=(shine-pixels[k+c])*(.32*tip+.37*roll)-arch*(22-3*c);
    }
   }
  }else if(m.layer==='base'&&m.kind==='eye'){
   const [cx,cy]=m.center,u=x-cx,v=y-cy;
   const fold=bell(v+4.09-.018*u*u,.68);
   const lid=ramp(v+.016*u*u,1.74,4.24);
   const corner=ramp(abs(u),6,11.3);
   for(let c=0;c<3;c++){
    const light=pixels[k+c]*(1-.41*lid-.15*corner);
    pixels[k+c]=light+.71*fold*([129,75,57][c]-light);
   }
  }
 }
}
