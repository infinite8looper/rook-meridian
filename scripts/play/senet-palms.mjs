// Local rear-sheet crops in the 543 x 1448 cells. Keep the brass
// cuffs, pockets, background and gaps between fingers out of the skin.
// Coordinates are local to each crop, with a margin inside the contour.
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {senetFingers} from './senet-hands.mjs';

export function senetPalms(sheets,views){
 function patch(view,x,y,w,h,trace){
  const [u,v]=views['rear-'+view].cell;
  return pigmentIsland(sheets.rear,[x+u,y+v,w,h],[trace],[],
   (r,g,b)=>r>92&&r-g>20&&g-b>5);
 }
 return {
  right:patch(1,412,717,50,79,[[4,3],[29,0],[42,36],[46,44],[40,68],[34,69],
   [32,49],[19,44],[15,51],[9,38]]),
  left:patch(2,63,715,51,81,[[19,0],[43,6],[36,36],[31,50],[22,45],[13,52],
   [10,67],[6,73],[3,43],[5,36]]),
  pad:patch(1,108,717,51,64,[[9,0],[42,4],[48,28],[40,38],[35,51],[27,45],
   [15,46],[4,42],[6,28]]),
  thumb:patch(2,375,719,52,55,[[9,1],[41,0],[48,32],[39,42],[22,51],[10,40]])
 };
}

export function handPigment(patches,frames,x,y,z,light,plate,cuffs,out,tmp){
 const {abs,min,max,exp,sin,cos,floor,hypot}=Math;
 const s=x>0?1:-1,X=abs(x);
 const smooth=t=>{const r=max(0,min(1,t));return r*r*(3-2*r)};
 const bell=q=>exp(-q*q);
 const hash=sin(31.77*floor(x*3.8)+72.337*floor(y*3.8)-41.09*floor(z*3.8))*7347.34;
 const grain=hash-floor(hash)-.5;
 const fold=sin(.78*y+.38*z-.31*x+.57*sin(z*.9));
 const cuff=865+.18*(X-230)+.23*(z-53);
 const shade=cuffs?1-.49*smooth((y-cuff+17)/20):1;
 const knuckle=smooth((X-226)/14);
 const palm=smooth((227-X)/13);
 const pad=smooth((z-80)/17)*palm;
 const heel=smooth((y-795)/60);
 const roll=smooth((y-772)/37);
 const back=smooth((X-216)/28);
 const u=24+s*((z-58)*.45+(X-232)*.21),v=8+.49*(855-y);
 const mirror=(x,m)=>m-abs(abs(x)%(m*2)-m);
 const stain=(map,a,b,k)=>{
  if(!k)return;
  const dx=mirror(a,map.w-1),dy=mirror(b,map.h-1);
  const d=pigmentAt(map,dx,dy,tmp);
  const gain=k*(1-smooth(d/9));
  for(let c=0;c<3;c++)out[c]+=(tmp[c]-out[c])*gain;
 };
 out[0]=170;out[1]=111;out[2]=85;
 const broad=sin(.18*x+.21*y+.07*z)*cos(.17*y+.13*z);
 const a=u+1.42*broad+sin(.27*y),b=v+.43*fold;
 stain(s===1?patches.right:patches.left,a,b,.43*back*roll);
 stain(patches.pad,12+.36*z+.48*x,.62*y+.18*z,.27*(1-back));
 stain(patches.thumb,18+.75*z,.84*y+.22*X,.24*pad);
 stain(s===1?patches.right:patches.left,18+.4*x+.35*y+.33*z,.74*y-.61*z+3*broad,.12);
 let joint=0,tendon=0,furrow=0,edge=0,blush=0,near=Infinity,second=Infinity;
 let nailU=0,nailV=0,closest=Infinity;
 for(const {chain,base,t,n,u:across,length,width,id} of frames){
  const thumb=id.endsWith('thumb');
  if(plate){
   const dx=x-base[0],dy=y-base[1],dz=z-base[2];
   const q=v=>dx*v[0]+dy*v[1]+dz*v[2];
   const ta=q(t)/length,ua=q(across)/width;
   const r=hypot(ta-.5,ua,q(n)/5);
   if(r<closest){closest=r;nailU=ua;nailV=ta}
   continue;
  }
  const [root,middle,end,tip]=chain;
  const dy=y-root[1],dz=z-root[2];
  let closestBone=Infinity;
  for(let j=0;j<3;j++){
   const p=chain[j],q=chain[j+1],vx=q[0]-p[0],vy=q[1]-p[1],vz=q[2]-p[2];
   const dx=x-p[0],dy=y-p[1],dz=z-p[2];
   const k=min(1,max(0,(dx*vx+dy*vy+dz*vz)/(vx*vx+vy*vy+vz*vz)));
   closestBone=min(closestBone,(dx-vx*k)**2+(dy-vy*k)**2+(dz-vz*k)**2);
  }
  if(closestBone<near){second=near;near=closestBone}
  else second=min(second,closestBone);
  if(!thumb){
   const drift=(y-root[1])/(870-root[1]);
   const span=dz-drift*(55-root[2])*.59;
   tendon+=bell(span/3.1)*bell((y-823)/32)*knuckle;
   joint+=bell((dy-2)/6.4)*bell(dz/6.6)*knuckle;
   edge+=bell((span+4.35)/2.3)*bell((y-820)/28)*knuckle;
  }
  for(const [i,p] of [middle,end].entries()){
   const h=y-p[1]+(X-abs(p[0]))*(thumb?.06:i?.54:.24)+.11*(z-p[2]);
   const k=bell((z-p[2])/7.55)*bell((x-p[0])/11.8);
   furrow+=k*(bell(h/.76)+.45*bell((h+2.31)/.57)+.31*bell((h-1.86)/.56));
   blush+=k*bell(h/6);
  }
  blush+=bell((x-tip[0])/9)*bell((y-tip[1])/8)*bell((z-tip[2])/8);
 }
 if(plate){
  const cuticle=bell((nailV-.018)/.061);
  const free=smooth((nailV-.78+.15*nailU**2)/.21);
  const shine=bell((nailU+.17)/.136)*bell((nailV-.49)/.4);
  const rim=smooth((abs(nailU)-.29)/.21);
  const gain=(.37+.57*light)*(1-.2*cuticle-.21*rim);
  for(let c=0;c<3;c++)out[c]=gain*([184,128,106][c]+[27,48,47][c]*free+grain*5+shine*22);
  return;
 }
 const lines=bell((y-816+.29*(z-57)+.004*(z-57)**2)/1.31)
  +.8*bell((y-798-.19*(z-57)+.008*(z-57)**2)/1.05)
  +.5*bell((y-843+.22*(z-57))/1.67);
 const web=smooth((20-Math.sqrt(second))/11)*smooth((813-y)/18);
 const ridge=(z-62)+.31*(y-825)+1.51*sin(.18*y+.08*x);
 const vein=bell(ridge/1.43)*bell((y-837)/22)*knuckle;
 const dry=bell((y-813-.23*(z-72))/1.16)*bell((z-74)/5.3)*knuckle;
 const speck=smooth((grain-.38)/.14)*smooth((broad-.27)/.62);
 const tint=23*dry-25*speck+2*fold+2.7*broad+grain*14+24*joint+9*tendon-13*edge-23*furrow-24*lines*palm;
 const warm=blush+.58*joint+.41*pad;
 const exposure=(.405+.65*light)*shade*(.94+.06*roll+.048*heel)*(1-.27*web);
 for(let c=0;c<3;c++)out[c]=exposure*(out[c]+tint+[5,-6,-5][c]*warm+6*palm-[13,4,1][c]*vein);
}

