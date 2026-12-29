import json,sys,collections,statistics as st
from pathlib import Path
root=Path(sys.argv[1]); d=root/"web/public/data"
L=lambda p:json.loads((d/p).read_text(encoding="utf-8"))
m=L("manifest.json"); s=L("scores/scores.json"); i=L("scores/indicators.json"); f=L("forecasts/forecasts.json")
C=set(m["countries"]); ly=m["latest_year"]
print("countries",len(C),"latest",ly,"rows scores",len(s),"ind",len(i),"fc",len(f), "years",min(r["year"] for r in s),max(r["year"] for r in s))
for n,rows,k in(("scores",s,("iso3","year")),("ind",i,("iso3","year","indicator")),("fc",f,("iso3","year"))):
    c=collections.Counter(tuple(r[x] for x in k) for r in rows); print(n,"duplicate keys",sum(v>1 for v in c.values()),"unknown countries",{r["iso3"] for r in rows}-C)
print("status all",collections.Counter(r["status"] for r in i)); print("status latest",collections.Counter(r["status"] for r in i if r["year"]==ly))
by=collections.defaultdict(list)
for r in i: by[r["indicator"]].append(r)
print("indicator | n | countries | real range yrs | min | max | <=0 | max |z| of yearly change (country year)")
for k,v in sorted(by.items()):
    real=[r for r in v if r["status"]=="real"]; vals=[r["value"] for r in v]
    ser={(r["iso3"],r["year"]):r["value"] for r in v}
    ch=[(ser[a,y]-ser[a,y-1],a,y) for a,y in ser if (a,y-1) in ser]; sd=st.pstdev([c[0] for c in ch]) or 1
    mx=max(ch,key=lambda c:abs(c[0]))
    print(k,len(v),len({r["iso3"] for r in v}),f'{min(r["year"] for r in real)}-{max(r["year"] for r in real)}',round(min(vals),3),round(max(vals),3),sum(x<=0 for x in vals),f'{abs(mx[0])/sd:.1f} {mx[1]} {mx[2]} {mx[0]:.3g}', "missing:",sorted(C-{r["iso3"] for r in v}))
print("unranked latest",[r["iso3"] for r in s if r["year"]==ly and r["overall"] is None])
bad=[r for r in s if r["overall"] is not None and not 0<=r["overall"]<=100]; print("score out of range",len(bad))
bad=[r for r in f if r["middle"] is not None and not (r["low"]<=r["middle"]<=r["high"])]; print("forecast middle outside own range",len(bad),bad[:2])
print("goalposts",(root/"config/goalposts.json").read_text())
print("forecast_test",m["forecast_test"])
print("top5",[(r["iso3"],round(r["overall"],1)) for r in sorted((r for r in s if r["year"]==ly and r["rank"]),key=lambda r:r["rank"])][:5])
