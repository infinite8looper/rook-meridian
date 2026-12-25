// Surface colour only. Read the 04 digit chains and recessed nail beds
// directly, keeping skin positions, normals and triangle order intact.
import {tobinFinish} from './tobin-pigment.mjs';
import {tobinRoll} from './tobin-shirt.mjs';
import {handMaps,armSample,skinGrain} from './tobin-hands-pigment.mjs';

const {sin,cos,exp,hypot,abs,max,min,PI}=Math;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const sub=(p,q)=>p.map((x,i)=>x-q[i]);
const unit=p=>p.map(x=>x/hypot(...p));
const clamp=t=>max(0,min(1,t));
const step=t=>clamp(t)**2*(3-2*clamp(t));
const bell=t=>exp(-t*t);
const mix=(a,b,t)=>a+t*(b-a);

// Cuticle, distal edge and the two side rails have the same indices
// in both refinements. Orient the normal away from the last phalanx.
export function tobinHandFrames(skin){
 const roots={thumb:2766,index:2068,middle:2260,ring:2452,pinky:2644};
 const frames={};
 for(const side of ['right','left']){
  frames[side]=Object.entries(roots).map(([name,number])=>{
   const key=side+'-'+name,chain=skin.digits[key],id=number+(side==='left'?6668:0);
   const p=skin.vertices[id],q=skin.vertices[id+1];
   const chord=sub(skin.vertices[id+5],skin.vertices[id+6]);
   const length=hypot(...sub(q,p)),along=unit(sub(q,p));
   const centre=p.map((x,i)=>mix(x,q[i],.5));
   const inward=sub(chain[3].map((x,i)=>mix(x,chain[2][i],.23)),centre);
   const n=unit(cross(along,chord)),normal=dot(inward,n)>0?n.map(x=>-x):n;
   const across=cross(normal,along),width=abs(dot(chord,across));
   if(!(width>6&&width<13&&length>6&&length<13&&hypot(...sub(q,chain[3]))<11))
    throw Error('Unexpected Tobin 04 nail rails for '+key);
   const joints=chain.slice(0,3).map((p,i)=>{
    const span=sub(chain[i+1],p),axis=unit(sub(chain[i+1],chain[max(0,i-1)]));
    return {p,span,axis,sq:dot(span,span)};
   });
   return {key,id,centre,normal,along,across,width,length,joints};
  });
 }
 return frames;
}

export function nailMask(f,x,y,z){
 const a=x-f.centre[0],b=y-f.centre[1],c=z-f.centre[2];
 if(abs(a)>10||abs(b)>10||abs(c)>10)return;
 const local=t=>a*t[0]+b*t[1]+c*t[2];
 const h=local(f.normal);
 if(abs(h)>1.89)return;
 const v=2*local(f.along)/f.length;
 const u=2*local(f.across)/(f.width*(.95-.035*v));
 const r=(abs(u)**3.25+abs(v)**3.45)**.3;
 if(r<1.16)return {u,v,h,r};
}

function nail({u,v,r},key,colour,grain,lit,p,i){
 const fade=step((1.04-r)/.12),bed=bell((v+.7-.15*u*u)/.21);
 const worn=step((v+.19*u*u-.65+.036*cos(9*u))/.29);
 const cuticle=bell((r-1.03)/.067);
 const dirt=bell((v-.79+.16*u*u)/.066)*(.35+.65*sin(10*u)**2);
 const ridge=3.65*cos(23*u+.76*sin(3*v))+1.49*sin(41*u-.57*v);
 const spec=15*bell((u+.18)/.21)*bell((v-.08)/.74);
 for(let k=0;k<3;k++){
  const c=colour[k]-(key.endsWith('thumb')?0:11)+6*bed+(22+3*k)*worn-31*dirt;
  const tint=(c+grain*.45+ridge-24*r**3)*lit+spec;
  p[i+k]=mix(p[i+k],tint,fade)-19*cuticle;
 }
 return fade>.5;
}

