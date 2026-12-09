'use strict';
const el=id=>document.getElementById(id);
let run,lastFrame,frameId,meta,audio;
function timeoutSignal() {
  if(audio?.state!=='running') return;
  const tone=audio.createOscillator(), gain=audio.createGain();
  tone.frequency.value=650; gain.gain.value=.045;
  tone.connect(gain);gain.connect(audio.destination);
  tone.onended=()=>{tone.disconnect();gain.disconnect()};
  tone.start();tone.stop(audio.currentTime+.20);
}
const labels={valid_n:'有效反应数（含超时）',false_starts:'提前反应数',lapses:'迟缓次数',lapses_500:'≥500 ms 次数',lapse_rate:'迟缓比例',median_rt_ms:'反应时中位数（ms）',mean_rt_ms:'平均反应时（ms）',mean_speed:'平均反应速度（1/s）',fastest10_ms:'最快 10% 平均反应时（ms）',slowest10_speed:'最慢 10% 平均反应速度（1/s）',performance_pct:'表现分数（%）'};
function report() {
  cancelAnimationFrame(frameId);
  el('task').hidden=true;
  el('result').hidden=false;
  el('summary').textContent=el('protocol').selectedOptions[0].text+' · '+({deadline:'完整施测',operator:'手动结束 · 部分记录',hidden:'页面隐藏 · 部分记录',blur:'窗口失焦 · 部分记录'}[run.reason]);
  el('values').replaceChildren();
  const stats=metrics(run);
  for(const [key,v] of ['mean_speed','lapses','median_rt_ms','false_starts','valid_n','performance_pct','mean_rt_ms','fastest10_ms','slowest10_speed','lapse_rate',...(run.p===protocols.brief?['lapses_500']:[])].map(key=>[key,stats[key]])) {
    const row=el('values').insertRow();
    row.insertCell().textContent=labels[key];
    row.insertCell().textContent=v===null?'—':key==='lapse_rate'?(100*v).toFixed(1)+'%':Number.isInteger(v)?v:v.toFixed(2);
  }
  el('quality').textContent='超过 50 ms 的帧间隔 '+run.frames.length+' 次。计时基于浏览器，指标供研究使用。';
}
function tick() {
  const t=performance.now();
  if(t-lastFrame>50) run.frames.push({event_ms:t,gap_ms:t-lastFrame});
  lastFrame=t;
  const prior=run.rows.length;
  run.advance(t,true);
  if(run.rows[prior]?.outcome==='timeout') timeoutSignal();
  if(run.phase==='done') return report();
  el('counter').textContent=run.phase==='stimulus'?String(Math.floor(t-run.onset)):t-run.anchor<1000?run.feedback||'':'';
  frameId=requestAnimationFrame(tick);
}
el('start').onclick=()=>{
  el('setup').hidden=true;
  el('task').hidden=false;
  el('counter').textContent='';
  document.activeElement.blur();
  try {
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(Audio) {audio??=new Audio();audio.resume().catch(()=>{});}
  } catch {}
  lastFrame=performance.now();
  run=new Session(protocols[el('protocol').value],crypto.getRandomValues(new Uint32Array(1))[0],lastFrame);
  meta={version:'1.0.0',schema:'1.0',session_id:crypto.getRandomValues(new Uint32Array(4)).join('-'),time_origin_utc_ms:performance.timeOrigin,user_agent:navigator.userAgent};
  frameId=requestAnimationFrame(tick);
};
function stop(reason) {
  if(!run || run.phase==='done')return;
  const t=performance.now();
  run.advance(t);
  run.finish(t,reason);
  report();
}
el('stop').onclick=()=>stop('operator');
window.addEventListener('blur',()=>stop('blur'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('hidden')});
function respond(e) {
  if(!run||run.phase==='done'||e.target===el('stop'))return;
  const key=e.type==='keydown';
  const ignored=key?(e.code!=='Space'?'other_key':e.repeat?'repeat':''):(e.button!==0||!e.isPrimary?'secondary':'');
  if(!ignored)e.preventDefault();
  const t=performance.now();
  const raw=e.timeStamp;
  run.input(raw,raw<=0?NaN:raw>1e12?raw-performance.timeOrigin:raw,t,key?'keyboard':e.pointerType,ignored);
  if(run.phase==='done')report();
}
document.addEventListener('keydown',respond);
el('task').addEventListener('pointerdown',respond);
el('download').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff',csv(run,meta)],{type:'text/csv;charset=utf-8'}));
  a.download='OpenPVT_'+run.p.id+'_'+meta.session_id+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
el('print').onclick=()=>window.print();
el('again').onclick=()=>{el('result').hidden=true;el('setup').hidden=false;el('start').focus()};
