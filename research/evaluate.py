"""Freeze first. A single evaluation run saves raw data and aggregate scores."""
from train import ROOT, np, json, calendar, design, lookup, prob, requests_for_roster, date
from heat import read
from datetime import timedelta, datetime, timezone
from urllib.request import urlopen
import hashlib, time, sys

def score(z,p):
    a=np.clip(p,1e-12,1-1e-12)
    bins=[]
    for k in range(20):
        mask=np.minimum(19,np.floor(20*p))==k
        if mask.any():
            bins.append([k,int(mask.sum()),p[mask].mean(),z[mask].mean()])
    return dict(log=float(np.where(z,np.log10(a),np.log10(1-a)).sum()),
                brier=((p-z)**2).mean(),gap=sum(n*abs(u-v) for _,n,u,v in bins)/len(z),bins=bins)

def digest(body):
    return hashlib.sha256(body).hexdigest()

def run():
    files=["RESEARCH-DESIGN.md","download_training.py","heat.py","train.py","models.json","evaluate.py","protocol.md","daily.csv"]
    hashes={f:digest((ROOT/f).read_bytes()) for f in files}
    lock=ROOT/"freeze.json"
    if sys.argv[1:]==["freeze"]:
        with lock.open("x") as f:
            json.dump(dict(utc=datetime.now(timezone.utc).isoformat(),hashes=hashes),f,indent=2)
        return
    if sys.argv[1:]!=["once"] or json.loads(lock.read_text())["hashes"]!=hashes:
        raise ValueError("Check freeze")
    dest=ROOT/"raw"/"evaluation"
    dest.mkdir()
    models=json.loads((ROOT/"models.json").read_text())
    dates=[(date(2021,1,1)+timedelta(days=i)).strftime("%Y%m%d") for i in range(1826)]
    results={}
    for city,url in requests_for_roster().items():
        url=url.replace("19910101","20210101").replace("20201231","20251231")
        for attempt in range(4):
            try:
                with urlopen(url,timeout=120) as response:
                    body=response.read()
                break
            except OSError:
                if attempt==3:
                    raise
                time.sleep(4*(attempt+1))
        (dest/(city+".json")).write_bytes(body)
        (dest/(city+".meta.json")).write_text(json.dumps(dict(url=url,sha256=digest(body),utc=datetime.now(timezone.utc).isoformat())))
        t=read(body,url,dates)
        valid=np.isfinite(t)
        y,d=calendar(np.array(dates)[valid])
        m=models[city]
        z=(t[valid]>lookup(m["q"],d)).astype(float)
        ps=[lookup(m["counts"],d)/450,prob(design(y,d),m["b"])]
        results[city]=dict(n=len(z),events=int(z.sum()),scores=[score(z,p) for p in ps],
            years=[[score(z[y==i],p[y==i]) for p in ps] for i in range(2021,2026)])
        print(city,len(z),flush=True)
        time.sleep(1)
    (ROOT/"results.json").write_text(json.dumps(results,allow_nan=False))

if __name__=="__main__":
    run()
