// Compare the deployed game and every media file with the capture receipt.
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

const [revision]=process.argv.slice(2);
if(!/^[a-f0-9]{40}$/.test(revision||''))throw Error('Usage: node scripts/verify-pages.mjs <40-character deployed source commit>');
const base=new URL('https://infinite8looper.github.io/rook-meridian/');
async function fetchFile(path,consume){
 for(let attempt=0;attempt<3;attempt++){
  const url=new URL(path,base);
  if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))throw Error('Unexpected receipt path '+path);
  url.searchParams.set('verify',revision);url.searchParams.set('attempt',String(attempt));
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(90000)});
   if(!response.ok)throw Error('HTTP '+response.status+' for '+path);
   return await consume(response);
  }catch(error){
   if(attempt===2)throw error;
   await delay(500*(attempt+1));
  }
 }
}
const receipt=await fetchFile('previews/captures.json',r=>r.json());
if(receipt.revision!==revision)throw Error('Pages serves '+receipt.revision+'; expected '+revision);
const files=Object.entries(receipt.files);
if(!files.length)throw Error('The public capture receipt is empty');
files.push(['src/rook-meridian.js',receipt.bundleSha256]);
const pending=files.values();
async function verify(){
 for(const [path,expected] of pending){
  if(!/^[a-f0-9]{64}$/.test(expected))throw Error('Invalid receipt hash for '+path);
  await fetchFile(path,async response=>{
   const hash=createHash('sha256');
   for await(const bytes of response.body)hash.update(bytes);
   if(hash.digest('hex')!==expected)throw Error('SHA-256 mismatch for '+path);
  });
 }
}
await Promise.all(Array.from({length:4},verify));
console.log(revision+' · game bundle and '+(files.length-1)+' live media files match the public receipt');
