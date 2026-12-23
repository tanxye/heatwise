from heat import ROOT,json,np
m=json.loads((ROOT/"models.json").read_text())
r=json.loads((ROOT/"results.json").read_text())
assert len(r)==12 and all(x["n"]==1826 for x in r.values())
for i in range(2):
    s=[x["scores"][i] for x in r.values()]
    print(sum(x["log"] for x in s),np.mean([x["brier"] for x in s]),np.mean([x["gap"] for x in s]))
    assert all(sum(b[1] for b in x["bins"])==1826 for x in s)
print("log wins",sum(x["scores"][1]["log"]>x["scores"][0]["log"] for x in r.values()))
delta=[sum(x["years"][j][1]["log"]-x["years"][j][0]["log"] for x in r.values())/(12*(366 if j==3 else 365)) for j in range(5)]
print(delta)
for k,v in m.items():
    v.update(r[k])
    del v["years"]
    v["q"]=[round(x,4) for x in v["q"]]
(ROOT.parent/"app"/"heat.json").write_text(json.dumps(dict(cities=m,delta=delta),separators=(",",":")))
