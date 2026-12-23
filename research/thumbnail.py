from heat import ROOT,os,json
os.environ["MPLCONFIGDIR"]=str(ROOT/".mplcache")
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Circle
m=json.loads((ROOT/"models.json").read_text())
changes=[v["annual"][-1]-v["annual"][0] for v in m.values()]
n=sum(x>0 for x in changes)
fig=plt.figure(figsize=(12.8,7.2),dpi=100,facecolor="#103f3b")
ax=fig.add_axes([0,0,1,1],xlim=(0,1280),ylim=(720,0))
ax.axis("off")
def label(x,y,s,size,color="white"):
    ax.text(x,y,s,fontsize=size,color=color,weight="bold",va="center")
label(90,125,"HEATWISE    /    1991–2020",23,"#a4e0ce")
label(86,265,"Extreme heat",53)
label(86,365,"grew likelier",53)
label(90,485,f"in {n} of {len(m)} cities",39,"#ffd28c")
label(90,590,"Modelled trends  •  NASA POWER",19)
for i,v in enumerate(sorted(changes,reverse=True)):
    ax.add_patch(Circle((860+(i%3)*115,185+i//3*115),46,color="#ffae5c" if v>0 else "#96dace"))
fig.savefig(ROOT.parent/"thumbnail"/"HeatWise.png")
