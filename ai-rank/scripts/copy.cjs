'use strict';
// Pure functions are shared by the Skill, local HTML and the no-install edition.
const themes=[
  null,
  {nick:'经验派',accent:'#c9ff79',skill:'我还没留下用 AI 完成工作的记录。',line:['先让 AI 上个岗，','我再来交成绩单。'],
    quip:['今年先给 AI 安排个试用期。','下次来，我要带战绩。','今天，先给未来的自己留个坐标。'],
    fact:'有个好开头，比凑一个漂亮数字更重要。',ask:'你第一次真用上 AI 的成果，是什么时候？'},
  {nick:'效率派',accent:'#ffabd9',skill:'我在一个环节用上了 AI 的成果。',line:['我给自己招了个助理，','它叫 AI。'],
    quip:['省下的是时间，值钱的是我的判断。','岗还是一个，手多了一双。','省下来的时间，打算留给更难的事。'],
    fact:'能从一堆答案里挑出真能用的，算我的本事。',ask:'哪一步交给 AI 之后，你就再也没想换回去？'},
  {nick:'协作导演',accent:'#69f9dc',skill:'我拆好任务，检查并接起了几份 AI 成果。',line:['工位只有一个，','分工倒是挺全。'],
    quip:['年终奖能不能也按小组发？','一个人的编制，开起了组会。','把每一步接好，下一步就省心了。'],
    fact:'前一步的成果，成了下一步的起点。',ask:'你给自己配了几个 AI 搭档？'},
  {nick:'流程设计师',accent:'#c5ff73',skill:'我改了分工，跑通了能反复用的完整流程。',line:['我把「再做一遍」','变成了「再跑一次」。'],
    quip:['活儿能自动重跑，工资可别原地踏步。','这份活干完了，做法也留下了。','第一次交成果，第二次交方法。'],
    fact:'我交了一次成果，还给下一次留了个重播键。',ask:'你最想给哪件工作装个「重播键」？'},
  {nick:'系统构建者',accent:'#ffcf7e',skill:'我参与搭起了贯穿业务全程、同伴能独立用的系统。',line:['我可以休年假，','我的方法照常上班。'],
    quip:['一个人的工资，买到了一支队的外挂。','人有下班时间，贡献可没有。','换个人也能把事做成，是我最满意的验收。'],
    fact:'这套方法已经能交给同伴独立使用。',ask:'如果你休假一周，哪套方法还能照常运转？'}
];
const steps=[null,
  ['选个小环节试一次，记下你真正用了什么。','让一次尝试走到实际采用，留下核对结果。','试过不少次了，下一次把采纳的结果留下来。'],
  ['拆成两步，让后一步接着前一步做。','把两步接起来，在中间留一次自己的判断。','你已经多次用好单个环节，试着亲手把两步接起来。'],
  ['写下这次怎么配合的，换个输入再跑一次。','把起点、分工和验收写清楚，再完整地试跑一次。','把你反复用好的配合固定下来，留下一次试跑记录。'],
  ['请同伴独立跑完从开始到反馈的全过程。','交给同伴，先不提示，看看哪里会卡住。','把已经跑通的做法连到反馈环节，再请同伴独立验收。'],
  ['把改进方法的能力也交给下一位接手的人。']
];
const ends={speed:'对比前后各用多久。',quality:'留一份能复查的质量记录。',handoff:'记下交接时还要解释的地方。',scale:'让更多人试试你的办法。'};
const styles=['大胆晒','老板可见','低调发'];
function measure(m){
  if(!m)return null;
  const {before,after,basis}=m;
  if(![before,after].every(x=>Number.isFinite(x)&&x>=0.1&&x<=1000000)||
    !['manual','past'].includes(basis)||m.same!==true||m.checked!==true)throw Error('需同一任务、同等质量的有效分钟数，且新用时含复核与返工');
  const label=basis==='manual'?'纯手工':'原来';
  const rate=before/after;
  const value=Number(rate.toFixed(2));
  const multiple=value>1&&rate>=1.01?(Math.abs(value-rate)<1e-8?'':'约 ')+value+' 倍':'';
  const comparison=label+' '+before+' 分钟，现在 '+after+' 分钟';
  const diff=Number((before-after).toFixed(2));
  return {comparison,multiple,diff,rate,baseline:label,after,before};
}
function words(d,style=0){
  const n=d.highest,theme=themes[n];
  const i=d.move==='break'?2:d.move==='bridge'?1:0;
  let next=steps[n][i]+ends[d.focus||'quality'];
  if(n===5&&d.focus==='scale')next='愿你不在场，好的变化依然会发生。';
  const metric=n>1?measure(d.metric):null;
  const year=Number(d.year||new Date().getFullYear())+1;
  let line=theme.line,quip=theme.quip[style],proof=theme.fact;
  if(metric){
    proof=metric.comparison+'（含复核）';
    if(metric.multiple){
      line=['同样一件活儿，','我干出了 '+metric.multiple+'速。'];
      quip=[year+' 再不涨薪，天理难容。',year+' 的工资条，该你表演了。','省下 '+metric.diff+' 分钟，够我再做点喜欢的事。'][style];
    }else if(metric.diff<=0){
      line=metric.diff===0?['这次打了个平手，','下次我再来。']:['这回 AI 没赢过我，','我把返工也算上了。'];
      quip=metric.diff===0?'时间没变，下一轮再看质量。':'这次多用了 '+Math.abs(metric.diff)+' 分钟，诚实也是实力。';
    }else quip='这次省了 '+metric.diff+' 分钟。';
  } else if(n===4&&style===0)quip=year+' 再不涨薪，天理难容。';
  else if(n===5&&style===0)quip=year+'，这份工资得按团队贡献算吧？';
  if(!metric&&style===2&&n===4)line=['换个输入，再跑一次。','这是我最喜欢的验收。'];
  const prefix=d.sample?'【模拟示例】':'';
  const tag=d.score+' · '+d.type;
  const cta='长按图里的码去网页自测。';
  const basis=d.quick?'自测':'记录版';
  const caption=prefix+line.join('')+(metric?'\n'+proof+'。':'')+'\n'+quip+'\n\n我的 AI 段位（'+basis+'） '+tag+'。'+theme.ask;
  const simple=prefix+quip+'\n'+tag+'。'+theme.ask;
  return {...theme,next,caption,simple,line,cta,quip,proof,metric,style,styleName:styles[style]};
}
if(typeof module!=='undefined')module.exports={words,measure,styles};
