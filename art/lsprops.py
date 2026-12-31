import props
for k,p in props.ALL.items():
    V,N,U,C,L,F=p.arrays();print(k,len(V),len(F),V.min(0).round(2),V.max(0).round(2))
