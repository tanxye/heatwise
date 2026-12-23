from heat import ROOT, np, csv, json, requests_for_roster
from datetime import date
import os
os.environ["MPLCONFIGDIR"]=str(ROOT/".mplcache")

def calendar(dates):
    years=np.array([int(d[:4]) for d in dates])
    days=np.array([59.5 if d[4:]=="0229" else date(2001,int(d[4:6]),int(d[6:])).timetuple().tm_yday for d in dates])
    return years,days

def design(y,d):
    phase=2*np.pi*d/365.25
    return np.column_stack([np.ones(len(d)),np.broadcast_to((y-2005.5)/10,d.shape),np.sin(phase),np.cos(phase)])

def prob(x,b):
    return 1/(1+np.exp(-(x@b)))

def fit(x,z):
    b=np.zeros(4)
    for _ in range(40):
        p=prob(x,b)
        step=np.linalg.solve((x.T*(p*(1-p)))@x,x.T@(z-p))
        b+=step
        if max(abs(step))<1e-10:
            return b
    raise ValueError("No convergence")

def lookup(a,d):
    return np.interp(d,np.arange(1,366),a)

def train():
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    with (ROOT/"daily.csv").open() as f:
        rows=list(csv.DictReader(f))
    models={}
    grid=np.arange(1,366)
    years=np.arange(1991,2021)
    fig,axes=plt.subplots(4,3,figsize=(12,10),sharey=True,layout="constrained")
    for ax,c in zip(axes.flat,requests_for_roster()):
        r=[v for v in rows if v["city"]==c]
        y,d=calendar([v["date"] for v in r])
        t=np.array([float(v["max_C"]) for v in r])
        groups=[np.flatnonzero((d!=59.5)&(abs((d-i+182)%365-182)<=7)) for i in grid]
        assert all(len(g)==450 for g in groups)
        q=np.array([np.quantile(t[g],.9) for g in groups])
        z=(t>lookup(q,d)).astype(float)
        counts=[int(z[g].sum()) for g in groups]
        x=design(y,d)
        b=fit(x,z)
        def annual(year,b):
            return prob(design(year,grid),b).mean()
        def change(b):
            return annual(2020,b)-annual(1991,b)
        sensitivity=[change(fit(x[y!=i],z[y!=i])) for i in years]
        observed=[z[y==i].mean() for i in years]
        trend=[annual(i,b) for i in years]
        models[c]=dict(q=q.tolist(),counts=counts,b=b.tolist(),annual=trend,
                       observed=observed,range=[min(sensitivity),max(sensitivity)])
        print(c,round(100*change(b),2),round(100*min(sensitivity),2),round(100*max(sensitivity),2))
        ax.bar(years,np.multiply(observed,100),color="#8accc3")
        ax.plot(years,np.multiply(trend,100),color="#943e12")
        ax.set_title(c.replace("_"," ").title())
    fig.suptitle("Extreme days (%) • observed bars and fitted annual probabilities • NASA POWER")
    fig.savefig(ROOT/"events.png")
    (ROOT/"models.json").write_text(json.dumps(models,allow_nan=False))

if __name__=="__main__":
    train()
