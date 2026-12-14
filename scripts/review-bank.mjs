// node scripts/review-bank.mjs BANK_TURN_CAPTURE NEW_DIRECTORY
// All three stills, the film and the displayed measurements must come
// from the same flight. Leave older builds intact for visual comparison.
import assert from 'node:assert/strict';
import {copyFileSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [dir,out]=process.argv.slice(2);
assert.ok(dir&&out,'Give a recorded turn and a fresh output directory');
const log=JSON.parse(readFileSync(join(dir,'log.json'),'utf8'));
assert.equal(log.name,'record-launch');
assert.equal(log.errors.length,0);
const notes=log.notes.filter(n=>n.text.startsWith('{')).map(n=>({...JSON.parse(n.text),ms:n.t}));
const source=notes.find(n=>n.launchSource);
const {bundle,pilot}=source.launchSource;
assert.match(bundle,/^[a-f0-9]{16}$/);
assert.match(pilot,/^[a-f0-9]{64}$/);
const marks=['turn','sill','return'].map(name=>{
 const q=notes.find(n=>n.name===name);
 assert.ok(q&&q.label&&q.steer&&Math.abs(q.rise)<=.002,'Missing pitch data for '+name);
 assert.ok(log.screenshots.some(s=>s.name===name));
 return q;
});
const [turn,sill,back]=marks;
assert.ok(turn.ms<sill.ms&&sill.ms<back.ms&&turn.id===sill.id&&back.id===turn.id);
assert.ok(turn.fire&&!sill.fire&&!back.fire&&turn.rise*back.rise<0&&turn.bank*back.bank<0);
assert.ok(statSync(join(dir,'bank.mp4')).size>0);
const start=Math.max(0,(turn.ms-source.ms)/1000-1.8).toFixed(1);
mkdirSync(out);
for(const f of ['bank.mp4',...marks.map(m=>m.name+'.png')])copyFileSync(join(dir,f),join(out,f));
const labels=['Steering and firing','Across the sill','Back on the glass'];
const cards=marks.map(({name,rise},i)=>`<figure><a href="${name}.png"><img src="${name}.png" alt="${labels[i]}"></a>
 <figcaption>${labels[i]}<small>Eye shift &nbsp; ${rise>0?'+':''}${(rise*1000).toFixed(2)} mm</small></figcaption></figure>`).join('');
writeFileSync(join(out,'index.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Over the sill · Rook Meridian</title><link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}body{background:#07101a;color:#d8edf4;max-width:1200px;margin:2vw auto;padding:0 2%;font:16px/1.45 system-ui}
h1{font-size:clamp(23px,4vw,34px);margin:8px 0}small{display:block;color:#edc693;font:14px/1.6 monospace}
video,img{width:100%;display:block}section{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));margin:16px 0}
figure{margin:0}figcaption{padding:8px 0}nav{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
button{font:inherit;color:#e4f5ff;background:#102532;border:1px solid #527987;padding:10px 16px;cursor:pointer}button:hover{border-color:#edc693}
</style>
<small>SABLE ANCHOR &nbsp; / &nbsp; KESTREL &nbsp; / &nbsp; ${bundle}</small>
<h1>Over the sill</h1>
<p>Watch the blue arc slide over the brass lamp as the ship pitches. Follow the selected rock down across the instruments and back onto the glass.</p>
<video controls playsinline muted poster="turn.png" src="bank.mp4"></video>
<nav><button data-at="0">Full launch</button><button data-at="${start}">Bank</button><button data-at="${start}" data-rate=".5">Bank at half speed</button></nav>
<section>${cards}</section>
<script>const v=document.querySelector('video');for(const b of document.querySelectorAll('button'))b.onclick=()=>{v.currentTime=Number(b.dataset.at);v.playbackRate=Number(b.dataset.rate||1);v.play()}</script></html>`);
