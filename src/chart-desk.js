'use strict';

// Verdant Gate. Coordinates are calibrated against the 1672 x 941 study
// in docs/reference/verdant-gate. +Z runs away from the visitors, Y=0 is
// the walnut. One lens for all the inserts, including the return visit.
const chartDeskArt=['art/verdant-desk.webp','art/verdant-ledger.webp'];
function buildChartDesk({mesh,quad,tri,join,cap,tube,box,grow}){
 const pi=Math.PI,turn=2*pi,rng=grow(276),{add,mul,unit,cross}=V;
 const brass='#ae6932',edge='#e5aa57',black='#1d100d',leather='#48231a';
 const part=(art=0)=>Object.assign(mesh(),{surfaceAtlas:chartDeskArt[art],uv:[],chartDesk:true});
 const table=part(),m=part(),paper=part(1),lamp=part();
 function uvQuad(o,a,b,c,d,col,em,uv){
  // Keep UV holes for bare fittings. prepareMesh supplies the unpainted
  // sentinel there. Duplicate fan corners mustn't advance the UV stream.
  const points=[a,b,c,d];
  for(const [i,j,k] of [[0,1,2],[0,2,3]]){
   const start=o.e.length;
   tri(o,points[i],points[j],points[k],col,em);
   if(o.e.length>start){
    o.uv.length=2*start;
    o.uv.push(...uv[i],...uv[j],...uv[k]);
   }
  }
 }
 function torus(o,center,axis,r,wire,color,em=0,n=40,sides=8){
  const normal=unit(axis),u=unit(cross(normal,Math.abs(normal[1])<.85?[0,1,0]:[1,0,0])),v=cross(normal,u);
  let last;
  for(let i=0;i<=n;i++){
   const t=i*turn/n,dir=add(mul(u,Math.cos(t)),mul(v,Math.sin(t)));
   const loop=Array.from({length:sides},(_,k)=>{
    const a=k*turn/sides;
    return add(add(center,mul(dir,r+wire*Math.cos(a))),mul(normal,wire*Math.sin(a)));
   });
   if(last)join(o,last,loop,color,em);
   last=loop;
  }
 }
 function frame(x,z,a){
  const c=Math.cos(a),s=Math.sin(a);
  return (u,y,v)=>[x+u*c-v*s,y,z+v*c+u*s];
 }
 // Rectangular tiles are individually inset against mip bleed.
 function tile(col,row,u,v){return [.5*col+.002+.496*u,.5*row+.002+.496*v]}
 function surface(o,at,uv,color,em,nx,nz){
  let prev;
  for(let j=0;j<=nz;j++){
   const next=Array.from({length:nx+1},(_,i)=>{
    const u=i/nx,v=j/nz;
    return {p:at(u,v),uv:uv(u,v)};
   });
   if(prev)for(let i=0;i<nx;i++){
    const a=prev[i],b=prev[i+1],c=next[i+1],d=next[i];
    uvQuad(o,a.p,b.p,c.p,d.p,color,em,[a.uv,b.uv,c.uv,d.uv]);
   }
   prev=next;
  }
 }
 // Mirror the grain beyond the main board so the working area
 // stays sharp even when the camera moves close to the photograph.
 for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)
  surface(table,(u,v)=>[(u+x-.5)*1990,0,(.5-v+z)*1360],
   (u,v)=>tile(0,0,x?1-u:u,z?1-v:v),'#4a2920',1,12,8);
 for(const z of [-504,248,603])box(m,[0,.15,z],[2900,.3,3],black);
 // The book has two separate leather boards with eased corners, a raised
 // hinge and gatherings of deckle-edged sheets. Each leaf rolls into the
 // gutter. The register stays on the curved top leaf throughout the shot.
 const book=frame(-185,-92,.151);
 for(const side of [-1,1]){
  function outline(y,inset){
   const pts=[];
   for(let i=0;i<4;i++){
    const r=23-inset*.48,x=side*231+(i===0||i===3?1:-1)*(230-r-inset),z=(i<2?1:-1)*(337-r-inset);
    for(let j=0;j<=7;j++){
     const a=pi*.5*(i+j/7);pts.push(book(x+r*Math.cos(a),y,z+r*Math.sin(a)));
    }
   }
   return pts;
  }
  let ring=outline(0,5);
  for(const [y,inset,tint] of [[3,1,black],[10,0,leather],[14,2,'#814023'],[16,7,leather]]){
   const next=outline(y,inset);join(m,ring,next,tint);ring=next;
  }
  cap(m,ring,leather,0,book(side*231,0,0));
  for(let i=0;i<86;i++){
   const z=-304+7*i;
   tube(m,book(side*447,16,z),book(side*447,16,z+4.3),.8,.8,'#aa7342',5);
  }
  for(let i=0;i<121;i++){
   const x=side*22+(i%61)*side*6.7,z=i>=61?320:-320;
   tube(m,book(x,16,z),book(x+side*4.6,16,z),.88,.88,'#a5703c',5);
  }
  const page=(u,v,f)=>{
   const bend=1-Math.exp(-u*12),dog=Math.max(0,(u-.91)*11)*Math.max(0,(Math.abs(v-.5)-.42)*12);
   const wave=Math.sin(v*14+side*5+f*3)+.6*Math.sin(v*32+f*9);
   const x=side*(u*(443-21*f+3*Math.sin(f*91))+wave*u*u-8*dog);
   const y=16.3+f*(28+24*bend-14*u+4*Math.sin(u*6)+wave*bend+2*dog);
   const z=(.5-v)*(639-14*f+3*Math.cos(f*92))+Math.cos(u*32+f*20)+Math.sign(v-.5)*12*dog;
   return book(x,y,z);
  };
  for(let layer=0;layer<12;layer++){
   const t=layer/12,T=(layer+1)/12;
   for(const [axis,fixed] of [[0,1],[1,0],[1,1]]){
    const sample=(a,f)=>axis?page(a,fixed,f):page(fixed,a,f);
    const steps=axis?26:21;
    for(let i=0;i<steps;i++){
     const p=i/steps,q=(i+1)/steps,inside=book(side*150,26,0);
     const color=layer%4===0?'#694121':layer%3===0?'#b57a3b':'#d49c5d';
     quad(m,sample(p,t),sample(q,t),sample(q,T),sample(p,T),color,0,inside);
    }
   }
  }
  surface(paper,(u,v)=>page(side<0?1-u:u,v,1),
    (u,v)=>[.5+(side<0?u-1:u)*.499,.001+.998*v],'#d79f69',5,52,32);
 }
 tube(m,book(0,12,-333),book(0,12,333),12,12,leather,12);
 // The small key is for the inner cylinder. Both bits have the same
 // shoulder but different warding. Each collar is turned separately.
 function key(x,z,size,angle,second){
  const loc=frame(x,z,angle),at=(u,y,v)=>loc(u*size,y*size,v*size);
  const shaft=(a,b,r,R,color)=>tube(m,at(0,19,-a),at(0,19,-b),r*size,R*size,color,24,2);
  torus(m,at(0,10,0),[0,1,0],49*size,10*size,brass,2,56,12);
  torus(m,at(0,19,0),[0,1,0],49*size,1.6*size,edge,2,56,6);
  const end=second?266:277;
  shaft(47,end,10,12,brass);
  for(const [d,r] of [[53,17],[59,18],[85,14],[91,19],[97,16],[117,15],[122,17],[129,14],[end-5,13]]){
   shaft(d-3,d,r-3,r,edge);shaft(d,d+4,r,r-2,brass);
  }
  shaft(end,end+.5,9,9,black);
  const tooth=(a,b,w,depth)=>{
   box(m,at(a,19,-b),[w*size,15*size,depth*size],brass,2,-angle);
   box(m,at(a,26.65,-b),[(w-2)*size,.55*size,(depth-2)*size],edge,2,-angle);
  };
  tooth(17,end-43,19,64);
  for(const [d,w] of second?[[12,36],[34,24],[68,30]]:[[13,32],[26,24],[52,15],[68,32]])
   tooth(24+w/2,end-d,w,13);
  box(m,at(0,12,48),[13*size,22*size,17*size],brass,2,-angle);
 }
 key(386,171,1,.184,false);key(514,129,.78,.195,true);
 // Pale, split corners catch the lamp above the museum print.
 const photo=frame(555,-242,.163);
 const print=(u,v)=>{
  const corner=Math.max(0,Math.abs(u-.5)+Math.abs(v-.5)-.81);
  return photo(390*(u-.5)+1.3*Math.sin(v*23),1.2+310*corner*corner+Math.sin(u*6+2*v)+
   3*Math.exp(-80*Math.abs(u+.28*v-.38)),273*(.5-v)+1.3*Math.cos(32*u));
 };
 surface(m,print,(u,v)=>tile(1,0,u,v),'#af8461',6,30,23);
 for(let i=0;i<5;i++){
  const chart=frame(852+20*i,449+6*i,[-.28,-.49,-.33,.146,.227][i]);
  surface(m,(u,v)=>chart((u-.5)*607,1.15+2.3*i+1.1*Math.sin(u*11+v*4),(.5-v)*510),
    (u,v)=>tile(0,1,u,v),'#25294a',6,10,10);
 }
 buildChartInstruments(m,{box,tube,quad,tri,join,cap,torus,uvQuad});
 // Pendant, spun diffuser and its guard. Its centre is the key light.
 const centre=[240,345,402],up=[0,1,0];
 for(const [h,r] of [[0,169],[22,224],[48,261],[79,278]]){
  torus(lamp,add(centre,[0,h,0]),up,r,6,brass,2,64);
 }
 tube(lamp,add(centre,[0,49,0]),add(centre,[0,154,0]),245,215,'#ffad42',64,7);
 for(let i=0;i<14;i++){
  const p=(h,r)=>add(centre,[r*Math.cos(i*turn/14),h,r*Math.sin(i*turn/14)]);
  tube(lamp,p(0,169),p(23,224),6,6,brass,10,2);
  tube(lamp,p(23,224),p(80,278),6,6,edge,10,2);
 }
 return {table,fittings:m,paper,lamp,shadow:chartDeskShadow(m)};
}

