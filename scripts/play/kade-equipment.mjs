// Hardware and sewing pattern for the Hearth arrivals portrait.
// Angles run around the body from the right arm towards the sternum.
export function equipment({s,side,sleeve,pants,boot,coat,seam,panel,mix,clamp,section,wrist}){
 const {sin,cos,PI,abs}=Math,T=2*PI,F=PI/2;
 const angle=a=>s>0?a:PI-a;
 function edge(name,layer,mat,path,r=1,n=36){seam(side+' '+name,layer,mat,path,r,n)}
 function patch(name,layer,mat,path,w=24,h=12,flip=false){
  return panel(side+' '+name,layer,mat,path,w,h,flip!==(s<0));
 }
 function band(name,layer,mat,surface,top,bottom,d){
  const path=(u,v)=>surface(angle(T*u),top(u)*(1-v)+bottom(u)*v,d);
  patch(name,layer,mat,path,64,8);
  for(const v of [0,1]){
   edge(name+' binding '+v,layer,'piping',u=>path(u,v),1.6,64);
   patch(name+' return '+v,layer,mat,(u,k)=>surface(angle(T*u),v?bottom(u):top(u),d*(1-k)-k),64,3,v===0);
  }
 }
 function stud(name,p,r,normal){
  patch(name,'band','rivet',(u,v)=>{
   const a=T*u,t=PI*v;
   return [p[0]+s*r*(cos(a)*sin(t)*sin(normal)+.55*cos(t)*cos(normal)),
    p[1]+r*sin(a)*sin(t),p[2]+r*(-cos(a)*sin(t)*cos(normal)+.55*cos(t)*sin(normal))];
  },12,7,true);
 }
 // Rolled collar with a split down to the slider. The lining has an
 // independent rim. Zipper teeth follow the folded edge up the throat.
 function collar(u,v){
  const a=F-u*T*.5,front=sin(a),tip=clamp(1-u*6);
  const high=1502-21*front-11*Math.max(0,front)-73*tip**1.25,low=1434-31*front-15*tip;
  const y=high+(low-high)*v;
  const p=coat(angle(a),y,2);
  const lip=[s*(73*cos(a)+4*tip),y,(front>0?92:62)*front+6-13*tip];
  const q=mix(lip,p,v**(front<0?2.1:3));
  const roll=4*sin(PI*v)-3.2*sin(3*PI*v)+1.34*sin(12*a+6*v)+.61*cos(23*a-7*v);
  return [q[0]+s*cos(a)*roll,y,q[2]+roll*front-4*clamp(-front)*sin(v*PI)];
 }
 patch('raised collar','jacket','twill',collar,56,15,true);
 patch('inner collar fold','jacket','lining',(u,v)=>mix(collar(u,v),[0,collar(u,v)[1]-3,0],.054),56,14);
 patch('rolled facing','jacket','piping',(u,v)=>mix(collar(u,0),[0,collar(u,0)[1]-3,0],v*.054),56,3);
 edge('folded collar','jacket','lining',u=>collar(u,.1),2.2,64);
 edge('collar top stitch','jacket','piping',u=>collar(u,.18),.87,76);
 edge('collar seam','jacket','twill',u=>collar(u,0),1.9,92);
 for(let i=0;i<53;i++)edge('collar stitch '+i,'jacket','piping',t=>{
  const p=collar((i+.67*t)/53,.112);
  return [p[0]+s*1.4,p[1]+.68,p[2]+.73];
 },.48,2);
 const thermal=(u,v)=>{
  const a=F-PI*u,t=sin(a);
  // The binding folds forward above the zipper. Trace a rounded V in
  // depth so a three-quarter view still shows the opening.
  const apex=clamp(1-3.4*u),fold=Math.exp(-((u/.158)**2));
  const depth=t>0?64+v*8+24*fold*(1-v):51+v*13;
  return [s*(56+v*42)*cos(a),1502-16*t-95*v-62*apex**1.59+2.7*apex*(1-apex),depth*t-1];
 };
 patch('thermal collar','shirt','lining',thermal,48,15,true);
 patch('thermal facing','shirt','lining',(u,v)=>thermal(u,1-v),48,15);
 edge('thermal binding','shirt','lining',u=>thermal(u,0),4.8,64);
 edge('thermal seam','shirt','twill',u=>thermal(u,.1),1.12,64);
 for(let j=0;j<42;j++){
  edge('knit rib '+j,'shirt','lining',t=>{
   const p=thermal(j/42,.24*t);
   return [p[0]+s*1.2,p[1],p[2]+1.1];
  },.48,4);
 }
 edge('lapel zip','jacket','lining',u=>collar(u*.20,.018),1.73);
 for(let i=0;i<25;i++)edge('lapel tooth '+i,'jacket','brass',v=>{
  const p=collar(i*.0084,.01+.088*v);
  return [p[0]-s*(3.9-3.7*v),p[1]+2.3,p[2]+2.1];
 },1.23,2);
 function zip(y,x,d){
  const p=coat(F,y,d);
  return [s*x,y,p[2]];
 }
 patch('zipper tape','jacket','lining',(u,v)=>zip(1395-438*v,u*9,3),4,97,true);
 for(const x of [4,10])edge('zipper welt '+x,'jacket','piping',t=>zip(1395-438*t,x,4),1.35,104);
 for(let i=0;i<88;i++)edge('zip tooth '+i,'jacket','brass',t=>zip(1391-4.94*i+s,4*t,5),1.14,1);
 const pull=(u,v)=>zip(1398-v*28,u*(6+2*v),10+v*2);
 patch('slider','jacket','brass',pull,4,10,true);
 edge('slider eye','jacket','brass',t=>zip(1387+7*cos(PI*t),4*sin(PI*t),15),2,9);
 // Darts converge at the waist. The seam carries on around the yoke.
 for(const offset of [0,.04]){
  edge('front princess seam','jacket','piping',t=>coat(angle(.94+offset-.115*cos(t*6)),1410-450*t,1.1),.83,96);
  edge('back princess seam','jacket','piping',t=>coat(angle(-.91-offset+.07*cos(t*6)),1410-450*t,1),.85,96);
 }
 edge('yoke seam','jacket','piping',t=>coat(angle(-F+t*1.49),1395-10*t,2),1.45);
 edge('chest seam','jacket','piping',t=>coat(angle(F-t*1.42),1360+22*t,1.5),1.3);
 if(s>0){
  edge('back seam','jacket','piping',t=>coat(-F,1450-494*t,1.3),1.35,95);
  band('hem','jacket','twill',coat,()=>966,()=>955,2);
  band('utility belt','band','leather',coat,()=>1025,()=>986,8);
  for(let i=0;i<8;i++){
   const a=F+.68+i*(T-1.36)/7;
   panel('Keeper '+i,'band','leather',(u,v)=>coat(a+(u-.5)*.132,1030-50*v,13),6,9);
   for(const bottom of [false,true])panel('Keeper fold','band','leather',(u,v)=>
    coat(a+(u-.5)*.132,bottom?980:1030,v*14),6,3,bottom);
   for(const dir of [-1,1])panel('Keeper side','band','leather',(u,v)=>
    coat(a+dir*.07,1030-50*v,14*u),4,10,dir===1);
   for(const d of [-1,1])seam('Keeper rim','band','brass',t=>coat(a+d*.07,1030-50*t,14),1.6,10);
  }
 }
 patch('belt clasp','band','brass',(u,v)=>coat(angle(F-.175*u),1026-42*v,14),10,9,true);
 for(const v of [0,1])patch('clasp edge','band','brass',(u,k)=>coat(angle(F-.175*u),1026-v*42,14-k*9),10,3,v===1);
 edge('buckle lip','band','rivet',t=>coat(angle(F-.175*t),1026,14),2.1);
 patch('buckle recess','band','leather',(u,v)=>coat(angle(F-.126*u),1020-v*31,14.7),9,6,true);
 edge('buckle latch','band','leather',t=>coat(angle(F-.08),1016-20*t,15),1.85);
 // A padded shoulder yoke fills the space between the collar seam,
 // sleeve head and strap. It stays on the jacket when gear is removed.
 patch('shoulder yoke','jacket','twill',(u,v)=>{
  const a=T*u,b=PI*v;
  const x=cos(a)*sin(b);
  return [s*(111+57*x),1438+48*cos(b)-14*x,-19+58*sin(a)*sin(b)];
 },44,24);
 harness({s,coat,patch,edge,angle,mix,clamp,section});
 // The leading edge cuts back across the biceps while the outside
 // drops near the sleeve. Preserve the clearance of the lining at the turn.
 const plate=(u,v,d=0)=>{
  const a=(u-.5)*3.81;
  const end=clamp((abs(a)-.51)/1.39)**1.1;
  const b=.025+v*(1.54-.74*end);
  return [s*(125+10*v+(97+d)*sin(b)*cos(a)),
   1335+(147+d)*cos(b)-6*end*v,
   -25+(112+d)*sin(b)*sin(a)];
 };
 patch('pauldron crown','band','ceramic',(u,v)=>mix(plate(u,0),[s*125,1482,-25],1-v),32,3);
 patch('ceramic pauldron','band','ceramic',plate,68,36);
 patch('pauldron lining','band','lining',(u,v)=>plate(u,v,-5),64,36,true);
 patch('turned pauldron hem','band','leather',(u,v)=>plate(u,1,-v*5),68,3);
 for(const u of [0,1]){
  edge('rolled plate return','band','scored',t=>plate(u,t),1.54,38);
  patch('plate facing','band','leather',(d,t)=>plate(u,t,-d*5),3,34,u===0);
 }
 for(const t of [.963,.994])edge('plate engraving','band','scored',u=>plate(u,t,.4),.87,68);
 for(const u of [.18,.47,.83])edge('shell join','band','scored',v=>plate(u,.19+v*.77,.38),.54,44);
 patch('unit stripe','band','ink',(u,v)=>plate(.382+.236*u,.589+.060*v,1),26,5);
 patch('unit bar','band','ink',(u,v)=>plate(.441+.106*u,.704+.051*v,1),14,4);
 patch('unit crown','band','ink',(u,v)=>plate(.07+.86*u,.296+.028*v,.8),48,3);
 for(const u of [.027,.13,.87,.973]){
  const v=.902;
  patch('retaining washer','band','scored',(j,r)=>{
   const a=T*j;
   return plate(u+(.009+.013*r)*cos(a),v+(.018+.029*r)*sin(a),1+.66*r);
  },24,3,true);
  stud('plate bolt',plate(u,v,2.4),3.9,(u-.5)*3.81);
 }
 function pocket(name,layer,surface,high,low,start,width){
  const point=(u,v,d=11)=>{
   const a=angle(start+width*u),y=high-(high-low)*v;
   const bevel=clamp(Math.min(u,1-u,v,1-v)*16);
   return surface(a,y,1+bevel*d);
  };
  patch(name,layer,'denim',point,24,36);
  patch(name+' flap',layer,'twill',(u,v)=>point(u,.01+v*(.27-.041*abs(2*u-1)),17),24,12);
  for(const v of [.04,.25,.965])edge(name+' welt',layer,'piping',u=>point(u,v,v<.3?17:11),1.95);
  for(const u of [.04,.08,.92,.96])edge(name+' return',layer,'piping',v=>point(u,v,13),1,40);
 }
 pocket('utility pocket','jacket',sleeve,1304,1178,-.86,1.87);
 // Fold the corners of each thigh pocket and tuck the gusset under
 // the flap. Keep the upper fold shallow beneath the resting palm.
 const cargo=(u,v,d=0)=>{
  const a=angle(-1.24+2.22*u);
  const edge=abs(2*u-1),corner=clamp((edge-.83)/.17);
  const y=858-202*v+corner*(v*10-4);
  const bevel=clamp(Math.min(u,1-u,v,1-v)*19);
  const gusset=2.7*sin(PI*v)*cos(18*u+.6*sin(7*v));
  return pants(a,y,1+bevel*(9+gusset+3*v+d));
 };
 const flap=(u,v)=>cargo(u,.015+v*(.263-.055*abs(2*u-1)**4),5+1.3*sin(PI*v));
 patch('cargo pocket','trousers','denim',cargo,40,40);
 patch('cargo pocket flap','trousers','twill',flap,40,14);
 for(const v of [.16,.86,.97])edge('cargo flap welt','trousers','piping',u=>flap(u,v),v===.97?1.58:.8,48);
 for(const u of [.06,.11,.89,.94])edge('cargo return','trousers','piping',v=>cargo(u,.25+.71*v,1),1,40);
 edge('cargo bottom','trousers','piping',u=>cargo(u,.95,1),1.4,48);
 edge('sleeve seam','jacket','piping',v=>sleeve(angle(.37),1327-441*v,1),1,94);
 edge('outside seam','trousers','piping',v=>pants(angle(0),917-700*v,1),1.25,140);
 band('turned cuff','jacket','twill',sleeve,()=>923,()=>881,3);
 patch('cuff facing','jacket','lining',(u,v)=>{
  const a=angle(T*u),p=sleeve(a,881,3);
  return mix(p,wrist,v*.7);
 },64,5);
 band('diagonal guard','band','leather',sleeve,u=>1034-22*sin(T*u),u=>1007-22*sin(T*u),4);
 band('knee reinforcement','trousers','denim',pants,()=>638,()=>622,2);
 band('boot collar','boots','boot',boot,()=>235,()=>216,3);
 band('heel and midsole','boots','rubber',boot,()=>31,()=>1,2);
 band('stitched welt','boots','boot',boot,()=>34,()=>24,4);
 patch('tread','boots','rubber',(u,v)=>mix(boot(angle(T*u),0),[s*148,0,0],v),64,3);
 patch('tongue','boots','leather',(u,v)=>boot(angle(.82+1.5*u),224-159*v,3),24,32);
 for(const dir of [-1,1]){
  const stud=(j,d)=>boot(angle(F+dir*.77),205-17*j,d);
  edge('lace stay','boots','piping',t=>stud(t*8,5),2.6);
  for(let j=0;j<=8;j++){
   edge('eyelet','boots','brass',t=>boot(angle(F+dir*.77+.095*cos(T*t)),205-17*j+4*sin(T*t),6),1.9,10);
   if(j<8)edge('lacing','boots','lace',t=>boot(angle(F+dir*.77*(1-2*t)),205-17*(j+t),8+dir),2.15,15);
  }
 }
 for(const j of [-1,1]){
  edge('heel piping','boots','piping',t=>boot(angle(-F+.34*j),222-192*t,2.5),1.43,46);
  edge('boot side stay','boots','piping',t=>boot(angle(j*.65+.22),202-145*t,2.5),1.71,28);
  edge('quarter seam','boots','piping',t=>boot(angle(j*(t-.14)),75-40*t+11*sin(t*PI),2),1.3);
 }
 for(let i=0;i<30;i++)edge('tread notch','boots','lining',t=>boot(angle(T*i/30),3+10*t,2.4),1.7,3);
 edge('toe cap seam','boots','piping',t=>boot(angle(.5+t*2.14),45+10*sin(PI*t),2),1.4);
}

