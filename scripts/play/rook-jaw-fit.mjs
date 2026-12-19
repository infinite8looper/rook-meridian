// One neutral, symmetric deformation in mm. Hair, collar and other
// clothing cannot supply contact points for the face or neck.
import {project} from './reference-tailor.mjs';
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const bell=x=>Math.exp(-x*x);
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;

// Outer pixel boundary on the segmented portrait. Horizontal scans stop
// at the throat. Vertical scans stop at the underside of the jaw.
function contour(loops,row,side,vertical=false){
 const i=vertical?0:1,j=1-i;
 let edge=-Infinity;
 for(const loop of loops)for(let k=0;k<loop.length;k++){
  const a=loop[k],b=loop[(k+1)%loop.length];
  if((a[i]>row)===(b[i]>row))continue;
  const t=(row-a[i])/(b[i]-a[i]);
  const at=a[j]+(b[j]-a[j])*t;
  if(!vertical||at<350)edge=Math.max(edge,side*at);
 }
 if(!Number.isFinite(edge))throw Error('Missing jaw boundary at '+row);
 return side*edge+.5+side*.5;
}

// A scan through projected edges yields subpixel support, even where
// there is no vertex on that row. Evaluate both independent profiles.
function support(points,edges,row,sign,vertical=false){
 let best=-Infinity;
 const i=vertical?0:1,j=1-i;
 for(const [l,r] of edges){
  const a=points[l],b=points[r];
  if((a[i]>row)===(b[i]>row))continue;
  const t=(row-a[i])/(b[i]-a[i]);
  const at=a[j]+(b[j]-a[j])*t;
  if(!vertical||at<350)best=Math.max(best,sign*at);
 }
 if(!Number.isFinite(best))throw Error('Missing head section '+row);
 return best*sign;
}

function smooth(samples,span,x){
 let w=0,d=0;
 for(const [at,v] of samples){
  const weight=bell((x-at)/span);
  w+=weight;d+=weight*v;
 }
 return d/(w+.06);
}

export function fitJaw(body,{views,detections}){
 const {cheek}=detections['face-1'];
 if(!cheek?.length)throw Error('No skin sections for jaw');
 const v=body.vertices.map(q=>q.slice());
 const mid=body.vertices[294][0];
 const front=views['face-1'];
 const sides=[3,5].map(i=>{
  const key='face-'+i,camera=views[key],s=Math.sign(camera.sin);
  if(Math.abs(camera.sin)!==1||camera.rollSin)throw Error('Level profile required');
  const loops=detections[key].contours;
  const depth=[],base=[];
  for(let row=249;row<=326;row+=2){
   const y=camera.level-(row+.5-camera.height/2)*(1-mid*s/8000)/camera.scale;
   depth.push([y,row+.5,contour(loops,row,s)]);
  }
  for(let z=85;z<=112;z+=3){
   const [x]=project(camera,[mid,1500,z]);
   base.push([z,x,contour(loops,x-.5,1,true)]);
  }
  return {camera,s,depth,base};
 });
 const edges=[];
 for(const f of body.triangles){
  if(f.every(i=>v[i][1]<1440)||f.every(i=>v[i][1]>1580))continue;
  for(let i=0;i<3;i++)if(f[i]<f[(i+1)%3])edges.push([f[i],f[(i+1)%3]]);
 }
 const history=[];
 // Iterative residuals are shared between views, never stored as a
 // separate camera warp. The original surface acts as the rest shape.
 for(let step=0;step<=4;step++){
  const p=v.map(q=>project(front,q));
  const breadth=cheek.map(([y,a,b])=>{
   const width=support(p,edges,y+.5,1)-support(p,edges,y+.5,-1);
   return [front.level-(y+.5-front.height/2)/front.scale,(b-a-width)/(2*front.scale)];
  });
  const profile=[],chin=[];
  for(const {camera,s,depth,base} of sides){
   const xy=v.map(q=>project(camera,q));
   for(const [y,row,target] of depth)
    profile.push([y,s*(target-support(xy,edges,row,s))/camera.scale]);
   for(const [z,x,target] of base)
    chin.push([z,(support(xy,edges,x,1,true)-target)/camera.scale]);
  }
  history.push(Object.fromEntries(Object.entries({breadth,profile,chin}).map(([key,set])=>
   [key,Math.sqrt(mean(set.map(([,e])=>e*e)))])));
  if(step===4)break;
  for(const [i,[x,y,z]] of body.vertices.entries()){
   if(y<1430||y>1572||Math.abs(x)>105)continue;
   const axis=mid*ease((y-1420)/75),u=x-axis;
   const lateral=ease((Math.abs(u)-22)/34)*ease((z+81)/46)*ease((103-z)/53);
   const cover=ease((105-Math.abs(x))/25)*ease((1570-y)/23)*ease((y-1440)/30);
   v[i][0]+=.62*Math.sign(u)*lateral*cover*smooth(breadth,13,y);
   const central=bell(u/26)*ease((z-34)/48);
   v[i][1]+=.58*bell(u/41)*ease((z-34)/48)*bell((y-1495)/23)*smooth(chin,10,z);
   v[i][2]+=.60*central*ease((1566-y)/13)*ease((y-1478)/15)*smooth(profile,7.5,v[i][1]);
  }
 }
 // Below the chin the visible throat sits between the jaw and the
 // shirt. Stop before the collar can become the forward contour.
 const throat=[];
 for(const {camera,s} of sides){
  const xy=v.map(q=>project(camera,q));
  for(let row=344;row<=366;row+=2){
   const y=camera.level-(row+.5-camera.height/2)*(1-mid*s/8000)/camera.scale;
   const target=contour(detections[camera.name].contours,row,s);
   throat.push([y,s*(target-support(xy,edges,row+.5,s))/camera.scale]);
  }
 }
 for(const q of v){
  const [x,y,z]=q;
  if(y<=1450||y>=1489||z<=26||z>=89)continue;
  const t=ease((y-1450)/17)*ease((1489-y)/8)*ease((z-26)/27)*ease((89-z)/18);
  q[2]+=t*bell((x-mid)/19)*Math.max(-7,Math.min(7,smooth(throat,6,y)));
 }
 return {body:{...body,vertices:v.map((p,i)=>p.map((x,k)=>x===body.vertices[i][k]?body.vertices[i][k]:+x.toFixed(3)))},history};
}
