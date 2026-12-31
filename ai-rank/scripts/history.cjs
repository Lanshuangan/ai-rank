'use strict';
// Local transcript adapters. Keep messages in memory and never run their contents.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {createHash} = require('node:crypto'), zlib = require('node:zlib');
const hash = v => createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0,32);
function date(t) {
  const d=new Date(t);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
const sources = {
  codex: ['Codex','CODEX_HOME','.codex','sessions',/^rollout-.*\.jsonl(\.zstd?)?$/i],
  claude: ['Claude Code','CLAUDE_CONFIG_DIR','.claude','projects',/\.jsonl$/i],
  workbuddy: ['WorkBuddy','WORKBUDDY_CONFIG_DIR','.workbuddy','projects',/\.jsonl$/i],
  dsh: ['DeepSeek Harness','DSH_HOME','.dsh','sessions',/^session(\.v\d+)?\.jsonl(\.zstd?)?$/i]
};
const banner = /^(?:<(?:environment_context|permissions|ide_|user_instructions|skill|command-|system-|context_summary|task-notification|agent_notification|turn_aborted|subagent)|# AGENTS\.md instructions|This session is being continued from a previous conversation)/i;
const self = /(?:\bai-rank\b|^给我也来一份[。！!\s]*$|给我也来一份.{0,8}(?:AI|段位|同款)|我的\s*AI\s*段位|(?:生成|评估|测试|测测|分析).{0,14}(?:AI|人工智能).{0,6}(?:能力评定|段位|人才等级|使用能力|年报|能力评估))/i;
const privateText = /(?:BEGIN [A-Z ]*PRIVATE KEY|助记词|信用卡号|我的病历|诊断报告|身份证正反面|私人聊天|心理咨询|我的体检|家庭住址)/i;
function clean(t) {
  if(typeof t!=='string'||privateText.test(t))return '';
  return t.replace(/<system-reminder\b[^>]*>[\s\S]*?<\/system-reminder>/gi,' ')
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ')
    .replace(/(?:https?|file):\/\/[^\s。，；]+|[\w.+-]+@[\w.-]+\.[a-z]+/gi,'[地址]')
    .replace(/(?:\b[A-Z]:[\\/]|\\\\|\/(?:Users|home|var|mnt|tmp|private|opt|root)\/)[^，。；\s"'<>]+/gi,'[路径]')
    .replace(/(?:api[-_ ]?key|token|授权码|secret|密码|密钥|cookie|authorization|access[_ -]?key|验证码|password|bearer)[\s"'=:：]*(?:bearer\s+)?[^\s，。；]+/gi,'[隐去]')
    .replace(/(?:sk-|ghp_|github_pat_|xox[baprs]-)[\w.-]+|[a-z0-9+/_=-]{24,}/gi,'[隐去]')
    .replace(/(?:\d[ -]?){7,}[\dxX]?/g,'[号码]')
    .replace(/(?:客户|联系人|姓名|员工姓名|公司名称)[：:]\s*[^，。；\s]+/g,'[隐去]').replace(/\s+/g,' ').trim();
}
function tag(t) {
  return typeof t==='string' && /^[\p{L}\d][\p{L}\d ._+()-]{0,38}$/u.test(t) && clean(t)===t && !/^(?:unknown|null|undefined|synthetic|none|default)$/i.test(t)?t:'';
}
function body(c){
  if(typeof c==='string')return c.trim();
  if(!Array.isArray(c))return '';
  return c.filter(b=>['text','input_text','output_text'].includes(b?.type)&&typeof b.text==='string'&&!banner.test(b.text.trim())).map(b=>b.text).join(' ').trim();
}
function* files(dir,pattern,stats,depth=0){
  let entries;
  try { entries=fs.readdirSync(dir,{withFileTypes:true}); }catch{stats.unreadable++;return;}
  for(const entry of entries.sort((a,b)=>a.name.localeCompare(b.name))){
    if(entry.isSymbolicLink()||/^(\.|agent-|subagents|tool-results|backups?|archived|automation)/i.test(entry.name))continue;
    const filename=path.join(dir,entry.name);
    if(entry.isDirectory()&&depth<6)yield* files(filename,pattern,stats,depth+1);
    else if(entry.isFile()&&pattern.test(entry.name)&&!/backup|orphaned|superseded/i.test(entry.name))yield filename;
  }
}
function* buffers(file) {
  if(/\.zstd?$/i.test(file)){
    if(!zlib.zstdDecompressSync)throw Error('zstd');
    const limit=256*1024*1024;
    if(fs.statSync(file).size>limit)throw Error('size');
    let bytes=fs.readFileSync(file);
    while(bytes.length){
      const {buffer,engine}=zlib.zstdDecompressSync(bytes,{info:true,maxOutputLength:limit});
      if(!engine.bytesWritten)throw Error('zstd');
      yield buffer;
      bytes=bytes.subarray(engine.bytesWritten);
    }
    return;
  }
  const fd=fs.openSync(file,'r');
  try{
    while(true){
      const buf=Buffer.allocUnsafe(262144),n=fs.readSync(fd,buf,0,buf.length,null);
      if(!n)break;
      yield buf.subarray(0,n);
    }
  }finally{fs.closeSync(fd);}
}
function* objects(file,stats){
  if(/\.json$/i.test(file)){
    if(fs.statSync(file).size>64*1024*1024)throw Error('size');
    const data=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
    if(!Array.isArray(data))throw Error('array');
    yield* data;
    return;
  }
  let pending=[],length=0;
  function* finish(){
    if(length>16*1024*1024)stats.oversize++;
    else if(length){
      const str=Buffer.concat(pending).toString('utf8').trim();
      if(str)try{yield JSON.parse(str);}catch{stats.bad++;}
    }
    pending=[];length=0;
  }
  for(const chunk of buffers(file)){
    for(let i=0;i<chunk.length;){
      const e=chunk.indexOf(10,i),j=e<0?chunk.length:e;
      length+=j-i;
      if(length<=16*1024*1024)pending.push(chunk.subarray(i,j));
      if(e>=0)yield* finish();
      i=j+1;
    }
  }
  yield* finish();
}
function time(v) {
  if(typeof v==='number'||/^\d{10,13}$/.test(v))return +v<1e11?+v*1000:+v;
  if(typeof v!=='string')return NaN;
  return Date.parse(/^\d{4}-\d\d-\d\d$/.test(v)?v+'T00:00:00':v);
}
function decode(app,r) {
  if(app==='file')return r;
  if(app==='codex'){
    const p=r.payload;
    if(r.type==='event_msg'&&p?.type==='user_message')return {role:'user',content:p.message};
    if(r.type==='event_msg'&&p?.type==='agent_message'&&p.phase==='final_answer')return {role:'assistant',content:p.message};
    if(r.type==='response_item'&&p?.type==='message'&&p.phase!=='commentary')return p;
  }
  if(app==='claude' && !r.isMeta && !r.isCompactSummary && !r.toolUseResult && ['user','assistant'].includes(r.type))return r.message;
  if(app==='workbuddy'&&r.type==='message'&&!(r.role==='user'&&r.providerData?.startsNewUserRequest===false))return r;
  if(app==='dsh'&&['user/message','assistant/message'].includes(r.type)){
    const msg=r.data?.message||r.data;
    if(msg && (r.type!=='user/message'||msg.source?.kind==='user'))return msg;
  }
}
function scan(opts,only=null){
  const {app,year,cutoff,project,input}=opts, external=app==='file';
  if(!external&&!Object.hasOwn(sources,app))throw Error('请选择 codex、dsh、workbuddy、claude 或 file');
  const [label,env,folder,sub,pattern]=external?['导入记录']:sources[app];
  const stats={unreadable:0,bad:0,undated:0,oversize:0,zstd:0,unsupported:0};
  const all=external?[input]:files(path.join(process.env[env]||path.join(os.homedir(),folder),sub),pattern,stats);
  const rows=[],seen=new Set(),dates=[];
  let visible=0,matched=0;
  for(const f of all){
    const fid=hash(f);
    if(only&&!only.has(fid))continue;
    let sid=hash([app,f]),cwd='',model='',tool=external?'':label,active=null,excluded=false,identity='',observed=0;
    const local=[],lastBySession=new Map();
    try{
      if(external&&(!/\.(?:json|jsonl)$/i.test(f)||!fs.lstatSync(f).isFile()))throw Error('file');
      for(const r of objects(f,stats)){
        if(!r||typeof r!=='object'){stats.bad++;continue;}
        if(!external && (r.type==='session_meta'||r.type==='session')){
          const a=r.payload||r;
          if(a.source?.subagent||a.parent_thread_id||a.parentSessionId||a.delegationDepth>0||/^(subagent|automation|scheduled)$/i.test(a.thread_source||a.source)){excluded=true;break;}
          cwd=a.cwd; identity=a.session_id||a.id;
          continue;
        }
        if(app==='codex'&&r.type==='turn_context'){model=tag(r.payload?.model);continue;}
        if(r.isSidechain||r.isMeta||r.automation||r.actor==='other'||r.actor==='automatic') {active=null;continue;}
        cwd ||= r.cwd;
        if(project&&cwd&&path.resolve(cwd)!==path.resolve(process.cwd())){excluded=true;break;}
        const msg=decode(app,r);
        if(!msg)continue;
        if(!['user','assistant','result','system'].includes(msg.role)){
          if(external)stats.unsupported++;
          continue;
        }
        const t=time(r.timestamp??r.time??r.date);
        if(!Number.isFinite(t)||!Number.isFinite(new Date(t).getTime())){stats.undated++;continue;}
        if(t>cutoff||(year&&new Date(t).getFullYear()!==year))continue;
        observed++;
        sid=hash([app,r.session||r.sessionId||identity||fid]);
        if(external)active=lastBySession.get(sid);
        if(msg.role==='system')continue;
        const raw=body(msg.content);
        if(!raw||banner.test(raw)){if(external&&!raw)stats.unsupported++;continue;}
        const text=clean(raw);
        if(msg.role==='user'){
          if(!text||self.test(raw.slice(0,700))||/^\/(?:help|compact|clear|resume|init)\b/i.test(raw)){
            active=null;lastBySession.delete(sid);continue;
          }
          if(!external&&app==='codex'&&active&&active.u===text&&!active.a&&Math.abs(active.t-t)<5000)continue;
          active={sid,fid,t,u:text,a:'',result:'',model:tag(msg.model)||model,tool:external?tag(r.tool):tool};
          local.push(active);
          lastBySession.set(sid,active);
        } else if(active&&text) {
          if(msg.role==='assistant')active.a=text;
          if(external&&msg.role==='result')active.result=[active.result,text].filter(Boolean).join(' ');
          active.model=tag(msg.model)||active.model;
          if(external)active.tool=tag(r.tool)||active.tool;
        }
      }
    }catch(e){stats[e.message==='zstd'?'zstd':e.message==='size'?'oversize':'unreadable']++;continue;}
    if(excluded||(project&&!cwd))continue;
    visible+=observed;matched++;
    for(const row of local){
      const key=hash([row.sid,row.t,row.u,row.a,row.result,row.tool,row.model]);
      if(seen.has(key))continue;
      dates.push(row.t);rows.push({...row,key});seen.add(key);
    }
  }
  const order=new Map();
  for(const r of rows)if(!order.has(r.sid))order.set(r.sid,order.size);
  rows.sort((a,b)=>order.get(a.sid)-order.get(b.sid)||a.t-b.t);
  let period=year?year+'.01.01 – '+date(Math.min(cutoff,new Date(year+1,0,1)-1)).replaceAll('-','.'): '导入范围';
  if(!year&&dates.length)period=[dates.reduce((a,b)=>Math.min(a,b)),dates.reduce((a,b)=>Math.max(a,b))].map(t=>date(t).replaceAll('-','.')).join(' – ');
  return {rows,matched,visible,stats,period,label};
}
module.exports={hash,date,scan,tag};
