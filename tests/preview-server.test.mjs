import assert from 'node:assert/strict';
import test from 'node:test';
import {gameServer} from '../scripts/previews/static-server.mjs';
import {readFile} from 'node:fs/promises';
import {once} from 'node:events';

// A recording opened again by Continue can request bytes in the middle before
// the first response body has finished. Exercise that path with a shipped take.
test('local play and recording serve byte-accurate partial media for seeking',async t=>{
 const takes=JSON.parse(await readFile('assets/voice-takes.json','utf8'));
 const file='assets/voices/'+Object.keys(takes)[0],original=await readFile(file);
 const server=gameServer('.');
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections()}));
 const base='http://127.0.0.1:'+server.address().port+'/',url=base+file;
 const head=await fetch(url,{method:'HEAD'});
 assert.equal(head.headers.get('content-length'),String(original.length));
 assert.equal(head.headers.get('accept-ranges'),'bytes');
 for(const [range,start,end] of [['bytes=128-255',128,255],['bytes=-256',original.length-256,original.length-1],['bytes=256-',256,original.length-1]]){
  const response=await fetch(url,{headers:{Range:range}});
  assert.equal(response.status,206);
  assert.equal(response.headers.get('content-range'),'bytes '+start+'-'+end+'/'+original.length);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),original.subarray(start,end+1));
 }
 const past=await fetch(url,{headers:{Range:'bytes='+original.length+'-'}});
 assert.equal(past.status,416);assert.equal(past.headers.get('content-range'),'bytes */'+original.length);
 const index=await fetch(base,{method:'HEAD'});assert.equal(index.status,200);
 assert.equal((await fetch(base+'.git/config')).status,404);
});
