// All paths are patient-01 native cell pixels. The back of the hand,
// metacarpal heads, palm and wrist have different lighting in the art.
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {cuff} from './patient-coat.mjs';
const {abs,sin,cos,floor,min,max,hypot,exp}=Math;
const clamp=t=>max(0,min(1,t));
const ramp=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const bell=(x,w)=>exp(-((x/w)**2));
function noise(x,y,z){
 const a=sin(38.78*x+57.38*y+67.481*z)*9472;
 return a-floor(a)-.5;
}
export function patientHandMaps(sheets,views){
 const skin=(r,g,b)=>r>=86&&r>=g+18&&g>=b+4&&r-g<68;
 const nail=(r,g,b)=>r>128&&r>g+9&&g>b;
 const cut=(id,regions,test=skin)=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,regions,[],test);
 return {
  rightWrist:cut('body-1',[[[54,465],[78,460],[84,473],[80,481],[52,483]]]),
  leftWrist:cut('body-1',[[[261,466],[276,459],[292,465],[292,482],[267,481]]]),
  rightBack:cut('body-3',[[[128,471],[156,461],[168,481],[169,493],[135,494],[130,489]]]),
  leftBack:cut('body-5',[[[119,465],[152,470],[151,485],[145,494],[111,492],[111,484]]]),
  rightKnuckles:cut('body-2',[[[51,484],[85,483],[90,493],[87,498],[52,496]]]),
  leftKnuckles:cut('body-6',[[[197,482],[231,482],[230,496],[197,495]]]),
  rightPalm:cut('rear-2',[[[405,748],[425,749],[425,799],[409,813],[398,808],[398,778]]]),
  leftPalm:cut('rear-1',[[[118,745],[135,744],[138,767],[142,805],[128,813],[119,800]]]),
  rightHeel:cut('rear-1',[[[399,748],[434,742],[445,777],[429,798],[411,791]]]),
  leftHeel:cut('rear-2',[[[94,748],[126,751],[119,782],[98,798],[83,781]]]),
  rightFinger:cut('body-3',[[[133,495],[139,497],[133,515],[128,513]],
   [[143,497],[149,497],[147,512],[138,522],[134,519],[140,509]],
   [[153,496],[159,497],[157,513],[146,524],[142,521],[151,510]],
   [[163,494],[168,495],[168,515],[158,525],[154,522],[162,510]]]),
  leftFinger:cut('body-5',[[[112,495],[117,496],[119,514],[115,516],[111,509]],
   [[120,496],[128,497],[130,509],[137,519],[132,524],[124,516]],
   [[132,496],[138,495],[142,508],[148,519],[144,522],[136,514]],
   [[143,495],[149,495],[152,512],[148,514]]]),
  rightThumb:cut('body-1',[[[81,480],[88,479],[90,501],[84,503]]]),
  leftThumb:cut('body-1',[[[257,477],[265,480],[262,503],[255,502]]]),
  rightNail:cut('body-1',[[[86,505],[89,504],[91,509],[87,510]]],nail),
  leftNail:cut('body-1',[[[254,504],[259,504],[258,510],[253,509]]],nail),
  throat:cut('body-1',[[[149,139],[166,147],[183,146],[198,140],[194,167],[175,189],[160,171]]]),
  nape:cut('body-3',[[[109,127],[133,129],[160,139],[148,164],[123,144],[108,137]]])
 };
}
export function registerHands(skin,nails){
 const sides={};
 for(const side of ['right','left']){
  const chains=['thumb','index','middle','ring','pinky'].map(name=>skin.digits[side+'-'+name]);
  const bones=[];
  for(const [digit,points] of chains.entries())for(let i=0;i<3;i++){
   const p=points[i],d=points[i+1].map((x,j)=>x-p[j]),length=hypot(...d);
   bones.push({p,axis:d.map(v=>v/length),digit,i,length});
  }
  const beds=nails.filter(m=>m.bed.key.startsWith(side)).map(m=>m.bed);
  sides[side]={bones,chains,beds};
 }
 return sides;
}
export function finishPatientHands(parts,pixels,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.patientHands??=patientHandMaps(sheets,views);
 const frame=sheets.handFrame;
 const a=[],b=[];
 const mix=(map,x,y,t)=>{
  const d=pigmentAt(map,x,y,b);
  t*=1-ramp(d,2,10);
  for(let c=0;c<3;c++)a[c]+=(b[c]-a[c])*t;
 };
 for(let j=0;j<depth.length;j++)if(depth[j]){
  const m=parts[ids[j]];
  if(m.kind!=='hand'&&m.kind!=='nail')continue;
  const i=j*4,x=xyz[j*3],y=xyz[j*3+1],z=xyz[j*3+2],r=abs(x),right=x>0;
  const side=right?'right':'left',s=right?1:-1;
  const fine=noise(x,y,z),grain=noise(floor(1.17*x),floor(1.12*y),floor(1.17*z));
  const l=pixels[i]/151;
  let shade=.674+.388*l,detail=10.5*fine+7.5*grain,red=0;
  if(m.kind==='nail'){
   const {origin,u,v,w,h}=m.bed,xx=x-origin[0],yy=y-origin[1],zz=z-origin[2];
   const along=d=>d[0]*xx+d[1]*yy+d[2]*zz;
   const t=along(u)/w,f=along(v)/h;
   pigmentAt(maps[side+'Nail'],(right?88:256)+t*1.48,506.6+f*1.8,a);
   const rim=clamp((abs(t)**2.74+abs(f-.065)**2.74-.61)*2.2);
   const tip=ramp(f-.06*t*t,.72,.97);
   const moon=bell(f+.73+.25*t*t,.16)*bell(t,.76);
   const gloss=bell(t+.29-.15*f,.16)*bell(f-.2,.62);
   detail=4*fine+1.8*sin(14*t)+15*gloss-31*rim+21*tip+9*moon;
   shade=(.76+.27*l)*(m.bed.key.endsWith('thumb')?1.04:.916);
   detail+=2.3*sin(18*t)*bell(t,.78);
  }else{
   const {bones,chains,beds}=frame[side];
   const wrist=ramp(y,781,822);
   const dorsal=ramp(.84*(r-215)+.54*(z-46),-14,13);
   const px=right?145+.485*(z-34):134-.486*(z-34);
   const py=492+.361*(758-y);
   pigmentAt(maps[side+'Wrist'],(right?67:277)+7*sin(.12*z+.061*x),474+6*cos(.076*y-.12*x),a);
   mix(maps[side+'Back'],px,py,.86*dorsal*(1-ramp(z,61,79)));
   const palm=1-dorsal;
   mix(maps[side+'Palm'],right?412+.42*(r-215):128-.41*(r-215),778+.75*(767-y),.39*palm*(1-ramp(z,43,71)));
   mix(maps[side+'Heel'],right?422+.54*(z-32):106-.51*(z-32),769+.65*(781-y),.27*palm);
   mix(maps[side+'Wrist'],(right?67:277)-.45*(x-s*220),476+.26*(794-y),wrist*.46);
   const u=right?69-.337*(r-219)+.336*(z-43):217+.417*(r-219)-.244*(z-43);
   mix(maps[side+'Knuckles'],u,491+.42*(757-y),.57*bell(y-759,13)*dorsal);
   let best=Infinity,near,t;
   const distances=[1e5,1e5,1e5,1e5,1e5];
   for(const bone of bones){
    const {axis,p,length}=bone,dx=x-p[0],dy=y-p[1],dz=z-p[2];
    const along=axis[0]*dx+axis[1]*dy+axis[2]*dz;
    const q=clamp(along/length)*length,d=dx*dx+dy*dy+dz*dz-q*(2*along-q);
    if(d<distances[bone.digit])distances[bone.digit]=d;
    if(d<best){near=bone;t=along;best=d}
   }
   const {digit,i:k,length}=near;
   const finger=ramp(y,765,724);
   const thumb=digit===0?ramp(best,247,90)*ramp(y,800,775):0;
   if(thumb)mix(maps[side+'Thumb'],(right?85:260)-.41*(x-s*176),492+.34*(766-y),.64*thumb);
   else mix(maps[side+'Finger'],px,493+.472*(758-y),.52*finger);
   let relief=0;
   for(const chain of chains){
    const [cx,cy,cz]=chain[0];
    relief=max(relief,bell(x-cx,16)*bell(z-cz,15)*bell(y-cy,10));
   }
   detail+=dorsal*relief*14;
   const wristBone=bell(y-784,32)*dorsal;
   const hinge=sin(.049*y+.019*z);
   const tendon=z-46-.33*(791-y)+1.05*hinge;
   const vein=bell(tendon-14,1.05)+.87*bell(tendon+7,1.42)+.67*bell(z-54+.44*(790-y),1.25);
   detail+=wristBone*(4.5*cos(.31*tendon)-14*vein);
   const pad=bell(y-761,19)*palm;
   const palmLine=y-774+.25*(z-45)+1.35*cos(.14*z);
   detail-=pad*(20*bell(palmLine,.9)+11*bell(palmLine+3,1.2)+16*bell(y-762-.45*(z-37),1.27));
   const radial=.38*cos(.27*y+sin(.4*z))+.15*sin(.23*y+1.4*x);
   const flex=bell(y-808,17);
   detail-=flex*(9*bell(y-808-.27*(z-40)+radial,.75)+6*bell(y-812-.23*(z-42)+radial,.81));
   red+=dorsal*relief*3.3;
   const cut=t+.95*sin(.48*x+.42*z)-.56*cos(.56*y+.22*x);
   const fold=t<length/2?cut:cut-length;
   const creases=bell(fold,.77)+.58*bell(fold-2.25,.62)+.35*bell(fold+1.9,.79);
   const joint=length/2>t?k:k+1;
   const crease=(joint===0?(1-.9*dorsal):1)*(joint===3?.04:1)*ramp(best,232,92);
   detail+=crease*(7*bell(fold-1.1,.92)-17*creases);
   red+=bell(fold,7)*3.8*crease;
   detail+=finger*(5-3*palm);
   detail+=4*ramp(y,726,701);
   let cavity=Infinity;
   for(let k=0;k<5;k++)if(k!==digit)cavity=min(cavity,distances[k]);
   const ambient=ramp(y,781,746)*ramp(cavity,269,66);
   detail-=29*ambient;
   detail-=6*bell(fold+6,7)*finger;
   detail-=11*bell(y-764,37)*palm;
   const gap=bell(y-745,28)*dorsal;
   let between=0;
   for(let g=1;g<4;g++){
    const pos=(chains[g][0][2]+chains[g+1][0][2])/2+(y-756)*.092;
    between=max(between,bell(z-pos,3.12));
   }
   detail-=gap*(18*between+5);
   detail-=5.2*bell(y-780,35)*palm;
   detail+=3*sin(.41*x-.29*z+.16*y)+3.3*cos(.23*z+.21*y);
   detail+=2.2*sin(1.47*x+.28*y+cos(.85*z))+.87*sin(.77*z+1.92*y);
   if(y<753)for(const bed of beds){
    const xx=x-bed.origin[0],yy=y-bed.origin[1],zz=z-bed.origin[2];
    if(abs(xx)>9||abs(yy)>10||abs(zz)>9)continue;
    const dist=d=>xx*d[0]+yy*d[1]+zz*d[2];
    const upright=ramp(dist(bed.n),-3.2,-.7);
    const t=dist(bed.u)/bed.w,f=(dist(bed.v)-.39)/bed.h;
    const radius=(abs(t)**2.74+abs(f)**2.74)**(1/2.74);
    detail+=upright*(-15*bell(radius-1.02,.131)+6*bell(radius-1.22,.123));
    red+=upright*4*bell(radius-1.22,.32);
   }
   // Short hairs run diagonally down the uncovered wrist.
   const filament=sin(.91*z+.49*r+.116*y+.56*cos(.27*r+.14*y));
   detail-=wristBone*13*ramp(filament,.94,.994)*ramp(sin(.38*y-.53*z+.52*r),-.2,.83);
   const thumbBase=bell(y-781,24)*ramp(z,51,76)*bell(r-196,20);
   detail+=thumbBase*(11*cos(.189*r+.076*y)-14*bell(r-197+.26*(y-785),1.49));
   shade*=1-.55*ramp(y,cuff(x,z)-19,cuff(x,z)+4);
  }
  for(let k=0;k<3;k++)pixels[i+k]=a[k]*shade+detail*(1-.11*k)+(k===0?red:0);
 }
}

