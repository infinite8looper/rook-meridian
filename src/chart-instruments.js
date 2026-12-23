'use strict';

// Measured in the plane of Krell's desk. The open compass has a working
// hinge axis, the pen rests on its two bands and both legs share one pivot.
function buildChartInstruments(m,{tube,quad,join,cap,torus,uvQuad}){
 const up=[0,1,0],tau=2*Math.PI;
 const brass='#b67a38',rim='#e3ac60',bronze='#744624',patina='#583219',steel='#66584c',ink='#1d1519',black='#110d13';
 const offset=(c,a,t)=>[c[0]+a[0]*t,c[1]+a[1]*t,c[2]+a[2]*t];
 // Profile points are axial distance, radius, finish of the preceding band
 // and (optionally) material. Concentric rings can also turn back to form a lip.
 function turn(at,profile,n){
  let prior;
  for(const [d,r,col,surface=2] of profile){
   const ring=Array.from({length:n},(_,i)=>at(d,r*Math.cos(tau*i/n),r*Math.sin(tau*i/n)));
   if(prior)for(let i=0;i<n;i++){
    const j=(i+1)%n;
    quad(m,prior[i],prior[j],ring[j],ring[i],col,surface);
   }
   prior=ring;
  }
 }
 function vertical(x,z){
  return (d,u=0,v=0)=>[x+u,d,z-v];
 }
 function compass(){
  const at=vertical(-601,345);
  turn(at,[
   [0,0],[0,111,patina],[3,116,bronze],[6,118,rim],[9,118,bronze],[10,115,black,4],
   [14,116,patina],[32,117,bronze],[34,119,brass],[37,119,rim],[38,116,black,4],
   [40,117,brass],[44,116,bronze],[45,113,rim],[45,111,patina],[44,108,brass],
   [45,106,rim],[44,104,bronze],[37,102,patina],[36,99,black,4]
  ],56);
  // The brass bezel hides the square edges of the printed compass card.
  const point=(a,r)=>at(36,r*Math.cos(a),r*Math.sin(a));
  const uv=(a,r)=>[.75+.245*r*Math.cos(a)/100,.75+.245*r*Math.sin(a)/100];
  for(let i=0;i<56;i++){
   const a=tau*i/56,b=tau*(i+1)/56;
   uvQuad(m,point(a,11),point(a,100),point(b,100),point(b,11),'#bb9568',0,
    [uv(a,11),uv(a,100),uv(b,100),uv(b,11)]);
   if(i%7===0)tube(m,at(44,110*Math.cos(a),110*Math.sin(a)),at(46,110*Math.cos(a),110*Math.sin(a)),2,1.7,steel,8,4);
  }
  for(const dir of [-1,1]){
   const p=(d,y,w)=>at(y,dir*(d*.6-w*.8),dir*(d*.8+w*.6));
   for(const side of [-1,1])quad(m,p(0,43,0),p(84,41,0),p(29,39,side*6),p(0,39,side*4),
    side>0?rim:dir>0?steel:bronze,dir>0?4:2,at(35));
  }
  turn(at,[[36,17],[39,19,bronze],[41,19,rim],[42,15,patina],[47,15,brass],
   [50,13,rim],[54,10,brass],[56,6,rim],[56,0,steel,4]],22);
  // Lid just past vertical. The hinge, the spun lid and its inner bead
  // use the same local frame so that no edge separates on a side view.
  const h=.58,g=Math.sqrt(1-h*h),axis=[h,0,g],out=[-g,0,h];
  const lean=.08,rise=Math.sqrt(1-lean*lean),radial=[-g*lean,rise,h*lean],face=[g*rise,lean,-h*rise];
  const hinge=offset(at(44),out,117),center=offset(hinge,radial,114);
  const lid=(d,u,v)=>offset(offset(offset(center,face,d),axis,u),radial,-v);
  turn(lid,[[-9,0],[-8,98,bronze],[-6,108,brass],[-3,114,rim],[1,115,bronze],[4,114,rim],
   [4,111,brass],[2,109,bronze],[-3,106,patina],[-3,102,rim],[-4,99,bronze],[-5,0,patina]],48);
  for(let i=-2;i<=2;i++)tube(m,offset(hinge,axis,i*9-4.4),offset(hinge,axis,i*9+4.4),6,6,i%2?rim:brass,10,2);
  // A bail through a swivel eye lies on the table beside the case.
  const line=[-.906,0,-.423],pin=offset(at(16),line,155);
  const stem=d=>offset(at(16),line,d);
  tube(m,stem(112),stem(143),9,8,bronze,14,2);
  for(const d of [123,132])tube(m,stem(d-2),stem(d+2),13,13,brass,14,2);
  torus(m,pin,[-.423,0,.906],12,4,bronze,2,24,8);
  torus(m,[-768,11,266],[-.151,.986,-.0705],30,6,brass,2,32,8);
 }
 function inkwell(){
  const at=vertical(355,340);
  // Thick fluted heel, rounded shoulders, glass neck and threaded closure.
  turn(at,[[0,0],[0,69,black],[3,76,steel,4],[7,79,brass],[11,80,steel,3],
   [15,81,ink,3],[54,80,black,3],[62,78,ink,3],[67,73,'#443035',3],[69,64,ink,3],
   [70,49,black,3],[73,48,steel,3],[78,47,black,3],[80,52,bronze],[84,52,rim],
   [86,46,patina],[92,45,ink,3],[94,48,brass],[96,49,bronze],[100,49,rim],[103,48,patina],
   [114,48,brass],[117,46,rim],[118,44,brass],[118,42,bronze],[118,40,brass],[118,0,'#ce8e45']],32);
  for(let i=0;i<48;i++){
   const a=tau*i/48;
   tube(m,at(103,47.5*Math.cos(a),47.5*Math.sin(a)),at(114,47.5*Math.cos(a),47.5*Math.sin(a)),1,1,i%4?bronze:rim,4,2);
  }
 }
 function pen(){
  const barrel=[.972,0,-.236],side=[.236,0,.972];
  const at=(d,y=0,w=0)=>offset(offset([-347,25+y,443],barrel,d),side,w);
  turn(at,[[0,0],[0,12,black,3],[2,16,brass],[6,20,ink,3],[10,21,rim],[13,22,patina],
   [18,23,ink,3],[20,25,brass],[24,25,rim],[26,23,bronze],[28,23,black,3],[139,24,'#361811',3],
   [140,25,brass],[144,25,rim],[146,24,patina],[166,24,brass],[167,25,bronze],[171,25,rim],
   [174,23,brass],[175,21,black,3],[296,18,'#432016',3],[305,18,ink,3],[308,19,rim],
   [311,19,brass],[314,16,black,3],[322,15,bronze],[327,17,brass],[332,17,rim],
   [335,15,ink,3],[357,12,black,3],[361,16,rim],[366,16,bronze],[367,12,patina],[367,0,ink,3]],24);
  // Incised chevrons in the cap band and a slender hooked clip.
  for(let i=0;i<18;i++){
   const mark=(d,t)=>at(d,24.2*Math.cos(tau*(i+t)/18),24.2*Math.sin(tau*(i+t)/18));
   for(const end of [0,1])tube(m,mark(149,end),mark(163,.5),.75,.75,bronze,4,2);
  }
  const clip=[[24,6,-20],[29,8,-29],[42,9,-29],[99,8,-28],[106,7,-26]];
  for(let i=1;i<clip.length;i++)tube(m,at(...clip[i-1]),at(...clip[i]),3.2,3.2,brass,8,2);
  tube(m,at(106,7,-29),at(106,7,-19),5.2,4,rim,12,2);
  // Curved split nib and the ink channel in the crown.
  for(const s of [-1,1]){
   const strip=[[365,10],[395,14],[417,6],[443,.6]];
   const p=(i,j)=>at(strip[i][0],11-j*j*1.2-(i===3?2:0),s*(.24+strip[i][1]*j/2));
   for(let i=0;i<3;i++)for(let j=0;j<2;j++)
    quad(m,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),j?rim:brass,2,at(395));
  }
  tube(m,at(399,10),at(399,11.3),2.9,2.9,black,12,4);
 }
 function dividers(){
  const hub=vertical(-816,53);
  const along=(d,w=0,y=7)=>hub(y,.324*d+.946*w,.946*d-.324*w);
  for(const s of [-1,1]){
   // Chamfered flats narrow to a pair of tempered points. A slight bow
   // at the inner edge leaves space for the transverse adjusting screw.
   const section=(d,r,h,w)=>[[-r,0],[-r,h-2],[2-r,h],[r-2,h],[r,h-2],[r,0]].map(([x,y])=>along(d,w*s+x,y));
   const rings=[[8,7,13,8],[106,8,13,15],[123,11,15,17],[151,11,15,18],[171,8,13,19],[322,4,8,25],[378,2,6,27]].map(a=>section(...a));
   for(let i=1;i<rings.length;i++)join(m,rings[i-1],rings[i],i>4?steel:brass,i>4?4:2);
   cap(m,rings.at(-1),steel,4,along(350,s*26));
   tube(m,along(378,27*s,3),along(406,28*s,1),2.6,.4,steel,8,4);
   tube(m,along(26,s*9,13),along(102,s*15,13),1,1,bronze,5,2);
  }
  turn(hub,[[0,0],[0,20,bronze],[3,22,brass],[17,22,bronze],[19,21,rim],[19,11,brass],[21,10,bronze],
   [23,9,rim],[23,6,steel,4],[23,0,patina]],24);
  tube(m,along(135,-22),along(135,22),4,4,steel,10,4);
  const screw=(y,u,v)=>along(135+u,-v,y);
  turn(screw,[[8,6],[15,7,bronze],[16,16,brass],[21,17,bronze],[24,16,rim],[24,5,brass],[26,5,bronze],[26,0,steel,4]],22);
  for(let i=0;i<20;i++){
   const c=Math.cos(i*tau/20),s=Math.sin(i*tau/20);
   tube(m,screw(24,8*c,8*s),screw(24,15*c,15*s),.85,.85,bronze,4,2);
  }
 }
 compass();inkwell();pen();dividers();
}
