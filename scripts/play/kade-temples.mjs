// Coordinates in the registered neutral head, in mm. The indentation
// below the pinna must continue into the cheek with the hair removed.
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{const a=clamp(x);return a*a*(3-2*a)};
const bell=x=>Math.exp(-x*x);
export function mastoid([x,y,z]){
 const u=x-1.687,a=Math.abs(u);
 if(y<=1532||y>=1600||a<22||z<=-25||z>=44)return [x,y,z];
 const blend=smooth((a-22)/18)*smooth((y-1532)/16)*smooth((1600-y)/12)
  *smooth((z+25)/13)*smooth((44-z)/17);
 // Support the attached front part of the lobe and the small
 // cartilage at the root. Leave the back edge of the lobe free.
 const base=3.7*bell((y-1563)/16)*bell((z-15)/18);
 const root=5.8*bell((y-1581)/13)*bell((z-16)/11);
 return [x+Math.sign(u)*blend*(base+root),y,z];
}
// Return the underside of the lobe toward its attachment before it
// enters the cheek. The outside and the silver setting stay together.
function roundLobe([x,y,z]){
 const a=Math.abs(x-1.687),s=Math.sign(x-1.687);
 const r=Math.hypot((a-65)/12,(z-(s>0?9:5))/10);
 const low=s>0?1563:1566;
 const floor=low+7.3*(1-Math.exp(-r*r));
 const lift=.5*(floor-y+Math.hypot(floor-y,1.8))*smooth((1580-y)/10);
 const join=smooth((1582-y)/13)*smooth((67-a)/12);
 // Curve the outer rim back toward the head around the temple.
 const rear=smooth((-1-z)/14)*smooth((y-1569)/17)*smooth((1623-y)/17);
 const inward=s>0?.47*rear:-.26*rear;
 return [x+s*(join*.6-inward),y+lift*.9,z+(s>0?.15:.35)*rear];
}
// Ease the solid undercut into the neck. The lower silhouette comes
// from tapered fibres with different lengths instead of the cap edge.
function tuckCrop([x,y,z]){
 if(z>20||y>1590||y<1490)return [x,y,z];
 const a=Math.abs(x-1.687);
 const weight=smooth((1590-y)/42)*smooth((20-z)/19);
 const front=smooth((z+43)/31);
 const shrink=weight*smooth(a/28)*(1+5.2*front);
 return [x-Math.sign(x-1.687)*shrink,y+weight*(3+front*6),z-7*weight*front];
}
// The two sides of the haircut do not end at the same depth.
// At the collar the parting exposes more neck on her left.
function neckline([x,y,z]){
 if(y>=1583||z>18)return [x,y,z];
 const a=x-1.687;
 const weight=smooth((1583-y)/22)*smooth((18-z)/14)*smooth((z+68)/29);
 const ends=smooth((1555-y)/26);
 const tilt=Math.tanh(a/12);
 const reach=tilt*(4.6+9*ends)+1.5*bell((y-1553)/6)
  -.85*bell((y-1540)/8)-.75*smooth(-a/18)*ends;
 const lift=weight*smooth((1562-y)/21)*smooth((z+53)/17)*smooth((a-5)/20);
 const hem=1534+Math.abs(a)*.055+2.5*Math.sin(a*.22);
 const tip=y+.63*Math.max(0,hem-y);
 return [x+(5.1+5*smooth((1536-y)/11))*lift,tip,z+weight*reach];
}
export function finishTemples(model){
 const body=model.find(m=>m.name==='Kade head and hands');
 if(body)body.vertices=body.vertices.map(mastoid);
 for(const m of model)if(m.finish==='ear')m.vertices=m.vertices.map(roundLobe);
 for(const m of model)if(m.layer==='hair')m.vertices=m.vertices.map(tuckCrop);
 model.push(...templeTufts(1),...templeTufts(-1));
 for(const m of model)if(m.layer==='hair')m.vertices=m.vertices.map(neckline);
 model.push(...backLocks());
 return model;
}

