"""Read-only experiment. argv: root cache mode. Nothing in the project is written."""
import sys,json
from pathlib import Path
root,cache,mode=Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3]
sys.path.insert(0,str(root/"src"))
import yaml,numpy as np,pandas as pd
from livability import build,forecast,sources
cfg=yaml.safe_load((root/"config.yaml").read_text(encoding="utf-8")); C=list(cfg["countries"]); W=cfg["pillar_weights"]
obs,_=sources.collect(C,cache); lim=json.loads((root/"config/goalposts.json").read_text())["limits"]; Y=2025
def table(o,l): return build.score_table(build.pillar_table(build.fill(o,Y),l,C,Y),W)
base=table(obs,lim)
if mode=="carry": build.CARRY_YEARS=60
if mode=="drop":
    last=obs.dropna().groupby(["iso3","indicator"])["year"].max(); stale=last[last+3<Y]
    scored=[k for k in stale.index if build.INDICATORS[k[1]].pillar]
    print("country/indicator pairs dropped",len(scored)); obs=obs[~pd.MultiIndex.from_frame(obs[["iso3","indicator"]]).isin(scored)]
if mode=="real":
    kd={}
    for old,new in(("NY.GDP.PCAP.PP.CD","NY.GDP.PCAP.PP.KD"),("NY.GNP.PCAP.PP.CD","NY.GNP.PCAP.PP.KD")):
        u=sources.WORLD_BANK.format(codes=";".join(C),code=new)+f"?format=json&per_page=20000&date=2000:2026"
        rows=sources.parse_world_bank(json.loads(sources.download(u,cache/f"kd_{new}.json")),old); print(new,len(rows),"rows",len({r[0] for r in rows}),"countries; was",(obs.indicator==old).sum())
        obs=pd.concat([obs[obs.indicator!=old],pd.DataFrame(rows,columns=obs.columns)])
    lim={**lim,**{k:v for k,v in build.goalposts_for(build.INDICATORS,obs).items() if k.startswith("NY.")}}
t=table(obs,lim)
def d(x,a,b): return (x["overall"].xs(b,level="year")-x["overall"].xs(a,level="year")).dropna()
g=d(t,2024,2025); r=t["rank"].xs(Y,level="year"); rb=base["rank"].xs(Y,level="year"); dr=(r-rb).abs().dropna()
print("MODE",mode,"ranked",r.notna().sum(),"| 2024-25 change mean",round(g.mean(),2),">1pt",(g.abs()>1).sum(),">3pt",list(g[g.abs()>3].round(2).items()),"IND",round(g.get("IND",np.nan),2))
print(" vs published 2025: ranks moved",(dr>0).sum(),"max",dr.max(),dr.nlargest(4).to_dict())
if mode in("base","real"):
    for x,n in((base,"published"),(t,"this")): 
        q=d(x,2000,2024); print(" 2000-24 mean overall gain",n,round(q.mean(),2),"economy pillar",round((x["economy"].xs(2024,level="year")-x["economy"].xs(2000,level="year")).mean(),2))
f=build.fill(obs,Y); f=f[(f.year==Y)&f.indicator.map(lambda c:build.INDICATORS[c].pillar is not None)]
lastreal=obs.dropna().groupby(["iso3","indicator"])["year"].max(); age=pd.Series([Y-lastreal[(a,b)] for a,b in zip(f.iso3,f.indicator)])
print(" 2025 values",len(f),"age max",age.max(),"older than 3y",(age>3).sum(),"older than 5y",(age>5).sum(),"older than 10y",(age>10).sum())
e=forecast.backtest(obs,lim,C,W,Y); print(" MAE",e.assign(a=e.error.abs()).groupby("method").a.mean().round(3).to_dict())
u=e[e.method=="ridge"]; print(" coverage",forecast.coverage(u)," bias (actual-forecast) by horizon",u.groupby("horizon").error.mean().round(2).to_dict())
parts={}
for (o,h),gr in u.groupby(["origin","horizon"]):
    k=u[(u.horizon==h)&(u.origin+h<=o)]
    if len(k): lo,hi=np.percentile(k.error,[10,90]); parts.setdefault(o+h,[]).extend(gr.error.between(lo,hi))
print(" coverage by target year",{y:(round(float(np.mean(v)),2),len(v)) for y,v in sorted(parts.items())})
