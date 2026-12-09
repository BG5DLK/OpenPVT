const assert=require('node:assert/strict');
const fs=require('node:fs');
const {protocols,Session,metrics,csv,randomGenerator}=require('../src/core.js');
for(const [name,p] of Object.entries(protocols)) {
  let episodes=0, faults=0;
  for(let seed=1;seed<=500;seed++){
    const rng=randomGenerator(seed+90512);
    const run=new Session(p,seed,0);
    while(run.phase!=='done'){
      const delay=run.due-run.anchor;
      assert.ok(delay>=p.min && delay<=p.max && (delay-p.min)%p.step===0);
      if(rng()<.08 && run.anchor<run.end){
        const t=run.anchor+1;
        run.input(t,t,t,'keyboard');
        assert.equal(run.events.at(-1).outcome,'false_start_wait');
      }
      const onset=run.due+Math.floor(rng()*83);
      run.advance(onset,true);
      assert.equal(run.onset,onset);
      if(rng()<.22){
        const cases=[[NaN,'invalid_timestamp'],[onset+900,'invalid_timestamp'],[onset-1,'late_delivery']];
        const [raw,expected]=cases[Math.floor(rng()*cases.length)];
        run.input(raw,raw,onset,'keyboard');
        assert.equal(run.events.at(-1).outcome,expected);
        assert.equal(run.phase,'stimulus');
        faults++;
      }
      if(rng()<.04)run.advance(onset+30000);
      else{
        const rt=[0,99,100,354,355,499,500,29999,Math.floor(120+rng()*1000)][Math.floor(rng()*9)];
        run.input(onset+rt,onset+rt,onset+rt,'keyboard');
      }
      episodes++;
      assert.ok(run.rows.length<800);
    }
    const m=metrics(run);
    assert.ok(run.stop>=p.duration && run.stop<=p.duration+p.max+30200);
    assert.equal(m.valid_n,run.rows.filter(r=>r.rt_ms>=100).length);
    assert.ok(m.performance_pct>=0 && m.performance_pct<=100);
    if(seed===10)fs.writeFileSync('samples/'+name+'.csv',csv(run,{version:'1.0.0',schema:'1.0',synthetic:true}));
  }
  console.log(name, '500 complete sessions;',episodes,'stimuli;',faults,'random fault injections');
  for(const rt of [99,100,354,355,499,500,29999,30000]){
    const run=new Session(p,11,0),t=run.due;
    run.advance(t,true);run.input(t+rt,t+rt,t+rt,'keyboard');
    assert.equal(metrics(run).lapses,Number(rt>=p.lapse));
    assert.equal(metrics(run).false_starts,Number(rt<100));
    assert.equal(run.rows[0].outcome,rt===30000?'timeout':rt<100?'false_start_rt':'response');
  }
  const empty=new Session(p,1,0);
  empty.finish(0,'operator');
  assert.equal(metrics(empty).mean_speed,null);
}
for(const p of Object.values(protocols)){
  const a=new Session(p,42,0),t=a.due;
  a.advance(t,true);
  a.input(t+150,t+150,t+30001,'keyboard');
  assert.equal(metrics(a).median_rt_ms,150);
  const b=new Session(p,42,0);
  b.advance(t,true);
  b.advance(t+30001,true);
  b.input(t+150,t+150,t+30002,'keyboard');
  assert.equal(b.rows[0].outcome,'timing_conflict');
  assert.equal(metrics(b).valid_n,0);
}
console.log('Delayed delivery before and after timeout settlement passed for both protocols');
