// Restore missing pin boards after a restart. Use the original folders so
// existing notes stay beside their exports. Never regenerate or relocate them.
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {serveLayers} from './serve-layers.mjs';
import {roster} from './cast-desk.mjs';

export function directory({id,stage,revision}){
 if(id==='rook'&&revision===17)return 'rook-layers-13';
 const group=stage==='Portrait'?'portrait':['kade','marr'].includes(id)?'neutral':'standing';
 return [id,group,String(revision).padStart(2,'0')].join('-');
}

export async function restore(root,row,{check=false}={}){
 const {port,study}=row;
 if(!check){
  try{
   const r=await fetch('http://127.0.0.1:'+port+'/notes',{redirect:'error',signal:AbortSignal.timeout(2500)});
   if(!r.ok||(await r.json()).study!==study)throw Error('port in use by another study');
   return 'online';
  }catch(e){
   if(e.cause?.code!=='ECONNREFUSED')throw e;
  }
 }
 const site=serveLayers(join(root,directory(row)));
 if(site.study!==study)throw Error('archive does not match the registered revision');
 if(check)return 'verified';
 site.server.listen(port,'127.0.0.1');
 await once(site.server,'listening');
 return 'started';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(!process.argv[2])throw Error('Specify the Reviews directory, optionally followed by --check');
 for(const row of roster()){
  try{console.log(row.name,await restore(resolve(process.argv[2]),row,{check:process.argv[3]==='--check'}));}
  catch(e){console.error(row.name,e.message);process.exitCode=1;}
 }
}
