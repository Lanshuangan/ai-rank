'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {randomBytes}=require('node:crypto');
const {scan,date,hash}=require('./history.cjs');
const check=(ok,message)=>{if(!ok)throw Error(message);};
const names=['','传统工作者','AI 辅助型','AI 协作型','AI 原生型','AI 系统构建型'];
const gates={2:['use'],3:['use','split','link','save'],4:['use','change','path','role','check','pass','repeat'],5:['use','build','cycle','connect','team']};
const codes=new Set(Object.values(gates).flat());
const batch=32;
function grade(facts=[]){
  check(Array.isArray(facts)&&facts.every(c=>codes.has(c)),'证据代码有误');
  for(let n=5;n>=2;n--)if(gates[n].every(c=>facts.includes(c)))return n;
  return 1;
}
function suffix(n) {
  check(Number.isSafeInteger(n)&&n>=0,'次数应为非负整数');
  if(!n)return '';
  if(n<=9)return '.'+n;
  if(n<=109)return '.'+Math.min(999,901+n-10);
  return '.'+Math.min(999999,999001+n-110);
}
function tally(items,visible){
  const counts=Array(5).fill(0);
  for(const item of items)counts[grade(item.facts)-1]++;
  const highest=counts.reduce((a,n,k)=>n?k+1:a,visible?1:0);
  const hits=counts[highest-1]||0;
  const score=highest?'L'+highest+suffix(hits):'';
  const move=highest===5?'legacy':highest===0?'empty':hits>=10?'break':hits===9?'bridge':'start';
  return {counts,total:items.length,highest,hits,score,type:names[highest],move};
}
const filename=id=>{
  check(typeof id==='string'&&/^[a-f0-9]{24}$/.test(id),'无效编号');
  return path.join(os.tmpdir(),'ai-rank-v1-'+id+'.json');
};
function save(s,fresh=false){
  const file=filename(s.run);
  if(!fresh)check(fs.lstatSync(file).isFile(),'索引已失效');
  fs.writeFileSync(file,JSON.stringify(s),{flag:fresh?'wx':'w',mode:0o600});
}
function load(run){
  const file=filename(run);
  check(fs.lstatSync(file).isFile(),'索引已失效');
  const s=JSON.parse(fs.readFileSync(file,'utf8'));
  check(s.run===run&&s.cwd===hash(process.cwd()),'须在同一工作目录继续');
  return s;
}
function start(args){
  const app=args.shift(),input=app==='file'?path.resolve(args.shift()||''):undefined;
  const opts={app,input,cutoff:Date.now(),year:input?null:new Date().getFullYear(),project:false};
  while(args.length){
    const flag=args.shift();
    if(flag==='--project'&&!input)opts.project=true;
    else if(flag==='--sample'&&input)opts.sample=true;
    else if(flag==='--year'){
      opts.year=Number(args.shift());
      check(Number.isInteger(opts.year)&&opts.year>=2000&&opts.year<=new Date().getFullYear(),'年份无效');
    }else throw Error('检查参数，支持 --year YYYY、原生历史的 --project 和导入的 --sample');
  }
  const {rows,...meta}=scan(opts);
  const s={run:randomBytes(12).toString('hex'),opts,cwd:hash(process.cwd()),...meta,index:0,items:[],
    rows:rows.map(({key,sid,fid,t,result})=>({key,sid,fid,t,hasResult:!!result}))};
  save(s,true);
  return page(s,rows.slice(0,batch));
}
function read(s,ids){
  const files=new Set(ids.map(i=>s.rows[i-1].fid));
  const map=new Map(scan(s.opts,files).rows.map(r=>[r.key,r]));
  return ids.map(i=>{
    const row=map.get(s.rows[i-1].key);
    check(row,'记录已变化，需重新取数');
    return row;
  });
}
function range(s){
  const n=Math.min(s.rows.length-s.index,batch);
  return Array.from({length:n},(_,i)=>s.index+i+1);
}
function excerpt(r,id,part){
  const take=(str,n)=>part?str.slice((part-1)*1500,part*1500):str.length<=n?str:str.slice(0,n-52)+' … '+str.slice(-48);
  return {id,sid:r.sid.slice(0,8),date:date(r.t),tool:r.tool,model:r.model,user:take(r.u,240),assistant:take(r.a,130),
    result:take(r.result,200),parts:Math.ceil(Math.max(r.u.length,r.a.length,r.result.length)/1500),
    shortened:r.u.length>240||r.a.length>130||r.result.length>200};
}
function page(s,initial){
  const ids=range(s);
  const out={run:s.run,period:s.period,source:s.label,project:s.opts.project,files:s.matched,stats:s.stats,
    size:s.rows.length,reviewed:s.index,done:!ids.length,tally:tally(s.items,s.visible)};
  if(ids.length){
    out.page=1+s.index/batch;
    out.turns=(initial||read(s,ids)).map((r,i)=>excerpt(r,ids[i]));
    const relevant=new Set(ids.map(i=>s.rows[i-1].sid));
    out.related=s.items.filter(i=>i.refs.some(n=>relevant.has(s.rows[n-1].sid))).slice(-15).map(i=>[i.id,grade(i.facts),i.refs.at(-1)]);
  }
  return out;
}
function expand(str,allowed) {
  check(/^\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*$/.test(String(str)),'轮次示例 1-3,5');
  const refs=[];
  for(const pair of String(str).split(',')){
    const [a,b=a]=pair.split('-').map(Number);
    check(a>0&&a<=b&&b-a<batch&&allowed.has(a)&&allowed.has(b),'轮次超出范围');
    for(let i=a;i<=b;i++){check(allowed.has(i)&&!refs.includes(i),'轮次重复');refs.push(i);}
  }
  return refs;
}
function item(s,id,refs,data) {
  const {facts=[],proof,at}=data;
  check(typeof id==='string'&&/^[a-z][a-z0-9]{0,11}$/.test(id),'事项编号用英文字母开头，如 a1');
  const n=grade(facts);
  if(n>1){
    check(['recap','follow','result'].includes(proof)&&refs.includes(at),'有实际采用时必须填 proof 和锚点轮次 at');
    if(proof==='follow')check(refs.some(ref=>s.rows[ref-1].t<s.rows[at-1].t),'需有更早的请求和后续使用证据');
    if(proof==='result')check(s.rows[at-1].hasResult,'该轮没有导入的结果证据');
  }else check(!facts.length&&!proof&&at==null,'仅有意图时请省略 facts、proof、at');
  return {id,refs,facts:[...new Set(facts)],proof,at};
}
function record(s,payload) {
  const ids=range(s),left=new Set(ids);
  check(ids.length&&payload.page===1+s.index/batch&&Array.isArray(payload.items),'需提供当前 page 和 items');
  for(const row of payload.items){
    const refs=expand(row.refs,left);
    refs.forEach(n=>left.delete(n));
    if(row.skip===true){check(Object.keys(row).every(k=>['refs','skip'].includes(k)),'跳过项无需其他字段');continue;}
    const entries=row.split||[row];
    if(row.split)check(refs.length===1&&Array.isArray(entries)&&entries.length>=2,'仅同一轮中有多个独立目标时才拆分');
    const used=new Set();
    for(const entry of entries){
      const {id}=entry;
      check(!used.has(id),'同一轮不可重复提交同一目标');used.add(id);
      const idx=s.items.findIndex(i=>i.id===id);
      if(idx>=0){
        check(entry.join===true,'重复编号，合并时需显式指定 join');
        s.items[idx]=item(s,id,[...s.items[idx].refs,...refs],entry);
      }else{
        check(!entry.join,'未找到已有事项');
        s.items.push(item(s,id,[...refs],entry));
      }
    }
  }
  check(!left.size,'尚有未核对的轮次 '+[...left].join(','));
  s.index+=ids.length;save(s);return page(s);
}
function revise(s,changes){
  check(!range(s).length&&Array.isArray(changes),'复核需在全部读取后执行');
  for(const row of changes){
    const old=s.items.find(i=>i.id===row.id);
    check(old,'待校正事项不存在');
    if(row.skip===true){s.items.splice(s.items.indexOf(old),1);continue;}
    let refs=old.refs;
    if(row.merge){
      const other=s.items.find(i=>i.id===row.merge);
      check(other&&other!==old,'需两个不同的事项编号');
      refs=[...new Set([...refs,...other.refs])].sort((a,b)=>a-b);
      s.items.splice(s.items.indexOf(other),1);
    }
    Object.assign(old,item(s,old.id,refs,row));
  }
  save(s);return page(s);
}
function reportData(s,selection={}){
  check(!range(s).length,'仍有未分类的轮次');
  const t=tally(s.items,s.visible);
  check(t.highest,'未检出可读取的本人记录，请核对时段和数据来源');
  const {anchor,focus='quality'}=selection;
  check(['speed','quality','handoff','scale'].includes(focus),'目标请用 speed、quality、handoff 或 scale');
  const chosen=s.items.find(i=>i.id===anchor);
  check(!t.total||chosen&&grade(chosen.facts)===t.highest,'请选一个最高级的事项作为 anchor');
  const refs=chosen?chosen.refs:[];
  const evidence=read(s,refs);
  const ref=evidence[refs.indexOf(chosen?.at)]||evidence.at(-1);
  const same=evidence.filter(r=>r.sid===ref?.sid);
  const unique=key=>{
    const values=new Set(same.map(r=>r[key]).filter(Boolean));
    return values.size===1?[...values][0]:'';
  };
  const origin=ref?.tool||unique('tool');
  const tool=selection.hideTool?'工具已隐藏':origin||(!s.opts.input?s.label:'工具未记录');
  const model=selection.hideModel?'模型已隐藏':ref?.model||(unique('tool')===origin?unique('model'):'')||'模型未记录';
  const year=Number(s.period.match(/(\d{4})\.\d{2}\.\d{2}$/)?.[1])||s.opts.year||new Date().getFullYear();
  let metric;
  if(selection.metric){
    const m=selection.metric;
    check(t.highest>1&&refs.includes(m.at),'工时对比需要同一代表事项的证据轮次');
    metric={before:m.before,after:m.after,basis:m.basis,same:m.same,checked:m.checked};
    require('./copy.cjs').measure(metric);
  }
  const style=selection.style??0;
  check([0,1,2].includes(style),'style 应为 0、1 或 2');
  return {...t,period:s.period,year,focus,tool,model,style,metric,partial:Object.values(s.stats).some(Boolean),project:s.opts.project,sample:!!s.opts.sample};
}
function cli(args) {
  const [cmd,run,arg,arg2]=args;
  if(cmd==='demo')return require('./publish.cjs').demo(run);
  if(cmd==='pack')return require('./publish.cjs').pack(run);
  if(cmd==='start')return start(args.slice(1));
  const s=load(run);
  const input=()=>JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,''));
  if(cmd==='next')return page(s);
  if(cmd==='record')return record(s,input());
  if(cmd==='revise')return revise(s,input());
  if(cmd==='detail'){
    const ids=expand(arg,new Set(s.rows.map((_,i)=>i+1))),part=Number(arg2||1);
    check(ids.length<=10&&Number.isInteger(part)&&part>=1,'每次最多 10 轮，段号从 1 开始');
    return read(s,ids).map((r,i)=>excerpt(r,ids[i],part));
  }
  if(cmd==='list'){
    const n=Number(arg||1);check(Number.isInteger(n)&&n>=1,'页码从 1 开始');
    return {pages:Math.ceil(s.items.length/100),items:s.items.slice((n-1)*100,n*100).map(i=>({...i,level:grade(i.facts)}))};
  }
  if(cmd==='report')return require('./publish.cjs').publish(reportData(s,input()),arg);
  if(cmd==='discard'){fs.unlinkSync(filename(run));return {discarded:true};}
  throw Error('未知命令');
}
if(require.main===module){
  Promise.resolve().then(()=>cli(process.argv.slice(2))).then(o=>console.log(JSON.stringify(o))).catch(e=>{
    console.error(e instanceof SyntaxError?'请检查 JSON 输入':e.message);process.exitCode=1;
  });
}
module.exports={names,grade,suffix,tally,start,load,record,revise,reportData,cli};