// Project the actual fittings onto the walnut once, using the pendant
// direction. Two penumbra widths keep the keys' bows open in both paths.
function chartDeskShadow({p}){
 const w=1152,h=720,x0=-1152,z0=-720,density=.5;
 const pixels=new Uint8Array(w*h),scratch=new Uint8Array(w*h);
 const x=new Float32Array(3),z=new Float32Array(3);
 for(let i=0;i<p.length;i+=9){
  for(let j=0;j<3;j++){
   const k=i+3*j,drop=Math.min(p[k+1],65);
   x[j]=(p[k]-x0+(p[k]-240)*drop*.00065)*density;
   z[j]=(p[k+2]-z0+(p[k+2]-333)*drop*.00062)*density;
  }
  const start=Math.max(0,Math.ceil(Math.min(z[0],z[1],z[2]))),end=Math.min(h,Math.ceil(Math.max(z[0],z[1],z[2])));
  for(let row=start;row<end;row++){
   let lo=w,hi=-1;
   for(let a=0,b=2;a<3;b=a++){
    if((z[a]>row)===(z[b]>row))continue;
    const X=x[a]+(x[b]-x[a])*(row-z[a])/(z[b]-z[a]);
    lo=Math.min(lo,X);hi=Math.max(hi,X);
   }
   if(hi>=0&&lo<w)pixels.fill(255,row*w+Math.max(0,Math.floor(lo)),row*w+Math.min(w,Math.ceil(hi)));
  }
 }
 function blur(source,dest,lines,length,next,stride,r){
  for(let i=0;i<lines;i++){
   let sum=0;
   for(let j=-r;j<length;j++){
    if(j+r<length)sum+=source[i*next+(j+r)*stride];
    if(j>r)sum-=source[i*next+(j-r-1)*stride];
    if(j>=0)dest[i*next+j*stride]=sum/(2*r+1);
   }
  }
 }
 function soften(r){
  blur(pixels,scratch,h,w,w,1,r);
  blur(scratch,pixels,w,h,1,w,r);
 }
 soften(1);const near=pixels.slice();soften(4);soften(5);
 for(let i=0;i<pixels.length;i++)pixels[i]=255-.53*near[i]-.41*pixels[i];
 return {w,h,x0,z0,density,pixels,planeY:0,layer:'verdant-desk',revision:1};
}

