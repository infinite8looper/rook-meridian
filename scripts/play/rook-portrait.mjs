// Rook's neutral head, after both silhouette passes. All measurements
// refer to the standing model in mm. No dependency on the viewing angle.
function ramp(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
const windowAt=(x,a,b,c,d)=>ramp(a,b,x)*ramp(d,c,x);
const bell=(x,scale)=>Math.exp(-((x/scale)**2));
function sculpt(x,y,z,hair){
 if(hair)return [x-3*ramp(1640,1680,y)-3*ramp(1580,1620,y)*ramp(-55,-110,z),y,
  z+8*bell(y-1661,31)*ramp(46,83,z)*ramp(15,52,-x)-4*ramp(-57,-111,z)];
 const u=Math.abs(x),s=Math.sign(x),dx=u-34,dy=y-1607;
 const helix=ramp(77,110,u)*windowAt(y,1544,1568,1603,1625)*ramp(19,-10,z);
 const lid=bell(dx,17)*bell(dy,9)*ramp(63,84,z);
 const malar=bell(u-55,19)*bell(y-1575,21)*ramp(29,72,z);
 const chin=windowAt(y,1480,1494,1506,1524)*ramp(60,93,z);
 const angle=windowAt(y,1486,1502,1519,1555)*ramp(12,40,z)*ramp(23,59,u);
 const throat=windowAt(y,1380,1425,1483,1500);
 const cord=throat*bell(u-35-(y-1440)*.4,10)*ramp(-11,28,z);
 const hollow=throat*bell(u-18,10)*ramp(29,48,z);
 return [x+s*(.07*dx*lid+1.0*malar+1.8*chin*ramp(7,25,u)+.55*angle+1.5*cord-10*helix),
  y+lid*(-1.45*ramp(-1,2,dy)+.24*ramp(1,-4,dy))-1.4*chin+1.2*angle-5*helix,
  z+1.35*malar+1.9*cord-1.1*hollow+0.45*chin-.65*lid-3*helix];
}
export function portrait(draw){
 if(!draw?.key.includes('arrival head rook')||!draw.scale.every(s=>s===.836)||
    !draw.basis.every((axis,i)=>axis.every((v,j)=>v===Number(i===j)))||
    !draw.pos.every((v,i)=>v===[0,1.484,0][i])||draw.obj.m.swatch!=='face')
  throw Error('Expected the neutral Rook head in the fitted rest frame');
 const {pos,scale,obj:{m}}=draw;
 const p=m.p.slice(),n=m.n.slice(),panelUV=m.panelUV.slice();
 for(let i=0;i<m.e.length;i++){
  const tag=m.e[i],j=i*3;
  const hair=tag===-10;
  const x=1000*(pos[0]+scale[0]*p[j]),y=1000*(pos[1]+scale[1]*p[j+1]),z=1000*(pos[2]+scale[2]*p[j+2]);
  if(!hair&&(y>1730||z<-30))continue;
  const q=sculpt(x,y,z,hair);
  const a=sculpt(x+.01,y,z,hair),b=sculpt(x,y+.01,z,hair),c=sculpt(x,y,z+.01,hair);
  for(let k=0;k<3;k++){a[k]-=q[k];b[k]-=q[k];c[k]-=q[k]}
  const nx=n[j],ny=n[j+1],nz=n[j+2];
  for(let k=0;k<3;k++){
   const l=(k+1)%3,r=(k+2)%3;
   n[j+k]=nx*(b[l]*c[r]-b[r]*c[l])+ny*(c[l]*a[r]-c[r]*a[l])+nz*(a[l]*b[r]-a[r]*b[l]);
   p[j+k]=(q[k]/1000-pos[k])/scale[k];
  }
  const len=Math.hypot(n[j],n[j+1],n[j+2])||1;
  for(let k=0;k<3;k++)n[j+k]/=len;

 }
 draw.obj.m={...m,p,n,panelUV};
 curls(draw.obj.m,pos,scale);
}
// Create one fixed material for the neutral head. Interpolate in standing
// millimetres on the triangle, never in the current camera's coordinates.
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const mix=(a,b,t)=>a+(b-a)*t;
export function swatches(map){
 const {w,pixels}=map;
 return (left,top,x,y,out)=>{
  x=left+clamp(x-.5,0,510.999);
  y=top+clamp(y-.5,0,510.999);
  const u=Math.floor(x),v=Math.floor(y),i=4*(u+w*v);
  const dx=x-u,dy=y-v,k=i+4*w;
  for(let c=0;c<3;c++)out[c]=mix(mix(pixels[i+c],pixels[i+4+c],dx),mix(pixels[k+c],pixels[k+4+c],dx),dy);
 };
}
// Project a point in neutral head millimetres through each fixed studio
// camera. The head pivot is 5 mm left and 16 mm ahead of the rig axis.
export function portraitSwatches(face,cameras){
 const sample=swatches(face);
 return cameras.map(([yaw,cx,cy,field],i)=>{
  const r=yaw*Math.PI/180,s=Math.sin(r),c=Math.cos(r),k=512/(1000*field);
  return (x,y,z,rgb)=>{
   x-=5;z+=16;
   const d=1-(x*s+z*c)/8000;
   const u=256+(cx-256-k*(x*c-z*s))/d,v=256+k*(cy*1000-y)/d;
   sample(i%3*512,i>=3?512:0,u,v,rgb);
  }
 });
}
function sampler(map){
 const swatch=swatches(map);
 const sideColor=[],frontColor=[],oblique=[];
 return (x,y,z,data,i)=>{
  const side=Math.abs(x),positive=x>0;
  const v=256-(y-1551)*1.314;
  const neck=ramp(1492,1465,y);
  // Preserve grain down to the shirt opening. Fold the sampling path
  // back along the throat before it can reach the reference lapel.
  const arc=side+.1*Math.max(0,55-z);
  const frontWidth=mix(1.312,.95,neck*ramp(22,72,side));
  const throatY=v>417?417-(v-417)*.60:v;
  const across=mix(arc*frontWidth,28*Math.sin(arc/21),ramp(373,415,v));
  const px=283-Math.sign(x)*across;
  swatch(0,0,px,Math.max(75,throatY),frontColor);
  const ear=ramp(34,-7,z);
  const slope=mix(1.29,1.21,ear);
  const u=positive?274+slope*z-13*ear:255-slope*z+17*ear;
  // Wrap both temples toward their own helix. Keep the scar on one
  // cheek only. The sampling domains turn before they reach the eye.
  const sy=v-3*ear;
  const brow=ramp(230,196,v),end=ramp(42,77,z);
  const sideU=u+(positive?-1:1)*brow*end*5;
  swatch(positive?1024:512,positive?0:512,sideU,sy,sideColor);
  const earWeight=ramp(31,-15,z)*ramp(60,78,side);
  const sector=1-(1-ramp(56,75,side))*(1-ramp(59,28,z));
  const weight=Math.max(earWeight,sector)*ramp(17,40,side)*ramp(349,297,v)*ramp(72,125,v);
  // The malar pad turns through the oblique swatch. The other
  // swatches become foreshortened here, especially at the scar.
  const cheek=windowAt(side,41,62,86,97)*windowAt(z,39,65,88,103)*windowAt(v,164,209,277,311);
  const acrossCheek=.752*z-1.073*side;
  swatch(positive?512:1024,positive?0:512,positive?275+acrossCheek:262-acrossCheek,v,oblique);
  for(let c=0;c<3;c++)data[i+c]=mix(mix(frontColor[c],sideColor[c],weight),oblique[c],cheek);
  data[i+3]=255;
 };
}

// Give each triangle its own small texture island. A one-texel gutter
// continues the same material past each edge for bilinear interpolation.
export function skinAtlas(draw,map){
 if(map.w!==1536||map.h!==1024||map.pixels?.length!==map.w*map.h*4)throw Error('Expected the approved Rook portrait sheet');
 const {obj:{m},pos,scale}=draw;
 const {p,e,uv}=m,panels=m.panelUV;
 const vertex=i=>[0,1,2].map(k=>1000*(pos[k]+scale[k]*p[3*i+k]));
 const triangles=[];
 const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
 for(let i=0;i<e.length;i+=3){
  if(e[i]===-10||e[i]===-7||e[i]===-7.5||uv[2*i]>.819&&uv[2*i+1]>=.51&&uv[2*i+1]<.7001)continue;
  const a=vertex(i),b=vertex(i+1),c=vertex(i+2);
  if(Math.max(a[2],b[2],c[2])<-50||Math.min(a[1],b[1],c[1])>1700)continue;
  const w=Math.ceil(1.9*dist(a,b))+1,h=Math.ceil(1.9*dist(a,c))+1;
  triangles.push({a,b,c,i,w,h});
 }
 const width=2048;
 let left=1,top=2*map.h+2,row=0;
 for(const t of triangles.sort((a,b)=>b.h-a.h)){
  if(left+t.w+3>=width){left=1;top+=row;row=0}
  t.left=left;t.top=top;
  left+=t.w+3;row=Math.max(row,t.h+3);
 }
 const height=top+row;
 if(!(height<=8192)||triangles.some(t=>!(t.w<width-3)))throw Error('Head texture island exceeds atlas');
 const pixels=new Uint8ClampedArray(width*height*4),sample=sampler(map);
 for(let y=0;y<map.h;y++)pixels.set(map.pixels.subarray(4*y*map.w,4*(y+1)*map.w),(y+map.h)*width*4);
 for(let i=0;i<panels.length;i+=3){
  panels[i]*=map.w/width;panels[i+1]=(1+panels[i+1])*map.h/height;
 }
 for(const {a,b,c,i,w,h,left,top} of triangles){
  for(let y=-1;y<=h+1;y++)for(let x=-1;x<=w+1;x++){
   const v=y/h,u=x/w;
   if(u+v>1+1/w+1/h)break;
   const value=k=>a[k]+u*(b[k]-a[k])+v*(c[k]-a[k]);
   sample(value(0),value(1),value(2),pixels,4*((top+y)*width+left+x));
  }
  for(let k=0;k<3;k++){
   const [x,y,z]=[a,b,c][k],j=(i+k)*3;
   const eye=Math.hypot((Math.abs(x)-34)/19,(y-1607)/6.5);
   const ear=.65*ramp(54,71,Math.abs(x))*ramp(-49,-22,z)*ramp(1494,1547,y);
   const front=ramp(4,37,z)*ramp(95,75,Math.abs(x));
   panels[j]=(left+.5+(k===1?w:0))/width;
   panels[j+1]=(top+.5+(k===2?h:0))/height;
   panels[j+2]=.94*Math.max(ear,front)*ramp(1686,1666,y)*ramp(.58,1.18,eye);
  }
 }
 groom(m,pos,scale,width,height,pixels,map);
 return {pixels,w:width,h:height};
}
// Unwrap the scalp onto six overlapping cube faces. Directions
// refer to the ellipsoid under the curls, independent of the camera.
// Neighbouring faces sample the same material at their shared edges.
function groom(m,pos,scale,width,height,pixels,map){
 const {p,panelUV:panel}=m;
 const radius=[111,132,114],centre=[3,1606,-17];
 const direction=i=>[0,1,2].map(k=>(1000*(pos[k]+scale[k]*p[i+k])-centre[k])/radius[k]);
 const tile=500,mid=250,density=200;
 const origin=d=>[(d%4)*tile,Math.floor(d/4)*tile];
 const a=[],b=[],color=swatches(map);
 for(let face=0;face<6;face++){
  const axis=face>>1,h=(axis+1)%3,k=(axis+2)%3;
  const [left,top]=origin(face),dir=[];
  dir[axis]=face%2?-1:1;
  for(let row=0;row<tile;row++)for(let col=0;col<tile;col++){
   dir[h]=(col+.5-mid)/density;dir[k]=(row+.5-mid)/density;
   const inv=1/Math.hypot(...dir);
   const y=centre[1]+radius[1]*dir[1]*inv;
   const waist=1+.18*ramp(1600,1490,y);
   const x=centre[0]+radius[0]*dir[0]*inv*waist,z=centre[2]+radius[2]*dir[2]*inv*waist;
   const v=256-1.31*(y-1551),near=z>centre[2];
   const fold=(t,stop)=>t>stop?stop-.74*(t-stop):t;
   const y0=fold(v,x>0?64+67*ramp(11,57,x):64+23*ramp(18,60,-x));
   if(near)color(0,0,283-1.24*x,y0<22?44-y0:y0,a);
   else color(0,512,270+1.29*x,clamp(v+14,19,304),a);
   const bound=82-136*ramp(95,183,v)-13*ramp(215,255,v);
   const across=fold(1.26*z,bound);
   color(x>0?1024:512,x>0?0:512,x>0?274+across:255-across,clamp(v,24,301),b);
   const w=ramp(-.29,.31,(Math.abs(dir[0])-Math.abs(dir[2]))*inv);
   const i=4*((top+row)*width+left+col);
   for(let c=0;c<3;c++)pixels[i+c]=mix(a[c],b[c],w);
   pixels[i+3]=255;
  }
 }
 for(let i=0;i<m.e.length;i+=3){
  if(m.e[i]!==-10)continue;
  const dirs=[direction(3*i),direction(3*i+3),direction(3*i+6)];
  const d=dirs[0].map((x,k)=>x+dirs[1][k]+dirs[2][k]);
  const axis=d.map(Math.abs).indexOf(Math.max(...d.map(Math.abs)));
  const [left,top]=origin(axis*2+Number(d[axis]<0));
  for(let k=0;k<3;k++){
   const j=3*(i+k),s=density/Math.max(.01,Math.abs(dirs[k][axis]));
   panel[j]=(left+clamp(mid+dirs[k][(axis+1)%3]*s,1,tile-1))/width;
   panel[j+1]=(top+clamp(mid+dirs[k][(axis+2)%3]*s,1,tile-1))/height;
   panel[j+2]=j>=m.fineLocks*3?.54:.95;
  }
 }
}
// Guide curves, in standing millimetres. The secondary fibres start
// inside a main lock, peel away in the bend and taper at the free tip.
function curls(m,pos,scale){
 const points=[],normals=[],tones=[],coords=[];
 const unit=a=>{const len=Math.hypot(...a)||1;return a.map(x=>x/len)};
 const cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
 function sweep(path,size,phase){
  const steps=6*(path.length-1);
  function at(t){
   const j=Math.min(path.length-2,Math.floor(t/6)),u=t/6-j;
   const a=path[Math.max(j-1,0)],b=path[j],c=path[j+1],d=path[Math.min(j+2,path.length-1)];
   return b.map((v,i)=>v+.5*u*(c[i]-a[i]+u*(2*a[i]-5*v+4*c[i]-d[i]+u*(3*(v-c[i])+d[i]-a[i]))));
  }
  const ring=[];
  for(let j=0;j<=steps;j++){
   const p=at(j),prev=at(Math.max(0,j-1)),next=at(Math.min(j+1,steps));
   const t=j/steps,flow=Math.sin(t*Math.PI)**.6;
   const tangent=unit(next.map((v,k)=>v-prev[k]));
   const width=unit(cross([p[0],p[1]-1606,p[2]+17],tangent)),out=unit(cross(tangent,width));
   const arc=phase+8*t;
   const w=size*(.02+.98*flow);
   ring.push(Array.from({length:6},(_,i)=>{
    const h=Math.PI*i/3,s=Math.sin(h),c=Math.cos(h);
    const a=c*w+Math.cos(arc)*flow*size*.27,b=s*w*.68+Math.sin(arc)*flow*size*.35;
    const n=unit(width.map((v,k)=>.68*c*v+s*out[k]));
    const q=p.map((v,k)=>((v+a*width[k]+b*out[k])*.001-pos[k])/scale[k]);
    return {q,n,tangent,uv:[.912+t*.071,.946+.012*c]};
   }));
  }
  function emit(v){
   points.push(...v.q);normals.push(...v.n);tones.push(...v.tangent.map(x=>.5+.5*x));coords.push(...v.uv);
  }
  for(let j=1;j<ring.length;j++)for(let k=0;k<6;k++){
   const a=ring[j-1],b=ring[j],l=(k+1)%6;
   emit(a[k]);emit(a[l]);emit(b[l]);emit(a[k]);emit(b[l]);emit(b[k]);
  }
 }
 function lock(path,size,phase){
   sweep(path,size,phase);
   for(let i=0;i<3;i++){
    const fly=path.map((p,j)=>p.map((x,k)=>x+(j?size*(.70*Math.sin(phase+j+i*2+k)+.48*Math.sign(x-(k===1?1606:0))):0)));
    sweep(fly,.32+i*.11,phase+i);
   }
 }
 for(const s of [1,-1]){
  const curve=(path,size,phase)=>lock(path.map(([x,y,z])=>[s*x,y,z]),size,phase);
  const tip=s>0?115:105;
  for(let i=0;i<5;i++){
   const shift=1.8*i;
   sweep([[64,1672,49],[95,1635,30],[102+shift,1616,15],[tip-12+shift,1603-i*1.5,-2-i*4],[94+shift,1585,-29],[93,1591,-46]].map(([x,y,z])=>[x*s,y,z]),5,i);
   sweep([[75,1614,-45],[89,1585,-48],[84+shift,1564,-52],[76+shift,1546,-58],[68+shift,1536,-62],[48,1523,-73]].map(([x,y,z])=>[x*s,y,z]),6,i);
  }
  curve([[69,1675,63],[93,1651,63],[100,1623,45],[tip-3,1605,17],[tip,1600,-4],[tip-12,1598,-20],[tip-26,1600,-32]],4.2,2);
  curve([[88,1655,25],[105,1624,19],[tip-2,1601,-7],[tip-9,1595,-24],[tip-17,1586,-34],[78,1586,-47]],4.9,3);
  curve([[70,1652,65],[89,1635,68],[96,1615,53],[106,1608,39],[tip-5,1608,33],[tip-3,1614,23]],3.7,1);
  curve([[79,1625,-34],[99,1591,-40],[96,1561,-42],[82,1542,-56],[76,1533,-64],[62,1523,-73],[48,1528,-80]],6.4,4);
  curve([[60,1601,-80],[75,1574,-79],[71,1548,-78],[61,1533,-85],[58,1525,-91],[41,1515,-94],[23,1526,-92]],6,0);
 }
 lock([[1,1708,69],[24,1699,87],[31,1673,87],[41,1648,86],[62,1637,78],[76,1643,81],[84,1657,67]],2.3,3);
 lock([[-3,1708,73],[22,1701,86],[32,1684,87],[35,1656,91],[48,1643,85],[63,1643,80],[71,1652,68]],1.9,2);
 const append=(a,b)=>{const t=new a.constructor(a.length+b.length);t.set(a);t.set(b,a.length);return t};
 m.p=append(m.p,points);m.n=append(m.n,normals);m.panelUV=append(m.panelUV,new Float32Array(points.length));
 m.c=m.c.concat(tones);m.uv=m.uv.concat(coords);
 m.e=m.e.concat(Array(points.length/3).fill(-10));
}

// The closed mouth has moved relative to its original texture islands.
// Re-sample the lip line in neutral head coordinates, leaving the scar,
// eyes, neck, hair and the two independently painted cheeks alone.
export function settleLips(head,surface,face){
 const sample=sampler(face),color=new Uint8ClampedArray(4);
 paintSkin(head,surface,65,1496,1565,(x,y,z,pixels,at)=>{
  const weight=ramp(49,32,Math.abs(x))*ramp(65,86,z)*ramp(1496,1520,y)*ramp(1565,1549,y);
  if(!weight)return;
  sample(x,y,z,color,0);
  for(let t=0;t<3;t++)pixels[at+t]=mix(pixels[at+t],color[t],weight);
 });
}

// Revisit skinAtlas islands and their bilinear gutters after a shape change.
// Bounds are in neutral head coordinates, in millimetres.
export function paintSkin(head,surface,minZ,minY,maxY,paint){
 const {w,h,pixels}=surface,{p,panelUV:uv,headFaces}=head.obj.m;
 const vertex=i=>[836*p[i],1484+836*p[i+1],836*p[i+2]];
 for(let i=0;i<headFaces.length*3;i+=9){
  const a=vertex(i),b=vertex(i+3),c=vertex(i+6);
  if(Math.max(a[2],b[2],c[2])<minZ||Math.min(a[1],b[1],c[1])>maxY||
     Math.max(a[1],b[1],c[1])<minY)continue;
  const left=Math.floor(uv[i]*w),top=Math.floor(uv[i+1]*h);
  if(top<2048)continue;
  const width=Math.floor(uv[i+3]*w)-left,height=Math.floor(uv[i+7]*h)-top;
  if(!(width>0&&height>0&&left>0&&left+width+1<w&&top+height+1<h))
   throw Error('Invalid facial texture island');
  for(let j=-1;j<=height+1;j++)for(let k=-1;k<=width+1;k++){
   const v=j/height,u=k/width;
   if(u+v>1+1/width+1/height)break;
   const value=q=>a[q]+u*(b[q]-a[q])+v*(c[q]-a[q]);
   paint(value(0),value(1),value(2),pixels,4*((top+j)*w+left+k),i,u,v);
  }
 }
}
