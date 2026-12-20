// Work in study millimetres. The two lip margins almost touch at rest.
// Classify along the actual skin edges from either side of the opening.
// A height test at the lip centre cuts across the curved seam at the sides.
export function lipMargins(role,verts,labels,indices,joints){
 const [x,y,z]=joints['face-13'],n=verts.length/10,head=labels.indexOf('head');
 const links=new Map(),upper=[],lower=[],side=new Int8Array(n),queue=[];
 for(let i=0;i<n;i++){
  const k=i*10;
  if(verts[k+9]!==head)continue;
  const u=verts.readInt16LE(k)*.1-x,h=verts.readInt16LE(k+2)*.1-y;
  if(Math.abs(u)>(role==='rook'?24:19)||Math.abs(h+2.5)>10||verts.readInt16LE(k+4)*.1<z-30)continue;
  links.set(i,[]);
  if(h>.75||h< -6){side[i]=h>.75?1:-1;queue.push(i)}
 }
 for(let j=0;j<indices.length;j+=3){
  const a=indices[j],b=indices[j+1],c=indices[j+2];
  links.get(a)?.push(b,c);links.get(b)?.push(c,a);links.get(c)?.push(a,b);
 }
 for(const i of queue)for(const k of links.get(i)){
  if(side[k]||!links.has(k))continue;
  side[k]=side[i];queue.push(k);
 }
 for(const [i] of links){
  if(!side[i])throw Error('Disconnected lip '+i);
  (side[i]>0?upper:lower).push(i);
 }
 return {upper,lower};
}

// Seat the upper incisors behind the inner lip. Individual crowns follow
// the arch, with rounded corners and a faintly translucent cutting edge.
export function oralCavity(role,joints,emit){
 const rook=role==='rook',[x,y,z]=joints['face-13'];
 const place=(u,h,d)=>[x+u,y+h,z+d-(rook?.029:.031)*u*u];
 function patch(cols,rows,point,colour,reverse=false){
  const part={},v=[],c=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   v.push(point(i/cols,j/rows));c.push(colour(i/cols,j/rows));
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const k=j*(cols+1)+i;
   for(const idx of [[k,k+1,k+cols+2],[k,k+cols+2,k+cols+1]]){
    if(reverse)idx.reverse();
    emit('mouth',idx.flatMap(a=>v[a]),idx.flatMap(a=>c[a]),part,idx);
   }
  }
 }
 // Dark continuous lining at the back of the mouth. Leave space in
 // front of the upper teeth for the lower lip to tuck on F and V.
 patch(32,10,(u,h)=>place((u-.5)*(rook?58:47),-25+34*h,-19-4*Math.sin(h*Math.PI)),
  (u,h)=>[37-19*h,13-7*h,15-6*h]);
 for(const sign of [-1,1]){
  let at=0;
  for(const [i,width] of (rook?[8.45,6.65,6.2]:[7.86,6.05,5.95]).entries()){
   const height=(rook?-5.1:-5.35)+[0,1.1,.55][i]+sign*.1;
   patch(10,6,(u,t)=>{
    const a=(u-.5)*2,edge=a**6;
    const lateral=at+width*(.5+.497*a*(1-.085*(1-t)**12));
    const d=(rook?-3.9:-7.1)-.28*a*a-.37*edge-.74*(1-t)**7;
    return place(sign*lateral,height+.43*edge+6.9*t,d);
   },(u,t)=>{
    const tone=(1-.25*Math.abs(2*u-1)**4)*(1-.47*t*t)*(1-.12*i);
    return [178,165,147].map(n=>n*tone);
   },sign<0);
   at+=width;
  }
 }
}
