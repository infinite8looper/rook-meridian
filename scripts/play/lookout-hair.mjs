import {radialField,depthField,strand} from './cast-strands.mjs';
import {patternRow} from './cast-pattern.mjs';
const {PI,sin,cos,exp,sqrt,abs,min,max,floor}=Math;
const rad=PI/180;
const sat=t=>min(1,max(0,t));
const bell=(d,w)=>exp(-((d/w)**2));
const mix=(a,b,t)=>a+(b-a)*t;
function generator(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
}

// Local directions measured from the crown. Positive angles lead to
// her right temple, where the long fringe hangs over her eyebrow.
export const skull=[0,1631,0],radii=[75,88,97];
const edge=[[-180,150],[-150,145],[-126,139],[-109,124],[-102,99],
 [-91,92],[-79,93],[-71,101],[-66,112],[-58,93],[-51,79],[-42,72],[-30,59],
 [-23,57],[-9,59],[5,63],[26,70],[42,77],[54,83],[62,104],[66,111],
 [70,99],[80,92],[94,92],[104,102],[110,126],[128,140],[156,146],[180,150]];
const wrap=x=>x-360*floor((x+180)/360);
const rim=a=>patternRow(edge,wrap(a))[0]+1.27*sin(a*.47)+.84*sin(a*1.59);
export function lookoutScalp(head){
 const skin=radialField(head,skull,radii);
 function shell(a,b,offset=0,root=false){
  const u=a*rad,v=b*rad;
  const n=[sin(u)*sin(v),cos(v),cos(u)*sin(v)];
  const reach=skin(n);
  const q=n.map((k,j)=>skull[j]+reach*k*radii[j]);
  const [x,y,z]=q;
  const part=bell(x+51-.068*z,6.1)*sat((y-1655)/11)*sat((z-8)/27);
  const sweep=bell(x-50,44)*sat((z+39)/62)*sat((y-1617)/37);
  const side=sat((abs(x)-30)/30)*sat((40-z)/26);
  const rear=sat((-z-21)/37);
  const height=9.5+side*3.3+rear*(1.2+8.9*sat((y-1604)/42))+sweep*7.1+2.2*bell(y-1703,21)
   +2.64*sin(.158*x+.061*z+.09*y)*cos(.22*z+.06*x)
   +2.2*sin(.174*x-.057*z)*cos(.1*y+.112*z);
  const taper=sat((rim(a)-b)/19.5);
  const d=root?offset:((height*taper+offset)*(1-part)-.91*part);
  const top=sat((n[1]-.23)/.74);
  const flat=sat((-x-15)/39);
  const gain=[(1.02-.47*flat-.49*top)*(1-.8*rear*sat((1630-y)/43)),1-.59*top,.89-.21*top];
  return q.map((t,j)=>t+n[j]*d*(root?1:gain[j]));
 }
 return shell;
}

function foundation(shell){
 const count=196,rows=64,vertices=[shell(0,0)],triangles=[];
 for(let j=1;j<=rows;j++)for(let i=0;i<count;i++){
  const a=i/count*360-180;
  const p=shell(a,rim(a)*j/rows,j===rows?-1.3:.25);
  const u=vertices.push(p)-1,v=i===count-1?u-count+1:u+1;
  if(j===1)triangles.push([0,u,v]);
  else triangles.push([u-count,u,v],[u-count,v,v-count]);
 }
 return {name:'Lookout curl foundation',layer:'hair',control:'mass',kind:'roots',vertices,triangles};
}