// Continuous shoulder harness. Across each strap, u=0 is the arm
// edge and u=1 is the neck edge on BOTH sides of the shoulder.
function harness({s,coat,patch,edge,angle,mix,clamp,section}){
 const {cos,sin,PI}=Math,F=PI/2;
 const runs={};
 for(const front of [true,false]){
  const key=front?'chest':'back',dir=front?1:-1;
  const route=front?[[1457,83],[1424,75],[1392,74],[1355,81],[1310,96],[1250,107]]:
   [[1457,82],[1424,76],[1392,79],[1355,82],[1310,86],[1250,103]];
  const lower=front?[[1330,.96],[1250,.71],[1204,.42],[1162,0]]:
   [[1330,.98],[1250,.71],[1204,.42],[1162,0]];
  const web=(u,v,d=8)=>{
   const y=1457-295*v;
   const x=section(route,y)[1]+(.5-u)*27;
   // Invert the fitted cross section at the actual height of each
   // buckle. An equal angular step would widen the strap over the chest.
   let lo=0,hi=F;
   for(let k=0;k<12;k++){
    const a=(lo+hi)*.5;
    if(s*coat(angle(dir*a),y)[0]>x)lo=a;
    else hi=a;
   }
   const slide=clamp((1330-y)/92);
   const a=(1-slide)*.5*(hi+lo)+slide*(section(lower,y)[1]+(u-.5)*.28);
   const t=clamp((v-.78)/.22);
   const p=coat(angle(dir*a),y,(d+1.4*sin(PI*u))*(1-.92*t));
   p[1]+=(u-.5)*(1.9+1.4*clamp((y-1400)/58));
   p[2]+=dir*5.6*clamp((y-1365)/48);
   return p;
  };
  runs[key]=web;
  patch(key+' webbing','band','leather',web,12,72,!front);
  for(const u of [0,1]){
   edge(key+' binding','band','leather',v=>web(u,v,8.4),1.65,72);
   edge(key+' stitching','band','piping',v=>web(u?.91:.09,v,8.18),.46,92);
   patch(key+' web edge '+u,'band','leather',(t,v)=>web(u,v,8.5*t-.5),3,72,(u===1)===front);
  }
  const rails=front?[1457,1433,1412,1326,1295]:[1457,1418,1352,1322];
  for(const y of rails){
   const t=(1457-y)/295;
   edge(key+' brass adjuster','band','brass',u=>web(-.06+u*1.12,t,12.3),2.05,18);
   if([1433,1326,1352].includes(y)){
    const h=(y-rails[rails.indexOf(y)+1])/295;
    for(const u of [-.06,1.06]){
     edge(key+' adjuster return','band','brass',v=>web(u,t+h*v,12.3),1.68,10);
    }
   }
   if([1412,1295].includes(y))
    edge(key+' roller','band','rivet',u=>web(.08+.84*u,t,12.3),2.55,18);
  }
 }
 // The top and bottom edges are exact continuations of the two runs,
 // including their camber and the height offset at the neck edge.
 const saddle=(u,v,d=0)=>{
  const p=mix(runs.chest(u,0),runs.back(u,0),v);
  const lift=sin(PI*v);
  p[1]+=lift*(26+(u-.5)*4+d);
  p[0]+=s*lift*(10-4*u);
  p[2]+=cos(PI*v)*d;
  return p;
 };
 patch('over shoulder webbing','band','leather',saddle,12,32,true);
 for(const u of [0,1]){
  patch('saddle return','band','leather',(a,t)=>saddle(u,t,-a*(6+19*sin(PI*t))),4,32,u===0);
  edge('saddle binding','band','leather',v=>saddle(u,v),1.65);
  // Sink the lower half of each stitch into the leather, even at the crest.
  edge('saddle stitching','band','piping',v=>saddle(u?.91:.09,v,.18),.51,44);
 }
 for(const v of [.27,.73]){
  edge('saddle loop','band','brass',u=>saddle(u,v,2.1),2.21,24);
  edge('saddle roller','band','rivet',u=>saddle(.08+.84*u,v,2.4),2.94,24);
 }
 // Back bridge, folded ends and box-X reinforcement on both straps.
 const bridge=(u,v,d=0)=>{
  const p=coat(angle(-F+(.613-.074*v)*u),1449-24*v+5*u*u,15+9*u*u+d);
  return p;
 };
 patch('bridge','band','leather',bridge,32,12);
 for(const j of [0,1]){
  edge('bridge binding','band','leather',u=>bridge(u,j),1.32);
  edge('bridge topstitch','band','piping',u=>bridge(u,j?.93:.07,.78),.58);
 }
 const box=(u,v,d=0)=>bridge(.80+.28*u,v,d+3);
 patch('box tab','band','leather',box,10,10);
 for(const i of [0,1]){
  edge('bridge keeper','band','brass',v=>bridge(.68+i*.087,v,4),1.62);
  edge('tab upright','band','brass',t=>box(i,t,1.3),1.16);
  edge('tab bar','band','brass',t=>box(t,i,1.3),1.16);
  edge('cross stitch','band','piping',t=>box(t,i?1-t:t,1.6),.72);
 }
}
