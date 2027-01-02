'use strict';
// The west opening passes through the runway workshop already visible from
// admissions. The ship, work platforms and rails share the same metre scale.
const motorPoolOrigin=[90,0,0];
function buildHearthMotorPool({mesh,box,tube,join,cap,quad,panel}){
 let m=mesh();const room=m,steel='#50595b',yellow='#ba9046',iron='#333d40',light='#dbd3b6';
 m.surfaceAtlas='art/hearth-motor-pool-metals.webp';m.closedSolids=true;
 const deck=mesh();deck.surfaceAtlas=m.surfaceAtlas;deck.closedSolids=true;m.floor=deck;
 const plate=(at,size,tone='#7c817b',swatch=3)=>panel(m,at,size,tone,swatch);
 const rod=(a,b,r,tone=steel,n=12)=>tube(m,a,b,r,r,tone,n);
 function post(x,z){
   plate([x,.09,z],[.52,.18,.48]);box(m,[x,4.07,z],[.098,8.05,.335],steel);
   for(const dz of [-.17,.17])box(m,[x,4.07,z+dz],[.29,8.05,.042],steel);
   for(const dx of [-.18,.18])for(const dz of [-.15,.15])
     tube(m,[x+dx,.178,z+dz],[x+dx,.205,z+dz],.034,.034,iron,6);
 }
 function beamX(x,y,z,length,d=.32){
   box(m,[x,y,z],[length,d,.055],steel);
   for(const dy of [-d/2,d/2])box(m,[x,y+dy,z],[length,.04,.23],steel);
 }
 function catwalk(x0,x1,z){
   const x=(x0+x1)/2,span=x1-x0,y=3.92;
   for(const dz of [-.68,.68])beamX(x,y,z+dz,span,.22);
   for(let at=x0+.04;at<x1;at+=.12)box(m,[at,y+.075,z],[.049,.11,1.38],steel);
   for(let side of [-1,1]){
     const rail=z+side*.67;
     for(let at=x0;at<=x1+.01;at+=1.5)rod([at,y+.14,rail],[at,y+1.10,rail],.026,yellow);
     for(const h of [.62,1.10])rod([x0,y+h,rail],[x1,y+h,rail],.024,yellow);
   }
 }
 // The high strip windows alternate with insulated wall panels. The roof
 // trusses have top and bottom chords, diagonals, bearing seats and purlins.
 for(let ix=0;ix<9;ix++)for(let iz=0;iz<7;iz++){
   panel(deck,[-9.36+ix*2.48,-.082,-7.70+iz*2.56],[2.47,.164,2.55],'#797973',1);
 }
 // The sill bridges the 95 mm undercut at the wall. The slab below
 // the expansion joints prevents the exterior showing through a seam.
 box(deck,[1,-.195,0],[23.28,.075,18.12],iron);
 for(let j=0;j<7;j++)panel(deck,[12.11,-.082,-7.70+j*2.56],[.80,.164,2.55],"#797973",1);
 for(const z of [-9,9]){
   box(m,[.61,.043,z],[22.13,.10,.28],iron);
   for(let ix=0;ix<8;ix++){
     const x=-9.03+ix*2.96;
     const inside=Math.sign(z);
     for(let j=0;j<3;j++){
       plate([x,1.055+2.11*j,z],[2.95,2.10,.18],'#6b7872',j===0?2:0);
       box(m,[x,.07+2.11*j,z-inside*.102],[2.86,.032,.045],iron);
       for(const dx of [-1.35,1.35]){
         const at=[x+dx,.15+2.11*j,z-inside*.105];
         tube(m,at,[at[0],at[1],at[2]-inside*.019],.029,.025,steel,6);
       }
     }
     plate([x,7.94,z],[2.96,.83,.21],'#7c817b',3);
     box(m,[x,6.94,z],[2.84,1.12,.09],ix%3?'#758b93':'#8fa6aa',.14);
     for(const dx of [-1.43,-.47,.47,1.43])box(m,[x+dx,6.94,z],[.055,1.20,.18],iron);
   }
 }
 for(let iz=0;iz<6;iz++){
   const z=-7.50+3*iz;
   for(let iy=0;iy<4;iy++)plate([12.66,1.055+2.11*iy,z],[.20,2.10,2.99],'#6f7473',3);
 }
 box(m,[12.62,.052,0],[.24,.12,18],iron);
 // Returns around the opening connect to the smaller workshop on the apron.
 for(const z of [-7.52,7.52])plate([-10.57,3.94,z],[.28,7.88,3.04],'#657d72',2);
 plate([-10.57,7.35,0],[.29,1.90,12.2]);
 for(const x of [-10,-4.5,1,6.5,12]){
   for(const z of [-8.62,8.62])post(x,z);
   rod([x,7.21,-8.66],[x,7.21,8.66],.094,steel);
   for(const side of [-1,1]){
     rod([x,8.02,side*8.69],[x,9.51,0],.12,iron);
     for(let j=0;j<6;j++){
       const z=j*1.44,high=9.5-z*.171;
       rod([x,7.21,side*z],[x,high,side*z],.051,steel,10);
       rod([x,7.21,side*(z+1.44)],[x,high,side*z],.055,steel,10);
     }
   }
 }
 for(let iz=0;iz<12;iz++){
   const z=-8.30+iz*1.51,top=9.62-Math.abs(z)*.171;
   for(let j=0;j<8;j++)plate([-9.14+j*2.9125,top,z],[2.905,.12,1.53],'#66716e',0);
   beamX(1.05,top-.18,z,23.2,.12);
 }
 catwalk(-8,11.5,-7.82);
 for(const x of [-6.8,5.7])for(const z of [-4.15,4.12]){
   rod([x,7.22,z],[x,6.67,z],.019,iron);
   plate([x,6.61,z],[1.83,.12,.42]);
   box(m,[x,6.539,z],[1.66,.032,.34],light,.85);
   for(const dx of [-.65,-.33,0,.33,.65])box(m,[x+dx,6.515,z],[.018,.024,.36],iron);
 }
 room.rig=hearthRigging({mesh,box,tube});
 // Low yellow inset stripes lead into the open lane at the west door.
 for(const z of [-3.08,7.38]){
   for(let x=-10;x<=.3;x+=1.20)box(m,[x,.004,z],[.87,.007,.074],yellow);
 }
 for(let i=0;i<14;i++)box(m,[1.64,.004,1.12+i*.46],[.12,.008,.25],yellow);
 // The maintenance trench has separate leaves, lifting eyes and ribbed edges.
 for(let i=0;i<10;i++){
   const x=-7.25+i*.71;
   plate([x,.012,-.9],[.68,.022,1.18],'#6b6d64',3);
   for(const z of [-1.41,-.39])box(m,[x,.030,z],[.15,.010,.042],iron);
 }
 // Tool chests and drawer pulls under a suspended hose reel.
 for(let chest=0;chest<3;chest++){
   const x=2.72+2.06*chest,z=-7.26;
   plate([x,.658,z],[1.88,1.15,.80],'#758578',2);
   for(let j=0;j<5;j++){
     const h=.25+j*.191;
     box(m,[x,h,z+.42],[1.74,.162,.055],'#77837d');
     rod([x-.53,h+.041,z+.47],[x+.53,h+.041,z+.47],.013,iron);
   }
   plate([x,1.28,z],[1.99,.09,.93]);
 }
 const reel=[7.79,2.45,-8.53];
 tube(m,[reel[0],reel[1],-8.58],[reel[0],reel[1],-8.18],.30,.30,iron,28);
 for(let i=0;i<8;i++)tube(m,[7.79,2.45,-8.55+i*.045],[7.79,2.45,-8.53+i*.045],.32,.32,'#716f51',32);
 rod([7.49,2.45,-8.29],[7.49,.62,-8.29],.027,'#555846',12);
 // A removed drive sits across the aisle on its shipping cradle. The broad
 // flange opens onto swept rotor blades behind the rim.
 const engineZ=-6.85,engineY=1.32;
 const rim=(x,r,a)=>[x,engineY+r*Math.sin(a),engineZ+r*Math.cos(a)];
 for(const dz of [-.69,.69])plate([-1.62,.12,engineZ+dz],[3.7,.22,.15],steel);
 for(const x of [-2.79,-.40]){
   plate([x,.24,engineZ],[.21,.18,1.52],steel);
   for(const side of [-1,1]){
     rod([x,.32,engineZ+side*.62],[x,.95,engineZ+side*.50],.072,yellow);
     tube(m,[x,.88,engineZ+side*.50],[x,1.02,engineZ+side*.50],.10,.10,iron,16);
   }
 }
 for(const [x0,x1,r0,r1,tone] of [[-3.38,-2.99,.40,.53,iron],[-2.99,-2.42,.53,.60,'#857668'],
   [-2.42,-1.71,.60,.67,'#746f67'],[-1.71,-.77,.67,.60,'#839087'],[-.77,-.17,.60,.66,steel]]){
   tube(m,[x0,engineY,engineZ],[x1,engineY,engineZ],r0,r1,tone,40);
   tube(m,[x0,engineY,engineZ],[x0+.045,engineY,engineZ],r0+.033,r0+.033,'#9ca59a',40);
 }
 for(let i=0;i<32;i++){
   const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
   const back=rim(-.18,.66,a),backB=rim(-.18,.66,b),front=rim(.14,.71,a),frontB=rim(.14,.71,b);
   const inner=rim(.14,.635,a),innerB=rim(.14,.635,b);
   quad(m,back,backB,frontB,front,steel,0,[-.02,engineY,engineZ]);
   quad(m,front,frontB,innerB,inner,'#acb0a2',0,[-.1,engineY,engineZ]);
   quad(m,inner,innerB,rim(-.155,.60,b),rim(-.155,.60,a),iron,0,rim(0,.9,(a+b)/2));
   // Convex cross-sections give each twisted blade two reflective faces and
   // a thin leading edge visible in both renderers.
   const foil=(x,r,t)=>[rim(x,r,t),rim(x-.03,r,t+.068),rim(x-.085,r,t+.13)];
   const root=foil(.045,.18,a-.15),tip=foil(-.065,.626,a+.15);
   join(m,root,tip,i%4===0?'#a4ada3':'#7b8987');
   cap(m,tip,steel,0,root[0]);cap(m,root,steel,0,tip[0]);
 }
 tube(m,[-.17,engineY,engineZ],[.055,engineY,engineZ],.24,.20,iron,32);
 tube(m,[.055,engineY,engineZ],[.24,engineY,engineZ],.20,.050,'#a9ac9c',32);
 for(let i=0;i<9;i++){
   const a=i*Math.PI*2/9;
   const path=[rim(-2.90,.55,a),rim(-2.70,.715,a+.09),rim(-1.78,.752,a+.13),rim(-1.55,.69,a+.13)];
   for(let j=1;j<path.length;j++)rod(path[j-1],path[j],.024,i%3?'#85765f':'#a9a89b');
   for(const x of [-2.53,-1.98])rod(rim(x,.687,a+.13),rim(x,.758,a+.13),.041,iron,8);
 }
 // Oil filters, shipping tins and gasket bins are stored on separate shelves.
 for(const x of [3.8,6,8.2])for(const z of [7.75,8.50])plate([x,1.48,z],[.058,2.96,.064],steel);
 for(const [level,y] of [.29,1.14,2.0].entries()){
   plate([6,y,8.13],[4.46,.085,.84]);
   for(let j=0;j<9-level;j++){
     const x=4.04+j*.48,z=8.10+(j%2)*.07,h=y+.044;
     if((j+level)%3===0){
       plate([x,h+.17,z],[.38,.34,.51],'#797b65',2);
       box(m,[x,h+.26,z-.262],[.17,.064,.012],'#c9c5a5');
     }else{
       tube(m,[x,h,z],[x,h+.37,z],.144,.144,j%3?'#807e6c':'#83958d',20);
       for(const dy of [.035,.315,.366])tube(m,[x,h+dy,z],[x,h+dy+.012,z],.151,.151,steel,20);
     }
   }
 }
 room.platform=h=>buildHearthLadder({mesh,box,tube,panel},h);
 room.bench=buildHearthBench({mesh,box,tube,join,cap,quad,panel},room.surfaceAtlas);
 return room;
}

