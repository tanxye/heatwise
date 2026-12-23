"""Export calendar-day summaries only, from the validated training CSV."""
import csv,json,hashlib
from collections import defaultdict
from pathlib import Path
root=Path(__file__).resolve().parent
source=root/'daily.csv'
assert hashlib.sha256(source.read_bytes()).hexdigest()==json.loads((root/'freeze.json').read_text())['hashes']['daily.csv']
groups=defaultdict(lambda:defaultdict(list))
with source.open() as f:
    for row in csv.DictReader(f):
        assert 1991<=int(row['date'][:4])<=2020
        groups[row['city']][row['date'][4:]].append(float(row['max_C']))
out={}
for city,calendar in groups.items():
    assert len(calendar)==366
    out[city]=[]
    for day,values in sorted(calendar.items()):
        assert len(values)==(8 if day=='0229' else 30)
        out[city].append([round(sum(values)/len(values),4),len(values)]+[sum(v>=k for v in values) for k in range(0,46)])
assert len(out)==12
(root.parent/'app'/'calendar.json').write_text(json.dumps(out,separators=(',',':')))
print('Singapore July 15-22 at 30 C',sum(v[32] for v in out['singapore'][196:204]),'of 240')
