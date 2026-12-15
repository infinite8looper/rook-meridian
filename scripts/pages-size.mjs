// Measure the directory actually handed to upload-pages-artifact, including
// generated media. Logical bytes are independent of compression and APFS clones.
import {appendFile,readdir,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const budget=1_000_000_000; // Conservative decimal interpretation of the 1 GB Pages limit.
function category(file){
 if(/^(previews|assets\/(audio\/)?previews)\//.test(file))
  return file.endsWith('.mp4')?'Preview videos':'Other previews';
 if(file.startsWith('assets/voices/'))return 'Voices';
 if(file.startsWith('assets/art/'))return 'Art';
 return 'Other game files';
}
export async function measureSite(root){
 const groups=new Map();
 let largest=null,total=0,files=0;
 async function walk(dir){
  for(const item of await readdir(join(root,dir),{withFileTypes:true})){
   const file=dir?dir+'/'+item.name:item.name;
   if(item.isDirectory()){await walk(file);continue}
   if(!item.isFile())throw Error('Unexpected file type in Pages output at '+file);
   const {size}=await stat(join(root,file)),key=category(file);
   groups.set(key,(groups.get(key)||0)+size);
   if(!largest||size>largest.size)largest={file,size};
   total+=size;files++;
  }
 }
 await walk('');
 return {files,total,largest,groups,remaining:budget-total};
}
export function formatSize({total,groups,largest,remaining,files}){
 const mb=n=>(n/1e6).toFixed(2)+' MB';
 const videos=groups.get('Preview videos')||0,previews=videos+(groups.get('Other previews')||0);
 const headroom=left=>mb(Math.abs(left))+(left<0?' over':' left in')+' the 1 GB publishing budget.';
 return ['## GitHub Pages footprint','',
  '**'+mb(total)+'** for '+files+' files. '+headroom(remaining),
  '','Category | Size','---|---:',
  ...[...groups].sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' | '+mb(v)),
  '',
  ...(previews?['Excluding all documentation media, these files use **'+mb(total-previews)+'**.']:
    ['No documentation captures found. This total excludes the generated screenshots, audio samples and videos.']),
  ...(videos?['Hosting only the preview videos separately would leave **'+mb(total-videos)+'** on Pages, with '+headroom(remaining+videos)]:[]),
  '',...(largest?['Largest file is `'+largest.file+'` at '+mb(largest.size)+'.','']:[])].join('\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const summary=await measureSite(process.argv[2]||'dist');
 const report=formatSize(summary);
 console.log(report);
 if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,report+'\n');
 if(summary.remaining<=budget*.1)
  console.warn('::warning::Published files use at least 90% of the 1 GB Pages budget. Check the size report before adding media.');
}
