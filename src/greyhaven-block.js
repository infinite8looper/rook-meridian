/* Half Fare / Greyhaven. All lengths in metres. The same pipework and
   pilasters stay in place through the cut from the street to the meter. */
const greyhavenSheet='paper/greyhaven-block',greyhavenLampPosts=[-22.2,-1.9,19.8,42.3];
const greyhavenTiles={
 brick:[0,0,1152,1152],steel:[0,1152,1152,512],snow:[0,1664,1152,192],street:[0,1856,1152,192],
 number:[1152,1152,512,512],dial:[1664,1152,384,384],plate:[1152,1672,896,216],
 hazard:[1152,1888,896,160]
};
let greyhavenPaint;
function greyhavenBlockTexture(){
 if(greyhavenPaint)return greyhavenPaint;
 const c=document.createElement('canvas');c.width=c.height=2048;
 const g=c.getContext('2d'),rnd=seeded('Half Fare / district circuit');
 const rect=(color,...v)=>{g.fillStyle=color;g.fillRect(...v)};
 const spot=(x,y,r,a,b)=>{
  const fog=g.createRadialGradient(x,y,0,x,y,r);
  fog.addColorStop(0,a);fog.addColorStop(1,b);rect(fog,x-r,y-r,r*2,r*2);
 };
 // English bond, wet marks below the sill line, darker pointing where snow melts.
 rect('#696061',0,0,2048,2048);
 for(let row=0;row<96;row++){
  const dx=row%2?14:28;
  for(let x=row%2?-7:0;x<1152;x+=dx){
   const y=row*12,brick=45+rnd()*82;
   rect('#1f2429',x,y,dx-1,11);
   rect('rgb('+brick+','+(brick*.58+7*rnd())+','+(brick*.51+9*rnd())+')',x,y+1,dx-2,9);
   rect('#f2ac8055',x,y+1,dx-2,1);
  }
 }
 for(let i=0;i<155;i++)spot(rnd()*1152,rnd()*1152,10+220*rnd(),'#110f1f45','#1c121200');
 for(let i=0;i<615;i++)rect('#100e1820',rnd()*1152,rnd()*1152,rnd()*6,8+rnd()*80);
 rect('#797575',0,1152,1152,512);
 for(let i=0;i<780;i++){
  const rust=rnd()<.54;
  spot(rnd()*1152,1152+rnd()*512,1+109*rnd()**4,rust?'#9d4d2592':'#19151acd','#29152400');
 }
 for(let i=0;i<3200;i++){
  const x=rnd()*1152,y=1152+512*rnd();
  rect(i%3?'#1a141a5e':'#e1d6cc65',x,y,rnd()*2,2+48*rnd()**4);
 }
 rect('#c4ced5',0,1664,1152,384);
 for(let i=0;i<2700;i++)spot(rnd()*1152,1664+rnd()*384,1+117*rnd()**6,'#48506625','#b3b4b100');
 // Frosted glass, curtains, uneven transoms and silhouettes behind each pane.
 for(let i=0;i<12;i++){
  const x=1152+i%4*224,y=Math.floor(i/4)*384;
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,224,384);g.clip();
  rect(i<4?'#15212c':i<8?'#862e0d':'#a94b12',0,0,224,384);
  spot(40+130*rnd(),70+70*rnd(),223,i<4?'#5a798d':'#fff1af',i<4?'#203a4f':'#a9481500');
  if(i%3===1)for(let h=0;h<240;h+=13)rect('#140e1640',0,h,224,4);
  for(let j=0;j<33;j++)rect('#1a161730',rnd()*224,340-rnd()**5*77,rnd()*30,124);
  for(let j=0;j<2;j++){
   const w=24+52*rnd(),side=j?224-w:0;
   rect('#160e1479',side,0,w,384);
   for(let k=1;k<w;k+=5)rect('#160e144f',side+k,0,3,384);
  }
  rect('#11131b',0,113,224,12);rect('#11131b',108,0,9,384);
  for(let k=0;k<410;k++)rect('#deecef60',224*rnd(),384-24*rnd(),1+5*rnd(),18*rnd());
  g.restore();
 }
 g.drawImage(c,0,0,960,960,1152,1152,512,512);
 g.textAlign='center';g.fillStyle='#e4cbaeae';g.font='bold 397px sans-serif';g.fillText('14',1352,1552,307);
 rect('#d7cdb7',1664,1152,384,384);
 g.save();g.translate(1856,1344);
 for(let i=0;i<=60;i++){
  g.save();g.rotate((i-30)*.079);
  rect(i<45?'#221f22':'#ad200f',i%10?-1:-4,-170,i%10?3:8,i%10?16:29);
  if(i%10===0){g.font='bold 28px sans-serif';g.fillStyle='#231e1b';g.fillText(i/10,0,-106)}
  g.restore();
 }
 g.font='bold 29px sans-serif';g.fillStyle='#231e1b';g.fillText('BAR',0,90);
 g.rotate(-2.3);rect('#9e2813',-5,-149,10,194);g.restore();
 rect('#1c2c33',1152,1672,896,216);
 g.font='bold 108px sans-serif';g.fillStyle='#e4e0d1';g.fillText('DISTRICT HEAT   14',1600,1817,830);
 rect('#181b20',1152,1888,896,160);
 for(let i=0;i<7;i++){
  g.save();g.translate(1152+i*128,1888);g.transform(1,0,-.39,1,0,0);
  rect('#dc9a21',63,0,64,160);g.restore();
 }
 const pixels=g.getImageData(0,0,2048,2048),a=pixels.data;
 for(let i=0;i<a.length;i+=4){
  const dust=(rnd()-.5)*37;
  a[i]+=dust;a[i+1]+=dust;a[i+2]+=dust;
 }
 g.putImageData(pixels,0,0);
 rect('#2733446a',0,1664,1152,384);
 // Three storeys fit one brick course sheet. Streaking follows the
 // window positions and a shadow under the sills anchors the frames.
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  const x=192+i*384,y=178+j*384;
  spot(x,y,174,'#070e1ac7','#0e121600');
  for(let k=0;k<130;k++)rect(k%4?'#130d1544':'#9580752a',x-108+216*rnd(),y+98,rnd()*4,86*rnd()**2);
 }
 for(let k=0;k<190;k++)rect('#ffc47940',1666+rnd()*375,1152+rnd()*367,rnd()*2,rnd()*19);
 // Plane the tyre grooves and put amber reflections directly under each
 // lamp in the packed ice, so neither one slides with a change of camera.
 g.save();g.translate(0,1856);g.beginPath();g.rect(0,0,1152,192);g.clip();
 const gutter=g.createLinearGradient(0,0,0,85);
 gutter.addColorStop(0,'#111525cb');gutter.addColorStop(1,'#25334409');
 rect(gutter,0,0,1152,85);
 for(let i=0;i<11721;i++){
  const x=rnd()*1152,y=rnd()*192;
  rect(i%3?'#181d2747':'#ebe4d74e',x,y,10*rnd(),.75+rnd()*.7);
 }
 for(const d of [-1,1])for(const l of [0,.28,2,2.29]){
  for(let i=0;i<1152;i++){
   const y=8*(11-4*d-l+2.13*Math.sin(i*.014+d*.74))+.5*rnd();
   rect('#23304433',i,y-3,1,8);
   rect('#1b283c72',i,y,1,1.74);
   rect('#bdb6b694',i,y+2.1,1,1);
  }
 }
 for(const x of greyhavenLampPosts){
  spot((x+48.3)*8,15,62,'#ffad60c4','#ff953400');
  for(let i=0;i<92;i++)rect('#ffeec470',(x+47)*8+19*rnd(),15+64*rnd()**2,rnd()*3,rnd()*1.34);
 }
 for(let i=0;i<7;i++)spot((36.36+8.15*i)*8,10,28,'#0a141fee','#14213700');
 g.restore();
 return greyhavenPaint=c;
}

