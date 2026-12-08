import fs from 'node:fs';
import {audioPreviews} from './previews/parts.mjs';
import path from 'node:path';
import {scenes,previewFilename} from './previews/scenes.mjs';

const base='https://infinite8looper.github.io/rook-meridian/';
const files=new Set([...Object.keys(scenes).map(name=>'previews/'+previewFilename(name)),'previews/frostline-gate.webp','previews/jump-tunnel.webp','assets/previews/frostline-crossing.mp4',...audioPreviews.map(name=>'assets/audio/previews/'+name+'.mp3')]);
const stamp=process.argv.includes('--stamp');
const receipts=stamp?JSON.parse(fs.readFileSync('dist/previews/captures.json','utf8')):null;
const ignore=new Set(['.git','node_modules','dist']);
function docs(dir){
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const name=path.join(dir,entry.name);
  if(entry.name.startsWith('.')||ignore.has(entry.name))return [];
  if(entry.isDirectory())return docs(name);
  return /\.(md|html)$/i.test(name)&&name!=='index.html'?[name]:[];
 });
}
let count=0;
for(const file of docs('.')){
 const original=fs.readFileSync(file,'utf8');
 // Raw art references and voice auditions have their own production notes. Every
 // embedded game screenshot and every link to preview media must have a live recipe.
 const updated=original.replace(/(!?\[[^\]\n]*\]\(|\b(?:src|poster|href)=["'])([^\s)"'<>]+)(?=[)"'])/gi,(match,op,url)=>{
  const resource=url.split(/[?#]/)[0];
  const playerMedia=url.startsWith(base)?resource.slice(base.length):null;
  if(playerMedia==='previews/captures.json'&&(op.startsWith('[')||/^href=/i.test(op)))return match;
  // Research notes can link to the implementation of a capture recipe.
  const local=path.resolve(path.dirname(file),resource);
  if((op.startsWith('[')||/^href=/i.test(op))&&local.startsWith(path.resolve('scripts/previews')+path.sep)&&/\.m?js$/i.test(local)&&fs.existsSync(local))return match;
  const registered=playerMedia&&files.has(playerMedia);
  const preview=/(?:^|\/)(?:screenshots|previews)\//i.test(resource);
  const embed=(op.startsWith('!')||/^(?:src|poster)=/i.test(op))&&/\.(?:png|webp|jpe?g|avif|gif|webm|mp4)$/i.test(resource);
  if((preview||embed)&&!registered)throw Error(file+' has gameplay media without a live capture recipe: '+url);
  if(!registered)return match;
  count++;
  if(!stamp)return match;
  const digest=receipts.files[playerMedia];
  if(!/^[0-9a-f]{64}$/.test(digest||''))throw Error('Capture missing from this build: '+url);
  return op+base+playerMedia+'?capture='+digest.slice(0,16);
 });
 if(stamp&&original!==updated)fs.writeFileSync(file,updated);
}
console.log(count+' documentation media links have registered in-game captures');