// Longitudinal tendons run from the wrist toward the four knuckles.
// Transverse creases follow the local joint direction as the tips curl.
function relief(fingers,x,y,z){
 const side=x>0?1:-1,wrist=side>0?28:24;
 const back=step((abs(x)+.45*(z-wrist)-243)/25);
 let ridge=0,vein=0,crease=0,flush=0,nearest=1e5,second=1e5;
 for(const [digit,f] of fingers.entries()){
  const root=f.joints[0].p;
  if(digit&&y>root[1]){
   const t=clamp((y-root[1])/(855-root[1]));
   const line=z-mix(root[2],wrist,t*.89)-1.47*sin(.11*y+digit);
   const q=line+2.2*sin(.062*y+.36*digit)+1.27*sin(.19*y);
   const fall=back*sin(PI*t);
   ridge+=fall*(15*bell(line/3.2)-10*bell((line-4.2)/2.4));
   const knob=back*bell((y-root[1]-4)/8)*bell((z-root[2])/7);
   ridge+=knob*24-back*bell((y-root[1]+6)/5)*bell((z-root[2])/9)*15;
   vein+=fall*(digit<3?1:.62)*bell((q+4)/1.43);
  }
  let closest=1e5;
  for(let j=0;j<3;j++){
   const {p,span,axis,sq}=f.joints[j];
   const a=x-p[0],b=y-p[1],c=z-p[2],d=a*a+b*b+c*c;
   const t=a*span[0]+b*span[1]+c*span[2],u=clamp(t/sq);
   closest=min(closest,d+u*(sq*u-2*t));
   const r=j?11:15;
   if(d>r*r*4)continue;
   const spot=exp(-d/(r*r)),q=a*axis[0]+b*axis[1]+c*axis[2]+.74*sin(.48*z+.24*x);
   flush=max(flush,spot);
   ridge+=spot*(12*bell((q-2)/2.78)-9*bell((q+4)/1.9));
   crease+=spot*(.79+.21*sin(.57*x+.42*z))*(35*bell(q/.87)+21*bell((q+2.8)/.73)+19*bell((q-2.34)/.71));
  }
  if(closest<nearest){second=nearest;nearest=closest}
  else second=min(closest,second);
 }
 const palm=step((241-abs(x))/23)*bell((y-796)/31);
 const line=y-789-.31*(z-wrist)+1.55*sin(.15*z);
 crease+=palm*(19*bell(line/1.14)+14*bell((line-9)/.92));
 const gap=step((18-Math.sqrt(second))/9)*step((779-y)/34);
 return {vein,ridge,crease,flush,gap};
}

function arm(maps,frames,x,y,z,direct,contact,p,i,tmp){
 const right=x>0,side=right?'right':'left',a=abs(x);
 const t=step((y-826)/50),v=clamp((1072-y)/231);
 const centre=mix(right?-34:-25,right?25:29,v);
 const dz=z-centre,dx=a-mix(right?225:229,245,v);
 const u=clamp(.5+(.7*dx+.71*dz)/(106-31*v)+.045*sin(.096*y+.083*dz));
 const patch=maps[side+'Arm'];
 armSample(patch,right?u:1-u,clamp(v+.026*sin(.14*z+.09*x+.037*y)),tmp);
 const sample=tmp.slice();
 const grain=skinGrain(maps,side,x,y,z,tmp);
 const spots=bell((sin(.19*x+.035*y+.28*z)+cos(.075*x+.18*y+.1*z)-1.97)/.058);
 const folds=y-841-.11*z+1.18*cos(.26*z+.06*x);
 const wrist=11*bell(folds/1.19)+8*bell((folds-4.1)/.87)+5*bell((folds+3.4)/.91);
 const r=t===1?null:relief(frames[side],x,y,z);
 // The principal vein crosses the forearm obliquely in the two rear
 // cells. Carry its smaller branches back toward the outside of the cuff.
 const branch=dz-8+8*v+2.26*sin(y*.044)+1.43*cos(y*.113+dx*.069);
 const accent=t*step((dx+2)/22)*bell((y-962)/113);
 const vein=accent*(bell(branch/1.65)+.65*bell((branch+.61*(y-954))/1.13));
 const tendon=accent*(10*bell((branch-1.65)/1.46)-9*bell((branch+1.78)/1.21));
 // The front view has a second, sloping cord on the thumb side.
 const slope=a-(right?207+43*v:205+49*v)+2.5*sin(.037*y+.03*z)+.72*sin(.106*y);
 const reach=(.71+.11*sin(.073*y))*step((dz-6)/19)*step((y-834)/62)*step((1070-y)/57);
 const cord=reach*(17*bell((slope-1.1)/2.5)-23*bell((slope+2.7)/2.2)-6*bell((slope-4.9)/1.9));
 const mottling=grain-16*spots-wrist+tendon+cord;
 const finger=step((760-y)/52),tip=step((732-y)/39),hand=bell((y-792)/40);
 const shade=contact*(1-.43*bell((y-tobinRoll(x,z)+2.1)/13.2))*(1-.32*(r?.gap||0));
 const light=(.56+.52*direct)*shade;
 for(let k=0;k<3;k++){
  const wristRGB=maps[side+'Wrist'].mean[k],base=patch.mean[k];
  let colour=mix(base,sample[k],.48);
  if(r){
   const root=mix(wristRGB,maps[side+'Hand'].mean[k],hand);
   const knuckle=mix(root,maps[side+'Knuckles'].mean[k],r.flush);
   const pad=mix(knuckle,maps[side+'Pad'].mean[k],.32*finger);
   const detail=r.ridge-r.crease+r.flush*(k===0?11:-2)-(k===0?16:6)*r.vein;
   colour=mix(pad+detail-15*tip,colour,t);
  }
  p[i+k]=(colour+mottling-(k===0?12:k===1?4:1)*vein)*light;
 }
 if(y<=760)for(const f of frames[side]){
  const q=nailMask(f,x,y,z);
  if(q&&nail(q,f.key,maps[side+'Nail'].mean,grain,(.61+.49*direct)*shade,p,i))return f.key;
 }
}

