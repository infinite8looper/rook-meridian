import {eyes} from './door-fit-beat.mjs';
import {senetEye} from './senet-pigment.mjs';
import {clothRelief} from './senet-leather.mjs';

const sat=t=>Math.min(1,Math.max(0,t));
const bell=t=>Math.exp(-t*t);
export function tailor([x,y,z]){
 // The back panel should support the shoulder strap through the turn.
 const rear=sat((-z-47)/48)*sat((y-1240)/100)*sat((1460-y)/63)*sat((153-x)/50);
 z-=5.5*rear;
 const wrist=sat((y-1045)/54),cap=sat((1395-y)/78);
 const area=sat((x-130)/38)*wrist*cap;
 if(!area)return [x,y,z];
 const axis=156+.183*(1380-y),d=x-axis;
 const pleat=(clothRelief(x,y,z)-1)*18+1.4*Math.sin((y-.31*z+.17*x)*.27);
 const line=y*.083+z*.019+.00053*z*z-.0002*d*d;
 const fold=Math.sin(line+.34*Math.sin(z*.06))+.32*Math.cos(2*line);
 const round=area*(3+.55*pleat+1.25*fold)/Math.max(30,Math.hypot(d,z));
 return [x+d*round,y,z+z*round];
}

export function doorLight(meshes,pixels,ids,xyz,depth,w,h,n,fit){
 // The two eyes stay in their own sockets. Refract the rotating iris
 // beneath the cornea while keeping the eyelid shadows and trim fixed.
 const color=[0,0,0];
 const a=-fit.head[1]*Math.PI/180;
 const aim=meshes.map(m=>m.kind==='eye'?eyes(fit,m.vertices[0]):null);
 const offsets=[2,5,14,32].map(s=>s*n);
 for(let i=0;i<w*h;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],j=i*4,x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2];
  const eye=m.kind==='eye',skin=m.kind==='skin',hair=m.layer==='hair'&&m.kind!=='brow';
  if(eye){
   const [X,Y,Z]=m.vertices[0];
   const dx=x-X,dy=y-Y,dz=z-Z+16;
   // Aim at one listener in head space. Each cornea sees a slightly
   // different angle. Preserve the underlying orbital centres.
   const [yaw,pitch]=aim[ids[i]];
   const q=dz*Math.cos(yaw)+dx*Math.sin(yaw);
   const u=dx*Math.cos(yaw)-dz*Math.sin(yaw),v=dy*Math.cos(pitch)-q*Math.sin(pitch);
   const r=fit.clip?.90:1;
   senetEye(color,u*r,v*r,q*Math.cos(pitch)+dy*Math.sin(pitch),X>0,Math.sin(a),Math.cos(a));
   // A slightly magnified iris under the cornea. Tint the exposed
   // sclera with lid shadow as the gaze crosses the nose. Keep the
   // small window catchlight separated from the pupil centre.
   const white=fit.clip?sat((Math.hypot(u,v)-6.2)/1.5):0;
   const shade=1-white*(.21+.17*bell((dy-2.5)/2.4)+.19*sat((Math.abs(dx)-7)/6));
   const reflection=fit.clip?bell((u+1.7)/.87)*bell((v-.78)/.59)*117:0;
   for(let k=0;k<3;k++)pixels[j+k]=color[k]*shade+reflection*[.86,.93,1][k];
  }
  const d=1/depth[i];
  let shade=0,rim=0;
  for(const offset of offsets){
   const dx=offset*w,side=i-offset;
   const near=(d-1/depth[side-dx]);
   shade+=sat(near/(offset/n*2)-.5)*sat(1-near/175);
   rim+=sat((1/depth[side]-d-1)/(offset/n*2));
  }
  const dz=(k)=>Math.max(-.87,Math.min(.87,(1/depth[i+k]-d)*n));
  const turn=dz(1)-dz(-1),lift=dz(w)-dz(-w);
  const back=sat(.6-.5*turn+.2*lift);
  const metal=m.layer==='harness',shirt=m.layer==='shirt';
  const amb=1-.155*shade;
  // Depth derivatives keep the light attached to the actual sleeve pleats.
  const weave=m.name.includes('sleeve')||m.name.includes('cuff');
  const buckle=m.kind==='metal'||m.kind==='iron';
  const sideLight=.5+.46*Math.tanh(1.4*lift-.78*turn);
  const diffuse=skin?.65+.24*back:eye?1.03:hair?.75:buckle?.89+.28*sideLight:metal?.67+.44*back:weave?.39+.98*sideLight:.46+.72*back;
  const thread=shirt?10*Math.sin(3.5*y+1.58*x+2*z)*Math.cos(2*y-.8*z):0;
  const scintillation=hair?Math.max(0,Math.sin(.141*x+.097*y+.19*z))**12:0;
  let edge=rim*(hair?3.5+scintillation*13:skin?1.8:m.kind==='brow'?0:shirt?9:8);
  const sleeve=sat((x-115)/41)*sat((1435-y)/65);
  const line=y*.083+z*.019+.00053*z*z-.0002*(x-156-.183*(1380-y))**2;
  const diagonal=.047*y-.039*z+.24*Math.sin(.044*z+.016*y)+.00034*z*z;
  const wrinkle=1-.216*bell(Math.cos(diagonal)/.24)+.084*Math.cos(diagonal-.65)
   -.082*bell(Math.cos(line+.34*Math.sin(z*.06))/.19);
  const light=shirt?1+sleeve*(wrinkle-1):1;
  const cut=skin?1-.29*bell((y-1462)/46)*bell((z-38)/42):1;
  const rain=shirt||metal?Math.sin(39.61*Math.floor(x*.93)+63.11*Math.floor(y*.92)-31.62*Math.floor(z*.91))*954.54:0;
  const sparkle=shirt||metal?Math.max(0,rain-Math.floor(rain)-.978)*4750*sideLight:0;
  const shine=buckle?Math.max(0,sideLight-.63)*165:metal?Math.max(0,back-.8)*225:0;
  const reflected=hair?.27+.73*sat((y-1521)/122):0;
  const glint=reflected*scintillation*(.23+sat((x+22)/96))*22;
  for(let k=0;k<3;k++){
   let v=pixels[j+k];
   if(shirt||metal)v=(v-93)*1.14+85;
   pixels[j+k]=(v+thread)*diffuse*amb*cut*light*[1,.905,.82][k]+(edge+shine)*[1,.77,.48][k]+(glint+sparkle)*[1,.86,.76][k];
  }
  if(fit.clip)rainLight(pixels,j,skin,hair,m,x,y,z,depth,i,w,n,d,a,amb,rim);
 }
}

