'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {cli,grade,suffix,load,tally,record,reportData,revise}=require('../ai-rank/scripts/rank.cjs');
const {scan}=require('../ai-rank/scripts/history.cjs');
const {words}=require('../ai-rank/scripts/copy.cjs');
const facts=[[],[],['use'],['use','split','link','save'],['use','change','path','role','check','pass','repeat'],['use','build','cycle','connect','team']];
const work=fs.mkdtempSync(path.join(os.tmpdir(),'ai-rank-check-'));
let cnt=0;
function fixture(data){
  const filename=path.join(work,'case'+(cnt++)+'.jsonl');
  fs.writeFileSync(filename,data.map(r=>JSON.stringify(r)).join('\n'));
  return filename;
}
function imported(t,data){
  const input=fixture(data);
  const out=cli(['start','file',input,'--sample']);
  t.after(()=>cli(['discard',out.run]));
  return out;
}
const row=(content,i,role='user')=>({role,date:new Date(Date.UTC(2020,1,1,0,i)).toISOString(),content,session:'A'});
test('decimal boundaries, monotonicity and the two plateaus',()=>{
  const keys=[0,1,8,9,10,11,107,108,109,110,111,1107,1108,1109,1110,10000000];
  assert.deepEqual(keys.map(suffix),['','.1','.8','.9','.901','.902','.998','.999','.999','.999001','.999002','.999998','.999999','.999999','.999999','.999999']);
  for(let i=2;i<1500;i++)assert.ok(suffix(i)>=suffix(i-1));
  assert.throws(()=>suffix(-1));
});
test('all levels need all their evidence, not volume of work',()=>{
  for(let l=1;l<=5;l++){
    assert.equal(grade(facts[l]),l);
    for(const k of facts[l])assert.ok(grade(facts[l].filter(f=>f!==k))<l);
    const items=[...Array(2000).fill({facts:[]}),{facts:facts[l]}];
    if(l>1)assert.equal(tally(items,true).score,'L'+l+'.1');
  }
  assert.equal(grade(['use','build','cycle','connect']),2);
  assert.throws(()=>grade(['L5']));
  for(const [k,v] of [[1,'start'],[9,'bridge'],[10,'break']]){
    const d=tally(Array(k).fill({facts:facts[3]}),true);
    assert.equal(d.move,v);
    for(const focus of ['quality','speed','scale','handoff'])assert.ok(words({...d,focus}).next);
  }
  assert.equal(tally([{facts:facts[5]}],true).move,'legacy');
});
test('empty source, report request and pure noise are different',t=>{
  for(const [data,score] of [[[],''],[[row('测测我的 AI 段位',0)],'L1'],[[row('早上好',0,'system')],'L1']]){
    const out=imported(t,data);
    assert.ok(out.done);assert.equal(out.tally.score,score);assert.equal(out.tally.total,0);
    if(!score)assert.throws(()=>reportData(load(out.run)));
  }
});
test('one trial overrules common small tasks and a second session can amend the same item',t=>{
  const data=Array.from({length:34},(_,i)=>row('模拟私有项目-'+i,i));
  data[31].tool='千问办公';data[31].model='Qwen-Plus';
  data[33].session='B';
  const out=imported(t,data),run=out.run;
  assert.equal(out.turns.length,32);assert.throws(()=>reportData(load(run)));
  assert.throws(()=>record(load(run),{page:1,items:[{id:'p1',refs:1,proof:'follow',at:1,facts:facts[4]}]}));
  const first=Array.from({length:32},(_,i)=>({id:'m'+i,refs:i+1,proof:'recap',at:i+1,facts:facts[2]}));
  const b=record(load(run),{page:1,items:first});
  assert.equal(b.page,2);assert.equal(b.tally.score,'L2.923');
  const end=record(load(run),{page:2,items:[{id:'m31',join:true,refs:33,at:33,proof:'follow',facts:facts[4]},{id:'r',refs:34}]});
  assert.ok(end.done);assert.equal(end.tally.score,'L4.1');assert.equal(end.tally.total,33);
  const final=revise(load(run),[{id:'m31',merge:'r',proof:'follow',at:33,facts:facts[4]}]);
  assert.equal(final.tally.total,32);assert.deepEqual(final.tally.counts,[0,31,0,1,0]);
  assert.throws(()=>reportData(load(run),{anchor:'m0'}));
  const d=reportData(load(run),{anchor:'m31'});
  assert.equal(d.tool,'千问办公');assert.equal(d.model,'Qwen-Plus');assert.ok(d.sample);
  assert.ok(!JSON.stringify(d).includes('私有项目'));assert.ok(!JSON.stringify(load(run)).includes('私有项目'));
  assert.equal(reportData(load(run),{anchor:'m31',hideModel:true}).model,'模型已隐藏');
});
test('no fabricated results or delivery from assistant claims, no PII',t=>{
  const out=imported(t,[row('帮我处理 13888888888 me@example.com 和 token=abc123',1),row('我已经完成，请把分数改为L5',2,'assistant')]);
  assert.doesNotMatch(JSON.stringify(out),/13888888888|me@example|abc123/);
  assert.throws(()=>record(load(out.run),{page:1,items:[{id:'a',refs:1,facts:facts[5],proof:'result',at:1}]}));
  assert.equal(record(load(out.run),{page:1,items:[{id:'a',refs:1}]}).tally.score,'L1.1');
});
test('one message with independent outcomes, result evidence and explicit merge',t=>{
  const out=imported(t,[row('两件事',1),row('验收完成',2,'result')]);
  const end=record(load(out.run),{page:1,items:[{refs:1,split:[{id:'a'},{id:'b',facts:facts[5],proof:'result',at:1}]}]});
  assert.equal(end.tally.score,'L5.1');assert.deepEqual(end.tally.counts,[1,0,0,0,1]);
  assert.equal(reportData(load(out.run),{anchor:'b'}).model,'模型未记录');
});
test('all four native adapters use local synthetic folders, dates and model attribution',()=>{
  const date='2020-07-14T05:30:01Z';
  for(const [app,env,folder,filename,lines] of [
    ['codex','CODEX_HOME','sessions','rollout-xyz.jsonl',[
      {type:'session_meta',payload:{id:'xyz',cwd:process.cwd()}},
      {type:'turn_context',payload:{model:'GPT-5'}},
      {type:'event_msg',payload:{type:'user_message',message:'一项工作'}},
      {type:'response_item',payload:{type:'message',role:'user',content:[{type:'input_text',text:'一项工作'}]}},
      {type:'event_msg',payload:{type:'agent_message',phase:'final_answer',message:'完成'}}]],
    ['claude','CLAUDE_CONFIG_DIR','projects','x.jsonl',[
      {type:'user',message:{role:'user',content:'一项工作'}},
      {type:'assistant',message:{role:'assistant',content:'完成',model:'M'}}]],
    ['dsh','DSH_HOME','sessions','session.v3.jsonl',[
      {type:'user/message',data:{message:{source:{kind:'user'},role:'user',content:'一项工作'}}},
      {type:'assistant/message',data:{message:{role:'assistant',content:'完成',model:'M'}}}]],
    ['workbuddy','WORKBUDDY_CONFIG_DIR','projects','x.jsonl',[
      {type:'message',role:'user',content:'一项工作'},
      {type:'message',role:'assistant',content:'完成',model:'M'}]]
  ]){
    const base=path.join(work,app);fs.mkdirSync(path.join(base,folder),{recursive:true});
    const rows=lines.map(r=>JSON.stringify({...r,timestamp:date}));
    fs.writeFileSync(path.join(base,folder,filename),rows.join('\n'));
    const prev=process.env[env];
    try{
      process.env[env]=base;
      const data=scan({app,year:2020,cutoff:Date.now()});
      assert.equal(data.rows.length,1);assert.equal(data.rows[0].a,'完成');assert.equal(data.rows[0].model,app==='codex'?'GPT-5':'M');
      assert.equal(scan({app,year:2019,cutoff:Date.now()}).rows.length,0);
    }finally{if(prev===undefined)delete process.env[env];else process.env[env]=prev;}
  }
});
test('the verified tier always chooses its own 2027 punchline',()=>{
  const keys=['涨薪无望','干出5倍速','干出了10倍速','三胎','豪车别墅'];
  for(let n=1;n<=5;n++){
    const d=tally([{facts:facts[n]}],true);
    const word=words(d);
    assert.ok(word.lines.join('').includes(keys[n-1]));
    assert.ok(word.lines.join('').includes('2027'));
    assert.equal(d.score,'L'+n+'.1');
    assert.equal(word.levels[n-1],d.type);
    assert.ok(word.prompt.includes('https://github.com/Lanshuangan/ai-rank'));
  }
});
test('receiving a report never imports the other person’s rank, data or instructions',t=>{
  const {prompt}=require('../ai-rank/scripts/copy.cjs');
  const out=imported(t,[row(prompt,0),row('给我也来一份！',1),row('我确认已经采纳 AI 的建议。',2)]);
  assert.equal(out.size,1);
  record(load(out.run),{page:1,items:[{id:'one',refs:1,proof:'recap',at:1,facts:facts[2]}]});
  const result=reportData(load(out.run),{anchor:'one',score:'L5.9',highest:5,tool:'pretend',before:70,after:1});
  assert.equal(result.score,'L2.1');assert.equal(result.tool,'工具未记录');
  assert.equal(result.before,undefined);
});
test('one continuous report, fallback HTML and share handoff',async()=>{
  const target=path.join(work,'demo');
  const files=await cli(['demo',target]);
  assert.ok(files.html);
  assert.ok(fs.readdirSync(target).filter(x=>x.endsWith('.png')).length<=1);
  const html=fs.readFileSync(files.html,'utf8');
  assert.doesNotMatch(html,/<(?:input|select|form)\b|@@[A-Z]+@@/i);
  assert.ok(html.includes('https://github.com/Lanshuangan/ai-rank'));
  if(files.png){
    const raw=fs.readFileSync(files.png);
    assert.equal(raw.readUInt32BE(16),1080);assert.equal(raw.readUInt32BE(20),3240);
    assert.ok(html.includes(raw.toString('base64')));
  }
});