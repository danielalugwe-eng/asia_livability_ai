"""Read-only follow-up. argv: root cache mode(evaluation|undp)."""
import sys,json,csv,io,re
from pathlib import Path
root,cache,mode=Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3]
sys.path.insert(0,str(root/"src"))
import yaml,numpy as np,pandas as pd
from livability import build,forecast,sources
cfg=yaml.safe_load((root/"config.yaml").read_text(encoding="utf-8")); C=list(cfg["countries"]); W=cfg["pillar_weights"]
obs,_=sources.collect(C,cache); lim=json.loads((root/"config/goalposts.json").read_text())["limits"]; Y=2025
table=lambda o,l: build.score_table(build.pillar_table(build.fill(o,Y),l,C,Y),W)
yoy=lambda t:(t["overall"].xs(2025,level="year")-t["overall"].xs(2024,level="year"))
if mode=="evaluation":
    last=obs.dropna().groupby(["iso3","indicator"])["year"].max(); stale=[k for k in last[last+3<Y].index if build.INDICATORS[k[1]].pillar]
    o2=obs[~pd.MultiIndex.from_frame(obs[["iso3","indicator"]]).isin(stale)]
    b,t=table(obs,lim),table(o2,lim); art=(yoy(b)-yoy(t)).dropna()
    print("artefact in 2024-25 change, >1pt:",art[art.abs()>1].round(2).to_dict())
    d=(t["overall"]-b["overall"]).dropna(); print("option 2 vs published, all years: mean abs change",round(d.abs().mean(),2),"max",round(d.abs().max(),2),d.abs().idxmax())
    print("dropped by indicator",pd.Series([k[1] for k in stale]).value_counts().to_dict())
    e=forecast.backtest(obs,lim,C,W,Y); u=e[e.method=="ridge"]
    for cut in(2025,2023,2019): print("targets up to",cut,"coverage",forecast.coverage(u[u.origin+u.horizon<=cut]),"MAE",e[e.origin+e.horizon<=cut].assign(a=lambda x:x.error.abs()).groupby("method").a.mean().round(2).to_dict())
    f=build.fill(obs,Y)
    for y in(2022,2023,2024,2025):
        g=f[(f.year==y)&f.indicator.map(lambda c:build.INDICATORS[c].pillar is not None)]; print(y,"scored values real:",(g.status=="real").sum(),"carried:",(g.status=="carried").sum(), "environment indicators real per country",round((g[(g.status=="real")&g.indicator.str.startswith("EN.")]).shape[0]/47,2))
else:
    r=csv.DictReader(io.StringIO((cache/"undp.csv").read_text(encoding="utf-8"))); cols=[c for c in r.fieldnames if re.fullmatch(r"gnipc_\d{4}",c)]
    print("UNDP gnipc columns",len(cols),cols[:1],cols[-1:]); rows=[(x["iso3"],"NY.GNP.PCAP.PP.CD",int(c[-4:]),float(x[c])) for x in r if x["iso3"] in C for c in cols if int(c[-4:])>=2000 and x[c] not in("","..")]
    print("rows",len(rows),"countries",len({x[0] for x in rows}),"missing",set(C)-{x[0] for x in rows})
    k=sources.parse_world_bank(json.loads((cache/"kd_NY.GDP.PCAP.PP.KD.json").read_text(encoding="utf-8")),"NY.GDP.PCAP.PP.CD")
    o=pd.concat([obs[~obs.indicator.isin(["NY.GDP.PCAP.PP.CD","NY.GNP.PCAP.PP.CD"])],pd.DataFrame(rows+k,columns=obs.columns)])
    l={**lim,**{a:b for a,b in build.goalposts_for(build.INDICATORS,o).items() if a.startswith("NY.")}}
    b,t=table(obs,lim),table(o,l); y=lambda t,c,a:t[c].xs(a,level="year")
    print("economy gain 2000-24 published",round((y(b,"economy",2024)-y(b,"economy",2000)).mean(),2),"constant prices",round((y(t,"economy",2024)-y(t,"economy",2000)).mean(),2))
    print("overall gain published",round((y(b,"overall",2024)-y(b,"overall",2000)).mean(),2),"constant",round((y(t,"overall",2024)-y(t,"overall",2000)).mean(),2),"ranked 2025",y(t,"overall",2025).notna().sum())
    dr=(y(t,"rank",2025)-y(b,"rank",2025)).abs().dropna(); print("2025 ranks moved",(dr>0).sum(),"max",dr.max(),dr.nlargest(3).to_dict())
    for i,nm in(("NY.GDP.PCAP.PP.CD","GDP const"),):
        print("missing from constant GDP",set(C)-{x[0] for x in k})
