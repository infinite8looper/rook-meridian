// Hardware and sewing pattern for the Hearth arrivals portrait.
// Angles run around the body from the right arm towards the sternum.
export function equipment({s,side,sleeve,pants,boot,coat,seam,panel,mix,clamp,section}){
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
  return [s*(111+57*x),1437+45*cos(b)-13*x,-19+58*sin(a)*sin(b)];
 },44,24);
 // Straps return below the arm to a short, horizontal back bridge.
 for(const front of [true,false]){
  const key=front?'chest':'back',dir=front?1:-1;
  const route=front?[[1457,.79],[1400,.97],[1330,.87],[1250,.64],[1204,.37],[1162,-.04]]:
   [[1457,.79],[1400,1.01],[1352,1.14],[1290,1.06],[1210,.74],[1162,0]];
  const web=(u,v,d=8)=>{
   const y=1457-295*v,a=dir*section(route,y)[1]+(u-.5)*.288;
   return coat(angle(a),y,(d+2*sin(u*PI))*(1-.96*clamp((v-.75)*4)));
  };
  patch(key+' webbing','band','leather',web,10,64);
  for(const u of [0,1]){
   edge(key+' binding','band','piping',v=>web(u,v,8.5),1.8,72);
   patch(key+' web edge '+u,'band','leather',(t,v)=>web(u,v,8.5*t-.5),3,64,u===1);
  }
  for(const y of front?[1453,1420,1388,1319,1286]:[1451,1423,1367,1335,1241]){
   const t=(1457-y)/295;
   edge(key+' brass adjuster','band','brass',u=>web(-.07+u*1.14,t,13),2.4,14);
   if([1453,1420,1451,1319,1367].includes(y))for(const u of [-.065,1.065]){
    edge(key+' adjuster return','band','brass',v=>web(u,t+.11*v,13),2.3,10);
   }
  }
 }
 const saddle=(u,v)=>{
  const a=.79+.288*(u-.5);
  const p=mix(coat(angle(a),1457,8),coat(angle(-a),1457,8),v);
  p[1]+=sin(v*PI)*23+(u-.5)*5*sin(PI*v);
  p[0]+=s*sin(v*PI)*(5+2*(1-u));
  return p;
 };
 for(const u of [0,1])patch('saddle return','band','leather',(a,t)=>{
  const top=saddle(u,t);
  return [top[0]-s*4*a,top[1]-a*(26*sin(PI*t)+3),top[2]];
 },4,24,u===0);
 patch('over shoulder webbing','band','leather',saddle,9,24,true);
 for(const u of [0,1])edge('saddle binding','band','piping',v=>saddle(u,v),1.92);
 for(const v of [.21,.79])edge('saddle loop','band','brass',u=>saddle(u,v),2.8);
 patch('bridge','band','leather',(u,v)=>coat(angle(-F+.49*u),1443-v*30,11),24,10);
 for(const j of [0,1])edge('bridge topstitch','band','piping',u=>coat(angle(-F+.49*u),1443-30*j,12),1.2);
 for(const j of [-1,1])edge('cross stitch','band','piping',u=>coat(angle(-1.13+.135*j*(2*u-1)),1441-26*u,16),1);
 // Overlapping shoulder armour, turned under at the leading edge.
 const plate=(u,v,d=0)=>{
  const a=(u-.5)*3.43,b=.012+v*1.58;
  const end=clamp((abs(a)-.68)/1.3);
  return [s*(128+(95+d)*sin(b)*cos(a)+6*v),1335+(139+d)*cos(b)+50*end*v,
   -30+(91+d)*sin(b)*sin(a)];
 };
 patch('pauldron crown','band','ceramic',(u,v)=>mix(plate(u,0),[s*128,1473,-30],1-v),20,3);
 patch('ceramic pauldron','band','ceramic',plate,55,28);
 patch('pauldron lining','band','lining',(u,v)=>plate(u,v,-5),40,22,true);
 patch('turned pauldron hem','band','leather',(u,v)=>plate(u,1,-v*5),54,3);
 for(const u of [0,1])edge('rolled plate return','band','brass',t=>plate(u,t),2);
 for(const t of [.12,.24,.77,.98])edge('plate engraving','band','scored',u=>plate(u,t,.4),1,54);
 patch('unit stripe','band','ink',(u,v)=>plate(.362+.276*u,.718+.084*v,1),20,4);
 patch('unit bar','band','ink',(u,v)=>plate(.444+.112*u,.82+.045*v,1),12,3);
 for(const u of [.043,.19,.81,.957])for(const v of [.54,.9])stud('plate bolt',plate(u,v,1),3.7,(u-.5)*3.43);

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
 pocket('cargo pocket','trousers',pants,851,651,-.98,2.03);
 for(const a of [-1,1])edge('trouser crease','trousers','piping',u=>pants(angle(F*a+.08*sin(PI*u)),781-136*u,1.2),.72);
 edge('sleeve seam','jacket','piping',v=>sleeve(angle(.37),1327-441*v,1),1,94);
 edge('outside seam','trousers','piping',v=>pants(angle(0),917-700*v,1),1.25,140);
 band('turned cuff','jacket','twill',sleeve,()=>923,()=>881,3);
 patch('cuff facing','jacket','lining',(u,v)=>{
  const a=angle(T*u),p=sleeve(a,881,3);
  return mix(p,[223*s,883,34],v*.7);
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
