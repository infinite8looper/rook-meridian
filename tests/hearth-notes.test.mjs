import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {Script} from 'node:vm';
import {writeFittingPage} from '../scripts/play/hearth-neutral-page.mjs';
import {reviewServer} from '../scripts/play/serve-hearth-notes.mjs';

test('neutral feedback is local, tied to a fitting and safe from stale tabs',async t=>{
 const site=mkdtempSync(join(tmpdir(),'rook-fitting-test-'));
 const ids={rook:'aa',kade:'bb',bartender:'cc'};
 const manifest={ids,angles:{front:0,quarter:40},framing:{face:[1160,1160,1.549,.56]}};
 writeFileSync(join(site,'neutral.json'),JSON.stringify(manifest));
 writeFittingPage(site);
 const {server,filename}=reviewServer(site,site);
 t.after(()=>{server.close();rmSync(site,{recursive:true,force:true})});
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port;
 const read=async()=>await (await fetch(origin+'/notes')).json();
 const send=async(data,from=origin)=>fetch(origin+'/notes',{method:'PUT',
   headers:{'Content-Type':'application/json',Origin:from},body:JSON.stringify(data)});
 const html=await (await fetch(origin)).text();
 assert.match(html,/data-store="disk"/);
 assert.match(readFileSync(join(site,'neutral.html'),'utf8'),/data-store="browser"/);
 new Script(html.split('<script>')[1].split('</script>')[0]);
 const entry={id:'note-1',role:'kade',fit:'bb',angle:'quarter',crop:'face',
   x:.275,y:.625,part:'cheek',kind:'keep',text:'Keep this contour'};
 const snapshot=await read(),update={...snapshot,notes:[entry]};
 assert.equal((await send(update,'https://example.com')).status,403);
 for(const incorrect of [{fit:'cc'},{x:1.01},{y:null},{angle:'missing'},{text:'  '},{role:'other'}]){
   assert.equal((await send({...snapshot,notes:[{...entry,...incorrect}]})).status,400);
 }
 assert.equal((await send(update)).status,200);
 assert.equal((await send(snapshot)).status,409);
 const current=await read();
 assert.deepEqual(current.notes,[entry]);
 assert.deepEqual(JSON.parse(readFileSync(filename)),current);
 assert.equal((await fetch(origin+'/'+filename.split('/').pop())).status,404);
 const next={...entry,kind:'change',text:'Adjust the contour'};
 assert.equal((await send({...current,notes:[next]})).status,200);
 assert.deepEqual((await read()).notes,[next]);
 assert.equal((await send({...await read(),notes:[]})).status,200);
 assert.deepEqual((await read()).notes,[]);
});
