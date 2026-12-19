// Olin Marr, neutral portrait. +X points toward his right ear.
// Use the fitted globe as the common frame for all six views.
import {refineSkin} from './cast-subdivide.mjs';
import {marrPad,marrPolygon,marrSample} from './marr-material.mjs';
import {marrFinish07} from './marr-locks.mjs';
const {abs,sin,cos,exp,hypot}=Math;
const bell=x=>exp(-x*x);
const smooth=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};

function socket([x,y,z]){
 const a=abs(x-.554),side=Math.sign(x-.554);
 if(z<58||y<1584||y>1645||a>62)return [x,y,z];
 const u=a-28.194,v=y-1614.065,w=z-83.827;
 const mask=smooth((32-hypot(u,v))/13)*smooth((z-58)/20)*smooth((a-2)/9);
 const rim=mask*bell((v/11)**2)*smooth((w+1)/9);
 // Rotate the temporal corner away from the nose, preserving the
 // distance to the ellipsoid. The medial lid also opens a little.
 const angle=rim*(.163*bell((u-11.7)/7)-.101*bell((u+10.3)/5.4));
 const dx=u*(cos(angle)-1)+w*(14.8/16)*sin(angle);
 const dz=w*(cos(angle)-1)-u*(16/14.8)*sin(angle);
 const rise=-.06*bell((v-2)/2.65)*bell(u/10)-1.24*bell((u+9.3)/4.9)*bell((v+1)/4)
  -1.26*bell((u-10.8)/5.4)*bell((v-.48)/4.3);
 const end=.92*bell((u-11.4)/4.7)+.81*bell((u+10.8)/4.6);
 const sweep=smooth((-v+.75)/4)*smooth((v+14)/7);
 const h=v+rise*rim+(end-.37)*sweep*rim;
 const hood=bell((h-4.25)/3.3)*bell((u-1)/10)*smooth((w-6)/7);
 const lid=bell((h+5.45)/1.63)*bell((u+1)/9)*smooth((w-5)/7);
 const edge=.48*rim*bell((u-11)/6)*bell((v+2)/4);
 return cornea([x+side*dx,y+h-v+.06*lid,z+dz-.58*mask+1.68*hood+.6*lid-edge]);
}

function cornea([x,y,z]){
 const r=hypot(abs(x-.554)-28.194,y-1614.065);
 return [x,y,z+1.08*bell((r/4.8)**2)*smooth((z-92.62)/5)];
}
// The helix stands proud of the temple. Keep the inner bowl anchored
// to the jaw while flaring the upper rim and rounding out the lobule.
function pinna([x,y,z]){
 const a=abs(x-.554),s=Math.sign(x-.554);
 if(a<53||y<1540||y>1634||z>48||z< -44)return [x,y,z];
 const influence=smooth((a-54)/12)*smooth((48-z)/23)*smooth((z+44)/21)
  *smooth((1634-y)/20)*smooth((y-1540)/20);
 const rim=smooth((a-62)/14);
 const upper=bell((y-1604)/14)*bell((z-2)/22);
 const lobe=bell((y-1568)/9)*bell((z-11)/15);
 const projection=1.03+rim*(.96+1.93*upper)+.72*lobe;
 const tip=bell((z-13)/7)*bell((y-1566)/7);
 const lift=5.93*upper-1.17*lobe-2.38*tip+3.58*bell((z-25)/6.7)*bell((y-1568)/9);
 const spread=.159*(z-6)-.75*rim+1.01*lobe+1.3*upper;
 return [x+s*projection*influence,y+lift*influence,z+spread*influence];
}

