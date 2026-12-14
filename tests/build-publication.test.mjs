import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {access,mkdtemp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';

const build=fileURLToPath(new URL('../scripts/build.mjs',import.meta.url));
async function game(t){
 const root=await mkdtemp(path.join(tmpdir(),'rook-game-publication-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 async function put(file,data){
  const dest=path.join(root,file);await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,data);
 }
 await put('scripts/check.mjs','');
 await put('scripts/voice-review.cjs',`
  const fs=require('node:fs'),path=require('node:path'),output=process.argv[3];
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,'voice page');`);
 await put('index.html','<script src="src/game.js" defer></script>');
 for(const [file,data] of [['LICENSE','license'],['src/game.js','const pilot=true;'],['src/earlier-entry.js','// cached page'],
  ['assets/font.woff','font'],['assets/previews/source.mp4','exclude movie'],['assets/audio/previews/source.mp3','exclude sound']])await put(file,data);
 const scratch=path.join(root,'scratch');
 await mkdir(scratch);
 const run=(...args)=>promisify(execFile)(process.execPath,[build,...args],{
  cwd:root,env:{...process.env,TMPDIR:scratch,TEMP:scratch,TMP:scratch}
 });
 const read=file=>readFile(path.join(root,file),'utf8');
 const absent=file=>assert.rejects(access(path.join(root,file)),{code:'ENOENT'});
 return {put,run,read,absent,scratch};
}

test('verification discards only its own build on success or failure',async t=>{
 const {put,run,read,absent,scratch}=await game(t);
 await put('dist/index.html','published');
 await put('scratch/rook-game-build-older/notes','keep');
 const {stdout}=await run('--verify');
 assert.match(stdout,/Temporary build verified and removed/);
 assert.deepEqual(await readdir(scratch),['rook-game-build-older']);
 await assert.rejects(run('--verify','--output','capture'),/either --verify or --output/);
 await absent('capture');
 await put('scripts/voice-review.cjs','throw Error("fixture verification failed")');
 await assert.rejects(run('--verify'),/fixture verification failed/);
 assert.deepEqual(await readdir(scratch),['rook-game-build-older']);
 assert.equal(await read('scratch/rook-game-build-older/notes'),'keep');
 assert.equal(await read('dist/index.html'),'published');
 await absent('dist/src');
});

test('ordinary build refreshes only its managed game, keeping the local review and notes',async t=>{
 const {put,run,read,absent}=await game(t);
 const retained=['dist/review/senet-door/index.html','dist/review/senet-door/study.png','dist/docs/notes.md','dist/private-note.txt'];
 const retired=['dist/src/retired.js','dist/assets/art/retired.webp','dist/assets/previews/old.mp4',
  'dist/assets/audio/previews/old.mp3','dist/previews/captures.json','dist/previews/retired.webp'];
 for(const file of [...retained,...retired,'dist/docs/voice-review.html'])await put(file,'old '+file);
 await run();
 for(const file of retained)assert.equal(await read(file),'old '+file);
 for(const file of [...retired,'dist/previews','dist/assets/previews','dist/assets/audio/previews'])await absent(file);
 assert.equal(await read('dist/docs/voice-review.html'),'voice page');
 assert.equal(await read('dist/src/earlier-entry.js'),'// cached page');
 assert.equal(await read('dist/LICENSE'),'license');assert.equal(await read('dist/.nojekyll'),'');
 const bundle=await read('dist/src/rook-meridian.js');
 assert.match(bundle,/const pilot=true/);assert.match(await read('dist/index.html'),/src\/rook-meridian\.js\?v=[0-9a-f]{16}/);

 await put('src/game.js','const replacement=true;');
 await put('scripts/voice-review.cjs','throw Error("fixture voice page failed")');
 await assert.rejects(run(),/fixture voice page failed/);
 assert.equal(await read('dist/src/rook-meridian.js'),bundle);
 for(const file of retained)assert.equal(await read(file),'old '+file);
});

test('explicit capture build accepts an empty destination and refuses one already in use',async t=>{
 const {put,run,read,absent}=await game(t);
 await put('dist/review/original.txt','review');
 await run('--output','capture');
 assert.equal(await read('capture/assets/font.woff'),'font');
 await put('capture/assets/font.woff','edited');
 assert.equal(await read('assets/font.woff'),'font');
 assert.match(await read('capture/src/rook-meridian.js'),/const pilot=true/);
 await absent('capture/previews');await absent('capture/assets/previews');await absent('capture/assets/audio/previews');
 await put('capture/marker','keep');
 await assert.rejects(run('--output','capture'),/Capture build directory must be empty/);
 assert.equal(await read('capture/marker'),'keep');
 assert.equal(await read('dist/review/original.txt'),'review');await absent('dist/index.html');
});
