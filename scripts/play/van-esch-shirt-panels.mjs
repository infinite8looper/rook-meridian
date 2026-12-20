import {grid,cord} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {armLine,bell,cuff,hem,rise} from './van-esch-shirt.mjs';

export const tau=Math.PI*2;
export const line=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const mix=(x,y,u)=>x+(y-x)*u;
const add=(a,b)=>a.map((x,k)=>x+b[k]);
const unit=p=>p.map(x=>x/Math.hypot(...p));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
export function tailoring(parts,shell){
 const layer='coat';
 const depth=(map,accept)=>depthField({vertices:shell.vertices.map(map),triangles:shell.triangles},accept);
 const front=depth(p=>p),rear=depth(([x,y,z])=>[x,y,-z]);
 const face=(x,y,h=0)=>[x,y,front(x,y)+h],back=(x,y,h=0)=>[x,y,-rear(x,y)-h];
 const top=depth(([x,y,z])=>[x,z,y],p=>p[2]>1280);
 const flank=[-1,1].map(s=>depth(([x,y,z])=>[z,y,s*x],([,y,x])=>x>106&&x<176&&y>1030&&y<1110));
 const sides=[-1,1].map(s=>depth(([x,y,z])=>[z,y,s*x],p=>p[2]>172));
 function outer(s){
  const side=sides[s<0?0:1];
  return (z,y,h=0)=>[s*(side(z,y)+h),y,z];
 }
 function seam(name,path,r=.88,kind='thread'){
  parts.push(cord(name,kind,layer,path,r));
 }
 function cloth(name,kind,w,h,at,reverse=false){
  const m=grid(name,kind,layer,w,h,at,reverse);
  if(m.vertices.some(p=>!p.every(Number.isFinite)))throw Error('Outside coat on '+name+' '+m.vertices.find(p=>!p.every(Number.isFinite)));
  parts.push(m);
  return m;
 }
 // Fold edge returns back to the foundation. Keep their outer vertices
 // identical to those of the facing, including on both sides of the stand.
 function patch(name,kind,w,h,at,reverse=false){
  cloth(name,kind,w,h,(u,v)=>at(u,v,1),reverse);
  for(const edge of [0,1]){
   cloth(name+' side','fold',h,1,(v,t)=>at(edge,v,t),reverse===!!edge);
   cloth(name+' end','fold',w,1,(u,t)=>at(u,edge,t),reverse!==!!edge);
  }
 }
 // Pressed stepped fasteners, including inset lip, recessed centre and
 // a darkened well around the shank. Face along the local panel normal.
 function stud(name,p,n,r=7){
  const a=unit(n),b=unit(cross([0,1,0],a)),c=cross(a,b);
  const rows=[[1.18,-3],[1.19,.1],[.97,.5],[.94,2],[.84,3],[.68,2.8],[.61,2],[.45,2.45],[0,2.8]];
  const m=cloth(name,'bronze',20,8,(u,v)=>{
   const [d,h]=rows[Math.round(v*8)],t=u*tau;
   return p.map((x,i)=>x+r*((b[i]*Math.cos(t)+c[i]*Math.sin(t))*d+h*a[i]/7));
  });
  m.segments=20;
  m.strips=['patina','patina','bronze','glint','bronze','patina','bronze','stud'];
 }
 return {front,face,back,top,outer,flank,seam,cloth,patch,stud};
}

