import {strandAxes,strandLight} from './cast-strands.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
export {mairHair} from './mair-locks.mjs';

// Mair Bell 01, face sheet. Gather separate rank-ordered colour
// samples from the dark roots, cinnamon knot and pale temple waves.
// Keep each triple together, including the warm tips of silver hairs.
export function hairMaps(sheets){
 function patch(cell,x,y,w,h){
  const rect=[x+512*((cell-1)%3),y+512*Math.floor((cell-1)/3),w,h];
  const map=pigmentIsland(sheets.face,rect,[[[0,0],[w,0],[w,h],[0,h]]]);
  const pixels=[];
  for(let i=0;i<w*h;i++)pixels.push(Array.from(map.rgb.subarray(3*i,3*i+3)));
  pixels.sort((a,b)=>a[0]+2*a[1]+a[2]-b[0]-2*b[1]-b[2]);
  const colors=[];
  for(let k=0;k<64;k++){
   const lo=Math.floor(k*pixels.length/64),hi=Math.floor((k+1)*pixels.length/64);
   const rgb=[0,0,0];
   for(let i=lo;i<hi;i++)for(let j=0;j<3;j++)rgb[j]+=pixels[i][j]/(hi-lo);
   colors.push(rgb);
  }
  return {...map,rect,colors};
 }
 const atlas={forelock:patch(1,195,79,49,18),root:patch(2,192,52,98,29),temple:patch(3,165,146,113,32),
  knot:patch(4,218,151,111,85),wave:patch(5,179,104,133,54),dark:patch(6,301,78,52,36)};
 // Strict interior traces, always in native 01 cell pixels. Leave the
 // forehead, ears and outer wisps out of every texture footprint.
 const areas=[
  [[139,174],[168,149],[155,136],[162,110],[179,89],[199,54],[224,42],[245,37],
   [271,25],[302,30],[333,51],[366,79],[375,112],[386,139],[393,177],[389,208],
   [376,204],[364,182],[350,166],[355,130],[343,103],[318,95],[281,100],[249,102],
   [222,99],[200,106],[189,131],[183,154],[164,179],[160,209],[143,194]],
  [[99,209],[111,170],[106,142],[132,117],[150,89],[177,64],[205,42],[257,32],
   [286,31],[326,54],[351,73],[366,94],[370,124],[353,106],[328,98],[289,94],
   [260,102],[247,119],[242,146],[205,173],[195,202],[182,195],[149,196],
   [135,207],[132,229],[152,260],[169,283],[165,299],[149,289],[132,264],[108,252]],
  [[65,199],[77,153],[107,152],[127,110],[148,88],[158,54],[183,40],[238,33],
   [292,29],[335,51],[361,77],[347,89],[330,124],[312,144],[287,180],[251,182],
   [217,184],[204,198],[203,227],[201,257],[187,285],[149,278],[119,253],
   [92,249],[80,221]],
  [[146,169],[164,114],[185,81],[212,51],[250,32],[299,31],[338,56],[369,97],
   [386,134],[391,172],[383,197],[369,211],[356,242],[334,269],[309,291],
   [270,299],[224,292],[198,269],[182,240],[170,208],[154,198]],
  [[151,79],[180,46],[219,28],[262,31],[314,45],[350,49],[367,81],[392,112],
   [406,144],[441,158],[446,206],[428,237],[390,258],[363,279],[329,298],
   [308,265],[302,220],[293,189],[261,177],[220,185],[215,197],[205,166],
   [187,142],[172,119],[162,91]],
  [[143,116],[154,78],[199,39],[238,25],[302,37],[342,50],[368,87],[391,119],
   [400,147],[420,159],[423,205],[407,237],[375,258],[352,276],[340,266],
   [361,235],[371,204],[363,185],[332,181],[310,191],[288,157],[264,130],
   [246,101],[219,88],[188,89],[157,97]]
 ];
 // These are the fixed capture cameras. They stay attached to the
 // head while the inspection camera rotates.
 const frame=[[0,270.5,1.54,205.3,-.65],[33,245.2,1.51,201,-.25],
  [90,231.6,1.49,186,0],[180,269,1.535,203,0],[-90,275,1.49,189,0],[-36,274.5,1.51,190.1,-2.4]];
 atlas.root.flow=areas.map((polygon,i)=>{
  const [yaw,center,scale,row,tilt]=frame[i],rad=Math.PI/180;
  const rect=[512*(i%3),512*Math.floor(i/3),512,304];
  const map=pigmentIsland(sheets.face,rect,[polygon]);
  return {map,s:Math.sin(yaw*rad),c:Math.cos(yaw*rad),center,scale,row,
   r:Math.sin(tilt*rad),q:Math.cos(tilt*rad)};
 });
 return atlas;
}

