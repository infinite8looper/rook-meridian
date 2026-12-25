import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {project} from './reference-tailor.mjs';
import {ease as ramp,bell} from './port-watch-shirt.mjs';
import {nailUV,tendons} from './port-watch-hands.mjs';
import {collar,cuff} from './port-watch-shirt.mjs';

// Port watch 01. The 724 px profiles give the backs of the hands, the 1448 px
// rear sheets resolve the palms, wrists and sheen across the thumb base.
// Nail colour comes from the two light thumbnail flecks facing the camera.
const patches={
 backR:['body-3',[[172,368],[193,363],[201,376],[205,388],[177,390]]],
 backL:['body-5',[[118,364],[140,370],[137,388],[110,387],[110,378]]],
 wristR:['rear-1',[[436,712],[465,706],[475,738],[464,749],[436,743]]],
 wristL:['rear-2',[[80,707],[107,714],[100,748],[73,750],[70,737]]],
 palmR:['rear-2',[[384,706],[414,708],[414,740],[403,754],[391,753],[383,720]]],
 palmL:['rear-1',[[129,706],[162,704],[154,735],[144,758],[125,745]]],
 digitR:['body-2',[[153,394],[175,391],[178,403],[176,413],[163,403]]],
 digitL:['body-6',[[189,392],[211,390],[205,404],[190,415],[185,411]]],
 nailR:['body-1',[[156,401],[160,400],[162,405],[161,406],[157,405]]],
 nailL:['body-1',[[317,398],[322,399],[321,403],[318,404],[316,403]]]
};
export function handSamples(sheets,views){
 const maps={},audit={};
 for(const [name,[id,outline]] of Object.entries(patches)){
  const xs=outline.map(([x])=>x),ys=outline.map(([,y])=>y);
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  const v=views[id],[l,t]=v.cell;
  const area=pigmentIsland(sheets[id.split('-')[0]],[l+x,t+y,w,h],
   [outline.map(([a,b])=>[a-x,b-y])],[],(r,g,b)=>r>g+17&&g>b+4&&b>25);
  const mean=[0,0,0];
  for(let j=0;j<w*h;j++)if(!area.distance[j])for(let c=0;c<3;c++)mean[c]+=area.rgb[3*j+c];
  for(let c=0;c<3;c++)mean[c]=Math.round(mean[c]/area.count);
  maps[name]={v,x,y,...area,mean};
  audit[name]={id,outline,taps:area.count,mean};
 }
 return {maps,audit};
}

export function fingerFields(digits){
 const chains={right:[],left:[]};
 for(const [key,p] of Object.entries(digits)){
  const [side,name]=key.split('-');
  const bones=p.slice(0,-1).map(([x,y,z],j)=>{
   const [a,b,c]=p[j+1],d=Math.hypot(x-a,y-b,z-c);
   return {x,y,z,d,u:(a-x)/d,v:(b-y)/d,w:(c-z)/d};
  });
  chains[side].push({name,bones});
 }
 return chains;
}

