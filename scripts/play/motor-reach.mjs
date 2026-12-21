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