function throat(maps,x,y,z,contact,p,i,tmp){
 // Keep the 03 portrait finish intact at and above its 1480 mm cut.
 const t=step((1480-y)/31),front=step((z+13)/58),nape=step((-z-32)/43);
 const v=step((1482-y)/88);
 const cord=bell((abs(x)-17-.4*(y-1416))/6);
 const fold=bell((y-1452+.003*x*x+sin(.21*x))/1.62);
 const relief=front*(.092*cord-.081*fold-.12*bell(x/8)*bell((y-1416)/13));
 const grain=skinGrain(maps,x>0?'right':'left',x,y,z,tmp);
 for(let k=0;k<3;k++){
  const neck=mix(maps.throat.mean[k],maps.chest.mean[k],v);
  const base=mix(neck,maps.nape.mean[k],nape);
  const value=(mix(p[i+k],base,.41)+grain*.65)*contact*(1+relief);
  p[i+k]=mix(p[i+k],value,t);
 }
}

// Soften the light where another surface is just above the skin. Reject
// rays beyond the image boundary and unrelated objects far in front.
function proximity(depth,w,h,i,ppm){
 const x=i%w,y=Math.floor(i/w),centre=1/depth[i];
 let sum=0,n=0;
 for(const d of [max(1,Math.round(ppm*2.2)),max(2,Math.round(ppm*5.3))]){
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   if(!a&&!b)continue;
   const u=x+a*d,v=y+b*d;
   if(u<0||u>=w||v<0||v>=h)continue;
   n++;
   const q=depth[v*w+u];
   if(!q)continue;
   const delta=centre-1/q;
   sum+=step((delta-1.45)/5)*step((55-delta)/22);
  }
 }
 return n?1-.48*sum/n:1;
}

// Call after the original Tobin portrait pass, with the arm pixels
// still shaded neutral grey (#808080). No garment can receive skin.
export function finishTobinHands(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,frames,ppm=1,record){
 if(!textured)return;
 const maps=sheets.tobinHands??=handMaps(sheets,views),tmp=[];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  if(m.kind!=='skin'||m.layer!=='base')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  // The widest hip reaches 182.8 mm, below the forearm.
  const hand=y>646&&y<1140&&abs(x)>(y<940?184.5:165);
  const neck=y>1345&&y<1480&&abs(x)<100;
  if(!hand&&!neck)continue;
  const contact=proximity(depth,w,h,i,ppm);
  let plate;
  if(hand)plate=arm(maps,frames,x,y,z,pixels[4*i]/128,contact,pixels,4*i,tmp);
  else throat(maps,x,y,z,contact,pixels,4*i,tmp);
  record?.(i,hand?'arm':'neck',plate);
 }
}

// The portrait colour function also paints arbitrary skin, so restrict
// its depth buffer in the full figure. Keep real depth for cuff contact.
export function finishTobinPortrait(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const upper=depth.slice();
 let visible=false;
 for(let i=0;i<depth.length;i++){
  if(xyz[3*i+1]<=1345)upper[i]=0;
  else if(upper[i])visible=true;
 }
 if(visible)tobinFinish(meshes,pixels,ids,xyz,upper,w,h,sheets,views,true,S,C);
}
