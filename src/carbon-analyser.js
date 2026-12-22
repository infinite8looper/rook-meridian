'use strict';
// Ena's phase comparator. Mode 30 is printed or phosphor-lit material,
// mode 42 is the same scuffed metal stock as the salvage reader.
// Local receiver baselines, in metres. These are the times in ns of
// the same edge in the gate's radio signal, not sound through vacuum.
// The reference pulse travels out from the dish, revealing clock skew.
const carbonStations=[
 {xyz:[-1550,-215,1470],arrival:23511,skew:192},
 {xyz:[1690,212,1820],arrival:12834,skew:-251},
 {xyz:[260,110,5070],arrival:14226,skew:312}
];
function carbonBearing(stations){
 // A plane wave parallel to the local chart gives two independent
 // differences across the triangle. A common clock offset cancels.
 if(stations.length!==3)return null;
 const [a,b,c]=stations;
 const baseline=s=>[s.xyz[0]-a.xyz[0],s.xyz[2]-a.xyz[2],a.arrival-s.arrival];
 const [x,z,t]=baseline(b),[u,w,v]=baseline(c),det=x*w-u*z;
 if(!det)return null;
 return Math.round(Math.atan2((t*w-v*z)/det,(x*v-u*t)/det)*180/Math.PI+360)%360;
}
const carbonSignal={note:'B3',frequency:246.94,bearing:carbonBearing(carbonStations)};
function carbonReading(t,index){
 const loaded=index===1||index===2,play=index===2;
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 const scan=loaded?play?1:ease((t-.04)/.68):0;
 const lock=loaded?play?1:ease((t-.38)/.52):0;
 const fix=loaded&&(play||t>=1.17);
 return {loaded,scan,lock,fix,play,down:play?ease(t/.23):0,sent:play&&t>=.72};
}

