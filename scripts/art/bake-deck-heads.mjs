// Bake the original frontal and profile portraits into a continuous head wrap.
// Run from the repository root. ImageMagick is only needed when changing the art.
import {execFileSync} from 'node:child_process';

const size=640, width=2*size;
function read(path){
 return execFileSync('magick',[path,'-resize',width+'x'+size+'!','-colorspace','sRGB','-depth','8','rgb:-'],{maxBuffer:width*size*4});
}
const front=read('assets/art/deck-faces.webp');
const side=read('scripts/art/deck-profiles.webp');
const pixels=Buffer.alloc(width*size*2*3);
side.copy(pixels,width*size*3);

// Each row registers the same anatomical landmark on both photographs.
// Columns give head height, frontal and lateral image rows, and the back and front of the profile.
const landmarks=[
 [1.402,.96,.84,.25,.84],[1.421,.89,.806,.23,.86],[1.45,.754,.697,.21,.89],
 [1.49,.593,.565,.18,.923],[1.536,.39,.428,.15,.854],[1.57,.25,.316,.15,.826],
 [1.606,.10,.203,.19,.78],[1.646,.012,.116,.25,.72],[1.681,.004,.042,.40,.59]
];
const limit=(n,a,b)=>Math.max(a,Math.min(n,b));
const smooth=(a,b,n)=>{const t=limit((n-a)/(b-a),0,1);return t*t*(3-2*t)};
function sample(photo,role,u,v,channel){
 const x=limit(u,0,1)*(size-1)+role*size,y=limit(v,0,1)*(size-1);
 const ix=Math.floor(x),iy=Math.floor(y),jx=Math.min(ix+1,(role+1)*size-1),jy=Math.min(iy+1,size-1);
 const read=(a,b)=>photo[(b*width+a)*3+channel];
 return (read(ix,iy)*(1-x+ix)+read(jx,iy)*(x-ix))*(1-y+iy)+(read(ix,jy)*(1-x+ix)+read(jx,jy)*(x-ix))*(y-iy);
}
for(let row=0;row<size;row++){
 const height=1.681-(1.681-1.402)*row/(size-1);
 const j=landmarks.findIndex(v=>v[0]>=height),low=landmarks[Math.max(0,j-1)],high=landmarks[j];
 const t=(height-low[0])/(high[0]-low[0]||1);
 const [frontY,sideY,back,nose]=low.slice(1).map((v,i)=>v+(high[i+1]-v)*t);
 for(let x=0;x<width;x++){
  const role=Math.floor(x/size),angle=((x%size)/(size-1)-.5)*2*Math.PI;
  const facing=Math.cos(angle);
  const jaw=.16+.27*smooth(1.402,1.50,height);
  const frontX=.5-jaw*Math.sin(angle);
  const ear=.4-.035*role;
  const profileX=ear+facing*(facing>0?nose-ear:ear-back);
  const weight=Math.max(smooth(.77,1.24,Math.abs(angle)),smooth(1.59,1.626,height));
  for(let c=0;c<3;c++){
   const frontal=sample(front,role,frontX,frontY,c);
   pixels[(row*width+x)*3+c]=Math.round(frontal+(sample(side,role,profileX,sideY-.15*smooth(.0,.84,-facing)*(1-smooth(1.42,1.51,height)),c)-frontal)*weight);
  }
 }
}
execFileSync('magick',['-size',width+'x'+2*size,'-depth','8','rgb:-','-quality','91','assets/art/deck-heads.webp'],{input:pixels});