function buildGreyhavenBlock(part,{mesh,box,tube,quad,join,cap,shade,grow}){
 const m=mesh(),rnd=grow(241319),tau=2*Math.PI,staticSet=part==='body';
 const iron='#29353f',brass='#ad7141',black='#11171e',steel='#68727a',snow='#d7e3ed',red='#c73713';
 m.surfaceAtlas=greyhavenSheet;m.uv=[];m.canvasDepth=m.closedSolids=true;m.canvasAssembly=staticSet;
 const solid=(x,y,z,w,h,d,c=iron,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
 const rod=(a,b,r,c=iron,n=8,e=0)=>tube(m,a,b,r,r,c,n,e);
 const pad=()=>{while(m.uv.length*3<m.p.length*2)m.uv.push(-1,-1)};
 function map(start,patch,project){
  const [x,y,w,h]=greyhavenTiles[patch]||patch;
  while(m.uv.length*3<start*2)m.uv.push(-1,-1);
  for(let i=start;i<m.p.length;i+=3){
   const [u,v]=project(m.p[i],m.p[i+1],m.p[i+2]);
   m.uv.push((x+2+u*(w-4))/2048,(y+2+v*(h-4))/2048);
  }
 }
 function face(x,y,z,w,h,patch,e=0,side=false,back=false){
  const start=m.p.length;
  const corner=(a,b)=>side?[x,y+h*b,z+w*a]:[x+w*a,y+h*b,z];
  quad(m,corner(-.5,-.5),corner(-.5,.5),corner(.5,.5),corner(.5,-.5),'#ffffff',e,[x+1,y,z+(back?-1:1)]);
  map(start,patch,(a,b,c)=>[.5+(side?z-c:back?x-a:a-x)/w,.5+(y-b)/h]);
 }
 // The -Z end of the gauge carries an image rather than a square decal.
 function dial(x,y,z,r){
  rod([x,y,z+.34],[x,y,z],r+.048,black,36);
  rod([x,y,z+.06],[x,y,z-.033],r+.024,brass,36);
  const start=m.p.length;
  cap(m,Array.from({length:40},(_,i)=>[x+r*Math.cos(i*tau/40),y+r*Math.sin(i*tau/40),z-.038]),'#cddacc',.09,[x,y,z]);
  map(start,'dial',(a,b)=>[.5+.5*(a-x)/r,.5+.5*(y-b)/r]);
 }
 function rime(x,y,z,w,d=0,n=9,h=.42){
  for(let i=0;i<n;i++){
   const l=h*(.15+.85*rnd()**2),a=x+(rnd()-.5)*w,b=z+(rnd()-.5)*d;
   tube(m,[a,y,b],[a+.011*rnd(),y-l,b],.017+.078*l,.004,shade(snow,.73+.3*rnd()),5,.078);
  }
 }
 function wheel(x,y,z,r,up=false){
  const before=m.p.length;
  const ring=a=>Array.from({length:10},(_,j)=>{
   const u=tau*j/10,d=r+.072*Math.cos(u);
   return [x+d*Math.cos(a),y+d*Math.sin(a),z+.072*Math.sin(u)];
  });
  let last=ring(0);
  for(let i=1;i<=48;i++){
   const next=ring(i*tau/48);
   join(m,last,next,i>=4&&i<21?i%6?snow:'#abaca7':shade(red,.82+.26*rnd()));last=next;
  }
  for(let i=0;i<6;i++){
   const a=(i+.2)*tau/6;
   rod([x,y,z+.12],[x+r*Math.cos(a),y+r*Math.sin(a),z],.052,red,9);
  }
  rod([x,y,z+.84],[x,y,z+.08],.082,steel,14);
  rod([x,y,z+.19],[x,y,z-.055],.144,red,14);
  rod([x,y,z],[x,y,z-.098],.081,brass,6);
  if(up)for(let k=before;k<m.p.length;k+=3){
   const yy=m.p[k+1],ny=m.n[k+1];m.p[k+1]=y+z-m.p[k+2];m.p[k+2]=z+yy-y;
   m.n[k+1]=-m.n[k+2];m.n[k+2]=ny;
  }
  for(let i=0;i<14;i++){
   const a=.05+tau/2*rnd();
   rime(x+r*Math.cos(a),up?y:y+r*Math.sin(a),up?z+r*Math.sin(a):z,.048,.036,2,.27);
  }
 }
 // A service line makes a swept elbow, including its insulating jacket.
 function elbow(x,y,z,r,R){
  const arc=a=>Array.from({length:24},(_,j)=>{
   const b=j*tau/24,d=R+r*Math.sin(b);
   return [x-d*Math.sin(a),y+d*Math.cos(a),z+r*Math.cos(b)];
  });
  const start=m.p.length;
  for(let i=0;i<15;i++)join(m,arc(i*tau/60),arc((i+1)*tau/60),steel);
  for(let k=start;k<m.p.length;k+=3){
   const dx=m.p[k]-x,dy=m.p[k+1]-y,radial=(1-R/Math.hypot(dx,dy))/r;
   m.n[k]=dx*radial;m.n[k+1]=dy*radial;m.n[k+2]=(m.p[k+2]-z)/r;
  }
  map(start,'steel',(a,b,c)=>[2*Math.atan2(x-a,b-y)/Math.PI,.5+(c-z)*.48/r]);
 }
 function jacket(x,y,z,len,r){
  const ring=(p,a)=>[p,y+r*Math.cos(a),z+r*Math.sin(a)];
  const wrap=32;
  for(let i=0;i<wrap;i++){
   const a=i*tau/wrap,b=(i+1)*tau/wrap;
   const start=m.p.length;
   quad(m,ring(x,a),ring(x,b),ring(x+len,b),ring(x+len,a),steel,0,[x+len/2,y,z]);
   const frost=Math.cos(a+.09)>.46+.12*rnd();
   map(start,frost?'snow':'steel',(u,v,w)=>{
    let d=Math.atan2(w-z,v-y);if(d<a-.01)d+=tau;
    return [(u-x)/len,(d-tau*Math.floor(i/16)/2)/Math.PI];
   });
   for(let k=start;k<m.n.length;k+=3){
    m.n[k]=0;m.n[k+1]=(m.p[k+1]-y)/r;m.n[k+2]=(m.p[k+2]-z)/r;
   }
  }
 }
 function flange(x,y,z,r){
  const sleeve=(p,w,R,color)=>rod([p-w/2,y,z],[p+w/2,y,z],R,color,28);
  sleeve(x,.24,r+.053,iron);
  for(const side of [-1,1])sleeve(x+.071*side,.112,r+.124,steel);
  for(let i=0;i<16;i++){
   const a=i*tau/16,b=y+(r+.077)*Math.cos(a),c=z+(r+.077)*Math.sin(a);
   rod([x-.166,b,c],[x+.167,b,c],.043,Math.cos(a)>.4?snow:iron,6);
  }
  rime(x,y-r*.58,z+r*.79,.22,.09,6,.54);
 }
 function plant(){
  const y=6.1,z=-30,r=.715;
  // Low pump house. Hard surfaces face -X. The utility doglegs and
  // return wheel sit clear of the redbrick wall on their own brackets.
  solid(-7,4.92,-37,16,9.84,18,'#78362b');
  // Service face seen at right angles to the main in the return view.
  for(let j=0;j<2;j++)face(-11+8*j,4.92,-27.981,8,9.84,'brick',0,false,true);
  for(const h of [4.21,6.07,8.7]){
   rod([-15,h,-27.86],[-2,h,-27.86],.127,steel);
   rod([-15,h,-27.86],[-15.31,h,-28.23],.13,steel);
   rod([-15.31,h-.121,-28.23],[-15.31,h+.127,-28.23],.19,iron);
   rod([-15,h+.097,-27.86],[-2,h+.097,-27.86],.069,snow);
  }
  for(let k=0;k<2;k++)face(-15.015,4.92,-32.5-9*k,9,9.84,'brick',0,true);
  for(let k=0;k<=4;k++){
   const q=-28.17-4.4*k;
   solid(-15.07,4.9,q,.19,9.8,.28,'#4c2e27');
   if(k===4)break;
   solid(-15.13,8.05,q-2.2,.16,2.1,3.62,black);
   for(let j=0;j<3;j++){
    const zz=q-1.07-1.126*j;
    face(-15.23,8.05,zz,1.06,1.94,[1152+224*j,384,224,384],.02,true);
   }
   solid(-15.22,7,q-2.2,.55,.09,3.75,snow);
   rime(-15.44,7,q-2.2,.037,3.59,31,.31);
   solid(-15.32,8.05,q-2.2,.12,.078,3.55,black);
  }
  solid(-7,10,-37,16.7,.28,18.6,black);
  solid(-7,10.17,-37,16.75,.118,18.64,snow);
  for(let i=0;i<35;i++)solid(-7,10.27,-46+i*.54,16.55,.099,.065,steel);
  rime(-15.363,10.13,-37,.065,18.4,160,.52);
  for(const q of [-28.23,-32.95,-39.5]){
   rod([-15.31,.08,q],[-15.31,10,q],.124,steel,10);
   for(let i=0;i<4;i++)rod([-15.31,i*2.6+1,q],[-15.31,i*2.6+1.14,q],.164,iron);
  }
  for(const h of [2.5,4.64]){
   rod([-15.43,h,-35.7],[-15.43,h,-31.7],.14,steel);
   rod([-15.43,h+.1,-35.7],[-15.43,h+.1,-31.7],.067,snow);
  }
  rod([-15.43,1,-31.7],[-15.43,4.65,-31.7],.15,steel);
  rod([-15.43,1,-31.7],[-15.43,1,-29.5],.15,steel);
  rod([-15.43,0,-29.5],[-15.43,1,-29.5],.15,steel);
  rod([-15.49,3.21,-33.92],[-15.49,3.21,-31.7],.126,brass);
  rod([-15.43,2.5,-35.7],[-15.43,4.64,-35.7],.14,steel);
  for(const q of [-35.7,-34.59,-31.7]){
   rod([-15.54,4.64,q],[-14.92,4.64,q],.19,iron);
   rod([-15.54,2.5,q],[-14.92,2.5,q],.19,iron);
  }
  const wheelStart=m.p.length;
  wheel(-15.5,3.21,-34,.42);
  for(let i=wheelStart;i<m.p.length;i+=3){
   const x=m.p[i],nx=m.n[i];
   m.p[i]=-16.12+(m.p[i+2]+34);m.p[i+2]=-34-(x+15.5);
   m.n[i]=m.n[i+2];m.n[i+2]=-nx;
  }
  rod([-15.43,2.5,-34],[-15.43,4.64,-34],.132,steel);
  rod([-15.56,3.21,-34],[-15.3,3.21,-34],.222,iron);
  for(const q of [-42,-34.8]){
   rod([-10.8,10,q],[-10.8,15.9,q],.65,'#582b23',20);
   for(const j of [10.6,12.7,14.5,15.74]){
    rod([-10.8,j,q],[-10.8,j+.1,q],.695,iron,20);
    rod([-10.8,j+.1,q],[-10.8,j+.14,q],.71,snow,20);
   }
   rod([-10.8,15.91,q],[-10.8,16.08,q],.76,black,20);
   rod([-10.8,16.08,q],[-10.8,16.18,q],.79,snow,20);
  }
  // The beacon has an independent circuit, wired under the rooftop rail.
  for(const q of [-34,-31,-28.5])rod([-13,10.2,q],[-13,12,q],.06);
  for(const h of [11.1,11.94])rod([-13,h,-34],[-13,h,-28.5],.055);
  rod([-12.5,10.2,-34],[-12.5,12.55,-34],.23);
  rod([-12.5,12.5,-34],[-12.5,12.61,-34],.39);
  rod([-12.5,12.61,-34],[-12.5,13.15,-34],.213,'#ff9b29',18,1.26);
  rod([-12.5,13.15,-34],[-12.5,13.25,-34],.245);
  for(let j=0;j<6;j++){
   const xx=-12.5+.239*Math.sin(j*tau/6),q=-34+.239*Math.cos(j*tau/6);
   rod([xx,12.6,q],[xx,13.16,q],.019,black,5);
  }
  // Split collars and bolted expansion joints on a supported main.
  const bands=[-31.72,-28.22,-24.94,-21.3,-19.15,-16.93,-15.41];
  for(let i=0;i<bands.length;i++){
   const a=bands[i],len=(bands[i+1]??-14.99)-a;
   jacket(a,y,z,len,r);
   flange(a,y,z,r);
   rime(a+len/2,y+.36,z+r*.88,len,.035,Math.ceil(len*11),.46);
   rod([a+.071,y+.11,z+r],[a+len-.071,y+.11,z+r],.026,iron,6);
  }
  elbow(-31.72,4.65,z,r,1.45);
  rod([-33.17,0,z],[-33.17,4.65,z],r,steel,26);
  rod([-33.17,4.29,z],[-33.17,4.53,z],r+.085,iron,26);
  for(const x of [-28.22,-21.3,-16.93]){
   for(const s of [-1,1]){
    const a=x+s*.75;
    for(const step of [-1,1]){
     const q=z+step*.74;
     solid(a,2.69,q,.14,5.38,.14);solid(a,.54,q,.53,1.08,.53,steel);
     rod([a,1,q],[a,3,z-step*.74],.081);
     rod([a,3,q],[a,5.21,z-step*.74],.081);
    }
    solid(a,5.23,z,.23,.29,2.32);
    solid(a,5.37,z,.25,.065,2.38,snow);
    for(const b of [1.1,3.1,5.1])solid(x,b,z+s*.74,1.68,.13,.13);
   }
  }
  rod([-20,y,z],[-20,7.22,z],.216,iron,18);
  for(const a of [6.87,7.11])rod([-20,a,z],[-20,a+.08,z],.29,brass,20);
  wheel(-20,7.43,z,.666,true);
  // Dial and isolation plate mounted on a branch of the heat main.
  rod([-18.02,6.17,z],[-18.02,7.52,z],.085,brass);
  rod([-18.02,7.55,z],[-18.02,7.55,z+.28],.415,black,32);
  const gaugeStart=m.p.length;
  dial(-18.02,7.55,z-.306,.361);
  for(let i=gaugeStart;i<m.p.length;i+=3){
   m.p[i]=-36.04-m.p[i];m.p[i+2]=2*z-m.p[i+2];m.n[i]*=-1;m.n[i+2]*=-1;
  }
  // Guard against a fall of ice. Threaded brass foot below the gauge.
  for(const y of [6.84,7.019,7.104])rod([-18.02,y,z],[-18.02,y+.074,z],.152,brass,8);
  for(let i=0;i<13;i++){
   const a=i*Math.PI/12,xx=-18.02+.396*Math.cos(a),yy=7.55+.396*Math.sin(a);
   rod([xx,yy,z-.29],[xx,yy,z+.29],.046+.022*rnd(),snow,7);
   if(i%3===2)rime(xx,yy,z+.32,.059,.02,2,.14);
  }
  solid(-18.25,5.117,z+1.229,2.21,.618,.14,iron);
  for(const x of [-19.19,-17.31])rod([x,5.37,z+1.22],[x,5.37,z+.2],.05);
  face(-18.25,5.117,z+1.31,2.1,.54,'plate',.11,false,true);
 }

 function home(start,k){
  const x=start+11.2,z=k*.18,H=21;
  if(staticSet){
   solid(x,H*.5,z+5.5,22.4,H,11,'#5d4340');
   for(let a=0;a<3;a++)for(let b=0;b<3;b++){
    const h=b?8.64:3.5,w=a===2?5.6:8.4;
    const x0=start+a*8.4,y0=b?3.5+(b-1)*8.64:0;
    face(x0+w/2,y0+h/2,z-.021,w,h,[0,0,1152*w/8.4,1152*h/8.64]);
   }
   for(let b=0;b<2;b++)face(start-.018,(b+.5)*10.5,z+5.5,11,10.5,k===0&&b===1?'number':'brick',0,true);
   for(const h of [3.24,10.4,20.63]){
    solid(x,h,z-.14,22.38,.099,.25);
    solid(start-.115,h,z+5.5,.23,.099,11.2);
    solid(x,h+.077,z-.14,22.37,.063,.28,snow);
   }
   for(const edge of [start+.12,start+22.27])rod([edge,0,z-.23],[edge,H,z-.23],.126,iron,8);
   for(const q of [z+.6,z+10.5])rod([start-.23,0,q],[start-.23,H,q],.14);
   for(let j=0;j<2;j++){
    const a=start-.259-.42*j,b=z+.21+.39*j;
    rod([a,0,b],[a,9+j,b],.19,'#713b24',10);
    rod([a,9+j,b],[a,9.86+j,b+.87],.19,'#713b24',10);
    rod([a,9.86+j,b+.87],[a,H,b+.87],.19,'#713b24',10);
    for(let i=0;i<4;i++){
     const y=3+i*5,d=b+(i>1?.87:0);
     rod([a,y,d],[a,y+.16,d],.233,iron,10);
     solid(start-.329,y,d,.84,.094,.072);
    }
   }
   // Snow accumulates on the north-facing zinc sheets in uneven bands.
   for(const d of [-1,1]){
    const side=z+5.5+5.87*d,mid=z+5.5;
    for(let j=0;j<16;j++){
     const l=start+j*1.4,r=l+1.4;
     const edge=(v,t)=>[v,H+2.37*t,side+(mid-side)*t];
     quad(m,edge(l,0),edge(r,0),edge(r,1),edge(l,1),shade(steel,.45+.31*rnd()),0,[x,0,z]);
     const t=rnd()*.33+.61;
     const top=(v,h)=>{const p=edge(v,h);p[1]+=.062;return p};
     quad(m,top(l,0),top(r,0),top(r,t),top(l,t*.83),shade(snow,.65+.32*rnd()),0,[x,0,z]);
     rod(edge(l,0),edge(l,1),.081,iron,5);
    }
    solid(x,H,side,22.58,.168,.19,iron);
    rime(x,H,side,22.22,.12,112,.51);
   }
   cap(m,[[start,H,z],[start,H,z+11],[start,H+2.37,z+5.5]],'#553c39',0,[x,0,z]);
   for(const a of [start+1,start+9.35,start+19.86]){
    solid(a,H+2,z+5.45,1.16,4,1.52,'#412f2c');
    solid(a,H+4,z+5.45,1.32,.24,1.75,black);
    solid(a,H+4.14,z+5.45,1.39,.11,1.82,snow);
    for(const b of [4.91,5.45,6.01])rod([a,H+4,z+b],[a,H+4.43+rnd()*.54,z+b],.141,iron);
   }
   for(let j=0;j<6;j++){
    const a=start+2.3+3.4*j;
    if(j===2){
     solid(a,1.45,z-.099,2,2.91,.184,black);
     solid(a,1.4,z-.21,1.65,2.8,.09,'#55372a');
     for(const v of [-1,1]){
      solid(a+v*.4,2.1,z-.28,.46,.56,.12,black);
      solid(a+v*.4,2.1,z-.35,.39,.43,.06,'#eda353',.11);
      solid(a+v*.131,1.28,z-.374,.055,.37,.14,brass);
     }
     solid(a,1.4,z-.28,.07,2.78,.12,iron);
     solid(a,2.91,z-.32,.5,.15,.22,'#ff9b36',.93);
     solid(a,.125,z-.51,2.16,.25,.87,iron);
    }else{
     solid(a,1.58,z-.109,1.43,1.034,.18,black);
     for(let i=-2;i<3;i++)solid(a+i*.26,1.58,z-.216,.054,1.04,.07,steel);
    }
   }
   rod([start,3.38,z-.27],[start+22.4,3.38,z-.27],.082,steel);
   fireEscape(start+4.57,z);
  }
  const lit=grow(3357+k);
  for(let j=0;j<8;j++)for(let l=0;l<6;l++){
   const a=start+1.4+2.8*j,y=4.95+l*2.88;
   const hot=lit(),v=lit(),variant=Math.floor(lit()*4);
   if(staticSet){
    solid(a,y,z-.08,1.6,1.96,.159,black);
    solid(a,y-.99,z-.16,1.779,.107,.34,snow);
    solid(a,y+1,z-.13,1.747,.171,.24,'#442e25');
   }else{
    const on=hot<(part==='hot'?.49:part==='trip'&&j>=4?.42:.1);
    const row=on?v>.52?2:1:0;
    face(a,y,z-.183,1.37,1.762,[1152+variant*224,row*384,224,384],on?.32+.72*v:0);
   }
  }
 }
 function fireEscape(x,z){
  const a=z-1.49;
  for(let i=0;i<6;i++){
   const y=3.68+i*2.88,w=i===4||i===1?17.34:4.33;
   const l=x-1.91,r=l+w;
   solid(l+w/2,y,z-.76,w,.1,1.49,iron);
   solid(l+w/2,y,a,w,.123,.099,steel);
   for(const h of [y+.17,y+.93]){
    rod([l,h,a],[r,h,a],.042,steel,5);
    rod([l,h,a],[l,h,z],.045);
   }
   const bars=Math.ceil(w/.54);
   for(let j=0;j<=bars;j++)solid(l+w*j/bars,y+.461,a,.052,.94,.053,iron);
   if(i===5)continue;
   for(const q of [z-.58,z-1.32]){
    for(const h of [0,.78])rod([x-1.52,y+h,q],[x+1.88,y+2.88+h,q],h?.046:.09,h?steel:brass,5);
   }
   for(let j=1;j<13;j++)solid(x-1.52+j*3.4/13,y+j*2.88/13,z-.94,.29,.058,.832,j%2?steel:iron);
  }
 }
 function yard(){

  for(let i=0;i<9;i++)for(let j=-5;j<6;j++){
   const x=-47+i*16,z=-48+8*j,b=m.p.length;
   quad(m,[x,0,z],[x,0,z+8],[x+16,0,z+8],[x+16,0,z],snow);
   if(z>=-24)map(b,'street',(a,h,q)=>[(a+47)/144,-q/24]);
   else map(b,'snow',(a,h,q)=>[(a-x)/16,(q-z)/8]);
  }
  solid(34,-.1,46,230,.18,170,steel);
  // Close shot looks along the reverse lane. Leave room for service carts,
  // including the dead-end turnaround at the yard's south gate.
  for(let j=0;j<4;j++){
   const z=-50.5-6*j;
   solid(-1.44,4.5,z,14.8,9,5.92,'#42291f');
   face(-8.875,4.5,z,5.925,9,'brick',0,true);
   solid(-8.92,2.21,z,.17,4.3,3.62,iron);
   for(let i=0;i<14;i++)solid(-9.036,.29+.296*i,z,.09,.065,3.58,steel);
   solid(-8.991,4.52,z,.6,.194,4.67,snow);
   if(j===0)for(const h of [5.02,6.45]){
    rod([-9.11,h,z+3],[-9.11,h,z-21],.118,steel);
    rod([-9.11,h+.084,z+3],[-9.11,h+.084,z-21],.06,snow);
   }
   rod([-9.11,0,z+2.91],[-9.11,9.14,z+2.91],.087,iron);
   solid(-9.204,4.345,z,.17,.16,.81,'#ffaf6a',.34);
   solid(-1.44,9.07,z,15.6,.18,6,snow);
  }
  // The shorter guardrail casts a deep band against the frames.
  for(let i=0;i<3;i++){
   const x=-18.443-i*3;
   solid(x,.42,-43.24,2.96,.82,.76,steel);
   solid(x,.876,-43.24,2.983,.093,.79,snow);
   face(x,.57,-42.849,2.8,.33,'hazard',0,false,true);
  }
  for(const x of greyhavenLampPosts){
   rod([x,0,-1.81],[x,5.29,-1.81],.089,iron);
   rod([x,0,-1.81],[x,.91,-1.81],.144,iron);
   rod([x,5.29,-1.81],[x+.43,5.68,-1.81],.073);
   rod([x+.43,5.68,-1.81],[x+1.31,5.68,-1.81],.073);
   tube(m,[x+1.31,5.68,-1.81],[x+1.31,5.29,-1.81],.161,.44,iron,16);
   rod([x+1.31,5.29,-1.81],[x+1.31,5.214,-1.81],.377,'#ffd48e',14,2);
  }
  for(let i=0;i<7;i++){
   const x=-12+8.15*i;
   for(let j=0;j<(i%3?2:3);j++){
    const a=x+j*1.39;
    solid(a,.66,-1.08,1.29,1.32,1.31,'#554637');
    solid(a,1.37,-1.08,1.3,.09,1.319,snow);
    for(const s of [-1,1])solid(a+s*.42,.681,-1.08,.12,1.36,1.38,iron);
    for(const h of [.18,1.12])solid(a,h,-1.08,1.35,.13,1.36,iron);
    if((j+i)%3===0){
     solid(a,1.86,-1.08,1.12,1.02,1.18,'#3e4548');
     solid(a,2.4,-1.08,1.14,.06,1.21,snow);
     for(let n=0;n<4;n++)solid(a-.582,1.53+.193*n,-1.08,.05,.064,.98,steel);
    }
   }
  }
  // Foreground roof and the telegraph lines overhead.
  solid(-43,4.01,-13,10.76,8.02,28,iron);
  face(-43,4.01,-27.028,10.76,8.02,'brick');
  for(const v of [-47,-42,-38])rod([v,0,-27.16],[v,8.19,-27.16],.144,iron);
  solid(-43,8.09,-13,10.82,.12,28,steel);
  for(let i=0;i<4;i++){
   const z=-27+7*i,k=m.p.length;
   quad(m,[-48.41,8.173,z],[-48.41,8.173,z+7],[-37.59,8.173,z+7],[-37.59,8.173,z],snow);
   map(k,'snow',(a,h,q)=>[(a+48.41)/10.82,(q-z)/7]);
  }
  for(let j=0;j<4;j++){
   const z=-12-4.4*j;
   solid(-39.31,8.74,z,1.01,1.18,1.26,iron);
   solid(-39.31,9.34,z,1.23,.14,1.39,snow);
   for(let i=0;i<6;i++)solid(-39.31,8.36+i*.134,z-.68,.89,.066,.12,steel);
  }
  for(const h of [8.24,8.93])rod([-37.73,h,-27],[-37.73,h,1],.064);
  for(let j=0;j<12;j++)solid(-37.73,8.53,-26.8+j*2.36,.146,.89,.147);
  for(let j=0;j<3;j++){
   const point=i=>[-23.71-.12*j+i*1.67,20.81+j*.27+10.8*i/23-2.9*Math.sin(i*.13),-.28-i*1.93];
   for(let i=0;i<23;i++)rod(point(i),point(i+1),.039,black,5);
  }
 }
 function district(){
  // Distant stock in successively paler rows. Rooftop vents, lit stores,
  // cranes and paired furnace stacks remain active in the adjoining district.
  for(let j=0;j<3;j++)for(let k=0;k<9;k++){
   const x=62+39*j,y=6+4*j+9*rnd(),z=36-k*19;
   const color=shade('#4c5970',.68+.13*j+.26*rnd());
   solid(x+8,y*.5,z,16,y,18.76,color);
   solid(x+8,y,z,16.4,.4,19,shade(snow,.52+j*.081));
   for(const q of [-7,0,7]){
    solid(x-.08,y*.5,z+q,.25,y,.34,iron);
    if(k%3===1)solid(x+4,y+1,z+q,.75,2,.88,iron);
   }
   for(let l=4.8;l<y;l+=4.5)solid(x-.12,l,z,.43,.107,18.78,'#657588');
   for(let i=0;i<4;i++)solid(x+5+rnd()*8,y+.48,z+8-4*i,1,.98+rnd(),1,color);
   for(let i=0;i<7;i++)for(let l=1;l<y/3;l++){
    const on=rnd()<.32,zz=z-7.52+2.51*i;
    quad(m,[x-.07,l*3,zz],[x-.07,l*3,zz+1],[x-.07,l*3+1.41,zz+1],[x-.07,l*3+1.41,zz],
     on?'#e9a95a':'#304051',on?.14+.36*rnd():0);
   }
  }
  for(const z of [12,6,0]){
   solid(131,13.35,z,10,26.7,5.92,'#435574');
   for(let i=0;i<7;i++){
    solid(125.82,20.83+i*.93,z,.19,.15,5.96,iron);
    rod([125.25,16.2+i*1.7,z+2.15],[125.25,22.8+i*.64,z-.87],.136,steel);
   }
   for(let i=0;i<6;i++){
    const h=22+i*.84;
    for(let j=0;j<4;j++)solid(125.96,h,z+1.5-j,.18,.24,.57,'#edc689',.3*rnd());
   }
   solid(133,27,z,17,.28,6,steel);
   for(const q of [-2.7,0,2.63])rod([125.1,22,z+q],[125.1,27.6,z+q],.1,steel);
   tube(m,[133,0,z],[133,33,z],1.32,.69,'#526078',12);
   for(let j=0;j<4;j++)rod([133,27.5+j*1.47,z],[133,27.8+j*1.47,z],.91,'#a59589');
  }
  for(const z of [36,47]){
   for(const v of [-2,2])rod([122,0,z+v],[122,28,z],.51,steel);
   solid(122,28,z,4,2,5,steel);
   for(const v of [-.68,.68])rod([122+v,23,z+3],[122+v,37,z-7],.29,steel);
   rod([122,37,z-7],[122,24,z-7],.087);
   rod([122,37,z-7],[122,29,z+3],.147);
   for(let i=0;i<13;i++)rod([121.32,23+i,z+3-i/1.4],[122.68,24+i,z+3-(i+1)/1.4],.118);
  }
 }
 if(staticSet){yard();district();plant()}
 for(let k=0;k<3;k++)home(-24+k*22.55,k);
 pad();return m;
}
// Keep all rigging in the same depth buffer as the live windows. This
// includes Canvas, where sorting those meshes by origin would draw lit
// windows through the iron stairs. Only the panes change after the trip.
function drawGreyhavenBlock(r,t,index=0){
 const phase=(index||t>2.72)?'cold':t>2.12?'trip':'hot';
 const previous=r.canvasBody;
 r.canvasBody=greyhavenSheet;
 for(const part of ['body',phase])r.mesh('greyhaven/'+part,()=>Landmarks.greyhavenBlock(part),[0,0,0],1,V.basis(),r.gl?0:8);
 r.canvasBody=previous;
 if(!index)for(const x of greyhavenLampPosts){
  r.glow([x+1.31,5.18,-1.85],[.42,.173,.052],4.2);
  r.glow([x+1.31,.23,-1.89],[.38,.127,.041],9);
 }
 if(!index)r.glow([-12.79,12.94,-34],[1,.37,.085],4.12+.46*Math.sin(t*4.1));
 if(!index)for(let j=0;j<3;j++)for(let i=0;i<17;i++){
  const u=(i/17+t*.077+j*.32)%1,a=i*2.52+t*.043;
  r.card('vent-smoke/'+(i%3),[133+2*u*Math.sin(a),33+13*u,12-j*6-21*u*u],3+14*u,a+.39*u,i%2?1:-1,.28*(1-u),true);
 }
}