// Moisture gives the workshop lamp a warm reflection, while the open
// yard contributes cooler edge light. Skin normals use a wider footprint
// than the pore texture. The wet bands move with the hair, not the pixels.
function rainLight(pixels,j,skin,hair,mesh,x,y,z,depth,i,w,n,d,bend,amb,rim){
 if(!skin&&!hair)return;
 let warm=0,cool=0,tone=1;
 if(skin){
  const axis=o=>{
   const a=1/depth[i-o]-d,b=1/depth[i+o]-d;
   return Math.abs(a)>10||Math.abs(b)>10?0:(b-a)*.25;
  };
  const u=axis(2*n),v=axis(2*n*w);
  const inv=1/Math.sqrt(1+u*u+v*v);
  const lamp=sat((.85-.35*u-.394*v)*inv);
  const skylight=sat((.58+.79*u-.19*v)*inv);
  const tip=bell((x+1)/14)*bell((y-1545)/20);
  const ridge=bell(x/6)*bell((y-1566)/27);
  const cheek=bell((Math.abs(x)-44)/20)*bell((y-1553)/17);
  const lip=bell((x+1)/23)*bell((y-1508)/6);
  const fold=bell((Math.abs(x)-6)/2.25)*bell((y-1599)/9);
  const nostril=bell((Math.abs(x+1.5)-8)/3.7)*bell((y-1537)/2.9);
  const face=sat((z-46)/39);
  const wet=.71+.22*Math.sin(x*1.53+z*.21)*Math.sin(.93*y-.6*x);
  const convex=.22+.78*sat(tip+ridge+cheek+lip+.72*bell((y-1620)/24));
  warm=face*wet*(convex*(11*lamp**11+48*lamp**31)+15*tip+10*ridge+9*cheek+8*lip);
  cool=face*(13*skylight**5+37*skylight**16);
  tone=.95+face*(.07*lamp-.16*lip-.16*fold-.37*nostril-.33*bell((x+1)/14)*bell((y-1532)/4));
 }else{
  const light=sat(.4+(x+28)/150)*sat((y-1482)/150);
  const lock=mesh.fibre?.34+mesh.tone*.66:.11;
  const t=.077*y+.035*z-.031*x+.72*Math.sin(.15*x+.082*z)+bend+
   .71*Math.sin(.12*y+.22*x-.08*z)+.3*Math.cos(.19*y-.17*z);
  const line=bell(Math.sin(t)/.21),glow=bell(Math.sin(t+.21)/.56);
  warm=lock*light*(22*glow+78*line+rim*4);
  cool=lock*sat((y-1581)/65)*sat((36-x)/81)*(17*glow+57*line+rim*5);
  tone=.89;
 }
 for(let k=0;k<3;k++)pixels[j+k]=tone*pixels[j+k]+amb*(warm*[1,.8,.54][k]+cool*[.6,.82,1][k]);
}
