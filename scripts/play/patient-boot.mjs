// Patient 01. Both shoes are built in the standing frame. The boot
// points out slightly farther at the toe, following the foot under it.
import {grid,cord} from './tailor-coat.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {rounded} from './patient-skin.mjs';
const {PI,abs,sin,cos,min,max}=Math;
const tau=2*PI,clamp=t=>min(1,max(0,t)),step=t=>clamp(t)**2*(3-2*clamp(t));
const power=(x,p)=>Math.sign(x)*abs(x)**p;
const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
// Height, half width, back, front, cross-section exponent
const upper=[
 [20,55,-131,140,.64],[31,56,-132,139,.64],[44,56,-131,137,.64],
 [55,55,-130,131,.65],[63,54,-129,119,.67],[71,53,-128,89,.69],
 [79,51,-128,57,.73],[90,47,-127,33,.78],[101,44,-126,16,.84],
 [116,41,-125,4,.86],[132,40,-124,-5,.87],[153,40,-123,-8,.90],
 [186,40,-122,-9,.93]
];
function shift(z){
 return 126+.157*(z+60);
}
function outline(s,a,y,pad=0){
 const [r,rear,front,e]=patternRow(upper,y);
 const z=(rear+front)/2+((front-rear)/2+pad)*power(cos(a),e);
 const heel=step((-z-21)/80)*step((110-y)/54);
 const x=shift(z)+(r+pad-9.2*heel)*power(sin(a),e);
 return [x*s,y,z];
}
function floor(z){
 return 2*step((z-112)/30);
}
function arch(z){
 return 10*step((z+62)/13)*step((-z+7)/30);
}
function edge(s,a,y,pad=0){
 const [x,,z]=outline(s,a,20,pad);
 return [x,y+floor(z)+arch(z)*step((21-y)/16),z];
}
function ring(name,kind,s,n,rows,point,cap=''){
 const m=grid(name+' '+s,kind,'boots',n,rows,point,s<0);
 const id=j=>n*Math.floor(j/(n+1))+(j%(n+1))%n;
 m.triangles=m.triangles.map(t=>t.map(id));
 m.vertices=m.vertices.filter((p,i)=>i%(n+1)!==n);
 for(const end of cap){
  const offset=end==='b'?0:n*rows;
  const centre=[0,1,2].map(i=>m.vertices.slice(offset,offset+n).reduce((sum,p)=>sum+p[i],0)/n);
  const k=m.vertices.push(centre)-1;
  for(let i=0;i<n;i++){
   const t=[k,offset+i,offset+(i+1)%n];
   if((end==='b')===(s>0))t.reverse();
   m.triangles.push(t);
  }
 }
 return m;
}
function makeBoot(s,add){
 add(ring('Boot leather','hide',s,88,58,(u,v)=>outline(s,tau*u,20+v*161)));
 const soleRows=[[4.8,1.4],[6,3],[9,3.4],[11,3.6],[12,3],[16,3.4],[18,3],[21,1],[22,0]];
 // A hollow band under the arch leaves distinct heel and forefoot
 // bearing surfaces. Recessed shoulders on each lug break the tread.
 add(ring('Outsole','rubber',s,88,soleRows.length-1,(u,v)=>{
  const [y,pad]=soleRows[Math.round((soleRows.length-1)*v)];
  return edge(s,tau*u,y,pad);
 },'t'));
 const insole=ring('Sole underside','rubber',s,88,11,(u,v)=>{
  const [x,,z]=edge(s,tau*u,4.8,1.4);
  const depth=(1-.95*v)*z;
  return [x*(1-.95*v)+shift(0)*s*.95*v,4.8+floor(depth)+arch(depth),depth];
 });
 for(const t of insole.triangles)t.reverse();
 const base=insole.vertices.push([s*shift(0),4.8+arch(0),0])-1;
 for(let i=0;i<88;i++){
  const t=[base,968+i,968+(i+1)%88];
  insole.triangles.push(s>0?t.reverse():t);
 }
 add(insole);
 add(ring('Welt','weltBoot',s,88,4,(u,v)=>edge(s,tau*u,17+6*v,3.5+sin(v*PI))));
 const tube=(name,kind,n,f,r)=>add(cord(name+' '+s,kind,'boots',sample(n,f),r));
 tube('Welt cord','bootThread',120,u=>edge(s,tau*(.003+.994*u),21,4.4),.88);
 // The stitched cap wraps over the toe and sits ahead of the tongue.
 const shell=(name,kind,from,to,top,lift,cut)=>{
  const raw=grid(name+' '+s,kind,'boots',52,25,(u,v)=>{
   const a=from+u*(to-from),y=21+v*(top(a)-21);
   const [x,,z]=outline(s,a,y,lift);
   return [x,y+lift*step((z-6)/94)*step((y-43)/26),z];
  },s<0);
  const part=cut?trimPanel(raw,cut):raw;
  add(part);
  return part;
 };
 const cap=shell('Toe cap','cap',-1.48,1.48,()=>85,2.1,(x,y,z)=>z-94+.001*(x*s-146)**2);
 const line=cap.vertices.filter(([x,y,z])=>Math.abs(z-94+.001*(x*s-146)**2)<.25&&y>22);
 // Trace the highest point across the cap, then the steep sides.
 line.sort((a,b)=>Math.atan2(s*a[0]-146,a[1]-21)-Math.atan2(s*b[0]-146,b[1]-21));
 const edgePoints=[];
 for(const p of line)if(!edgePoints.length||Math.hypot(...p.map((v,k)=>v-edgePoints.at(-1)[k]))>2)edgePoints.push(p);
 add(cord('Toe piping '+s,'bootEdge','boots',edgePoints,1.42));
 add(cord('Toe stitching '+s,'bootThread','boots',edgePoints.map(([x,y,z])=>[x,y+.82,z+1.63]),.88));
 const backTop=a=>66+19*sin(a)**2;
 shell('Heel counter','counter',1.96,tau-1.96,backTop,2.2);
 tube('Heel thread','bootThread',56,u=>{
  const a=1.96+u*(tau-3.92);
  return outline(s,a,backTop(a)-2.8,2.55);
 },.85);
 tube('Heel tape','bootEdge',30,u=>outline(s,PI,22+u*62,2.3),1.7);
 const tongue=(a,t,lift)=>outline(s,a,74+41*t,lift);
 add(grid('Tongue '+s,'tongue','boots',16,22,(u,v)=>tongue((u-.5)*.93,v,2.24),s<0));
 for(const d of [-1,1]){
  const quarter=(u,v,lift=2.46)=>{
   const a=(.245+u*1.68)*d;
   const lower=74-51*step((u-.08)/.76)+3.5*sin(PI*u);
   return outline(s,a,lower+v*(132-lower),lift);
  };
  add(grid('Quarter '+d+' '+s,'quarter','boots',37,24,quarter,d*s<0));
  tube('Quarter trim '+d,'bootEdge',48,u=>quarter(u,.014,2.7),1.12);
  tube('Quarter sewing '+d,'bootThread',48,u=>quarter(u,.039,3.03),.72);
  tube('Facing '+d,'bootEdge',32,v=>quarter(.006,v*.75,3.23),1.4);
  for(const [j,y] of [78,89,101].entries()){
   const [x,,z]=outline(s,d*.359,y,3.2);
   // The three visible eyelets on each facing slope with the instep.
   const tilt=[2.4,1.78,1.27][j];
   const radius=[4.2,4.2,3.68,2.18,2.06],rise=[-1,1.1,1.65,1.61,-1.6];
   const forward=Math.hypot(1,tilt);
   add(ring('Eyelet '+d+' '+j,'grommet',s,18,4,(u,v)=>{
    const k=Math.round(v*4),r=radius[k],h=rise[k],dy=r*cos(tau*u),dx=r*sin(tau*u);
    return [x-s*dx,y+(dy+tilt*h)/forward,z+(-dy*tilt+h)/forward];
   }));
  }
 }
 // Follow the raised tongue with two opposed runs and a short bottom tie.
 const lace=(j,d,u)=>{
  const y=78+11*j+(j===2?0:u*(11+j)),a=.359*d*(1-2*u);
  return outline(s,a,y,3.3+sin(PI*u)*(j===2?3.4:d<0?2.4:7.3));
 };
 for(const d of [1,-1])for(let j=0;j<2;j++)tube('Lace '+j+' '+d,'lace',26,u=>lace(j,d,u),1.87);
 tube('Top lace','lace',24,u=>lace(2,1,u),1.96);
 add(ring('Heel block','heelBlock',s,44,4,(u,v)=>{
  const a=tau*u,z=-96+(31+2*v)*power(cos(a),.48);
  return [s*(shift(z)+(41+3*v)*power(sin(a),.62)),2.15+5.95*v,z];
 },'bt'));
 for(const [i,z] of [-114,-99,-84,-71,-17,0,17,34,51,68,85,102,119,132].entries()){
  const heel=i<4,width=[34,41,42,41,46,49,53,54,54,53,50,46,37,23][i];
  const half=i===3?4:i===13?5:6;
  for(const d of [-1,1]){
   const tread=ring('Tread '+i+' '+d,heel?'heel':'tread',s,12,3,(u,v)=>{
    const a=u*tau,frac=.9+.1*step(2*v),x=width*(power(sin(a),.49)*.46*frac+.53*d);
    const depth=z+half*power(cos(a),.5)*frac+2.2*(abs(x)/width-.5);
    return [s*(shift(depth)+x),floor(depth)+arch(depth)+(heel?4.18:6.25)*v,depth];
   },'bt');
   add(tread);
  }
 }
}
export function patientBoots(){
 const all=[];
 for(const s of [-1,1])makeBoot(s,m=>all.push(rounded(m)));
 return all;
}
