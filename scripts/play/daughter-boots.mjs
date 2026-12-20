import {bootDetails,bootCentre} from './daughter-boot-details.mjs';
import {patternRow} from './cast-pattern.mjs';
import {bell,ramp} from './daughter-knit.mjs';

// Measured from the two opposite boot outlines, easing the toe outwards
// along the splayed 04 feet. Height, half width, rear, front, corner.
const upper=[
 [23,49,-90,190,2.82],[31,49.5,-90,190,2.77],[47,49,-89,184,2.62],
 [62,47,-88,174,2.55],[74,46,-86,142,2.55],[82,45,-86,119,2.55],
 [95,44,-85,93,2.49],[112,43,-84,71,2.36],[128,43,-84,55,2.31],
 [150,42,-84,37,2.23],[173,41,-83,34,2.25],[188,43,-85,36,2.29],
 [199,41,-83,34,2.27]
];
const n=144,tau=2*Math.PI;
export {bootCentre};
const signed=(x,p)=>Math.sign(x)*Math.abs(x)**p;
function outline(y,a,extra=0){
 const [width,back,front,power]=patternRow(upper,y);
 const v=signed(Math.cos(a),2/power);
 const z=.5*(back+front)+v*(.5*(front-back)+extra);
 const mid=bootCentre(z)-ramp((y-62)/75)*.081*(z+19);
 const taper=1-.108*bell((v+.18)/.45)*ramp((136-y)/66)-.055*bell((v+.81)/.35);
 const x=mid+(extra+width*taper)*signed(Math.sin(a),2/power);
 return [x,z];
}
export const treadRise=z=>13*ramp((z-130)/60)+10*ramp((z+27)/9)*ramp((44-z)/35);
export function grooves(x,z){
 const t=z+.23*Math.abs(x-bootCentre(z));
 const notch=4.2*ramp((Math.cos(.276*t)-.31)/.43);
 const channels=3.1*ramp((Math.cos(.266*(x+.08*z))-.44)/.43);
 return Math.max(notch,channels);
}
function boot(s){
 const vertices=[],triangles=[];
 const row=fn=>{
  for(let i=0;i<n;i++){
   const [x,y,z]=fn(tau*i/n);
   const k=vertices.push([s*x,y,z])-1;
   if(k<n)continue;
   const j=i+1===n?k+1-n:k+1;
   triangles.push([k-n,j-n,j],[k-n,j,k]);
  }
 };
 // Tread bars continue across the underside, with an open instep
 // and a rising toe. Every tread vertex is on or above the ground.
 for(let k=1;k<=48;k++)row(a=>{
  const [X,Z]=outline(23,a,4),t=k/48,x=142+t*(X-142),z=49+t*(Z-49);
  return [x,treadRise(z)+grooves(x,z),z];
 });

 for(const [y,offset] of [[6,4.5],[11,4.2],[14,4.6],[16,3.7],[18,4.3],[20.5,4.3],[22,2.5],[23,0]]){
  row(a=>{
   const [x,z]=outline(23,a,offset);
   return [x,y+treadRise(z)*(1-y/23)+grooves(x,z)*(1-y/23)**2,z];
  });
 }
 const start=triangles.length;
 for(let i=0;i<n;i++)triangles.push([-1,(i+1)%n,i]);
 const soleFaces=triangles.length;
 for(let y=25;y<=199;y+=2)row(a=>{
  const [x,z]=outline(y,a);
  const seam=bell((z-124-4*Math.cos(a*3))/5)*bell((y-63)/32);
  const ripple=1.8*bell((y-113)/26)*Math.sin(.16*y+Math.sin(5*a));
  const piping=1.6*bell((y-185)/5);
  // Raise the heel counter and the edge of the toe wrap. Keep
  // the first rows flush where the leather meets the welt.
  const counter=(1-ramp((z+18+.012*(y-33)**2)/7))*ramp((y-25)/7);
  const cap=ramp((z-125+.011*(y-72)**2)/7)*ramp((y-25)/7);
  const amount=ripple-seam+piping+1.9*counter+1.2*cap;
  return [x+amount*Math.sin(a),y,z+amount*Math.cos(a)];
 });
 const centre=vertices.push([s*142,grooves(142,49),49])-1;
 for(let i=start;i<soleFaces;i++)triangles[i][0]=centre;
 if(s<0)for(const tri of triangles)tri.reverse();
 return {name:(s>0?'Right':'Left')+' boot',kind:'leather',layer:'boot',vertices,triangles,soleFaces,side:s};
}
export function daughterBoots(){
 const shells=[boot(1),boot(-1)];
 return [...shells,...shells.flatMap(bootDetails)];
}
