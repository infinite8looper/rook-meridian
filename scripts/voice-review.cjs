/* Rebuild the listening page from the installed voice bank, without copying audio. */
const fs=require('node:fs'),crypto=require('node:crypto');
const catalog=JSON.parse(fs.readFileSync('assets/voice-catalog.json','utf8'));
const takes=JSON.parse(fs.readFileSync('assets/voice-takes.json','utf8'));
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const groups=new Map();let modern=0,preview=0,missing=0;
for(const record of catalog){
 const filename=crypto.createHash('sha256').update(record.key).digest('hex').slice(0,20)+'.mp3';
 if(!fs.existsSync('assets/voices/'+filename)){missing++;continue}
 const production=['qwen3-tts','breeze-tts-2'].includes(takes[filename]?.engine);
 if(!production){preview++;continue}modern++;
 const id=record.profile.id;if(!groups.has(id))groups.set(id,[]);groups.get(id).push({record,filename});
}
const body=[...groups].map(([speaker,rows])=>'<details><summary>'+escape(speaker)+' · '+rows.length+' recordings</summary>'+rows.map(({record,filename})=>'<article><p>'+escape(record.text)+'</p><audio controls preload="none" src="../assets/voices/'+filename+'"></audio></article>').join('')+'</details>').join('');
fs.writeFileSync('docs/voice-review.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Installed voice review</title><style>body{max-width:850px;margin:30px auto;padding:0 20px;background:#101923;color:#e4eef5;font:18px system-ui}summary{cursor:pointer;padding:20px 0;font-weight:bold}article{padding:10px 0 20px;border-bottom:1px solid #496}audio{width:100%}</style><h1>Installed voice recordings</h1><p>'+modern+' reference-based takes, '+preview+' system-voice previews, '+missing+' missing recordings. Review acting, pronunciation, identity consistency and cinematic timing. File validation does not replace listening.</p>'+body+'</html>');
console.log(JSON.stringify({recordings:modern,previews:preview,missing,characters:groups.size}));
