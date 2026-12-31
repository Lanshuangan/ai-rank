'use strict';
// A static handoff page, never a second scoring engine.
const fs=require('node:fs'),path=require('node:path');
const src=path.resolve(__dirname,'../ai-rank'),docs=path.resolve(__dirname,'../docs');
const entry=require('../ai-rank/assets/entry.json');
const {archive}=require('../ai-rank/scripts/publish.cjs');
const {prompt}=require('../ai-rank/scripts/copy.cjs');
if(entry.url!=='https://lanshuangan.github.io/ai-rank/'||entry.repo!=='Lanshuangan/ai-rank')throw Error('Rebuild and verify QR before changing distribution');
if(!prompt.includes('https://github.com/'+entry.repo))throw Error('Inconsistent URL');
const html=fs.readFileSync(path.join(__dirname,'landing.html'),'utf8').replace('@@PROMPT@@',prompt);
if(/@@[A-Z]+@@/.test(html))throw Error('Unfilled template');
fs.mkdirSync(path.join(docs,'assets'),{recursive:true});
fs.copyFileSync(path.join(src,'assets/l4.jpg'),path.join(docs,'assets/l4.jpg'));
fs.writeFileSync(path.join(docs,'.nojekyll'),'');
fs.writeFileSync(path.join(docs,'index.html'),html);
fs.writeFileSync(path.join(docs,'ai-rank.zip'),archive());
console.log('Pages ready in docs/.');
