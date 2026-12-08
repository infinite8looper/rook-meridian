import {execFileSync} from 'node:child_process';

// Sample the published movie, after camera crop, hangar occlusion and encoding.
// Rectangles are surveyed in the 1280 × 800 harbor-watch recipes. The median
// excludes a briefly passing ship that could otherwise conceal frozen water.
export function verifyHarborMotion(file){
 const regions=[['open channel','90:28:1090:484'],['inner basin','56:16:772:478'],['quay floor','65:20:85:658']];
 const scores=regions.map(([label,rect])=>{
  const filter='fps=3,crop='+rect+',tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-';
  const result=execFileSync('ffmpeg',['-nostdin','-v','error','-i',file,'-an','-vf',filter,'-f','null','-'],{encoding:'utf8',timeout:30000});
  const samples=Array.from(result.matchAll(/YAVG=([\d.]+)/g),m=>Number(m[1])).sort((a,b)=>a-b);
  if(samples.length<30)throw Error('Harbor movie too short to examine '+label);
  return samples[Math.floor(samples.length/2)];
 });
 if(Math.min(scores[0],scores[1])<3||scores[2]>1.5)
  throw Error('Water or shoreline motion changed in '+file+': '+regions.map(([label],i)=>label+' '+scores[i].toFixed(2)).join(', '));
 return scores;
}
