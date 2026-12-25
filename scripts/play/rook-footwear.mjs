// Studio Rook. Boot sections are measured in standing millimetres.
// Each row starts at the toe and advances along the outside of the foot.
import {modelPoint} from './studio-volume.mjs';
import {finishBoot} from './rook-hems.mjs';
const mix=(a,b,t)=>a+t*(b-a);
function smooth(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
const columns=42;
// Left and right donor boots, indexed by the sign of their standing X.
// Ten periodic stations each shift the lower and upper rings sideways
// and forward in mm. Then come the toe, heel and side height corrections.
// The final row holds the bottom and bead offsets and width changes,
// longitudinal shifts, transverse slopes, welt heights and instep heights.
const controls=[
 [[-2,-4,4,7],[-4,-6,6,2],[5,-14,4,-2],[6,-1.5,5,-7],[4,2,-2,-4.5],[-2,-7,0,0],[-5,2,0,-3],[-3,11,-4,-3.5],[-5,4,-5,-7.5],[7,-4,2,-1.5],[-5,-1,-3],[-3,5,-3,5,0,-5,4,0,-4,4.5,5,-1,1.5,1,-1.5,-3,-1,0]],
 [[6,-8,7,8],[4,-3,4,3],[2,-14,2,0],[6,-5.5,-2.5,-1],[2,2,1,-4],[0,-7,5,0],[-4,8,5,-2],[-1,8.5,-1,-1],[-8,2.5,-4,-5],[4,0,0,-4],[0,-4,-2],[-2,5,-5,5,2,-3,2,2,0,-1,3,-4,0,0,-3,0,0,0]]
];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const unit=a=>{
 const len=Math.hypot(...a);
 if(!(len>1e-12))throw Error('Degenerate footwear normal');
 return a.map(v=>v/len);
};

export function bootRings(d){
 const side=Math.sign(d.pos[0]),m=d.obj.m;
 if(!side||!d.scale.every(v=>v===1)||m.p.length!==181260||m.swatch!=='rear'||!m.openCloth)throw Error('Expected a fitted boot');
 const fit=controls[side<0?0:1];
 const points=Array.from({length:14},(_,r)=>Array.from({length:columns},(_,i)=>{
  const k=r===13?(12*columns+i)*18+(side<0?12:15):(r*columns+i)*18;
  return modelPoint(d,k,[]);
 }));
 const rings=points.map((row,r)=>row.map(([x,y,z],i)=>{
  const around=k=>.25*(row[(i+41)%42][k]+row[(i+1)%42][k])+.5*row[i][k];
  const rocker=smooth(115,158,z),arc=smooth(-45,-14,z)*smooth(77,22,z);
  if(r<=5){
   y=[2,5,10,14,17,20][r]+smooth(5,2,r)*rocker*.85+
    arc*[7,6,3,2,1,1][r]+smooth(-12,-96,z)*r*.45;
  }else y=mix(y,around(1),.68*smooth(12,10,r));
  x=mix(x,around(0),.59*smooth(13,10,r));
  z=mix(z,around(2),.5*smooth(13,10,r));
  const lower=smooth(8,3,r),upper=smooth(4,9,r)*smooth(12,9,r);
  for(let j=0;j<10;j++){
   const dist=Math.abs(i*10/42-j);
   const u=Math.exp(-(Math.min(dist,10-dist)**2)*1.65);
   const [a,b,c,dz]=fit[j];
   x+=side*u*(a*(lower+.37*upper)+c*upper);
   z+=u*(b*(lower+.37*upper)+dz*upper);
  }
  const t=Math.cos(i/42*Math.PI*2);
  const toe=smooth(.15,.85,t),heel=smooth(-.2,-.88,t);
  y+=smooth(4,7,r)*smooth(11,8,r)*(toe*fit[10][0]+heel*fit[10][1]+(1-toe-heel)*fit[10][2]);
  {
   const sole=smooth(4,0,r),heelHeight=smooth(0,2,r)*smooth(4,2,r);
   const front=smooth(-24,90,z);
   const width=Math.sin(i*Math.PI/21);
   const u=fit[11];
   x+=side*(sole*(u[0]+u[1]*width+u[2]*front+u[3]*front*width)+heelHeight*(u[4]+u[5]*width+u[6]*front+u[7]*front*width));
   z+=sole*mix(u[8],u[9],front)+heelHeight*mix(u[10],u[11],front);
   y+=smooth(4,6,r)*smooth(10,7,r)*(width*mix(u[12],u[13],front));
   y+=smooth(0,3,r)*smooth(6,4,r)*(mix(u[14],u[15],front));
   y+=smooth(5,8,r)*smooth(11,9,r)*(mix(u[16],u[17],front));
  }
  return [x,y,z];
 }));
 // Ease the leather from the toe box into the pitched tongue. The
 // ankle remains exactly on its fitted seam inside the trouser cuff.
 for(let pass=0;pass<4;pass++){
  const prev=rings.slice();
  for(let r=6;r<=11;r++){
   rings[r]=prev[r].map((q,i)=>{
    const a=prev[r][(i+41)%42],b=prev[r][(i+1)%42];
    const low=prev[r-1][i],high=prev[r+1][i];
    const w=r===6||r===11?.23:.48;
    return q.map((x,k)=>mix(x,.29*(a[k]+b[k])+.21*(low[k]+high[k]),w));
   });
  }
 }
 // Keep the bevel on the underside of the welt. A fitted ring must not
 // overhang the next by a full tread width.
 for(let i=0;i<columns;i++){
  const sideAngle=2*Math.PI*i/columns;
  const along=Math.sin(sideAngle),forward=Math.cos(sideAngle);
  for(const axis of [0,2]){
   const center=.24*rings[0][i][axis]+.32*rings[2][i][axis]+.44*rings[4][i][axis];
   const normal=axis===0?along*side:forward;
   for(let r=0;r<5;r++)rings[r][i][axis]=mix(rings[r][i][axis],center+normal*[-1.6,.8,1.25,.8,.6][r],.64);
  }
 }
 return rings;
}

// Recut the underside in short strips across the sole. A single fan
// from the toe spanned the entire arch and cut through the leather.
export function fitFootwear(draws){
 const boots=draws.filter(d=>d.key.includes('arrival boot '));
 if(boots.length!==2||!boots.some(d=>d.pos[0]<0)||!boots.some(d=>d.pos[0]>0))
  throw Error('Expected both standing boots');
 // Keep the source pair intact if either shoe would have folded.
 const fitted=boots.map(d=>{
  const copy={...d,obj:{m:d.obj.m}};
  rebuild(copy);
  return copy.obj.m;
 });
 boots.forEach((d,i)=>d.obj.m=fitted[i]);
}

function rebuild(d){
 const side=Math.sign(d.pos[0]),rings=bootRings(d);
 const p=[],n=[],c=[],e=[],uv=[],panelUV=[];
 const point=(i,j)=>rings[j][(i+columns)%columns];
 const local=v=>d.basis.map(axis=>axis.reduce((s,x,k)=>s+x*(v[k]/1000-d.pos[k]),0));
 const dir=v=>d.basis.map(axis=>axis.reduce((s,x,k)=>s+x*v[k],0));
 const rubber=[.175,.155,.14],edge=[.32,.28,.25],welt=[.365,.299,.262],leather=[.30,.257,.23];
 function vertex(q,normal,color,tint){
  p.push(...local(q));n.push(...dir(normal));e.push(0);c.push(...color);uv.push(-1,-1);
  panelUV.push(...tint);
 }
 const normal=(i,r)=>{
  const u=sub(point(i+1,r),point(i-1,r));
  const v=sub(point(i,Math.min(13,r+1)),point(i,Math.max(0,r-1)));
  return unit(cross(u,v)).map(x=>x*side);
 };
 for(let r=0;r<13;r++)for(let i=0;i<columns;i++){
  const a=point(i,r),b=point(i+1,r),h=point(i,r+1),g=point(i+1,r+1);
  const q=[a,b,h,g];
  const u=cross(sub(b,a),sub(g,a)),v=cross(sub(g,a),sub(h,a));
  if(!(u.reduce((s,x,k)=>s+x*v[k],0)>0))throw Error('Folded leather at '+r+'/'+i);
  const color=r<2?rubber:r===2?edge:r<5?welt:leather;
  for(const k of side>0?[0,1,3,0,3,2]:[0,3,1,0,2,3]){
   const col=i+(k%2),row=r+(k>>1);
   const u=col-(i>=21?42:0);
   vertex(q[k],normal(col,row),color,[(u+22)/44,((row-4)/10+(side>0?1:0))/2,r<5?0:.84]);
  }
 }
 function panel(a,b,h,up){
  const axis=unit(cross(sub(b,a),sub(h,a)));
  if(!(up*axis[1]>0))throw Error('Inverted boot cap');
  for(const q of [a,b,h])vertex(q,axis,rubber,[0,0,0]);
 }
 const floor=(a,b,c)=>side<0?panel(a,b,c,-1):panel(a,c,b,-1);
 for(let i=0;i<21;i++){
  const a=point(i,0),b=point(i+1,0),g=point(-i-1,0),h=point(-i,0);
  if(i!==20)floor(a,b,g);
  if(i)floor(a,g,h);
 }
 const top=[0,1,2].map(k=>rings[13].reduce((s,q)=>s+q[k]/42,0));
 for(let i=0;i<columns;i++)panel(top,point(i,13),point(i+side,13),1);
 finishBoot(d,{p,n,c,e,uv,panelUV},true);
 d.obj.m.swatch='leather';
}

// Fixed materials for both boots. Parameterize the leather in the same
// section coordinates used by the welt and eyelet builder. Put the cut
// at the back of the heel, under the reinforcing strip.
function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y),u=smooth(0,1,x-a),v=smooth(0,1,y-b);
 const value=(i,j)=>{
  let z=Math.imul(i,151261303)+Math.imul(j,374761393);
  z=Math.imul(z^z>>>13,1274126177);
  return ((z^z>>>16)>>>0)/4294967296-.5;
 };
 return mix(mix(value(a,b),value(a+1,b),u),mix(value(a,b+1),value(a+1,b+1),u),v);
}
const bell=(x,w)=>Math.exp(-((x/w)**2));
export function bootLeather(){
 const w=1152,h=768,pixels=new Uint8ClampedArray(4*w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x+.5)*44/w-22,v=(y%384+.5)*10/384+4;
  const t=Math.abs(u),front=smooth(10,4,t),side=smooth(6,10,t)*smooth(19,15,t);
  const scuff=noise(x/37,y/31),fold=noise(x/97,y/85),pore=noise(x*.83,y*.95);
  const dust=noise(x/6,y/8),crease=noise((x+fold*13)/48,(y+fold*40)/6);
  const tongue=smooth(2.1,1.64,t)*smooth(7.15,7.58,v);
  const cap=front*smooth(6.96,6.67,v);
  const wear=(cap+.35*side)*smooth(-.1,.37,scuff+.56*dust);
  const ridges=Math.abs(noise(x/51,(y+26*fold+4*dust)/3));
  const scratch=bell(ridges,.021)*smooth(.04,.4,noise(x/31,y/8))*(.5+wear);
  const grain=20*fold+15*scuff+12*dust+27*pore+11*crease+34*scratch;
  const seam=Math.min(Math.abs(v-6.78-.025*t)+Math.max(0,t-5.8),
    Math.abs(t-2.05)+Math.max(0,7.4-v),Math.abs(t-19.8));
  const rolled=front*smooth(7.2,6.9,v)*bell(v-6.04,.68);
  const counter=t-13.3-1.75*smooth(5.1,10.5,v);
  const cuff=smooth(7.2,10.6,v);
  const value=grain+13*wear+10*rolled+6*cap-19*tongue+3*side
   -10*cuff-10*smooth(.05,.3,counter)+9*bell(counter-.28,.14)
   -13*bell(counter,.1)-10*bell(v-7.47+.12*t,.065)*front
   -31*bell(seam,.068)+11*bell(seam-.13,.06)-13*bell(v-5,.22)
   -11*smooth(9.4,11,v)-9*bell(t-20.8,.95);
  const i=4*(y*w+x);
  pixels[i]=73+value;pixels[i+1]=59+.87*value;pixels[i+2]=53+.8*value;pixels[i+3]=255;
 }
 return {w,h,pixels};
}
