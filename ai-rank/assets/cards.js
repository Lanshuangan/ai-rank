'use strict';
function drawCard(canvas,d,w,image,number,entry) {
  canvas.width=1080;canvas.height=1440;
  const c=canvas.getContext('2d'),ink='#090a18',paper='#f2f1fa',gray='#52516b',light='#c5c6e0',white='#ffffff';
  const face='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC","Noto Sans SC","WenQuanYi Zen Hei",sans-serif';
  const latin='Arial,"Helvetica Neue","Liberation Sans",sans-serif';
  const accent=w.accent;
  function rect(x,y,a,b,color){c.fillStyle=color;c.fillRect(x,y,a,b);}
  function rule(x,y,r,color,h=2){rect(x,y,r-x,h,color);}
  function font(sz,bold,eng){return (bold?'bold ':'')+sz+'px '+(eng?latin:face);}
  function txt(s,x,y,size,color=ink,bold=false,max=960,align='left',eng=false){
    c.fillStyle=color;c.font=font(size,bold,eng);
    c.textAlign=align;c.textBaseline='middle';
    c.fillText(String(s),x,y,max);
  }
  function star(x,y,r,color){
    c.beginPath();c.moveTo(x,y-r);
    c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r);
    c.quadraticCurveTo(x,y,x-r,y);c.quadraticCurveTo(x,y,x,y-r);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function logo(x,y,color){
    c.save();c.translate(x,y);
    for(let i=0;i<6;i++){rect(-3.6,-27,7.2,54,color);c.rotate(Math.PI/6);}
    c.restore();
  }
  function qr(x,y){
    const dots=entry.qr,scale=Math.floor(212/dots.length),size=dots.length*scale;
    x+=Math.floor((212-size)/2);y+=Math.floor((212-size)/2);
    rect(x,y,size,size,white);
    for(let r=0;r<dots.length;r++)for(let j=0;j<dots.length;j++)if(dots[r][j]==='1')rect(x+scale*j,y+scale*r,scale,scale,'#000000');
  }
  const stamp=d.sample?'模拟示例':d.quick?'本人自测':d.partial?'部分记录':d.project?'当前项目':'记录精评';
  const meta=d.quick?'网页自测  ·  本人自述，未查历史':d.tool+'  ×  '+d.model+'  ·  非官方认证';
  const isDark=number===1,fg=isDark?white:ink;
  const signal=d.quick?'按一次真实经历自测':d.total?d.total+' 件独立事项   /   '+d.hits+' 件达到 L'+d.highest:'还缺一次实际采用记录';
  const metric=w.metric;
  rect(0,0,1080,1440,isDark?ink:paper);
  if(isDark){
    const long=d.score.length>4;
    c.drawImage(image,long?441:411,143,759,759);
    const fade=long?252:131;
    const g=c.createRadialGradient(320,372,fade,320,372,fade+110);
    g.addColorStop(0,ink);g.addColorStop(1,'rgba(9,10,24,0)');rect(0,130,730,650,g);
    const bot=c.createLinearGradient(0,669,0,901);
    bot.addColorStop(0,'rgba(9,10,24,0)');bot.addColorStop(1,ink);
    rect(0,669,1080,235,bot);
    star(963,195,30,white);star(1008,159,9,accent);star(411,706,21,accent);
    for(const [x,y] of [[566,190],[359,605],[244,731],[999,782],[714,149]])star(x,y,6,white);
  }
  logo(87,74,isDark?accent:ink);
  txt(isDark?'我的 AI 段位':d.quick?'我的 AI 自测单':'我的 AI 成绩单',134,73,43,fg,true,470);
  rect(649,48,150,52,isDark?'#2a2b3f':'#dfdeef');
  txt(stamp,724,73,30,fg,true,136,'center');
  txt(isDark?'01  /  02':'02  /  02',1018,74,34,fg,true,178,'right',true);
  rule(62,126,1018,isDark?'#3b3d51':'#c6c5d8');
  if(isDark){
    txt(d.period,63,193,31,light,false,472);
    const [main,suffix]=d.score.split('.');
    c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle=white;c.font=font(239,true,true);
    c.fillText(main,48,423,284);
    if(suffix) {
      c.fillStyle=accent;c.font=font(suffix.length===1?145:suffix.length===3?92:69,true,true);
      c.fillText('.'+suffix,319,423,suffix.length===1?120:suffix.length===3?196:238);
    }
    txt(d.type,62,512,58,white,true,422);txt(w.nick,64,594,42,accent,true,340);
    rule(66,710,151,accent,8);
    txt(w.line[0],60,811,72,white,true,932);
    txt(w.line[1],60,915,78,white,true,958);
    txt(metric?w.proof:signal,65,1018,38,light,false,948);
    txt(w.quip,61,1113,52,accent,true,958);
  }else{
    txt(d.score,57,223,99,ink,true,472,'left',true);
    txt(d.type,1017,216,54,ink,true,465,'right');
    txt(w.skill,65,320,40,ink,true,949);
    txt(d.quick?'我走到了这一步':signal,65,402,32,gray,false,705);
    txt(d.quick?'自述版':'每件只计一次',1014,402,30,gray,false,222,'right');
    const desc=['还没看到采用记录','实际用上了一项成果','拆开任务，再接起成果','改了分工，跑通全程','建成系统，团队能独立用'];
    const types=['传统工作者','AI 辅助型','AI 协作型','AI 原生型','AI 系统构建型'];
    for(let j=0;j<5;j++){
      const y=476+79*j,sel=j===d.highest-1;
      if(sel)rect(47,y-40,986,80,ink);
      else if(j!==d.highest)rule(63,y-40,1018,'#d3d2e3');
      txt('L'+(j+1),69,y,39,sel?accent:gray,true,82,'left',true);
      txt(types[j],170,y,37,sel?white:ink,sel,281);
      txt(desc[j],467,y,33,sel?white:gray,false,362);
      txt(d.quick?(sel?'到这了':''):d.counts[j]+' 件',1009,y,35,sel?accent:ink,true,151,'right');
    }
    rule(63,833,1018,'#c6c5d8');
    if(metric){
      const diff=metric.diff;
      txt(diff===0?'这次用时打平':diff>0?'这一次，省了 '+diff+' 分钟':'多花了 '+Math.abs(diff)+' 分钟，我也认。',63,912,48,ink,true,956);
      txt(w.proof+'。',64,987,37,gray,false,954);
    }else{
      txt('我的隐藏技能',62,912,43,ink,true);
      txt(w.proof,64,987,38,gray,false,949);
    }
    rect(49,1051,981,106,'#e1e0f6');
    txt(w.next,66,1103,34,ink,true,947);
  }
  rule(64,1182,1016,isDark?'#3b3d51':'#c6c5d8');
  qr(807,1203);
  txt('长按识别，网页自测',61,1255,44,isDark?white:ink,true,700);
  txt('想按记录精评？扫码安装 Skill',64,1320,34,isDark?accent:gray,true,685);
  txt(meta,64,1384,28,isDark?light:gray,false,702);
}
if(typeof module!=='undefined')module.exports=drawCard;
