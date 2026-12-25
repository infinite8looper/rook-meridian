// Kez 01 standing cells. Coordinates in the fitted 05 frame (mm).
// Sections are [height, half-width, back, front]. On the sleeves
// use [height, inside, outside, back, front]. The shoulders must clear
// the fitted upper arm even where it extends beyond the painted seam.
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {roundPart} from './kez-skin.mjs';

const torso=[
 [820,181,-138,133],[880,181,-143,138],[920,180,-151,141],
 [963,181,-146,139],[1010,178,-147,139],[1070,171,-152,135],
 [1130,175,-150,131],[1190,179,-148,133],[1245,184,-146,134],
 [1305,182,-139,122],[1355,179,-133,105],[1390,171,-122,92],
 [1420,162,-105,76],[1443,147,-93,72],[1463,117,-78,74],[1483,80,-67,78]
];
const sleeve=[
 [782,199,292,-26,88],[830,199,291,-26,87],[846,202,290,-29,86],[880,206,291,-36,82],
 [910,203,296,-43,60],[933,199,301,-50,44],[975,194,299,-63,39],
 [1030,187,296,-77,39],[1080,177,289,-88,39],[1110,173,282,-93,40],
 [1150,166,275,-99,40],[1205,156,267,-105,43],[1265,143,257,-109,50],
 [1310,129,246,-109,71],[1358,109,234,-108,76],[1380,99,224,-105,67],
 [1407,82,204,-97,52],[1428,76,177,-87,40],[1450,65,153,-74,30],
 [1460,59,129,-67,18],[1477,55,76,-39,2]
];
const {abs,sin,cos,max,min}=Math;
const bell=(v,c,w)=>Math.exp(-(((v-c)/w)**2));
const clamp=t=>max(0,min(t,1));
export function hem(x,z){
 return 880+7.6*Math.tanh(z/66)+2*cos(x*.031)+1.2*sin(x*.014+z*.048);
}
export function cuff(x,z){
 return 842+(.08*(abs(x)-248))+z*.022+9*clamp((z-47)/40)**2+(x>0?-1:1.5);
}
export function neckline(x,z){
 return 1465-139*max(0,1-abs(x+3)/73)*clamp((z-16)/36);
}
export function section(y){
 const [rx,b,f]=patternRow(torso,y),[l,r,back,front]=patternRow(sleeve,y);
 const armWidth=(r-l)*.5,armDepth=(front-back)*.5;
 const crease=bell(y,994,108),sag=bell(y,945,70);
 return (x,z)=>{
  const a=abs(x);
  // Broad front and rear panels. Add diagonal tension folds from the
  // lower side seams and compress the cloth immediately above the hem.
  const v=(z-(f+b)*.5)/((f-b)*.5);
  const folds=1.52*sin(.073*x+.012*y+.75*sin(z*.049+y*.034))
   +.84*sin(.149*x-.018*y+.031*z+sin(x*.078-y*.052));
  const diagonal=sin(.064*y+.056*a+.1*sin(z*.02)+Math.sign(x));
  const trunk=(Math.pow((a/rx)**2.55+abs(v)**2.55,1/2.55)-1)*132
   -folds-3.1*diagonal*bell(y,1026,108)-2.2*sin(y*.169+sin(x*.048+y*.057)+.6*sin(.074*x))*sag;
  const h=(a-(l+r)*.5)/armWidth,d=(z-(back+front)*.5)/armDepth;
  const ridge=sin(y*.13+z*.048+1.32*sin(x*.036)+.3*Math.sign(x));
  const arm=(Math.hypot(h,d)-1)*armWidth
   -(3.55*ridge+1.85*cos(y*.223-z*.057+x*.034))*crease
   -1.42*sin(x*.133+z*.081+y*.014)*bell(y,1230,140);
  const k=clamp((y-1100)/140)*39;
  const smooth=k?max(0,k-abs(trunk-arm))**2/(4*k):0;
  return min(trunk,arm)-smooth;
 };
}

// A surface net keeps a single connected shell across the two armholes.
// Each sign-changing edge contributes a quad. Give adjacent cells the
// same vertex and start the cut edges well inside the sampled volume.
function shell(){
 const step=6,origin=[-330,786,-180],nx=111,ny=115,nz=61;
 const stride=[1,nx,nx*ny],count=nx*ny*nz;
 const values=new Float32Array(count),lookup=new Int32Array(count).fill(-1);
 for(let y=0;y<ny;y++){
  const field=section(origin[1]+step*y);
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)
   values[x+nx*(y+ny*z)]=field(origin[0]+step*x,origin[2]+step*z);
 }
 const corners=Array.from({length:8},(_,k)=>[k&1,(k>>1)&1,(k>>2)&1]);
 const offsets=corners.map(([x,y,z])=>x+nx*(y+ny*z));
 const vertices=[],triangles=[];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const i=x+nx*(y+ny*z);
  let mask=0;
  for(let j=0;j<8;j++)if(values[i+offsets[j]]<0)mask|=1<<j;
  if(mask===0||mask===255)continue;
  const sum=[0,0,0];
  let n=0;
  for(let j=0;j<8;j++)for(let axis=0;axis<3;axis++){
   if(j&(1<<axis))continue;
   const a=i+offsets[j],u=values[a],v=values[a+stride[axis]];
   if((u<0)===(v<0))continue;
   for(let c=0;c<3;c++)sum[c]+=corners[j][c];
   sum[axis]+=u/(u-v);n++;
  }
  lookup[i]=vertices.push([x,y,z].map((q,k)=>origin[k]+step*(q+sum[k]/n)))-1;
  if(!(x&&y&&z))continue;
  for(let a=0;a<3;a++){
   if((values[i]<0)===(values[i+stride[a]]<0))continue;
   const j=stride[(a+1)%3],k=stride[(a+2)%3];
   const ring=[i,i-j,i-j-k,i-k].map(t=>lookup[t]);
   if(ring.includes(-1))throw Error('Missing shirt cell');
   if(values[i]>0)ring.reverse();
   triangles.push([ring[0],ring[1],ring[2]],[ring[0],ring[2],ring[3]]);
  }
 }
 return {name:'Kez · Work jacket',kind:'canvas',layer:'shirt',vertices,triangles};
}

export function kezShirtShell(){
 const lower=trimPanel(shell(),(x,y,z)=>y-(abs(x)>195?cuff(x,z):hem(x,z)));
 return roundPart(trimPanel(lower,(x,y,z)=>neckline(x,z)-y));
}
