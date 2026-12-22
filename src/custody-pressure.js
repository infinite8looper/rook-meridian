'use strict';

// Slate receiving deck. A 149 mm enamel dial, its case and the surrounding
// service panel share a single sheet. The pointer turns on a separate spindle.
const custodyPressureSheet='paper/custody-pressure';
const custodyPressureAngle=fraction=>.32+2.42*fraction;
let custodyPressurePaint;
function custodyPressureTexture(){
 if(custodyPressurePaint)return custodyPressurePaint;
 const c=document.createElement('canvas');c.width=c.height=2048;
 const g=c.getContext('2d'),rnd=seeded('Slate / cabin return');
 const fill=(color,...v)=>{g.fillStyle=color;g.fillRect(...v)};
 const spot=(x,y,r,first,last)=>{
  const gradient=g.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,first);gradient.addColorStop(1,last);
  fill(gradient,x-r,y-r,r*2,r*2);
 };
 const line=(a,b,x,y,color,w)=>{
  g.beginPath();g.strokeStyle=color;g.moveTo(a,b);g.lineTo(x,y);g.lineWidth=w;g.stroke();
 };
 // Orange baked enamel. Scars expose the dull zinc ground under the paint.
 const enamel=g.createLinearGradient(0,1024,183,2048);
 for(const [v,color] of [[0,'#965535'],[.21,'#cf6129'],[.5,'#af441b'],[.89,'#71331c'],[1,'#512414']])enamel.addColorStop(v,color);
 fill(enamel,0,1024,2048,1024);
 for(let i=0;i<900;i++)spot(2048*rnd(),1024+1024*rnd(),5+238*rnd()**4,
  i%3?'#2e120c1c':'#efbd7f22','#341b1300');
 for(let i=0;i<6200;i++){
  const x=rnd()*2048,y=1024+1024*rnd(),d=.38+9*rnd()**8;
  for(let j=0;j<6;j++){
   const u=x+2*d*rnd(),v=y+d*rnd();
   fill('#4525149b',u,v,d*.61,d*.38);
   fill(j%2?'#26242186':'#dfb3858e',u,v+1,d*.56,d*.31);
  }
 }
 for(let i=0;i<1800;i++){
  const x=2048*rnd(),y=1024+1024*rnd();
  line(x,y,x+42*rnd()**4,y+20*rnd()-7,i%3?'#1a130f50':'#fcd59999',.38+1.2*rnd());
 }
 // A slotted warning stripe on the manifold, worn through to the primer.
 for(let k=0;k<6;k++){
  const x=208+k*49;
  g.beginPath();g.moveTo(x,1196);g.lineTo(x+34,1196);g.lineTo(x+5,1266);g.lineTo(x-29,1266);g.closePath();
  g.fillStyle='#271e19b8';g.fill();
 }
 for(let k=0;k<527;k++)fill('#be4d24ab',174+367*rnd(),1194+72*rnd(),5*rnd(),3*rnd());
 // Small flecks of undercoat and compression shadows follow the panel
 // corners, vent surround, retaining ears and ribs. Keep them in millimetres.
 g.save();g.translate(1024,1536);g.scale(3.18,-3.18);
 function compression(x,y,r){
  spot(x+2.3,y-3.2,r+16,'#1a0e08db','#24140800');
  const ring=g.createRadialGradient(x+2.4,y-3,r-.2,x+2.4,y-3,r+6.3);
  ring.addColorStop(0,'#1a0d06ab');ring.addColorStop(1,'#2d190900');
  fill(ring,x-r-10,y-r-10,2*r+20,2*r+20);
 }
 compression(0,0,100);compression(-207,-79,70);compression(-230,28,24);
 for(const s of [-1,1])compression(192,103*s,17);
 for(const x of [192,195]){
  const shadow=g.createLinearGradient(x-12,0,x+21,0);
  shadow.addColorStop(0,'#150c0600');shadow.addColorStop(.58,'#130b07a0');shadow.addColorStop(1,'#130b0700');
  fill(shadow,x-12,-104,33,208);
 }
 for(const side of [-1,1]){
  for(const h of [-96,96])compression(119*side,h,5.22);
  compression(104*side,0,22);
  for(const h of [-65,65])if(side>0||h>0)compression(158*side,h,22);
  for(let i=0;i<530;i++){
   const x=136*side+rnd()*6-3,y=rnd()*235-118;
   fill('#28100844',x,y,rnd()*3,rnd()*7);
   if(rnd()>.78)fill('#fff0c8a9',x,y,rnd()*1,rnd()*.7);
  }
 }
 for(let j=0;j<2400;j++){
  const a=rnd()*Math.PI*2,r=101+18*rnd()**3;
  fill(j%3?'#27130465':'#c8b49393',r*Math.cos(a),r*Math.sin(a),.7*rnd(),1.67*rnd());
 }
 const grime=g.createLinearGradient(-320,0,310,0);
 for(const [u,tint] of [[0,'#160c15af'],[.21,'#100b183c'],[.39,'#e9cf6612'],[.77,'#130e153f'],[1,'#161017b2']])grime.addColorStop(u,tint);
 fill(grime,-318,-128,636,256);
 // Soft falloff of the pod's own identification lamp over the enamel.
 for(let i=0;i<6;i++)spot(-259+i*12,27,52,'#ffa84c35','#ffa84c00');
 g.restore();
 // Machining marks, oil and lamp strips on the rolled bezel. The strip
 // runs around the circumference and each concentric lip takes its own cut.
 const rim=g.createLinearGradient(1024,0,2048,0);
 for(const [u,tint] of [[0,'#544337'],[.088,'#a1937e'],[.153,'#54463b'],[.249,'#b38954'],
  [.291,'#fff1bc'],[.358,'#725036'],[.408,'#b88a59'],[.426,'#f5debc'],[.436,'#b78b5c'],
  [.57,'#453a30'],[.681,'#715234'],[.862,'#7d7671'],[.897,'#cecbc0'],[.948,'#7b6655'],[1,'#544337']])
  rim.addColorStop(u,tint);
 fill(rim,1024,0,1024,1024);
 for(let i=0;i<2700;i++){
  const x=1024+1024*rnd(),y=1024*rnd();
  fill(i%3?'#38292427':'#ffe8b531',x,y,439*rnd(),.3+rnd()*1.3);
 }
 for(let i=0;i<154;i++)spot(1054+933*rnd(),48+922*rnd(),1+38*rnd(),'#130d087c','#29120100');
 // The dial is printed on a real disk under the pointer. The zero,
 // quarter and full-scale marks follow exactly the same law as the shaft.
 const face=g.createRadialGradient(539,574,103,512,512,511);
 for(const [at,tint] of [[0,'#e4dcc1'],[.53,'#ded2b5'],[.84,'#e3d9be'],[.94,'#ac9f89'],[1,'#4d4032']])face.addColorStop(at,tint);
 fill(face,0,0,1024,1024);
 for(let i=0;i<165;i++)spot(50+924*rnd(),50+924*rnd(),2+36*rnd(),'#7e562725','#63422300');
 g.save();g.translate(512,512);
 const ink='#252528';
 function arc(a,b,r,w,color){
  g.beginPath();g.arc(0,0,r,-b,-a);g.strokeStyle=color;g.lineWidth=w;g.stroke();
 }
 arc(0,2*Math.PI,472,3,ink);
 arc(.28,.825,452,23,'#ac281b');arc(.825,2.23,452,23,'#bf8a41');arc(2.23,2.78,452,23,'#14644e');
 arc(.32,2.74,427,3,ink);
 g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
 for(let i=0;i<=100;i++){
  const a=custodyPressureAngle(i/100),u=Math.cos(a),v=-Math.sin(a);
  const major=i%25===0,secondary=i%5===0,r=major?342:secondary?370:399;
  line(427*u,427*v,r*u,r*v,ink,major?12:secondary?7:3.8);
  if(major){
   g.font='bold 72px sans-serif';
   g.fillText(String(i),256*u,256*v+(i===0||i===100?91:0),143);
  }
 }
 g.font='bold 61px sans-serif';g.fillText('RETURN',0,157);
 g.font='bold 53px sans-serif';g.fillText('kPa',0,241);
 line(-162,236,-69,236,'#736753',3);line(69,236,162,236,'#736753',3);
 // The reflection is confined to the antireflective coat on the dial.
 g.save();g.rotate(-.39);
 const glare=g.createLinearGradient(0,-482,0,-29);
 glare.addColorStop(0,'#f8f6d846');glare.addColorStop(1,'#e8f4ff00');
 fill(glare,-501,-481,1002,455);
 fill('#f7fcff54',-358,-328,480,28);fill('#fffdec36',-358,-285,462,9);
 g.restore();
 spot(4,10,87,'#231d1baf','#30281f00');
 for(const sign of [-1,1])spot(47*6.51*sign+5,35*6.51+6,34,'#2e2019ad','#25160800');
 arc(.59,2.712,464,2,'#f1d9a0a6');
 arc(.33,2.72,435,2,'#fdf2cee0');
 g.restore();
 const data=g.getImageData(0,0,c.width,c.height),p=data.data;
 for(let i=0;i<p.length;i+=4){
  const d=(rnd()-.5)*(i<4*1024*c.width?23:31);p[i]+=d;p[i+1]+=d;p[i+2]+=d;
 }
 g.putImageData(data,0,0);
 return custodyPressurePaint=c;
}

