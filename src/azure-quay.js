'use strict';

// Azure Coast, metres. The seaward lip is z=0, mean tide y=0, apron y=12.
// The sight lines in docs/reference/azure-coast/final.webp meet at (836,380).
const azureQuayArt='art/azure-quay.webp',azureFjordArt='art/azure-fjord.webp';
function buildAzureQuay(tools){
 const {mesh,tri,quad,tube,box,grow}=tools,rand=grow(277);
 const m=mesh(),salt='#d3d1c5',rail='#63737c',iron='#34414b',rust='#ab6239',black='#19242a',
  yellow='#d89d44',paint='#ffe2ae',lamp='#ffb453',white='#ffffff';
 const block=(x,y,z,w,h,d,col,e=0)=>box(m,[x,y,z],[w,h,d],col,e);
 // Vertical seawalls continue below low tide. Put actual line work just
 // above the cast slabs, including the roundel and low threshold markings.
 block(0,4,426,120,16,852,white,1);
 for(const side of [-1,1]){
  const x=side*60,b=side>0?95:33,start=side>0?45:58;
  block(x+b*.5*side,4,(start+848)*.5,b,15.96,848-start,salt,1);
  for(const k of [0,1]){
   const u=x+side*(3+k*(b-6));
   for(let j=-1;j<=1;j++){
    const l=u+j*1.42;
    block(l,4,start-.82,1.34,14.6,1.75,iron,2);
    tube(m,[l,6,start-1.79],[l,9.7,start-1.79],.56,.56,black,10);
   }
  }
  for(let i=0;i<8;i++){
   const z=start+5+i*10;
   block(x+side*(b-1),12.42,z,1,.84,9.85,salt,1);
   tube(m,[x+side*(b-1),12.8,z],[x+side*(b-1),14.3,z],.085,.085,yellow,6);
   tube(m,[x+side*(b-1),14.3,z],[x+side*(b-1),14.3,z+10],.085,.085,yellow,6);
  }
  const u=side*51;
  block(u,5.2,1.2,8,14,4,salt,1);
  for(const i of [-1,0,1]){
   const a=side*48+1.6*i;
   tube(m,[a,-1,-1.1],[a,11.7,-1.1],.66,.66,i?iron:rust,12);
   tube(m,[a,11.7,-1.1],[a,12.55,-.16],.66,.66,i?iron:rust,12);
   tube(m,[a,12.55,-.16],[a,12.55,2.6],.66,.66,i?iron:rust,12);
   for(const y of [2.3,9.8])tube(m,[a,y,-1.1],[a,y+.56,-1.1],.74,.74,black,12);
  }
  for(const i of [0,1]){
   const a=side*(54+2*i);
   quad(m,[a,5,-.85],[a+side*1.7,6,-.85],[a+side*1.7,9,-.85],[a,8,-.85],yellow,0,[a,6,0]);
  }
  const grate=side*12;
  block(grate,3.1,-.14,9.1,3.1,.53,iron);
  block(grate,3.1,-.48,8.5,2.4,.24,black);
  for(let j=-5;j<=5;j++)block(grate+j*.72,3.1,-.69,.15,2.4,.23,rail);
  for(let j=0;j<4;j++)block(side*(5+j*4.3),12.042,16,2.6,.084,15,paint,7);
  for(let i=0;i<32;i++){
   const z=11+i*26;
   block(side*38,12.04,z,.34,.08,25.97,paint,7);
   block(side*42,12.04,z,.13,.08,25.97,yellow,7);
   block(side*40,12.13,z,2.2,.26,1.55,iron);
   block(side*40,12.34,z,1.24,.26,.84,lamp,4);
  }
  for(let i=0;i<18;i++){
   const z=36+i*40;
   block(side*57,12.19,z,3.6,.38,19,salt,1);
   block(side*57,12.5,z-7,2,.3,2.5,iron,2);
   if(i<6){
    const X=side*(side>0?66:76),Z=z+40;
    block(X,14.04,Z,4+3*rand(),4.16,7,salt,2);
    block(X,16.23,Z,6,.25,7.2,rail);
    for(let j=0;j<2;j++){
     block(X-1.2+j*2.4,13.88,Z-3.53,1.9,3.3,.15,iron,2);
     block(X-1.2+j*2.4,15.27,Z-3.63,1.4,.19,.13,yellow);
    }
   }
  }
  // Coiled cables, chocks and beacons at the two mooring stations.
  const a=side*73,mooring=start+4;
  block(a,12.5,mooring,10,1,5,iron,2);
  for(let i=-6;i<=6;i++){
   const y=14.94,r=Math.abs(i)===6?2.35:1.83;
   tube(m,[a+i*.53,y,mooring],[a+i*.53+.51,y,mooring],r,r,r>2?rail:rust,14);
  }
  tube(m,[a-4.4,14.94,mooring],[a+4.4,14.94,mooring],.61,.61,iron,12);
  for(const z of [18,100,210,380,540].map(d=>d+mooring)){
   const l=side*84;
   block(l,13.7,z,2.4,3.6,2.4,salt,2);
   tube(m,[l,14,z],[l,29,z],.35,.18,iron,8);
   block(l,28.6,z,3.8,1.32,1.1,rail);
   block(l,28.6,z-.59,3.25,.84,.19,'#fff0bc',4);
  }
 }
 for(const x of [-23,0,23]){
  block(x,10.66,-.38,5,1.7,.8,iron);
  block(x,10.66,-.81,3.5,.8,.15,lamp,4);
 }
 for(let i=0;i<36;i++)block(0,12.053,13+i*23,2.2,.106,15,paint,7);
 const ring=(r,i)=>[r*Math.cos(i*Math.PI/64),12.12,165+r*Math.sin(i*Math.PI/64)];
 for(let i=0;i<128;i++)quad(m,ring(30,i),ring(30,i+1),ring(32.5,i+1),ring(32.5,i),paint,7);
 const {sock,anchor}=buildAzureTower({...tools,m});
 const sea=mesh(),ferry=buildAzureFerry(tools);
 // Fit the spray and the ripple field to the same footprint on both renderers.
 const rows=[-870,-600,-480,-400,-320,-240,-160,-80,0,80,160,240,320,400,520,700,950,1300,1800,2400,3200];
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],step=b<=520?80:b-a;
  for(let j=-12;j<12;j++){
   const x=j*step;
   quad(sea,[x,0,a],[x,0,b],[x+step,0,b],[x+step,0,a],'#286681',5);
  }
 }
 for(const part of [m,sea,ferry,sock]){part.azureQuay=true;part.surfaceAtlas=azureQuayArt}
 return {pier:m,sea,ferry,sock,anchor};
}
