import {pigmentAt} from './cast-islands.mjs';
import {depthField,strand} from './cast-strands.mjs';
import {mairHandsFinish} from './mair-hand-render.mjs';

// Face-1 shows a silver sweep from the small part at (278,107)
// towards (218,77), then a turn down past (190,121). A shorter
// opposing arc curls into (350,135). Fit these in the head frame,
// using actual scalp depth for each root and across the forehead.
export function mairWisps(body){
 const depth=depthField(body,([,y,z])=>y>1610&&z>20);
 const strokes=[
  [[-5,1671],[14,1690],[47,1718],[50,1655],14,16],
  [[-5,1672],[14,1686],[42,1702],[49,1659],12,16],
  [[0,1676],[24,1705],[43,1703],[55,1667],15,9],
  [[-9,1670],[-21,1697],[-51,1696],[-52,1651],14,15],
  [[-7,1675],[-21,1705],[-53,1690],[-52,1667],16,8],
  [[-8,1672],[-5,1685],[10,1690],[8,1703],10,6],
  [[-11,1671],[-10,1683],[-17,1697],[-14,1706],12,5],
  [[4,1671],[23,1680],[36,1697],[42,1665],9,7],
  // Broader bright ridges delineate the silver locks in the painting.
  [[5,1674],[15,1696],[41,1703],[52,1667],21,3],
  [[6,1673],[23,1689],[45,1704],[49,1645],18,3],
  [[16,1674],[32,1692],[52,1693],[51,1639],16,3],
  [[-11,1673],[-23,1692],[-55,1690],[-54,1643],19,3],
  [[-12,1675],[-23,1697],[-36,1698],[-51,1663],18,3],
  [[-6,1671],[9,1689],[15,1689],[23,1709],15,3]
 ];
 let seed=0x4d424c;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const list=[];
 for(const [start,b,c,end,lift,count] of strokes)for(let i=0;i<count;i++){
  const crest=count===3;
  const offset=crest?1.4-i*1.4:(random()-.5)*6,d=(random()-.5)*(crest?.55:3),lean=(random()-.5)*(crest?1:5);
  const high=lift+random()*(crest?.7:3.45),phase=crest?1:6*random(),path=[];
  for(let j=0;j<=40;j++){
   const t=j/40,v=1-t,q=Math.sin(Math.PI*t);
   const along=k=>start[k]*v**3+3*b[k]*v*v*t+3*c[k]*v*t*t+end[k]*t**3;
   const x=along(0)+d+lean*t+.6*q*Math.sin(7*t+phase);
   const y=along(1)+offset+1.1*q*Math.sin(10*t+phase);
   const z=depth(x,y);
   if(!Number.isFinite(z))throw Error('Mair wisp beyond scalp');
   path.push([x,y,z-1.25+high*Math.sin(2.75*t)+.8*q*Math.sin(9*t+phase)]);
  }
  const tone=crest?[.59,.825,.38][i]:.26+.64*random();
  const mesh=strand('Mair · part '+(list.length+1),'curl',path,crest?(i===1?.85:.88):.12+.21*random(),tone);
  list.push({...mesh,control:'hair',silver:.93,part:true,crest});
 }
 return list;
}

