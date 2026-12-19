import {marrFinish05} from './marr-collar.mjs';
import {marrSample} from './marr-material.mjs';
// Marr's standing sheets. Work in the same 1743 mm frame as the
// rest of the fitting tools. +X is his right, +Z faces forward.
const {abs,hypot}=Math;
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>{const u=clamp(x);return u*u*(3-2*u)};
const names=['thumb','index','middle','ring','pinky'];
const plus=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const times=(a,s)=>a.map(x=>x*s);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>times(a,1/(hypot(...a)||1));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];

// y, axis x, depth centre, lateral adjustment, depth adjustment,
// x and z scale. The forearms are narrow across the front portrait
// but the two profiles show 15–22 mm more thickness below the roll.
const right=[
 [785,265,31,-1.7,9,1,1],[818,259,26,-.7,6,1.05,.97],
 [850,256,20,2,2,1.06,1],[874,259,18,3,-1,1.065,1.09],
 [902,260,10,2.5,-5,1.015,1.28],[933,258,2,2.2,-7,1,1.30],
 [964,255,-9,2,-8,1.01,1.32],[992,251,-18,2,-7,1.07,1.30],
 [1019,247,-27,1,-4,1.07,1.18],[1056,244,-33,0,0,1,1]
];
const left=[
 [781,264,21,5.7,14.4,1,1],[815,256,17,4.7,13,1.04,.97],
 [850,254,10,4.2,11,1.05,1],[873,258,6,3.7,10,1.07,1.12],
 [902,260,-3,3.7,9,1,1.29],[932,258,-10,5,8,.97,1.32],
 [962,254,-18,6,6,.96,1.31],[991,250,-23,6,5,.99,1.3],
 [1020,246,-30,2,1,1.01,1.19],[1056,244,-36,0,0,1,1]
];
function forearm(p){
 const [x,y,z]=p;
 if(y>=1056)return p;
 const s=x<0?-1:1,rows=s>0?right:left;
 let i=1;
 while(i<rows.length-1&&rows[i][0]<y)i++;
 const a=rows[i-1],b=rows[i],t=clamp((y-a[0])/(b[0]-a[0]));
 const [,cx,cz,dx,dz,rx,rz]=a.map((v,k)=>v+t*(b[k]-v));
 return [s*(cx+dx+(abs(x)-cx)*rx),y+(s>0?-2:2.7)*ease((922-y)/61),cz+dz+(z-cz)*rz];
}

// Corrections relative to the four-knuckle centre. Rear crops check
// finger spacing, not the absolute wrist (their elbows are raised).
// The roots of the thumbs remain attached to the thenar eminence.
const shifts=[
 [[-9,-3,2],[-15,-1,7],[-14,-4,14],[-11,-6,19]],
 [[4,-.5,.7],[6,-5.4,2],[5,-7,.7],[4,-7,1.7]],
 [[0,.7,0],[.5,-1.6,.2],[1,-2.9,.2],[3.6,-2.7,2.8]],
 [[-1.2,.2,-1],[-.8,-2.1,-2],[-.4,-2.1,-1],[2,-2.1,0]],
 [[-1,0,.5],[-1,-3.8,.4],[-.7,-6,1],[.6,-6,.8]]
];
function segment(a,b,c,d,p,scale){
 const axis=unit(sub(b,a)),next=unit(sub(d,c)),n=cross(axis,next);
 const rel=sub(p,a),along=dot(rel,axis),t=clamp(along/hypot(...sub(b,a)));
 const q=times(sub(rel,times(axis,along)),scale);
 const rotated=plus(plus(q,cross(n,q)),times(cross(n,cross(n,q)),1/(1+dot(axis,next))));
 const length=along+t*(hypot(...sub(d,c))-hypot(...sub(b,a)));
 return plus(plus(c,times(next,length)),rotated);
}