// Build the instrument in millimetres. Positive depth points towards the
// viewer. Convert into the game's metre / −Z convention once per vertex.
function custodyGaugePart(pointer=false){
 const m={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:custodyPressureSheet,
  closedSolids:true,canvasDepth:true,canvasAssembly:!pointer};
 const tau=Math.PI*2,iron='#363b3f',ink='#171b20',tin='#aaa598',brass='#a47d4e';
 const polar=(x,y,r,a,d)=>[x+r*Math.cos(a),y+r*Math.sin(a),d];
 const skin=([x,y])=>[1024+x*3.18,1536-y*3.18];
 const plate=([x,y])=>[512+x*6.51,512-y*6.51];
 function facet(points,color,inside,texture=null,light=0){
  const [a,b,c]=points,normal=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
  const face=V.dot(normal,V.sub(a,inside))<0?V.mul(normal,-1):normal;
  const order=points.length===3?[0,1,2]:[0,1,2,2,3,0];
  // Invert the winding too, since translating the depth convention
  // reflects the local coordinate system through the sheet.
  if(face===normal)order.reverse();
  const rgb=parseInt(color.slice(1),16);
  for(const i of order){
   const p=points[i],tex=texture?texture(p,i):null;
   m.p.push(p[0]/1000,p[1]/1000,-p[2]/1000);
   m.n.push(face[0],face[1],-face[2]);
   m.uv.push(...(tex?[tex[0]/2048,tex[1]/2048]:[-1,-1]));
   m.c.push((rgb>>16)/255,((rgb>>8)&255)/255,(rgb&255)/255);m.e.push(light);
  }
 }
 function disk(x,y,r,d,color,n=64,map=null,light=0){
  for(let i=0;i<n;i++)facet([[x,y,d],polar(x,y,r,tau*i/n,d),polar(x,y,r,tau*(i+1)/n,d)],
   color,[x,y,d-1],map,light);
 }
 // Turn one continuous lathe profile, including undercut and inward-facing
 // flanges. Faces with a decreasing radius point toward the camera.
 function turn(x,y,profile,n=64){
  for(let j=1;j<profile.length;j++){
   const [r,d]=profile[j-1],[R,D,col,lathed]=profile[j],u=R-r,v=D-d;
   for(let i=0;i<n;i++){
    const a=i*tau/n,b=(i+1)*tau/n;
    const center=polar(x,y,(r+R)*.5-v,(a+b)/2,(d+D)*.5+u);
    const atlas=lathed?(_,k)=>[1027+1017*(i+(k===1||k===2?1:0))/n,
      1020*(j+(k<2?-1:0))/(profile.length-1)]:null;
    facet([polar(x,y,r,a,d),polar(x,y,r,b,d),polar(x,y,R,b,D),polar(x,y,R,a,D)],col,center,atlas);
   }
  }
 }
 function prism(loop,low,high,color,top=color,map=null,light=0){
  const mid=loop.reduce((p,q)=>[p[0]+q[0]/loop.length,p[1]+q[1]/loop.length],[0,0]);
  const center=[...mid,(low+high)*.5];
  for(let j=0;j<loop.length;j++){
   const a=loop[j],b=loop[(j+1)%loop.length];
   facet([[...a,low],[...b,low],[...b,high],[...a,high]],color,center);
   facet([[...a,high],[...b,high],[...mid,high]],top,center,map,light);
  }
 }
 function box(x,y,w,h,min,max,color,edge=0,a=0,top=color,map=null,light=0){
  const u=w/2,v=h/2,k=edge;
  const loop=k?[[u-k,v],[k-u,v],[-u,v-k],[-u,k-v],[k-u,-v],[u-k,-v],[u,k-v],[u,v-k]]:[[u,v],[-u,v],[-u,-v],[u,-v]];
  prism(loop.map(([p,q])=>[x+p*Math.cos(a)-q*Math.sin(a),y+p*Math.sin(a)+q*Math.cos(a)]),min,max,color,top,map,light);
 }
 function screw(x,y,d,r,a){
  turn(x,y,[[r*1.31,d-.19],[r*1.31,d+.53,ink],[r*1.15,d+1.1,tin],[r,d+1.1,iron],
   [r,d+1.36,ink],[r*.81,d+2.1,tin]],18);
  disk(x,y,r*.81,d+2.1,'#8f897a',18);
  box(x,y,r*1.39,r*.31,d+2.09,d+2.22,ink,0,a);
  box(x,y,r*.988,r*.26,d+2.09,d+2.21,ink,0,a+Math.PI/2);
 }
 if(pointer){
  // This mesh is carried four mm toward the camera. The balance tail and
  // the tip clear the enamel, the scale and the retaining screw throughout.
  prism([[-17,-2.1],[5,-2.4],[61,-1.04],[66,0],[61,1.04],[5,2.4],[-17,2.1]],3.31,5.76,'#712214','#be351e');
  box(-14,0,8,8.65,3.02,6.17,'#7c1f13',1.34,0,'#962817');
  prism([[8,1.39],[58,.57],[61,1.01],[8,2.31]],5.75,5.89,'#cc4d39','#ed7d53');
  turn(0,0,[[8,2.73],[8,6.52,ink],[7.54,7.36,tin],[6.94,7.36,brass],[6.16,7.78,iron]],42);
  disk(0,0,6.16,7.78,iron,42);
  return m;
 }
 // A bolt-on circular instrument bridges the cone and the rescue cap.
 // Let the orange cover overlap the shoulder, keeping the fittings to
 // either side of the recessed dial and preserving the original pivot.
 box(-21,-1,578,256,-78,-14,iron,23);
 box(-21,-1,570,247,-22,-9,ink,19);
 box(-21,-1,564,242,-15,-5,'#913619',17,0,'#b04b20',skin);
 // Half-round gasket between the instrument hatch and the body. Flanges
 // return around the old end cap so it cannot read as a floating tablet.
 for(const side of [-1,1]){
  const y=-1+119*side;
  box(-21,y,533,3.9,-5.2,-4.06,'#372d28',1.5);
  box(-21,y+side*.82,526,.68,-4.16,-3.95,'#8b715c');
  for(const x of [-285,-119,119,233])screw(x,y-side*7.3,-5,2.64,.5+side*x);
 }
 for(let i=0;i<8;i++)box(239,61-16*i,19,3.3,-5.2,-4.36,ink,.94);

 for(const s of [-1,1]){
  box(s*136,0,5.7,235,-6,-4.43,ink);
  box(s*134.2,0,.63,235,-4.45,-4.11,'#79523a');
  box(s*138.6,0,1.12,230,-6,-4.35,brass);
  for(const y of [-96,96])screw(s*119,y,-5,5.01,y*.1+s*.87);
 }
 // Meter housing, the oil-black gasket, machined lip and bezel screws.
 turn(0,0,[[101,-6],[101,-3,ink],[98,-1,iron],[96.5,-1,ink],[95.5,4,iron],
  [94.1,5.9,brass,true],[91.5,6.16,brass,true],[91,5.7,ink],[89,5.7,iron],
  [89,9.9,iron],[88.62,10.44,brass,true],[88.62,14.96,iron,true],[87.34,17.47,brass,true],
  [85.63,18.79,tin,true],[84.15,18.79,brass,true],[83.61,18.07,iron],[82.94,18.07,ink],
  [82.3,18.79,brass,true],[76.96,18.79,'#595347'],[76.11,18.2,brass,true],[74.8,16.12,ink],
  [74.27,15.84,iron],[74.27,14.32,ink],[73.9,14.17,tin],[74.62,2.14,ink]],128);
 for(let j=0;j<8;j++){
  const a=tau*(j+.5)/8;
  screw(79.63*Math.cos(a),79.63*Math.sin(a),18.79,2.06,a*2.69);
 }
 disk(0,0,74.63,2.14,'#d9d3b7',128,plate,.037);
 turn(0,0,[[4.2,2.1],[4.2,11.98,iron],[4.92,11.98,brass],[4.92,12.96,brass],[4.16,13.5,tin]],32);
 disk(0,0,4.16,13.5,brass,32);
 box(0,0,7.52,1.09,13.48,13.59,ink,0,.54);
 for(const s of [-1,1])screw(s*47,-35,2.14,2.65,s*.72);
 // A pair of mechanical stops sits just outside the calibrated sweep.
 for(const a of [.24,2.817]){
  const x=60*Math.cos(a),y=60*Math.sin(a);
  turn(x,y,[[1.76,2.1],[1.71,3,iron],[1.28,3.42,brass],[1.27,10.81,brass],[1.1,11.15,tin]],16);
  disk(x,y,1.1,11.15,tin,16);
 }
 // Side lugs and pinned locking dogs, slotted backs and service hardware.
 for(const s of [-1,1]){
  box(s*102,0,37,47,-5,3,iron,5);
  box(s*107,0,19,37,2.7,4.55,'#71614a',3);
  for(const d of [-1,1])screw(s*107,10.4*d,4.55,3.93,d+s*.66);
  for(const y of [-65,65]){
   if(s<0&&y<0)continue;
   box(s*158,y,28,47,-6,4,iron,5);
   box(s*158,y,22,39,3.9,6,'#675d50',4);
   box(s*158,y,14,18,5.8,6.2,ink,1);
   box(s*158,y,10,12,6.1,8.7,'#837465',1.3);
   box(s*158,y+.62,7.8,3.2,8.4,9.2,iron,.85);
   for(const d of [-1,1])screw(s*158,y+d*13.4,6,2.41,s*1.88+d);
  }
 }
 // Slotted breather guard over the cap's upper left nozzle.
 const x=-207,y=-79;
 turn(x,y,[[71,-6],[71,-2,ink],[68,2,iron],[65,2,'#8f877a'],[63,2,ink],[63,8,iron],
  [60,10,brass,true],[52,10,iron],[51,8,ink],[49,8,brass,true],[46,4,iron],[46,0,ink]],48);
 disk(x,y,46,0,ink,48);
 for(let j=0;j<12;j++){
  const a=tau*j/12;
  screw(x+56*Math.cos(a),y+56*Math.sin(a),10,3.58,a*.85);
 }
 for(let i=-4;i<5;i++){
  const length=2*Math.sqrt(45*45-(9*i)**2);
  box(x,y+i*9,length,3.8,0,3,iron,0,0,'#3c4344');
  box(x,y+i*9+1.63,length-.2,.46,2.9,3.1,iron,0,0,'#897b6d');
 }
 // Recessed identification lamp. Ribbed diffuser sits inside its guard,
 // mirroring the narrow warm lamp in the painted receiving-deck shot.
 box(-229,27,104,41,-6,-.24,ink,6);
 box(-229,27,101,38,-1,3,iron,4);
 box(-229,27,92,26,2.7,4.5,ink,3);
 box(-229,27,79,21,4.44,6.51,'#6d3e19',2,0,'#edb763');
 for(let j=0;j<24;j++){
  const x=-265.8+3.21*j;
  box(x,27,2.68,18,6.45,7.33,'#b98f4e',.4,0,j%5===0?'#e8bc7f':'#f4d8a5',null,.18+.18*Math.sin(j*Math.PI/23));
 }
 for(const s of [-1,1]){
  screw(-229+45.5*s,27,4.61,3.14,s*1.25);
  box(-229+26*s,27,2.02,34,3,8.9,iron,.78);
 }
 // Exposed copper return hose and locknuts. A row of clamps takes its
 // weight, leaving the return wheel outside the tracked instrument shot.
 function sleeve(y,Y,r,R,c){
  const pt=(h,d,a)=>[192+d*Math.cos(a),h,7+d*Math.sin(a)];
  for(let i=0;i<24;i++){
   const a=i*tau/24,b=(i+1)*tau/24;
   facet([pt(y,r,a),pt(y,r,b),pt(Y,R,b),pt(Y,R,a)],c,[192,(Y+y)*.5,7]);
  }
 }
 // Both ends of the tube turn back through the sealing plate. The
 // compression nut flange is wider than the through hole on each side.
 sleeve(-87,87,9,9,'#964824');
 for(const sign of [-1,1]){
  const elbow=(a,b)=>{
   const v=16+9*Math.cos(b);
   return [192+9*Math.sin(b),sign*(87+v*Math.sin(a)),v*Math.cos(a)-9];
  };
  for(let k=0;k<16;k++){
   const a=k*tau/64,b=(k+1)*tau/64,mid=(a+b)*.5;
   const center=[192,sign*(87+16*Math.sin(mid)),16*Math.cos(mid)-9];
   for(let j=0;j<24;j++){
    const u=j*tau/24,v=(j+1)*tau/24;
    facet([elbow(a,u),elbow(a,v),elbow(b,v),elbow(b,u)],'#964824',center);
   }
  }
  turn(192,sign*103,[[15.8,-6],[15.8,-3,ink],[14.2,-2.1,brass],[12.6,-2,iron],
   [11.8,.3,iron],[9.2,.3,brass]],28);
  const y=sign*66;
  sleeve(y-18,y+18,12,12,iron);
  for(const d of [-14,14]){
   sleeve(y+d-3,y+d+3,14,14,'#77664f');
   sleeve(y+d+3,y+d+3.7,14,12.2,tin);
   sleeve(y+d-3,y+d-3.7,14,12.2,brass);
  }
  box(192,y,39,14,-6,4,iron,2);
  for(const shoulder of [-18,18])sleeve(y+shoulder,y+shoulder*1.088,12,9,tin);
  box(192,y,29,12,16.4,21,brass,1.8);
  for(const e of [-1,1]){
   box(192+13.7*e,y,3,12,3.7,20,iron,1);
   screw(192+10*e,y,21,2.6,.67);
  }
 }

 return m;
}

// Leave the offline crew-fit pod and its cached engineering sheet alone.
// Repaint its pressure shell and inspection covers only for this insert.
function custodyPressureShell(){
 const source=Landmarks.rescuePod(),m={...source,uv:[],surfaceAtlas:custodyPressureSheet,canvasDepth:true};
 for(let k=0;k<source.p.length;k+=3){
  const index=k*2/3;
  if(!(source.uv?.[index]>=0)){m.uv.push(-1,-1);continue}
  const x=source.p[k],y=source.p[k+1],z=source.p[k+2];
  m.uv.push(.5+.51*x,.75-.27*y+.031*z);
 }
 return m;
}
