import {tobinPanel,panelSampler} from './tobin-denim.mjs';
import {pigmentAt} from './cast-islands.mjs';

// The bottom skirt and front pockets are visible almost flat in
// body-1. Use the two rear cameras for the cracked side grain. The
// calipers and studs are excluded from every piece of leather.
export function tobinHide(sheets,views){
 const panel=tobinPanel(sheets,views);
 return {
  skirt:panel('body-1',149,104,[[163,393],[301,393],[310,497],[152,497]]),
  bib:panel('body-1',42,76,[[203,205],[235,205],[234,282],[180,279]]),
  pouch:panel('body-1',28,28,[[244,237],[272,237],[272,265],[244,265]]),
  lapR:panel('body-1',54,47,[[173,331],[226,331],[226,378],[172,378]]),
  lapL:panel('body-1',55,47,[[238,331],[293,331],[294,378],[238,378]]),
  sideR:panel('rear-1',47,104,[[352,810],[398,812],[409,915],[356,914]]),
  sideL:panel('rear-2',50,101,[[139,817],[187,817],[184,913],[126,913]]),
  strapR:panel('face-1',20,82,[[118,424],[135,424],[136,506],[114,506]]),
  strapL:panel('face-1',20,82,[[380,424],[397,424],[408,506],[384,506]]),
  tie:panel('rear-1',10,129,[[222,405],[232,400],[284,520],[278,523]])
 };
}

export function tobinPatina(maps,kind,x,y,z,light,out,tmp){
 const {min,max,abs,exp,floor,sin,cos}=Math;
 const smooth=q=>{const v=min(1,max(0,q));return v*v*(3-2*v)};
 const bell=q=>exp(-q*q);
 const d=abs(x),s=x>0?'R':'L',grain=sin(25.13*floor(x*3.83)+68.21*floor(y*3.41)+18.37*floor(z*3.67))*4831.75;
 const dust=grain-floor(grain)-.5;
 const metal=kind==='brass'||kind==='bronze',dark=kind==='tarnish';
 if(metal||dark||kind==='steel'||kind==='pewter'){
  const glint=87*smooth((light-.77)/.32)**3;
  const value=metal?(kind==='brass'?178:109):dark?72:kind==='steel'?167:127;
  const tone=value*(.16+.91*light)+dust*14+glint;
  out[0]=tone;out[1]=tone*(metal?.748:.974);out[2]=tone*(metal?.514:.966);
  return;
 }
 const edge=kind==='edge',thread=kind==='saddle',tie=kind==='strap'||kind==='strapWorn';
 const lap=kind==='lap',pouch=kind==='pouch',hide=kind==='apronHide';
 const flank=1-smooth((z-26)/79);
 const strap=maps['strap'+s],side=maps['side'+s];
 const primary=tie?strap:lap?maps['lap'+s]:pouch?maps.pouch:y<780?maps.skirt:maps.bib;
 const sample=panelSampler(smooth,out,tmp);
 const u=-x+2.7*sin(y*.033+z*.017),v=-y+1.6*cos(x*.04+y*.023);
 out.fill(0);
 // Use a single continuous reading at the most recognizable marks.
 // Additional grain wraps around the sides in the same resting frame.
 let weight=0,a,b;
 if(lap){
  a=(s==='R'?157-d:d-2)/155;b=(975-y)/172;weight=.92;
 }else if(pouch){
  a=(-x-14)/91;b=(1189-y)/96;weight=.92;
 }else if(hide&&y<780){
  a=.5-x/380;b=(780-y)/270;
  weight=.99*(1-flank)*smooth((780-y)/32)*(1-smooth((d-158)/34));
 }else if(hide&&y>1060&&x>0){
  a=(120-x)/120;b=(1267-y)/198;
  weight=.68*smooth(x/39)*smooth((y-1060)/49)*(1-flank);
 }
 if(weight){
  pigmentAt(primary,a*(primary.w-1),b*(primary.h-1),tmp);
  for(let c=0;c<3;c++)out[c]=weight*(tmp[c]-primary.mean[c]);
 }
 if(tie||edge||thread){
  sample(strap,u*.92+.38*z,v*1.26+z*.49,.55);
  sample(maps.tie,u*.37+.14*z,v*.81+.24*x,.4);
 }else{
  const mask=smooth((d-92)/84);
  if(weight<1)sample(maps.skirt,.44*u+.16*v,.42*v-.086*u,.83*(1-weight)*(1-flank));
  if(mask){
   const a=.61*z+.23*x+6.4*sin(.041*y+.023*x);
   const b=.71*v+.15*x+4*cos(.036*z+.013*y);
   sample(side,a+.21*b,b-.11*a,.46*mask*(.32+.68*flank));
   sample(maps.skirt,-.37*z+.19*y,.44*v+.15*x,.58*mask*flank);
   sample(maps.bib,.8*a-.24*b,.83*b+.22*a,.25*mask*flank);
  }
 }
 sample(side,.94*u+.12*v+.5*z,v*1.07-.27*u,.26);
 const colour=tie?strap.mean:primary.mean;
 const under=kind==='suede';
 const rich=light*(.77+.25*smooth((light-.43)/.43));
 const roll=hide?1-.28*bell((y-1000)/18)-.19*bell((y-799)/7):1;
 const shade=roll*(.38+.71*rich)*(under?.42:1);
 const darken=kind==='keeper'?.75:kind==='strapWorn'?.83:tie?.93:1;
 for(let c=0;c<3;c++){
  const base=thread?[161,117,77][c]:edge?[124,85,54][c]:colour[c];
  const age=dust*18+4.8*sin(.33*x-.1*y+.12*z)*cos(.21*y-.13*z);
  out[c]=(base*darken+out[c]*1.25+age)*shade;
 }
}

export function finishTobinLeather(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured){
 if(!textured)return;
 const maps=sheets.hide??=tobinHide(sheets,views);
 const value=[0,0,0],tmp=[0,0,0];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  if(m.layer!=='apron')continue;
  const p=4*i;
  tobinPatina(maps,m.kind,xyz[3*i],xyz[3*i+1],xyz[3*i+2],pixels[p]/128,value,tmp);
  for(let c=0;c<3;c++)pixels[p+c]=value[c];
 }
}