const carbonChannels=[-2.28,-.19,1.9];
const carbonFace=(x,y,d)=>[x,2.49+.94*y+.341174*d,-.38+.341174*y-.94*d];
const carbonPivot=[4.34,.189];
let carbonSheet;
function carbonAnalyserTexture(){
 if(carbonSheet)return carbonSheet;
 const sheet=document.createElement('canvas');sheet.width=sheet.height=2048;
 const g=sheet.getContext('2d'),rnd=seeded('Scholar / 4287'),tau=2*Math.PI;
 const ink='#231a14',cyan='#90ffef',gold='#f4c678',ivory='#edd8b7',mono='"Courier New",monospace';
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 function type(word,x,y,h,w,c,font=mono){
  g.font='bold '+h+'px '+font;g.fillStyle=c;g.textAlign='center';g.fillText(word,x,y,w);
 }
 function line(x,y,u,v,w,c){
  g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 }
 function pool(x,y,w,d,c){
  g.save();g.translate(x,y);g.scale(w,d);
  const a=g.createRadialGradient(0,0,0,0,0,1);
  a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');fill(-1,-1,2,2,a);g.restore();
 }
 // A single idle graticule. The writing is on separately addressable
 // phosphor strips. The spectra are real, separately timed vector traces.
 fill(0,0,2048,2048,'#15171a');fill(0,0,1510,550,'#061313');
 pool(750,269,719,298,'#1472756b');
 pool(1445,332,42,193,'#97ccdd49');pool(59,169,31,121,'#ffb76a48');
 for(let j=0;j<=13;j++)line(128+96*j,46,128+96*j,508,2,'#27867d99');
 for(let j=0;j<9;j++)line(92,61+j*53,1418,61+j*53,1.7,'#54a4946d');
 for(let i=0;i<2400;i++)fill(1468*rnd()+23,rnd()*523,rnd()*6,1.5,'#6bb9a12e');
 for(let j=0;j<3;j++){
  line(98,192+j*120,1412,192+j*120,3.4,'#66daba90');
  for(let i=0;i<46;i++)fill(116+i*28,189+j*120,1.44,8,'#78ddca7f');
 }
 for(let j=0;j<532;j+=4)fill(0,j,1508,1.2,'#01070b52');
 // Windows and the lamp caught by the curved bezel.
 for(let i=0;i<4;i++){
  line(1400+i*7,88,1413+i*7,136,5,'#96c4df72');
  line(1419+i*6,154,1427+i*6,193,5,'#96c4df72');
 }
 line(52,164,76,104,4,'#ffdb89c4');
 line(87,61,209,46,3.4,'#baa2728d');line(1270,32,1384,50,4,'#a4dce879');
 const bearing=String(carbonSignal.bearing).padStart(3,'0')+'°';
 function phosphor(word,x,w,tint,y=555){
  fill(x,y,w,91,'#071b1c');g.shadowColor=tint;g.shadowBlur=7;
  type(word,x+w*.5,y+62,55,w-25,tint);g.shadowBlur=0;
  for(let j=0;j<91;j+=5)fill(x,y+j,w,1.31,'#03171540');
 }
 phosphor('PLATE '+carbonSignal.note,8,355,cyan);
 phosphor(carbonSignal.frequency.toFixed(2)+' Hz',374,395,gold);
 phosphor('BEARING '+bearing,778,474,cyan);
 phosphor(DisplayNames.text('Kusari').toUpperCase(),779,474,cyan,656);
 phosphor('PLAYBACK',8,355,cyan,656);
 phosphor('COPY SENT',374,395,gold,656);
 // The brass ring is fixed. Its pointer moves clockwise from zero.
 fill(1518,0,530,530,'#b7966d');pool(1775,244,313,316,'#f9d5a4ff');
 for(let j=0;j<180;j++){
  const t=tau*j/180,dx=Math.sin(t),dy=-Math.cos(t);
  const long=j%15===0,r=long?216:j%5===0?226:235;
  line(1783+dx*r,265+dy*r,1783+dx*248,265+dy*248,long?4:2,ink);
  if(long)type(String(2*j).padStart(3,'0'),1783+dx*191,276+dy*191,31,64,ink);
 }
 fill(1520,541,528,323,'#b18252');pool(1786,680,267,183,'#f4deafff');
 for(let i=0;i<=50;i++){
  const a=(i/50-.5)*1.619,dx=Math.sin(a),dy=-Math.cos(a);
  const point=d=>[1784+dx*d,864+dy*d];
  line(...point(219),...point(i%5?234:249),i%5?2:4,i>42?'#b43517':ink);
  if(i%5===0)line(...point(199),...point(217),2,ink);
  if(i%10===0){
   const [x,y]=point(273);
   type(String(i*2),x,y+9,27,49,ink);
  }
 }
 for(let i=0;i<6100;i++)fill(1522+521*rnd(),858*rnd(),.7+2*rnd(),.8+rnd(),'#6c411d37');
 for(const [i,word] of ['SPECTRUM','NARROW','WIDE','HOLD','SAMPLE'].entries()){
  const y=760+i*81;
  fill(0,y,301,74,ivory);type(word,150,y+52,45,278,ink);
 }
 fill(316,763,661,181,'#211f1d');
 type('CARBON COPY',646,843,76,622,gold);type('SPECTRUM ANALYSER',646,916,53,604,gold);
 for(const [i,word] of ['Nº 4287','U.M.L.','G-316'].entries())type(word,1128,816+i*53,47,245,ivory);
 // Lab book, frequency calibration ruling and pencil ticks.
 fill(1290,913,742,578,'#dac5aa');
 for(let i=0;i<14;i++)line(1319,970+i*38,1997,970+i*38,1,'#734b39b2');
 for(const x of [1420,1624,1744,1871])line(x,932,x,1468,2,'#773b2bbf');
 for(let i=0;i<43;i++){
  const x=1345+(i%5)*131,y=987+Math.floor(i/5)*38;
  for(let j=0;j<7;j++)line(x+j*11,y+10*rnd(),x+11+j*11,y-14*rnd(),2,'#353038b7');
 }
 fill(0,1510,2048,538,'#352120');
 pool(456,1731,534,266,'#ffbf60ab');pool(1657,1748,617,272,'#6c8a944b');
 for(let i=0;i<23300;i++)fill(2048*rnd(),1517+529*rnd(),1+rnd()**6*123,1.5*rnd()+.6,i%3?'#c58c513a':'#120b0c76');
 for(let i=0;i<8;i++)fill(539+i*9,1670+i*5,969-18*i,231-9*i,'#05060431');
 return carbonSheet=sheet;
}

