'use strict';

// Local gallery metres, +Z toward the arriving pilot. Skin colours and
// machinery follow the loads handled here. The approach stays on the
// surveyed centreline even for a saved ship partway through its turn.
const riftPierWorks={
 glass:{gallery:()=>Landmarks.riftGallery('glass'),seed:231,paint:'#c9b7a0',band:'#ad6041',light:'#ffd69d',number:3},
 willow:{gallery:()=>Landmarks.riftGallery('willow'),seed:359,paint:'#aebfba',band:'#2d7776',light:'#94f5e6',number:1},
 pale:{gallery:()=>Landmarks.riftGallery('pale'),seed:887,paint:'#bdc2ce',band:'#505885',light:'#bddcff',number:2}
};

function fitRiftGallery(m,site,{box,tube,shade,grow}){
 const {paint,band,light,seed,number}=riftPierWorks[site],rand=grow(seed);
 const rubber='#202932',iron='#485361',bronze='#a5764f',white='#f8dfb2';
 const plate=(x,y,z,w,h,d,color,glow=0)=>box(m,[x,y,z],[w,h,d],color,glow);
 const pipe=(a,b,r,col,n=8)=>tube(m,a,b,r,r,col,n);
 const skin=()=>shade(paint,.69+rand()*.34);

 // Control room. Narrow glazing and mullions wrap onto the
 // projecting cheeks. A strip of recessed floor lights faces the bay.
 const tower=site==='glass'?0:site==='willow'?-6:6;
 const width=site==='glass'?27:19;
 for(const [y,z,w,h,d,col] of [[13,-2,width+1,1.6,12,iron],[14.6,-2,width,2.1,11,rubber],[16,-2,width+1.4,.65,12.6,paint]]){
  plate(tower,y,z,w,h,d,col);
 }
 const panes=site==='glass'?14:10;
 for(let i=0;i<panes;i++){
  const x=tower+(i+.5-panes/2)*width/panes;
  plate(x,14.73,3.54,width/panes-.18,1.21,.1,rand()<.35?light:white,.21+rand()*.53);
  plate(x,13.17,4.05,width/panes-.09,.91,.18,i===number?band:skin());
 }
 for(let j=0;j<4;j++){
  const x=tower+(j-1.5)*width/4;
  plate(x,16.64,-2,width/4-.28,.7,9,skin());
  for(let k=0;k<5;k++)plate(x,17.01,-4.8+k*.42,width/4-1.4,.1,.18,iron);
 }
 // Stepped lintel, numbered by the vertical illuminated approach bars.
 for(let i=-8;i<=8;i++){
  plate(i*1.96,11.52,7.95,1.89,1.62,.85,Math.abs(i)>5?band:skin());
  plate(i*1.96,11.02,8.39,1.51,.17,.08,rubber);
 }
 plate(0,11.61,8.46,4.4,1.69,.28,rubber);
 for(let i=0;i<number;i++)plate((i-(number-1)*.5)*.91,11.61,8.64,.53,1.31,.13,light,.82);

 // The vehicle loading door, turning marks and tram rails are set back
 // from the stop. Keep even the innermost panel behind z = -33.5.
 for(const s of [-1,1]){
  plate(s*7.35,0,-34.18,14.35,16.8,.5,iron);
  for(let j=0;j<7;j++){
   const y=-6.9+j*2.3;
   plate(s*7.5,y,-33.88,13.82,2.13,.15,shade(paint,.43+rand()*.22));
   plate(s*13.36,y,-33.73,1.6,1.66,.21,j%2?band:bronze);
  }
  plate(s*1.2,0,-33.64,.13,13,.1,light,.42);
  for(let j=0;j<8;j++){
   const z=5.5-j*5;
   plate(s*9.6,-8.73,z,.18,.14,4.88,bronze);
   plate(s*11.6,-8.72,z,.52,.19,2.35,light,.58);
   for(let k=0;k<3;k++)plate(s*(2.6+k*4.6),-8.94,z,4.5,.34,4.89,shade(iron,.75+rand()*.27));
   plate(s*15.37,-2.35,z,1.32,3.07,4.65,j%3===0?band:iron);
   for(let k=0;k<4;k++)plate(s*14.66,-3.22+k*.48,z,.12,.19,3.41,rubber);
   plate(s*15.5,4.41,z,1.02,.82,4.65,rubber);
   plate(s*14.95,4.42,z,.13,.39,3.66,j%4===0?white:light,.54);
  }
  // Service cabinets, exposed plumbing and triangulated outer
  // frames. The pipe centres sit outside the pressure skin.
  for(let j=0;j<6;j++){
   const z=5-j*6.5,x=s*(20.2-j*.27);
   plate(x,0,z,.94,15.16,6.29,skin());
   plate(x+s*.56,.33,z,.39,13.46,5.39,iron);
   plate(x+s*.82,1.95,z,.31,7.62,4.95,j%3?skin():band);
   pipe([x+s,-6.2,z+3],[x+s*.75,-1.45,z-3],.27,paint,6);
   for(const y of [-6.3,-1.32,6.53])pipe([x+s,y,z+3.28],[x+s*.73,y,z-3.28],.2,bronze);
  }
  for(let j=0;j<3;j++){
   const z=-5-j*11;
   plate(s*17.5,6,z,6.9,4.8,2.16,iron);
   plate(s*17,9.45,z,4.66,3.34,1.91,skin());
   pipe([s*17,10,z],[s*11.6,11.7,z-3],.61,iron);
  }
  for(let j=0;j<5;j++){
   const z=5-j*7.2;
   plate(s*18.79,-5.48+j*2.72,8.38,1.67,2.46,.46,skin());
   plate(s*18.79,-5.48+j*2.72,8.68,1.28,.23,.17,light,.61);
   plate(s*16,-12.17,z,5,1.89,6.94,j===0?band:skin());
  }
 }
 // Inspection column, insulated pumps, or a pair of mail sorting racks.
 if(site==='willow'){
  for(let j=0;j<3;j++){
   const x=6.1+j*3.68;
   pipe([x,12,-28],[x,12,-9],1.72,band,20);
   for(const z of [-27,-19,-10])pipe([x,12,z-.34],[x,12,z+.34],1.86,paint,20);
   tube(m,[x,12,-9],[x,12,-7.8],1.72,.67,iron,16);
   pipe([x,12,-7.8],[x,14,-6],.5,bronze);
  }
  pipe([5.6,14,-6],[14,14,-6],.59,iron,12);
 }else if(site==='pale'){
  for(const [x,y,w,h] of [[-9,13,7,4],[-9,16,5.8,2.7],[-9,18,4.8,1.7]])plate(x,y,-17,w,h,7,skin());
  pipe([-9,18,-17],[-9,23,-17],1.02,iron,16);
  for(const y of [20,22,23])pipe([-9,y,-17],[-9,y+.36,-17],1.26,band,16);
  pipe([-9,23,-17],[-9,27,-17],.17,paint);
  plate(-9,27,-17,.57,.6,.57,'#ff7251',.9);
 }else{
  for(const s of [-1,1])for(let i=0;i<5;i++){
   const x=s*(2+i*3.28);
   plate(x,13,-21,3.25,4,13,iron);
   plate(x,15,-21,2.89,1.28,12.4,i%2?band:skin());
   for(const z of [-25,-17])plate(x,15.74,z,2.42,.2,.42,bronze);
  }
 }
}

function buildRiftLeaf({mesh,box}){
 const m=mesh();
 box(m,[0,0,0],[2.91,18.22,.29],'#303d47');
 for(const s of [-1,1]){
  for(let i=0;i<6;i++){
   const y=(i-2.5)*2.97;
   box(m,[0,y,s*.17],[2.71,2.82,.083],i===2?'#ab673f':'#788284');
   box(m,[0,y-.97,s*.23],[2.25,.1,.06],'#424b53');
  }
  box(m,[0,2.2,s*.24],[2.25,.43,.12],'#27333e');
  box(m,[0,2.2,s*.32],[1.86,.21,.08],'#ffd18a',.64);
 }
 return m;
}
