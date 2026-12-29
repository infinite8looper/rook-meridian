// Setup can include a full flight, geometry uploads and two complete draws.
// On hosted software WebGL it can cost more than a single video frame.
export function captureDeadline(scene,take,stage,prepareMs=0){
 // These live 3D shots can finish submitting before the software GPU
 // has drawn the pilots or the loaded ship in the receiving lock.
 const deck=scene?.kind==='cedarAudience'&&scene.cue==='cedarRestraint';
 // Submission is asynchronous. Slow software draws can still be in
 // flight when preparePreview returns (224 s on the canyon workbench).
 // Budget the same five minutes for their readback, including a retry.
 const canyon=scene?.kind==='goldenGround'&&scene.room==='canyon';
 if(stage==='still readback'&&(scene?.recruit||deck||canyon||prepareMs>=60000))return 300000;
 // The Golden Anchor landing shelf took 287 s to prepare in run 51707066209.
 if(stage?.startsWith('prepare '))return 600000;
 // Software WebGL on Pages exceeded 90 s on a single booth draw.
 // The same live cast now fills the entrance, aisle and counter.
 if(scene?.caseRoom||scene?.hearthBar)return 300000;
 return take||scene?.nativePixels||scene?.motion?300000:90000;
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
