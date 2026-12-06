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