export function lookoutHair(head){
 const shell=lookoutScalp(head),parts=[foundation(shell)];
 const rnd=generator(694358),wig=()=>rnd()*2-1;
 function group(label,n,path,loose=false,spread=4.6,volume=1){
  for(let j=0;j<n;j++){
   const r=sqrt(rnd()),phase=rnd()*2*PI;
   const shift=r*cos(phase)*spread,bend=r*sin(phase)*spread;
   const lift=rnd()*4+.6,twist=wig()*1.4,wander=wig(),arc=wig()*PI;
   const wispy=loose||rnd()<.14;
   const span=.84+rnd()*.20+(wispy?.05:0);
   const points=[],steps=label==='Fringe'?34:22;
   for(let i=0;i<=steps;i++){
    const t=i/steps,s=t*span,[u,v,h]=path(s);
    const a=u+shift*cos(t*twist)+bend*sin(t*twist)+.6*sin(11*t+arc);
    const b=v+bend*cos(t*twist)-shift*sin(t*twist)+.55*cos(9*t+arc)+wander*t*2;
    const elevation=min(b,rim(a)+(loose?7:label==='Fringe'?7:5));
    const root=i===0;
    const f=sin(t*PI);
    const off=h+lift+2.2*wiggle(t,arc)+wander*2*f+(wispy?3.6*f:0);
    points.push(shell(a,elevation,root?-1.82:off,root));
   }
   const radius=(wispy?.125+rnd()*.12:.32+rnd()*.37)*volume;
   parts.push({...strand(label+' '+parts.length,'wave',points,radius,.67+rnd()*.78),control:wispy?'ends':'hair'});
  }
 }
 function wiggle(t,p){return .36*sin(12*t+p)+.14*cos(24*t+p)}
 // Curl groups descend around the ear, then turn under at the nape.
 // The two sides have different part direction and different lengths.
 for(let row=0;row<10;row++){
  const b=5+row*14;
  const count=Math.round(23*min(1,.18+sin(b*rad)));
  for(let i=0;i<count;i++){
   const a=wrap(360*(i+.31*row)/count-180+wig()*4.5),v=b+wig()*3;
   if(v>rim(a)-7||v>29&&v<85&&a> -32&&a<53)continue;
   const dir=a< -23&&a> -139?-1:1;
   const da=dir*(11+rnd()*15),db=min(rim(a+da)-v,10+rnd()*19);
   const phase=rnd()*PI,cycle=PI*(1.65+.7*rnd());
   const radius=6+rnd()*4;
   group('Crown',45+floor(22*rnd()),t=>{
    const wave=sin(cycle*t+phase),k=sin(PI*t);
    return [a+da*t+dir*radius*wave*k,v+db*t+radius*cos(cycle*t+phase)*k,1.9+5.3*k+2.1*wave];
   },false,5.75);
  }
 }
 // The high temple part seen in face-5 releases several overlapping
 // waves across the brow. Rows follow the crest, valley and turned tip.
 for(const [i,row] of [
  [[-57,32],[-24,33],[3,30],[30,41],[68,38],[89,60]],
  [[-51,38],[-27,33],[1,44],[24,46],[51,42],[74,63]],
  [[-43,43],[-19,39],[5,49],[31,55],[53,52],[71,67]],
  [[-38,51],[-20,48],[0,53],[29,63],[53,60],[72,78]],
  [[-32,55],[-17,50],[7,61],[24,66],[45,70],[65,83]],
  [[-25,57],[-12,53],[2,58],[18,68],[34,76],[55,79]],
  [[-55,59],[-65,54],[-76,62],[-95,66],[-107,75],[-120,85]]
 ].entries()){
  const guide=row.map(([a,b],j)=>[j/5,a,b]);
  for(let wind=0;wind<3;wind++)group('Fringe',41,t=>{
   const [a,b]=patternRow(guide,t);
   const offset=wind-1;
   return [a+offset*2.8,b+offset*2.6+sin(11*t+i)*1.4,1+2*sin(PI*t)+1.5*cos(PI*3.1*t+i)+1.1*offset];
  },false,3.66,.86);
 }
 // Trace each prominent wave from the swept part to a turned end.
 // Use face-1 pixel centres for the guides and the profile depth of
 // the forehead for projection around her temple. Inner paths stay
 // beneath the curl on the outer path, even when seen in profile.
 for(let k=0;k<62;k++){
  const a=wrap(360*k/62-180),dir=a< -23?-1:1;
  if(abs(a)<57)continue;
  const b=15+rnd()*(rim(a)-40),phase=rnd()*PI;
  group('Tendril',12,t=>[a+dir*(15*t+9*sin(6.5*t+phase)*sin(t*PI)),
   b+18*t+9*cos(6.5*t+phase)*sin(t*PI),.6+6.2*sin(t*PI)],true,3.12,1.07);
 }
 const face=depthField(head),cap=depthField(parts[0]);
 const relief=new Float32Array(256*256).fill(-128);
 for(const lock of parts)for(const [x,y,z] of lock.vertices){
  if(z<0||y<1595)continue;
  const i=128+Math.round(x),j=Math.round(y-1550);
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const k=i+a+256*(j+b);
   relief[k]=max(relief[k],z-.13*(a*a+b*b));
  }
 }
 const forelock=[
  [[321,76],[321,52],[288,45],[253,69],[218,64],[206,32],[235,29],[257,42],[293,32]],
  [[313,80],[304,57],[281,55],[256,82],[229,86],[204,74],[177,72],[158,95],[163,118],[185,118]],
  [[305,76],[291,62],[268,71],[243,105],[211,103],[185,94],[161,109],[158,136],[170,147],[185,138]],
  [[302,73],[283,73],[263,89],[248,116],[222,136],[189,130],[179,107],[191,92],[211,98]],
  [[318,81],[302,72],[283,81],[261,107],[242,137],[220,147],[201,145],[193,132]],
  [[309,81],[291,82],[270,101],[257,117],[250,137],[239,146],[218,149],[207,155]],
  [[296,55],[269,34],[243,38],[224,53],[201,54],[190,39],[201,21],[230,23],[248,33]],
  [[301,60],[279,30],[251,20],[227,25],[213,43],[211,58],[193,67],[178,56],[179,38],[196,27]],
  [[318,68],[305,43],[280,26],[259,28],[245,43],[230,46],[223,35],[233,24]],
  [[340,73],[324,50],[300,28],[284,26],[267,33],[250,41],[233,32],[233,21],[253,17]],
  [[280,80],[259,100],[235,103],[207,86],[190,80],[174,84],[168,101],[187,112],[202,104],[200,93]],
  [[246,97],[228,122],[211,135],[183,141],[164,130],[152,114],[153,96],[163,85]],
  [[220,109],[207,129],[183,123],[153,128],[145,142],[151,155],[168,155],[181,146]],
  [[210,81],[189,62],[176,60],[159,73],[151,94],[162,109],[176,106]],
  [[235,95],[217,86],[202,103],[182,128],[154,129],[137,115],[143,104]],
  [[203,121],[184,144],[160,143],[141,138],[136,153],[144,171],[160,177],[171,160],[170,152]],
  [[363,108],[362,117],[374,126],[387,119],[390,103],[377,98],[363,104],[364,112]],
  [[357,100],[362,109],[371,128],[378,138],[389,132],[394,114]],
  [[359,125],[372,144],[387,143],[394,128],[386,117],[373,118],[371,132]],
  [[173,133],[155,134],[138,123],[134,110],[145,97],[159,100],[167,116]],
  [[175,127],[179,144],[163,163],[146,181],[152,193],[164,190],[166,172]]
 ];
 const xy=([u,v])=>[(274.6-u)/1.54,1615+(191-v)/1.54];
 const projectGuide=([u,v],root=false)=>{
  let [x,y]=xy([u,v]);
  let p=face(x,y),top=cap(x,y),i=0;
  while(!Number.isFinite(p)&&i++<28){
   x*=.969;y=1669+(y-1669)*.964;
   p=face(x,y);
  }
  if(!Number.isFinite(p))throw Error('Check fringe guide');
  if(root)return [x,y,p-1.9];
  const [a,b]=xy([u,v]);
  const floor=relief[128+Math.round(a)+256*Math.round(b-1550)];
  const raw=max(floor,Number.isFinite(top)?max(top,p):p*(1-sat(i/22)));
  const z=min(raw,106-max(0,b-1674)*.36-max(0,b-1695)*1.25-max(0,b-1710)*.48);
  return [a,b,z];
 };
 for(const [j,guide] of forelock.entries()){
  const count=j>15&&j<19?22:j>15?39:55,steps=34;
  const table=guide.map(([u,v],i)=>[i/(guide.length-1),u,v]);
  const nodes=[];
  for(let i=0;i<=steps;i++)nodes.push(projectGuide(patternRow(table,i/steps)));
  for(let k=0;k<3;k++){
   const before=nodes.map(p=>p[2]);
   for(let i=1;i<steps;i++)nodes[i][2]=.5*before[i]+.25*(before[i-1]+before[i+1]);
  }
  for(let i=0;i<count;i++){
   const loose=i%7===0;
   const phase=rnd()*PI*2,r=sqrt(rnd())*(loose?6.8:3.89);
   const path=[],wave=wig()*1.16,extra=wig()*4;
   for(let h=0;h<=steps;h++){
    const t=h/steps;
    const [x,y,z]=nodes[h];
    const a=phase+wave*PI*t;
    const rise=sin(PI*t);
    const u=x+r*cos(a)+.56*sin(12*t+phase),v=y+r*sin(a)+.42*cos(12*t+phase);
    const depth=min(111,z-(j>15&&j<19?7:0)+(j>15?4:6)*rise+extra*.65+2.6*sin(PI*3*t+j)+1.2*sin(t*14+a));
    path.push(h?[u,v,depth]:projectGuide([guide[0][0]-r*cos(a),guide[0][1]-r*sin(a)],true));
   }
   parts.push({...strand('Sweep '+parts.length,'wave',path,loose?.112+.084*rnd():.29+.154*rnd(),.81+.74*rnd()),crest:j,control:loose?'ends':'hair'});
  }
 }

 // Finer, longer free curls at the asymmetric temple and neck.
 for(let i=0;i<68;i++){
  const a=wrap(-180+i*360/68),b=rim(a);
  if(abs(a)<44)continue;
  const dir=a>0?1:-1;
  const phase=wig(),h=abs(a)>110?1:.66;
  group('Turned tip',13,t=>[
   a+dir*(t*8+sin(t*PI*1.8+phase)*5.2),
   b-19+t*23+3.5*sin(t*PI*1.3)*h,
   3.9*sin(PI*t)+.45],true,2.8,1.14);
 }
 for(let j=0;j<78;j++){
  const a=wrap(-180+360*j/78),b=rim(a),taper=abs(a)<56?4:9;
  const drift=(a< -26?-1:1)*(3+5*rnd());
  group('Hairline',8,t=>[a+drift*t+2.7*sin(5*t),b-12+16*t,1.1*sin(PI*t)],true,taper*.26,.79);
 }
 // Feather into the skin with short curls. Allow their tips to
 // follow the surface a little farther than the underlying volume.
 for(let i=0;i<86;i++){
  const a=wrap(360*i/86-180),dir=a< -26?-1:1;
  const side=abs(a)>54&&abs(a)<71;
  if(abs(a)>74&&abs(a)<104)continue;
  const d=(side?2:10)*dir;
  const b=rim(a),tip=side?10:6,phase=rnd()*PI;
  for(let j=0;j<13;j++){
   const points=[],u=a+wig()*3.6,r=b-11+wig()*6;
   const v=tip*(.4+.7*rnd()),freq=2.5+1.7*rnd(),offset=wig();
   for(let k=0;k<=18;k++){
    const t=k/18;
    const c=u+d*t+3.2*sin(freq*t+phase+offset*.8)*sin(PI*t);
    const h=mix(r,b+v,t)+1.7*sin(t*7+phase);
    points.push(shell(c,h,k?1.6+(1.65+offset)*sin(PI*t):-1.95,true));
   }
   parts.push({...strand('Down '+parts.length,'wave',points,.142+.104*rnd(),.9+rnd()*.61),control:'ends'});
  }
 }
 // Keep a narrow thread of part visible under crossing strokes.
 for(let i=0;i<68;i++){
  const a=-73+i*.669,b=36+(i/67)*20;
  group('Temple',7,t=>[a-16*t+4*sin(6*t),b+11*t+3*sin(7*t),1+3*sin(t*PI)],true,1.82,1.18);
 }
 // More relief behind the crown and across the nape.
 for(let i=0;i<35;i++){
  const a=wrap(92+i*5),v=14+(i%6)*13;
  const dir=a>0?1:-1;
  const phase=rnd()*PI;
  group('Knot',29,t=>[a+dir*(7*t+10*sin(7*t+phase)*sin(t*PI)),
   v+16*t+10*cos(7*t+phase)*sin(t*PI),.6+10.3*sin(t*PI)],false,3.56,1);
 }
 // Short offset crest winds through the dark valley above her right brow.
 for(let k=0;k<11;k++){
  const guide=[[298,78],[277,91],[251,115],[238,135],[220,142],[197,132],[185,129],[172,131]];
  const table=guide.map(([u,v],i)=>[i/(guide.length-1),u,v]),spread=k-5;
  const nodes=Array.from({length:31},(_,j)=>projectGuide(patternRow(table,j/30)));
  for(let i=0;i<4;i++){
   const depth=nodes.map(p=>p[2]);
   for(let j=1;j<30;j++)nodes[j][2]=(2*depth[j]+depth[j-1]+depth[j+1])*.25;
  }
  for(let i=0;i<6;i++){
   const path=nodes.map(([x,y,z],j)=>{
    const t=j/30;
    if(!j)return projectGuide([298+spread,78+i*.72],true);
    return [x+.24*i+.3*spread,y+spread*.79+.18*i+1.2*sin(11*t+.21*i),min(110,z+.41*spread+.36*i)];
   });
   parts.push({...strand('Sweep '+parts.length,'wave',path,.24+.11*rnd(),.66+.55*rnd()),control:'hair'});
  }
 }
 // Lift the fine terminal curves away from the dense interior.
 for(let k=0;k<62;k++){
  const a=wrap(360*k/62-180);
  const dir=a< -18?-1:1;
  const b=12+rnd()*(rim(a)-35),phase=rnd()*PI;
  group('Whorl',5,t=>[a+dir*(21*t+9*sin(6.7*t+phase)*sin(t*PI)),
   b+14*t+13*cos(6.7*t+phase)*sin(t*PI),.3+12.6*sin(t*PI)],true,3.16,1.05);
 }
 // Outer tangles produce a broken silhouette. Lift laterally at the
 // temples, and shorten the ends sharply behind the ears.
 for(const [a,b,r,h] of [[62,42,13,14],[-58,45,16,12],[113,32,11,16],
   [148,46,12,15],[-107,52,17,18],[-154,38,15,15],[-134,76,14,12],
   [86,54,19,18],[111,73,13,12],[69,72,18,14],[79,33,15,17],
   [132,67,13,16],[-9,32,23,14],[18,26,19,15],[22,54,12,16]]){
  const phase=rnd()*PI,dir=a<0?-1:1;
  group('Loop',18,t=>{
   const phi=t*PI*2.17+phase,k=sin(t*PI);
   return [a+dir*r*sin(phi)*k,b+8*t-r*.71*cos(phi)*k,.7+h*k];
  },true,2.6,1.2);
 }
 for(let i=0;i<19;i++){
  const a=wrap(123+i*6.3),b=rim(a),dir=a>0?1:-1;
  const phase=rnd()*PI;
  group('Nape',29,t=>[a+dir*(6*t+5*sin(5*t+phase)),b-17+17*t+5*sin(4*t),1.4+3*sin(PI*t)],false,3,.72);
 }
 // Break up the transition behind the pinnae. Let the tips curve
 // into the hairline from outside, where they remain visible.
 for(const side of [-1,1])for(let i=0;i<21;i++){
  const a=side*(99+i*1.72),b=rim(a),phase=rnd()*PI;
  group('Behind ear',14,t=>[a-side*6*t+2.1*cos(7*t+phase),b-14+21*t,
   2.1+1.27*sin(t*PI)+.7*cos(t*5+phase)],true,2.18,1.04);
 }
 return parts;
}