// Profile measurements in mm across the ear (Z) and above its centre.
// Displace the existing surface and blend through to its attachment.
const fork=[[7,-9],[-1,-4],[-4,2],[0,8],[6,12],[10,16]];
const crus=[[1,8],[-2,14],[-3,20]];
const scapha=[[-4,-7],[-9,-1],[-10,9],[-7,17],[-1,23],[4,24]];
const concha=[[11,-5],[10,1],[12,6]];
function distanceTo(points,z,h){
 let d=Infinity;
 for(let i=1;i<points.length;i++){
  const [u,v]=points[i-1],x=points[i][0]-u,y=points[i][1]-v;
  const t=Math.max(0,Math.min(1,((z-u)*x+(h-v)*y)/(x*x+y*y)));
  d=Math.min(d,(z-u-x*t)**2+(h-v-y*t)**2);
 }
 return Math.sqrt(d);
}
function relief([x,y,z]){
 const a=abs(x-.554),h=y-1590;
 if(a<56||abs(h)>34||z< -24||z>36)return [x,y,z];
 const anchor=smooth((a-56)/13)*smooth((34-abs(h))/7);
 const rim=bell(distanceTo(scapha,z,h)/2.7);
 const roll=bell(distanceTo(fork,z,h)/3.0);
 const lower=bell((h+11)/3.6)*bell((z-14)/3.4);
 const tragus=bell((h+2)/5.25)*bell((z-21)/3);
 const split=bell(distanceTo(crus,z,h)/3.2);
 const cavity=bell(distanceTo(concha,z,h)/4.4);
 const seam=bell((z-24-.24*(h+16))/2.7)*bell((h+18)/8.5);
 const pad=bell((z-16)/5.3)*bell((h+21)/6.4);
 const lift=2.67*roll+1.88*split*(1-roll)+2.57*lower+2.98*tragus-2.52*cavity-2.45*rim
  -2.83*seam+2.03*pad;
 return [x+Math.sign(x-.554)*anchor*lift,y,z];
}

function detail([x,y,z]){
 const a=abs(x-.554);
 if(a>51&&y>1549&&y<1637&&z> -37&&z<49)return .65;
 if(a<58&&a>4&&y>1590&&y<1636&&z>65)return .52;
 return null;
}

function hairEdge([x,y,z]){
 const side=Math.sign(x-.554),f=smooth((abs(x)-47)/16)*bell((y-1613)/18)*bell((z-6)/29);
 const top=1614-.017*(z-1)**2;
 const seam=bell((y-top)/10)*smooth((abs(x)-49)/15)*bell((z-2)/35);
 return [x+side*(2.08*f+3.1*seam),y-3.76*f-3.32*seam,z];
}

export function portrait08(meshes){
 const move=([x,y,z])=>[x,y,z-.58];
 return meshes.map(m=>{
  if(m.kind==='eye')return {...m,vertices:m.vertices.map(p=>cornea(move(p)))};
  if(m.kind==='skin'){
   const skin=refineSkin(refineSkin(m,detail),([x,y,z])=>
    abs(x)>54&&y>1552&&y<1630&&z> -27&&z<38?.33:null);
   return {...skin,vertices:skin.vertices.map(p=>relief(pinna(socket(p)))),eyes:m.eyes.map(move)};
  }
  if(m.kind==='hair')return {...m,vertices:m.vertices.map(hairEdge)};
  if(m.kind==='brow')return {...m,vertices:m.vertices.map(socket)};
  return m;
 });
}

// The iris sits behind a clear dome. Trace a short ray through that
// surface so the iris remains legible at grazing angles. S,C orient
// the camera, while the centre of each iris stays fixed in its socket.
export function iris08(out,u,v,dx,z,S,C,top,bottom){
 const {min,max,abs,sqrt,exp,sin,cos,atan2,hypot}=Math;
 const t=x=>min(1,max(0,x)),bell=x=>exp(-x*x);
 const r=hypot(dx,v),curve=t((8.3-r)/2.5);
 const scale=.080+.057*curve,nx=dx*scale,ny=v*scale,nz=sqrt(max(.025,1-nx*nx-ny*ny));
 const cosI=t(S*nx+C*nz),ratio=.75;
 const k=ratio*cosI-sqrt(1-ratio**2*(1-cosI*cosI));
 const distance=max(0,z-96.63)/max(.15,C*ratio-k*nz);
 const ax=dx+distance*(k*nx-ratio*S),ay=v+distance*k*ny+.02;
 const d=hypot(ax,ay),theta=atan2(ay,ax);
 const iris=t((5.52-d)/.58),pupil=t((2.08-d)/.42);
 const fibre=.65*sin(theta*43+.76*sin(theta*15)+d*.75)+.58*cos(theta*85-d);
 const brown=bell((d-3.84)/1.55)*(.92+.18*fibre+.11*sin(theta*23))*(.94-.078*ay);
 const medial=t((-u-8.8)/2.9),lateral=t((u-8)/5.6);
 const upper=bell((top-v)/1.42),lower=bell((bottom-v)/.8);
 const shadow=(.95-.37*upper-.09*lower)*(1-.48*lateral-.26*medial)
  *(1-.05*abs(S))*(1-.1*bell((u-9)/6)*abs(S));
 const glint=bell((dx-1.5-3.15*S)/1.08)*bell((v-1.25)/.48)
  +.64*bell((dx+.93-3*S)/.87)*bell((v-1.06)/.4);
 for(let c=0;c<3;c++){
  const sclera=[140,112,106][c]-[1,38,42][c]*medial;
  const pigment=[28,21,19][c]+brown*[55,34,21][c];
  const disc=pigment*(1-pupil)+[16,12,11][c]*pupil;
  out[c]=shadow*(sclera*(1-iris)+disc*iris)+169*glint;
 }
}

