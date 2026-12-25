'use strict';

// The covered pad below the western cut. X runs right, Y up and Z toward the
// freighter. The cavern mouth is on the left, beyond the last bay marker.
const goldenDeckAtlas='art/golden-loading-materials.webp';
const goldenWet=0,goldenTeal=1,goldenTread=2,goldenQuilt=3;
const goldenRamp={x0:.95,x1:4.55,z0:7.6,z1:12.2,y:1.42};
const goldenRampSlope=goldenRamp.y/(goldenRamp.z1-goldenRamp.z0);
const goldenBeacons=[[-3.0,5.4],[-3.4,9.2],[-3.6,13.6],[-3.7,18],[6.3,7.6]];
const goldenPadLamps=[[-2.7,4.15,8.6],[5.95,4.35,6.4]];
const goldenTrolleyRack={y:1.055,scale:.53};
function goldenRampHeight(z){return clamp((z-goldenRamp.z0)*goldenRampSlope,0,goldenRamp.y)}
function buildGoldenLoading(kit){
 const {mesh,box,tube,quad,join,cap,grow}=kit,rand=grow(80911);
 const iron='#2f3535',steel='#535a59',yellow='#b08a36',rust='#7a4a30';
 const floor=mesh();floor.surfaceAtlas=goldenDeckAtlas;floor.uv=[];
 for(let i=0;i<9;i++)for(let j=0;j<15;j++){
  const x0=-9+i*2.4,z0=-5+j*2.4,x1=x0+2.4,z1=z0+2.4,start=floor.p.length,turn=Math.floor(rand()*4);
  quad(floor,[x0,0,z0],[x0,0,z1],[x1,0,z1],[x1,0,z0],'#3d3d3b',0,[x0,-1,z0]);
  for(let k=start;k<floor.p.length;k+=3){
   let u=(floor.p[k]-x0)/2.4,v=(floor.p[k+2]-z0)/2.4;
   for(let r=0;r<turn;r++)[u,v]=[v,1-u];
   const uv=atlasQuarter(goldenWet,u,v);floor.uv[k/3*2]=uv[0];floor.uv[k/3*2+1]=uv[1];
  }
 }
 // Guide paint for the trolley, worn through at the wheel tracks.
 for(let i=0;i<13;i++)if(i%4!==2)for(const x of [.72,4.78])box(floor,[x,.001,-1.6+i*.72],[.085,.004,.58],'#a8823c');
 const m=mesh();m.surfaceAtlas=goldenAtlas;m.uv=[];
 for(const [a,b,c,d] of [[[-9.4,-1,-6],[-9.4,-1,10.8],[-9.4,10,10.8],[-9.4,10,-6]],[[11.6,-1,-6],[11.6,-1,28],[11.6,10,28],[11.6,10,-6]],[[-10,9.2,-6],[-10,9.2,27],[12,9.2,27],[12,9.2,-6]]])quad(m,a,b,c,d,'#241a18',0,[1+(a[0]-1)*2,a[1]>5&&b[1]>5?20:4,10]);
 // The roof and the walls are one excavated vault. The arch is cut from the
 // same bedding, leaving a ragged mouth above the canyon.
 goldenStrata(kit,m,{at:(z,y)=>[-7.6-.20*Math.sin(z*.5)+.035*y*y*.55,y,z],out:()=>[1,0,0],u0:-5,u1:10.5,v0:-.4,v1:8.8,rand,size:1.35,depth:.7});
 goldenStrata(kit,m,{at:(z,y)=>[10.3+.2*Math.sin(z*.6)-.035*y*y*.55,y,z],out:()=>[-1,0,0],u0:-5,u1:27,v0:-.4,v1:8.8,rand,size:1.5,depth:.7});
 goldenStrata(kit,m,{at:(x,z)=>[x,7.9-.018*(x-1)*(x-1)+.18*Math.sin(z*.6+x),z],out:()=>[0,-1,0],u0:-8.4,u1:11,v0:-5,v1:27,rand,size:1.7,depth:.75});
 // Wall across the back, with an arch at the left.
 const mouth={x:-6.6,y:.2,rx:5.1,ry:5.9};
 const clear=(x,y)=>((x-mouth.x)/mouth.rx)**2+((y-mouth.y)/mouth.ry)**2;
 const rows=[];
 for(let j=0;j<=20;j++){
  const row=[];
  for(let i=0;i<=46;i++){
   const x=-9+i*.44,y=-.3+j*.44;
   row.push([x,y,24.2+.35*Math.sin(x*1.9+y)+.28*Math.sin(y*2.7-x)+.18*rand()]);
  }
  rows.push(row);
 }
 for(let j=0;j<20;j++)for(let i=0;i<46;i++){
  const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];
  if(clear((a[0]+c[0])/2,(a[1]+c[1])/2)<1)continue;
  const start=m.p.length;quad(m,a,b,c,d,'#5c4139',0,[a[0],a[1],40]);goldenSkin(m,start,goldenRock,2.6,.15);
 }
 // Broken blocks follow the lip, so the edge has thickness against the sky.
 for(let i=0;i<32;i++){
  const a=Math.PI*(i/31*.64-.02),r=1.02+.05*rand(),x=mouth.x+mouth.rx*r*Math.cos(a),y=mouth.y+mouth.ry*r*Math.sin(a);
  const start=m.p.length,s=.32+.26*rand(),spin=rand()*3;
  const ring=(h,k)=>Array.from({length:7},(_,n)=>{const q=n*Math.PI*2/7+spin,w=s*k*(.78+.35*rand());return [x+w*Math.cos(q),y+w*Math.sin(q),23.85+h]});
  const parts=[ring(-.42,.62),ring(-.18,1.05),ring(.55,1.1)];join(m,parts[0],parts[1],'#694d42');join(m,parts[1],parts[2],'#694d42');cap(m,parts[0],'#694d42',0,[x,y,25]);
  goldenSkin(m,start,goldenRock,1.7,rand());
 }
 // Three worn ridgelines outside. Each slopes back from its foot, so the
 // low sun catches the shelves instead of a flat screen.
 for(const [z,h,x0,x1,phase] of [[34,1.5,-20,4,.4],[47,4.4,-34,8,1.7],[66,8.6,-48,14,3.1]]){
  const N=44,L=9,start=m.p.length;
  const crest=x=>h*(.66+.20*Math.sin(x*.31+phase)+.13*Math.sin(x*.83+phase*3)+.06*Math.sin(x*2.3)+.03*Math.sin(x*5.1+phase));
  const p=(i,j)=>{const x=x0+(x1-x0)*i/N,t=j/L,bench=(Math.floor(t*4)+smoothStep(clamp((t*4%1-.45)/.5,0,1)))/4;
   return [x+.3*Math.sin(j*2+i),-2.6+(crest(x)+2.6)*t,z+5.5*bench+.55*Math.sin(x*.9+j*.8)+.3*Math.sin(x*2.7-j)]};
  for(let i=0;i<N;i++)for(let j=0;j<L;j++)quad(m,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),'#694d42',0,[p(i,j)[0],-4,z+60]);
  goldenSkin(m,start,goldenRock,7+z*.1,phase);
 }
 // Lamp gantry, cable tray and power trunking.
 for(const [x,,z] of goldenPadLamps){
  tube(m,[x,0,z],[x,3.9,z],.055,.045,steel,10);box(m,[x,.035,z],[.46,.07,.46],iron);
  box(m,[x,4.12,z-.02],[.74,.44,.20],iron);
  for(const s of [-1,1])box(m,[x+s*.18,4.12,z-.128],[.31,.34,.02],s<0||x>0?'#e9f3f1':'#dceaf0',.92);
  for(const s of [-1,1])tube(m,[x+s*.38,4.32,z-.10],[x+s*.38,3.90,z-.10],.014,.014,steel,6);
 }
 for(let j=0;j<10;j++){box(m,[-6.9,5.25,-4+j*1.45],[.42,.05,1.40],'#3a403f');tube(m,[-7.6,6.1,-4+j*1.45],[-6.72,5.26,-4+j*1.45],.022,.022,iron,6)}
 for(const x of [-7,-6.92,-6.82])tube(m,[x,5.32,-5],[x,5.32,10.2],.034,.034,x<-6.95?'#604536':iron,8);
 // Red lane beacons with low steel guards.
 for(const [x,z] of goldenBeacons){
  box(m,[x,.045,z],[.30,.09,.30],iron);tube(m,[x,.09,z],[x,.21,z],.075,.062,'#d8200c',14,.72);tube(m,[x,.21,z],[x,.235,z],.066,.04,iron,14);
  for(const s of [-1,1])tube(m,[x+s*.12,.09,z],[x+s*.05,.27,z],.010,.010,steel,6);
 }
 // Stacked cases and two gas bottles left by the evacuation.
 for(const [x,y,z,w,h,d,a] of [[-5.9,0,4.0,1.15,.62,.78,.12],[-5.82,.62,4.05,.84,.44,.62,-.08],[-6.05,0,6.2,1.05,.70,.76,-.10],[6.7,0,4.9,1.1,.64,.78,.1],[6.85,.64,4.85,.8,.4,.6,-.14],[-5.6,0,1.5,1.0,.6,.7,.22]])goldenFieldCase(kit,m,[x,y,z],[w,h,d],a);
 for(const [x,z] of [[-5.1,7.35],[-4.74,7.52]]){tube(m,[x,.04,z],[x,1.18,z],.135,.135,'#64736c',20);tube(m,[x,1.18,z],[x,1.31,z],.135,.045,'#64736c',20);tube(m,[x,1.31,z],[x,1.40,z],.034,.03,'#a08758',10)}
 return {floor,rock:m,freighter:buildGoldenFreighter(kit),trolley:buildGoldenTrolley(kit)};
}
// The stern of the Dapple Mare. The drawn ship is six decks long in flight,
// so only the last bay and its lowered ramp fit under this roof.
function buildGoldenFreighter(kit){
 const {mesh,box,tube,quad,join}=kit,m=mesh(),{x0,x1,z0,z1,y}=goldenRamp;
 m.surfaceAtlas=goldenDeckAtlas;m.uv=[];
 const iron='#2c3233',steel='#596160',trim='#86603f',lamp='#ffdca6',cx=(x0+x1)/2;
 const plate=(p,size,tile=goldenTeal,scale=2.1,shift=0)=>{const start=m.p.length;box(m,p,size,'#48615f');goldenSkin(m,start,tile,scale,shift)};
 const strut=(a,b,r,c=steel,n=10,e=0)=>tube(m,a,b,r,r,c,n,e);
 // Bevelled transom around the cargo opening.
 const top=y+2.95,back=26,face=z1+.05;
 const outer=[[x0-2.5,y-.05],[x0-2.9,y+.75],[x0-2.75,y+3.0],[x0-1.7,y+4.35],[x1+1.7,y+4.35],[x1+2.75,y+3.0],[x1+2.9,y+.75],[x1+2.5,y-.05]];
 for(let i=0;i<outer.length;i++){
  const a=outer[i],b=outer[(i+1)%outer.length],start=m.p.length,mid=[cx,y+2,20];
  for(let k=0;k<6;k++){
   const p=face+(back-face)*k/6,q=face+(back-face)*(k+1)/6-.025;
   quad(m,[...a,p],[...b,p],[...b,q],[...a,q],'#48615f',0,mid);
  }
  goldenSkin(m,start,goldenTeal,2.6,.2*i);
 }
 const wall=(ax,bx,ay,by,shift)=>plate([(ax+bx)/2,(ay+by)/2,face+.09],[bx-ax,by-ay,.18],goldenTeal,2.4,shift);
 wall(x0-2.42,x0,y-.03,y+1.45,.1);wall(x0-2.58,x0,y+1.46,top,.35);wall(x1,x1+2.42,y-.03,y+1.45,.5);wall(x1,x1+2.58,y+1.46,top,.75);
 wall(x0-2.0,cx,top+.01,y+4.12,.2);wall(cx,x1+2.0,top+.01,y+4.12,.9);
 // Rounded frame, lock pins and the hinge at the sill.
 for(const x of [x0-.09,x1+.09]){
  box(m,[x,(y+top)/2,face-.10],[.20,top-y+.2,.30],iron);
  for(let i=0;i<6;i++)strut([x,y+.35+i*.47,face-.27],[x,y+.35+i*.47,face-.22],.036,trim,8);
 }
 box(m,[cx,top+.09,face-.10],[x1-x0+.38,.20,.30],iron);
 box(m,[cx,top+.015,face-.18],[x1-x0-.5,.05,.09],lamp,.95);
 for(let i=0;i<7;i++)strut([x0+.10+i*.57,y-.045,face-.05],[x0+.42+i*.57,y-.045,face-.05],.055,steel,12);
 // Hold interior: tread floor, ribs, webbing and warm strip lights.
 plate([cx,y-.04,(face+back)/2],[x1-x0+.36,.08,back-face],goldenTread,1.7);
 for(const [x,s] of [[x0-.17,1],[x1+.17,-1]]){
  plate([x,(y+top)/2,(face+back)/2],[.10,top-y,back-face],goldenTeal,2.8,.6);
  for(let i=0;i<9;i++){
   const z=face+.9+i*1.45;
   box(m,[x+s*.10,(y+top)/2,z],[.12,top-y,.13],steel);
   box(m,[x+s*.155,y+2.42,z+.72],[.05,.07,.92],lamp,.9);
   for(const h of [.62,1.2])strut([x+s*.13,y+h,z],[x+s*.13,y+h,z+1.45],.020,trim,6);
  }
 }
 plate([cx,top+.06,(face+back)/2],[x1-x0+.36,.10,back-face],goldenTeal,3,.4);
 for(let i=0;i<9;i++)box(m,[cx,top-.05,face+.9+i*1.45],[x1-x0+.3,.12,.13],steel);
 plate([cx,(y+top)/2,back-.1],[x1-x0+.36,top-y,.1],goldenTeal,2,.1);
 for(const [x,z,h] of [[x0+.62,15.2,.9],[x0+.55,16.6,1.1],[x1-.6,16.0,.8],[x1-.58,17.3,1.2]])goldenHoldCase(kit,m,[x,y,z],h);
 // Ramp surface. Its foot is a tapered steel lip with rubber blocks.
 let start=m.p.length;
 const A=[x0,.018,z0],B=[x1,.018,z0],C=[x1,y,z1],D=[x0,y,z1];
 quad(m,A,B,C,D,'#4c5150',0,[cx,-3,z1]);
 const N=14;
 for(let i=0;i<m.p.length-start;i+=3){
  const at=start+i,u=(m.p[at]-x0)/(x1-x0),v=(m.p[at+2]-z0)/(z1-z0),uv=atlasQuarter(goldenTread,u,v);m.uv[at/3*2]=uv[0];m.uv[at/3*2+1]=uv[1];
 }
 for(let i=1;i<N;i++){const z=z0+(z1-z0)*i/N;box(m,[cx,goldenRampHeight(z)+.024,z],[x1-x0-.34,.018,.035],'#777b77')}
 for(const x of [x0,x1]){
  quad(m,[x,.02,z0],[x,y,z1],[x,y-.20,z1],[x,0,z0+.28],trim,0,[cx,1,11]);
  strut([x,.055,z0],[x,y+.035,z1],.040,'#a8803d',10);
  strut([x+(x<cx?-.02:.02),y+2.0,z1-.12],[x,goldenRampHeight(10.1),10.1],.026,'#aeb1aa',10);
  strut([x+(x<cx?-.02:.02),y+2.0,z1-.12],[x+(x<cx?-.01:.01),y+1.15,z1-1.0],.045,steel,12);
 }
 // Main engine shrouds, twin heat rings and four jointed landing legs.
 for(const s of [-1,1]){
  const ex=cx+s*3.58,ey=y+2.15,ring=(z,r,n=28)=>Array.from({length:n},(_,i)=>[ex+r*Math.cos(i*Math.PI*2/n),ey+r*Math.sin(i*Math.PI*2/n),z]);
  start=m.p.length;join(m,ring(11.55,.98),ring(12.3,1.14),'#48615f');join(m,ring(12.3,1.14),ring(18,1.18),'#48615f');goldenSkin(m,start,goldenTeal,2.2,.3);
  join(m,ring(11.55,.98),ring(11.50,.86),steel);join(m,ring(11.50,.86),ring(12.9,.58),iron);
  join(m,ring(12.9,.58),ring(12.88,.02),'#5b2e20',.10);
  for(const r of [.90,.72])for(let i=0;i<28;i++){const p=k=>[ex+r*Math.cos(k*Math.PI/14),ey+r*Math.sin(k*Math.PI/14),11.56+(.9-r)*2.6];strut(p(i),p(i+1),.022,trim,5)}
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;strut([ex+.18*Math.cos(a),ey+.18*Math.sin(a),12.70],[ex+.84*Math.cos(a),ey+.84*Math.sin(a),11.72],.020,steel,6)}
  box(m,[ex-s*.98,ey,14.4],[.7,.8,3.2],iron);
  const lx=cx+s*2.95;
  strut([lx,y+.1,13.2],[lx+s*.12,.72,12.95],.14,steel,16);strut([lx+s*.12,.80,12.95],[lx+s*.14,.14,12.95],.086,'#b2b5ae',14);
  strut([lx-s*.42,y+.05,13.8],[lx+s*.12,.75,12.95],.045,trim,10);
  box(m,[lx+s*.14,.075,12.95],[.78,.15,.95],iron);box(m,[lx+s*.14,.165,12.95],[.58,.05,.72],steel);
  for(const h of [0,.55])box(m,[cx+s*2.18,y+3.52+h*.45,face-.03],[.36,.09,.05],s<0?'#e5b46a':'#e5b46a',.7);
 }
 return m;
}
function goldenHoldCase(kit,m,[x,y,z],h){
 const {box}=kit,start=m.p.length;box(m,[x,y+h/2,z],[.86,h,.96],'#6d5a43');goldenSkin(m,start,goldenQuilt,1.2,z);
 for(const dy of [.08,h-.08])box(m,[x,y+dy,z],[.89,.05,.99],'#4e4a3f');
}
// The research panels as they stand under the work lamps of the loading cut.
// They wear the same basalt print as the doorway they came from.
function buildGoldenPanels(kit){
 const m=buildSenetPanels(kit);
 m.surfaceAtlas='art/golden-trench-materials.webp';
 for(let i=0;i<m.uv.length;i+=2)if(m.uv[i]>=0){const uv=atlasQuarter(goldenBasalt,.8*m.uv[i],.8*m.uv[i+1]);m.uv[i]=uv[0];m.uv[i+1]=uv[1]}
 return m;
}
// Low recovery trolley. Its cradle holds the bench rack by the lower tray.
function buildGoldenTrolley(kit){
 const {mesh,box,tube}=kit,m=mesh(),yellow='#c1953a',iron='#2f3535',steel='#707672';
 m.surfaceAtlas=goldenDeckAtlas;m.uv=[];
 const strut=(a,b,r,c=yellow,n=12)=>tube(m,a,b,r,r,c,n);
 for(const z of [-.40,.40])box(m,[0,.315,z],[1.98,.10,.07],yellow);
 for(const x of [-.95,-.32,.32,.95])box(m,[x,.315,0],[.07,.09,.80],yellow);
 let start=m.p.length;box(m,[0,.385,0],[1.94,.045,.90],'#4c5150');goldenSkin(m,start,goldenTread,1.2);
 start=m.p.length;box(m,[0,.428,0],[1.70,.042,.62],'#8d5229');goldenSkin(m,start,goldenQuilt,.72);
 for(const x of [-.74,.74])for(const s of [-1,1]){
  const z=s*.36;
  tube(m,[x,.145,z-s*.045],[x,.145,z+s*.045],.143,.143,'#1f2324',28);
  tube(m,[x,.145,z+s*.046],[x,.145,z+s*.054],.084,.076,steel,20);
  tube(m,[x,.145,z-s*.054],[x,.145,z-s*.046],.076,.084,steel,20);
  for(const d of [-1,1])box(m,[x,.205,z+d*.063],[.055,.17,.013],iron);
  box(m,[x,.283,z],[.15,.026,.15],iron);
 }
 for(const s of [-1,1]){
  // End hoops carry the push bar. Padded stops keep the stone off the rail.
  const x=s*.96;
  // Quilted backs and a cross strap hold each stone above the tray.
  const back=m.p.length;box(m,[s*.366,1.03,.115],[.70,1.16,.10],'#8d5229');goldenSkin(m,back,goldenQuilt,.72,.3*s);
  for(const dy of [.62,1.38])box(m,[s*.366,dy,.18],[.74,.06,.05],yellow);
  box(m,[s*.366+.02,1.03,-.098],[.062,1.12,.012],'#6b6748');box(m,[s*.366,.93,-.104],[.70,.058,.012],'#6b6748');
  box(m,[s*.366+.02,.93,-.114],[.10,.095,.018],'#9b9a90');box(m,[s*.366+.02,.93,-.124],[.05,.045,.012],iron);
  for(const z of [-.36,.36])strut([x,.36,z],[x,1.05,z],.021);
  strut([x,1.05,-.36],[x,1.05,.36],.021);strut([x,.72,-.36],[x,.72,.36],.016);
  tube(m,[x,1.05,-.22],[x,1.05,.22],.027,.027,'#27292a',14);
  for(const z of [-.24,.24]){const first=m.p.length;box(m,[s*.865,.62,z],[.07,.40,.13],'#8d5229');goldenSkin(m,first,goldenQuilt,.5,z)}
 }
 for(const z of [-.375,.375])for(const x of [-.58,0,.58]){
  box(m,[x,.445,z],[.07,.09,.03],steel);tube(m,[x,.47,z],[x,.50,z],.016,.012,iron,8);
 }
 return m;
}
