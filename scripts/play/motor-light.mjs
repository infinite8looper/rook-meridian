import {earShadow} from './motor-ear-light.mjs';
// Offline look development for the registered handover.
import {dressFringe} from './motor-fringe.mjs';
import {lipGap} from './motor-portrait.mjs';
import {motorDepth} from './motor-depth.mjs';
import {contactLight} from './motor-contact.mjs';

const {max,min,cos,sin,sqrt}=Math;
const size=1536,scale=1400;
const maps=[new WeakMap(),new WeakMap()];
function shadeMap(mesh,[lx,ly,lz],layer){
 const cache=maps[layer];
 const {castIndex,p}=mesh;
 if(!cache.has(mesh)){
  const channel=()=>new Float32Array(p.length/3);
  cache.set(mesh,{u:channel(),v:channel(),z:channel(),depth:new Float32Array(size*size)});
 }
 const data=cache.get(mesh),{depth,u,v,z}=data;
 const r=sqrt(lx*lx+lz*lz),c=lx/r,s=lz/r;
 for(let i=0,j=0;j<p.length;i++,j+=3){
  const x=p[j],h=p[j+1]-1.26,d=p[j+2]-.2,t=c*x+s*d;
  u[i]=size/2+scale*(c*d-s*x);
  v[i]=size/2+scale*(r*h-ly*t);
  z[i]=r*t+ly*h;
 }
 motorDepth(p,castIndex,size,u,v,z,depth);
 return data;
}
function visibility(map,i){
 const x=Math.round(map.u[i]),y=Math.round(map.v[i]),h=map.z[i],d=map.depth;
 if(x<3||y<3||x>=size-3||y>=size-3)return 1;
 let total=0;
 for(let t=(y-3)*size+x;t<=(y+3)*size+x;t+=3*size)
  for(let k=t-3;k<=t+3;k+=3)total+=max(0,min(1,(h+.009-d[k])/.006));
 return total/9;
}

// Tent filtering in the light's image. Compare before
// weighting so a gap between fibres never produces a phantom depth.
function translucency(map,i){
 const u=map.u[i],v=map.v[i],x=Math.floor(u),y=Math.floor(v);
 if(x<3||y<3||x>=size-4||y>=size-4)return 1;
 const dx=u-x,dy=v-y,h=map.z[i],d=map.depth;
 let total=0;
 for(let j=-3;j<=4;j++){
  const a=4-Math.abs(j-dy),row=(y+j)*size+x;
  for(let k=-3;k<=4;k++){
   const b=4-Math.abs(k-dx);
   total+=a*b*max(0,min(1,(h+.011-d[row+k])/.009));
  }
 }
 return total/256;
}

// The same continuous skin folds around the lip margin and lines the
// inner cheek. Measure burial under the neutral face once, before
// speech can expose those folds to the room's key and rim lights.
export function lipRecess({mesh:{castIndex},xyz,finish,oral,meta}){
 const dim=192,scale=dim/.078;
 const [x,y,z]=meta.joints['face-13'];
 const layer=new Uint8Array(finish.length),ids=new Int32Array(finish.length).fill(-1);
 const u=[],v=[],d=[],index=[],points=[];
 for(let i=0;i<finish.length;i++){
  if(finish[i]!==2||oral[i])continue;
  const j=3*i,dx=xyz[j]-x,dy=xyz[j+1]-y,dz=xyz[j+2]-z;
  if(Math.abs(dx)>.039||Math.abs(dy)>.032||dz<-.051)continue;
  ids[i]=points.length;points.push(i);
  u.push(dim/2+dx*scale);v.push(dim/2+dy*scale);d.push(dz);
 }
 for(let i=0;i<castIndex.length;i+=3){
  const a=ids[castIndex[i]],b=ids[castIndex[i+1]],c=ids[castIndex[i+2]];
  if(a>=0&&b>=0&&c>=0)index.push(a,b,c);
 }
 const depth=new Float32Array(dim*dim);
 motorDepth(null,index,dim,u,v,d,depth);
 for(let k=0;k<points.length;k++){
  const x=Math.round(u[k]),y=Math.round(v[k]);
  if(x<3||y<3||x>=dim-3||y>=dim-3)continue;
  let sum=0;
  for(let r=y-2;r<=y+2;r++)for(let s=x-2;s<=x+2;s++)
   sum+=max(0,min(1,(depth[r*dim+s]-d[k]-.001)/.007));
  layer[points[k]]=Math.round(255*sum/25);
 }
 return layer;
}