// The extra pass is restricted to the head. Shade each socket in its
// own coordinates, using the measured pole of the actual eye insert.
export function mairStandingFinish(...args){
 mairHandsFinish(...args);
 const [meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured]=args;
 if(!textured||!sheets.face)return;
 const {abs,exp,max,min,sin,floor,hypot}=Math;
 const bell=t=>exp(-t*t);
 const fade=(a,b,v)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
 const ramp=sheets.mairHair.forelock.colors;
 // Interpolate the two front-facing traces in fixed head space, so the
 // lighter fibres keep some of their original lowlights on the turn.
 const sampleA=[],sampleB=[];
 function read(index,x,y,z,sample){
  const {map,s,c,q,r,center,scale,row}=sheets.mairHair.root.flow[index];
  const k=8000/(8000-x*s-z*c);
  const u=(center-256+scale*(z*s-x*c))*k,v=(row-256+(1607-y)*scale)*k;
  return fade(6,0,pigmentAt(map,255.5+q*u-r*v,255.5+r*u+q*v,sample));
 }
 const brows=meshes.some(m=>m.kind==='brow');
 // The inner peaks sit lower than the tails in both paintings.
 const arch=(x,y)=>y-1622.25+.0145*(x-32)**2;
 for(let i=0;i<ids.length;i++){
  if(!depth[i]||xyz[3*i+1]<1498)continue;
  const m=meshes[ids[i]],p=i*4;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],b=abs(x);
  if(m.kind==='curl'){
   const silver=fade(52,80,z)*fade(1621,1672,y)*fade(1716,1697,y);
   if(!m.part&&!silver)continue;
   const local=sin(.143*x+.11*y+.077*z+8*m.tone);
   const glint=fade(.56,.95,m.tone)*(.71+.29*local);
   const pigment=m.crest?m.tone<.5?sheets.mairHair.dark.colors[31]:m.tone>.8?ramp[62]:ramp[51]:ramp[35+floor(28*glint)];
   const k=m.crest?.51+.22*local:m.part?.14+.51*glint:silver*glint*(.12+.32*m.silver);
   const t=fade(9,55,b);
   const front=(1-t)*read(0,x,y,z,sampleA);
   const turn=t*read(x>0?1:5,x,y,z,sampleB);
   for(let j=0;j<3;j++){
    const contrast=1+.27*silver;
    const base=(pixels[p+j]-107)*contrast+107;
    const tint=base+(pigment[j]-base)*k;
    const dye=(sampleA[j]-tint)*front+(sampleB[j]-tint)*turn;
    pixels[p+j]=tint+silver*(m.crest?.28:.44)*dye;
   }
  }else if(m.kind==='brow'||m.kind==='lash'){
   const brow=m.kind==='brow';
   const t=(brow?54:35)+14*m.tone+(brow?14*fade(38,52,b)+73*fade(.2,5.3,arch(b,y)):0);
   for(let j=0;j<3;j++)pixels[p+j]=.23*pixels[p+j]+.77*t*[1,.71,.565][j];
  }else if(m.kind==='eye'){
   const [cx,cy]=m.vertices[0],u=(x-cx)*Math.sign(cx),v=y-cy,a=abs(u);
   const upper=3.05-.043*u*u-.023*u-v,lower=v+4.55-.015*u*u;
   const iris=fade(4.65,6.39,hypot(u,v-.14));
   const fold=fade(.53,-.5,upper),lip=fade(.65,-.81,lower);
   const edge=fade(5.8,12.3,a),dark=1-.11*iris-.15*edge;
   for(let j=0;j<3;j++){
    const stroma=bell((hypot(u,v)-2.88)/.84)*fade(2.05,-.2,v);
    const base=pixels[p+j]*dark+[33,19,12][j]*stroma;
    const shade=base+iris*(.2*[140,103,95][j]-.2*base);
    const lid=[43,24,16][j]+9*edge+8*max(0,-upper);
    const lash=shade+(lid-shade)*fold;
    const lowerLid=[152,103,89][j]-(16*edge+27*fold);
    pixels[p+j]=lash+(lowerLid-lash)*lip;
   }
  }else if(m.kind==='skin'&&z>42){
   const u=b-28.74,v=y-1606.156;
   const socket=fade(75,89,z)*fade(23,14,abs(u))*fade(13,9,abs(v));
   const line=v+6.11-.017*u*u;
   const lower=bell(line/.54),fold=bell((v-5.31+.031*u*u-.083*u)/.79);
   const roots=fade(8,4,abs(u))*bell((line+.36)/.78)*max(0,sin(1.92*u+1.2*sin(.87*u)));
   const tear=bell((u+10.1)/1.32)*bell((v+1.75)/.95);
   const wing=fade(9,14,u)*bell((v+1.1+.93*bell((u-14.5)/3))/.83);
   const upper=fade(5,-3,u)*fade(-12,-7,u)*bell((v-5.71+.043*u*u)/.7);
   const bag=fade(12,5,abs(u))*bell((v+9.12-.033*u*u-.11*u)/.63);
   const ridge=bell((line+1.15)/.8);
   const ua=b-31;
   const brow=brows?fade(76,91,z)*fade(21,12,abs(ua))*bell((arch(b,y)+1.13)/3.14):0;
   const pore=sin(floor(2.12*x)*31.76+floor(2.34*y)*8.98+floor(2.19*z)*72.47)*2187;
   const freq=pore-floor(pore)-.5;
   const cheek=fade(8,28,b)*fade(72,45,b)*bell((y-1570)/27);
   const grit=sin(floor(x*.91)*231.7+floor(y*.97)*88.91+floor(z*.97)*16.73)*562;
   const mark=fade(.87,.988,grit-floor(grit));
   const grain=((9+8*cheek)*freq-17*mark*cheek)*fade(1500,1521,y)*fade(48,70,z);
   const age=fade(41,15,abs(x))*bell((y-1640)/18)+cheek;
   const weather=fade(53,80,z)*fade(1498,1527,y);
   for(let j=0;j<3;j++){
    let value=pixels[p+j];
    const socketLight=socket*(.29*bell((v-6.6)/4)+.24*bell((v+4.5)/3));
    value+=socketLight*([158,100,77][j]-value);
    value*=1+socket*(-.27*fold-.075*lower+.062*ridge-.28*roots-.31*wing-.27*upper-.24*bag);
    value+=socket*tear*[59,38,24][j];
    value+=(value-[151,95,71][j])*.076*(age-cheek)*weather;
    value-=weather*cheek*(6.1+.11*(value-[150,95,74][j]));
    value+=.5*brow*([57,38,30][j]-value);
    pixels[p+j]=value+grain;
   }
  }
 }
}
