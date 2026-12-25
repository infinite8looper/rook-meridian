// Continue the cardigan's interior across the working elbow. The outside
// of the joint exposes a narrow strip of its lining when the cuff rolls.
export function underfold(lining){
 const vertices=lining.vertices.slice(0,48),triangles=[],cols=48;
 for(let j=1;j<=18;j++){
  const t=j/18,y=1173-93*t;
  for(let i=0;i<cols;i++){
   const [x0,,z0]=vertices[i],a=i*Math.PI*2/cols;
   const radius=55+3*Math.sin(4*a+12*t);
   const x1=245+radius*Math.sin(a),z1=-23+(radius+4)*Math.cos(a);
   vertices.push([x0+t*(x1-x0),y,z0+t*(z1-z0)]);
   const p=(j-1)*cols+i,q=(j-1)*cols+(i+1)%cols;
   triangles.push([p,p+cols,q],[q,p+cols,q+cols]);
  }
 }
 return {...lining,vertices,triangles};
}
