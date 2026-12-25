// Kez 01 jacket only. Lock each pigment sample to a fixed rest position.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {kezArt} from './kez-measure.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {project} from './reference-tailor.mjs';
import {digest} from './reference-set.mjs';

export const canvasColors=Object.fromEntries(['fold','canvas','thread','brass','welt','pocket','band','facing','lining']
 .map(k=>[k,'#969696']));
const clamp=t=>Math.max(0,Math.min(1,t));

export function kezCanvas(views){
 const file=join(kezArt,'body.png');
 const fineFile=join(kezArt,'rear.png');
 const rearSource=digest(readFileSync(fineFile));
 if(JSON.parse(readFileSync(join(kezArt,'reference.json'))).hashes.rear!==rearSource)
  throw Error('Expected the Kez 01 rear sheet');
 // Unbroken canvas between the yoke and tear on the high-resolution rear.
 const grain=execFileSync('ffmpeg',['-v','error','-i',fineFile,'-vf','crop=112:90:150:356','-pix_fmt','rgba','-f','rawvideo','-']);
 const source=digest(readFileSync(file));
 if(JSON.parse(readFileSync(join(kezArt,'reference.json'))).hashes.body!==source)
  throw Error('Expected the Kez 01 standing sheet');
 const sheet={w:2172,pixels:execFileSync('ffmpeg',['-v','error','-i',file,'-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:7e6})};
 const patch=(id,points,holes=[])=>pigmentIsland(sheet,views['body-'+id].cell,[points],holes,
  (r,g,b)=>r>g+3&&g>b+3&&r<151&&r-b<47);
 // Leave the opening, metal snaps and the wrist beyond the turned band
 // out of the cloth. The chest pocket has a separate chart.
 const front=patch(1,[[134,375],[130,316],[138,260],[159,165],[176,150],[212,134],
  [242,177],[254,177],[283,136],[332,159],[356,242],[366,321],[359,375],[334,374],
  [331,350],[320,334],[319,355],[178,355],[177,331],[163,352],[161,375]],
  [[[245,193],[258,193],[255,355],[243,355]],[[269,193],[320,193],[315,255],[269,255]]]);
 const rear=patch(4,[[36,380],[34,307],[58,167],[98,136],[192,134],[234,151],
  [266,293],[263,379],[236,379],[224,337],[220,362],[80,362],[79,339],[65,381]]);
 const right=patch(3,[[116,188],[145,159],[164,170],[176,244],[178,304],[183,367],[156,378],[128,310]]);
 const left=patch(5,[[105,365],[116,228],[119,182],[143,159],[166,182],[171,253],[143,347],[130,377]]);
 const pocket=patch(1,[[273,198],[313,201],[310,249],[274,249]]);
 return {source,rearSource,grain,front,rear,right,left,pocket,views};
}

export function dyeCanvas(maps){
 const {abs,sin,cos}=Math;
 const under=[0,0,0],side=[0,0,0];
 return (kind,x,y,z,light,out,i)=>{
  if(kind==='brass'){
   const value=0.14+.92*light+Math.max(0,light-1.055)*1.6;
   out[i]=132*value;out[i+1]=96*value;out[i+2]=54*value;
   return;
  }
  const a=abs(x);
  const arm=clamp((a-164)/38);
  const axis=247-63*clamp((y-1081)/298);
  const middle=arm*(29-69*clamp((y-837)/280));
  const rear=z<middle;
  const canvas=rear?maps.rear:maps.front;
  const p=[x,y,z];
  const [u,v]=project(maps.views[rear?'body-4':'body-1'],p);
  const depth=kind==='pocket'?pigmentAt(maps.pocket,u-.5,v-.5,under):
   pigmentAt(canvas,u-.5,v-.5,under);
  const sideWeight=arm*clamp((abs(x)-axis-8)/34)*clamp((1480-y)/90);
  if(sideWeight){
   const [a,b]=project(maps.views[x>0?'body-3':'body-5'],p);
   pigmentAt(x>0?maps.right:maps.left,a-.5,b-.5,side);
  }
  const edge=clamp(depth/8);
  const join=clamp((y-1350)/32);
  const fault=clamp((abs(x)-156)/10)*clamp((210-abs(x))/21)*clamp((1133-y)/161);
  const seam=kind==='thread'?15+13*sin((x+y+z)*1.16):
   kind==='welt'?15:kind==='facing'?-17:kind==='fold'?4:kind==='band'?1:0;
  const mirror=(x,n)=>Math.floor(Math.abs(Math.abs(x)%(2*n)-n));
  const u0=mirror(x*.76+z*.54+4.3*sin(.073*y+z*.03),111);
  const v0=mirror(y*.82-z*.51+x*.20+3.7*sin(.044*z+.06*x),89);
  const grain=(i,j)=>{
   const k=4*(112*j+i),src=maps.grain;
   const avg=(src[k-12]+src[k+12]+src[k-1344]+src[k+1344])*.25;
   return src[k]-.72*avg-20.2;
  };
  // Two different directions keep the grain from stretching across
  // the rounded shoulder where a single chart turns edge-on.
  const fine=grain(3+u0%106,3+v0%83);
  const cross=grain(3+mirror(z*1.12-.17*x+.28*y,105),3+mirror(y*.96+.36*x,82));
  const cotton=fine*.49+cross*.56;
  const weave=cotton*(.24+.62*join+.19*arm)
   +.58*cos(.89*x+.74*y+1.04*z)+.65*sin(1.57*y+.4*x-.4*z);
  const fleck=sin(109.1*x+47*y+10.9*z)*3237.3;
  const noise=(5.2+5*join)*(fleck-Math.floor(fleck)-.5);
  const tone=.73+.33*light;
  for(let c=0;c<3;c++){
   const dye=under[c]*(1-sideWeight)+side[c]*sideWeight;
   const ref=66-10*c;
   const strength=(.88-.43*edge)*(1-.69*join)*(1-.78*fault);
   if(kind==='lining'){
    out[i+c]=(41-c*4+noise+weave)*tone;
    continue;
   }
   out[i+c]=((dye-ref)*strength+ref+seam+weave+noise)*tone;
  }
 };
}
