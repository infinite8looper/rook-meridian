// Cell-local pigment islands from lookout 01. Keep each hand's own
// lighting. The rear pair supplies the edge of the palm and its heel.
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {wrist,neck} from './lookout-shirt.mjs';
export function lookoutHandMaps(sheets,views){
 const warm=(r,g,b)=>r>74&&r>g+14&&g>b+4&&r-g<65;
 const nail=(r,g,b)=>r>132&&r>g+12&&g>b+1;
 const sample=(id,poly,test=warm)=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,[poly],[],test);
 return {
  rightWrist:sample('body-1',[[141,367],[157,364],[162,376],[154,385],[139,386]]),
  leftWrist:sample('body-1',[[321,365],[337,365],[340,385],[327,384],[318,377]]),
  rightBack:sample('body-3',[[190,371],[210,365],[219,386],[216,390],[192,390]]),
  leftBack:sample('body-5',[[118,365],[139,371],[136,390],[108,390],[109,384]]),
  rightKnuckle:sample('body-2',[[143,384],[168,385],[165,394],[144,394]]),
  leftKnuckle:sample('body-6',[[186,384],[210,384],[209,393],[187,394]]),
  rightHeel:sample('rear-1',[[395,694],[420,686],[433,728],[414,748],[396,724]]),
  leftHeel:sample('rear-2',[[114,687],[141,696],[139,725],[119,743],[100,733]]),
  rightPalm:sample('rear-2',[[416,692],[437,690],[442,728],[421,751],[413,731]]),
  leftPalm:sample('rear-1',[[104,687],[128,691],[126,739],[103,754],[97,725]]),
  rightFinger:sample('body-3',[[199,395],[204,395],[201,411],[197,416],[196,412]]),
  leftFinger:sample('body-5',[[116,395],[122,395],[123,405],[129,417],[125,416],[118,409]]),
  rightThumb:sample('body-1',[[158,382],[164,382],[165,398],[160,400]]),
  leftThumb:sample('body-1',[[316,381],[321,382],[320,399],[314,398]]),
  rightNail:sample('body-1',[[161,401],[165,399],[165,404],[162,404]],nail),
  leftNail:sample('body-1',[[315,399],[320,399],[319,403],[315,404]],nail),
  throat:sample('body-1',[[224,112],[240,114],[257,112],[252,125],[241,141],[227,125]]),
  underEar:sample('body-3',[[175,101],[187,94],[205,112],[201,121],[176,109]])
 };
}
export function registerHands(skin,nails){
 const frame={};
 for(const side of ['right','left']){
  const chains=['thumb','index','middle','ring','pinky'].map(name=>skin.digits[side+'-'+name]);
  const bones=[];
  for(const [digit,chain] of chains.entries())for(let joint=0;joint<3;joint++){
   const p=chain[joint],d=chain[joint+1].map((v,k)=>v-p[k]),length=Math.hypot(...d);
   bones.push({digit,joint,p,axis:d.map(v=>v/length),length});
  }
  const beds=nails.filter(m=>m.bed.key.startsWith(side)).map(m=>m.bed);
  frame[side]={chains,bones,beds};
 }
 return frame;
}

