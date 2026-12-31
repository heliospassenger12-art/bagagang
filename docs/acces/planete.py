"""Lit la planète OpenStreetMap par morceaux, sans la garder sur le disque, et n'écrit que l'accès en fauteuil (`planete.cpp`).

    g++ -O2 -std=c++17 -o pmr planete.cpp -lz        (avec les en-têtes de protozero)
    mkdir out && python3 -I planete.py

Les repères `END` et `P` valent pour UNE édition de la planète : les changer ensemble. Relançable : un morceau fini n'est pas relu.
"""
import subprocess,sys,time,os,threading,queue
END=96568245666
US=["https://osm-planet-us-west-2.s3.dualstack.us-west-2.amazonaws.com","https://osm-planet-eu-central-1.s3.dualstack.eu-central-1.amazonaws.com"]
P="/planet/pbf/2026/planet-261221.osm.pbf"
def one(name,a,b,bits,coords,n):
    out=f'out/{name}';ok=out+'.ok'
    if os.path.exists(ok): return open(ok).read()
    for t in range(6):
        u=US[(n+t)%2]
        c=subprocess.Popen(['curl','-sS','-f','--speed-limit','200000','--speed-time','30','-r',f'{a}-{min(b+40000000,END-1)}',u+P],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
        p=subprocess.run(['./pmr',str(a),str(b),out+'.tmp'],stdin=c.stdout,capture_output=True,text=True)
        c.stdout.close();c.kill();c.wait()
        if p.returncode==0:
            os.rename(out+'.tmp',out);open(ok,'w').write(p.stdout);return p.stdout
        print(name,'essai',t,'code',p.returncode,p.stderr[:100],flush=True);time.sleep(3*(t+1))
    raise SystemExit('abandon '+name)
def phase(kind,a,b,step,bits,coords,workers=7):
    cuts=list(range(a,b,step))+[b];jobs=queue.Queue();res={}
    for i in range(len(cuts)-1): jobs.put(i)
    t0=time.time()
    def w():
        while True:
            try:i=jobs.get_nowait()
            except queue.Empty:return
            res[i]=one(f'{kind}{i:04d}',cuts[i],cuts[i+1],bits,coords,i)
            if len(res)%10==0: print(kind,len(res),'/',len(cuts)-1,int(time.time()-t0),'s',flush=True)
    T=[threading.Thread(target=w) for _ in range(workers)];[t.start() for t in T];[t.join() for t in T]
    assert len(res)==len(cuts)-1
    prev=None;tot=[0]*4
    for i in range(len(cuts)-1):
        f=list(map(int,res[i].split()))
        if prev is not None: assert f[0]==prev,('trou',kind,i)
        prev=f[1];tot=[x+y for x,y in zip(tot,f[2:])]
    print(kind,'complet jusqu’à',prev,'blocs/noeuds/tracés/relations',tot,int(time.time()-t0),'s',flush=True)
phase('p',int(sys.argv[1]) if len(sys.argv)>1 else 0,int(sys.argv[2]) if len(sys.argv)>2 else END,400_000_000,'',False,6)
print('FINI',flush=True)
