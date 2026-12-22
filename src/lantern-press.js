'use strict';
// Shop coordinates are metres. Lay out the machined parts in millimetres
// from the spindle centre on the worktop, positive x towards camera right.
function lanternMill(x,y,z){return [-.54-x*.001,.820+y*.001,.067+z*.001]}
const lanternReadHead=lanternMill(-139,141,120);
function lightLanternFixture(cam,pose){
 cam.workLamps=[[...lanternMill(-242,274,268),.64],[...lanternMill(314,426,-166),.64],[-.52,1.21,.94,.22]];
 cam.pressReading=pose.compression;
}
function buildLanternNeedle({mesh,tube,box}){
 const m=mesh();
 tube(m,[0,-.012,0],[0,.046,0],.0022,.00056,'#a02317',12);
 box(m,[0,-.009,0],[.0054,.006,.0029],'#992515');
 for(const [z,Z,r,R,tone] of [[-.004,.002,.005,.0048,'#312727'],[.002,.003,.0048,.0041,'#bc8952'],[.003,.0036,.0039,.0037,'#534438']])
  tube(m,[0,0,z],[0,0,Z],r,R,tone,36);
 tube(m,[-.00145,-.00075,.0036],[.00145,.00075,.0036],.00028,.00028,'#231f19',6);
 return m;
}
function buildLanternFixture({mesh,tube,quad,cap,join}){
 const m=mesh(),P=lanternMill,tau=2*Math.PI;
 const black='#272625',iron='#4d4946',edge='#918777',bronze='#9f6639',brass='#ce9657',steel='#8b8881';
 m.surfaceAtlas='art/lantern-instruments.webp';
 const rod=(a,b,r,c,n=12,R=r,e=0)=>tube(m,P(...a),P(...b),r*.001,R*.001,c,n,e);
 const pillar=(x,z,rows,n=28)=>{
  for(const [y,Y,r,R,c] of rows)rod([x,y,z],[x,Y,z],r,c,n,R);
 };

 // Chamfered foundry blocks with radiused corners. Keep the feet on
 // the table and clear the full 18 mm throw of the bowed rail.
 function casting(x,y,z,w,h,d,r,c){
  let last;
  for(const [height,inset,tint] of [[0,1.6,black],[1.8,0,iron],[h-2,0,c],[h,1.7,edge]]){
   const ring=[];
   for(let q=0;q<4;q++)for(let j=0;j<=4;j++){
    const a=(q+j/4)*tau/4;
    ring.push(P(x+((q===0||q===3)?1:-1)*(w/2-r)+(r-inset)*Math.cos(a),y+height,
      z+(q<2?1:-1)*(d/2-r)+(r-inset)*Math.sin(a)));
   }
   if(last)join(m,last,ring,tint);else cap(m,ring,black,0,P(x,y+h/2,z));
   last=ring;
  }
  cap(m,last,c,0,P(x,y+h/2,z));
 }
 function bolt(x,y,z,r){
  pillar(x,z,[[y,y+1.7,r*1.12,r*1.1,black],[y+1.7,y+2.3,r*1.1,r*1.04,edge]],16);
  pillar(x,z,[[y+2.3,y+8,r,r,iron],[y+8,y+9,r,r*.82,edge]],6);
  pillar(x,z,[[y+9,y+11,r*.58,r*.55,steel]],12);
 }
 for(const side of [-1,1]){
  const z=side*76;
  casting(0,0,z,202,24,51,10,iron);
  casting(0,108,z,154,28,45,12,iron);
  for(const x of [-61,61]){
   pillar(x,z,[[24,26,18,18,bronze],[26,29,18,15,edge],[29,34,15,15,black],[34,36,15,12,steel],
    [36,101,12,12,steel],[101,105,13,15,edge],[105,108,15,15,black]],32);
   bolt(x,136,z,11);
  }
  for(const x of [-88,88])bolt(x,24,z,8);
  casting(side*37,110,0,27,26,141,5,iron);
 }
 // Forging ribs tie the two bosses to the crosshead. The cast mark
 // sits proud of the front surface, clear of the sliding pressure pad.
 for(const side of [-1,1]){
  const section=(x,b,t,d)=>[P(side*x,b,76-d),P(side*x,t,76-d),P(side*x,t,76+d),P(side*x,b,76+d)];
  let prev;
  for(const [x,b,t,d] of [[0,106,138,24],[24,106,138,24],[31,105,137,24],[42,101,135,24],[54,100,133,24],[66,100,133,23],[73,104,133,21]]){
   const ring=section(x,b,t,d);
   if(prev)join(m,prev,ring,iron);
   prev=ring;
  }
  cap(m,prev,iron,0,P(0,119,76));
 }
 rod([0,122,100],[0,122,101],9,black,32);
 rod([0,122,101],[0,122,102],8,iron,32);
 for(const [a,b] of [[[3,128],[-3,117]],[[-3,117],[4,117]]])rod([...a,102],[...b,102],.85,edge,8);
 // The pressure screw passes through an open bronze thrust bush. Unlike
 // a capped disc the bore still shows the moving thread on the far side.
 const bore=(r,y,i)=>P(r*Math.cos(tau*i/64),y,r*Math.sin(tau*i/64));
 for(let j=0;j<64;j++){
  for(const [r,y,R,Y,c] of [[18,106,39,106,black],[39,106,42,110,bronze],[42,110,42,135,iron],[42,135,38,138,edge],
      [38,138,33,138,black],[33,138,33,148,bronze],[33,148,31,150,brass],[31,150,18,150,bronze],[18,150,18,106,black]])
   quad(m,bore(r,y,j),bore(r,y,j+1),bore(R,Y,j+1),bore(R,Y,j),c,0,bore(25,127,j+.5));
 }
 // Support the read head independently of the flexing runner.
 casting(-139,0,101,109,12,41,6,iron);
 casting(-139,12,101,37,71,34,7,iron);
 for(const x of [-179,-108])bolt(x,12,105,7);
 pillar(-139,98,[[72,82,20,17,bronze],[82,90,15,15,black]]);
 const face=(a,r,z)=>P(-139+r*Math.cos(a),141+r*Math.sin(a),z);
 rod([-139,141,76],[-139,141,114],63,black,96);
 for(const [r,z,R,Z,c] of [[63,114,62,116,edge],[62,116,61,119,black],[61,119,60,120,edge],[60,120,56,120,iron],
   [56,120,55,122,brass],[55,122,52,122,bronze],[52,122,51,121,brass],[51,121,51,115,black]]){
  for(let i=0;i<108;i++){
   const a=i*tau/108,b=(i+1)*tau/108;
   quad(m,face(a,r,z),face(b,r,z),face(b,R,Z),face(a,R,Z),c,0,face((a+b)/2,56,114));
  }
 }
 // The relief is real even when running without hardware acceleration.
 for(let i=0;i<144;i++){
  const a=i*tau/144;
  tube(m,face(a,52.2,122),face(a+.029,54.9,122),.00051,.00049,brass,5);
 }
 const start=m.p.length;
 cap(m,Array.from({length:96},(_,i)=>face(i*tau/96,51.3,115.6)),'#dfc99e',0,P(-139,141,110));
 const dial=face(0,0,115.6);
 mapSurfaceTriangles(m,start,m.p.length,(x,y)=>[(128-126*(x-dial[0])/.0513)/512,(128-126*(y-dial[1])/.0513)/512]);
 for(let j=0;j<6;j++){
  const a=j<4?j*tau/4:3*tau/4+(j===4?-.52:.52),r=j<4?58.6:44,z=j<4?120:115.65;
  const x=-139+r*Math.cos(a),y=141+r*Math.sin(a);
  rod([x,y,z],[x,y,z+.6],2.85,black,20);
  rod([x,y,z+.6],[x,y,z+1.4],2.51,brass,20,1.94);
  const d=1.87*Math.sin(3.7*j+1),h=1.87*Math.cos(3.7*j+1);
  rod([x-d,y-h,z+1.4],[x+d,y+h,z+1.4],.33,black,6);
 }
 // The sprung probe slides in a fixed guide behind the front legs.
 // Route its linkage above the highest point of the runner and below
 // the bridge, clear of the four pillars and the turning pressure foot.
 rod([-139,75,97],[-139,75,42],5,iron,16);
 rod([-139,75,42],[0,75,42],4.8,steel,16);
 pillar(0,42,[[67,70,6,7,brass],[70,93,7,7,iron],[93,95,7,6,edge]]);
 // Oil sight glass, taps, feed line, and the return fitting to starboard.
 pillar(-192,113,[[0,18,5,5,bronze],[18,21,8,8,edge],[21,37,4,4,brass],[37,41,9,9,bronze],
  [41,49,7,7,'#ac550b'],[49,59,7,7,'#5a4632'],[59,64,9,9,bronze],[64,66,9,6,brass],[66,70,4,4,black]]);
 for(const x of [-199,-185])rod([x,40,115],[x,62,115],1,brass,8);
 for(const [u,v,h,H] of [[-192,-139,28,57],[61,92,31,15]]){
  let old;
  for(let i=0;i<=16;i++){
   const t=i/16,p=[u+(v-u)*t,h+(H-h)*smoothStep(t),u<0?111+8*Math.sin(Math.PI*t):76+31*Math.sin(Math.PI*t)];
   if(old)rod(old,p,1.6,bronze,9);
   old=p;
  }
 }
 // Folded lamp arm and turned copper shade. The inner diffuser sits
 // below the lip so the lamp itself and its pool of light agree.
 const foot=[-270,0,128],hinge=[-230,199,162],crown=[-182,277,188];
 pillar(foot[0],foot[2],[[0,6,28,24,iron],[6,14,24,15,bronze]]);
 for(const sign of [-1,1]){
  const offset=p=>[p[0],p[1],p[2]+sign*6];
  rod(offset(foot),offset(hinge),4,iron);rod(offset(hinge),offset(crown),4,bronze);
 }
 rod([-230,199,150],[-230,199,174],13,bronze,24);
 rod([-230,199,174],[-230,199,176],7,edge,16);
 rod([-230,199,176],[-230,199,179],5.8,iron,6);
 rod([-233,198,179],[-227,200,179],.77,black,6);
 pillar(-182,188,[[226,230,49,49,bronze],[230,250,48,40,iron],[250,265,40,25,bronze],[265,269,25,11,brass],[269,281,10,10,black]],48);
 rod([-182,224,188],[-182,226,188],45,'#ffce80',48,45,1.1);
 for(let i=0;i<3;i++){
  const x=105+19*i,z=131+i%2*17,h=i===1?27:10;
  pillar(x,z,[[0,h,11,11,steel],[h,h+1,11,10,edge]],24);
  pillar(x,z,[[h+1,h+1.3,7,7,black]],6);
 }
 return m;
}