// Local to the motor pool. The west lintel at -10.31 is the inner face
// of the apron workshop. Keep the open lane free all the way through it.
const hearthTacklePivot=[-9.55,5.01,2.55];
function hearthRigging({mesh,box,tube}){
 const shadow='#1d2831',blue='#344453',steel='#526273',rail='#878884',lip='#aaafab';
 const ochre='#b27b32',brass='#d99f43',rust='#78522d',glass='#4a707e',white='#d0eaff';
 const m=mesh(),hook=mesh();
 for(const part of [m,hook]){
   part.surfaceAtlas='art/material-hull.webp';part.closedSolids=true;part.canvasTileScale=.41;
 }
 const block=(x,y,z,width,h,d,c,e)=>box(m,[x,y,z],[width,h,d],c,e);
 const bar=(a,b,r,col,n=8)=>tube(m,a,b,r,r,col,n);
 const axle=(x,y,z,span,r,c)=>bar([x-span/2,y,z],[x+span/2,y,z],r,c,12);
 // Deep returns with roller guides, downlights and impact guards.
 for(const s of [-1,1]){
   for(let j=0;j<4;j++){
     const z=s*(5.49+j*.99);
     for(let k=0;k<4;k++){
       block(-10.24,.95+k*1.91,z,.12,1.889,.969,(k+j)%2?blue:'#303f49');
       block(-10.165,.19+k*1.91,z,.04,.065,.925,steel);
     }
     block(-10.12,3.81,z+.44*s,.22,7.62,.079,shadow);
   }
   block(-10.07,3.07,5.15*s,.32,6.14,.32,shadow);
   for(const z of [5,5.29])block(-9.90,3.07,z*s,.078,6.14,.068,steel);
   for(let j=0;j<6;j++){
     const y=.49+j*.90;
     block(-9.89,y,5.14*s,.10,.60,.14,j<2?ochre:glass);
     block(-9.821,y,5.14*s,.042,.49,.062,j<2?'#ffd47b':white,.75);
   }
   for(let i=0;i<3;i++){
     const z=(5.49+i*.165)*s;
     bar([-10,0,z],[-10,6.21,z],.068,i===1?rust:steel);
     for(const y of [.41,2.66,4.83])bar([-10,y,z],[-10,y+.078,z],.086,rail);
   }
   bar([-9.93,4.38,5.11*s],[-9.93,6.13,3.77*s],.142,blue);
   // Ribbed barrel vault inside the connecting bay. Each side stops
   // short of the outer clerestory, leaving the city visible beyond.
   for(let i=0;i<5;i++){
     const x=-11.41-1.935*i;
     block(x,3.03,6.23*s,1.924,6,.10,blue);
     block(x,6.32,3.12*s,1.924,.16,6.22,shadow);
     block(x,5.79,2.83*s,1.78,.15,.45,blue);
     block(x,5.699,2.83*s,1.58,.036,.24,white,.92);
     block(x,6.02,2.83*s,.12,.47,.16,steel);
     block(x,2.99,6.07*s,.165,6.05,.27,shadow);
     bar([x,4.14,6.07*s],[x,6.20,4.25*s],.14,steel);
     block(x,6.09,3.03*s,.16,.24,6.13,steel);
     for(let j=0;j<3;j++){
       const y=3.44+j*.33;
       block(x,y,6.15*s,1.74,.27,.056,glass,.12);
       block(x,y,6.11*s,1.70,.055,.022,'#b4d7e0',.48);
     }
   }
   block(-15.26,5.03,5.09*s,9.45,.20,.24,blue);
   for(let j=0;j<3;j++)axle(-15.26,5.26,4.93*s+s*j*.16,9.53,.07,j===0?rail:rust);
 }
 block(-10.19,6.88,0,.22,1.91,10.12,shadow);
 for(let i=0;i<6;i++)block(-10,6.03+i*.17,0,.23,.11,10.12,blue);
 for(let i=-5;i<=5;i++){
   block(-9.85,5.89,i*.83,.26,.14,.74,steel);
   block(-9.705,5.87,i*.83,.04,.065,.61,white,.84);
 }
 // Bridge runway beams and short vertical hangers on the roof chords.
 const [cx,cy,cz]=hearthTacklePivot;
 for(const z of [-.53,8.16]){
   block(.80,5.69,z,21.70,.32,.08,blue);
   for(const y of [5.52,5.86])block(.80,y,z,21.70,.058,.28,steel);
   for(const x of [-10,-4.5,1,6.5,11.52]){
     block(x,6.56,z,.14,1.45,.12,steel);
     for(const dir of [-1,1])bar([x,6.24,z],[x+.40*dir,7.23,z],.036,steel);
   }
   block(cx,5.45,z,1.16,.25,.42,rust);
   for(const dir of [-1,1]){
     block(cx+.507*dir,5.48,z,.12,.54,.45,ochre);
     block(cx+.57*dir,5.46,z,.018,.27,.32,shadow);
     axle(cx+.595*dir,5.46,z,.05,.092,rail);
   }
 }
 for(const x of [cx-.279,cx+.279]){
   block(x,5.205,3.815,.075,.44,9.09,ochre);
   for(const y of [4.986,5.425])block(x,y,3.815,.226,.043,9.11,y>5?brass:rust);
   for(let i=0;i<20;i++){
     const z=-.54+.457*i;
     block(x+.066,5.21,z,.084,.39,.026,i%4?rust:brass);
     if(!(i%2))axle(x+.115,5.29,z,.032,.032,shadow);
   }
 }
 for(let j=0;j<12;j++){
   const z=-.47+.713*j;
   bar([cx-.26,5.01,z],[cx+.26,5.01,z+.69],.034,steel);
   block(cx,5.01,z,.55,.067,.068,shadow);
 }
 // Trolley with two cable drums and conductor festoon.
 block(cx,4.978,cz,1.07,.17,.93,shadow);
 for(const s of [-1,1]){
   const x=cx+.48*s;
   block(x,5.179,cz,.145,.461,.67,rust);
   block(x+.082*s,5.226,cz,.045,.29,.52,brass);
   for(const dz of [-.197,.197])axle(x+.12*s,5.2,cz+dz,.08,.055,steel);
   axle(cx,4.91,cz+s*.158,.74,.119,steel);
   for(const dx of [-.31,.31])axle(cx+dx,4.91,cz+s*.158,.037,.149,ochre);
 }
 for(let i=0;i<4;i++){
   let a=[cx-.42,5.02,cz+.44+i*.54];
   for(let j=1;j<=6;j++){
     const b=[a[0],5.02-.25*Math.sin(j*Math.PI/6),a[2]+.09];
     bar(a,b,.017,shadow);a=b;
   }
 }
 // Underslung block. The cable roots lie on the drum axis so a small
 // pendulum rotation never displaces the upper attachment points.
 const rope=(a,b,r,c,n=10)=>tube(hook,a,b,r,r,c,n);
 for(const s of [-1,1]){
   for(const z of [-.129,.129])rope([s*.112,0,z],[s*.112,-1.13,z],.014,rail,6);
   box(hook,[s*.152,-1.195,0],[.076,.307,.259],ochre);
   rope([s*.184,-1.161,0],[s*.226,-1.161,0],.067,steel);
 }
 rope([-.134,-1.161,0],[.134,-1.161,0],.149,shadow,18);
 rope([0,-1.314,0],[0,-1.39,0],.119,brass);
 rope([0,-1.39,0],[0,-1.46,0],.055,lip);
 let prev=[0,-1.46,0];
 for(let j=1;j<=17;j++){
   const a=4.42*j/17,next=[0,-1.545+.093*Math.cos(a),.038+.093*Math.sin(a-.42)];
   tube(hook,prev,next,.038-j*.001,.037-j*.001,rail,10);prev=next;
 }
 rope(prev,[0,-1.428,0],.010,brass);
 // Cantilevered control booth, grate floor, task lights and railings.
 for(let i=0;i<4;i++){
   const z=5.98+i*.65;
   block(-9.98,1.34,z,.31,2.64,.616,blue);
   block(-9.81,1.89,z,.046,.75,.526,shadow);
   block(-9.777,1.89,z,.025,.67,.47,i===1?'#94b4bd':glass,.25);
   for(let j=0;j<4;j++)block(-9.793,.96+j*.068,z,.067,.032,.39,steel);
   for(const y of [1.423,2.34])block(-9.768,y,z,.07,.054,.5,y>2?white:brass,.59);
   block(-9.58,2.95,z,.99,.15,.646,blue);
   bar([-10,1.82,z],[-9.12,2.94,z],.057,steel);
   block(-9.139,3.51,z,.053,1.013,.05,ochre);
   block(-9.42,2.862,z,.35,.038,.23,white,.69);
 }
 for(const y of [3.49,3.99])bar([-9.14,y,5.66],[-9.14,y,8.37],.024,brass);
 for(const z of [5.66,8.37]){
   block(-9.14,3.51,z,.061,1.013,.061,ochre);
   for(const y of [3.49,3.99])axle(-9.65,y,z,1.04,.022,brass);
 }
 block(-9.068,2.963,7.02,.107,.19,2.78,steel);
 return {portal:m,hook};
}