const unit=v=>{const d=Math.hypot(...v);return v.map(x=>x/d)};
export function apronLight(room,actors,faces){
 contactLight(room,actors,faces);
 for(const actor of room.cast){
  if(!actor.restHands)continue;
  const m=actors[actor.role],{mesh,xyz,finish,albedo,blink,first}=m;
  const {p,n,c}=mesh;
  mesh.castLit=true;
  const C=cos(actor.yaw),S=sin(actor.yaw);
  const local=([x,y,z])=>[C*x-S*z,y,S*x+C*z];
  const eye=local(room.camera.eye.map((x,k)=>x-actor.pos[k]));
  // Transform the apron key, overhead fill and cool rim once per
  // actor. The adjacent practical lamp is a point source in the set.
  const key=local(unit([-.60,.36,-.91])),[kx,ky,kz]=key;
  const [fx,fy,fz]=local(unit([.66,.62,-.53]));
  const [rx,ry,rz]=local(unit([-.76,.46,.48]));
  const shadow=shadeMap(mesh,key,0),upper=shadeMap(mesh,local(unit([.36,.91,.18])),1);
  const [lampX,lampY,lampZ]=local(room.lamps[m.role==='rook'?0:1].map((x,k)=>x-actor.pos[k]));
  const rook=m.role==='rook';
  if(m.meta?.fine)m.recess??=earShadow(m);
  m.faceNormals?.();
  const layer=dressFringe(m,faces,key,eye);
  if(!rook&&layer){
   layer.fibres=true;
   const hair=layer.obj.m,cover=shadeMap(hair,key,0);
   for(let j=0;j<hair.c.length;j+=3){
    const glow=.73+.41*translucency(cover,j/3);
    for(let k=0;k<3;k++)hair.c[j+k]*=glow;
   }
  }
  const gap=m.oral?min(1,max(0,lipGap(m)/9)):0;
  if(m.meta?.fine&&m.oral)m.lipShade??=lipRecess(m);
  const lip=m.oral&&m.meta.joints['face-13'];
  for(let i=0,j=0;i<finish.length;i++,j+=3){
   const x=n[j],y=n[j+1],z=n[j+2];
   const dx=eye[0]-p[j],dy=eye[1]-p[j+1],dz=eye[2]-p[j+2];
   const len=sqrt(dx*dx+dy*dy+dz*dz)||1;
   const a=dx/len,b=dy/len,h=dz/len;
   const f=finish[i],hair=f===1,skin=f===2,face=skin&&xyz[j+1]>1.32;
   const facing=min(1,Math.abs(a*x+b*y+h*z)),rim=(1-facing)**2;
   const lit=x*kx+y*ky+z*kz,sky=visibility(shadow,i);
   const front=max(0,x*fx+y*fy+z*fz);
   const roof=visibility(upper,i),floor=min(1,max(0,(p[j+1]-.9785)/.048));
   const high=max(0,x*rx+y*ry+z*rz);
   const wrap=max(0,(lit+.35)/1.35)*sky;
   let light=(.49+.21*front+.17*y+.40*wrap)*(.78+.22*roof);
   let bright=sky*(.08+rim*1.26)*max(0,lit+.12);
   const lamp=max(0,x*(fx+a)+y*(fy+b)+z*(fz+h))/sqrt(2+2*(a*fx+b*fy+h*fz)||1);
   const spec=min(1,lamp)**16;
   const lx=lampX-p[j],ly=lampY-p[j+1],lz=lampZ-p[j+2];
   const r2=lx*lx+ly*ly+lz*lz,inv=1/(sqrt(r2)||1);
   const diffuse=max(0,(x*lx+y*ly+z*lz)*inv);
   const half=sqrt(2+2*inv*(lx*a+ly*b+lz*h))||1;
   const bulb=max(0,min(1,((x*lx+y*ly+z*lz)*inv+a*x+b*y+h*z)/half))**26;
   let warm=(diffuse*(skin?.098:.067)+bulb*(f===3?.37:skin?.088:.13))/(1+2*r2);
   bright+=spec*roof*(f===3?.29:f===4?.085:.044);
   let cool=(.042+.31*rim)*high*roof;
   if(m.oral?.[i]){
    // Apron light enters through the moving lip opening. A cheek
    // viewed edge-on inside the mouth cannot catch the sky rim.
    const lining=m.oral[i]===1,lower=m.oral[i]===4,enamel=m.oral[i]===3||lower;
    const depth=max(0,lip[2]-xyz[j+2]);
    const across=(xyz[j]-lip[0])/.017;
    const through=gap/(1+depth*38+across*across);
    light=lining?.38+.14*through:enamel?.27+.47*through:.62+.63*through;
    if(lower)light+=.31*through;
    // The lip shades the recessed upper arch. Allow more light at
    // its leading edge and lift the lower row facing the opening.
    if(enamel&&!lower&&!rook)light*=1-.22*min(1,depth/.008)**2;
    // Pursed lips narrow the entrance and shade the cutting edges.
    const exposure=1-.85*min(1,2*(m.rounding||0));
    if(enamel)light*=exposure;
    bright=enamel?.045*through*spec*exposure:0;
    warm=.024*through;
    cool=0;
   }else if(hair){
    const top=max(0,y);
    light=(.44+.20*front+.17*top+.49*wrap)*(.79+.21*roof);
    bright=(.32+.68*sky)*(.14+1.64*rim)*max(0,lit+.22)+.045*top**3*roof;
    cool=(.072+.46*rim)*high**2*(.4+.6*roof);
    const root=m.capShadow[i];
    light*=1-.21*root;bright*=(rook?.88:.41)*(1-root);cool*=1-root;
    warm*=.33*(1-root);
   }else if(skin){
    light=((face?.76:.55)+.32*front+.12*y+.39*wrap)*(.84+.16*roof);
    bright=sky*(.052+.74*rim)*max(0,lit+.03)+.045*spec*roof;
    cool*=.38;
    const heat=max(0,min(1,(xyz[j+1]-1.435)/.06));
    if(face){
     light*=.73+.15*heat;
     bright*=.89;
     cool*=.67;
    }
    if(m.posture&&!rook&&face){
     // Diffuse occlusion between the higher collar and the underside
     // of the jaw. Fade out before the cheeks and the speaking lips.
     const shade=max(0,min(1,(1.544-xyz[j+1])/.06))*max(0,min(1,(.075-xyz[j+2])/.039));
     light*=1-.35*shade;bright*=1-.68*shade;cool*=1-.5*shade;
    }
    if(rook&&face){
     // Skylight across the brow, cheekbone and jaw. Fade its
     // grazing edge below the jaw and into the shadow of the hair.
     const band=max(0,1-Math.abs(xyz[j+1]-1.59)/.107);
     const plane=max(0,front*.8+y*.55);
     light+=band*(.14*plane+.10*wrap);
     bright+=band*(.085*spec+.06*plane**4)*roof;
     cool+=band*.12*rim*high*roof;
    }
    if(!rook&&xyz[j]>0&&xyz[j+1]<1.09){
     bright*=.52;
     warm*=.60;
     light+=.043;
     cool+=.057*roof*max(0,y)*(.45+.55*facing);
    }
    if(blink[i]<0)light*=1-(rook?.41:.24)*min(1,-blink[i]*14);
   }
   // Both irises rotate in their own globe frames. Estimate lash
   // occlusion in those coordinates and the glint in the viewing frame.
   if(first[i]===66||first[i]===67){
    const o=m.orbits[first[i]-66],height=xyz[j+1]-o.center[1];
    if(rook){
     const axes=m.frames[first[i]];
     // Project viewer and softbox directions onto the moving eye.
     const ray=k=>a*axes[k]+b*axes[k+4]+h*axes[k+8];
     const box=k=>fx*axes[k]+fy*axes[k+4]+fz*axes[k+8];
     const skull=m.frames[1];
     const corner=Math.abs((p[j]-skull[3])*skull[0]+(p[j+1]-skull[7])*skull[4]+
      (p[j+2]-skull[11])*skull[8]-o.center[0]);
     rookCornea(c,j,xyz[j]-o.center[0],height,ray(0),ray(1),ray(2),box(0),box(1),
      facing,corner,m.lidShade||0);
     continue;
    }
    const radial=Math.hypot(xyz[j]-o.center[0],height);
    const iris=min(1,max(0,(.0065-radial)/.0012));
    const shadow=min(1,max(0,(height+.002)/.006));
    // The corneal surface has a steeper slope over the iris. Model
    // its reflection separately from the broad, damp sclera.
    // Project the half-vector of the camera and the overhead strip
    // into the rotating eye frame. Keep its reflection off the iris
    // when the eyelid occludes the cornea.
    const axes=m.frames[first[i]];
    const strip=.48;
    const sx=a+strip*fx,sy=b+strip*fy,sz=h+strip*fz;
    const norm=sqrt(sx*sx+sy*sy+sz*sz);
    const along=k=>(sx*axes[k]+sy*axes[k+4]+sz*axes[k+8])/
     (norm*sqrt(axes[k]**2+axes[k+4]**2+axes[k+8]**2));
    const dx=(xyz[j]-o.center[0])/.006-along(0);
    const dy=height/.006-along(1);
    const spark=Math.exp(-32*dx*dx-59*dy*dy)*max(0,along(2));
    const glint=max(0,(x*(a+.29*fx)+y*(b+.29*fy)+z*(h+.29*fz))/sqrt(1.0841+.58*(a*fx+b*fy+h*fz)))**210;
    warm=0;
    light=(.48+.26*iris)*(.95-.5*shadow);
    cool=0;
    const aperture=1-.78*(m.lidShade||0);
    light*=aperture;
    bright=(.47*glint+1.42*spark*iris)*aperture**2;
    // The shelf above the key bounces warm light into the iris.
    // Limit the whites under the lash line as the eyes turn down.
    const shade=m.lidShade||0;
    light*=1+shade*(1.16*iris-.48);
    warm=.09*aperture*shade;
   }
   // Dense sleeve twill scatters the apron light. Keep the narrow
   // grazing highlight, suppress the broad sheen on the pocket.
   if(m.sleeveNap?.[i]){
    const nap=m.sleeveNap[i];
    // Let the upward folds catch the lamps. The underside of each
    // fold receives less skylight as the arm rolls over the bench.
    light*=1+nap*(.16*y-.08);
    bright*=1-nap*(.63-.42*rim);
    bright+=nap*roof*(.052*max(0,y)**3+.11*spec);
    cool*=1-.42*nap;
    warm*=1-.38*nap;
   }
   if(m.lipShade?.[i]){
    const inside=m.lipShade[i]/255;
    const shade=1-inside*(.94-.09*gap);
    light*=shade;
    bright*=shade*shade;warm*=shade;cool*=shade;
   }
   if(m.recess?.[i]>0){
    const occlusion=m.recess[i],k=1-.74*occlusion;
    const edge=min(1,occlusion*6)*max(0,1-Math.abs(xyz[j+1]-1.59)/.056)*max(0,1-Math.abs(xyz[j+2]-.015)/.047);
    bright+=.21*edge*max(0,y+.18)**2;
    warm+=edge*(.086*max(0,y+.12)+.07*rim)*(rook?1.3:.8);
    light+=edge*max(0,y+.29)*.37;
    light*=k;bright*=k;cool*=k;warm*=k;
   }
   if(!hair)light*=.73+.27*floor;
   if(!hair&&!skin&&f!==3)light*=.88+.14*facing;
   const fill=face?.012*sqrt(facing):0;
   const amber=skin?.070*max(0,1-front):.016;
   const flush=face&&!rook?.022*sqrt(facing):0;
   const bounce=face?.024*max(0,-y):0;
   c[j]=albedo[j]*(light+amber)+fill+bright+.72*cool+bounce+warm+flush;
   c[j+1]=albedo[j+1]*light+fill+bright*.74+.87*cool+.55*bounce+.67*warm;
   c[j+2]=albedo[j+2]*(light-.5*amber)+fill+bright*.50+cool+.32*bounce+.40*warm-.4*flush;
   // Keep the lip tint on the outer tissue as it rolls into view.
   if(rook&&face&&m.expression?.[j+2]){
    const tissue=.57*m.expression[j+2];
    const glaze=.11*max(0,-tissue)*max(0,y+.12)*front;
    c[j]=c[j]*(1+.11*Math.abs(tissue))+glaze;
    c[j+1]=c[j+1]*(1-.09*Math.abs(tissue))+.83*glaze;
    c[j+2]+=.65*glaze;
   }
   if(!rook&&face&&m.meta.fine&&lip&&!m.oral[i]&&m.expression[j+2]){
    const colour=Math.abs(m.expression[j+2])*(1-(m.lipShade?.[i]||0)/255);
    // The outer lip catches the warm strip as it rolls out. Keep
    // the recessed lining and the lower inner margin in shadow.
    if(m.rounding){
     const across=(xyz[j]-lip[0])/.016;
     const tissue=colour*min(1,2*m.rounding)*max(0,1-across*across);
     const edge=Math.exp(-((facing-.17)**2)/.08);
     const ridge=m.expression[j+2]>0?.54:.08;
     const glaze=tissue*(ridge*edge*max(0,lit+.25)+.18*lamp**7);
     c[j]+=glaze;c[j+1]+=.78*glaze;c[j+2]+=.53*glaze;
    }
    c[j]*=1+.067*colour;
    c[j+1]*=1-.052*colour;
    c[j+2]*=1-.012*colour;
   }
  }
  m.guardShade?.(p,c);
 }
}

