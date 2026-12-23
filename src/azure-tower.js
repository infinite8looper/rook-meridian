'use strict';

// Azure Coast. All dimensions in quay metres. The two observation rooms
// lean out over the service apron. Their near and left faces share the
// same corner mullions so the view holds up as we pass below the eaves.
function buildAzureTower({mesh,m,quad,box,tube,join,cap}){
 const steel='#454b4e',iron='#2b333a',shade='#19252c',rim='#a59d8d',gold='#d99539',stone='#eee9e1';
 const block=(x,y,z,w,h,d,c,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
 const rod=(a,b,r,c=steel,n=4,e=0)=>tube(m,a,b,r,r,c,n,e,Math.PI/4);
 const post=(x,z,a,b,r,c=steel,n=6)=>rod([x,a,z],[x,b,z],r,c,n);
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function solid(a,b,c,e=0){
  const center=lerp(a[0],b[a.length/2],.5);
  join(m,a,b,c,e);cap(m,a,c,e,center);cap(m,b,c,e,center);
 }

 // Main lift core, flared footing and the diagonal shore service bands.
 block(96,13,80,19,2,24,stone,1);
 block(96,43,80,12,58,20,stone,1);
 block(96,72.6,80,13.5,1.2,21.5,rim,2);
 for(const z of [70,86]){
  const cheek=v=>[[90,31,v],[90,55,v],[94,55,v],[94,14,v],[85,14,v],[85,24,v]];
  solid(cheek(z),cheek(z+3),stone,1);
  rod([85,24,z],[90,31,z],.34,rim);
 }
 for(const y of [41,49]){
  quad(m,[94,y,69.97],[94,y+4,69.97],[102,y+10,69.97],[102,y+6,69.97],gold);
  quad(m,[89.97,y+5,70],[89.97,y+1,70],[89.97,y-6,90],[89.97,y-2,90],gold);
 }
 for(const x of [92,101.7])block(x,42,69.91,.22,55,.24,rim);
 block(97,20,69.85,4,12,.6,steel);
 block(97,20,69.5,3.35,11,.27,shade);
 for(let i=0;i<16;i++)block(97,15+i*.64,69.27,3.14,.16,.31,steel);
 for(const x of [94.75,99.25]){
  block(x,20,69.53,.18,12,.29,gold);
  for(const y of [15,19,23,26])block(x,y,69.23,.41,.36,.53,steel);
 }
 block(97,26.3,69.5,4.87,.26,1.44,iron);
 block(97,26.06,68.92,2,.17,.16,'#ffe3aa',4);
 for(const y of [17,24,32,55,64]){
  block(98,y,69.95,7.9,.12,.16,rim);
  for(const x of [95,98,100.8])block(x,y+.3,69.93,.15,.15,.16,iron);
 }
 // The trusses carry both half decks back to the lift and the footings.
 for(const z of [65,86]){
  for(const x of [79,85]){
   block(x,13.8,z,2.4,3.6,2.6,stone,1);
   block(x,37,z,1.12,45,1.18,iron,2);
   block(x-.59,37,z,.2,45,1.7,rim);
   for(const y of [14,26,37,49,57])block(x,y,z,1.8,.72,1.86,steel);
  }
  for(const y of [14,26,49]){
   rod([79,y,z],[85,y+10,z],.4);
   rod([85,y,z],[79,y+10,z],.4);
  }
  for(const y of [37,57]){
   rod([79,y-4,z],[70,y+2,z],.64);
   rod([85,y-4,z],[90,y+1,z],.52);
  }
 }
 for(const y of [16,27,37,57]){
  rod([79,y,65],[79,y,86],.4);
  rod([85,y,65],[90,y,72],.5);
  if(y<37)for(const z of [65,75])rod([79,y,z],[79,y+10,z+10],.32);
 }
 for(const x of [77.72,78.3,86.34]){
  const z=x<80?64.1:64.7;
  post(x,z,12,39,.2,x<78?gold:rim);
  for(const y of [14,21,28,35]){
   post(x,z,y,y+.43,.32,steel);
   rod([x,y+.2,z],[x<80?79:85,y+.2,65],.17);
  }
 }
 block(85,45,77,11,51,10,steel,2);
 for(const y of [55.6,56.1,56.6])block(86,y,71.9,7,.2,.37,rim);
 function cab(top){
  const x=top?77:76.5,z=top?75:78,lo=top?60:41.5,hi=top?69.7:48.75;
  // Eight-sided chamfered plan. The long face looks down the strip.
  function ring(y,margin){
   const a=16+margin,b=18+margin;
   return [[-a+3,-b],[a-3,-b],[a,-b+3],[a,b-3],[a-3,b],[-a+3,b],[-a,b-3],[-a,-b+3]]
    .map(([u,v])=>[x+u,y,z+v]);
  }
  const lower=ring(lo,-3.1),upper=ring(hi,0),sill=ring(lo-.65,-2.52),lintel=ring(hi+1.32,.02);
  solid(ring(lo-2.9,-5.2),ring(lo-1.2,-2.8),iron,2);
  solid(ring(lo-1.2,-2.6),ring(lo-.2,-2.6),rim,2);
  solid(ring(lo-.2,-2.7),lower,shade);
  solid(upper,ring(hi+.62,.4),iron);
  solid(ring(hi+.62,.45),ring(hi+.91,.45),gold);
  solid(ring(hi+.91,.4),ring(hi+2,-.8),stone,2);
  solid(ring(hi+2,-.8),ring(hi+2.2,-.87),steel);
  for(let i=0;i<8;i++){
   const j=(i+1)%8,n=i%2?1:i%4?7:6;
   const at=(edge,u)=>lerp(edge[i],edge[j],u/n);
   for(let k=0;k<n;k++){
    const a=at(lower,k),b=at(lower,k+1),c=at(upper,k+1),d=at(upper,k);
    quad(m,a,b,c,d,['#305562','#244658','#355362','#2a4e5c'][(i+3*k)%4],3,[x,lo,z]);
    rod(a,d,i<2||i===7?.32:.26,steel);
    if(i!==0&&i!==6)continue;
    // Weather seals, window vents and warm ceiling strips, embedded in
    // the sloping facade instead of floating in front of the glass.
    const on=(u,t)=>{
     const q=lerp(lerp(a,b,u),lerp(d,c,u),t);
     q[i===0?2:0]-=.055;return q;
    };
    rod(on(0,.22),on(1,.22),.092,iron);
    rod(on(.1,.83),on(.68,.83),.082,k%3===1?'#f4ce88':rim,4,k%3===1?4:0);
    if(k%2===0)rod(on(.22,.09),on(.22,.16),.155,gold);
   }
   if(n>1){
    for(let k=0;k<n;k++){
     rod(at(sill,k),at(sill,k+.41),.16,k%2?steel:gold);
     rod(at(lintel,k),at(lintel,k+.26),.11,steel);
    }
   }
  }
  for(let j=0;j<5;j++){
   const u=x-7.6+3.8*j;
   rod([u,lo-3,z-12.2],[u,lo-1.2,z-15],.27,steel);
   rod([x-10,lo-3,z-8+4*j],[x-13,lo-1.2,z-8+4*j],.27,steel);
  }
  // Service housings and vents behind the parapet.
  for(const dx of [-6,0,5]){
   block(x+dx,hi+3,z+1,4.7,1.66,5.2,rim,2);
   block(x+dx,hi+3.91,z+1,4.9,.2,5.4,steel);
   for(let i=0;i<4;i++)block(x+dx,hi+2.6+i*.29,z-1.65,3.68,.13,.14,iron);
  }
 }
 cab(false);cab(true);

 // Roof navigation platform, guardrails, RF whips and a white radome.
 block(99,68.4,79,14,1.45,20,steel,2);
 for(const z of [69,89]){
  for(const x of [92,96.5,101,105.5])post(x,z,69,71.35,.085,steel,4);
  for(const y of [70,71.3])rod([92,y,z],[105.5,y,z],.09);
 }
 for(const y of [70,71.3])rod([105.5,y,69],[105.5,y,89],.09);
 post(104.5,74,69,74,.36,iron);
 tube(m,[104.5,73.7,74],[104.5,75.5,74],.84,1.53,stone,10);
 tube(m,[104.5,75.5,74],[104.5,77,74],1.53,.76,stone,10);
 block(97,76.7,77,6.8,7.2,7.5,rim,2);
 block(97,80.4,77,9.7,.62,9.2,iron);
 for(const x of [94,96.9,99.9]){
  block(x,76.7,73.1,.36,7,1.12,steel);
  post(x,72.8,80.65,82.6,.09,iron,4);
 }
 for(const y of [81.42,82.5])rod([94,y,72.8],[100,y,72.8],.09,steel);
 for(const x of [94.8,97.7])block(x,78,73.19,1,.56,.4,shade);
 for(const z of [74,77,80])block(93.55,77,z,.65,4.9,1.95,iron);
 for(const [x,z,h] of [[94,77,98],[98,77,106],[100,75,91],[96,77,95]]){
  post(x,z,80.5,h-7,.36,steel);
  post(x,z,h-7,h,.145,rim);
  post(x,z,82,82.9,.52,iron);
  if(h===106){
   post(x,z,94,99,.76,rim);
   tube(m,[x,h-.3,z],[x,h,z],.27,.25,'#ff6341',6,4);
  }
 }
 block(97,88,77,6.8,.52,2,steel);
 rod([94,81,77],[98,88,77],.19);
 rod([98,81,77],[94,88,77],.19);
 for(let i=0;i<12;i++)block(102.31,69.7+i*1.2,75,1.56,.16,.43,iron);
 for(const x of [101.55,103.07])post(x,75,69,83.6,.135,rim,4);

 // Open truss transfer shed on the starboard side.
 for(const z of [78,113]){
  for(const x of [108,126,142]){
   block(x,14,z,3.5,4,4,stone,1);
   block(x,27,z,1.7,25,2.3,steel,2);
   for(const sign of [-1,1])rod([x,30,z],[x===142&&sign>0?145:x+sign*5,39,z],.46,iron);
  }
  for(const y of [39,43])block(123,y,z,44,1,2.7,steel,2);
  for(let i=0;i<10;i++){
   const x=101+i*4.4;
   rod([x,i%2?39:43,z],[x+4.4,i%2?43:39,z],.33);
  }
  rod([101,50,z],[145,44,z],.8,steel);
  rod([101,50.7,z],[145,44.7,z],.34,rim);
  for(let j=0;j<7;j++)rod([101+j*6,43,z],[101+j*6,50-j*.818,z],.25,iron);
  block(123,44,z,44,.36,1.95,gold);
 }
 block(123,43.66,95.5,44,.5,35.1,rim,2);
 quad(m,[101,50.38,78],[101,50.38,113],[145,44.38,113],[145,44.38,78],steel,2);
 for(const x of [104,110,116,122,128,134,140]){
  block(x,38.36,95.5,.45,.6,35.8,steel);
  block(x,38,85,1,.15,3,'#ffdda3',4);
 }
 for(let j=0;j<7;j++){
  const x=105+j*6;
  block(x,15.3,94,5.4,6.6,12,j%3===1?rim:stone,2);
  block(x,15.4,87.95,4.5,5.85,.22,steel,2);
  for(const dx of [-1.6,1.6])post(x+dx,87.65,12.7,18.1,.11,rim,4);
 }

 // Open wind cone and stays. The landing scene rotates the streamer
 // about the mouth so it never leaves the pivot.
 const anchor=[77,88,69];
 post(77,69,71.8,89.3,.23);
 for(const dir of [-1,1])rod([77+4*dir,72,69],[77,84,69],.068);
 const sock=mesh();
 let previous;
 for(let i=0;i<=14;i++){
  const t=i/14,r=1.15-.94*t;
  const row=Array.from({length:14},(_,j)=>{
   const a=2*Math.PI*j/14;
   return [-12.65*t,-4.2*t*t+r*Math.cos(a),.55*Math.sin(t*4)+r*Math.sin(a)];
  });
  if(i)join(sock,previous,row,Math.floor((i-1)/2)%2?'#fffbea':'#eb5719');
  previous=row;
 }
 return {sock,anchor};
}