// A folding platform reaches the sill from the port side. The shorter
// braced legs keep the flight of steps clear of the adjacent service lane.
function buildHearthLadder({mesh,box,tube,panel},height){
 const m=mesh(),gold='#d19a39',lip='#dfb75a',steel='#666564',dark='#343537';
 m.surfaceAtlas='art/hearth-motor-pool-metals.webp';m.closedSolids=true;
 const rod=(a,b,r,tone=steel,n=10)=>tube(m,a,b,r,r,tone,n);
 const steps=Math.ceil(height/.244),run=height*.43;
 const front=t=>-.235-run*(1-t),back=t=>.225+.087*(1-t);
 const half=.305;
 m.feet=[];
 for(const side of [-1,1]){
  const z=side*half;
  for(const at of [front,back]){
   const foot=at(0);
   m.feet.push([foot,0,z]);
   box(m,[foot,.026,z],[.141,.052,.099],dark);
   box(m,[foot,.062,z],[.102,.027,.080],steel);
   rod([foot,.065,z],[at(1),height-.025,z],.032,gold,8);
   rod([at(.055),.055*height,z],[at(.107),.107*height,z],.036,dark,8);
   rod([at(1),height-.09,z-side*.038],[at(1),height-.09,z+side*.042],.065,steel,16);
   rod([at(1),height-.09,z+side*.041],[at(1),height-.09,z+side*.054],.026,lip,6);
  }
  const knee=[-.162,height*.49,z];
  for(const at of [front,back])rod([at(.415),height*.415,z],knee,.018);
  rod([knee[0],knee[1],z-.034],[knee[0],knee[1],z+.034],.025,dark);
  // Small folding grab rails, with an open exit toward the cabin.
  const grip=[[front(.74),height*.74],[front(.74),height+.134],[-.314,height+.19],[.044,height+.19],[.09,height+.14],[.09,height-.012]];
  for(let i=1;i<grip.length;i++)rod([...grip[i-1],z],[...grip[i],z],.018,gold);
  rod([-.256,height+.19,z],[.003,height+.19,z],.022,dark);
 }
 for(const t of [.14,.61])rod([back(t),t*height,-half],[back(t),t*height,half],.024);
 for(const side of [-1,1])rod([back(.14),height*.14,half*side],[back(.61),height*.61,-half*side],.011);
 for(let i=1;i<steps;i++){
  const t=i/steps,y=t*height-.017,x=front(t);
  box(m,[x,y,0],[.14,.034,.605],steel);
  box(m,[x-.065,y,0],[.017,.035,.61],lip);
  for(const offset of [-.032,.006,.044])box(m,[x+offset,y+.018,0],[.013,.005,.54],dark);
  for(const sign of [-1,1])rod([x,y,sign*.326],[x,y,sign*.347],.014,steel,6);
 }
 panel(m,[0,height-.024,0],[.54,.048,.642],'#817766',3);
 for(const x of [-.267,.267])box(m,[x,height-.027,0],[.022,.055,.654],gold);
 return m;
}