// Approximate a shallow clear cornea over Rook's hazel iris. Viewed
// from the side, the refracted pigment shifts towards the observer.
// Keep the globe and optical axis fixed. The softbox reflection moves
// independently of the pigment and disappears under the upper lid.
export function rookCornea(c,j,u,v,x,y,z,lx,ly,facing,corner,shade){
 const offset=.0027/sqrt(1+.72*z*z);
 const rx=(u-offset*x)*1000,ry=(v-offset*y)*1000;
 const r=Math.hypot(rx,ry),ring=min(1,max(0,6.9-r));
 const fibre=.5+.5*sin(Math.atan2(ry,rx)*31+1.4*r);
 const pigment=min(1,max(0,(r-1.86)/1.14))*min(1,max(0,(5.9-r)/1.6))*(.8+.2*fibre);
 const shadow=min(1,max(0,(v+.003)/.006));
 const edge=min(1,max(0,(corner-.004)/.008));
 const white=(.24+.14*facing)*(1-.46*shadow)*(1-.42*edge);
 const tint=.058+.285*pigment;
 const aperture=1-.82*shade;
 const flare=Math.exp(-(((u*1000-3*x-1.8*lx)/1.42)**2+((v*1000-3*y-1.8*ly)/.9)**2));
 const shine=1.28*flare*aperture**2*max(0,z);
 const base=aperture*(white*(1-ring)+tint*ring);
 c[j]=base+shine;
 c[j+1]=base*(.89-.08*ring-.11*edge)+shine*.94;
 c[j+2]=base*(.86-.16*ring-.16*edge)+shine*.86;
}