export function lookoutBrows(head){
 const face=depthField(head,([,y,z])=>y>1592&&z>15),parts=[];
 const rnd=generator(593624);
 for(const side of [-1,1]){
  // Tend toward the arch at 31 mm, then feather into the temples.
  for(let i=0;i<325;i++){
   const u=rnd(),d=rnd()-.5,a=9+43*u;
   const y=1627.9+4.6*sin(PI*u)-2.2*u**3+d*(5.85-4.4*u)+.47*side;
   const length=4.1+3.5*rnd(),arc=2.2*rnd();
   const path=[];
   for(let j=0;j<=8;j++){
    const t=j/8,x=side*(a+length*t*(.49+.5*min(1,u*3)))-.3;
    const h=y+(4.1-5.8*u)*t+arc*sin(PI*t);
    path.push([x,h,face(x,h)+(j?.6+.34*sin(t*PI):-.67)]);
   }
   parts.push({...strand('Lookout brow '+parts.length,'brow',path,.12+.08*rnd(),rnd()),control:'brows'});
  }
  for(let i=0;i<105;i++){
   const u=i/104,d=u*23.7-12.1,a=d+29.2;
   const y=1619.95-.026*d*d+.079*d;
   const x=side*a-.3,z=face(x,y);
   const path=[];
   const length=2.36+1.98*rnd()+u;
   for(let j=0;j<=6;j++){
    const t=j/6;
    path.push([x+side*t*(.58+u*1.32),y+1.06*t*t-.8*sin(t*PI),z-.84+t*length]);
   }
   parts.push({...strand('Lookout lashes '+parts.length,'lash',path,.124+.06*rnd(),rnd()),control:'brows'});
  }
 }
 return parts;
}