const motorPoolHullAxes=V.basis(2.12),motorPoolStand=[84.5,0,3.22];
let loanerBerth;
function parkedLoaner(){
 // Recruitment precedes the first outfitting visit. A restored pilot gets
 // a fresh pose measured around that pilot's own mounted equipment.
 if(loanerBerth?.pilot!==p){
   // Lower the jacks for service, keeping 26 cm under the lowest fitting.
   const clearance=parkedEnvelope(motorPoolHullAxes).clearance-.32;
   loanerBerth={pilot:p,clearance,pos:V.add(motorPoolStand,[0,clearance,0]),direction:motorPoolHullAxes};
 }
 return loanerBerth;
}
let motorPoolVisit=null;
function showMotorPool(speaker,line){
 roomShader.prepare(renderer,'hearth');
 if(p.hearthConcern){hearthSeated.preload();motorCast.preload(['fitter'])}
 else motorCast.preload(['rook','clerk','fitter']);
 const record=p.recruitment,prior=record.bayMoment;
 const sameLine=prior?.line===line;
 // The player can ask about the assignment partway through the pass.
 // Keep the performance clock separate from the new line's voice cue.
 const clock=prior?.clock||0,age=sameLine?prior.age:0;
 const offer=hearthMeetings.outfit.length;
 const passStart=record.outfit===offer?clock-age:record.outfit>offer?prior?.passStart:undefined;
 motorPoolVisit={speaker,line,age,clock,passStart};
 const art=['waylark-airframe','waylark-writ','hearth-handover','hearth-motor-pool-metals','hearth-apron-materials','deck-engineering','deck-bay-materials'];
 if(!renderer.presentingStory)art.push('rook-skin','arrival-faces','arrival-workwear','hearth-bar-workwear','hearth-bar-cast','kade-skin');
 for(const name of art)Art.cache('art/'+name+'.webp');
 Art.cache(hearthRain.horizon());
 setBackdrop('');overlay.style.display='none';renderMotorPool(0);
}
function motorPoolParty(record,view){
 const {pos,direction,clearance}=parkedLoaner();
 const cameraMode=record.bayView||'bench',invited=!!p.hearthConcern;
 const rook=[93.428,0,2.68],officer=[93.435,0,3.62];
 const push=5.85*arrivalEase(view.clock,1.2,11.3),battery=[94.20-push,0,-5.10],cartAxes=V.basis(Math.PI/2);
 const fitter=V.add(battery,[1.45,0,0]),rails=s=>mountToWorld([-s*.18,1.03,1],battery,cartAxes,1);
 const fitterFrom=V.add(fitter,[-3,1.35,0]),checkShip=arrivalEase(view.clock,10.88,12.53);
 const stage=record.outfit,offer=hearthMeetings.outfit.length;
 // Smooth acceleration into and out of a planted pose. The push is
 // slower than the pickup. Kade lifts first and withdraws in an arc.
 const carried=stage>offer&&Number.isFinite(view.passStart);
 const transfer=stage===offer||carried;
 const elapsed=carried?view.clock-view.passStart:view.age;
 const reach=(start,end)=>{
  if(!transfer)return +(stage>offer);
  const t=clamp((elapsed-start)/(end-start),0,1);
  return t*t*t*(10+t*(6*t-15));
 };
 const slide=reach(1.05,2.65),release=reach(2.55,3.23);
 const receive=reach(2.66,3.23);
 const fold=reach(2.92,4.26),settle=reach(3.43,4.48);
 // Set the plate beyond the planted fingers. Keep the leather loop
 // on their far side until it clears, then draw the key in to Rook.
 const offset=.123*(1-slide*slide);
 const tag=[93.91+offset,.980,3.36-.39*slide];
 // Let the voice restart independently of the plate and the reaction.
 const articulation=s=>{
  if(view.speaker!==s||!view.line)return {jaw:0};
  const key=VoiceBank.key(view.line,s),take=hearthMotorPhones[VoiceBank.clips[key]];
  const energy=recordedJaw(hearthSpeech[key],view.age);
  if(!take)return {jaw:energy};
  const speech=boothArticulation(take,view.age,energy);
  return {jaw:speech.jaw,speech};
 };
 // The offer gets a brief, lopsided smile of relief. Kade checks
 // Rook's reaction before relaxing her brow. Maintain the beat if the
 // player advances the line in the middle of the movement.
 const beat=(a,b,c,d)=>reach(a,b)*(1-reach(c,d));
 const relief=invited?.93*beat(2.72,3.91,4.75,5.85):.35*beat(3,4,4.6,5.4);
 const glance=(start,settle,back,up)=>{
  // Follow the loaner when it comes up. Other lines stay with the
  // speaker instead of restarting the tag exchange on every cut.
  if(!transfer&&stage!==1&&stage!==2)return 0;
  return arrivalEase(elapsed,start,settle)*(1-arrivalEase(elapsed,back,up));
 };
 // Leave one beat with both pilots studying the stamped plate.
 // Let Kade check his reaction before he looks up to answer.
 const offerFocus=glance(.34,1.06,transfer?4.43:2.96,transfer?5.34:3.83);
 const receiveFocus=glance(.57,1.32,transfer?4.83:3.46,transfer?5.72:4.27);
 // A shift of weight leads the hand. Ease back after the other pilot
 // has control of the clasp. Carry the final stance across dialogue cuts.
 const brace=transfer?arrivalEase(elapsed,2.13,3.19):+(stage>offer);
 const lead=transfer?arrivalEase(elapsed,.81,2.52)*(1-arrivalEase(elapsed,2.72,3.65)):0;
 // The officer initiates the pass. Rook follows her gaze a beat
 // later. The eyes acquire the object first, then track it as the
 // head catches up. Aim for the partner's leaned eye line.
 const offerEyes=glance(.27,.61,transfer?4.33:2.89,transfer?4.94:3.40);
 const receiveEyes=glance(.48,.82,transfer?4.73:3.37,transfer?5.26:3.88);
 const rookFrom=invited?V.add(officer,[.284+.046*settle,1.483-.062*settle,-.12-.14*settle]):V.add(officer,[0,1.48,0]),rookTo=stage===1||stage===2?pos:tag;
 const officerFrom=V.add(rook,[.243-.023*brace,1.473+.023*brace,.178+.039*brace]),officerTo=stage===2?pos:tag;
 const cast=[
   {role:'rook',pos:rook,yaw:.76,phase:.11,load:brace,attention:receiveEyes,focus:receiveFocus,seatLean:-.24,restHands:true,
    sight:[rookFrom,rookTo],look:V.mix(rookFrom,rookTo,receiveFocus),...articulation('Elias Rook'),smile:relief,nod:-.069*beat(2.66,3.28,3.32,3.82)+.022*beat(3.35,4.01,4.23,4.91),brow:.35*beat(.17,.63,1.19,1.75)+.59*relief,
    pad:[93.908-.004*receive,.9838+.0058*receive+.029*Math.sin(Math.PI*receive),2.766+.171*receive],press:receive,
    palmPitch:s=>s<0?-.21*receive:0,
    supportMark:[93.718,1.004,2.968],
    grips:s=>s<0?[93.87,1.004+.015*receive,2.77+.195*receive]:[93.892,1.004,2.575]},
   {role:'fitter',pos:fitter,yaw:-Math.PI/2,phase:.55,along:push,distance:5.85,seatLean:-.10,
    sight:[fitterFrom,pos],focus:checkShip,look:V.mix(fitterFrom,pos,checkShip),jaw:0,grips:rails}
 ];
 if(invited)cast.push({role:'kade',pos:officer,yaw:2.02,phase:.24,load:lead,fold,settle,attention:offerEyes,focus:offerFocus,seatLean:-.22-1.4*offset,restHands:true,
   sight:[officerFrom,officerTo],look:V.mix(officerFrom,officerTo,offerFocus),...articulation('Kade'),nod:-.055*beat(.04,.56,.58,.98)+.045*beat(1.82,2.43,2.70,3.31),smile:.32*beat(4.51,5.26,5.54,6.48),brow:-.55*beat(.48,1.75,3.91,4.67)+.43*beat(4.53,4.96,5.23,5.97),
   pad:[tag[0]+.006-.036*Math.sin(Math.PI*release),.9896+.055*Math.sin(Math.PI*release)+.051*release,tag[2]-.013+.31*release],
   press:1-release,reachAcross:slide*(1-release),
   palmPitch:s=>s>0?-.24*(1-release):0,
   supportMark:[93.751,1.004,3.487],
   grips:s=>s<0?[93.831,1.004,3.852]:[tag[0]-.04,1.019+.004*(1-release)+.05*Math.sin(release*Math.PI)-.015*release,3.39-.39*slide+.31*release]});
 else cast.push({role:'clerk',pos:officer,yaw:2.38,phase:.47,look:V.add(rook,[0,1.47,0]),...articulation('Equipment clerk'),
   nod:-.05*arrivalEase(view.age,.25,.6)*(1-arrivalEase(view.age,.7,1.3))-.04*arrivalEase(view.age,2.5,2.9)*(1-arrivalEase(view.age,3,3.6)),brow:.3*arrivalEase(view.age,1.6,2.1)*(1-arrivalEase(view.age,3.4,4.2)),smile:.25*arrivalEase(view.age,2.6,3.2)});
 let camera;
 // Watch from the opposite side of the bench near seated eye height.
 if(cameraMode==='pair')camera=lookAt([95.09,1.344,3.186],[93.71,1.239,3.153],.603);
 else if(cameraMode==='airframe')camera=lookAt([88.40,3.06,-5.44],pos,.72);
 else if(cameraMode==='gun'){
   const mount=weaponMounts().find(m=>!m.key.startsWith('t'));
   if(mount){
     const axis=playerMountPose(+mount.key,false,U.guns[mount.index],{pos,direction});
     const point=axis.center,eye=V.add(point,V.add(V.mul(axis.socketBasis[1],1.25),
       V.add(V.mul(axis.socketBasis[0],.83),V.mul(axis.axis,1.41))));
     eye[1]=Math.max(.24,eye[1]);camera=lookAt(eye,point,.84);
   }
   camera??=lookAt([80.66,1.13,-1.79],[83.92,1.58,-.42],.74);
 }else if(cameraMode==='tag')camera=lookAt([94.48,1.39,3.12],tag,.55);
 else if(invited&&stage===2){
   const q=arrivalEase(view.age,.20,2.85);
   camera=lookAt(V.mix([91.52,1.48,1.94],[90.78,1.88,.67],q),pos,.91);
 }else camera=lookAt([95.34,1.45,3.48],[93.53,1.26,3.16],.82);
 camera.closeupDetail=true;
 for(const actor of cast)actor.eye=camera.eye;
 return {motorPool:true,camera,cast,tag,pos,direction,battery,cartAxes,push,age:view.clock,clearance,
   lamps:hearthBenchLamps};
}
// Share the boot marks between the rig and its contact shadows.
function motorPoolStep(actor,side){
 if(actor.along!=null){
   // Six strides over the measured trolley run. Each boot stays on a
   // fixed floor mark until the opposite boot has taken the weight.
   const count=actor.strides||6,length=actor.distance/count,u=actor.along/length,offset=side<0?.5:0;
   const index=Math.floor(u+offset),phase=u+offset-index;
   const at=i=>length*clamp(i+.27-offset,0,count);
   const a=at(index),b=at(index+1),s=clamp((phase-.54)/.46,0,1);
   const lift=.084*(b-a)/length*Math.sin(s*Math.PI)**2;
   return {reach:a+(b-a)*smoothStep(s)-actor.along+.043,lift};
 }
 const front=actor.role==='rook'?-1:1;
 return {reach:front===side?.084:-.106,lift:0};
}
function hearthLadderPose(hull,room){
 if(!hull.boardingSill)return null;
 const [x,y,z]=V.mul(hull.boardingSill,pilotHullScale),height=room.clearance+y-.45;
 const origin=mountToWorld([-x-.43,0,z],[room.pos[0],0,room.pos[2]],room.direction,1);
 return {height,origin};
}
function drawParkedLoaner(room){
 const r=renderer,pose={pos:room.pos,direction:room.direction};
 const rig=()=>Landmarks.hearthMotorPool().rig;
 r.mesh('Hearth west gantry',()=>rig().portal,motorPoolOrigin,1,V.basis(),17);
 const sway=.012*Math.sin((room.age||0)*Math.sqrt(9.81/1.23));
 r.mesh('Hearth chain block',()=>rig().hook,V.add(motorPoolOrigin,hearthTacklePivot),1,V.basis(0,sway),17);
 const floor=[room.pos[0],0,room.pos[2]],model=ship().model,hull=shipMesh(model),sockets=parkedGearSockets(hull);
 r.mesh('motor pool gear '+model+' '+room.clearance.toFixed(3),()=>Landmarks.parkedUndercarriage(sockets,room.clearance),floor,1,room.direction);
 drawShip(model,room.pos,pilotHullScale,room.direction,ship().livery||null,0,r);
 visitPlayerEquipment(pose,r);
 const step=hearthLadderPose(hull,room);
 if(step)r.mesh('Hearth ladder '+step.height.toFixed(3),()=>Landmarks.hearthMotorPool().platform(step.height),
   step.origin,1,room.direction,17);
}
function drawMotorPool(room){
 const r=renderer;
 drawParkedLoaner(room);
 r.mesh('motor pool floor cart',()=>Landmarks.apronServiceCart('power',1),room.battery,1,room.cartAxes);
 for(const side of [-1,1])for(const z of [-.65,.65]){
   const pos=mountToWorld([side*.649,.20,z],room.battery,room.cartAxes,1);
   const axes=V.basis(0,room.push/.20).map(axis=>worldWeaponAxis(axis,room.cartAxes));
   r.mesh('motor pool rolling hub '+side,()=>Landmarks.cartHub(side),pos,1,axes,17);
 }
 r.mesh('motor pool supply cart',()=>Landmarks.apronServiceCart('samples',0),[99.12,0,6.85],1,V.basis(.24));
 r.mesh('motor pool tag shadow',()=>Landmarks.loanerTag().shadow,room.tag,1,V.basis(.22));
 r.mesh('motor pool ignition tag',Landmarks.loanerTag,room.tag,1,V.basis(.22),0,'#ffffff',null,room.handLight);
 for(const actor of room.cast)if(motorCast.draw(actor,room.age,r)){if(actor.role==='kade'&&actor.fitted)patrolBadge.draw(actor,r)}
 else if(!r.presentingStory){
  // The emergency rigid-hand mesh has a shorter reach and a different palm axis.
  arrivalActor(actor.role==='rook'?{...actor,pos:[93.412,0,2.72],yaw:1.04}:actor,room.age);
 }
}
function renderMotorPool(dt){
 if(!p?.recruitment||!motorPoolVisit)return;
 const live=renderer.presentingStory;
 if(!live&&motorCast.loading())return;
 const record=p.recruitment,view=motorPoolVisit;view.age+=dt;view.clock+=dt;
 record.bayMoment={age:view.age,clock:view.clock,line:view.line,passStart:view.passStart};
 // Don't pause a spoken line while a fetch is pending. A failed model
 // must not put Kade in the clerk's place or block equipment inspection.
 const seated=live&&p.hearthConcern&&hearthSeated.ready();
 const missing=live&&(!motorCast.has('fitter')||!seated&&
   (!motorCast.has('rook')||!motorCast.has(p.hearthConcern?'kade':'clerk')));
 if(missing&&p.hearthConcern&&['bench','pair'].includes(record.bayView||'bench'))
   return renderer.storyFrame('art/hearth-handover.webp');
 // Keep the key and tool cart at rest when nobody is pushing them.
 // The view clock still advances so a late download can join mid-line.
 const setup=missing&&!p.hearthConcern?{...record,bayView:'airframe'}:record;
 const room=motorPoolParty(setup,missing?{clock:0,age:0}:view);
 if(missing){room.cast=[];room.age=view.clock}
 else if(seated){room.seated=true;hearthSeated.stage(room,record,view)}
 renderHearthArrival(hearthArrivalEnd,room);
}