// One local Loop pass. A split edge belongs to both triangles, including
// the transition to the unchanged mesh under the shirt. Leave the original
// vertex numbers intact so the joint weights still address the same points.
function roundHands(body){
 return refineSkin(body,(p,i)=>p[1]<1040&&body.areas[i].endsWith('arm')?.85*ease((1035-p[1])/84):null);
}

export function refineSkin(body,weight){
 const {vertices:v,triangles,areas}=body,n=v.length;
 const edges=new Map(),neighbors=Array.from({length:n},()=>new Set());
 const key=(i,j)=>Math.min(i,j)*n+Math.max(i,j);
 const weights=v.map(weight),active=weights.map(t=>t!=null);
 const out=v.slice(),tags=areas?.slice(),faces=[];
 for(const t of triangles)for(let k=0;k<3;k++){
  const i=t[k],j=t[(k+1)%3];
  if(!active[i]&&!active[j])continue;
  neighbors[i].add(j);neighbors[j].add(i);
  if(!active[i]||!active[j])continue;
  const id=key(i,j);
  if(!edges.has(id))edges.set(id,{i,j,other:[]});
  edges.get(id).other.push(t[(k+2)%3]);
 }
 const strength=i=>weights[i];
 for(const {i,j,other} of edges.values()){
  const r=other.length===2?Math.min(strength(i),strength(j))/8:0;
  const sum=plus(v[i],v[j]);
  const p=r?plus(times(sum,.5-r),times(plus(v[other[0]],v[other[1]]),r)):times(sum,.5);
  edges.get(key(i,j)).index=out.push(p)-1;
  tags?.push(areas[i]);
 }
 for(let i=0;i<n;i++)if(active[i]){
  const m=neighbors[i].size;
  if(m<3)continue;
  const beta=strength(i)*(m===3?3/16:3/(8*m));
  out[i]=plus(times(v[i],1-m*beta),times([...neighbors[i]].reduce((a,k)=>plus(a,v[k]),[0,0,0]),beta));
 }
 for(const t of triangles){
  const k=t.findIndex((i,r)=>active[i]&&active[t[(r+1)%3]]);
  if(k<0){faces.push(t);continue}
  const i=t[k],j=t[(k+1)%3],l=t[(k+2)%3],a=edges.get(key(i,j)).index;
  if(!active[l]){faces.push([i,a,l],[a,j,l]);continue}
  const b=edges.get(key(j,l)).index,c=edges.get(key(l,i)).index;
  faces.push([i,a,c],[a,j,b],[c,b,l],[a,b,c]);
 }
 return {...body,vertices:out,triangles:faces,areas:tags};
}

export function marrArms(body,areas,joints,weights){
 const old=body.vertices,vertices=old.slice(),digits={};
 const blend=Array(old.length);
 for(const side of ['right','left']){
  const s=side==='right'?1:-1;
  const shift=([x,y,z])=>[s*x,y,z];
  for(const [j,name] of names.entries()){
   const id=side+'-'+name,chain=body.digits[id];
   const target=digits[id]=chain.map((p,k)=>plus(forearm(p),shift(shifts[j][k])));
   for(let k=0;k<4;k++)joints[side+'-hand-'+(1+j*4+k)].rest=target[k];
   for(let k=0;k<3;k++){
    const key=name+'_0'+(k+1)+'_'+side[0];
    const size=k===0?1.005:k===1?1.010:1.068;
    for(const [i,w] of weights[key]){
     if(i>=old.length||!w)continue;
     const row=blend[i]??={total:0,p:[0,0,0]};
     const v=segment(chain[k],chain[k+1],target[k],target[k+1],old[i],size);
     row.total+=w;row.p=plus(row.p,times(v,w));
    }
   }
  }
  for(const key of ['wrist','hand-0']){
   const joint=joints[side+'-'+key];
   joint.rest=forearm(joint.rest);
  }
 }
 for(let i=0;i<old.length;i++){
  if(!areas[i].endsWith('arm')||old[i][1]>=1056)continue;
  const q=forearm(old[i]),row=blend[i];
  vertices[i]=row?times(plus(row.p,times(q,Math.max(0,1-row.total))),1/Math.max(1,row.total)):q;
 }
 return roundHands({...body,vertices,digits,areas});
}

