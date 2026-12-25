import {fieldCoat} from './van-esch-shirt.mjs';
import {surveyPanels,tailoring,cuffBands} from './van-esch-shirt-panels.mjs';
import {neckwear} from './van-esch-shirt-collar.mjs';

export function vanCoat(skin){
 const shell=fieldCoat(skin),parts=[shell],g=tailoring(parts,shell);
 surveyPanels(g);
 cuffBands(g,shell);
 neckwear(g,skin);
 // Turn the dark underside of the open garment back towards the wearer.
 // Leave the inside visible looking up the sleeve and behind the foulard.
 for(const m of parts.slice())if(m===shell||m.name==='Crossed paisley'||m.name==='Turned collar'){
  parts.push({name:m.name+' lining',kind:'lining',layer:'coat',vertices:m.vertices,
   triangles:m.triangles.map(([a,b,c])=>[b,a,c])});
 }
 for(const m of parts){
  for(const p of m.vertices)for(let i=0;i<3;i++){
   if(!Number.isFinite(p[i]))throw Error('Invalid point in '+m.name);
   p[i]=+p[i].toFixed(4);
  }
 }
 return parts;
}
