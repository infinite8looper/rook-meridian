import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {fatherCharts,fatherFlesh} from './father-pigment.mjs';
import {cuffLine} from './father-shirt.mjs';

export const fatherHandColors={hand:'#808080',neck:'#808080',nail:'#808080'};

// Father 01. Coordinates in native cell pixels. Both hands are visible
// in every standing painting except the two profiles. The turned palms
// behind the jeans contribute the exposed skin inside the little finger.
export function fatherHandRegions(){
 return {
  rightWrist:['body-1',[[111,380],[121,376],[131,374],[134,382],[128,393],[112,392]]],
  leftWrist:['body-1',[[292,374],[311,379],[314,392],[300,394],[291,383]]],
  rightNail:['body-1',[[137,411],[141,410],[143,414],[140,415]]],
  leftNail:['body-1',[[282,409],[286,410],[285,413],[281,414]]],
  rightKnuckle:['body-2',[[138,387],[166,383],[168,396],[159,402],[138,400]]],
  leftThumb:['body-2',[[281,374],[288,373],[291,387],[287,396],[287,405],[281,405]]],
  rightBack:['body-3',[[167,382],[191,376],[200,393],[197,399],[171,398]]],
  leftHeel:['body-4',[[55,379],[64,379],[62,390],[64,398],[59,403],[54,394]]],
  rightHeel:['body-4',[[247,379],[258,380],[259,394],[255,401],[248,396]]],
  leftBack:['body-5',[[115,392],[125,375],[148,382],[145,400],[131,400],[116,397]]],
  rightThumb:['body-6',[[66,374],[73,374],[75,386],[75,406],[69,406],[68,393],[63,385]]],
  leftKnuckle:['body-6',[[212,381],[238,386],[238,397],[226,400],[211,396]]],
  leftPalm:['rear-1',[[103,732],[122,731],[124,750],[126,769],[116,776],[102,771],[100,760]]],
  rightVeins:['rear-1',[[368,735],[387,733],[408,727],[417,751],[411,759],[392,764],[376,761]]],
  rightFinger:['rear-1',[[399,777],[405,780],[400,797],[386,814],[370,825],[367,822],[385,804],[394,795]]],
  rightPad:['rear-1',[[378,781],[392,780],[388,795],[375,808],[365,812],[364,806],[376,796]]],
  rightPalm:['rear-2',[[420,732],[441,731],[444,762],[441,779],[429,775],[419,762]]],
  leftVeins:['rear-2',[[119,730],[139,736],[157,736],[156,755],[147,764],[123,765],[114,754]]],
  leftFinger:['rear-2',[[126,780],[132,780],[141,799],[158,817],[161,825],[153,824],[134,809],[129,800]]],
  leftPad:['rear-2',[[138,782],[145,781],[148,795],[162,804],[163,810],[156,810],[140,798]]],
  throat:['face-1',[[188,356],[235,363],[285,364],[335,354],[312,405],[267,477],[227,425]]],
  sideNeck:['face-3',[[205,318],[250,307],[304,356],[326,363],[306,412],[244,366]]],
  opening:['body-1',[[193,114],[211,117],[240,112],[232,131],[217,151],[201,132]]]
 };
}

export function fatherHandMaps(sheets,views){
 const output={};
 for(const [name,[cell,polygon]] of Object.entries(fatherHandRegions())){
  const source=sheets[cell.split('-')[0]];
  const xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]);
  const x=Math.min(...xs),y=Math.min(...ys);
  const [u,v]=views[cell].cell;
  const rect=[x+u,y+v,Math.max(...xs)-x,Math.max(...ys)-y];
  const mask=polygon.map(([a,b])=>[a-x,b-y]);
  const nail=name.endsWith('Nail');
  const accept=(r,g,b)=>nail?r>158&&r-g>9&&g>b:r>75&&r-g>18&&g-b>4;
  const map=pigmentIsland(source,rect,[mask],[],accept);
  const sum=[0,0,0];
  for(let i=0;i<map.distance.length;i++)if(map.distance[i]===0)
   for(let k=0;k<3;k++)sum[k]+=map.rgb[3*i+k];
  output[name]={...map,cell,polygon,rect,mean:sum.map(n=>n/map.count)};
 }
 return output;
}

