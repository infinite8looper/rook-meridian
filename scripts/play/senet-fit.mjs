// Correct the lateral span seen in the registered front and back views.
// The discrepancy is largest at the deltoids and tapers to zero by the
// hands. Apply to all surfaces together to keep the measured clearance.
export function senetSpan([x,y,z]){
 const smooth=v=>{const t=Math.min(1,Math.max(0,v));return t*t*(3-2*t)};
 const u=Math.abs(x);
 const reach=smooth((u-141)/74);
 const pull=(8.7+5.3*smooth((y-1180)/182))*smooth((y-823)/124)*smooth((1415-y)/67);
 return [x-Math.sign(x)*pull*reach,y,z];
}
