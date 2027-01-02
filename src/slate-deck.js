'use strict';

// Receiving deck three aboard Slate Reach. X runs right, Y up and Z along the
// transfer lane toward the sickbay hatch. Metres, with the deck plate at zero.
const slateDeckAtlas='art/slate-deck-materials.webp';
const slatePlate=0,slateFloor=1,slateRib=2,slateGirder=3;
const slateHatch={z:19,half:2.05,top:3.95,cut:1.05};
const slateWall={left:-12.4,right:7.2,back:-15,roof:7.5};
const slateSconces=[[6.72,3.55,1.4],[6.72,3.55,7.8],[6.72,3.55,14.2],[-3.55,3.0,18.5],[3.55,3.0,18.5],[-3.4,3.3,-14.5],[3.4,3.3,-14.5]];
const slateWorkLights=[[1.2,7.02,-6],[1.2,7.02,3.6],[1.2,7.02,11.6]];
const slateBench={pos:[4.92,0,.30],top:.90,size:[.98,.56]};
const slateStreaks=new Map();
// A lamp smeared by fine ripples in a film of water. Broken across its length
// and soft at every edge, so it can lie over the deck print.
function deckStreak(path){
 if(slateStreaks.has(path))return slateStreaks.get(path);
 const tile=document.createElement('canvas'),w=tile.width=96,h=tile.height=256,g=tile.getContext('2d'),image=g.createImageData(w,h),rand=seeded(path);
 const rgb=path.endsWith('warm')?[255,176,92]:[186,214,240],rows=[];
 for(let j=0,a=.5,b=.5;j<h;j++){a+=(rand()-a)*.55;b+=(rand()-b)*.10;rows.push([.42+.58*a+.35*(b-.5),(a-.5)*13+(b-.5)*20])}
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const v=Math.abs(j/(h-1)*2-1),[gain,shift]=rows[j],u=(i-w/2-shift*(1-v))/(w*(.19+.07*gain)),k=4*(j*w+i);
  const edge=smoothStep(clamp((1-Math.abs(i/(w-1)*2-1))*4,0,1));
  const alpha=Math.exp(-u*u)*(1-smoothStep(v))*gain*edge;
  image.data.set([...rgb,Math.round(255*clamp(alpha,0,1))],k);
 }
 g.putImageData(image,0,0);slateStreaks.set(path,tile);return tile;
}
// The bench photograph was lit by an orange lamp. Out on the deck the same
// case hangs under white work lights, so its metal returns to plain steel.
let slateSteel=null;
function slateCaseSteel(){
 if(slateSteel)return slateSteel;
 const photo=Art.image('art/slate-customs-case.webp');if(!photo)return null;
 const sheet=document.createElement('canvas'),w=sheet.width=photo.width>>3,h=sheet.height=photo.height>>3,g=sheet.getContext('2d');
 // The case is about a hundred pixels wide in the talk. The full print would
 // break up into bright and dark grains at that size.
 g.imageSmoothingQuality='high';g.drawImage(photo,0,0,w,h);
 const pixels=g.getImageData(0,0,w,h),d=pixels.data;
 for(let i=0;i<d.length;i+=4){
  const v=.30*d[i]+.55*d[i+1]+.15*d[i+2],metal=smoothStep(clamp((v-34)/26,0,1)),lift=v+(88+v*.42-v)*metal;
  d[i]=Math.min(255,lift*.94);d[i+1]=Math.min(255,lift*.99);d[i+2]=Math.min(255,lift*1.05);
 }
 g.putImageData(pixels,0,0);return slateSteel=sheet;
}
function slateOctagon(grow,z,lift=0){
 const {half,top,cut}=slateHatch,w=half+grow,h=top+grow,c=cut+grow*.41,y=lift-Math.min(grow,.0);
 return [[-w+c,y,z],[w-c,y,z],[w,y+c,z],[w,h-c,z],[w-c,h,z],[-w+c,h,z],[-w,h-c,z],[-w,y+c,z]];
}
function buildSlateDeck(kit){
 const {mesh,box,tube,quad,cap,join}=kit;
 const iron='#2b3034',steel='#5a6064',pale='#7e8486',yellow='#a8822f',brass='#8d7443';
 const floor=mesh();floor.surfaceAtlas=slateDeckAtlas;floor.uv=[];
 for(let i=0;i<9;i++)for(let j=0;j<15;j++){
  const x0=-12.6+i*2.4,z0=-15+j*2.4,x1=x0+2.4,z1=Math.min(19,z0+2.4),start=floor.p.length,turn=(i*7+j*5)%4;
  quad(floor,[x0,0,z0],[x0,0,z1],[x1,0,z1],[x1,0,z0],'#33373a',0,[x0,-1,z0]);
  for(let k=start;k<floor.p.length;k+=3){
   let u=(floor.p[k]-x0)/2.4,v=(floor.p[k+2]-z0)/2.4;
   for(let r=0;r<turn;r++)[u,v]=[v,1-u];
   const uv=atlasQuarter(slateFloor,u,v);floor.uv[k/3*2]=uv[0];floor.uv[k/3*2+1]=uv[1];
  }
 }
 // The guide stripe is scuffed through where trolleys cross it.
 for(let i=0;i<46;i++)if(i%9!==5&&i%13!==7)box(floor,[-1.98,.001,-14.4+i*.72],[.115,.004,.70],yellow);
 for(let i=0;i<68;i++){
  box(floor,[-2.36,.002,-14.6+i*.49],[.34,.004,.45],'#0c0f11');
  for(let k=0;k<5;k++)box(floor,[-2.36,.006,-14.78+i*.49+k*.09],[.31,.008,.030],steel);
 }
 const m=mesh();m.surfaceAtlas=slateDeckAtlas;m.uv=[];
 const plate=(tile,size,shift,draw)=>{const start=m.p.length;draw();goldenSkin(m,start,tile,size,shift)};
 // Flat plating. Split each sheet where the print folds back on itself, so
 // the rivets keep their shape however long the wall is.
 const sheet=(place,u0,u1,v0,v1,back,size=2.8,shift=0,tile=slatePlate)=>{
  const cuts=(a,b,k)=>{const out=[a];for(let q=Math.floor((a/size+k)+1e-6)+1;(q-k)*size<b-1e-6;q++)out.push((q-k)*size);out.push(b);return out};
  const us=cuts(u0,u1,shift),vs=cuts(v0,v1,.12);
  for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){
   const start=m.p.length,[a,b,c,d]=[us[i-1],us[i],vs[j-1],vs[j]],side=[(a+b)/2/size+shift,(c+d)/2/size+.12].map(Math.floor);
   quad(m,place(a,c),place(b,c),place(b,d),place(a,d),'#39434b',0,back);
   const axes=[place(1,0),place(0,1)].map((p,k)=>p.map((x,n)=>x-place(0,0)[n]).findIndex(x=>x));
   for(let k=start;k<m.p.length;k+=3){
    const fold=[u0,v0].map((_,n)=>{const q=m.p[k+axes[n]]/size+[shift,.12][n]-side[n];return clamp(side[n]%2?1-q:q,0,1)});
    const uv=atlasQuarter(tile,fold[0],1-fold[1]);m.uv[k/3*2]=uv[0];m.uv[k/3*2+1]=uv[1];
   }
  }
 };
 const beam=(a,b,r=.11,tile=slateGirder)=>plate(tile,1.7,a[2]*.13,()=>tube(m,a,b,r,r,'#3b3230',4,0,Math.PI/4));
 const rivets=(at,step,count,axis)=>{for(let i=0;i<count;i++){const p=V.add(at,V.mul(step,i));tube(m,p,V.add(p,axis),.030,.020,steel,6)}};
 // Roof and port side.
 sheet((x,z)=>[x,7.5,z],-12.6,7.4,-15,19.2,[0,9,0],3.2);
 sheet((z,y)=>[-12.4,y,z],-15,19.2,0,7.5,[-14,3,0]);
 for(let z=-13.4;z<19;z+=3.2){
  plate(slateGirder,1.7,z*.07,()=>box(m,[-12.15,3.75,z],[.46,7.5,.44],'#3b3230'));
  plate(slateRib,2.2,z*.2,()=>box(m,[-12.27,1.35,z+1.6],[.16,1.9,2.5],'#4a5052'));
 }
 // Starboard side. Each bay has a deep window with chamfered corners.
 const wx=slateWall.right;
 for(let i=0;i<11;i++){
  const z0=-15+i*3.2,z1=z0+3.2,a=z0+.42,b=z1-.42,lo=1.18,hi=3.72,c=.52;
  const hole=[[a+c,lo],[b-c,lo],[b,lo+c],[b,hi-c],[b-c,hi],[a+c,hi],[a,hi-c],[a,lo+c]];
  const at=(x,p)=>[x,p[1],p[0]];
  plate(slatePlate,2.7,i*.23,()=>{
   const back=[wx+2,2,(z0+z1)/2];
   for(const [e,s] of [[a,1],[b,-1]])for(const [y,t] of [[lo,1],[hi,-1]])cap(m,[[wx,y,e],[wx,y,e+s*c],[wx,y+t*c,e]],'#39434b',0,back);
  });
  for(const [u,v,y,h] of [[z0,z1,0,lo],[z0,z1,hi,7.5],[z0,a,lo,hi],[b,z1,lo,hi]])sheet((z,y)=>[wx,y,z],u,v,y,h,[wx+2,2,z0]);
  // A bevelled armour ring lines the opening and shows its thickness.
  const grow=(k,x)=>hole.map(([z,y])=>[x,y+Math.sign(y-2.45)*k,z+Math.sign(z-(a+b)/2)*k]);
  const rings=[grow(.15,wx-.01),grow(.13,wx-.09),grow(.03,wx-.10),grow(-.02,wx-.03),grow(-.02,wx+.42)];
  plate(slateRib,3.4,i*.17,()=>{for(let k=1;k<rings.length;k++)for(let q=0;q<8;q++){
   const w=(q+1)%8;quad(m,rings[k-1][q],rings[k-1][w],rings[k][w],rings[k][q],'#5b6266',0,k<3?[wx+1,2.45,(a+b)/2]:V.add(rings[k][q],[0,Math.sign(rings[k][q][1]-2.45),Math.sign(rings[k][q][2]-(a+b)/2)]));
  }});
  for(const [z,y] of grow(.085,0).map(p=>[p[2],p[1]]))tube(m,[wx-.095,y,z],[wx-.125,y,z],.032,.024,pale,6);
  plate(slateGirder,1.7,i*.11,()=>box(m,[wx-.16,3.75,z0],[.40,7.5,.46],'#3b3230'));
  rivets([wx-.37,.35,z0-.14],[0,.42,0],17,[-.022,0,0]);rivets([wx-.37,.35,z0+.14],[0,.42,0],17,[-.022,0,0]);
  plate(slateRib,2.1,i*.4,()=>box(m,[wx-.10,.56,(z0+z1)/2],[.14,.82,2.5],'#4a5052'));
 }
 for(const [y,r] of [[4.62,.11],[4.90,.065],[5.06,.065],[5.38,.15]]){
  tube(m,[wx-.55,y,-15],[wx-.55,y,18.9],r,r,r>.14?'#5a4b40':r>.1?'#4c5458':'#6a5a44',12);
  for(let z=-13.4;z<18;z+=3.2)tube(m,[wx-.55,y,z-.09],[wx-.55,y,z+.09],r+.022,r+.022,iron,12);
 }
 // Trusses carry the roof over the lane.
 for(let z=-11.8;z<17;z+=4.8){
  beam([-12.3,5.75,z],[7.1,5.75,z],.16);beam([-12.3,7.2,z],[7.1,7.2,z],.14);
  for(let i=0;i<8;i++){
   const x=-12+i*2.42,up=i%2;
   beam([x,up?7.1:5.85,z],[x+2.42,up?5.85:7.1,z],.075);
   plate(slateGirder,1.2,i*.2,()=>box(m,[x+2.42,up?5.98:6.98,z],[.62,.42,.20],'#3b3230'));
  }
  for(const [x,s] of [[7.0,-1],[-12.2,1]])beam([x,3.95,z],[x+s*2.1,5.7,z],.12);
 }
 for(const x of [-6.4,-.9,4.4])beam([x,6.05,-15],[x,6.05,19],.09);
 for(const [x,y,z] of slateWorkLights){
  box(m,[x,y+.12,z],[1.26,.16,.62],iron);
  for(const s of [-1,1])box(m,[x+s*.30,y+.03,z],[.52,.03,.46],'#eef3f2',.95);
  for(const s of [-1,1])tube(m,[x+s*.5,y+.18,z],[x+s*.5,7.5,z],.018,.018,steel,6);
 }
 // Sickbay hatch. Four stepped rings make one deep armoured collar.
 const wall=slateHatch.z,outer=slateOctagon(.02,wall),back=[0,2,40];
 plate(slatePlate,2.8,.4,()=>{
  for(const s of [-1,1])for(const [y,t] of [[0,1],[3.97,-1]])cap(m,[[s*2.07,y,wall],[s*1.01,y,wall],[s*2.07,y+t*1.06,wall]],'#39434b',0,back);
 });
 for(const [a,b,c] of [[-12.6,-2.07,0],[2.07,7.4,0],[-2.07,2.07,3.97]])sheet((x,y)=>[x,y,wall],a,b,c,7.5,back,2.8,.4);
 const collar=[[.74,0],[.72,-.20],[.42,-.24],[.38,-.44],[.10,-.47],[.02,-.36],[.02,.55]].map(([g,z])=>slateOctagon(g,wall+z));
 for(let k=1;k<collar.length;k++)plate(k===2||k===4?slateRib:slateGirder,k===2||k===4?1.9:1.6,k*.3,()=>{
  for(let q=0;q<8;q++){const w=(q+1)%8,p=collar[k][q];quad(m,collar[k-1][q],collar[k-1][w],collar[k][w],p,'#4a5052',0,k===6?V.add(p,V.mul(V.sub(p,[0,1.98,p[2]]),2)):[0,1.98,wall+3])}
 });
 for(let q=0;q<8;q++){
  const a=slateOctagon(.57,wall-.22)[q],b=slateOctagon(.57,wall-.22)[(q+1)%8];
  for(let k=0;k<4;k++){const p=V.mix(a,b,(k+.5)/4);if(p[1]>.1)tube(m,p,V.add(p,[0,0,-.05]),.048,.036,pale,6)}
 }
 box(m,[0,4.86,wall-.10],[1.15,.20,.20],iron);box(m,[0,4.86,wall-.22],[.98,.11,.05],'#ffe2ab',.9);
 box(m,[0,.02,wall-.05],[2.3,.05,1.1],steel);
 // Hazard boards either side of the collar.
 for(const s of [-1,1]){
  const x=s*3.55;
  box(m,[x,1.6,wall-.05],[.60,2.05,.07],'#17191a');
  for(let k=0;k<6;k++){
   const y=.66+k*.34,z=wall-.092;
   quad(m,[x-.29,y,z],[x+.29,y+.30,z],[x+.29,y+.47,z],[x-.29,y+.17,z],yellow,0,[x,y,wall]);
  }
  for(const [dx,r] of [[.86,.09],[1.12,.055],[1.27,.055]])tube(m,[x+s*dx,0,wall-.22],[x+s*dx,7.4,wall-.22],r,r,r>.08?'#4c5458':'#6a5a44',10);
 }
 // The lit passage behind the hatch, with a ward door at its far end.
 const lining=[0,3.4,6.8,10.2,13].map(z=>slateOctagon(.24,wall+.55+z));
 for(let k=1;k<lining.length;k++)for(let q=0;q<8;q++){
  const w=(q+1)%8,p=lining[k][q];
  quad(m,lining[k-1][q],lining[k-1][w],lining[k][w],p,q===0?'#5f5a50':q>2&&q<6?'#b3a182':'#a08f74',q===0?.03:.16,V.add(p,V.mul(V.sub(p,[0,1.98,p[2]]),2)));
 }
 for(let k=0;k<4;k++){
  const z=wall+1.4+k*3.3,ring=slateOctagon(.22,z),near=slateOctagon(.02,z),far=slateOctagon(.02,z+.26);
  for(let q=1;q<8;q++){const w=(q+1)%8;quad(m,ring[q],ring[w],near[w],near[q],'#6d6353',.05,[0,2,z+3]);quad(m,near[q],near[w],far[w],far[q],'#5a5145',.04,V.add(near[q],V.mul(V.sub(near[q],[0,1.98,z]),2)))}
  for(const s of [-1,1])box(m,[s*.62,4.10,z+1.7],[.70,.06,1.5],'#ffe9bd',.95);
 }
 const end=wall+13.5;
 box(m,[0,2.0,end],[5,4.6,.12],'#a89878',.14);box(m,[-.55,1.12,end-.09],[1.06,2.24,.08],'#6d7576',.08);box(m,[.55,1.12,end-.09],[1.06,2.24,.08],'#6d7576',.08);
 for(const s of [-1,1])box(m,[s*.42,1.62,end-.14],[.34,.44,.03],'#ffe7b4',.7);
 box(m,[1.62,2.0,end-.08],[.52,.15,.03],'#b32a20',.35);box(m,[1.62,2.0,end-.085],[.15,.52,.03],'#b32a20',.35);
 // The outer shutter, closed again behind the arriving ship.
 for(const [a,b,c] of [[-12.6,-6,0],[6,7.4,0],[-6,6,5.65]])sheet((x,y)=>[x,y,-14.95],a,b,c,7.5,[0,3,-20],2.8,.7);
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)plate(slateRib,2.95,0,()=>box(m,[-4.5+i*3,.96+j*1.9,-15.05],[2.94,1.84,.22],'#4a5052'));
 for(let i=0;i<22;i++)quad(m,[-5.94+i*.54,5.68,-14.93],[-5.67+i*.54,5.68,-14.93],[-5.43+i*.54,5.94,-14.93],[-5.70+i*.54,5.94,-14.93],yellow,0,[0,5,-18]);
 // Caged bulkhead lamps.
 for(const [x,y,z] of slateSconces){
  const n=x>6?[-1,0,0]:x<-12?[1,0,0]:z>0?[0,0,-1]:[0,0,1],wallAt=V.sub([x,y,z],V.mul(n,.16));
  box(m,V.add(wallAt,V.mul(n,-.02)),n[0]?[.09,.50,.24]:[.24,.50,.09],iron);
  tube(m,[x,y-.17,z],[x,y+.17,z],.078,.078,'#ffc873',14,.92);
  for(const h of [-.21,.19])tube(m,[x,y+h,z],[x,y+h+.035,z],.115,.115,steel,14);
  for(const h of [-.06,.06])tube(m,[x,y+h-.005,z],[x,y+h+.005,z],.104,.104,steel,14);
  for(let k=0;k<6;k++){const a=k*Math.PI/3;tube(m,[x+.107*Math.cos(a),y-.2,z+.107*Math.sin(a)],[x+.107*Math.cos(a),y+.2,z+.107*Math.sin(a)],.007,.007,steel,5)}
 }
 // Transit cases against the starboard side.
 for(const [x,y,z,w,h,d,a] of [[6.1,0,5.1,1.15,.62,.74,1.62],[6.15,0,6.75,1.3,.72,.78,1.55],[6.12,.72,6.7,.92,.44,.62,1.68],[6.05,0,9.0,1.1,.6,.72,1.50],[6.1,0,11.6,1.3,.7,.8,1.6],[-9.6,0,1.5,1.3,.7,.8,.1],[-9.7,.7,1.5,.9,.42,.6,-.1]]){
  plate(slateRib,Math.max(w,1),z*.31,()=>box(m,[x,y+h/2,z],[w,h,d],'#4b514c',0,a));
  const c=Math.cos(a),s=Math.sin(a),spot=(u,v,q)=>[x+c*u+s*q,y+v,z-s*u+c*q];
  for(const v of [.018,h*.68,h-.018])box(m,spot(0,v,0),[w+.022,.032,d+.022],iron,0,a);
  for(const u of [-w*.3,w*.3])for(const q of [-1,1])box(m,spot(u,h*.62,q*(d/2+.018)),[.075,.13,.03],brass,0,a);
 }
 // Kade's inspection bench. The seized key ends up here once it is signed for.
 const [bx,,bz]=slateBench.pos,[bw,bd]=slateBench.size,top=slateBench.top;
 plate(slateRib,1.2,.2,()=>box(m,[bx,top-.022,bz],[bw,.044,bd],'#565d60'));
 for(const u of [-1,1])for(const q of [-1,1])tube(m,[bx+u*(bw/2-.05),0,bz+q*(bd/2-.05)],[bx+u*(bw/2-.05),top-.04,bz+q*(bd/2-.05)],.026,.026,iron,8);
 box(m,[bx,.24,bz],[bw-.08,.026,bd-.06],iron);
 plate(slateRib,.8,.5,()=>box(m,[bx+.14,.42,bz],[.46,.33,.36],'#4b514c'));
 // Yard cranes and lit gantries beyond the glass.
 const yard=mesh();
 for(const [x,y,z,w,h] of [[62,-6,8,30,2.4],[74,-1,34,26,1.8],[58,-10,58,34,3],[88,4,72,22,1.6],[70,-4,-24,30,2.2],[96,9,20,18,1.4]]){
  box(yard,[x,y,z],[3,h,w],'#141b24',.03);
  for(let i=0;i<w*1.1;i++)box(yard,[x-1.6,y+(i%3-1)*h*.3,z-w/2+i*.9],[.1,.17,.24],i%5?'#ffd79a':'#a9d2ff',.9);
  for(let i=0;i<4;i++)box(yard,[x,y+h/2+1.5+i%2,z-w/2+i*w/3.2],[1.2,3+i%2*2,1.4],'#18202a',.03);
 }
 for(const [x,z,s] of [[60,17,1],[72,44,-1],[66,-8,1],[84,66,1]]){
  tube(yard,[x,-4,z],[x,9,z],.35,.28,'#8a6a2c',4,.10);tube(yard,[x,9,z],[x,11.5,z+s*11],.24,.14,'#8a6a2c',4,.10);tube(yard,[x,11.6,z],[x,11.4,z+s*10],.05,.05,'#8a6a2c',4,.08);
  box(yard,[x,11.9,z+s*11],[.3,.3,.3],'#ff5a44',.95);box(yard,[x-.5,9.2,z],[.2,.5,.8],'#ffe0a8',.9);
 }
 // A grounding post clipped to the visiting hull. Its cable follows the deck.
 const post=mesh();
 tube(post,[0,0,0],[0,.035,0],.20,.19,iron,20);tube(post,[0,.035,0],[0,.30,0],.062,.058,'#8f8a78',16);tube(post,[0,.30,0],[0,1.02,0],.044,.044,pale,16);
 for(const y of [.30,.98])tube(post,[0,y,0],[0,y+.045,0],.064,.064,iron,16);
 box(post,[0,1.075,0],[.27,.075,.19],'#aca38c');box(post,[0,1.117,0],[.235,.010,.155],'#8d8672');
 for(const s of [-1,1])tube(post,[s*.10,1.055,-.096],[s*.10,1.055,-.115],.016,.016,brass,10);
 box(post,[0,.80,-.052],[.15,.20,.022],yellow);
 return {floor,hull:m,yard,post};
}

