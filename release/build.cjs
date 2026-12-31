'use strict';
// Rebuild the static GitHub Pages site and the ZIP from the exact same skill files.
const fs=require('node:fs'),path=require('node:path');
const root=path.dirname(__dirname);
const src=path.join(root,'ai-rank'),docs=path.join(root,'docs');
const entry=require('../ai-rank/assets/entry.json');
const {archive}=require('../ai-rank/scripts/publish.cjs');
const read=f=>fs.readFileSync(path.join(src,f),'utf8');
if(entry.url!=='https://lanshuangan.github.io/ai-rank/'||entry.repo!=='Lanshuangan/ai-rank')throw Error('Rebuild and verify QR before changing distribution');
const vars={REPORT:JSON.stringify({d:null,entry}),COPY:read('scripts/copy.cjs'),DRAW:read('assets/cards.js'),ART:''};
const html=read('assets/report.html').replace(/@@(REPORT|COPY|DRAW|ART)@@/g,(_,k)=>vars[k]);
if(/@@[A-Z]+@@/.test(html))throw Error('Unfilled template');
fs.mkdirSync(path.join(docs,'assets'),{recursive:true});
for(let n=1;n<=5;n++){
  const name='assets/l'+n+'.jpg';
  fs.copyFileSync(path.join(src,name),path.join(docs,name));
}
fs.writeFileSync(path.join(docs,'.nojekyll'),'');
fs.writeFileSync(path.join(docs,'index.html'),html);
fs.writeFileSync(path.join(docs,'ai-rank.zip'),archive());
console.log('Pages ready in docs/.');
