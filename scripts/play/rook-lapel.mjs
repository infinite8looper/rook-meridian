// Fixed rest-space swatches for the folded leather and cotton facing.
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const mix=(x,y,t)=>x+(y-x)*t;
const ramp=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// Pack swatches in rest space. The long edge follows the U axis and
// the third corner has its true perpendicular height. This also works
// for narrow piping, whose area is tiny relative to its longest edge.
export function bakeCloth(draws,sample,swatch='coat',classify){
 const width=4096,islands=[];
 for(const d of draws){
  const m=d.obj.m,p=m.p,uv=m.panelUV.slice();
  const point=i=>d.pos.map((x,k)=>1000*(x+d.basis.reduce((v,axis,j)=>v+axis[k]*d.scale[j]*p[3*i+j],0)));
  const sleeve=/sleeve|forearm/.test(d.key),roll=d.key.includes(' rolled');
  for(let i=0;i<m.e.length;i+=3){
   const verts=[point(i),point(i+1),point(i+2)];
   const sizes=verts.map((v,k)=>Math.hypot(...v.map((x,j)=>x-verts[(k+1)%3][j])));
   if(!sizes.every(Number.isFinite))throw Error('Invalid cloth coordinates');
   const f=sizes.indexOf(Math.max(...sizes));
   const a=verts[f],b=verts[(f+1)%3],c=verts[(f+2)%3];
   const edge=sizes[f]||1;
   const along=b.map((x,j)=>(x-a[j])/edge);
   const foot=clamp(c.reduce((sum,x,k)=>sum+(x-a[k])*along[k],0),0,edge);
   const rise=c.map((x,j)=>x-a[j]-foot*along[j]),height=Math.hypot(...rise);
   const density=swatch==='turn'?1.9:swatch==='canvas'?1.55:Math.max(...verts.map(v=>v[1]))>1340?1.94:1.15;
   const w=Math.ceil(edge*density),h=Math.ceil(height*density)||1;
   if(!(w>0&&w+4<width&&h<=8190))throw Error('Invalid cloth patch');
   const t=foot*w/edge,tag=classify?classify(d,i):roll?'roll':sleeve?'sleeve':m.e[i];
   const blend=tag===-6?0:tag===-5?.61:.93;
   islands.push({a,b,c,w,h,t,f,i,uv,tag,blend});
  }
  d.obj.m={...m,panelUV:uv,swatch};
 }
 let x=1,y=1,step=0;
 for(const patch of islands.sort((a,b)=>b.h-a.h)){
  if(x+patch.w+3>=width){x=1;y+=step;step=0}
  patch.left=x;patch.top=y;
  x+=patch.w+3;step=Math.max(step,patch.h+3);
 }
 const height=y+step;
 if(!(height>1&&height<=8192))throw Error('Cloth material exceeds atlas');
 const pixels=new Uint8ClampedArray(width*height*4);
 for(const {a,b,c,w,h,t,f,i,uv,tag,blend,left,top} of islands){
  for(let k=0;k<3;k++){
   const j=3*(i+(f+k)%3);
   uv[j]=(left+.5+(k===1?w:k===2?t:0))/width;
   uv[j+1]=(top+.5+(k===2?h:0))/height;
   uv[j+2]=blend;
  }
  if(!blend)continue;
  for(let j=-1;j<=h+1;j++){
   const v=j/h;
   const lo=Math.max(0,(j-1)/h);
   const end=Math.ceil(w-(w-t)*lo)+1;
   for(let k=Math.floor(t*lo)-1;k<=end;k++){
    const u=(k-v*t)/w;
    const value=d=>a[d]+(b[d]-a[d])*u+(c[d]-a[d])*v;
    sample(tag,value(0),value(1),value(2),pixels,4*((top+j)*width+left+k));
   }
  }
 }
 return {w:width,h:height,pixels};
}
export function swatch(map,x,y,out){
 x=clamp(x-.5,0,map.w-1.01);y=clamp(y-.5,0,map.h-1.01);
 const u=Math.floor(x),v=Math.floor(y),i=4*(u+map.w*v);
 const dx=x-u,dy=y-v,k=i+4*map.w,p=map.pixels;
 for(let c=0;c<3;c++)out[c]=mix(mix(p[i+c],p[i+c+4],dx),mix(p[k+c],p[k+4+c],dx),dy);
}
export function bounce(x,l,h){
 const span=h-l,u=(x-l)/span;
 return l+span*Math.abs(u-2*Math.round(u*.5));
}
export function outfit(draws,face,rear,body){
 for(const [map,w,h] of [[face,1536,1024],[rear,1086,1448],[body,2172,724]]){
  if(map?.w!==w||map.h!==h||map.pixels?.length!==4*w*h)throw Error('Expected Rook studio swatches');
 }
 const a=[],b=[],c=[],d=[],bChest=[],sidePanelColor=[];
 return bakeCloth(draws.filter(d=>/arrival (uniform|binding|sleeve|forearm (?:rook-1 booth|rook1 rolled$))/.test(d.key)),(tag,x,y,z,p,i)=>{
  const u=Math.abs(x),v=256-1.30*(y-1551);
  const sign=x<0?-1:1;
  // The two cuff treatments have distinct sources. Wrap around the
  // local axis from the elbow to the wrist. Leave bare skin untouched.
  if(tag==='sleeve'||tag==='roll'){
   const high=ramp(1150,1410,y),low=ramp(1140,930,y);
   const angle=Math.atan2(z+51-37*high-79*low,u-218+54*high-24*low);
   const length=bounce(angle+.78,-Math.PI/2,Math.PI/2);
   const az=length*14;
   if(tag==='roll'){
    const v=bounce(491+.39*(1100-y),476,504);
    swatch(rear,394+21*Math.sin(angle+.28),v+3.5*Math.cos(angle*2),a);
   }else{
    const v=bounce(289+.74*(1400-y),306,675);
    const start=146-.14*(v-300)+8*ramp(400,480,v)-8*ramp(500,600,v);
    const mid=start+36;
    swatch(rear,543+mid+az,v,a);
    const inside=ramp(.26,-.5,Math.cos(angle));
    swatch(rear,227+41*Math.sin(angle),bounce(323+.68*(1370-y),326,550),c);
    for(let j=0;j<3;j++)a[j]=mix(a[j],c[j]*.86,.87*inside);
    if(y>1250){
     // Carry worn grain up over the slope of the shoulder cap.
     swatch(face,205+bounce(.93*z-.15*u,-62,62),bounce(256-1.27*(y-1551)+.21*(u-126)-.29*z,418,490)+512,c);
     for(let j=0;j<3;j++)a[j]=mix(a[j],c[j],.89*ramp(1250,1400,y));
    }
   }
  }else if(tag===-4.25){
   const ht=v<500?bounce(v,353,501):493+12*Math.sin((v-500)*.053);
   const min=13+53*ramp(480,377,ht)+10*ramp(486,510,v);
   const across=bounce(u*1.31,min,96);
   swatch(face,283-sign*across,ht,a);
   // Keep the lower cotton facing continuous down to the zipper.
   if(v>489){
    swatch(body,214-sign*bounce(u*.4,3,10),bounce(155+.34*(1368-y),153,187),c);
    for(let j=0;j<3;j++)a[j]=mix(a[j],c[j],ramp(489,529,v));
   }
  }else{
   // Front and back leather meet over the shoulder slope. Change
   // grain scale gradually between portrait and full-height swatches.
   const ht=bounce(v,329,509),reach=103+75*ramp(348,478,ht)+25*ramp(446,494,ht);
   const start=94+11*ramp(355,470,ht);
   const front=bounce(u*1.3,start,reach);
   swatch(face,clamp(283-sign*front,6,508),ht,a);
   const back=bounce(v+15,330,509),extent=90+141*ramp(363,481,back);
   swatch(face,clamp(270+bounce(1.3*u,0,extent)*sign,4,508),512+back,b);
   const sideY=bounce(v,347,505);
   const sideL=154-52*ramp(348,480,sideY),sideR=171+113*ramp(349,476,sideY);
   const side=bounce(218+1.15*z,sideL,sideR);
   swatch(face,1024+side,sideY,c);
   const sideWeight=ramp(-18,45,u*.76-Math.abs(z))*ramp(40,-35,z);
   const panel=220+70*Math.sin(.0093*x)+.08*(z+132);
   swatch(rear,panel,bounce(310+.70*(1357-y),312,578),d);
   const frontU=sign*bounce(.392*u,7,61);
   swatch(body,216-frontU,bounce(362+.397*(864-y),163,318),bChest);
   // The front swatch ends before the photographed armhole.
   // Bind a side gusset along the ribs through to the lower band.
   const sidePanel=ramp(113,166,u)*ramp(118,52,Math.abs(z));
   swatch(rear,224+bounce(.67*z+.08*(y-1230),-44,45),bounce(317+.70*(1357-y),313,579),sidePanelColor);
   for(let j=0;j<3;j++)d[j]=mix(mix(d[j],bChest[j],ramp(-25,75,z)),sidePanelColor[j]*.86,sidePanel);
   const below=ramp(1386,1358,y);
   const rearward=ramp(52,-16,z);
   for(let j=0;j<3;j++)a[j]=mix(mix(mix(a[j],b[j],rearward),c[j],sideWeight),d[j],below);
  }
  for(let j=0;j<3;j++)p[i+j]=a[j];
  p[i+3]=255;
 });
}