// Continuous distance to each measured, curled finger. Use the runner-up
// for contact shadow, and the closest bone for the pair of short flexion lines.
function joints(chains,x,y,z){
 let best=Infinity,next=Infinity,fold=0,red=0,pad=0,thumb=false,first=false;
 for(const {name,bones} of chains){
  let dist=Infinity,crease=0,tip=0,base=false;
  for(let j=0;j<3;j++){
   const b=bones[j],a=x-b.x,c=y-b.y,d=z-b.z;
   const h=b.u*a+b.v*c+b.w*d,t=Math.max(0,Math.min(b.d,h));
   const dd=(a-b.u*t)**2+(c-b.v*t)**2+(d-b.w*t)**2;
   if(dd<dist){
    dist=dd;base=j===0&&h<b.d*.5;crease=j!==2&&h>b.d*.5?h-b.d:h;
    tip=j===2?ramp(h/b.d):0;
   }
  }
  if(dist>=best){next=Math.min(next,dist);continue}
  next=best;best=dist;
  const close=ramp((16-Math.sqrt(dist))/6);
  const phase=crease+.61*Math.sin(.36*z+.17*y)+.32*Math.cos(.58*x);
  fold=close*(bell(phase/.73)+.53*bell((phase+2)/.55)+.31*bell((phase-2.5)/.45));
  red=close*bell(crease/5)*(name==='thumb'?.81:1);
  pad=tip*close;
  thumb=name==='thumb'&&dist<320;
  first=base;
 }
 const web=ramp((19.4-Math.sqrt(next))/9.1)*ramp((827-y)/22);
 return [web,fold,red,pad,thumb,first];
}
const repeat=(x,n)=>Math.abs(x-2*n*Math.floor((x+n)/(2*n)));
function swatch(m,u,v,out){
 pigmentAt(m,repeat(u,m.w-1),repeat(v,m.h-1),out);
}
function mapped(m,x,y,z,out){
 const [u,v]=project(m.v,[x,y,z]);
 const d=pigmentAt(m,u-m.x,v-m.y,out);
 return ramp(1-d/6)*ramp(Math.min(u-m.x,v-m.y,m.w-u+m.x,m.h-v+m.y)/3);
}
export function handsFinish(meshes,pixels,ids,xyz,depth,w,h,material){
 const {maps,chains,digits}=material;
 const back=[],inner=[],joint=[],light=[];
 const beds=meshes.filter(m=>m.kind==='nail').map(m=>m.frame);
 for(let i=0;i<ids.length;i++){
  const m=meshes[ids[i]];
  if(!depth[i]||m.layer!=='hands')continue;
  const p=i*4,x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],a=Math.abs(x);
  const k=x>0?'R':'L',side=x>0?'right':'left',d=cuff(x,z)-y;
  const radius=z-(x>0?61:56),dorsal=ramp((a-(x>0?222:216)+.44*radius)/36);
  const skin=maps['back'+k],palm=maps['palm'+k],wrist=maps['wrist'+k],finger=maps['digit'+k];
  const seed=12543*Math.sin(x*15.73+y*18.729+z*41.83);
  const grain=seed-Math.floor(seed)-.5;
  const pore=Math.sin(.63*x-.74*z+.9*Math.sin(.47*y))*Math.cos(.52*y+.21*z+.36*x);
  let contact=0;
  for(const j of [i+4,i-4,i+w*4,i-w*4,i-3*w+3,i+3*w-3])if(depth[j]){
   const dz=1/depth[i]-1/depth[j];
   if(dz>1&&dz<42)contact+=ramp((dz-1)/8);
  }
  const shade=(.329+.826*pixels[p]/128)*(1-.43*ramp((22-d)/21)-.29*ramp((8-d)/8))*(1-contact*.092);
  if(m.kind==='nail'){
   const [u,v,t]=nailUV(m.frame,x,y,z),nail=maps['nail'+k];
   const moon=ramp((-v-.48-.41*u*u)/.3),tip=ramp((v-.73+.1*u*u)/.21);
   const edge=ramp((1.068-t)/.22),shine=bell((u+.27)/.17)*bell((v-.11)/.7);
   const color=(.21+.58*edge+.12*moon+.25*tip)*(m.name.endsWith('thumb')?1.15:.78);
   const rim=bell((t-.95)/.058)*ramp((.83-v)/.42);
   for(let c=0;c<3;c++){
    const value=skin.mean[c]+color*(nail.mean[c]-skin.mean[c]);
    pixels[p+c]=(value+24*shine+1.6*Math.sin(u*31+.67*v)+3.5*grain+tip*22-rim*13)*shade*(m.name.endsWith('thumb')?1.09:1.014);
   }
   continue;
  }
  const [ridge,furrow,head]=tendons(digits,x,y,z);
  const [web,fold,red,pad,thumb,first]=joints(chains[side],x,y,z);
  let cuticle=0;
  if(y<833)for(const f of beds){
   const [cx,cy,cz]=f.centre;
   if(Math.abs(x-cx)>8||Math.abs(y-cy)>8||Math.abs(z-cz)>8)continue;
   const offset=f.n[0]*(x-cx)+f.n[1]*(y-cy)+f.n[2]*(z-cz);
   if(offset < -3.3||offset>2.5)continue;
   const [,v,r]=nailUV(f,x,y,z);
   cuticle+=ramp((1-v)/.7)*(.15*bell((r-1.02)/.113)-.088*bell((r-1.18)/.168));
  }
  const wristBias=mapped(skin,x,y,z,back);
  swatch(wrist,.71*radius+.49*x,.68*y-.18*z,light);
  swatch(palm,.67*z-.34*x,.76*y+.17*z,inner);
  swatch(finger,.46*z+.42*x,.38*y+.13*x,joint);
  const flex=(1-dorsal*.82)*ramp((a-190)/15)*(bell((y-799+.36*radius+.74*pore)/1.38)
   +.72*bell((y-814-.31*radius+.38*pore)/1.14)+.6*bell((y-840+.24*radius-1.2*pore)/.9));
  const palmShadow=(1-dorsal)*ramp((853-y)/37)*ramp((a-199)/21);
  const gain=shade*Math.max(.38,1+.069*ridge-.078*furrow+.145*head-.198*flex-cuticle
   -(first?.045:.137)*fold-.424*web+.107*palmShadow+.17*pad+(thumb?.076:0));
  const fingerMix=ramp((808-y)/39),dorsumMix=.61*wristBias;
  for(let c=0;c<3;c++){
   const lit=light[c]*.105+wrist.mean[c]*.395+skin.mean[c]*.50;
   const top=lit+(back[c]-lit)*dorsumMix;
   const base=.22*inner[c]+.39*palm.mean[c]+.39*lit;
   const value=base+(top-base)*dorsal;
   const digit=.23*joint[c]+.33*finger.mean[c]+.44*lit;
   pixels[p+c]=(value+(digit-value)*fingerMix+grain*17.6+pore*4.8+red*[11,0,-2][c] )*gain*[.952,.936,.928][c];
  }
 }
}

export function neckContact(meshes,pixels,ids,xyz,depth){
 for(let i=0;i<depth.length;i++){
  if(!depth[i]||meshes[ids[i]].kind!=='skin')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(y>1584||Math.abs(x)>83)continue;
  const edge=collar(x,z);
  const gain=1-ramp((edge+26-y)/26)*(.18+.23*ramp((edge+8-y)/8));
  for(let c=0;c<3;c++)pixels[i*4+c]*=gain;
 }
}

export function handPigmentSource(){
 return ['const repeat='+repeat+';',joints,swatch,mapped,handsFinish,neckContact].join('\n');
}
