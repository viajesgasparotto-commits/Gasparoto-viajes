import json,sys,difflib
a,b=(json.load(open(x)) for x in sys.argv[1:3]); n=0
for u in a:
    if a[u]!=b[u]:
        n+=1; i=next((k for k,(x,y) in enumerate(zip(a[u],b[u])) if x!=y),min(len(a[u]),len(b[u]))); print("DIF",u,repr(a[u][max(0,i-60):i+80]),"=>",repr(b[u][max(0,i-60):i+80]))
print("paginas distintas:",n,"de",len(a))
