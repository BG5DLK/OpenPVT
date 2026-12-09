'use strict';
const protocols = {
  classic: {id:'PVT10-1', duration:600000, min:2000, max:10000, lapse:500, step:1000},
  brief: {id:'PVTB-1', duration:180000, min:1000, max:4000, lapse:355, step:1}
};
function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525,state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
class Session {
  constructor(protocol, seed, start) {
    this.p = protocol;
    this.seed = seed;
    this.random = randomGenerator(seed);
    this.start = start;
    this.end = start + protocol.duration;
    this.rows = [];
    this.events = [];
    this.frames = [];
    this.wait(start);
  }
  wait(t) {
    this.phase = 'waiting';
    this.anchor = t;
    this.due = t + this.p.min + this.p.step*Math.floor(this.random()*(1+(this.p.max-this.p.min)/this.p.step));
    this.onset = null;
  }
  finish(t,reason) {
    if (this.phase === 'done') return;
    if (this.onset !== null) this.record('censored', null, t);
    this.phase = 'done';
    this.reason = reason;
    this.stop = t;
  }
  record(outcome, rt, t) {
    this.rows.push({idx:this.rows.length+1,planned_ms:this.due,onset_ms:this.onset,
      end_ms:t,rt_ms:rt,outcome});
  }
  settle(t) {
    this.onset=null;
    if(t>=this.end) this.finish(t,'deadline');
    else this.wait(t);
  }
  advance(t, frame=false) {
    if (this.phase === 'done') return;
    if (this.onset !== null && this.onset+30000 <= t) {
      this.record('timeout',30000,this.onset+30000);
      this.feedback = '超时';
      this.settle(t);
    }
    if (this.phase==='done') return;
    if (frame && this.phase==='waiting' && t>=this.due) {
      this.phase='stimulus';
      this.onset=t;
    }
  }
  input(raw, t, handled, source, ignored='') {
    const priorOnset=this.onset;
    const closing=priorOnset!==null && handled>=priorOnset+30000;
    if (!closing || ignored || !Number.isFinite(t) || t<priorOnset || t>=priorOnset+30000) this.advance(handled);
    const e={raw_ms:raw,event_ms:t,handled_ms:handled,source,outcome:ignored};
    this.events.push(e);
    if (ignored) return;
    if (Number.isFinite(t) && t<this.anchor && t<=handled) {
      const prior=this.rows.findLast(r=>r.outcome==='timeout' && r.onset_ms<=t && t<r.end_ms);
      if (prior) {
        prior.outcome='timing_conflict';
        prior.rt_ms=null;
      }
    }
    if (!Number.isFinite(t) || t>handled || t<this.start) e.outcome='invalid_timestamp';
    else if ((closing && this.onset!==priorOnset) || this.phase==='done' || t<this.anchor) e.outcome='late_delivery';
    else if (this.onset!==null && t<this.onset) e.outcome='late_delivery';
    else if (this.onset===null) {
      e.outcome='false_start_wait';
      this.feedback='FS';
      if (t<this.end) this.wait(t);
    }
    else {
      const rt=t-this.onset;
      e.outcome=rt<100?'false_start_rt':'response';
      this.record(e.outcome,rt,t);
      this.feedback=rt<100?'FS':String(Math.round(rt));
      this.settle(t);
    }
  }
}
function metrics(run) {
  const values=run.rows.filter(r=>['response','timeout'].includes(r.outcome)).map(r=>r.rt_ms).sort((a,b)=>a-b);
  const n=values.length;
  const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
  const inverse=x=>1000/x;
  const tail=Math.ceil(n/10);
  const fs=run.events.filter(e=>['false_start_wait','false_start_rt'].includes(e.outcome)).length;
  const lapses=values.filter(x=>x>=run.p.lapse).length;
  return {valid_n:n,false_starts:fs,lapses,lapses_500:values.filter(x=>x>=500).length,
    lapse_rate:n?lapses/n:null,median_rt_ms:n?(values[(n-1)>>1]+values[n>>1])/2:null,
    mean_rt_ms:mean(values),mean_speed:mean(values.map(inverse)),fastest10_ms:mean(values.slice(0,tail)),
    slowest10_speed:mean(values.slice(n-tail).map(inverse)),
    performance_pct:n+fs?100*(n-lapses)/(n+fs):null};
}
function csv(run, meta) {
  const rows=[];
  const pairs=(type,obj)=>Object.entries(obj).forEach(([key,value])=>rows.push({record_type:type,key,value}));
  pairs('metadata',meta);
  pairs('config',{...run.p,seed:run.seed,feedback_ms:1000,timeout_ms:30000});
  pairs('session_event',{start_ms:run.start,stop_ms:run.stop,reason:run.reason});
  for(const [type,items] of [['trial',run.rows],['input_event',run.events],['raf_frame',run.frames]])
    for(const item of items) rows.push({record_type:type,...item});
  pairs('quality',{partial:run.reason!=='deadline',frame_gaps:run.frames.length,
    timing_flags:run.events.filter(e=>['late_delivery','invalid_timestamp'].includes(e.outcome)).length,
    clinical_status:'unvalidated'});
  pairs('metric',metrics(run));
  const cols='record_type,key,value,idx,planned_ms,onset_ms,end_ms,rt_ms,outcome,raw_ms,event_ms,handled_ms,source,gap_ms'.split(',');
  const escape=v=>'"'+String(v??'').replaceAll('"','""')+'"';
  return [cols.join(','),...rows.map(r=>cols.map(k=>escape(r[k])).join(','))].join('\r\n')+'\r\n';
}
if(typeof module!=='undefined' && module.exports) module.exports={protocols,Session,metrics,csv,randomGenerator};
