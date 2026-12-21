// Seated right sleeve only. The standing facing closes at the wrist,
// so turning the whole band up to the thicker forearm left a disk of
// lining inside the skin. Roll it back over the sleeve instead.
// Coordinates in the pattern are millimetres.
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const tau=2*Math.PI;

export function fitTurnedCuff(model){
 for(let i=model.length-1;i>=0;i--){
  const {name,vertices}=model[i];
  if(/^Right (turned cuff|cuff facing)/.test(name)){
   model.splice(i,1);
   continue;
  }
  if(!/^Right (sleeve|diagonal guard)/.test(name))continue;
  // Turn the end of the sleeve inside the roll. Draw the outside
  // seam and its bindings up with it. Fade out before the elbow.
  for(const p of vertices){
   const [x,y,z]=p;
   if(y>=1124)continue;
   const rise=42*ease((1124-y)/117);
   const h=y+rise;
   const a=Math.atan2((z+12)/1.15,x-220);
   const seat=ease((1105-y)/72);
   const [cx,cz]=axis(h);
   p[0]=x+seat*(cx+48*Math.cos(a)-x);
   p[1]=h;
   p[2]=z+seat*(cz+54*Math.sin(a)-z);
  }
 }
 // Cut across the fabric. The first column is distance along the
 // arm and the second is height above the inner wall. Both edges
 // turn inwards with a rounded fold. Use a periodic sweep around
 // the arm and around the section, with no overlapping end caps.
 const profile=[
  [0,5],[.35,7],[1.45,9],[3.4,10.6],[6.1,11.1],[9,11],[11,10.2],
  [14,10.6],[21,11],[26,11.2],[31,11],[33,10.2],[35,10.9],[38,11.2],
  [40,10.6],[41.5,9],[42,6.7],[41.6,4],[40,2],[37,1],[31,.7],
  [21,.3],[12,0],[7,.2],[4,.7],[1.8,1.8],[.5,3.3]
 ];
 function axis(y){
  const t=y-1033;
  return [215-.25*t,-10-.27*t];
 }
 function point(a,[run,lift]){
  const y=1028+run+2.2*Math.cos(a+.72)+1.1*Math.sin(3*a+.28)+.5*Math.sin(6*a);
  const [x,z]=axis(y);
  const pinch=lift*.086*(1.05*Math.cos(5*a+.06*run)+.65*Math.sin(8*a-.075*run));
  return [x+(43.7+lift+pinch)*Math.cos(a),y,z+(49.5+lift+pinch)*Math.sin(a)];
 }
 function band(name,kind,finish,section){
  const vertices=[],triangles=[],count=112;
  for(let j=0;j<section.length;j++)for(let i=0;i<count;i++){
   vertices.push(point(tau*i/count,section[j]));
   const k=(i+1)%count,u=j*count,v=(j+1)%section.length*count;
   triangles.push([u+i,v+i,v+k],[u+i,v+k,u+k]);
  }
  model.push({name:'Right turned cuff '+name,layer:'jacket',kind,finish,vertices,triangles});
 }
 band('roll','cloth','twill',profile);
 for(const run of [8.7,13.3,32.5]){
  const height=run<10?11:10.6;
  const section=Array.from({length:8},(_,i)=>[run+.68*Math.sin(tau*i/8),height+.64*Math.cos(tau*i/8)]);
  band('welt '+run,'thread','piping',section);
 }
}
