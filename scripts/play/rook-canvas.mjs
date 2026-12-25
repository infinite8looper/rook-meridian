// A rest-space material for neutral trousers. Use the finished surface
// for the cut so the grain scale is independent of camera and leg pose.
import {bakeCloth} from './rook-lapel.mjs';
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{
 const u=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return u*u*(3-2*u);
};
const bell=(x,s)=>Math.exp(-((x/s)**2));
function hash(i,j,k){
 let z=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2246822519);
 z=Math.imul(z^z>>>13,1274126177);
 return ((z^z>>>16)>>>0)/4294967296-.5;
}
// Sampling the same field on both sides of a split vertex avoids a
// change of pattern when the texture island turns the corner.
export function grain(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
 const u=x-i,v=y-j,w=z-k;
 const line=(b,c)=>mix(hash(i,b,c),hash(i+1,b,c),u);
 return mix(mix(line(j,k),line(j+1,k),v),mix(line(j,k+1),line(j+1,k+1),v),w);
}
export function twill(tag,x,y,z,data,offset){
 const u=Math.abs(x),low=smooth(755,345,y);
 const front=z+5+39*low;
 const outer=smooth(111,155,u);
 const knee=bell(y-488,57),hem=bell(y-165,54);
 const dye=grain(x/57,y/56,z/57);
 const fold=grain(x/18,y/33,z/20);
 const drag=grain(x/23,y/6+fold,z/21);
 const yarn=grain(x*1.1,y*.94,z*1.1);
 const lint=grain(x*.38,y*.35,z*.38);
 const along=x*.8+z*.57;
 const diagonal=Math.sin(3.4*along+3.2*y+.3*fold);
 const line=front+4*Math.sin(.025*y+.7*Math.sign(x))+fold*5;
 const thread=smooth(.05,.5,Math.sin(1.28*y));
 const welt=outer*smooth(937,820,y)*(-17*bell(line,2)+8*bell(line-3,1.6)
  +14*thread*(bell(line-5,.9)+bell(line+4,.9)));
 const turn=-15*bell(y-112,2)+7*bell(y-117,2)+9*bell(y-122,1)*smooth(-.3,.25,Math.cos(along*1.2));
 // Gather the cloth at the back of the knee and the boot. Keep each
 // crease on a continuous curve around the leg, with a lit upper fold.
 const back=smooth(42,-34,front),side=Math.sign(x);
 const inner=smooth(114,49,u-32*low);
 const stress=bell(y-692,57)*back;
 const nearBoot=bell(y-212,70);
 const arc=y+.27*front+7*Math.sin(.034*u+side)+4*fold;
 const pinch=Math.sin(.117*arc+2*side+.17*Math.sin(u*.11));
 const ridge=3.2*Math.sin(.117*arc+2*side-.6)-5*bell(pinch+.84,.22);
 const folds=ridge*(nearBoot+.93*knee*(.22+.78*back)+.75*stress);
 const edge=bell(y-755-.3*u,29)*back;
 const shade=-4*inner-8*bell(y-979,43)-4*edge-1*smooth(20,-92,front);
 const wear=3*hem+2*knee+5*outer+4*bell(y-820,40)*back;
 const pocket=tag===-2?6:tag===-3?-9+22*smooth(.2,.8,Math.sin(.96*(u+y))):0;
 const value=52+9*dye+9*fold+7*drag+26*yarn+10*lint+3*diagonal+
  welt+turn+wear+shade+folds+pocket;
 data[offset]=value;data[offset+1]=value-5;data[offset+2]=value-6;data[offset+3]=255;
}

// Collect the visible cloth samples once, while the mesh still carries
// the original material. Independent review cameras never enter this set.
export function fabricViews(draws,reference,cameras,decode,render){
 const frames=[];
 const lower=draws.filter(d=>/arrival (trouser seat|uniform|boot)|resting hand neutral/.test(d.key));
 for(const sheet of reference.images){
  if(!['body','rear'].includes(sheet.name))continue;
  const map=decode('rook-fit-'+sheet.name)[0];
  const stride=map.w;
  for(const [i,[left,top,w,h]] of sheet.cells.entries()){
   const [yaw,cx,cy,field,pitch=0,roll=0]=cameras[sheet.name][i];
   if(pitch||!(field>0))throw Error('Expected standing camera');
   const {depth}=render(lower,yaw,w*2,h*2,cy,field,cx*2,0,roll,true);
   const rad=yaw*Math.PI/180,turn=roll*Math.PI/180;
   const sx=Math.sin(rad),sz=Math.cos(rad),cs=Math.cos(turn),sn=Math.sin(turn);
   const scale=h/(field*1000),values=new Float32Array(w*h);
   for(let j=0;j<h;j++)for(let k=0;k<w;k++){
    const q=4*((j+top)*stride+k+left),data=map.pixels;
    const red=data[q],green=data[q+1],blue=data[q+2];
    // Exclude the studio paper, leather, hands, wristband and boot uppers.
    if(green>79||green<18||red-blue>16||green-blue>8||blue-red>5)continue;
    values[j*w+k]=.25*red+.5*green+.25*blue;
   }
   frames.push({w,h,cx,cy:cy*1000,scale,sx,sz,cs,sn,depth,values});
  }
 }
 if(frames.length!==8)throw Error('Missing standing cloth references');
 return frames;
}

// Pull samples back through the calibrated camera roll, rejecting hidden
// surfaces before interpolation. Combine in garment space, once per texel.
export function fabricTone(frames,x,y,z){
 let sum=0,weight=0;
 for(const f of frames){
  const {w,h,cx,cy,scale,sx,sz,cs,sn,depth,values}=f;
  const range=8000-x*sx-z*sz,k=8000/range;
  const a=(cx-w/2+scale*(z*sx-x*sz))*k,b=(cy-y)*scale*k;
  const u=w/2+cs*a-sn*b,v=h/2+sn*a+cs*b;
  if(u<.5||v<.5||u>=w-.5||v>=h-.5)continue;
  const inv=depth[Math.floor(v*2)*2*w+Math.floor(u*2)];
  if(!inv)continue;
  const diff=Math.abs(1000/inv-range);
  if(diff>=3.5)continue;
  const i=Math.floor(u-.5),j=Math.floor(v-.5),at=j*w+i;
  const l=values[at],r=values[at+1],p=values[at+w],q=values[at+w+1];
  if(!l||!r||!p||!q)continue;
  const t=u-i-.5,s=v-j-.5;
  const importance=scale*smooth(3.5,.35,diff);
  sum+=mix(mix(l,r,t),mix(p,q,t),s)*importance;
  weight+=importance;
 }
 return (sum-46*weight)/(.24+weight);
}

export function fitCanvas(draws,frames){
 const pants=draws.filter(d=>d.key==='fitting arrival trouser seat rook');
 if(pants.length!==1||pants[0].obj.m.swatch!=='rear')throw Error('Expected fitted trousers');
 return bakeCloth(pants,(tag,x,y,z,pixels,at)=>{
  twill(tag,x,y,z,pixels,at);
  const tone=fabricTone(frames,x,y,z)*smooth(97,163,y)*smooth(977,901,y);
  for(let c=0;c<3;c++)pixels[at+c]+=1.04*tone;
 },'canvas');
}
