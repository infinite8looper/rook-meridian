// Details live in the same coordinate system as the physical set.
// Nothing here is painted onto the film or taken from the guide image.
export function dressBench({V,make,room,r}){
 const {mesh,tube,quad,box}=make,m=mesh(),brass='#947151',edge='#c8a477',iron='#3a3632';
 const pipe=(a,b,rad,c,n=18,e=0)=>tube(m,a,b,rad,rad,c,n,e);
 const band=(c,axis,rad,a,b,tone,n=48,e=0)=>{
  tube(m,V.add(c,V.mul(axis,a)),V.add(c,V.mul(axis,b)),rad,rad,tone,n,e);
 };
 const up=[0,1,0],axis=V.unit([.004,.081,-.081]),optic=[-.128,1.063,-.131];
 band(optic,axis,.019,-.026,-.021,brass);
 band(optic,axis,.0156,-.0262,-.026,'#635443');
 band(optic,axis,.013,-.0265,-.0262,'#d59545',48,.49);
 band(optic,axis,.0113,-.0268,-.0265,'#ffdc78',48,.68);
 for(let i=0;i<5;i++)band(optic,axis,.0208,-.021+i*.0017,-.02046+i*.0017,i%2?edge:brass);
 for(const x of [-.52,-.43]){
  const c=[x,.820,.278];
  for(let i=0;i<4;i++)band(c,up,.0325,.013+i*.008,.014+i*.008,i===1?edge:brass);
 }
 const cup=[-.59,.82,-.106];
 for(const y of [.005,.08,.083])band(cup,up,y>.05?.0372:.0334,y,y+.002,iron);
 // Radiused lamp rims, radial rivets and inspection rings.
 const lamp=[-.599,1.421,-.447];
 box(m,[-.849,.791,-.378],[.303,.058,.783],iron);
 pipe([-.849,.02,-.627],[-.849,.763,-.627],.061,iron,32);
 for(const [y,rad] of [[-.084,.159],[-.078,.157],[.011,.084],[.05,.042]]){
  const at=j=>V.add(lamp,[rad*Math.sin(Math.PI*j/36),y,rad*Math.cos(Math.PI*j/36)]);
  for(let j=0;j<72;j++)pipe(at(j),at(j+1),.0019,y<0?brass:edge,7);
 }
 for(let j=0;j<18;j++){
  const a=j*Math.PI/9,n=[Math.cos(a),0,Math.sin(a)];
  const c=V.add(lamp,V.mul(n,.156));
  band(V.add(c,[0,-.074,0]),n,.0026,0,.003,edge,12);
 }
 // Piping between the room's pressure shell and the collector aperture.
 for(const [x,z,width] of [[-1.71,-3.28,.044],[-1.57,-3.31,.022],[.629,-3.26,.035],[.821,-3.34,.066],[1.96,-3.04,.111],[2.11,-3.08,.042]]){
  const center=[x,0,z];
  band(center,up,width,.03,3.4,iron);
  for(const y of [.718,1.14,1.63,2.28,2.37,2.48]){
   band(center,up,width+.012,y,y+.038,brass);
   band(center,up,width+.016,y+.021,y+.032,edge);
  }
 }
 // Valve cells bolted to the bulkhead. Each tube has a steel foot,
 // double insulating ring, and a slender internal discharge column.
 for(const x of [-1.465,-1.35,-1.236]){
  const center=[x,1.03,-2.84];
  for(const [r,y,h,c,e] of [[.051,0,.028,iron],[.044,.028,.014,brass],[.034,.042,.194,'#795575',.27],
    [.024,.235,.031,'#795575',.34],[.041,.26,.012,edge],[.038,.272,.026,iron]]){
   band(center,up,r,y,y+h,c,24,e);
  }
  pipe([x,1.075,-2.808],[x,1.258,-2.808],.004,'#d992fd',12,.58);
 }
 // Machined collars and grips on the three stage tools.
 for(let j=0;j<3;j++){
  const c=[-.245+.055*j,.828,.285],d=V.unit([.11,0,-.18]);
  for(const [r,a,b,t] of [[.0073,.005,.091,brass],[.008,.088,.092,edge],[.006,.101,.136,iron]]){
   band(c,d,r,a,b,t);
  }
  for(let k=0;k<12;k++)band(c,d,.0076,.012+k*.003,.013+k*.003,iron,16);
 }
 const rook=room.cast.find(a=>a.role==='rook'),E=rook.points['right-elbow'],W=rook.points['right-wrist'];
 const long=V.unit(V.sub(W,E)),x=V.unit(V.cross(long,up)),z=V.cross(long,x);
 // Turn the long sleeve down over the wrist tag for work at the bench.
 // A continuous 3-D tube follows the posed limb, with a turned hem and
 // compression ridges. The seam returns along the outside of the arm.
 function drape(t,a){
  const center=V.mix(E,W,t);
  const folds=.0026*Math.sin(19*t+1.32*Math.sin(a*2)+1.4*Math.sin(11*t-a))+
   .00065*Math.sin(49*t+2*a)+.00023*Math.sin(93*t+3*a);
  const radius=.065-.025*t+.004*Math.exp(-((t-.15)**2)/.07)+folds+(t>.81&&t<.97?.003:0);
  const vec=V.add(V.mul(x,Math.cos(a)),V.mul(z,Math.sin(a)));
  const q=V.add(center,V.mul(vec,radius));
  q[1]=Math.max(.8204,q[1]);
  return q;
 }
 const radial=84,length=129;
 let row;
 for(let j=0;j<=length;j++){
  const t=-.073+1.053*j/length,ring=Array.from({length:radial},(_,i)=>drape(t,i*2*Math.PI/radial));
  if(row)for(let k=0;k<radial;k++){
   const h=(k+1)%radial,hem=j===106||j===125,stitch=hem&&k%3!==0||k===18&&j%4<3;
   const shade=.935+.08*Math.sin(j*.62+k*.21)+.05*Math.sin(2*j+k*1.43);
   const color=(stitch?[.59,.46,.32]:t>.81?[.4,.302,.246]:[.364,.275,.218]).map(a=>a*shade);
   quad(m,row[k],ring[k],ring[h],row[h],color,0,V.mix(E,W,t));
  }
  row=ring;
 }
 // A service gantry sits beyond the pressure wall. Its diagonal
 // lattice, wire runs and hanging valves resolve the depth through the port.
 const rail=(t,s=0,h=0)=>[1.65-4.77*t,3.788+1.672*t+h,-16.8-1.9*t+s];
 for(const s of [-.148,.152]){
  for(const h of [-.12,.12])pipe(rail(0,s,h),rail(1,s,h),.037,iron,12);
  for(let j=0;j<26;j++){
   const t=j/26,k=(j+1)/26;
   pipe(rail(t,s,-.12),rail(t,s,.12),.017,brass,8);
   pipe(rail(t,s,-.12),rail(k,s,.12),.014,iron,8);
   if(j%5===2)pipe(rail(t,s,-.1),rail(t,s,-.25-j*.009),.026,iron,8);
  }
 }
 for(let j=0;j<8;j++){
  const t=(j+.4)/8;
  pipe(rail(t,-.205,.152),rail(t,.25,.152),.013,edge,8);
  pipe(rail(t,.214,.149),rail(t,.218,.184),.012,'#ffe1bb',8,.68);
 }
 const head=rail(1);
 for(let i=0;i<60;i++){
  const tip=k=>V.add(head,[.19*Math.sin(k*Math.PI/30),.512*Math.cos(k*Math.PI/30),.42*Math.sin(k*Math.PI/30)]);
  pipe(tip(i),tip(i+1),.024,iron,9);
 }
 r.mesh('Assay desk detail',()=>m,[0,0,0],1,V.basis(),27);
}