// Guides measured after registration. Each point gives lateral
// distance from the centre, height and depth. The short side turns
// up over the helix, while the long side falls across the root.
const right=[
 [[61,1653,55],[80,1627,34],[86,1618,14],[82,1610,-6],[72,1595,-20],[61,1575,-27]],
 [[65,1632,64],[84,1611,39],[81,1611,22],[79,1609,-3],[72,1597,-17],[63,1583,-27]],
 [[68,1653,44],[88,1622,22],[86,1616,-6],[78,1599,-24],[67,1583,-33],[51,1560,-25]],
 [[65,1624,57],[76,1614,40],[78,1604,24],[69,1600,19],[63,1586,23],[60,1575,26]]
];
const left=[
 [[51,1654,52],[70,1628,36],[72,1622,11],[76,1630,-12],[74,1627,-25],[73,1604,-44]],
 [[56,1652,65],[71,1625,41],[76,1615,24],[69,1618,10],[66,1624,-4],[64,1630,-18]],
 [[62,1636,46],[72,1617,35],[74,1609,24],[65,1604,21],[62,1595,24],[60,1577,25]]
];
const back=[
 [[56,1634,-36],[73,1611,-34],[70,1584,-27],[61,1569,-15],[56,1563,-8],[50,1550,-4]],
 [[53,1624,-50],[69,1601,-39],[66,1576,-32],[58,1561,-23],[50,1550,-14],[43,1541,-12]],
 [[54,1606,-57],[62,1580,-45],[56,1559,-35],[48,1551,-25],[43,1542,-17],[39,1536,-22]],
 [[45,1605,-63],[57,1582,-51],[54,1557,-43],[44,1543,-34],[37,1534,-24],[29,1523,-27]],
 [[51,1615,-66],[59,1582,-56],[53,1555,-51],[41,1540,-42],[34,1531,-35],[27,1522,-34]],
 [[31,1609,-69],[46,1583,-64],[39,1550,-53],[30,1538,-43],[24,1528,-38],[19,1518,-35]],
 [[20,1595,-68],[32,1573,-66],[28,1550,-57],[19,1538,-46],[13,1529,-39],[8,1512,-36]],
 [[30,1574,-64],[39,1556,-50],[39,1544,-41],[30,1535,-37],[26,1520,-36],[22,1509,-35]]
];
function sample(path,t){
 const n=t*(path.length-1),j=Math.min(Math.floor(n),path.length-2),u=n-j;
 const a=path[Math.max(0,j-1)],b=path[j],c=path[j+1],d=path[Math.min(j+2,path.length-1)];
 return b.map((x,i)=>x+(c[i]-x)*u*u*(3-2*u)+.5*u*(1-u)*((1-u)*(c[i]-a[i])-u*(d[i]-x)));
}
function templeTufts(side){
 const result=[],{sin,cos,PI}=Math;
 const guides=side>0?right:left;
 for(const [i,path] of [...guides,...back].entries()){
  const nape=i>=guides.length,vertical=nape||i===guides.length-1;
  for(let j=0;j<15;j++){
   const phase=2.39996*j+i*5+side,f=sin(phase),fan=cos(phase);
   const vertices=[],triangles=[];
   const fine=j>=8;
   for(let n=0;n<=28;n++){
    const t=n/28,arc=sin(t*PI),bend=sin(phase+6*t);
    const [x,y,z]=sample(path,t);
    const width=(fine?.21+.11*fan**2:.95+.54*f)*(nape?1-.98*t**3:1-.98*t**2);
    const spread=fan*(2.25+1.8*arc)+1.5*bend+f*t*t*4;
    const tuck=nape?smooth((1607-y)/42)*smooth((y-1495)/25):0;
    const px=x+f*(1.2+1.4*arc)+bend*1.1+(fine?1.1:0)-8.4*tuck;
    const py=y+(vertical?4*f+1.2*bend:spread)+(nape?4.8*fan*t*t:0);
    const pz=z+(vertical?spread:fan*4+1.5*bend)+(nape?3.6*sin(7*t+phase*.2):0);
    for(let l=0;l<3;l++){
     const edge=l-1,delta=width*edge,q=vertices.length;
     vertices.push([1.687+side*(px+(1-edge*edge)*width*.6),
      py+(vertical?.48*delta:delta),pz+(vertical?delta:.48*delta)]);
     if(n&&l)triangles.push([q-4,q-3,q],[q-4,q,q-1]);
    }
   }
   if((vertical?1:-1)*side<0)for(const face of triangles)face.reverse();
   result.push({name:'Hair guide '+side+' '+i+' '+j,kind:'hair',layer:'hair',
    finish:nape?(j%6===2?'umber':'nape'):fine?(j%3?'silk':'glint'):'fringe',vertices,triangles});
  }
 }
 return result;
}

// Short overlapping locks over the occiput. Keep the roots inside
// the crown. Travel around the curve of the skull before turning
// inward at the collar. A few narrow fibres run past each cluster.
function backLocks(){
 const locks=[],{sin,cos,PI}=Math;
 for(let j=0;j<110;j++){
  const u=(j*.618034)%1,f=2*u-1,bend=sin(4*j),fine=j>=65;
  const vertices=[],triangles=[];
  for(let n=0;n<=22;n++){
   const t=n/22,fan=sin(t*PI);
   const w=(fine?.38:1.75+.72*bend)*(1-.97*t**4);
   const x=1.687+f*(53-11*t)+3*fan*sin(8*f+5*t)+3*t*sin(j+7*t);
   const y=1600-61*t+4*cos(3*j)+t*(6*f*f+3*sin(13*f)-4*(fine?1:0));
   const z=-65+19*t-7*fan+f*f*14+2*sin(15*f+7*t)+2*bend;
   for(let k=-1;k<=1;k++){
    const q=vertices.length;
    vertices.push([x+k*w,y,z+k*w*f*.65+(k*k-1)*w*.7]);
    if(n&&k>-1)triangles.push([q-4,q-3,q],[q-4,q,q-1]);
   }
  }
  locks.push({name:'Hair guide back '+j,kind:'hair',layer:'hair',
   finish:j%5===0?'umber':'nape',vertices,triangles});
 }
 return locks;
}