function buildCarbonAnalyser(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}){
 const m=mesh(),rnd=grow(24694),tau=Math.PI*2,sides=[-1,1];
 const ink='#110f13',rubber='#272329',iron='#4a4441',nickel='#bdb4a2',silver='#d5cdc2',
  ivory='#ead7af',bronze='#805030',brass='#be8241',gold='#efbf71',copper='#a85629',
  paint='#eb5f1c',amber='#ffae3c',aqua='#69ebd2',red='#e84221';
 const flat=(x,z,h)=>[x,h,z],front=(x,y,h)=>[x,y,-h];
 const block=(x,y,z,w,h,d,c)=>box(m,[x,y,z],[w,h,d],c);
 const rod=(a,b,r,c,n=10,e=0,R=r)=>tube(m,a,b,r,R,c,n,e);
 const disk=(p,x,y,h,r,d,c,n=24,e=0,R=r)=>rod(p(x,y,h),p(x,y,h+d),r,c,n,e,R);
 const poly=(p,x,y,h,w,d,k)=>[[-w/2+k,-d/2],[-w/2,-d/2+k],[-w/2,d/2-k],[-w/2+k,d/2],
  [w/2-k,d/2],[w/2,d/2-k],[w/2,-d/2+k],[w/2-k,-d/2]].map(([a,b])=>p(x+a,y+b,h));
 function slab(p,x,y,h,w,d,b,k,c,l=0){
  const left=poly(p,x,y,h,w,d,k),right=poly(p,x,y,h+b,w-l*2,d-l*2,k),mid=p(x,y,h+b/2);
  join(m,left,right,c);cap(m,left,c,0,mid);cap(m,right,c,0,mid);
 }
 function screw(p,x,y,h,r=.037){
  disk(p,x,y,h,r,.19*r,ink,10);
  disk(p,x,y,h+.18*r,.79*r,.233*r,nickel,8);
  const a=rnd()*tau,u=.57*r*Math.cos(a),v=.57*r*Math.sin(a);
  rod(p(x-u,y-v,h+.415*r),p(x+u,y+v,h+.415*r),.12*r,iron,5);
 }
 function edge(p,x,y,h,w,d,k,b,c){
  const a=poly(p,x,y,h,w,d,k),z=poly(p,x,y,h,w-b*2,d-b*2,k*.72);
  for(let j=0;j<8;j++){
   const q=(j+1)%8;
   quad(m,a[j],a[q],z[q],z[j],c,0,p(x,y,h-.15));
  }
 }
 function path(points,r,c,n=8){
  for(let j=1;j<points.length;j++)rod(points[j-1],points[j],r,c,n);
 }
 function mapped(nx,ny,p,x,y,w,d){
  m.surfaceAtlas='paper/carbon-analyser';m.uv??=[];
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const a=i/nx,b=(i+1)/nx,c=j/ny,e=(j+1)/ny;
   const uv=[[a,c],[a,e],[b,e],[b,c]];
   quad(m,...uv.map(pt=>p(...pt)),ivory);
   for(const k of [0,1,2,0,2,3]){
    const [u,v]=uv[k];
    m.uv.push((x+w*u)/2048,(y+d*(1-v))/2048);
   }
  }
 }

 const p=carbonFace;
 const centre=-.19,sy=.924,glass=(x,y)=>.18+.042*(1-((x-centre)/2.983)**2)*(1-((y-sy)/1.002)**2);
 function word(a,b,w,h,x,y,u,v,d=.005){
  mapped(7,2,(i,j)=>{
   const X=a+(i-.5)*w,Y=b+(j-.5)*h;
   return p(X,Y,glass(X,Y)+d);
  },x+1,y+1,u-2,v-2);
 }
 if(part==='scope'){
  mapped(44,20,(u,v)=>{
   const k=Math.max(0,(Math.abs(2*v-1)-.63)/.37);
   const x=centre+(u-.5)*5.874*(1-.096*k*k),y=sy+(v-.5)*1.957;
   return p(x,y,glass(x,y));
  },5,4,1500,540);
 }else if(part==='note')word(-2.236,1.628,1.195,.288,8,555,355,91);
 else if(part==='hertz')word(centre,1.628,1.29,.288,374,555,395,91);
 else if(part==='bearing')word(1.676,1.628,1.643,.288,778,555,474,91);
 else if(part==='destination')word(1.503,.127,1.534,.247,779,656,474,91);
 else if(part==='play')word(centre,1.628,1.276,.288,8,656,355,91);
 else if(part==='sent')word(centre,1.628,1.276,.288,374,656,395,91);
 else if(part.startsWith('trace')||part==='peak'){
  // Each sample has different sidebands. Time-align the plate impulse
  // by translating the traces across the face, never scaling amplitude.
  const main=part==='peak',channel=main?0:Number(part.at(-1)),steps=main?76:440;
  const section=i=>{
   const f=i/steps-.5,x=f*(main?.307:4.786);
   const ripple=Math.pow(rnd(),3)*.068+.007*Math.sin(19*x+channel);
   const pulse=a=>Math.exp(-21*Math.abs(a));
   const left=[-1.297,-1.383,-1.779][channel],right=[1.69,1.221,.832][channel];
   const y=main?.254*pulse(x):ripple+.168*pulse(x-left)+.165*pulse(x-right)+.071*pulse(x+.581);
   // Widen the stroke when the trace climbs steeply. Otherwise the
   // nearly vertical slopes of the plate line disappear at phone size.
   const w=main?.013+.093*pulse(x):.011;
   return [[x,y-w,0],[x,Math.min(.254,y+w),0]];
  };
  let prev=section(0);
  for(let i=1;i<=steps;i++){
   const row=section(i);
   quad(m,prev[0],prev[1],row[1],row[0],main?'#ff9f42':'#9ef7ea',.38,[0,0,.24]);
   prev=row;
  }
 }else if(part==='head'){
  rod([0,-.021,0],[0,1.164,0],.007,'#79c2af',5,.31);
  tri(m,[-.054,1.213,0],[.054,1.213,0],[0,1.132,0],gold,.55);
 }else if(part==='panel'){
  // One thick folded chassis. The inclined front carries the controls
  // and the clipped side returns continue all the way to the bench.
  const profile=[[-1.309,.15],[-1.225,.34],[.401,4.652],[.564,4.772],[2.281,4.772],[2.48,4.599],[2.48,.154]];
  const side=x=>profile.map(([z,y])=>[x,y,z]);
  const left=side(-5.13),right=side(5.13);
  join(m,left,right,ivory);cap(m,left,iron,0,[0,2,0]);cap(m,right,iron,0,[0,2,0]);
  slab(flat,0,.59,.038,10.597,4.071,.149,.202,rubber);
  slab(flat,0,.59,.168,10.621,4.089,.088,.196,brass,.035);
  slab(p,0,0,-.215,10.567,4.454,.262,.228,ivory,.052);
  edge(p,0,0,.049,10.417,4.31,.193,.029,bronze);
  slab(front,0,.391,1.084,10.522,.526,.292,.108,ivory,.034);
  for(const x of [-3.31,0,3.31]){
   slab(flat,x,1.35,4.77,2.434,1.383,.05,.064,iron);
   for(let i=0;i<6;i++)slab(flat,x,.948+i*.161,4.818,1.834,.1,.015,.034,ink);
   for(const s of sides)for(const k of sides)screw(flat,x+s*1.079,1.35+k*.512,4.818,.06);
  }
  slab(p,centre,sy,.037,6.389,2.383,.093,.297,iron,.018);
  slab(p,centre,sy,.129,6.096,2.154,.028,.327,bronze);
  slab(p,centre,sy,.152,6.04,2.103,.015,.286,ink);
  edge(p,centre,sy,.169,6.015,2.071,.296,.036,nickel);
  for(const s of sides)for(const k of sides)screw(p,centre+s*2.995,sy+k*.98,.127,.081);
  // Deep black wells sit behind sprung contacts even before recovery.
  for(const x of carbonChannels){
   slab(p,x,-1.162,.043,2.039,1.738,.072,.129,iron,.015);
   edge(p,x,-1.162,.116,1.984,1.658,.106,.024,brass);
   slab(p,x,-1.046,.114,1.858,1.167,.053,.089,ink);
   for(const s of sides){
    const side=x+.822*s;
    slab(p,side,-1.031,.14,.13,1.084,.388,.047,bronze);
    rod(p(side,-1.04,.612),p(side-.172*s,-1.04,.612),.159,gold,16);
    slab(p,side,-1.514,.169,.119,.242,.391,.021,brass,.013);
    for(const k of sides)screw(p,x+.867*s,-1.16+k*.719,.116,.045);
   }
   disk(p,x,-1.754,.111,.167,.072,bronze);
   disk(p,x,-1.754,.181,.137,.035,gold);
   disk(p,x,-1.754,.214,.111,.018,'#69301a');
  }
  // Ivory selector bank and return grille at the left.
  slab(p,-4.235,.008,.046,1.396,4.078,.089,.141,iron,.021);
  edge(p,-4.235,.008,.137,1.339,4.008,.102,.023,brass);
  for(let i=0;i<6;i++){
   slab(p,-4.235,1.616-i*.181,.133,1.02,.111,.022,.047,bronze);
   slab(p,-4.235,1.616-i*.181,.153,.994,.086,.019,.032,ink);
  }
  for(const s of sides)for(const k of [-1.89,.078,1.878])screw(p,-4.235+.532*s,k,.135,.06);
  for(let i=0;i<5;i++){
   const y=-.367-.316*i;
   slab(p,-4.119,y,.132,.873,.262,.091,.046,ink);
   slab(p,-4.119,y,.219,.809,.24,.068,.035,ivory,.021);
   disk(p,-4.698,y,.134,.085,.072,brass,14);
   disk(p,-4.698,y,.204,.059,.023,rubber,12);
  }
  // The right column seats an output meter, copying head and azimuth wheel.
  slab(p,4.008,.007,.037,2.056,4.167,.095,.137,iron);
  for(const [y,h] of [[1.407,1.232],[-1.068,1.885]]){
   slab(p,4.008,y,.129,1.939,h,.063,.114,rubber);
   edge(p,4.008,y,.193,1.881,h-.058,.094,.02,brass);
   for(const s of sides)for(const k of sides)screw(p,4.008+s*.814,y+k*(h/2-.135),.194,.048);
  }
  disk(p,4.008,-1.068,.193,.894,.045,brass,64);
  disk(p,4.008,-1.068,.237,.871,.052,ink,64);
  disk(p,4.008,1.006,.192,.115,.178,bronze);
  disk(p,4.008,1.006,.367,.067,.029,gold,12);
  const [px,py]=carbonPivot;
  const pickup=px-1.02*Math.cos(.066);
  disk(p,pickup,py-1.02*Math.sin(.066),.131,.201,.259,bronze);
  disk(p,pickup,py-1.02*Math.sin(.066),.389,.192,.066,brass);
  for(const [z,r,h,c] of [[.133,.257,.070,rubber],[.201,.217,.066,brass],[.264,.159,.077,gold],[.337,.081,.371,bronze]])
   disk(p,px,py,z,r,h,c);
  for(const s of sides){
   slab(front,s*2.066,.4,1.369,.971,.526,.142,.071,bronze);
   for(const k of sides)screw(front,s*2.066+.32*k,.39,1.512,.086);
  }
  const handle=[[-2.066,.415,-1.384],[-2.066,.414,-1.755]];
  for(let i=1;i<=9;i++){
   const a=i*Math.PI/18;handle.push([-1.852-.214*Math.cos(a),.414,-1.755-.214*Math.sin(a)]);
  }
  const turn=handle.slice().reverse().map(([x,y,z])=>[-x,y,z]);
  path([...handle,...turn],.128,brass,18);
  slab(front,-3.886,.39,1.37,2.09,.474,.074,.05,brass);
  for(const s of sides)for(const k of sides)screw(front,-3.886+s*.92,.39+.163*k,1.443,.026);
  m.canvasDepth=true;
 }else if(part==='labels'){
  for(let i=0;i<5;i++)mapped(1,1,(u,v)=>p(-4.119+(u-.5)*.749,-.367-.316*i+(v-.5)*.185,.29),
   5,764+i*81,290,66);
  mapped(1,1,(u,v)=>p(-4.235+(u-.5)*.819,.407+(v-.5)*.476,.14),985,756,283,180);
  mapped(1,1,(u,v)=>front(-3.886+(u-.5)*1.782,.39+(v-.5)*.391,1.447),321,771,642,165);
  mapped(9,5,(u,v)=>p(4.008+(u-.5)*1.556,1.455+(v-.5)*.771+.113*(1-(u-.5)**2*4),.199),1528,546,512,311);
  // Polar coordinates keep all twelve real degree markings legible
  // on a round face. Numerical zero is at the twelve o'clock detent.
  for(let j=0;j<96;j++){
   const point=(angle,r)=>[Math.sin(angle)*r,Math.cos(angle)*r];
   const a=j*tau/96,b=(j+1)*tau/96;
   const uv=[point(a,.3),point(a,.849),point(b,.849),point(b,.3)];
   quad(m,...uv.map(([x,y])=>p(4.008+x,-1.068+y,.294)),ivory);
   for(const i of [0,1,2,0,2,3])m.uv.push((1783+304*uv[i][0])/2048,(265-304*uv[i][1])/2048);
  }
 }else if(part==='wheel'){
  for(const [h,r,d,c] of [[0,.441,.077,bronze],[.075,.417,.187,brass],[.262,.398,.021,gold],[.283,.371,.055,iron]])
   disk(front,0,0,h,r,d,c,48);
  for(let j=0;j<48;j++){
   const a=j*tau/48,x=Math.sin(a)*.418,y=Math.cos(a)*.418;
   rod(front(x,y,.095),front(x,y,.249),.012,rubber,5);
  }
  slab(front,0,.437,.064,.081,.301,.053,.016,gold);
  tri(m,front(-.065,.565,.118),front(0,.702,.118),front(.065,.565,.118),paint);
  rod(front(0,.236,.335),front(0,.35,.335),.019,ivory,6);
 }else if(part==='needle'){
  rod([0,0,0],[0,.634,0],.017,ink,8,0,.009);
  rod([0,.571,0],[0,.766,0],.012,red,8,.39);
 }else if(part==='arm'){
  const row=[[-1.086,0,.026],[-.819,0,0],[-.687,.023,0],[-.443,.076,0],[0,0,0],[.398,0,0]];
  path(row,.057,brass,16);
  rod([.27,0,0],[.502,0,0],.147,bronze,24);
  for(let i=0;i<7;i++)rod([.315+i*.026,0,0],[.328+i*.026,0,0],.151,gold,20);
  disk(front,0,0,-.115,.124,.211,bronze);disk(front,0,0,.095,.083,.044,gold);
  disk(front,-1.02,0,-.215,.077,.069,iron);
  disk(front,-1.02,0,-.149,.172,.211,brass);
  disk(front,-1.02,0,.057,.138,.017,bronze);
  disk(front,-1.02,0,.07,.079,.025,gold);
  for(let i=0;i<12;i++){
   const a=i*tau/12,x=-1.02+.172*Math.cos(a),y=.172*Math.sin(a);
   rod([x,y,-.103],[x,y,.022],.0098,ink,5);
  }
  m.canvasDepth=true;
 }else if(part==='core'){
  const roll=(a,b,r,c,n=36,R=r)=>rod([a,0,0],[b,0,0],r,c,n,0,R);
  roll(-.771,.771,.273,rubber);
  roll(-.597,.597,.368,copper,48);
  for(const s of sides){
   for(let j=0;j<4;j++){
    const x=.617+j*.045;
    roll(s*x,s*(x+.032),.333,ink);roll(s*(x+.015),s*(x+.028),.35,rubber);
   }
   roll(s*.461,s*.607,.392,iron);roll(s*.468,s*.59,.443,nickel);
   roll(s*.476,s*.488,.447,silver);roll(s*.568,s*.579,.447,silver);
   for(let j=0;j<7;j++){
    const a=tau*j/7,u=Math.sin(a),v=Math.cos(a);
    rod([s*.527,u*.44,v*.44],[s*.527,u*.469,v*.469],.036,iron,8);
    rod([s*.527,u*.467,v*.467],[s*.527,u*.479,v*.479],.028,brass,6);
   }
  }
  // Paint in the drum frame so that the diagonal goes around the
  // cylinder with the pickup, with no screen-aligned band or seam.
  for(let j=0;j<72;j++){
   const row=a=>{
    const u=Math.sin(a),v=-Math.cos(a),k=.122*u;
    return [-.236,k-.062,k+.062,.236].map(x=>[x,.372*u,.372*v]);
   };
   const a=row(j*tau/72),b=row((j+1)*tau/72);
   for(let i=0;i<3;i++)quad(m,a[i],b[i],b[i+1],a[i+1],i===1?paint:ivory,0,[0,0,0]);
  }
  m.canvasDepth=true;
 }else if(part==='bulb'){
  disk(front,0,0,0,.104,.038,amber,18,.94,.068);
  disk(front,0,0,.037,.066,.02,'#fff39c',16,1,.029);
 }else if(part==='desk'){
  mapped(1,1,(u,v)=>flat(24*u-12,12*v-6,0),8,1518,2032,516);
 }else if(part==='book'){
  mapped(10,8,(u,v)=>[6.44+1.94*u-.34*v,.221+.056*u*u,-1.82+.275*u+2.54*v],1304,929,711,546);
 }else if(part==='lab'){
  slab(flat,7.23,-.46,.005,2.54,3.18,.121,.116,bronze);
  for(let i=0;i<6;i++)slab(flat,7.23,-.46,.128+i*.015,2.328-.012*i,3.056,.014,.059,shade(ivory,.68+i*.041));
  rod([6.114,.141,-1.968],[6.114,.141,1.143],.11,copper,12);
  const x=-6.277;
  for(const [y,r,h,c] of [[0,.747,.156,bronze],[.155,.716,.079,brass],[.23,.621,.047,gold],[.275,.24,.096,bronze],[.364,.136,1.852,brass]])
   disk(flat,x,1.209,y,r,h,c,28);
  path([[x,2.22,1.209],[-6.656,4.69,.836],[-5.441,5.771,-.338]],.117,brass,16);
  const light=h=>[-5.441+.358*h,5.771-.847*h,-.338-.391*h];
  for(const [a,b,r,R,c,e] of [[-.109,.213,.164,.192,brass,0],[.212,.393,.269,.612,bronze,0],[.39,.741,.613,1.038,iron,0],
   [.74,.831,1.039,1.09,brass,0],[.829,.841,1.042,1.043,'#edac4c',.87],[.839,.971,.359,.174,'#fff8cd',1]])
   rod(light(a),light(b),r,c,40,e,R);
  block(0,2.792,5.278,25,10,.41,'#161416');
  for(let j=-1;j<=2;j++)block(0,1.437+j*2.44,4.531,25,.181,1.364,bronze);
  for(let j=0;j<71;j++){
   const x=-11+j*.323,y=1.53+.073*rnd(),h=1.135+1.139*rnd();
   block(x,y+h/2,4.32,.29,h,.574,shade(j%3?iron:bronze,.326+.46*rnd()));
   for(const k of [.146,.229,.88])block(x,y+h*k,4.031,.285,.021,.016,brass);
   const r=.079+.043*rnd(),base=3.967;
   disk(flat,x,4.315,base,r,h*.387,j%3?rubber:bronze);
   disk(flat,x,4.315,base+h*.386,r,.115,brass,12,0,r*.472);
   disk(flat,x,4.315,base+h*.386+.104,r*.464,.251,nickel);
  }
 }else throw Error('Unknown carbon analyser part '+part);
 return m;
}