// Blend adjacent measured waves in model space. Taper into the
// individual fibre's colour near unobserved parts of the head.
function mairFlow(out,tmp,fields,x,y,z,knot){
 const a=Math.atan2(x*(knot?1.35:1),z+(knot?85:-1))*180/Math.PI;
 const side=a<0,angle=Math.abs(a),breakpoint=side?36:33;
 const oblique=side?5:1,profile=side?4:2;
 const u=angle<breakpoint?angle/breakpoint:angle<90?(angle-breakpoint)/(90-breakpoint):(angle-90)/90;
 const tau=u*u*(3-2*u),t=tau*tau/(tau*tau+(1-tau)**2);
 const first=angle<breakpoint?0:angle<90?oblique:profile;
 const second=angle<breakpoint?oblique:angle<90?profile:3;
 let sum=0;
 out[0]=out[1]=out[2]=0;
 for(let j=0;j<2;j++){
  const {map,s,c,center,scale,row,r,q}=fields[j?second:first];
  const f=8000/(8000-x*s-z*c);
  const dx=f*(center-256+scale*(z*s-x*c)),dy=f*(row-256+(1607-y)*scale);
  const px=255.5+q*dx-r*dy,py=255.5+r*dx+q*dy;
  if(py>303||py<0||px<0||px>511)continue;
  const d=pigmentAt(map,px,py,tmp);
  const weight=(j?t:1-t)*Math.max(0,1-d/13);
  sum+=weight;
  for(let k=0;k<3;k++)out[k]+=weight*tmp[k];
 }
 return sum;
}

export function mairWaves(out,tmp,atlas,m,axes,x,y,z,S,C,light){
 const {sin,max,min}=Math;
 const weight=mairFlow(out,tmp,atlas.root.flow,x,y,z,m.knot);
 const shadow=.72+.28*light;
 const nape=m.knot?0:min(1,max(0,(1604-y)/40))*min(1,max(0,-z/18));
 if(m.kind==='roots'){
  const base=atlas.dark.colors[19];
  for(let j=0;j<3;j++)out[j]=(base[j]*(1-.73*weight)+.73*out[j])*shadow;
  return;
 }
 strandLight(axes,x,y,z,S,C,tmp);
 const [primary,rim,t]=tmp;
 const tone=max(0,min(63,Math.floor(64*m.tone)));
 const a=(m.knot?atlas.knot:z<18?atlas.dark:atlas.root).colors[tone];
 const b=(z>75?atlas.forelock:z<5?atlas.temple:atlas.wave).colors[tone];
 const silver=m.silver*(.77+.23*sin(4*t));
 // Bands follow the length of the strand. Vary the depth of the
 // troughs between adjacent locks independently of the specular light.
 const turn=sin(13*t+.062*x+.033*z),relief=sin(22*t+.045*y+.49*turn);
 const wash=.91+.16*turn+.09*relief;
 const strength=(.39+.61*min(1,t*6))*shadow;
 const gloss=(.21+.79*m.tone)*(.67+.33*light)*(.58+.42*sin(3*t))*(28*primary+12*rim);
 const sparkle=max(0,(m.tone-.74)/.26)*silver;
 const blend=.73-.30*sparkle;
 const highlight=max(0,(t-.12)*2.3)*max(0,1.23-t);
 const ridge=highlight*(.56+.44*sin(t*16+.12*y))*(.55+.45*m.tone);
 const glint=primary*ridge*(m.knot?13:10+10*silver);
 for(let j=0;j<3;j++){
  const base=a[j]+silver*(b[j]-a[j]);
  const fibre=strength*base*wash+gloss*(j===2?.71:j===1?.87:1);
  const middle=j===0?53:j===1?43:38;
  const observed=max(7*weight,1.28*out[j]-.28*weight*middle)*(.85+.22*light)*(.99+.12*turn+.06*relief);
  const pale=sparkle*(20+28*primary);
  const warm=j===0?1:j===1?.74:.59;
  out[j]=((fibre*(1-weight*blend)+observed*blend)*(1-.16*nape)+pale+glint*warm);
 }
}
export const hairHelpers=[pigmentIsland,pigmentAt,strandAxes,strandLight,hairMaps,mairFlow,mairWaves];