// Use the archived portrait lighting through the shared 1460 mm ring.
// Only the visible part of the throat below it needs a new standing swatch.
export function finishPatientThroat(parts,pixels,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.patientHands??=patientHandMaps(sheets,views);
 const a=[],b=[];
 for(let i=0;i<depth.length;i++)if(depth[i]&&parts[ids[i]].kind==='body'){
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],j=4*i;
  if(y>=1488||y<1320)continue;
  const t=ramp(y,1488,1426),side=ramp(z,51,-16);
  pigmentAt(maps.throat,174-.475*x,861-.487*y,a);
  pigmentAt(maps.nape,125+.44*z,138+.146*(1460-y),b);
  const edge=1-.26*ramp(abs(x),19,61)-.14*ramp(y,1406,1366);
  const rough=ramp(y,1436,1484)*ramp(z,27,57);
  const scatter=noise(floor(x*1.12),floor(y*.72),floor(z*1.21));
  const stubble=rough*(scatter>.417?19:0);
  const grain=13*noise(x,y,z)-stubble+2.6*sin(2*x+.85*y+.5*z)+2.4*cos(1.19*x-.37*y+.63*z);
  for(let c=0;c<3;c++)pixels[j+c]+=t*((a[c]+(b[c]-a[c])*side)*edge+grain-pixels[j+c]);
 }
}