// Build local frames from the fitted joints, never from the current camera.
// X in a nail frame runs across the nail and Z points out of the nail bed.
export function marrDigitFrames(digits){
 const unit=a=>{const n=Math.hypot(...a);return a.map(v=>v/n)};
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 return ['right','left'].map((side,i)=>['thumb','index','middle','ring','pinky'].map((name,f)=>{
  const q=digits[side+'-'+name],s=i?-1:1;
  return q.slice(1).map((end,k)=>{
   const start=q[k],d=end.map((v,j)=>v-start[j]),length=Math.hypot(...d),t=unit(d);
   const u=unit(cross(t,f?[s,-.68,.12]:[-.21*s,0,1])),n=cross(u,t);
   return {start,end,t,u,n,length};
  });
 }));
}

export function marrFinish06(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured){
 const raw=textured?new Uint8Array(depth.length):null;
 if(raw)for(let i=0;i<depth.length;i++)raw[i]=pixels[4*i];
 marrFinish05(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured);
 if(!textured||!sheets.marr)return;
 const skin=meshes.findIndex(m=>m.kind==='skin'&&m.digits);
 const fingers=skin<0?null:marrDigitFrames(meshes[skin].digits);
 const sleeves=meshes.map(m=>m.kind==='shirt'&&/ (sleeve|cuff|rolled lip)/.test(m.name));
 const {min,max,abs,exp,sin,sqrt}=Math;
 const bell=t=>exp(-t*t),fade=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
 const color=[0,0,0],shirt=meshes.some(m=>m.layer==='shirt');
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  if(sleeves[surface[i]]){
   const y=xyz[3*i+1];
   if(y<1260){
    const x=abs(xyz[3*i]),z=xyz[3*i+2],j=4*i;
    const roll=y-1027-(x-251)*.223+(z+28)*.087;
    const cloth=meshes[surface[i]].name;
    const factor=cloth.endsWith('lining')?.58:cloth.endsWith('topstitch')?1.19:
     cloth.endsWith('sleeve')?1-.34*bell((roll-52)/7):1-.22*bell(roll/4);
    const mix=fade((1260-y)/65);
    for(let c=0;c<3;c++){
     const value=pixels[j+c];
     pixels[j+c]+=mix*(factor*(value*1.09-14+c)-value);
    }
   }
   continue;
  }
  if(surface[i]!==skin)continue;
  const y=xyz[3*i+1];
  if(y<672||y>1080)continue;
  const x=xyz[3*i],a=abs(x),z=xyz[3*i+2];
  if(a<181)continue;
  const right=x>0,axes=fingers[right?0:1],j=4*i;
  const wrist=y-(right?849:853),palm=fade((24-wrist)/60);
  const outer=fade((a-254-.09*wrist)/26);
  const wave=sin(.151*y+.21*z-.09*a)+.35*sin(.39*z+.061*y);
  color.fill(0);
  marrSample(sheets.marr.arm,1.09*a+1.32*z+.4*wave,.87*y+.56*z-.18*a,color,1,true);
  marrSample(sheets.marr.arm,.89*z-.42*y,1.27*y+.93*a+.3*wave,color,.54,true);
  marrSample(sheets.marr.arm,.63*a-2.31*z+.47*y,2.67*a+.35*z+.83*y,color,.6,true);
  const grain=(color[0]/2.14-148)*1.03;
  const fold=wrist+.12*(z-12)+wave;
  let relief=-9*bell(fold/1.7)-8*bell((fold-5)/1.2)+5*bell((fold+2)/1.6);
  let shade=1,blush=0,nail=0,gleam=0;
  if(shirt){
   const edge=y-1030-(a-251)*.223+(z+28)*.087;
   shade-=.36*exp(min(0,edge)/12);
  }
  // Radial tendons fan out across the backs of the hands. The forearm
  // has a wider, softer branching pattern under the skin.
  if(outer){
   for(let f=1;f<5;f++){
    const [,,base]=axes[f][0].start,t=fade((y-780)/92);
    const u=z-(base*(1-t)+(right?19:16)*t)-wave;
    relief+=outer*bell((y-815)/38)*(12*bell(u/3.1)-10*bell((u-4)/2.6));
   }
   const v=z-(right?21:15)+.35*wrist-5*sin(wrist*.079)+wave;
   relief+=outer*bell((wrist-48)/83)*(8*bell(v/3)-9*bell((v+4)/3));
  }
  if(wrist<16){
   let best=1e9,next=1e9,frame,finger,knot;
   for(let f=0;f<5;f++){
    let d=1e9,num;
    for(let k=0;k<3;k++){
     const {start,t,length}=axes[f][k];
     const dx=x-start[0],dy=y-start[1],dz=z-start[2];
     const l=max(0,min(length,t[0]*dx+t[1]*dy+t[2]*dz));
     const r=(dx-l*t[0])**2+(dy-l*t[1])**2+(dz-l*t[2])**2;
     if(r<d){d=r;num=k}
    }
    if(d<best){next=best;best=d;finger=f;knot=num;frame=axes[f][num]}
    else next=min(next,d);
   }
   const {end,t,u,n,length}=frame;
   const dx=x-end[0],dy=y-end[1],dz=z-end[2];
   const dot=q=>dx*q[0]+dy*q[1]+dz*q[2];
   const l=dot(t),r=dot(u),b=dot(n),back=fade((b+3)/8);
   const edge=fade((29-sqrt(best))/10);
   shade-=.68*fade((21-sqrt(next))/10)*edge*fade((795-y)/25);
   const offset=abs(l)<abs(l+length)?l:l+length;
   const joint=knot+(abs(l)<abs(l+length)?1:0);
   const creased=offset+.038*r*r+.36*wave;
   const knuckle=bell(offset/8)*edge*(joint===0?.1:1);
   blush=knuckle*back;
   // Fade the fine folds outside the joint. Do not draw a crease
   // across the nail or shade the back of a knuckle like a palm.
   const weight=joint===3?0:joint===0?1-.91*back:1;
   const wrap=fade((16-abs(offset))/9);
   relief+=edge*weight*wrap*(back*(13*bell((offset-4)/5)-14*bell(creased/1.2)-9*bell((creased+3)/.9))-
    (1-back)*(32*bell(creased/1.6)+13*bell((creased-2.8)/1.2)));
   if(knot===2&&b>0){
    const cx=[0,.55,1.65,1.4,.7][finger]*(right?1:-1);
    const half=[6.75,5.35,5.55,5.15,4.35][finger],size=[8,6.65,6.8,6.45,5.45][finger];
    const across=(r-cx)/half,along=(l+size+2)/size;
    const dist=(abs(across)**2.6+abs(along)**2.6)**(1/2.6);
    nail=fade((1.05-dist)/.23)*fade(b/3)*(finger?.51:.93);
    const tip=fade((along-.68+.16*across*across)/.21);
    gleam=31*tip+19*bell((across-.38)/.22)+13*fade((-along-.62)/.26)-14*across*across;
    relief-=19*bell((dist-1.09)/.12)*fade(b/3);
   }
  }
  const mix=fade((1080-y)/32)*fade((a-181)/9);
  for(let c=0;c<3;c++){
   const orig=pixels[j+c];
   const base=[139,98,80][c]+(raw[i]/128-.83)*[68,56,53][c]+[8,7,10][c]*palm;
   const tone=base+grain+relief+blush*[8,-4,-3][c];
   const plate=[202,150,135][c]+gleam+(base-[151,105,86][c])*.7;
   pixels[j+c]=orig+mix*(shade*(tone+nail*(plate-tone))-orig);
  }
 }
}