function pocket(g,label,place,width,y0,y1,reverse,tool,normal){
 const {patch,seam,stud}=g;
 const peak=(u,h)=>h*Math.max(0,1-Math.abs(2*u-1));
 const h=y1-y0;
 // A separate gusset connects the straighter bag face to the underlying
 // compound curve. Hold the working depth near the bend at the rib cage.
 function ease(x,y,d,t){
  const p=place(x,y,-.65);
  const axis=Math.abs(normal[0])===1?0:2;
  const sign=axis?1:normal[0];
  const k=axis?.84:.54;
  const course=axis?.943:1;
  const station=v=>sign*place(x*course,v,0)[axis];
  const warp=mix(station(y0),station(y1),(y-y0)/h);
  const floor=p[axis]*sign;
  p[axis]=sign*mix(floor,Math.max(floor+2,warp*k+floor*(1-k)+d*(axis?1:.79)),t);
  return p;
 }
 const panel=(u,v,t=1)=>{
  const x=(u-.5)*width*(1-.042*(1-v)**5);
  const y=mix(y0+9*rise((Math.abs(u-.5)-.38)/.12),y1,v);
  const ridges=bell((u-.32)/.041)+bell((u-.68)/.041);
  const depth=6+3*Math.sin(v*Math.PI)+6*rise((.19-Math.abs(u-.5))/.036)
   +1.25*ridges+1.8*Math.sin(v*11+u*6)*bell((v-.19)/.15);
  return ease(x,y,depth,t);
 };
 patch(label+' bellows','pocket',32,32,panel,reverse);
 for(const u of [.3,.7])seam(label+' crease',line(40,v=>panel(u,.024+v*.96)),1.29,'welt');
 for(const u of [.034,.32,.68,.966])seam(label+' tuck',line(40,v=>panel(u,.024+v*.96)),.76);
 seam(label+' base',line(40,u=>panel(.025+u*.95,.027)),1.2,'welt');
 const flap=(u,v,t=1)=>{
  const x=(u-.5)*width*1.05;
  const y=mix(y1-(tool?27:34)-(tool?0:peak(u,h>150?17:12)),y1+3+1.2*Math.cos(u*6),v);
  return ease(x,y,19-2*v+1.35*Math.sin(4*u+v),t);
 };
 patch(label+(tool?' pen welt':' shield flap'),'facing',32,12,flap,reverse);
 seam(label+' lip',line(32,u=>flap(u,.01)),1.8,'welt');
 for(const v of [.12,.84])seam(label+' saddle stitch',line(42,u=>flap(.04+.92*u,v)));
 for(const u of [.04,.96])seam(label+' turn',line(16,v=>flap(u,v)));
 for(const u of (tool?[.13,.87]:[.5]))stud(label+' snap',tool?panel(u,.7):flap(u,.315),normal,tool?4.7:7.4);
}

function instruments(g){
 const {patch,seam,stud}=g;
 // Local tool coordinates, negative X is Van Esch's left.
 const tool=(x,y,d)=>[-111+x,1290+y,111+.46*x-.165*y+d];
 const pen=(x,y,d)=>[-111+x,1290+y,109+.352*x-.226*y+d];
 function bar(name,kind,w,h,point,d,thick){
  patch(name,kind,w,h,(u,v,t)=>{
   const [x,y]=point(u,v);
   return tool(x,y,d+t*thick);
  });
 }
 for(const [i,pos] of [20,35].entries()){
  const at=v=>[pos-v*2,v*(i?67:56)-4];
  const path=(v,d)=>pen(...at(v),d);
  seam('Survey pen '+i,line(18,v=>path(v,10)),i?4:5,'ink');
  seam('Pen cap '+i,line(8,v=>path(.72+.28*v,10)),4.6,'stud');
  seam('Pen ring '+i,[path(.72,10),path(.77,10)],5,'glint');
  seam('Pen clip '+i,line(8,v=>path(.42+.45*v,14)),1.25,'steel');
 }
 const rail=(x,y)=>[x-14+.131*y,y-.131*x];
 bar('Vernier beam','steel',6,30,(u,v)=>rail(u*11-5,v*61-5),5,6);
 bar('Sliding depth guide','ink',3,24,(u,v)=>rail(u*2-3,v*48),11,1);
 for(let i=0;i<15;i++)seam('Etched scale',line(2,u=>tool(...rail(5-u*(i%4?2:4),i*3),11.2)),.42,'patina');
 bar('Caliper slide','steel',10,6,(u,v)=>rail(u*21-11,v*12+33),7,8);
 bar('Fixed jaw','steel',18,4,(u,v)=>rail(u*41-24,v*6+50),4,9);
 for(const s of [-1,1]){
  bar('Measuring beak','steel',4,8,(u,v)=>rail(s*(16+v*3)+u*5,v*11+55),4,8);
  bar('Gauge leg','steel',4,17,(u,v)=>rail(s*17+u*4,8+v*45),4,7);
 }
 stud('Thumb screw',tool(...rail(0,39),15),[-.35,0,1],3.6);
}

