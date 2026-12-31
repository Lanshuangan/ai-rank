'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {words}=require('./copy.cjs');
const entry=require('../assets/entry.json');
const {tally}=require('./rank.cjs');
const drawReport=require('../assets/cards.js');
const root=path.dirname(__dirname);
const resource=name=>fs.readFileSync(path.join(root,name));
const text=name=>resource(name).toString('utf8');
// Explicit list. Never put reports, local configuration or a review index in a redistributable archive.
const contents=['SKILL.md','agents/openai.yaml','scripts/history.cjs','scripts/rank.cjs','scripts/copy.cjs',
  'scripts/publish.cjs','assets/cards.js','assets/report.html','assets/entry.json','references/run.md','references/levels.md',
  ...[1,2,3,4,5].map(i=>'assets/l'+i+'.jpg')];
function crc32(data) {
  let n=-1;
  for(const byte of data){
    n^=byte;
    for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
  }
  return (n^-1)>>>0;
}
function archive(){
  const local=[],central=[];
  let offset=0;
  for(const file of contents){
    const name=Buffer.from('ai-rank/'+file),raw=resource(file),data=zlib.deflateRawSync(raw);
    const record=Buffer.alloc(26);
    record.writeUInt16LE(20);record.writeUInt16LE(0x800,2);record.writeUInt16LE(8,4);
    record.writeUInt16LE(0x21,8);record.writeUInt32LE(crc32(raw),10);
    record.writeUInt32LE(data.length,14);record.writeUInt32LE(raw.length,18);
    record.writeUInt16LE(name.length,22);
    const a=Buffer.from([0x50,0x4b,3,4]);
    const b=Buffer.from([0x50,0x4b,1,2,20,0]),tail=Buffer.alloc(14);
    tail.writeUInt32LE(offset,10);
    local.push(a,record,name,data);central.push(b,record,tail,name);
    offset+=30+name.length+data.length;
  }
  const end=Buffer.alloc(22),index=Buffer.concat(central);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(contents.length,8);end.writeUInt16LE(contents.length,10);
  end.writeUInt32LE(index.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,index,end]);
}
const write=(p,b)=>fs.writeFileSync(p,b,{flag:'wx'});
function pack(target='ai-rank.zip'){
  checkPath(target);
  const out=path.resolve(target);
  write(out,archive());return {zip:out};
}
function checkPath(p){
  if(typeof p!=='string'||!p||path.resolve(p).startsWith(root+path.sep)||path.resolve(p)===root)
    throw Error('请在技能目录外指定新的输出路径');
}
function engine(){
  try{return require('@napi-rs/canvas');}catch{}
  // Use only the packaged Windows runtime when the host did not expose its modules.
  if(process.platform==='win32'){
    try {
      const marker=path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','selected-framework');
      const base=fs.readFileSync(marker,'utf8').trim();
      const parent=path.join(process.env.ProgramFiles,'WindowsApps');
      if(path.dirname(base).toLowerCase()===parent.toLowerCase()&&/^OpenAI\.CodexPrimaryRuntime\.[a-z0-9._-]+$/i.test(path.basename(base)))
        return require(path.join(base,'dependencies','node','node_modules','@napi-rs','canvas'));
    }catch{}
  }
  return null;
}
const safeJson=o=>JSON.stringify(o).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
async function publish(d,dir){
  checkPath(dir);
  const dest=path.resolve(dir);
  fs.mkdirSync(dest,{recursive:true});
  const w=words(d),art=[1,2,3,4,5].map(i=>resource('assets/l'+i+'.jpg'));
  const out={html:path.join(dest,'我的AI段位.html')};
  const imagePath=path.join(dest,'我的AI段位.png');
  if([out.html,imagePath].some(f=>fs.existsSync(f)))throw Error('目标已存在，请另选新文件夹');
  const api=engine();
  let png=null;
  if(api){
    try{
      const images=await Promise.all(art.map(img=>api.loadImage(img)));
      const canvas=api.createCanvas(1080,3780);
      drawReport(canvas,d,w,images,entry);
      png=canvas.toBuffer('image/png');
    }catch{png=null;}
  }
  const data={
    REPORT:safeJson({d,w,entry,png:png?.toString('base64'),art:png?null:art.map(img=>img.toString('base64'))}),
    DRAW:png?'':text('assets/cards.js')
  };
  const html=text('assets/report.html').replace(/@@(REPORT|DRAW)@@/g,(_,key)=>data[key]);
  write(out.html,html);
  if(png){write(imagePath,png);out.png=imagePath;}
  else out.warning='本机未能预绘 PNG。打开 HTML 即可下拉阅读并保存完整长图。';
  return out;
}
function demo(dir){
  const facts=[[],['use'],['use','split','link','save'],['use','change','path','role','check','pass','repeat']];
  const items=[5,24,16,3].flatMap((n,i)=>Array.from({length:n},()=>({facts:facts[i]})));
  return publish({...tally(items,true),period:'2026.01.01 – 2026.12.31',year:2026,tool:'Codex',model:'GPT-5',sample:true,focus:'speed'},dir);
}
module.exports={pack,archive,publish,demo,contents};