function drawCarbonAnalyser(r,t,index){
 const p=carbonFace,state=carbonReading(t,index),origin=[0,0,0];
 function put(part,depth,mode=42,pos=origin,basis=V.basis(),scale=1,reveal=null){
  r.mesh('carbon-analyser-'+part,()=>Landmarks.carbonAnalyser(part),pos,scale,basis,mode,'#ffffff',null,null,reveal,[0,2,-depth]);
 }
 // The whole front inclines with the glass, including both meter axes.
 const turn=a=>{
  const s=Math.sin(a),c=Math.cos(a);
  return [[c,-.94*s,-.341174*s],[s,.94*c,.341174*c],[0,-.341174,.94]];
 };
 put('desk',-4,30);put('lab',-3);put('book',-2,30);
 put('panel',0);put('labels',.17,30);put('scope',.2,30);
 const needle=state.loaded?.2+.55*state.lock+.047*Math.sin(t*11)+.034*Math.sin(t*17):.021;
 put('needle',.24,42,p(4.008,1.006,.335),turn((needle-.5)*1.619));
 put('wheel',.324,42,p(4.008,-1.068,.293),turn((state.loaded?state.lock:0)*carbonSignal.bearing*Math.PI/180));
 put('arm',.937,42,p(...carbonPivot,.67+.104*(1-state.down)),turn(.146-.212*state.down));
 const key=state.play?4:state.fix?3:0;
 put('bulb',.62,42,p(-4.698,-.367-.316*key,.224),turn(0),.58);
 if(state.loaded){
  for(const [i,x] of carbonChannels.entries()){
   const angle=(state.play?Math.max(0,t-.23)*2.97:0)+.13*(i-1);
   const c=Math.cos(angle),s=Math.sin(angle);
   put('core',.755,42,p(x,-1.04,.612),[[1,0,0],[0,c,s],[0,-s,c]]);
   if(state.play||t>=i*.111){
    const at=p(x,-1.754,.232);put('bulb',.934,42,at,turn(0));r.glow(at,'#ffa128',.316+.026*Math.sin(t*5.8+i));
   }
   if(state.scan<=0)continue;
   const y=1.228-i*.439,axis=-.19+(i-1)*.14*(1-state.lock);
   const reveal=state.scan<1?{axis:[-1,0,0],origin:[axis+4.786*(state.scan-.5),0,0],scale:.32}:null;
   put('trace'+i,.341,30,p(axis,y,.229),turn(0),1,reveal);
   if(state.lock>0){
    const gain=.89+.083*Math.cos(t*6.54)+.026*Math.sin(t*13.51+i);
    put('peak',.36,30,p(axis,y,.24),turn(0),[1,state.lock*gain,1]);
    r.glow(p(axis,y+.14,.241),'#ff972c',state.lock*.23);
   }
   if(state.scan<1)r.glow(p(axis+4.786*(state.scan-.5),y,.235),'#73ffe8',.122);
  }
  if(state.lock===1){
   put('note',.276,30);
   put(state.play?(state.sent?'sent':'play'):'hertz',.276,30);
  }
  if(state.fix){put('bearing',.276,30);put('destination',.276,30)}
  if(state.play&&t>.23){
   const x=-2.589+4.78*((t-.23)%1.936)/1.936;
   put('head',.372,30,p(x,.331,.256),turn(0));
  }
 }
 r.glow([-5.068,4.989,-.725],'#ffc577',.594+.007*Math.sin(t*3));
}
