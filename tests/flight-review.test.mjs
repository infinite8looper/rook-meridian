import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {writeFlightReview} from '../scripts/play/flight-review.mjs';

test('the local flight review includes only this run’s frames in capture order',t=>{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'flight-review-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  fs.mkdirSync(path.join(dir,'shots'));
  fs.writeFileSync(path.join(dir,'shots','old.webp'),'');
  const frames = ['z #1','a'].map(name=>({file:path.join(dir,'shots',name+'.webp'),label:'<Orders> & "crew"',note:'Chapter 3'}));
  writeFlightReview(dir,frames,'<script>');
  const html = fs.readFileSync(path.join(dir,'review.html'),'utf8');
  assert.deepEqual([...html.matchAll(/src="([^"]+)"/g)].map(m=>m[1]),['shots/z%20%231.webp','shots/a.webp']);
  assert.match(html,/&lt;Orders&gt; &amp; &quot;crew&quot;/);
  assert.match(html,/href="#frame-02"/);
  assert.doesNotMatch(html,/old.webp|<script>/);
});