export function registerFatherHands(skin,nails){
 const frames={};
 for(const side of ['right','left']){
  const bones=[],beds=[],chains=[];
  for(const [digit,name] of ['thumb','index','middle','ring','pinky'].entries()){
   const key=side+'-'+name,chain=skin.digits[key];
   const plate=nails.find(m=>m.bed.key===key);
   if(!plate)throw Error('Missing father nail '+key);
   beds.push(plate.bed);chains.push(chain);
   for(let j=0;j<3;j++){
    const p=chain[j],ray=chain[j+1].map((v,k)=>v-p[k]),length=Math.hypot(...ray);
    bones.push({p,digit,j,length,axis:ray.map(v=>v/length)});
   }
  }
  // Carry the 05 linear hem into the portable viewer in millimetres.
  const s=side==='right'?1:-1,level=cuffLine(239*s,69);
  const cuff={level,dx:(cuffLine(339*s,69)-level)/100,dz:(cuffLine(239*s,169)-level)/100};
  frames[side]={bones,beds,chains,cuff};
 }
 return frames;
}

// Return a local contact term in camera space. Use the world-space
// footprint to keep the radius of the soft edge near 3 mm on enlargements.
function fatherHandContact(i,ids,xyz,depth,w,h){
 const x=i%w,y=Math.floor(i/w),k=3*i;
 const spread=ids[i+1]===ids[i]&&depth[i+1]?
  Math.hypot(xyz[k+3]-xyz[k],xyz[k+4]-xyz[k+1],xyz[k+5]-xyz[k+2]):1;
 const r=Math.min(12,Math.max(1,Math.round(2.9/Math.max(.2,spread))));
 const mid=1/depth[i];
 let n=0;
 for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
  if(!a&&!b)continue;
  const u=x+a*r,v=y+b*r;
  if(u<0||u>=w||v<0||v>=h)continue;
  const d=depth[v*w+u];
  if(!d)continue;
  const gap=mid-1/d;
  if(gap>1.6&&gap<38)n+=Math.min(1,(gap-1.6)/4,(38-gap)/13);
 }
 return 1-.052*n;
}

function fatherThroat(sheets,maps,views,x,y,z,light,contact,a,b){
 const atlas=sheets.father??=fatherCharts(sheets,views);
 fatherFlesh(atlas,views,x,y,z,light,a,b);
 if(y>=1465)return;
 const {min,max,abs,exp,sin}=Math;
 const ease=t=>{const u=min(1,max(0,t));return u*u*(3-2*u)};
 const bell=t=>exp(-t*t);
 const t=1465-y,blend=ease(t/34),side=ease((45-z)/54);
 // Face-1 narrows from x188..335 below the chin to x267 at the V.
 // Body-1 has a shorter painted opening with its point at (217,151).
 const u=min(1,t/89),dx=abs(x);
 const front=maps.throat,throat=maps.opening;
 const cords=bell((dx-28+.24*t)/6);
 const crease=bell((y-1436+.004*x*x+.47*sin(.23*x))/2);
 const fold=bell((y-1410+.002*x*x+.86*sin(.13*x))/2.2);
 const boundary=ease((dx-31+.47*t)/18);
 const gain=(.67+.345*light)*(1-.218*boundary-.043*crease-.036*fold+.045*cords)*
  (1-.09*bell(x/10)*bell((y-1412)/11)-.21*side)*contact;
 const patch=[0,0,0];
 // The laryngeal prominence is already on the portrait. Continue at
 // face-1 row 419 below it and converge on the V opening at row 477.
 pigmentAt(front,74+5*u-x*.74,65+55*u,b);
 pigmentAt(throat,23-.315*x,17+20*u,patch);
 for(let j=0;j<3;j++)b[j]+=.21*(patch[j]-b[j]);
 pigmentAt(maps.sideNeck,60+.63*z,35+.74*t,patch);
 for(let j=0;j<3;j++){
  const tone=b[j]+side*(patch[j]-b[j]);
  a[j]+=(tone*gain-a[j])*blend*.89;
 }
}

