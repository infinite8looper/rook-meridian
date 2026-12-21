// Travel along the supported slide. A degree-ten Bezier curve with
// three identical controls at each end begins and ends at rest, with
// zero acceleration. See the fitted motion study in MOTOR-KEYFRAMES.
const controls=[0,0,0,.102039037651,.327290899401,.892575077998,.485593200354,.918625549680,1,1,1];
export function slideTravel(u){
 if(u<=0)return 0;
 if(u>=1)return 1;
 const a=controls.slice();
 for(let i=a.length-1;i>0;i--)
  for(let j=0;j<i;j++)a[j]+=(a[j+1]-a[j])*u;
 return a[0];
}

// The elevated clavicle and the elbow swivel pass through the reach
// together. Begin unloading before the painted pose, instead of stopping
// on the mark and unwinding the whole correction in the last 27 frames.
export function reachLift(u,key){
 if(u<=0||u>=1)return 0;
 return (u/key)**4.2*((1-u)/(1-key))**3;
}

// Kade turns through the reach while the base of her skull translates
// over the collar. Two quintics share velocity and acceleration there.
// The three coincident outer controls start and finish at rest.
export function headTravel(start,mid,end,t,key,stop,rotation){
 const begin=1.59;
 if(t<=begin)return start;
 if(t>=stop)return end;
 if(t===key)return mid;
 const l=key-begin,r=stop-key;
 const speed=1.6*(end-start)/(l+r);
 const change=((end-mid)/r-(mid-start)/l)/(l+r);
 let accel=2*(rotation?2.7:3.5)*change;
 // Keep the first free control from tipping her chin down again
 // just as she starts to look up. Carry the same curvature forward.
 if(rotation&&mid>start&&end>mid)
  accel=Math.max(accel,20*(start-mid+.4*l*speed)/(l*l));
 // Evaluate either half from its resting end toward the guide.
 const early=t<key,d=early?l:-r,u=1+(t-key)/d;
 const rest=early?start:end;
 const near=mid-.2*d*speed,far=2*near-mid+accel*d*d/20;
 return rest+u**3*(10*(1-u)**2*(far-rest)+5*u*(1-u)*(near-rest)+u*u*(mid-rest));
}

// While following the key, let the head lean out over the hand and
// recover as the chest catches up. The two inner control points are
// room-space offsets in metres. Three zero controls at either end of
// this seventh-degree curve keep velocity and acceleration continuous.
export function headLean(seconds){
 const frame=60*seconds;
 const u=Math.max(0,Math.min(1,(frame-68)/91)),v=1-u;
 const g=35*(u*v)**3;
 // As the neck flexes, counter-rotate around the skull base to
 // keep her face aimed at the moving key. Ease in after frame 96.
 const t=Math.max(0,Math.min(1,(frame-96)/63)),w=(4*t*(1-t))**3;
 return {
  offset:[g*(.037882*v+.027438*u),g*(.008507*v-.016047*u),g*(.011576*v-.040039*u)],
  angles:[-.029786*w,.001963*w,.000876*w]
 };
}

// Loaded slide. Frame, offset in frames, rate change, acceleration.
// fit-motor-effort.py solves these against the original sweep. Interpolate
// the offset rather than each joint so the planted hand stays on the key.
const timing=[
 [63.6,0.0,0.0,0.0],
 [78.0,0.110368014,-0.012174026,-0.00947879],
 [91.0,-1.192862432,-0.183576737,-0.005318671],
 [104.0,-2.344878962,0.114183697,0.037430224],
 [115.2,-0.0,0.170338936,-0.027173222],
 [124.0,0.488432289,-0.031711289,-0.011402556],
 [132.0,0.0,-0.082974598,-0.00529652],
 [141.0,-0.956789041,-0.115162281,0.006287856],
 [151.0,-0.906427348,0.167485869,0.021497172],
 [159.0,0.0,0.0,0.0]
];

export function effortClock(seconds){
 const frame=seconds*60;
 if(frame<=timing[0][0]||frame>=timing.at(-1)[0])return seconds;
 const i=timing.findIndex(row=>row[0]>=frame);
 const [start,a,v,w]=timing[i-1],[stop,b,r,s]=timing[i];
 const d=stop-start,t=(frame-start)/d,u=1-t;
 // Position and the first two derivatives determine a quintic segment.
 const p=a+v*d/5,q=b-r*d/5;
 const offset=u**5*a+5*t*u**4*p+10*t*t*u**3*(2*p-a+w*d*d/20)
  +10*t**3*u*u*(2*q-b+s*d*d/20)+5*t**4*u*q+t**5*b;
 return seconds+offset/60;
}
