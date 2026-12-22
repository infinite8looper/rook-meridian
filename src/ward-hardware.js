'use strict';
// The room and approach cameras share the working geometry. All dimensions
// on the dock and recorder are in flight metres. Case units are local.
function wardHardware({mesh,box,tube,disc,quad,radial,shade,join,cap},part){
 const m=mesh(),steel='#596776',dark='#263341',rubber='#17212b',alloy='#a2aab0',
  enamel='#dfd0b8',rust='#b74734',brass='#bd7943',light='#ff962e',yellow='#ffb913';
 const slab=(x,y,z,w,h,d,c,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
 const rod=(a,b,r,c,n=8,e=0)=>tube(m,a,b,r,r,c,n,e);
 if(part==='berths'){
  // Deep open web, pressure mains, double service walkway and guardrails.
  for(const y of [-8,8]){
   slab(0,y,0,192,1.1,13,steel);
   for(const z of [-6,6]){
    slab(0,y+.75,z,192,.36,.74,alloy);
    rod([-96,y+2.65,z],[96,y+2.65,z],.106,brass,5);
    for(let x=-96;x<=96;x+=4)slab(x,y+1.73,z,.12,2,.12,brass);
   }
   for(let i=-94;i<=94;i+=4)slab(i,y+.59,0,3.92,.15,10,i%3?steel:dark);
  }
  for(const y of [-4,-.6,2.1])rod([-94,y,0],[94,y,0],y===-4?1.5:1.06,alloy,12);
  for(let x=-96;x<=96;x+=8){
   for(const y of [-4,-.6,2.1])rod([x,y,0],[x+.46,y,0],y===-4?1.64:1.22,steel,10);
   for(const z of [-5,5]){
    if(!(x%16)){
     slab(x,0,z,1.1,16,1.4,steel);
     for(const y of [-7,7])slab(x,y,z,1.75,1.1,1.78,alloy);
     if(x<96)for(const s of [-1,1])rod([x,s*7,z],[x+16,-s*7,z],.7,steel,4);
    }
   }
  }
  for(const x of [-86,-58,-34,30,58,86]){
   slab(x,10.4,0,1.8,5,3,dark);
   slab(x,12.7,0,23.5,.5,8.4,alloy);
   for(let i=-5;i<=5;i++)slab(x+i*2.09,13,0,2,.27,8.1,rubber);
   for(const z of [-4,4])slab(x,13,z,23.6,.66,.19,steel);
   for(const a of [-1,1])slab(x+a*11.6,13,0,.36,.66,8.2,steel);
  }
  for(const x of [-94,-16,16,94]){
   slab(x,10,0,2.4,2.8,2.4,dark);slab(x,11.55,0,.7,.6,.7,light,.94);
  }
  for(const x of [-1,0,1]){
   rod([x*2,9,0],[x*2,24-Math.abs(x)*5,0],.14,alloy);
   slab(x*2,11,0,1.6,5,1.6,steel);
  }
  for(const x of [-64,0,64]){
   const collar=(a,b,r,col,n=12)=>rod([x,0,a],[x,0,b],r,col,n);
   collar(4,-5,10.6,dark,8);collar(-5,-16,10.1,enamel,8);
   for(const z of [-15.7,-6])collar(z,z+.7,10.48,steel,8);
   collar(-16,-21,7.85,steel);collar(-21,-22,7.45,dark);
   collar(-22,-22.6,6.85,alloy);
   // A recessed iris, including the interior cylinder wall.
   for(let i=0;i<24;i++){
    const corner=(k,r,z)=>[x+Math.sin(k*Math.PI/12)*r,Math.cos(k*Math.PI/12)*r,z];
    quad(m,corner(i,6.2,-22.7),corner(i,6.93,-22.7),corner(i+1,6.93,-22.7),corner(i+1,6.2,-22.7),steel);
    quad(m,corner(i,6.2,-22.7),corner(i+1,6.2,-22.7),corner(i+1,6.2,-25),corner(i,6.2,-25),dark,0,[x,0,-23]);
    quad(m,corner(i,6.22,-25),corner(i+1,6.22,-25),corner(i+1,6.94,-25),corner(i,6.94,-25),alloy,0,[x,0,-23]);
    quad(m,corner(i,6.94,-25),corner(i+1,6.94,-25),corner(i+1,6.94,-22.5),corner(i,6.94,-22.5),steel,0,[x,0,-23]);
    if(i%3===0)rod(corner(i,6.56,-25),corner(i,6.56,-25.21),.21,light,6,.95);
   }
   collar(-22.58,-22.74,6.19,rubber,24);
   for(const z of [-18,-20])collar(z,z+.21,7.99,dark);
   for(const s of [-1,1]){
    slab(x+s*1.25,9.38,-10.2,1.1,.2,8,rust);
    // Cold bay indicators and inspection strips bracket each pressure seal.
    for(let k=0;k<5;k++){
     const y=-4+k*2;
     slab(x+s*9.37,y,-11,.24,1.83,5.9,shade(steel,.79+.08*k));
     for(const z of [-8.43,-13.57])slab(x+s*9.57,y,z,.25,.27,.27,alloy);
    }
    for(let k=0;k<4;k++){
     const a=(k+.5)*Math.PI/4;
     const p=[x+s*Math.sin(a)*5.86,Math.cos(a)*5.86,-23];
     slab(...p,.52,.49,.56,light,.92);
    }
    slab(x+s*11,-6,-22,5.5,5.2,41,dark);
    for(let i=0;i<6;i++){
     const z=-8-i*6;
     slab(x+s*11,-6,z,5.86,5.57,5.78,i%3?enamel:steel);
     slab(x+s*11,-3.1,z,2.8,.36,4,steel);
     slab(x+s*14,-6,z,.35,1.8,3.8,i===5?rust:alloy);
    }
    slab(x+s*11,-6,-42,5.8,5.62,1.35,enamel);
    slab(x+s*11,-6,-42.74,4.4,4.4,.2,rust);
    slab(x+s*11,-6,-42.92,2.35,.45,.24,light,.82);
    rod([x+s*8,-4,-10],[x+s*8,-4,-41],.32,alloy);
    for(let i=0;i<3;i++)slab(x+s*11,-6,-22-i*6,3.5,6.1,1,steel);
   }
  }
 }else if(part==='intake'){
  const drum=(y,h,r,col,e=0)=>disc(m,y,y+h,r,r,col,32,e);
  drum(-7,13,5.5,steel);
  for(const [y,h,r,c] of [[-9,2,4,dark],[-7,3,5.68,enamel],[-4,.5,5.8,brass],[-.8,.45,5.78,dark],
   [1.45,.45,5.78,alloy],[3,.4,5.68,dark],[4.25,.7,5.65,dark],[5,1.4,5.9,brass],[6.4,1.3,4.2,dark],[7.7,1.8,2.5,steel]])
   drum(y,h,r,c);
  drum(2.45,.42,5.64,'#44d9ff',.97);
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,at=(r,y)=>radial(a,r,y);
   box(m,at(5.55,-2.38),[.29,2.61,2.03],i%3?steel:dark,0,-a);
   box(m,at(5.64,.44),[.32,1.5,1.99],i%2?steel:alloy,0,-a);
   rod(at(5.7,-6.9),at(5.7,5.1),.108,dark,5);
   if(i%4===0){
    box(m,at(5.85,-1.24),[1.3,4.2,3.2],dark,0,-a);
    for(let j=0;j<5;j++)box(m,at(6.53,.03-j*.45),[.09,.22,2.44],j===0?light:alloy,j===0?.75:0,-a);
    rod(at(3.6,6.48),at(3.6,13),.14,alloy);
   }
  }
  for(const s of [-1,1]){
   rod([0,0,0],[0,s*12,0],1.36,dark);rod([0,0,0],[0,s*17,0],.24,brass);
   drum(s*17,.49,.32,light,.98);
  }
 }else if(part==='seal'){
  const band=(z,h,r,c,n=48,e=0)=>rod([0,0,z],[0,0,z-h],r,c,n,e);
  band(.145,.29,.978,dark,8);band(.125,.245,1,brass,8);
  band(-.135,.044,.96,'#e1ab5e',8);band(-.18,.05,.734,steel);
  band(-.23,.034,.667,rubber);band(-.265,.016,.553,alloy);
  band(-.284,.025,.506,brass);band(-.309,.02,.457,'#107078',48,.21);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,x=.834*Math.cos(a),y=.834*Math.sin(a);
   rod([x,y,-.18],[x,y,-.218],.062,dark);
   rod([x,y,-.218],[x,y,-.234],.036,alloy,6);
  }
  for(let i=0;i<72;i++){
   const a=i*Math.PI/36;
   rod([.582*Math.cos(a),.582*Math.sin(a),-.27],[.64*Math.cos(a),.64*Math.sin(a),-.27],.012,brass,5);
  }
  for(const x of [-.153,0,.153])
   rod([x-.102,-.188,-.34],[x+.102,.188,-.34],.039,'#ffc865',8,.66);
 }else if(part==='registry'){
  slab(0,0,.72,19,16,.26,dark);
  rod([4.37,2.64,.59],[4.37,2.64,.43],.96,brass,48);
  rod([4.37,2.64,.43],[4.37,2.64,.12],.86,light,48,.66);
  rod([4.37,2.64,.12],[4.37,2.64,.01],.94,dark,48);
  rod([4.11,1.4,.52],[4.96,-.11,.52],.069,yellow,6);
  tube(m,[4.01,1.57,.52],[4.11,1.4,.52],.012,.069,enamel,6);
  for(let i=0;i<12;i++)slab(-5.48+i*.13,2.31,.564,.062,1.28,.074,rubber);
 }else if(part==='file'){
  slab(0,0,.119,4.36,3.02,.16,rubber);
  slab(0,0,.028,4.11,2.76,.027,'#af9070');
  for(const x of [-2.115,2.115])for(const y of [-1.444,1.444])
   rod([x,y,.015],[x,y,.058],.031,brass);
 }else if(['sheet','orders','bond'].includes(part)){
  // Slight carbon crease down the middle and a raised corner. Ink, seal
  // and signature all live in paper space on both rendering backends.
  const corner=(i,j)=>{
   const x=i/10,y=j/7;
   const z=-.018-.029*Math.abs(x)-.06*Math.pow(Math.max(0,x-y-1.44),2)+.008*Math.cos(6*x+2*y);
   return [2.04*x,1.36*y,z];
  };
  for(let j=-7;j<7;j++)for(let i=-10;i<10;i++)
   quad(m,corner(i,j),corner(i,j+1),corner(i+1,j+1),corner(i+1,j),enamel,0,[0,0,1]);
  mapSurfaceTriangles(m,0,m.p.length,(x,y)=>[.5+x/4.08,.5-y/2.72]);
  m.surfaceAtlas=part==='sheet'?'paper/nell-transfer':'paper/registry-'+part;
 }else if(part==='desk'){
  // Camera looks along +Z. A deep foam liner supports the paperwork.
  slab(0,0,.78,19,15,.36,dark);
  for(const y of [0,3.49]){
   slab(0,y,.36,5.45,3.45,.44,enamel);
   slab(0,y,.185,5.47,3.47,.044,rust);
   slab(0,y,.11,5.47,3.47,.044,rust);
   slab(0,y,.087,5.46,3.46,.28,enamel);
   slab(0,y,-.031,5.25,3.25,.064,rubber);
   slab(0,y,-.06,4.69,2.98,.044,'#0e151c');
   for(const s of [-1,1]){
    slab(0,y+s*1.685,-.054,5.39,.066,.055,alloy);
    slab(s*2.69,y,-.054,.066,3.33,.055,alloy);
    for(let i=0;i<=10;i++)rod([i*.51-2.55,y+s*1.686,-.072],[i*.51-2.55,y+s*1.686,-.093],.017,dark,6);
   }
  }
  for(const s of [-1,1]){
   const x=s*1.64;
   for(const end of [-1,1]){
    slab(x+end*.246,1.74,-.08,.119,.31,.202,steel);
    rod([x+end*.246,1.74,-.08],[x+end*.246,1.74,-.201],.028,alloy,8);
   }
   rod([x-.32,1.74,-.11],[x+.32,1.74,-.11],.095,dark,16);
   slab(x,-1.76,.19,.48,.13,.51,dark);
   slab(x,-1.848,.15,.31,.07,.41,steel);
   for(const dx of [-.19,.19])rod([x+dx,-1.77,-.09],[x+dx,-1.985,.14],.035,alloy);
   rod([x-.19,-1.985,.14],[x+.19,-1.985,.14],.035,alloy);
   slab(s*.76,-1.81,.15,.29,.18,.26,steel);
   rod([s*.76,-1.82,.15],[s*.694,-2.14,.13],.084,yellow,12);
  }
  rod([-.694,-2.14,.13],[.694,-2.14,.13],.09,yellow,12);
  // Back copies, desk light, sharpened pencil, clips and grille.
  box(m,[-.095,-.087,-.104],[4.07,2.68,.034],'#9d8c79');
  box(m,[.06,-.041,-.133],[4.072,2.69,.02],'#c5b195');
  rod([3.82,1.55,.59],[3.82,1.55,.42],.82,brass,48);
  rod([3.82,1.55,.42],[3.82,1.55,.08],.76,light,48,.58);
  rod([3.82,1.55,.08],[3.82,1.55,-.09],.81,dark,48);
  rod([3.04,.75,.54],[3.87,-.33,.54],.058,yellow,6);
  tube(m,[2.96,.85,.54],[3.04,.75,.54],.014,.06,enamel,6);
  rod([3.89,-.356,.54],[3.83,-.287,.54],.062,alloy);
  rod([3.89,-.356,.54],[3.94,-.42,.54],.058,rust);
  for(const x of [3.17,3.63]){
   const y=2.73-x;
   slab(x,y,.53,.224,.135,.138,rubber);
   for(const s of [-1,1])rod([x+s*.086,y,.451],[x+s*.033,y+.17,.451],.009,alloy,6);
   rod([x-.033,y+.17,.451],[x+.033,y+.17,.451],.009,alloy);
  }
  slab(-4.51,1.89,.59,2.1,1.54,.1,steel);
  for(let i=0;i<14;i++)slab(-5.43+i*.14,1.89,.53,.079,1.31,.037,rubber);
 }else{
  const serial=Number(part);
  // Octagonal rails and hard rubber end caps wrap the double seal.
  const loop=(w,h,d,c)=>[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]].map(([x,z])=>[x,h,z]);
  const layers=[[-.48,.99,.39],[-.42,1.06,.46],[-.23,1.06,.46],[-.198,1.06,.46],[-.155,1.06,.46],[-.122,1.06,.46],[.09,1.06,.46],[.12,1.06,.46],[.41,1.06,.46],[.48,.99,.39]];
  const bands=[steel,enamel,rust,enamel,rust,enamel,dark,enamel,enamel];
  let a;
  layers.forEach(([y,w,d],i)=>{
   const b=loop(w,y,d,.104);
   if(!i)cap(m,b,steel,0,[0,0,0]);else join(m,a,b,bands[i-1]);
   if(i===layers.length-1)cap(m,b,enamel,0,[0,0,0]);
   a=b;
  });
  for(const s of [-1,1]){
   for(const z of [-1,1]){
    for(const y of [-1,1]){
     slab(s*.948,y*.37,z*.351,.224,.242,.218,dark);
     slab(s*.937,y*.369,z*.463,.035,.035,.009,alloy);
    }
    slab(s*.54,.025,z*.475,.158,.39,.042,dark);
    slab(s*.54,.05,z*.504,.111,.272,.026,alloy);
    slab(s*.54,.123,z*.523,.137,.065,.023,steel);
    for(let i=0;i<3;i++)slab(s*.29,.243+i*.032,z*.462,.12,.014,.009,steel);
   }
   slab(s*.313,.5,0,.2,.05,.2,steel);
   rod([s*.313,.52,0],[s*.27,.682,0],.055,yellow,10);
  }
  rod([-.27,.682,0],[.27,.682,0],.061,yellow,12);
  for(let i=0;i<serial;i++)slab((i-(serial-1)/2)*.073,.27,-.467,.044,.118,.016,dark);
 }
 return m;
}