// Render-only material groups. Each source triangle appears exactly once.
// Keep the original body indices for the rig, checks, pins and OBJ export.
export function handGroups(skin){
 const nail=new Set(skin.nailFaces),hand=new Set(skin.handFaces);
 const parts=['skin','palm','nail'].map(kind=>({name:skin.name+' • '+kind,
  kind,layer:'base',vertices:[],triangles:[]}));
 const mapping=parts.map(()=>new Map());
 for(const [i,t] of skin.triangles.entries()){
  const k=nail.has(i)?2:hand.has(i)?1:0;
  const m=parts[k],map=mapping[k];
  m.triangles.push(t.map(j=>{
   if(!map.has(j))map.set(j,m.vertices.push(skin.vertices[j])-1);
   return map.get(j);
  }));
 }
 parts[1].fingers=senetFingers(skin);
 return parts;
}

export function finishSenetHands(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured){
 if(!textured||!sheets.rear)return;
 const palm=meshes.find(m=>m.kind==='palm');
 if(!palm)return;
 const charts=sheets.palms??=senetPalms(sheets,views);
 const hands=[palm.fingers.slice(0,5),palm.fingers.slice(5)];
 const top=meshes.some(m=>m.layer==='shirt');
 const out=[0,0,0],tmp=[];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const kind=meshes[ids[i]].kind;
  if(kind!=='palm'&&kind!=='nail')continue;
  const p=4*i,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  handPigment(charts,hands[x>0?0:1],x,y,z,pixels[p]/128,kind==='nail',top,out,tmp);
  for(let c=0;c<3;c++)pixels[p+c]=out[c];
 }
}
