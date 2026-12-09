"""Recompute all summary measures strictly from exported trial and input records."""
import csv, math, statistics as st, sys
from pathlib import Path
for path in map(Path,sys.argv[1:] or sorted(Path('samples').glob('*.csv'))):
    with path.open(encoding='utf-8-sig',newline='') as stream:
        rows=list(csv.DictReader(stream))
    def pairs(kind):
        return {r['key']:r['value'] for r in rows if r['record_type']==kind}
    cut=float(pairs('config')['lapse'])
    times=[]
    for r in rows:
        if r['record_type']!='trial':continue
        if r['outcome']=='timeout':times.append(30000.)
        if r['outcome']=='response':
            rt=float(r['end_ms'])-float(r['onset_ms'])
            assert math.isclose(rt,float(r['rt_ms']),abs_tol=1e-6)
            times.append(rt)
    times.sort()
    n=len(times)
    k=math.ceil(n/10)
    fs=sum(r['record_type']=='input_event' and r['outcome'].startswith('false_start') for r in rows)
    lapses=sum(rt>=cut for rt in times)
    expected=dict(valid_n=n,false_starts=fs,lapses=lapses,lapses_500=sum(rt>=500 for rt in times),
        mean_rt_ms=st.mean(times) if n else None,median_rt_ms=st.median(times) if n else None,
        mean_speed=st.mean(1000/t for t in times) if n else None,lapse_rate=lapses/n if n else None,
        fastest10_ms=st.mean(times[:k]) if n else None,slowest10_speed=st.mean(1000/t for t in times[-k:]) if n else None,
        performance_pct=(100-100*(lapses+fs)/(n+fs)) if n+fs else None)
    actual=pairs('metric')
    assert expected.keys()==actual.keys()
    for key,v in expected.items():
        assert (actual[key]=='' if v is None else math.isclose(v,float(actual[key]),abs_tol=1e-7)),(key,v,actual[key])
    print(path.name, n,'valid RTs;',len(expected),'metrics reproduced')
