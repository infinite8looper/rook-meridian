import {writeFileSync} from 'node:fs';
import {loadStanding} from '../van-esch-standing-audit.mjs';
const [path,target]=process.argv.slice(2);
const study=loadStanding(path);
const doc={
 page:study.page,
 eyes:study.model[0].eyes,
 joints:Object.fromEntries(Object.entries(study.joints).map(([k,v])=>[k,v.rest??v.xyz]))
};
writeFileSync(target,JSON.stringify(doc,null,1)+'\n');
