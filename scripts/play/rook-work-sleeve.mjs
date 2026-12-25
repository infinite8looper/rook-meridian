// Motor pool costume variation. Extend the actual right pattern at its
// last intact ring. All dimensions here are in study millimetres.
export function lowerWorkSleeve(asset){
 const {joints}=asset,elbow=joints['right-elbow'].xyz,wrist=joints['right-wrist'].xyz;
 const model=asset.model=asset.model.filter(m=>!/^Turned (cuff|lining|seam)|^Lining fold/.test(m.name));
 const sleeve=model.find(m=>m.name==='Right sleeve'),n=sleeve.segments;
 const d=wrist.map((x,i)=>x-elbow[i]),span=Math.hypot(...d);
 const unit=v=>v.map(x=>x/Math.hypot(...v));
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 const axis=unit(d),lateral=unit(cross([0,0,1],axis)),front=cross(axis,lateral);
 const {cos,sin,PI,exp}=Math,turn=2*PI;
 const bell=x=>exp(-x*x);
 const mix=(x,y,t)=>x+(y-x)*t;
 const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
 // The sleeve bunches on the inside of the elbow. Carry the two long
 // compression ridges diagonally, then pack the slack behind the cuff.
 function radius(s,a){
  const t=s/span;
  let r=60-15*ease(t)+1.5*cos(2*a+.7)+1.1*sin(3*a+6*t);
  const crease=(x,w)=>bell((s-x)/w);
  r+=6*crease(32+15*cos(a-.55),11)-4*crease(47+14*cos(a-.6),8)
    +4*crease(76+25*sin(a+.2),15)-3*crease(112-17*cos(a),9)
    +3*crease(135-25*cos(a-.34),12)+6*crease(163+14*sin(2*a),8)
    -3*crease(176+11*sin(2*a),7)+4*crease(186+7*sin(3*a),8);
  // Flatten the bearing side of the coat on the worktop.
  const load=ease((-cos(a-1+.45*t)-.36)/.64);
  return mix(r-load*Math.max(0,r-51),42,ease((s-span+64)/22));
 }
 function at(s,a,r){
  const t=s/span;
  return elbow.map((v,i)=>v+d[i]*t+r*(cos(a)*lateral[i]+sin(a)*front[i]));
 }
 function part(name,kind){
  const item={name,kind,layer:'jacket',vertices:[],triangles:[]};
  model.push(item);return item;
 }
 function bridge(item,j,width,wrap=true){
  for(let k=0;k<width-Number(!wrap);k++){
   const a=j+k,b=j+(k+1)%width;
   item.triangles.push([a,b,b+width],[a,b+width,a+width]);
  }
 }
 const start=sleeve.vertices.length-n;
 for(let row=1;row<=80;row++){
  const s=mix(-29,span-40,row/80);
  for(let k=0;k<n;k++){
   const a=turn*k/n,base=sleeve.vertices[start+k],p=at(s,a,radius(s,a));
   sleeve.vertices.push(p.map((v,j)=>mix(base[j]+(s+29)*axis[j],v,ease(row/17))));
  }
  bridge(sleeve,start+(row-1)*n,n);
 }
 // A rolled edge with an underside remains visible from the key camera.
 const cuff=part('Lowered cuff','trim'),cuffN=n*2;
 function onCuff(s,a,r=0){
  return at(span+s+2*sin(a-.8),a,43.5-.07*s+1.5*cos(2*a+.55)+1.3*cos(a+.6)+r);
 }
 for(const [s,r] of [[-52,-6],[-53,-1],[-52,1],[-50,2],[-47,2],[-46,0],[-43,0],[-39,1],[-27,0],[-13,1],[-10,.3],[-9,2],[-6,2],[-4,1],[-3,-1],[-4,-4],[-6,-4.5]]){
  const j=cuff.vertices.length;
  for(let k=0;k<cuffN;k++)cuff.vertices.push(onCuff(s,k*turn/cuffN,r));
  if(j)bridge(cuff,j-cuffN,cuffN);
 }
 // Build the seam, binding and topstitch along the cut, with independent
 // dye and width. Lift only the cord above the adjoining leather.
 function cord(name,kind,steps,point){
  const m=part(name,kind);
  for(let i=0;i<=steps;i++){
   for(let j=0;j<6;j++)m.vertices.push(point(i/steps,turn*j/6));
   if(i)bridge(m,(i-1)*6,6);
  }
 }
 for(const y of [-43,-13]){
  cord('Cuff stitch '+y,'waxed',96,(t,u)=>onCuff(y+.56*sin(u),turn*t,1+.56*cos(u)));
 }
 for(const side of [0,-1,1]){
  const size=side?.62:1.8;
  cord('Right sleeve piping '+side,side?'waxed':'binding',76,(t,u)=>{
   const s=18+(span-68)*t,a=-.53+.26*t+.08*sin(t*4)+(side*3.2+size*sin(u))/54;
   return at(s,a,radius(s,a)+.4+size*cos(u));
  });
 }
 // The dark gusset follows the wrist opening. Leave extra room for
 // the thick side of the admission band on the outside of the arm.
 const lining=part('Cuff gusset','lining');
 for(const [s,t] of [[-6,0],[-7,.28],[-9,.6],[-12,1],[-15,1],[-27,1],[-42,1],[-50,.65]]){
  const j=lining.vertices.length;
  for(let k=0;k<cuffN;k++){
   const a=turn*k/cuffN,p=onCuff(s,a,-4.5);
   const radius=34.5+7.5*ease((cos(a+.7)-.29)/.64)+.65*cos(21*a);
   const inner=at(span+s,a,radius);
   lining.vertices.push(p.map((v,i)=>mix(v,inner[i],t)));
  }
  if(j)bridge(lining,j-cuffN,cuffN);
 }
 const tab=part('Cuff strap','facing');
 for(let j=0;j<=14;j++){
  for(let i=0;i<=32;i++){
   const a=-1.52+1.62*i/32;
   tab.vertices.push(onCuff(-40+24*j/14,a,1.9+1.3*ease(Math.min(i,32-i,j,14-j)/2)));
  }
  if(j)bridge(tab,(j-1)*33,33,false);
 }
 for(const a of [-1.23,-.42]){
  const snap=part('Cuff stud '+a,'oldBrass');
  for(const [r,h] of [[7,1],[7,4],[6,5],[4,5],[3,4],[.2,4]]){
   const j=snap.vertices.length;
   for(let k=0;k<24;k++){
    const u=turn*k/24;
    snap.vertices.push(onCuff(-28+r*sin(u),a+r*cos(u)/50,h));
   }
   if(j)bridge(snap,j-24,24);
  }
  const cap=snap.vertices.length;
  snap.vertices.push(onCuff(-28,a,4));
  for(let k=0;k<24;k++)snap.triangles.push([cap-24+k,cap-24+(k+1)%24,cap]);
 }
}
