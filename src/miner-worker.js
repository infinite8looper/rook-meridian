'use strict';
// Use the exact procedural builders used by the notebook and flight.
// Only the field's product and paint are needed from the live site data.
const ashenwaldMachine=new Map();
importScripts('drift31-extractors.js','drift29-extractors.js','greyhaven-extractors.js',
 'ironmere-extractors.js','landmarks.js');
self.onmessage=({data:{id,stacked,assay}})=>{
 if(assay)ashenwaldMachine.set(id,assay);
 const built=Landmarks.walkerMiner(id,stacked),geometry={},transfer=[];
 // Keep double precision for contact and sightline queries.
 for(const key of ['p','n','c','e']){
  geometry[key]=new Float64Array(built[key]);
  transfer.push(geometry[key].buffer);
 }
 self.postMessage({id,stacked,geometry},transfer);
};
