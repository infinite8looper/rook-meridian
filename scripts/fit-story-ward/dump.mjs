// The runtime's own face, press and weight fields for Rook-17 and Kade-19.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {gunzipSync} from 'node:zlib';
import {game} from '../game-vm.mjs';
const out=process.argv[2]+'/dump';process.chdir(new URL('../../',import.meta.url).pathname);const run=game(),cast=run('motorCast');mkdirSync(out,{recursive:true});
for(const role of ['rook','kade']){const d=cast.install(role,new Uint8Array(readFileSync('assets/cast/'+role+'-'+cast.revisions[role]+'.bin')));
 const w=(n,a,t)=>writeFileSync(out+'/'+role+'-'+n+'.bin',Buffer.from(t.from(a).buffer));
 for(const n of ['xyz','weight','mouth','blink','tongue','expression'])w(n,d[n],Float32Array);for(const n of ['first','second','finish'])w(n,d[n],Uint8Array);
 w('rest',d.support.rest,Float32Array);w('end',d.press.end,Float32Array);console.log(role,d.xyz.length/3,JSON.stringify(d.orbits),JSON.stringify(d.support.pitch),d.support.roll)}
const p=run('hearthSeated').install(gunzipSync(readFileSync('assets/cast/handover-1.bin')),b=>new TextDecoder().decode(b));
