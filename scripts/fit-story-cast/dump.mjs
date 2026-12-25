// Face, press and weight fields the runtime gives each fitted source body.
// usage: node dump.mjs WORKDIR
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {game} from '../game-vm.mjs';
const out=process.argv[2]+'/dump';process.chdir(new URL('../../',import.meta.url).pathname);const run=game(),cast=run('motorCast');mkdirSync(out,{recursive:true});
for(const role of ['rook','kade','nell','senet']){const d=cast.install(role,new Uint8Array(readFileSync(cast.path(role))));
 const w=(n,a,t)=>writeFileSync(out+'/'+role+'-'+n+'.bin',Buffer.from(t.from(a).buffer));
 for(const n of ['xyz','weight','mouth','blink','tongue','expression'])w(n,d[n]||[],Float32Array);for(const n of ['first','second','finish'])w(n,d[n],Uint8Array);
 w('rest',d.support?.rest||d.xyz,Float32Array);console.log(role,d.xyz.length/3,!!d.expression,JSON.stringify(d.orbits||0).slice(0,120))}