export function surveyPanels(g){
 const {face,back,top,outer,patch,stud,seam}=g;
 const strip=(name,kind,pt,w,h,reverse=false)=>{
  patch(name,kind,w,h,pt,reverse);
  for(const u of [.1,.9])seam(name+' seam',line(h,v=>pt(u,v,1)),.78);
 };
 strip('Button stand','facing',(u,v,t)=>face(-2+48*u,797+508*v,-.4+5.1*t),12,135);
 seam('Opening',line(130,v=>face(-4,797+507*v,1.6)),2.18,'lining');
 for(const y of [958,1057,1155,1257])stud('Coat button',face(19,y,5),[0,0,1],8.6);
 strip('Left facing','canvas',(u,v,t)=>face(-50+11*u,797+510*v,-.4+2*t),5,125);
 strip('Centre back','canvas',(u,v,t)=>back(-7+14*u,799+583*v,-.5+3*t),6,140,true);
 for(const s of [-1,1]){
  const name=s>0?'Right ':'Left ';
  const offset=(x,y,d)=>face(s*(108+x),y,d);
  pocket(g,name+'chest',offset,86,1174,s>0?1300:1286,s<0,s<0,[s*.47,0,1]);
  pocket(g,name+'skirt',(x,y,d)=>face(s*(106+x),y,d),102,876,1056,s<0,false,[s*.49,0,1]);
  strip(name+'rear dart','canvas',(u,v,t)=>{
   const x=s*(130+8*Math.cos(v*6)+9*u);
   return back(x,801+v*(583-37*(x/182.5)**2),-.5+2*t);
  },4,132,s>0);
  const band=(u,v,t)=>face(s*(51+u*98),1062+22*v+2*u,-.35+3*t);
  patch(name+'front waist tape','facing',32,8,band,s<0);
  for(const v of [.12,.88])seam(name+'waist stitch',line(32,u=>band(u,v,1)));
  const tail=(u,v,t)=>{
   const y=1062-2*u+(22+5*u)*v;
   const z=mix(face(148*s,y)[2],back(148*s,y)[2],u);
   const x=g.flank[s<0?0:1](z,y);
   return [s*(x+3.8*t-.4),y,z];
  };
  patch(name+'side waist tape','facing',46,9,tail,s<0);
  for(const v of [.12,.88])seam(name+'side stitch',line(46,u=>tail(u,v,1)));
  const side=outer(s);
  const sleeve=(z,y,d)=>side(armLine(y,s)[2]+z,y,d);
  pocket(g,name+'sleeve',sleeve,89,1190,1312,s>0,false,[s,0,0]);
  for(const z of [-14,-6])seam(name+'sleeve join',line(80,v=>sleeve(z,893+295*v,1.1)),1.2,z===-14?'welt':'thread');
  const bandAt=(z,d)=>side(z,cuff(s*289,z)+23,d);
  const strap=(u,v,t)=>{
   const z=armLine(871,s)[2]+(u-.5)*59;
   return add(bandAt(z,-.6+t*5),[0,(v-.5)*(22-8*u**7),0]);
  };
  patch(name+'cuff tab','facing',30,8,strap,s>0);
  for(const v of [.14,.86])seam(name+'tab hem',line(30,u=>strap(u,v,1)));
  stud(name+'cuff button',strap(.77,.5,1),[s,0,0],6.4);
  function board(u,v,t){
   const x=s*(113+101*u),z=-26+48*v-7*u;
   return [x,top(x,z)-.7+7*t,z];
  }
  patch(name+'shoulder board','facing',32,18,board,s>0);
  for(const v of [.095,.91])seam(name+'shoulder edge',line(35,u=>board(u,v,1)));
  stud(name+'epaulette stud',board(.17,.5,1),[s*.48,1,.05],8);
 }
 instruments(g);
 for(const s of [-1,1]){
  const shoulder=(u,v,t)=>{
   const x=s*(146+36*v+9*u),y=1181+223*v;
   return back(x,y,3.6*t-.5);
  };
  patch('Armhole facing','facing',4,68,shoulder,s>0);
  for(const u of [.05,.84])seam('Sleeve head join',line(50,v=>shoulder(u,v,1)),1.2,u>.5?'welt':'thread');
 }
 for(const s of [-1,1]){
  for(const a of [0,7])seam('Front armhole',line(62,v=>face(s*(146+30*v+a),1161+244*v,1)),1.3,a?'welt':'thread');
 }
 const belt=(u,v,t)=>back((u-.5)*298,1060+27*v+2*Math.sin(6*u),-.5+4*t);
 patch('Back waist tape','facing',96,9,belt,true);
 for(const v of [.12,.88])seam('Waist seam',line(96,u=>belt(u,v,1)));
 const yoke=(u,v,t)=>{
  const x=(u-.5)*365;
  return back(x,1385-37*(x/182.5)**2+v*10,-.5+3*t);
 };
 patch('Curved yoke','facing',110,5,yoke,true);
 for(const v of [.05,.73])seam('Back yoke stitch',line(110,u=>yoke(u,v,1)),1.1);
 for(const pt of [face,back]){
  for(const lift of [6,20])seam('Skirt hem',line(120,u=>{
   const x=(u-.5)*352,z=pt(x,803)[2];
   return pt(x,hem(x,z)+lift,1);
  }),1.15,lift===6?'welt':'thread');
 }
}

