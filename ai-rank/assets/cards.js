'use strict';
// A single image. The browser and the optional native PNG exporter draw the same page.
function drawReport(canvas,d,w,images,entry) {
  canvas.width=1080;canvas.height=3740;
  const c=canvas.getContext('2d'),ink='#090a18',paper='#f2f1fa',gray='#53536c',light='#c5c6e0',white='#ffffff';
  const face='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC","Noto Sans SC","WenQuanYi Zen Hei",sans-serif';
  const latin='Arial,"Helvetica Neue","Liberation Sans",sans-serif';
  const accent=w.accent;
  function rect(x,y,a,b,color){c.fillStyle=color;c.fillRect(x,y,a,b);}
  function rule(x,y,r,color,h=2){rect(x,y,r-x,h,color);}
  function font(sz,bold,eng){return (bold?'bold ':'')+sz+'px '+(eng?latin:face);}
  function txt(s,x,y,size,color=ink,bold=false,max=960,align='left',eng=false){
    c.fillStyle=color;c.font=font(size,bold,eng);c.textAlign=align;c.textBaseline='middle';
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
    const dots=entry.qr,scale=Math.floor(246/dots.length),size=dots.length*scale;
    x+=Math.floor((246-size)/2);y+=Math.floor((246-size)/2);
    rect(x,y,size,size,white);
    for(let r=0;r<dots.length;r++)for(let j=0;j<dots.length;j++)if(dots[r][j]==='1')rect(x+scale*j,y+scale*r,scale,scale,'#000000');
  }
  const stamp=d.sample?'模拟示例':d.partial?'部分记录':d.project?'当前项目':'依据工作记录';
  rect(0,0,1080,canvas.height,ink);
  const long=d.score.length>4;
  c.drawImage(images[d.highest-1],long?441:411,143,759,759);
  const fade=long?252:131;
  const g=c.createRadialGradient(320,372,fade,320,372,fade+110);
  g.addColorStop(0,ink);g.addColorStop(1,'rgba(9,10,24,0)');rect(0,130,730,650,g);
  const bot=c.createLinearGradient(0,622,0,901);
  bot.addColorStop(0,'rgba(9,10,24,0)');bot.addColorStop(1,ink);
  rect(0,622,1080,285,bot);
  star(963,195,30,white);star(1008,159,9,accent);star(411,674,21,accent);
  for(const [x,y] of [[566,190],[359,605],[999,782],[714,149]])star(x,y,6,white);
  logo(87,74,accent);
  txt('我的 AI 段位',134,73,43,white,true,510);
  txt(stamp,1018,74,34,light,true,280,'right');
  rule(62,126,1018,'#3b3d51');
  txt(d.period,63,193,31,light,false,472);
  const [main,suffix]=d.score.split('.');
  c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle=white;c.font=font(239,true,true);
  c.fillText(main,48,423,284);
  if(suffix) {
    c.fillStyle=accent;c.font=font(suffix.length===1?145:suffix.length===3?92:69,true,true);
    c.fillText('.'+suffix,319,423,suffix.length===1?120:suffix.length===3?196:238);
  }
  txt(d.type,62,512,58,white,true,422);txt(w.nick,64,594,42,accent,true,340);
  rect(64,681,267,59,accent);
  txt('工资条小剧场',197,710,35,ink,true,234,'center');
  const three=w.lines.length===3,punchline=w.lines.findIndex(s=>s.startsWith('2027'));
  w.lines.forEach((s,i)=>{
    const y=three?812+93*i:849+122*i;
    txt(s,59,y,three?69:77,i>=punchline?accent:white,true,964);
  });
  // The totals and the five counts share a single score sheet.
  rect(0,1100,1080,1342,paper);
  txt('我的 AI 成绩单',60,1181,54,ink,true,620);
  txt(d.sample?'模拟数据':d.partial?'仅含可读取的记录':'按独立事项统计',1016,1181,33,gray,false,355,'right');
  rule(64,1240,1017,'#c7c7da');
  txt(String(d.total),58,1336,109,ink,true,390,'left',true);
  txt(String(d.hits),573,1336,109,ink,true,390,'left',true);
  rect(520,1281,2,160,'#c7c7da');
  txt('件独立事项',65,1432,37,gray,true,441);
  txt('件达到 L'+d.highest,578,1432,37,gray,true,434);
  rule(64,1490,1017,'#c7c7da');
  txt('五级记录',63,1554,43,ink,true,350);
  txt('每件只计最高一级',1016,1556,31,gray,false,460,'right');
  for(let i=0;i<5;i++){
    const y=1668+132*i,selected=i===d.highest-1;
    if(selected)rect(45,y-66,990,132,ink);
    else if(i&&i!==d.highest)rule(200,y-66,1017,'#d0d0e0');
    c.save();c.beginPath();c.arc(122,y,54,0,Math.PI*2);c.clip();
    rect(68,y-54,108,108,ink);c.drawImage(images[i],74,y-48,96,96);c.restore();
    txt('L'+(i+1),206,y-24,46,selected?accent:ink,true,78,'left',true);
    txt(w.levels[i],299,y-25,39,selected?white:ink,true,390);
    txt(w.descriptions[i],207,y+29,32,selected?light:gray,false,790);
    txt(d.counts[i]+' 件',1006,y-23,42,selected?accent:ink,true,244,'right');
  }
  txt(w.skill,61,2326,42,ink,true,957);
  txt(w.next,63,2397,36,gray,false,954);
  rule(64,2441,1017,'#c7c7da');
  // Keep the source sentence and the actual evidence thresholds together.
  rect(0,2442,1080,598,white);
  const source=w.source.join('');
  c.font=font(29,true,false);
  if(c.measureText(source).width<=992){
    txt(source,57,2486,29,gray,true,966);
  }else{
    txt(w.source[0],57,2468,27,gray,true,966);
    txt(w.source[1],57,2502,27,gray,true,966);
  }
  rect(48,2528,984,54,'#33344c');
  txt('等级',94,2555,26,white,true,80,'center');
  txt('人才类型',148,2555,26,white,true,175);
  txt('等级判定标准说明',345,2555,26,white,true,675);
  let top=2582;
  w.criteria.forEach((lines,i)=>{
    const h=78,center=top+h/2;
    const selected=i===d.highest-1;
    if(selected){rect(48,top,984,h,'#eae8fa');rect(48,top,7,h,'#6350c5');}
    rule(48,top+h-1,1032,'#d1d1e2');
    txt('L'+(i+1),94,center,28,selected?'#5038ab':ink,true,76,'center',true);
    txt(w.levels[i],148,center,26,ink,selected,180);
    lines.forEach((line,j)=>txt(line,345,center+(j-(lines.length-1)/2)*31,26,ink,false,675));
    top+=h;
  });
  txt('按有记录的最高等级评定，一次真实试点也算。',57,3005,26,gray,false,966);
  // The invitation stays in the same long image and carries no personal data.
  const invite=canvas.height-700;
  c.save();c.beginPath();c.rect(0,invite,1080,282);c.clip();
  c.drawImage(images[d.highest-1],715,invite-59,412,412);c.restore();
  star(651,invite+83,28,accent);star(692,invite+56,10,white);
  txt('AI 给你提速了，',58,invite+88,76,white,true,595);
  txt('工资条知道吗？',58,invite+192,78,accent,true,609);
  rect(0,invite+282,1080,418,accent);
  txt('把这份报告扔给你的 AI 搭档',56,invite+362,52,ink,true,671);
  txt('「给我也来一份！」',33,invite+452,68,ink,true,690);
  txt('安装并运行 ai-rank，用我今年的工作记录出图。',59,invite+540,33,ink,true,670);
  txt('https://github.com/'+entry.repo,59,invite+629,39,ink,true,686,'left',true);
  qr(777,invite+330);
  txt('扫码复制完整口令',900,invite+631,30,ink,true,264,'center');
}
if(typeof module!=='undefined')module.exports=drawReport;