function fatherNailLocal(bed,x,y,z){
 const {origin,u,v,n,w,h}=bed;
 const dx=x-origin[0],dy=y-origin[1],dz=z-origin[2];
 const dist=a=>a[0]*dx+a[1]*dy+a[2]*dz;
 const t=(dist(v)-.17)/h,s=dist(u)/(w*(1-.059*t));
 return {s,t,r:(Math.abs(s)**2.78+Math.abs(t)**2.78)**(1/2.78),d:dist(n)};
}

export function fatherHandFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S=0,C=1){
 if(!textured)return;
 const maps=sheets.fatherHands??=fatherHandMaps(sheets,views);
 const {abs,exp,floor,sin,cos,min,max,sqrt}=Math;
 const sat=x=>min(1,max(0,x));
 const ease=t=>sat(t)**2*(3-2*sat(t));
 const bell=x=>exp(-x*x);
 const a=[0,0,0],b=[0,0,0],closest=[0,0,0,0,0];
 const patch=(map,u,v,t)=>{
  const d=pigmentAt(map,u*map.w-.5,v*map.h-.5,b);
  const weight=t*(1-ease((d-1)/9));
  for(let j=0;j<3;j++)a[j]+=(b[j]-a[j])*weight;
 };
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  if(m.kind!=='hand'&&m.kind!=='neck'&&m.kind!=='nail')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  const side=x>0?'right':'left',ax=abs(x);
  const contact=fatherHandContact(i,ids,xyz,depth,w,h);
  const p=i*4,key=pixels[p]/128;
  const random=sin(18.43*floor(2.9*x)+79.55*floor(3.1*y)+33.17*floor(3.3*z))*8109;
  const grit=random-floor(random)-.5;
  let gain=1,detail=0,flush=0;
  if(m.kind==='neck'){
   fatherThroat(sheets,maps,views,x,y,z,key,contact,a,b);
  }else if(m.kind==='nail'){
   const {s,t,r}=fatherNailLocal(m.bed,x,y,z);
   const source=maps[side+'Nail'];
   pigmentAt(source,(.5+.35*s)*source.w,(.5+.33*t)*source.h,a);
   const tip=ease((t-.68+.075*s*s)/.21),rim=ease((r-.76)/.22);
   const moon=bell((t+.63+.21*s*s)/.135)*bell(s/.68);
   const n=m.bed.n,shine=max(0,S*n[0]+C*n[2]);
   detail=tip*27+moon*11-rim*(18-7*tip)+grit*4+2.1*sin(22*s+t)+
    (16+19*shine)*bell((s+.22+.16*t)/.21)*bell((t-.08)/.58);
   gain=(.577+.401*key)*(m.bed.key.endsWith('thumb')?1:.94)*contact;
  }else{
   const frame=sheets.fatherFingers[side],{beds,bones,chains}=frame;
   closest.fill(Infinity);
   let best=Infinity,bone,along;
   for(const b of bones){
    const dx=x-b.p[0],dy=y-b.p[1],dz=z-b.p[2];
    const t=b.axis[0]*dx+b.axis[1]*dy+b.axis[2]*dz;
    const u=min(b.length,max(0,t)),d=dx*dx+dy*dy+dz*dz-u*(2*t-u);
    closest[b.digit]=min(closest[b.digit],d);
    if(d<best){best=d;bone=b;along=t}
   }
   const {digit,j,length}=bone;
   const left=+(x<0),radial=ax+8*left,forward=z+10*left;
   const dorsal=ease((radial-229+.42*(forward-85))/23);
   const wrist=ease((y-771)/49),fingers=ease((771-y)/36);
   const heel=maps[side+'Wrist'];
   pigmentAt(heel,heel.w*(.49+.31*sin(.082*forward+.044*y)),heel.h*(.52+.29*cos(.082*radial-.064*y)),a);
   const across=(left?-1:1)*(forward-91);
   patch(maps[side+'Back'],.5+.01*across,.44+(804-y)*.012,.64*dorsal);
   patch(maps[side+'Veins'],.46+.009*across,.52+.018*(797-y),.53*dorsal*(1-fingers));
   patch(maps[side+'Knuckle'],.5+.012*across,.48+.02*(772-y),.58*bell((y-772)/16)*dorsal);
   patch(maps[side+'Palm'],.47+.006*across,.44+.008*(805-y),.35*(1-dorsal));
   patch(maps[side+'Heel'],.56-.006*across,.45+.011*(811-y),.46*(1-dorsal)*wrist);
   const thumb=ease((260-closest[0])/150)*ease((816-y)/31);
   patch(maps[side+'Thumb'],.47+.016*across,.53+.017*(782-y),.72*thumb);
   const f=.5+.28*sin(.068*forward-.01*y+.037*x);
   const fingerMap=maps[side+'Finger'];
   const alongFinger=ease((760-y)/57);
   const padX=.18+.61*(left?alongFinger:1-alongFinger);
   patch(fingerMap,padX+.23*(f-.5),.12+.72*alongFinger,.32*fingers);
   patch(maps[side+'Pad'],f,.31+.017*(775-y),.25*thumb);
   const hinge=along<length/2?j:j+1;
   const shift=along-(along<length/2?0:length)+.56*sin(.43*z+.28*y)+.37*cos(.65*x-.28*z);
   const joint=(hinge===3?0:hinge===0?.49:1)*ease((213-best)/146);
   const fold=bell(shift/.67)+.52*bell((shift-2.44)/.75)+.28*bell((shift+2.24)/.63);
   detail=joint*(6.4*bell((shift+1.28)/.65)-22*fold)+grit*12+
    3.54*sin(x*.35+.18*y)*cos(.31*z)+2.05*sin(1.3*x-.63*z+.47*y);
   flush=joint*5.3*bell(shift/4.65);
   const crease=y-779-.21*(forward-85)+1.42*sin(z*.11);
   detail-=(1-dorsal)*bell((radial-226)/24)*(24*bell(crease/1.3)+
    11*bell((crease+4)/.82)+18*bell((y-790+.38*(forward-73))/1.58));
   const valley=forward-93+.21*(y-796)+1.55*sin(y*.13);
   const vein=bell((valley-11)/1.4)+.74*bell((valley+12)/1.27)+.6*bell((valley-1-.33*(y-790))/1.4);
   const creaseRise=bell((valley-9)/1.28)+.69*bell((valley+14)/1.52);
   detail+=dorsal*bell((y-796)/25)*(7.1*cos(.28*valley)-13*vein+9.4*creaseRise);
   let knuckle=0;
   for(const chain of chains){
    const [u,v,w]=chain[0];
    knuckle=max(knuckle,bell((x-u)/16)*bell((y-v)/8)*bell((z-w)/8));
   }
   detail+=knuckle*20*dorsal;
   flush+=4*knuckle;
   if(y<779){
    const bed=beds[digit];
    const {s,t,r,d}=fatherNailLocal(bed,x,y,z);
    if(abs(t)<1.6&&abs(s)<1.6&&d>-4){
     const pad=ease((d+4)/2);
     detail+=pad*(7*bell((r-1.19)/.093)-23*bell((r-1.01)/.113));
     flush+=pad*6*bell((r-1.15)/.23);
    }
   }
   let neighbor=Infinity;
   for(let q=0;q<5;q++)if(q!==digit)neighbor=min(neighbor,closest[q]);
   const gap=ease((19-sqrt(neighbor))/8.5)*ease((787-y)/25);
   const {level,dx,dz}=frame.cuff;
   const cuff=ease((y-(level+dx*(ax-239)+dz*(z-69))+26)/23);
   gain=(.47+.598*key)*contact*(1-.46*gap)*(1-.61*cuff);
  }
  for(let j=0;j<3;j++)pixels[p+j]=(a[j]+detail*(1-.09*j)+(j?0:flush))*gain;
 }
}

export const fatherHandHelpers=[fatherHandRegions,fatherHandMaps,fatherHandContact,fatherThroat,fatherNailLocal];