// The two ear charts include the rim, interior and lobe. Keep the hair
// and the band of background above the helix outside the colour filter.
export function earMaps08(sheets,views){
 const loops=[
  [[189,205],[194,194],[202,187],[213,185],[222,187],[231,193],[243,205],[249,219],[255,237],[252,264],[238,269],[224,264],[206,244],[194,226]],
  [[253,218],[263,210],[276,201],[288,185],[302,181],[313,185],[324,197],[327,213],[323,231],[311,248],[286,269],[262,269],[252,252]]
 ];
 return loops.map((loop,i)=>{
  const mask=marrPolygon(loop),view=views[i?'face-5':'face-3'];
  const [x,y]=view.cell;
  for(let j=0;j<mask.length;j++)if(mask[j]){
   const q=4*((y+(j>>9))*sheets.face.w+x+j%512),p=sheets.face.pixels;
   if(p[q]-p[q+1]<16||p[q+1]-p[q+2]<2)mask[j]=0;
  }
  return marrPad(sheets.face,view.cell,mask);
 });
}

export function marrFinish08(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured,S,C){
 const light=textured?new Uint8Array(depth.length):null;
 if(light)for(let i=0;i<depth.length;i++)light[i]=pixels[4*i];
 marrFinish07(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured,S,C);
 if(!textured||!sheets.marr)return;
 const {abs,exp,sin,max,min}=Math;
 const smooth=t=>{const u=max(0,min(1,t));return u*u*(3-2*u)};
 const bell=x=>exp(-x*x),color=[0,0,0];
 const brow=meshes.some(m=>m.kind==='brow');
 const ears=sheets.ears08??=earMaps08(sheets,views);
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[surface[i]],j=4*i;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  const a=abs(x-.554),u=a-28.194,v=y-1614.065;
  if(m.kind==='skin'&&a>29&&y>=1522&&y<1640&&z> -48&&z<51){
   // The profile texture includes an earlobe in front of the neck.
   // Inpaint the hidden area with a clean cheek patch under the ear.
   const lower=smooth((1604-y)/29)*smooth((y-1522)/19)*smooth((a-29)/14)
    *smooth((z+48)/24)*smooth((51-z)/24)*smooth((64-a)/9);
   if(lower){
    color.fill(0);
    marrSample(sheets.marr.cheek,x*.62+.36*y,.63*y+.59*z,color,1,true);
    const shade=.54+.45*light[i]/128-.32*bell((y-1562+.56*(z-8))/9.4)*bell((z-10)/22);
    for(let c=0;c<3;c++)pixels[j+c]+=lower*.90*(color[c]*shade-pixels[j+c]);
   }
   const weight=smooth((a-54)/13)*smooth((y-1540)/23)*smooth((1640-y)/22)
    *smooth((39-z)/20)*smooth((z+46)/24);
   const k=8000/(8000-a);
   const l=x>0?211+1.58*z*k:295-1.57*z*k;
   const r=(x>0?188:189)-(y-1614)*k*(x>0?1.58:1.57);
   color.fill(0);
   marrSample(ears[x>0?0:1],l-.5,r-.5,color,1);
   const rear=smooth((-z+4)/15)*smooth((1580-y)/14+1.5);
   const lobe=bell((y-1567)/11)*bell((z-12)/14);
   const rim=bell((y-1607)/11)*smooth((a-70)/7);
   const edge=bell((y-1562+.37*(z-13))/4.5)*bell((z-11)/13);
   const seam=bell((z-24-.24*(y-1574))/2.55)*bell((y-1572)/10);
   const lobule=bell((z-16)/5.4)*bell((y-1569)/6.2);
   const bowl=bell((z-13)/5.3)*bell((y-1590)/6);
   const shade=.59+.49*light[i]/128+.06*rim-.19*rear+.06*lobe-.18*edge+.1*lobule-.16*bowl;
   for(let c=0;c<3;c++)pixels[j+c]+=weight*.65*(color[c]*shade-pixels[j+c]);
   const contact=smooth((a-53)/9)*(.29*seam+.11*edge);
   for(let c=0;c<3;c++)pixels[j+c]*=1-contact;
  }
  if(m.kind==='skin'&&a>26&&z>25&&y>1540&&y<1670){
   // Profile skin replaces the padded area around the outside corners
   // of the eyes. Never fetch an eyebrow, eyelid or hair pixel.
   const outer=smooth((a-26)/22)*smooth((z-25)/27);
   const region=smooth((y-1540)/26)*smooth((1670-y)/26)*outer;
   const profile=views[x>0?'face-3':'face-5'],zoom=8000/(8000-a);
   const h=255.5+(profile.center-256+profile.sin*profile.scale*z)*zoom;
   const r=255.5+(profile.level-y)*profile.scale*zoom;
   const map=sheets.marr[x>0?'skin2':'skin4'];
   const sample=h>=0&&h<=511&&r>=0&&r<=511?smooth((9-map.distance[Math.round(r)*512+Math.round(h)])/9):0;
   color.fill(0);
   marrSample(map,h,r,color,1);
   const grain=3.8*sin(2.58*y+.37*x)*sin(1.8*z+.89*x);
   for(let c=0;c<3;c++)pixels[j+c]+=region*.47*(.71*sample*(color[c]*(.78+.27*light[i]/128)-pixels[j+c])+grain);
  }
  if(v>26||v< -21||a>63||z<60)continue;
  const top=2.41-.026*(u+.26)**2-1.12*bell((u+10)/4);
  const bottom=-5.13+.012*(u-1)**2+.4*bell((u-11)/3.4);
  if(m.kind==='eye'){
   iris08(color,u,v,x-m.vertices[0][0],z,S,C,top,bottom);
   for(let c=0;c<3;c++)pixels[j+c]=color[c];
  }else if(m.kind==='skin'){
   const blend=smooth((25-v)/8)*smooth((v+21)/8)*smooth((z-62)/21)*smooth((a-5)/9)*smooth((55-a)/11);
   if(!blend)continue;
   const along=smooth((u+16)/4)*smooth((17-u)/5);
   const fold=top+2.8+.08*u,lash=bell((v-top)/1.21);
   const trough=bottom-6.6+.03*(u-1)**2;
   const bag=bell((v-trough)/1.13)*bell((u-1)/11);
   const corner=bell((u-15)/4.7)*bell((v+1.6)/1.6);
   const crease=bell((v-fold)/.75)*bell(u/11.8);
   const wet=bell((v-bottom+.22)/.56);
   const arc=13.5+1.9*sin(.153*u)-.014*u*u;
   const under=bell((v-arc)/4.73)*smooth((u+22)/6)*smooth((25-u)/8);
   const frown=bell((u+18-.04*v)/.92)*bell((v-10)/8);
   const lashes=.44+.56*bell(sin(u*2+.53*sin(u*4))/.63);
   const contact=along*(.58*lash+.31*lashes*bell((v-bottom+1.55)/.75)-.17*wet);
   const smile=bell((u-17)/7)*bell((v+2-.08*(u-19))/.84);
   const shade=(1-contact)*(1-.53*crease-.33*corner-.17*bag-.25*frown-.26*smile)*(1-(brow?.56:.08)*under);
   const grain=sin(2.7*y+.37*x)*sin(1.8*x+.89*z);
   color.fill(0);
   marrSample(sheets.marr.cheek,.77*x+.82*y,.6*z+.89*y,color,1,true);
   const tone=(color[0]-153)*1.4+7*grain;
   const outer=smooth((u-8)/18)*smooth((98-z)/22);
   const k=8000/(8000-z);
   color.fill(0);
   marrSample(sheets.marr.skin0,271.5-1.605*(x-.55)*k,190.5-1.605*v*k,color,1-outer);
   const side=x>0?2:4,profile=views['face-'+(1+side)];
   const zoom=8000/(8000-a);
   marrSample(sheets.marr['skin'+side],255.5+(profile.center-256+profile.sin*profile.scale*z)*zoom,
    255.5+(profile.level-y)*profile.scale*zoom,color,outer);
   const sample=.19+.49*smooth((abs(v)-5)/5);
   const sack=bell((v+6)/2.73)*bell((u-1)/12);
   const base=.68+.34*light[i]/128;
   for(let c=0;c<3;c++){
    const lit=([166,111,91][c]+tone)*base;
    const tissue=color[c]*(.85+.17*light[i]/128);
    const body=(lit*(1-sample)+tissue*sample)*.93+pixels[j+c]*.07-[1,6,3][c]*sack;
    pixels[j+c]+=blend*(.31+.69*bell((v+1)/7)*bell(u/15))*(body*shade-pixels[j+c]);
   }
  }
 }
}
