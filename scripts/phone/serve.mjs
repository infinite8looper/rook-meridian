/* Static server for driving the real game inside a phone browser that has no
   automation protocol (Mobile Safari in the iOS Simulator).

     node scripts/phone/serve.mjs --port 8471 [--root <dir>] [--cache]

   The shipped files are served byte for byte. Only a request for the entry
   page with ?phone-remote=1 gets one extra <script src="/__phone/agent.js">
   placed first in <head>; scripts/phone/agent.js then long-polls this server
   for expressions to evaluate. Nothing under src/ or index.html is changed.

   Channels (all under /__phone/, JSON):
     page   GET  poll?client=ID          wait for {id,expression}
            POST result                  {id,ok,value|error}
            POST log                     {client,entries:[...]}
     runner GET  runner/poll             wait for a native touch command
            POST runner/result           {id,ok,value|error}
     driver POST eval    {expression,timeout}   run in the newest page
            POST runner  {command,timeout}      run in the native runner
            GET  status                  clients, runner, log length
            GET  logs?since=N            page errors and console output
   Importing startServer() gives the same thing in-process. */
import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {extname,join,normalize,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=fileURLToPath(new URL('.',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
 '.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
 '.webp':'image/webp','.svg':'image/svg+xml','.gif':'image/gif','.ico':'image/x-icon','.mp3':'audio/mpeg','.ogg':'audio/ogg',
 '.wav':'audio/wav','.m4a':'audio/mp4','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8',
 '.wasm':'application/wasm','.bin':'application/octet-stream'};

/* One waiting consumer and a queue of jobs: the page and the native runner
   each get a channel. */
function channel(){
 const queue=[],pending=new Map();let waiter=null,serial=0,seen=0;
 return {
  pending,
  get seen(){return seen},
  take(wait=25000){
   seen=Date.now();
   if(queue.length)return Promise.resolve(queue.shift());
   return new Promise(done=>{
    const entry={done,timer:setTimeout(()=>{if(waiter===entry)waiter=null;done(null)},wait)};
    if(waiter){clearTimeout(waiter.timer);waiter.done(null)}
    waiter=entry;
   });
  },
  send(payload,timeout=15000){
   const id=++serial,job={id,...payload};
   return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);const at=queue.indexOf(job);if(at>=0)queue.splice(at,1);
     reject(Error('phone channel timeout after '+timeout+' ms'))},timeout);
    pending.set(id,{resolve,reject,timer});
    if(waiter){const entry=waiter;waiter=null;clearTimeout(entry.timer);entry.done(job)}else queue.push(job);
   });
  },
  settle(message){
   const job=pending.get(message.id);if(!job)return;
   pending.delete(message.id);clearTimeout(job.timer);
   message.ok?job.resolve(message.value):job.reject(Error(String(message.error)));
  },
  flush(reason){
   queue.length=0;
   for(const job of pending.values()){clearTimeout(job.timer);job.reject(Error(reason))}
   pending.clear();
  }
 };
}

async function body(request){
 const parts=[];for await(const part of request)parts.push(part);
 const text=Buffer.concat(parts).toString('utf8');return text?JSON.parse(text):{};
}