let chartShot=null;
function chartDeskCue(key){
 if(key==='room')return 'keys';
 if(key==='names'||key==='list'||key==='familyList')return 'ledger';
 if(key==='book'||key==='agent')return 'museum';
 return null;
}
function openChartDesk(frame,key){
 const prior=chartShot;
 const resume=prior?.frame===frame&&(key===prior.key||
  key==='list'&&prior.key==='names'||key==='agent'&&prior.key==='book');
 // On Continue from the answer, enter the second camera mark directly.
 const answer=key==='list'||key==='agent'||key==='familyList';
 chartShot={frame,key,elapsed:resume?prior.elapsed:answer?5:0};
 setBackdrop('');
 overlay.style.display='none';
 if(!resume)cutPicture();
}
function chartDeskCamera(frame,elapsed,aspect,still=false,split=false){
 // Measured marks for the key bows, the three undated rows and the arch.
 // Couple the truck and change of elevation, then settle on the subject.
 const t=still?1:smoothStep(clamp(elapsed/(frame==='keys'?5:9),0,1));
 const extra=aspect>1.88?20:0;
 const [x,z,distance,angle,yaw]=frame==='ledger'?
   [-65+140*t,-115-extra,2360-760*t,1.10+.18*t,-.04+.12*t]:
   frame==='museum'?[370+155*t,-318-extra,1760-410*t,.99+.13*t,.14-.1*t]:
   [225*t,-25-extra,2800-650*t,.978-.097*t,.065*t];
 const [right,,forward]=V.basis(yaw,-angle);
 const fov=2*Math.atan(470/2800*clamp(1.68/aspect,1,1.52));
 let target=[x,0,z],depth=distance;
 if(split){
  // In short landscape mode the dialogue occupies the right column.
  // Reframe the subject on the left without moving a single prop.
  const [X,Y,Z,D]=frame==='ledger'?[24+40*t,50,-60+28*t,2250-860*t]:
   frame==='museum'?[509+45*t,3,-244,2070-350*t]:[398+76*t,12,47,2230-390*t];
  depth=D;
  target=V.add([X,Y,Z],V.mul(right,.456*aspect*depth*Math.tan(fov*.5)));
 }
 const camera=lookAt(V.mul(V.sub(target,V.mul(forward,depth)),.001),V.mul(target,.001),fov);
 camera.enclosedWorkroom=true;
 camera.workLamps=[[.24,.345,.402,1],[-.97,.3,.4,.65]];
 return camera;
}
function renderChartDesk(dt){
 const s=chartShot,r=renderer;
 if(!chartDeskArt.every(f=>Art.image(f)))return r.storyFrame('art/krell-chart-room.webp');
 const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const aspect=(r.canvas.clientWidth||16)/(r.canvas.clientHeight||9);
 const camera=chartDeskCamera(s.frame,s.elapsed,aspect,still,aspect>=1&&r.canvas.clientHeight<=540);
 s.elapsed+=dt;
 r.fog=null;r.spaceDust=null;r.canvasBody=null;r.projectorContacts=null;r.projectorContact=null;
 r.begin(camera,null,'#1b100b',prefs.quality);
 const scene=Landmarks.chartDesk();
 for(const id of ['table','fittings','paper','lamp']){
  r.mesh('chart desk '+id,()=>scene[id],[0,0,0],.001,V.basis(),27,'#ffffff',null,id==='table'?scene.shadow:null);
 }
 r.finish(true);
}
