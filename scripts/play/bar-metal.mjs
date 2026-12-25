// Parameterise the rolled steel shell around the actual cup centre.
// The stain and scuff field follows the metal. Only the reflected
// windows, lamps and hand depend on this take.
const {sin,cos,exp,PI,floor}=Math;
const atlas='art/hearth-brushed-mug.webp';
function noise(x,y){
 const sample=(u,v)=>{
  let h=Math.imul(u,371971)+Math.imul(v,987517);
  h=Math.imul(h^h>>>15,0x7feb352d);
  return ((h^h>>>16)>>>0)/4294967296;
 };
 const u=floor(x),v=floor(y),s=x-u,t=y-v;
 return (1-t)*((1-s)*sample(u,v)+s*sample(u+1,v))+t*((1-s)*sample(u,v+1)+s*sample(u+1,v+1));
}
export function finishMug(faces,bar,cup,origin,cache,camera){
 const d=faces.find(q=>q.obj?.m===bar);
 if(!d)throw Error('Missing Hearth bar draw');
 const {p,n,c,e}=bar;
 const shell={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:atlas,closedSolids:true};
 const remaining={...bar,p:p.slice(),c:c.slice()};
 const at=i=>[p[i]+origin[0]-cup.x,p[i+1]+origin[1]-.78,p[i+2]+origin[2]-cup.z];
 for(let i=0;i<p.length;i+=9){
  const [x,y,z]=at(i);
  if(Math.abs(x)>.14||Math.abs(z)>.14||y<-.0001||y>.132)continue;
  const tri=[at(i),at(i+3),at(i+6)];
  if(!tri.every(([x,y,z])=>Math.hypot(x,z)<.118&&y>=-.0001&&y<.132))continue;
  const barrel=tri.every(([x,y,z])=>Math.hypot(x,z)<.0603&&Math.hypot(x,z)>.043)
   &&(x*n[i]+z*n[i+2]>0||y>.126)&&e[i/3]!==-9;
  if(!barrel){
   for(let k=0;k<9;k++)remaining.c[i+k]*=e[i/3]===-9?.54:.69;
   continue;
  }
  for(const [j,[x,y,z]] of tri.entries()){
   const k=i+3*j;
   for(let a=k;a<k+3;a++){
    shell.p.push(p[a]);shell.n.push(n[a]);shell.c.push(c[a]);remaining.p[a]=0;
   }
   shell.e.push(0);
   const u=.5+Math.atan2(z,-x)/(2*PI);
   shell.uv.push(u,Math.max(0,Math.min(1,y/.132)));
  }
 }
 if(!shell.p.length)throw Error('No rolled shell in the bar mesh');
 d.obj={...d.obj,m:remaining};
 faces.push({...d,obj:{...d.obj,m:shell},mode:30,deckLight:null});
 const w=444,h=166,pixels=new Uint8ClampedArray(w*h*4);
 const eye=Math.atan2(camera.eye[2]-cup.z,cup.x-camera.eye[0]);
 for(let i=0;i<w;i++)for(let j=0;j<h;j++){
  const a=(i+.5)*2*PI/w-PI,y=(j+.5)*132/h,t=2*a-eye;
  const bell=(x,scale)=>exp(-((x/scale)**2));
  const band=bell(y-110,.72)*.48+bell(y-6,1.9)*.38;
  const rim=bell(y-129,1.04),lip=bell(y-126,2.1);
  const ox=.42*noise(i*.11,j*.094)+.29*noise(i*.21,j*.19)+.29*noise(i*.48,j*.55);
  const pits=Math.min(.7,Math.max(0,(ox-.58)*2.65));
  const n=.9+.07*noise(i*.04,j*.83)+.25*(noise(i,j)-.35);
  const sun=bell(t-1.68,.40)+.42*bell(t-.48,.11);
  const window=bell(t-.19,.35)+.49*bell(t+1.66,.28);
  const hand=bell(a-1.2,.61)*bell(y-69,60);
  const fall=(.59+.41*bell(y-68,58))*(.6+.4*Math.max(0,cos(a)));
  const base=(1-pits)*fall*(1-.68*hand)*n;
  const reflect=(rim*1.3+lip*.28+band*.62)*(1+.52*window+sun);
  const k=4*(j*w+i);
  pixels[k]=base*(57+sun*54+window*17)+30*band+reflect*92;
  pixels[k+1]=base*(44+sun*28+window*23)+17*band+reflect*89;
  pixels[k+2]=base*(37+sun*8+window*35)+6*band+reflect*93;
  pixels[k+3]=255;
 }
 cache.set(atlas,[{w,h,pixels}]);
 return d;
}
