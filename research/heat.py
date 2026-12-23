from download_training import ROOT, RAW, DATES, requests_for_roster, validate
from urllib.parse import parse_qs, urlsplit
import csv, json, os
import numpy as np

def read(body, url, dates):
    doc = json.loads(body)
    q = parse_qs(urlsplit(url).query)
    h = doc["header"]
    coords = doc["geometry"]["coordinates"]
    for i, k in enumerate(["longitude","latitude"]):
        if abs(coords[i]-float(q[k][0])) > .001:
            raise ValueError("Unexpected point")
    values = doc["properties"]["parameter"]["T2M_MAX"]
    if (h["start"],h["end"],h["time_standard"],doc["parameters"]["T2M_MAX"]["units"]) != (
            dates[0], dates[-1], "LST", "C") or sorted(values)!=dates:
        raise ValueError("Check dates and units")
    t = np.array([values[d] for d in dates],float)
    t[t==h["fill_value"]] = np.nan
    if np.nanmax(abs(t))>70 or not np.isfinite(t).any():
        raise ValueError("Review temperature range")
    return t

def clean():
    os.environ["MPLCONFIGDIR"]=str(ROOT/".mplcache")
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    fig, axes = plt.subplots(4,3,figsize=(12,10),layout="constrained")
    dates=sorted(DATES)
    with (ROOT/"daily.csv").open("w",newline="") as f:
        out=csv.writer(f)
        out.writerow(["city","date","max_C"])
        for ax,(city,url) in zip(axes.flat,requests_for_roster().items()):
            body=(RAW/(city+".json")).read_bytes()
            validate(body)
            t=read(body,url,dates)
            print(city,np.isfinite(t).sum(),np.nanmin(t),np.nanmax(t))
            out.writerows((city,d,v) for d,v in zip(dates,t) if np.isfinite(v))
            years=np.arange(1991,2021)
            y=np.array([int(d[:4]) for d in dates])
            ax.plot(years,[np.nanmean(t[y==i]) for i in years],color="#00685b")
            ax.set_title(city.replace("_"," ").title())
            ax.grid(alpha=.2)
    fig.suptitle("Annual mean of daily maximum temperatures (°C) • NASA POWER • local scales")
    fig.savefig(ROOT/"temperatures.png")

if __name__=="__main__":
    clean()