export async function startServer({port=8471,root=process.cwd(),cache=false,host='127.0.0.1'}={}){
 root=resolve(root);
 const pages=new Map(),runner=channel(),logs=[];let current=null,runnerSeen=0;
 const json=(response,value,status=200)=>{
  const text=JSON.stringify(value===undefined?null:value);
  response.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});response.end(text);
 };
 const page=client=>{
  if(!pages.has(client))pages.set(client,{channel:channel(),since:Date.now(),href:''});
  return pages.get(client);
 };
 const api={
  port,root,logs,
  clients:()=>[...pages].map(([client,entry])=>({client,href:entry.href,since:entry.since,seen:entry.channel.seen,current:client===current})),
  currentClient:()=>current,
  runnerSeen:()=>runnerSeen,
  evaluate(expression,timeout=15000){
   const entry=pages.get(current);
   if(!entry)return Promise.reject(Error('no phone page is connected'));
   return entry.channel.send({expression},timeout);
  },
  runner(command,timeout=30000){
   if(Date.now()-runnerSeen>40000)return Promise.reject(Error('the native runner is not connected'));
   return runner.send({command},timeout);
  },
  forget(){for(const entry of pages.values())entry.channel.flush('page replaced');pages.clear();current=null},
  close:()=>new Promise(done=>{api.forget();runner.flush('server closed');server.closeAllConnections();server.close(()=>done())})
 };
 const server=http.createServer(async(request,response)=>{
  try{
   const url=new URL(request.url,'http://localhost');
   if(url.pathname.startsWith('/__phone/')){
    const name=url.pathname.slice(9);
    if(name==='agent.js'){
     response.writeHead(200,{'content-type':types['.js'],'cache-control':'no-store'});
     response.end(await readFile(join(here,'agent.js')));return;
    }
    if(name==='poll'){
     const client=url.searchParams.get('client'),entry=page(client);
     entry.href=url.searchParams.get('href')||entry.href;
     if(current!==client){
      // The newest page wins: a reload or a new tab replaces the old target.
      const old=pages.get(current);current=client;
      if(old)old.channel.flush('page replaced by a newer load');
     }
     json(response,await entry.channel.take());return;
    }
    if(name==='result'){const message=await body(request);pages.get(message.client)?.channel.settle(message);json(response,true);return}
    if(name==='log'){
     const message=await body(request);
     for(const entry of message.entries||[])logs.push({client:message.client,...entry});
     json(response,true);return;
    }
    if(name==='runner/poll'){runnerSeen=Date.now();const job=await runner.take(20000);runnerSeen=Date.now();json(response,job);return}
    if(name==='runner/result'){runnerSeen=Date.now();runner.settle(await body(request));json(response,true);return}
    if(name==='eval'||name==='runner'){
     const message=await body(request);
     try{
      const value=name==='eval'?await api.evaluate(message.expression,message.timeout):await api.runner(message.command,message.timeout);
      json(response,{ok:true,value});
     }catch(error){json(response,{ok:false,error:error.message})}
     return;
    }
    if(name==='status'){json(response,{clients:api.clients(),runnerSeen,logs:logs.length});return}
    if(name==='logs'){json(response,logs.slice(Number(url.searchParams.get('since'))||0));return}
    json(response,{error:'unknown phone endpoint'},404);return;
   }
   let path=decodeURIComponent(url.pathname);if(path.endsWith('/'))path+='index.html';
   const file=normalize(join(root,path));
   if(file!==root&&!file.startsWith(root+sep)){response.writeHead(403);response.end();return}
   const info=await stat(file).catch(()=>null);
   if(!info?.isFile()){response.writeHead(404,{'content-type':'text/plain'});response.end('Not found');return}
   let data=await readFile(file);
   const headers={'content-type':types[extname(file).toLowerCase()]||'application/octet-stream',
    'cache-control':cache?'max-age=600':'no-store'};
   if(url.searchParams.has('phone-remote')&&extname(file).toLowerCase()==='.html'){
    const text=data.toString('utf8'),at=text.indexOf('<head>');
    if(at<0)throw Error('entry page has no <head> to carry the phone agent');
    data=Buffer.from(text.slice(0,at+6)+'<script src="/__phone/agent.js"></script>'+text.slice(at+6));
    headers['cache-control']='no-store';
   }
   headers['content-length']=data.length;
   response.writeHead(200,headers);response.end(request.method==='HEAD'?undefined:data);
  }catch(error){
   if(!response.headersSent)response.writeHead(500,{'content-type':'text/plain'});
   response.end(String(error?.message||error));
  }
 });
 server.keepAliveTimeout=60000;
 await new Promise((done,fail)=>{server.once('error',fail);server.listen(port,host,done)});
 return api;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const option=name=>{const at=process.argv.indexOf('--'+name);return at>0?process.argv[at+1]:undefined};
 const port=Number(option('port')||8471),root=option('root')||process.cwd();
 await startServer({port,root,cache:process.argv.includes('--cache')});
 console.log('phone server: http://localhost:'+port+'/?phone-remote=1  (root '+resolve(root)+')');
}
