// Setup can include a full flight, geometry uploads and two complete draws.
// On hosted software WebGL it can cost more than a single video frame.
export function captureDeadline(scene,take,stage){
 // These live 3D shots can finish submitting before the software GPU
 // has drawn the pilots or the loaded ship in the receiving lock.
 const deck=scene?.kind==='cedarAudience'&&scene.cue==='cedarRestraint';
 if((scene?.recruit||deck)&&stage==='still readback')return 300000;
 return take||scene?.nativePixels||scene?.motion||stage?.startsWith('prepare ')?300000:90000;
}

export class CaptureCommandTimeout extends Error{
 constructor(scene,method){super('Timeout '+scene+' '+method)}
}

// A timed-out renderer can block other tabs on the same software GPU. Give a
// still one clean browser process and run all its original checks again.
export async function captureStill(take,restart){
 try{return await take()}
 catch(error){
  if(!restart||!(error instanceof CaptureCommandTimeout))throw error;
  console.warn(error.message+'; retrying the still in a fresh browser');
  await restart();
  return take();
 }
}