function buildWorkshopHub(side,{mesh,tube}){
 const m=mesh();
 for(let i=0;i<6;i++){
   const a=i*Math.PI/3,y=.084*Math.sin(a),z=.084*Math.cos(a);
   tube(m,[-side*.006,y,z],[side*.010,y,z],.013,.013,'#979c8f',6);
 }
 tube(m,[0,.123,.024],[side*.022,.123,.024],.005,.006,'#b69c63',8);
 return m;
}

let motorPoolFloorMap;
function motorPoolFloorLight(room){
 const density=18,w=427,h=331;
 const shift=room?.benchShift||0;
 if(!motorPoolFloorMap||motorPoolFloorMap.shift!==shift){
   const base=new Uint8Array(w*h),x0=-10.65,z0=-9.15;
   const map={w,h,density,x0,z0,base,pixels:new Uint8Array(base),revision:motorPoolFloorMap?.revision||0,shift,layer:'motor pool'};
   for(let z=0;z<h;z++)for(let x=0;x<w;x++){
     const atX=x/density+x0,atZ=z/density+z0;
     const opening=(1-arrivalEase(atX,-9,6))*(1-arrivalEase(Math.abs(atZ),4.1,8));
     base[z*w+x]=Math.round(175+67*opening);
   }
   const shadow=(...args)=>shadeDeckFootprint(map,base,...args);
   for(const x of [-10,-4.5,1,6.5,12])for(const z of [-8.62,8.62])shadow(x+.14,z,.72,.59,.56);
   for(const x of [2.72,4.78,6.84])shadow(x,-7.26,1.4,.79,.57);
   const bench=4.12+shift;
   shadow(bench,3.17,.8,1.9,.49);
   for(const dx of [-.325,.325])for(const dz of [-1.29,1.29])shadow(bench+dx,3.17+dz,.14,.16,.77);
   motorPoolFloorMap=map;
 }
 const map=motorPoolFloorMap,frame=room?Math.floor(room.age*18):-1;
 if(map.frame===frame&&map.pilot===p&&map.people===room?.cast.length)return map;
 map.frame=frame;map.pilot=p;map.people=room?.cast.length;map.pixels.set(map.base);
 const shade=(x,z,rx,rz,power)=>shadeDeckFootprint(map,map.pixels,x-90,z,rx,rz,power);
 if(room){
   const floor=[room.pos[0],0,room.pos[2]];
   for(let z=-1.5;z<1.7;z+=.58){
     const at=mountToWorld([0,0,z],floor,room.direction,pilotHullScale);
     shade(at[0]+.33,at[2]+.16,z<.81?2.4:1.37,z<.81?2.6:1.26,.34);
   }
   const step=hearthLadderPose(shipMesh(ship().model),room);
   if(step){
     shade(step.origin[0],step.origin[2],1.13,.84,.40);
     for(const x of [.312,-.235-step.height*.43])for(const z of [-.305,.305]){
       const foot=mountToWorld([x,0,z],step.origin,room.direction,1);
       shade(foot[0],foot[2],.19,.16,.76);
     }
   }
   for(const socket of parkedGearSockets(shipMesh(ship().model))){
     const at=mountToWorld(socket,floor,room.direction,1);shade(at[0],at[2],.55,.52,.74);
   }
   for(const [x,,z] of [room.battery,[99.12,0,6.85]])shade(x,z,1.28,.86,.63);
   for(const actor of room.cast){
     shade(actor.pos[0]+.10,actor.pos[2],.42,.55,.44);
     for(const side of [-1,1]){
       const f=motorPoolStep(actor,side);
       const at=mountToWorld([.108*side,0,f.reach+.044],actor.pos,V.basis(actor.yaw),1);
       shade(at[0],at[2],.15,.16,.73);
     }
   }
 }
 map.revision++;return map;
}
