import json,urllib.request,importlib.metadata as m,collections
p=sorted({(d.metadata["Name"],d.version) for d in m.distributions()})
q={"queries":[{"package":{"name":n,"ecosystem":"PyPI"},"version":v} for n,v in p]}
r=json.load(urllib.request.urlopen(urllib.request.Request("https://api.osv.dev/v1/querybatch",json.dumps(q).encode(),{"Content-Type":"application/json"}),timeout=60))
hit=[(n,v,len(x.get("vulns",[]))) for (n,v),x in zip(p,r["results"]) if x.get("vulns")]
print(len(p),"packages;",len(hit),"with advisories;",sum(h[2] for h in hit),"advisories"); print(hit)