// Trace an actual cuff section by unrolling the arm, preserving the
// wrist offset and the sloping end of each sleeve at every height.
export function cuffBands(g,shell){
 for(const s of [-1,1]){
  const vertices=shell.vertices.map(([x,y,z])=>{
   if(s*x<201||y>935)return null;
   const [u,,v]=armLine(y,s),r=Math.hypot(x*s-u,z-v);
   return [44*Math.atan2(x*s-u,z-v),y-cuff(x,z),r];
  });
  const triangles=shell.triangles.filter(t=>t.every(k=>vertices[k]));
  const radius=depthField({vertices,triangles:triangles.filter(t=>{
   const a=t.map(k=>vertices[k][0]);
   return Math.max(...a)-Math.min(...a)<32;
  })});
  function edge(u,v,t){
   const angle=(u-.5)*tau,d=3+36*v;
   const r=radius(44*angle,d);
   let x,z,y=850+d;
   for(let i=0;i<4;i++){
    const [a,,b]=armLine(y,s);
    x=s*(a+(r+2.7*t-.75)*Math.sin(angle));
    z=b+(r+2.7*t-.75)*Math.cos(angle);
    y=d+cuff(x,z);
   }
   return [x,y,z];
  }
  const lookup=(u,v,t)=>{
   const p=edge(u,v,t);
   if(p.every(Number.isFinite))return p;
   const q=edge(u>.5?.982:.018,v,t);
   return [q[0]+(u-(u>.5?.982:.018))*s*-272,q[1],q[2]];
  };
  g.patch('Wrist band','facing',96,12,lookup,s<0);
  for(const v of [.08,.78,.92])g.seam('Cuff stitch',line(96,u=>lookup(u,v,1)),1.08,v===.78?'welt':'thread');
 }
}
