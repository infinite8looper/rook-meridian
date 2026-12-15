'use strict';
// Use the same excavation, socket alignment and inhabited terrace builders
// as flight. Do not simplify the surface used for docking and contact.
importScripts('flight-math.js','mesh-contact.js','cobalt-docks.js','lens-bases.js','landmarks.js');
self.onmessage=({data:type})=>{
 const parts=[Landmarks.lensFragment(type),Landmarks.lensQuarter(type),Landmarks.lensFoundations(type)];
 const transfer=[];
 for(const m of parts){
  // Transfer complete geometry at the precision used in collision tests.
  for(const key of ['p','n','c','e']){
   m[key]=new Float64Array(m[key]);
   transfer.push(m[key].buffer);
  }
  if(m.canvasPanelUV)transfer.push(m.canvasPanelUV.buffer);
 }
 self.postMessage(parts,transfer);
};