// Rook and Kade talk beside the lane while the medic and two escorts take the
// pod to sickbay. The deck clock is saved, so a reload keeps every mark.
const slateDeck=(()=>{
 const cast=['rook','kade','medic','guard','port-watch'];
 const art=['slate-deck-materials','slate-customs-case','deck-engineering','sky-liberty'];
 const preload=()=>{for(const name of art)Art.cache('art/'+name+'.webp');motorCast.preload(cast);roomShader.prepare(renderer)};
 const ready=()=>cast.every(role=>motorCast.has(role))&&art.every(name=>Art.image('art/'+name+'.webp'));
 const rook={pos:[2.60,0,.78],yaw:1.98},kade={pos:[4.02,0,.92],yaw:-2.10};
 const post=goldenPlace(rook,[.36,0,.20]);
 const eyes={rook:[2.60,1.68,.78],kade:[4.02,1.60,.92]};
 const names={'Elias Rook':'rook',Kade:'kade'};
 function goldenPlace(at,local){return mountToWorld(local,at.pos,V.basis(at.yaw),1)}
 // The trolley run up to the pressure check keeps its original timing. Once
 // the pair begin to talk, the party carries on through the hatch.
 function party(deckAge,left){
  const {z,walk}=custodyDeckPose(deckAge);
  if(left==null)return {z,walk,leg:0,on:walk};
  const t=Math.max(0,deckAge-left),on=Math.min(21,1.12*Math.max(0,t-.75*(1-Math.exp(-t/.75))));
  return {z:10.3+on,walk:13+on,leg:1,on};
 }
 function sentry(state){
  // The port watch stays behind on the hatch.
  const from=[-1.62,0,10.98],to=[-2.72,0,17.55],length=dist(from,to),along=Math.min(length,state.on),k=along/length;
  const turn=smoothStep(clamp((state.on-length)/1.5,0,1)),path=Math.atan2(to[0]-from[0],to[2]-from[2]);
  return {pos:V.mix(from,to,k),yaw:path+(Math.PI-.18-path)*turn,along,distance:length,strides:10,turn};
 }
 function setupFor(frame,deckAge){
  if(frame.shot==='deck')return deckAge<5.7?'arrive':'pair';
  return {guard:'pair',sign:'kade',ward:'pair',witness:'rook',interview:'kade',buyers:'rook',classified:'kade',posting:'watch',orders:'rook',goodbye:'kade'}[frame.deckKey]||'pair';
 }
 function cameraFor(setup,t,phone,aspect){
  const drift=1-Math.exp(-t/16);
  let [eye,at,fov]={
   arrive:[[-.55-.35*drift,1.62,7.9],[1.55,1.12,-.6],.62],
   pair:[[3.62-.10*drift,1.56,-1.50+.12*drift],[2.86,1.36,4.4],.74],
   rook:[[4.02-.08*drift,1.60,-.98+.08*drift],[2.40,1.46,1.10],.60],
   kade:[[2.42+.08*drift,1.58,-.98+.08*drift],[4.18,1.38,1.0],.62],
   watch:[[3.42-.10*drift,1.62,-1.15+.3*drift],[1.20,1.52,8.5],.50]
  }[setup];
  if(phone)at=V.add(at,[0,-.16*dist(eye,at)/2.6,0]);
  if(aspect<1.35)fov=Math.min(1.3,2*Math.atan(Math.tan(fov/2)*1.35/aspect));
  const camera=lookAt(V.add(eye,[.009*Math.sin(t*.71),.006*Math.sin(t*.53+1),0]),at,fov);
  camera.closeupDetail=true;return camera;
 }
 // Turn from one mark to another about the watcher's own eyes. A straight line
 // between two marks can pass through the head and spin it round in a frame.
 function turnTo(from,a,b,t){
  const u=V.sub(a,from),v=V.sub(b,from),yaw=Math.atan2(u[0],u[2]),by=Math.atan2(Math.sin(Math.atan2(v[0],v[2])-yaw),Math.cos(Math.atan2(v[0],v[2])-yaw));
  const d=Math.hypot(u[0],u[2])*(1-t)+Math.hypot(v[0],v[2])*t,at=yaw+by*t;
  return [from[0]+d*Math.sin(at),a[1]+(b[1]-a[1])*t,from[2]+d*Math.cos(at)];
 }
 function reach(at,wrist,fingers,palm,weight=1){return goldenReach(at.pos,at.yaw,wrist,fingers,palm,weight)}
 // Both palms cradle the open case until the custody form is signed.
 function casePose(held,clock){
  const breath=.004*Math.sin(clock*1.3),up=goldenPlace(kade,[0,1.075+breath,.335]);
  if(held)return {pos:up,basis:V.basis(kade.yaw+Math.PI,-.13)};
  return {pos:[slateBench.pos[0]-.10,slateBench.top+.03,slateBench.pos[2]+.02],basis:V.basis(.42)};
 }
 function stage(frame,state,clock,t,deckAge,held){
  const sway=(phase,k=1)=>[.020*Math.sin(clock*.43+phase)*k,-.02+.008*Math.sin(clock*.61+phase*2),.011*Math.sin(clock*.37+phase)*k];
  const speaker=names[frame.speaker],pod=[0,1.25,state.z],people=[];
  const watch=sentry(state),far=state.leg?[watch.pos[0],1.66,watch.pos[2]]:pod;
  const following=frame.shot==='deck';
  // Rook stands with a hand on the grounding post. He opens it as he asks.
  const ask=goldenHold('ask',+(speaker==='rook'&&!following&&frame.deckKey!=='orders'&&t>.5&&t<4.2),0,3.6);
  const rest=reach(rook,[.31,1.165,.17],[.28,-.13,1],[.05,-1,-.05]),open=reach(rook,[.30,1.18,.36],[.12,.16,1],[-.35,.9,.1]),right={weight:1};
  for(const part of ['wrist','fingers','palm'])right[part]=V.mix(rest[part],open[part],ask);
  const glance=smoothStep(clamp(Math.sin(clock*.37)*3-1.7,0,1));
  people.push({...rook,role:'rook',phase:.83,body:sway(2.3),hands:side=>side>0?right:null,
   look:following?turnTo(eyes.rook,pod,eyes.kade,speaker==='rook'?.35:glance):V.mix(eyes.kade,frame.deckKey==='guard'||frame.deckKey==='witness'?far:[5.2,1.5,5],speaker==='rook'?.12*glance:.35*glance)});
  const settle=goldenHold('case',held?1:0,held?1:0,3.4),say=goldenHold('say',+(speaker==='kade'&&!held&&['ward','interview'].includes(frame.deckKey)&&t>.4&&t<4.6),0,3.6);
  const hold=side=>reach(kade,[side*.128,1.030,.245],[-side*.36,.05,1],[-side*.42,.88,.05]);
  const bench=reach(kade,[-.33,1.015,.30],[-.25,-.18,1],[0,-1,-.1]),talk=reach(kade,[.24,1.13,.34],[-.12,.14,1],[-.35,.88,.1]),low=reach(kade,[.235,1.0,.06],[-.55,-.45,.62],[-1,.1,-.2]);
  people.push({...kade,role:'kade',phase:.58,body:sway(1.1),hands:side=>{
   const from=side<0?bench:low,out={weight:1};
   for(const part of ['wrist','fingers','palm'])out[part]=V.mix(side<0?from[part]:V.mix(from[part],talk[part],say),hold(side)[part],settle);
   return out;
  },look:following?turnTo(eyes.kade,pod,eyes.rook,speaker==='kade'?.15:.45*glance):frame.deckKey==='posting'?V.mix(far,eyes.rook,smoothStep(clamp((t-2.4)/1.2,0,1))):
   V.mix(eyes.rook,held?casePose(true,clock).pos:[1,1.4,9],speaker==='kade'?.16*glance:.42*glance)});
  const walking={along:state.on,distance:state.leg?21:13,strides:state.leg?30:18};
  if(state.z<31){
   const medic=[0,0,state.z-2.16],grip=side=>({wrist:[side*.313,1.158,state.z-1.752],fingers:[side*.04,-.34,.94],palm:[0,-.94,-.34],weight:1});
   people.push({role:'medic',pos:medic,yaw:0,phase:.44,...walking,body:[0,-.20,0],hands:grip,look:[0,1.45,state.z+(deckAge>3?1:.2)]});
   people.push({role:'guard',pos:[1.52,0,state.z+.98],yaw:0,phase:.12,...walking,body:[.10*Math.sin(clock*.5),-.03,0],
    look:!state.leg&&state.z>-1.4&&state.z<1.4?V.mix([1.5,1.6,state.z+9],[1.9,1.45,state.z+3],.7):[1.5+3*Math.sin(clock*.33),1.55,state.z+9]});
  }
  const guard=state.leg?watch:{pos:[-1.62,0,state.z+.68],yaw:0,...walking};
  people.push({role:'port-watch',phase:.29,...guard,body:[.05*Math.sin(clock*.41),-.025,0],
   look:state.leg&&watch.turn>.3?[guard.pos[0]+5*Math.sin(clock*.23),1.5,2]:[guard.pos[0]-3*Math.sin(clock*.29),1.5,guard.pos[2]+8]});
  return {people,speaker};
 }
 let floorMap=null;
 function floorLight(actors,state,ship){
  let map=floorMap;
  if(!map){
   const x0=-12.6,z0=-15,density=16,w=320,h=544;
   map=floorMap={w,h,x0,z0,density,planeY:0,layer:'slate deck',base:new Uint8Array(w*h),pixels:new Uint8Array(w*h),revision:0};
  }
  if(map.ship!==ship.key){
   map.ship=ship.key;map.base.fill(255);
   const put=(...a)=>shadeDeckFootprint(map,map.base,...a),[x,,z]=ship.pos;
   put(x,z,ship.half*1.15,5.4,.55);put(x,z,1.7,4.6,.55);
   for(const [a,,b] of ship.gear)put(x-a,z-b,.5,.6,.7);
   for(let q=-15;q<19;q+=1.1){put(slateWall.left,q,1.2,1.1,.5);put(slateWall.right,q,.9,1.1,.42)}
   for(const [a,b] of [[6.1,5.1],[6.15,6.75],[6.05,9],[6.1,11.6],[-9.6,1.5]])put(a,b,.72,.95,.7);
   put(slateBench.pos[0],slateBench.pos[2],.72,.50,.58);put(post[0],post[2],.27,.27,.6);
  }
  map.pixels.set(map.base);
  const put=(...a)=>shadeDeckFootprint(map,map.pixels,...a);
  if(state.z<20){
   put(0,state.z,1.18,2.0,.72);
   for(const [x,z] of custodyWheelSockets)put(x,state.z+z,.16,.24,.7);
  }
  for(const actor of actors){
   const [x,,z]=actor.pos,near=slateWorkLights.reduce((a,b)=>Math.abs(b[2]-z)<Math.abs(a[2]-z)?b:a),dx=x-near[0],dz=z-near[2],l=Math.hypot(dx,dz)||1;
   put(x,z,.36,.36,.42);
   for(let i=1;i<4;i++)put(x+dx/l*i*.18,z+dz/l*i*.18,.24,.24,.20-.04*i);
   for(const side of [-1,1]){
    const f=motorPoolStep(actor,side),at=mountToWorld([.105*side,0,f.reach+.045],actor.pos,V.basis(actor.yaw),1);
    put(at[0],at[2],.16,.17,.78*(1-clamp(f.lift/.10,0,.8)));
   }
  }
  map.revision++;return map;
 }
 // Mirror every lamp in the damp plate and draw the streak where the
 // reflected ray meets the deck.
 function reflections(r,camera){
  // The painter sorts whole triangles, so a streak would show through in slivers.
  if(!r.gl)return;
  const [ex,ey,ez]=camera.eye,ahead=camera.basis[2];
  const streak=(at,color,width,length,power)=>{
   const part=ey/(ey+at[1]),x=ex+(at[0]-ex)*part,z=ez+(at[2]-ez)*part,d=Math.hypot(x-ex,z-ez)||1;
   if(d<1.2||(x-ex)*ahead[0]+(z-ez)*ahead[2]<.6||x>slateWall.right-.4)return;
   const along=[(x-ex)/d,0,(z-ez)/d];
   for(const [k,s] of [[1,1],[.5,.5]])r.card(color,[x,.013,z],width*s,0,1,power*k,true,[[along[2],0,-along[0]],V.mul(along,length/width*(2-s))]);
  };
  for(const lamp of slateSconces)streak(lamp,'deck-streak/warm',.42,2.7,.62);
  for(const lamp of slateWorkLights)streak(lamp,'deck-streak/cool',1.1,2.8,.46);
  streak([0,2.3,19.6],'deck-streak/warm',2.6,5.4,.72);
 }
 function parked(){
  const model=ship().model,mesh=shipMesh(model),half=contactTree(mesh).hi[0]*pilotHullScale,clearance=Landmarks.custodyPad[1];
  return {model,mesh,half,clearance,pos:[-2.75-half,clearance,9.4],gear:parkedGearSockets(mesh),key:model};
 }
 // Lift the painting on the first frame the live deck can be drawn.
 function curtain(frame){
  if(ready()){
   if(slateDeck.painted){
    slateDeck.painted=false;
    const image='url("'+Art.url('art/slate-receiving-deck.webp')+'")';
    if(backdrop.className==='receipt')setBackdrop('');
    dissolveStudy(image);
   }
   return false;
  }
  slateDeck.painted=true;preload();
  if(frame.shot==='deck')renderer.storyFrame('art/slate-receiving-deck.webp');
  return true;
 }
 function render(){
  const r=renderer,frame=cinema.frames[cinema.index],deckAge=cinema.deckAge||0,saved=p.mission?.transferDeck;
  if(curtain(frame))return;
  const following=frame.shot==='deck';
  // The party sets off again with the first line after the check.
  if(!following&&saved&&saved.leaveAt==null)saved.leaveAt=deckAge-(cinema.shotAge??cinema.age);
  const left=following?null:saved?.leaveAt??deckAge,state=party(deckAge,left);
  const setup=setupFor(frame,deckAge);
  if(saved&&saved.setup!==setup){saved.setup=setup;saved.setupAt=deckAge}
  const age=Math.max(0,deckAge-(saved?.setupAt??deckAge)),t=AudioDeck.recordedTime?.(VoiceBank.key(frame.line,frame.speaker))??cinema.age;
  const phone=r.canvas?.clientHeight<=520,aspect=(r.canvas?.clientWidth||16)/(r.canvas?.clientHeight||9);
  goldenPace('slate/'+setup,deckAge,age);
  const held=!saved?.caseAt&&!p.mission?.custodySigned,scene=stage(frame,state,deckAge,cinema.age,deckAge,held);
  const camera=cameraFor(setup,age,phone,aspect),flicker=1+.010*Math.sin(deckAge*7.3)+.008*Math.sin(deckAge*11.7);
  r.fog=null;r.spaceDust=null;camera.enclosedWorkroom=camera.roomLamps=true;
  // The first and last lamps burn warm and the middle one is a cold work light.
  camera.workLamps=[setup==='arrive'?[2.4,4.6,3.8,8.5*flicker]:[1.7,3.9,-1.9,5.2*flicker],[.8,6.6,setup==='arrive'?-3:8,13],[0,3.0,14.6,setup==='arrive'?4:8.5]];
  r.begin(camera,'art/sky-liberty.webp','#8796a6',prefs.quality,null,{pos:[-420,720,520],directional:true},1,null,deckAge);
  const set=Landmarks.slateDeck(),hull=parked(),light=floorLight(scene.people,state,hull);
  const mesh=(name,part,pos=[0,0,0],scale=1,basis=null,light=null)=>r.mesh('slate deck '+name,()=>part,pos,scale,basis,27,'#ffffff',null,light);
  const facing=V.basis(Math.PI);
  // Hull plating responds to lamps far more strongly than the room around it.
  // Dim them for this one draw, so the paint and panel lines stay legible.
  const lamps=list=>{if(r.gl)r.gl.uniform4fv(r.loc(r.geo,'workLamps[0]'),list.flatMap(([x,y,z,w])=>[x-camera.eye[0],y-camera.eye[1],z-camera.eye[2],w]))};
  const under=(gains,draw)=>{
   const own=camera.workLamps.map(([x,y,z,w],i)=>[x,y,z,w*gains[i]]),first=r.faces?.length;
   lamps(own);draw();lamps(camera.workLamps);
   if(!r.gl)for(let i=first;i<r.faces?.length;i++)r.faces[i].workLamps=own;
  };
  roomShader.enter(r);
  // Nearest first. The depth test then discards the parts of the room that
  // people and the ship cover, before their light is worked out.
  for(const actor of scene.people.slice().sort((a,b)=>dist(a.pos,camera.eye)-dist(b.pos,camera.eye))){
   const own=actor.role===scene.speaker,talking=own&&t<(hearthSpeech[VoiceBank.key(frame.line,frame.speaker)]?.seconds??frame.line.length*.065);
   actor.look=goldenHold('look '+actor.role,actor.look,actor.look,5.2);
   actor.jaw=own?recordedJaw(hearthSpeech[VoiceBank.key(frame.line,frame.speaker)],t):0;
   const talk=goldenHold('talk '+actor.role,+talking,0,6);
   actor.nod=talk*(.016*Math.sin(deckAge*2.7)+.010*Math.sin(deckAge*4.3))+(1-talk)*.006*Math.sin(deckAge*.9+actor.phase*8);
   actor.eye=camera.eye;actor.fitted=motorCast.standing(actor.role);
   // Kade faces the warm lamp at close range. Rook stands with his back to it.
   under(actor.role==='kade'&&setup!=='arrive'?[.40,.85,1]:[1,1,1],()=>{
    // The badge she says she has to turn in.
    if(motorCast.draw(actor,deckAge,r)&&actor.role==='kade'&&actor.fitted)patrolBadge.draw(actor,r,patrolBadge.strap);
   });
  }
  const box=casePose(held,deckAge);
  for(const part of ['shell','lining','key','lid'])r.mesh('slate deck case '+part,()=>part==='key'?SlateCase.mesh(part):{...SlateCase.mesh(part),surfaceAtlas:'slate-case/steel'},box.pos,.0215,box.basis,27);
  if(state.z<31){
   const cart=[0,0,state.z];
   r.mesh('custody-cart',Landmarks.custodyCart,cart,1,V.basis(),27);
   const wheels=V.basis(0,-state.walk/.23);
   for(const [x,z] of custodyWheelSockets)r.mesh('custody-wheel',Landmarks.custodyWheel,V.add(cart,[x,.23,z]),1,wheels,27);
   r.mesh('rescue-pod',Landmarks.rescuePod,V.add(cart,[0,1.19,0]),.91,V.basis(),27);
  }
  r.mesh('slate deck gear '+hull.model,()=>Landmarks.parkedUndercarriage(hull.gear,hull.clearance),[hull.pos[0],0,hull.pos[2]],1,facing,27);
  mesh('post',set.post,post,1,V.basis(.5));mesh('floor',set.floor,[0,0,0],1,null,light);
  roomShader.leave(r);
  under([.045,.045,.045],()=>drawShip(hull.model,hull.pos,pilotHullScale,facing,ship().livery||null,0,r));
  roomShader.enter(r);
  mesh('hull',set.hull);mesh('yard',set.yard);
  roomShader.leave(r);
  for(const [x,y,z] of slateSconces)r.glow([x,y,z],'#ffb85e',.26*flicker);
  for(const [x,y,z] of slateWorkLights)r.glow([x,y-.05,z],'#dfeaf0',.42);
  reflections(r,camera);
  r.finish(true);
 }
 return {render,preload,ready,party,sentry,stage,setupFor,cameraFor,cast,painted:false};
})();