export function finishLookoutHands(parts,pixels,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.lookoutHands??=lookoutHandMaps(sheets,views);
 const {abs,exp,sin,max,min,cos,floor}=Math;
 const clamp=t=>min(1,max(0,t));
 const ramp=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const bell=(x,w)=>exp(-((x/w)**2));
 const noise=(x,y,z)=>{const v=sin(x*49.37+y*72.65+z*36.71)*7729;return v-floor(v)-.5};
 const a=[],b=[],dists=[];
 const mix=(map,u,v,t)=>{
  const distance=pigmentAt(map,u,v,b);
  const amount=t*(1-ramp(distance,1,9));
  for(let k=0;k<3;k++)a[k]+=amount*(b[k]-a[k]);
 };
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=parts[ids[i]];
  if(m.kind!=='hand'&&m.kind!=='nail')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],j=4*i,r=abs(x),right=x>0;
  const side=right?'right':'left',s=right?1:-1,sun=pixels[j]/151;
  const grain=noise(x,y,z);
  let gain=.50+.581*sun,detail=11*grain+8*noise(floor(x),floor(y),floor(z)),flush=0;
  const coords=(d,p)=>d[0]*(x-p[0])+d[1]*(y-p[1])+d[2]*(z-p[2]);
  if(m.kind==='nail'){
   const {origin,u,v,w,h,key}=m.bed;
   const a0=coords(u,origin)/w,a1=(coords(v,origin)-.22*(1-a0*a0))/h;
   pigmentAt(maps[side+'Nail'],(right?163.6:317.3)+1.14*a0,(right?402:401)+1.34*a1,a);
   const rim=ramp(abs(a0)**2.55+abs(a1)**2.55,.53,1);
   const pale=ramp(a1-.12*a0*a0,.67,.88);
   const shine=bell(a0+.27+.06*a1,.15)*bell(a1,.61);
   detail=-16*rim+23*pale+15*shine+7*bell(a1+.68+.25*a0*a0,.13)+6*grain+2*sin(11*a0);
   gain=(.77+.27*sun)*(key.endsWith('thumb')?1.08:.84);
  }else{
   const {chains,bones,beds}=sheets.handFrame[side];
   const r0=.925*(r-229)+.375*(z-43);
   const back=ramp(r0,-10,14),palm=1-back;
   const u=right?204+.407*(z-46):124-.412*(z-46),v=388.5+.408*(793-y);
   pigmentAt(maps[side+'Wrist'],(right?149:330)+6*sin(.13*z+.04*x),374+5*sin(.067*y+.014*z),a);
   mix(maps[side+'Back'],u,v,.84*back);
   mix(maps[side+'Knuckle'],(right?156:198)+s*(z-46)*.351,v,.64*back*bell(y-794,11));
   mix(maps[side+'Heel'],(right?412:122)+s*.38*(r-224),716+.68*(816-y),.72*bell(z-20,21));
   mix(maps[side+'Palm'],(right?428:111)+s*.23*(z-46),721+.71*(817-y),.61*palm);
   let nearest=Infinity,bone,t;
   for(let k=0;k<5;k++)dists[k]=Infinity;
   for(const b of bones){
    const l=coords(b.axis,b.p),a=clamp(l/b.length)*b.length;
    const d=(x-b.p[0])**2+(y-b.p[1])**2+(z-b.p[2])**2-a*(2*l-a);
    dists[b.digit]=min(dists[b.digit],d);
    if(d<nearest){nearest=d;bone=b;t=l}
   }
   const {digit,length,joint}=bone;
   const thumb=digit===0?ramp(nearest,229,89)*ramp(y,831,810):0;
   const finger=ramp(y,800,777);
   const along=ramp(y,781,743);
   mix(maps[side+'Finger'],(right?202:119)+s*(-4*along+1.2*sin(z*.63)),396+16*along,.57*finger);
   if(thumb)mix(maps[side+'Thumb'],(right?161:318)+s*(195-r)*.32,390+.41*(795-y),.73*thumb);
   // Elevation above the centres of the four metacarpal heads. The
   // tendon highlights drift toward the wrist with each chain.
   let head=0,vein=0;
   for(let g=1;g<5;g++){
    const [cx,cy,cz]=chains[g][0],u=z-cz-(48-cz)*clamp((y-cy)/94);
    head=max(head,bell(u,8.1)*bell(y-cy-2,7)*bell(x-cx,19));
    const path=u+1.4*sin(y*.14+.2*g);
    vein+=5.7*bell(path,3.9)-6.4*bell(path+3.8,1.4);
   }
   detail+=back*(head*27+vein*bell(y-821,23));
   flush+=4.2*head;
   const crease=t<length/2?t:t-length;
   const jointNo=joint+(t<length/2?0:1);
   const mark=crease+.77*cos(.32*z+.48*r)+.49*sin(.73*z+.18*y);
   const fold=ramp(nearest,218,87)*(jointNo===0?palm:jointNo===3?0:1);
   detail+=fold*(7*bell(mark-1.2,1)-16*bell(mark,.72)-7*bell(mark+2.4,.91));
   flush+=3*fold*bell(mark,5);
   const wristFold=y-845+.11*(z-40)+.81*cos(.34*z);
   const arc=y-810-.18*(z-42)+.004*(z-45)**2+1.26*sin(.15*z);
   const pad=bell(y-808,35)*palm;
   detail-=palm*(13*bell(wristFold,.82)+7*bell(wristFold+2.9,1.1));
   detail-=pad*(20*bell(arc,1.25)+13*bell(arc+4.3,.83)+22*bell(y-819+.34*(z-39),1.28));
   let near=Infinity;
   for(let g=0;g<5;g++)if(g!==digit)near=min(near,dists[g]);
   const shadow=ramp(near,283,67)*ramp(y,818,788);
   gain*=1-.49*shadow-.093*pad;
   const rim=bell(y-774,49)*bell(z-20,16);
   detail+=rim*(6+10*sun)+7*finger*bell(y-768,57);
   detail+=bell(z-56,14)*bell(y-786,41)*(12*sun-5);
   // The little finger sits in the light at the edge of the silhouette.
   detail+=5*bell(y-764,21)*bell(z-17,9);
   detail-=palm*bell(y-811,42)*bell(r-198,9)*18;
   gain*=1-.47*ramp(y-wrist(x,z),-19,2);
   detail+=3.2*sin(.372*y+.16*r-.34*z)+2.2*cos(.21*y-.63*z)+1.8*sin(.59*x+.95*z);
   for(const bed of beds){
    if(abs(y-bed.origin[1])>10||abs(x-bed.origin[0])>11||abs(z-bed.origin[2])>11)continue;
    const q=coords(bed.u,bed.origin)/bed.w,h=(coords(bed.v,bed.origin)-.22*(1-q*q))/bed.h;
    const ratio=(abs(q)**2.53+abs(h)**2.53)**(1/2.53),front=ramp(coords(bed.n,bed.origin),-3,-1);
    detail+=front*(-21*bell(ratio-1,.16)+8*bell(ratio-1.27,.1));
    flush+=4*front*bell(ratio-1.1,.38);
   }
  }
  pixels[j]=max(0,min(255,a[0]*gain+detail+flush));
  pixels[j+1]=max(0,min(255,a[1]*gain+detail-.38*flush));
  pixels[j+2]=max(0,min(255,a[2]*gain+detail-.56*flush));
 }
}

