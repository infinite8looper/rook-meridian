import {loadStanding} from './van-esch-standing-audit.mjs';
import {game} from '../game-vm.mjs';import {readFileSync,writeFileSync} from 'node:fs';
const run=game();const cast=run('motorCast'),study=loadStanding(process.argv[2])
const data={van:Object.fromEntries(Object.entries(study.joints).map(([k,v])=>[k,(v.rest??v.xyz).map(x=>x/1000)]))}
for(const role of ['rook','kade']){
 const {meta,bones}=cast.install(role,readFileSync(process.argv[3]+'/'+role+'-'+cast.revisions[role]+'.bin'))
 data[role]=meta.joints;data[role].bones=bones;
}
writeFileSync(process.argv[4],JSON.stringify(data));
