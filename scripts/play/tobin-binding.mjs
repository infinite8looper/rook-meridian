import {seam} from './senet-stitch.mjs';

// Close the ends of the seven-sided thread or lace. Closed loops
// already share their first and last rings after frame transport.
export function tobinCord(name,kind,layer,n,fn,r){
 const part=seam(name,kind,layer,n,fn,r);
 const width=7,start=part.vertices.length-width;
 if(start===n*width)for(let i=1;i<width-1;i++){
  part.triangles.push([0,i+1,i],[start,start+i,start+i+1]);
 }
 return part;
}