// For dressed views use two standing swatches below the jaw. Keep
// the portrait's original sampling and geometry above the neck.
export function finishLookoutNeck(parts,pixels,ids,xyz,depth,w,h,sheets,views){
 const maps=sheets.lookoutHands??=lookoutHandMaps(sheets,views);
 const {abs,exp,min,max,sin}=Math,read=[],warm=[];
 const ramp=(x,a,b)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 const bell=(x,w)=>exp(-((x/w)**2));
 const jacket=parts.some(m=>m.layer==='jacket');
 // Use the lower edge of the enabled curl layers for the shadow.
 // A fixed height would leave a detached stripe below the nape.
 const edge=Array(171).fill(1600);
 for(const m of parts)if(m.control==='mass'||m.control==='hair'||m.control==='ends'){
  for(const [x,y,z] of m.vertices)if(y<1590&&z< -23&&abs(x)<85){
   const j=85+Math.round(x);
   if(y<edge[j])edge[j]=y;
  }
 }
 const curls=edge.map((v,i)=>{
  let sum=0,n=0;
  for(let k=max(i-7,0);k<=min(i+7,170);k++){
   const w=8-abs(k-i);
   sum+=w*edge[k];n+=w;
  }
  return sum/n;
 });
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=parts[ids[i]],y=xyz[i*3+1];
  if(m.kind!=='skin'||y>=1582||y<1370)continue;
  const x=xyz[i*3],z=xyz[i*3+2],k=4*i,d=abs(x),t=ramp(y,1535,1511);
  const front=ramp(z,0,46),rear=ramp(z,-15,-54);
  pigmentAt(maps.underEar,189+10*sin(z*.035),109+5*sin(.044*y),read);
  pigmentAt(maps.throat,240-11*sin(x*.034),121+3*sin(y*.061),warm);
  for(let j=0;j<3;j++)read[j]+=front*(warm[j]-read[j]);
  const band=neck(x,z),base=ramp(y,band+14,band-10);
  const seam=bell(d-1-.34*(y-1426),4)*front;
  const col=min(169,max(0,85+x)),q=Math.floor(col);
  const low=curls[q]+(col-q)*(curls[q+1]-curls[q]);
  const nape=rear*ramp(y,low-29,low+4)*ramp(y,1582,1562)*ramp(low,1591,1572);
  const fall=1-(jacket?.21*base:0)-.115*rear;
  const relief=6*seam-9*front*bell(y-1444,10)*bell(x,11);
  for(let j=0;j<3;j++){
   const value=pixels[k+j],tone=(value+.32*(read[j]-value))*fall+relief;
   pixels[k+j]=(value+t*(tone-value))*(1-.305*nape);
  }
 }
}
