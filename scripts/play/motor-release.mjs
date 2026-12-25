// Lift the hand from the stationary enamel plate. The loaded index pad
// remains the IK target, so unloading cannot teleport the wrist.
export function releaseKey(actor,arm,t){
 if(t<=2.65)return;
 const ramp=(a,b)=>{
  const s=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return s**3*(10+s*(-15+6*s));
 };
 const lift=ramp(2.65,3.0),back=ramp(2.708,3.13),open=ramp(2.68,3.025);
 actor.pad[0]-=.036*back;
 actor.pad[1]+=.066*lift;
 actor.pad[2]+=.055*back;
 arm.pitch+=.216*open;
 arm.roll+=.095*open;
 arm.aim+=.12*back;
 arm.swivel+=.01*lift;
}
