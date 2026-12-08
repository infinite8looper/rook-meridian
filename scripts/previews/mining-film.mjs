// Read the moving machinery through its normal draw visitor after the live clock advances.
export async function miningFilm(evaluate,slot,hz){
 const sample=`(()=>{
  const port=dockedWalkerRig();if(port?.ironRig!==${slot}||lastPortTab!=='skidWindow')throw Error('Ironmere process deck is not open');
  const axes=[],lights=[];
  visitIronmereProcess(port,{mesh:(key,build,pos,scale,b)=>{if(key.startsWith('Pale Harbor separator'))axes.push(b[0])},glow:pos=>lights.push(pos)},V.basis(port.yaw),miningClock(port));
  return {time:miningClock(port),axes,lights:lights.length};
 })()`;
 const start=await evaluate(sample);let peak=0,quiet=false;
 return {frame:async i=>{
  if(i%6===0){const s=await evaluate(sample);peak=Math.max(peak,s.lights);quiet||=s.lights===0}
 },finish:async()=>{
  const end=await evaluate(sample);
  if(end.time-start.time<5.8||end.axes.length!==2||JSON.stringify(start.axes)===JSON.stringify(end.axes)||!peak||!quiet)
   throw Error('Live extraction missed drum movement or the opening and closing relief valves');
  return 'two rotating separators, periodic vapour bleed, '+(end.time-start.time).toFixed(2)+' s at '+hz+' fps';
 }};
}
