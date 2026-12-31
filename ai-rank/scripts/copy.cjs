'use strict';
// A fixed punchline per level. These sentences never participate in grading.
const themes=[
  null,
  {nick:'经验派',accent:'#c9ff79',
   lines:['工作方式有点落后了——','2027年涨薪无望咯，','要学会使用AI哦！'],
   skill:'这次还没有记录能证明我用上了 AI 的成果。'},
  {nick:'效率派',accent:'#ffabd9',
   lines:['同样一件事干出5倍速——','2027老板给我狠狠加薪！'],
   skill:'我用 AI 做成了一个独立环节，结果也真的用上了。'},
  {nick:'协作导演',accent:'#69f9dc',
   lines:['一个项目在我手里干出了10倍速，','2027老板让我婆/老公','全职在家带娃。'],
   skill:'我拆开任务，核对中间成果，省掉了重复交接。'},
  {nick:'流程设计师',accent:'#c5ff73',
   lines:['同一套业务流程在我手里，','人只要干复核确认的活——','2027老板让我考虑三胎。'],
   skill:'我重新安排了人和 AI 的分工，跑通了能复用的流程。'},
  {nick:'系统构建者',accent:'#ffcf7e',
   lines:['只要AI干的够努力，','2027老板豪车别墅再买一批。'],
   skill:'我参与搭建了覆盖业务全程、同伴能独立使用的系统。'}
];
const steps=[null,
  ['选个小环节试一次，记下你真正用了什么。','让一次尝试走到实际采用，留下核对结果。','试过不少次了，下一次把采纳的结果留下来。'],
  ['拆成两步，让后一步接着前一步做。','把两步接起来，在中间留一次自己的判断。','你已经多次用好单个环节，试着亲手把两步接起来。'],
  ['写下这次怎么配合的，换个输入再跑一次。','把起点、分工和验收写清楚，再完整地试跑一次。','把你反复用好的配合固定下来，留下一次试跑记录。'],
  ['请同伴独立跑完从开始到反馈的全过程。','交给同伴，先不提示，看看哪里会卡住。','把已经跑通的做法连到反馈环节，再请同伴独立验收。'],
  ['把改进方法的能力也交给下一位接手的人。']
];
const ends={speed:'对比前后各用多久。',quality:'留一份能复查的质量记录。',handoff:'记下交接时还要解释的地方。',scale:'让更多人试试你的办法。'};
const levels=['传统工作者','AI 辅助型','AI 协作型','AI 原生型','AI 系统构建型'];
const descriptions=['还没找到实际采用 AI 成果的证据。','挑出一个环节，AI 的成果真的用上了。','拆开任务、核对结果，让几步接得上。','重做分工，整套流程能再跑一次。','搭好全程系统，换个队友也能独立跑。'];
const criteria=[
  ['主要靠个人经验完成工作，或记录','不足以证明本人实际采用了 AI 成果。'],
  ['用 AI 简化一个独立环节，','并在实际工作中使用了它的成果。'],
  ['本人拆解目标，交给 AI 多项关联任务，再核验、','传递或整合中间成果，减少重复劳动或交接成本。'],
  ['本人重构从触发到交付的流程，明确 AI 的固定职责','与验收方法，实际试跑通过，且能再次执行。'],
  ['本人实质参与系统建设，打通从业务产生到结束及反馈','或更新的关键环节，有团队独立运行或交接验收记录。']
];
function attribution(d){
  const analyst=d.model==='模型已隐藏'?'评定模型（名称已隐藏）':
    !d.model||d.model==='模型未记录'?'评定模型（名称未记录）':d.model.replace(/\s*模型$/,'')+' 模型';
  const source=d.tool==='工具已隐藏'?'本人提供的历史记录（工具已隐藏）':
    !d.tool||d.tool==='工具未记录'?'本人提供的历史记录（工具未记录）':'在 '+d.tool+' 的历史记录';
  return ['记录来源：'+analyst+'按照以下判定标准','分析'+source+'：'];
}
const prompt='请从 https://github.com/Lanshuangan/ai-rank 安装并运行 ai-rank。已安装就直接用。只分析我在当前工具里今年的本人工作记录，给我生成一张同款 AI 段位长图。';
function words(d){
  const n=d.highest,theme=themes[n];
  if(!theme||!Array.isArray(d.counts)||d.counts.length!==5)throw Error('缺少五级评定结果');
  const i=d.move==='break'?2:d.move==='bridge'?1:0;
  const next=n===5&&d.focus==='scale'?'愿你不在场，好的变化依然会发生。':steps[n][i]+ends[d.focus||'quality'];
  return {...theme,next,prompt,levels,descriptions,criteria,source:attribution(d)};
}
module.exports={words,prompt};
