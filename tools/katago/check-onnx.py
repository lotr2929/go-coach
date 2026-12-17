# Go Coach — checks a converted network (to-onnx.py) against KataGo itself on simple 9x9 positions (kata-raw-nn, symmetry 0).
# Run: python3 tools/katago/check-onnx.py <network.bin.gz> <network.onnx>   (needs katago on the PATH, numpy, onnxruntime)
# Compare the ONNX model with KataGo's own engine on simple 9x9 positions (no ladders, nothing pass-alive).
import json, subprocess, sys, numpy as np, onnxruntime as ort

model_bin, onnx_file = sys.argv[1], sys.argv[2]
N=9; L='ABCDEFGHJ'
def idx(c): return (N-int(c[1:]))*N + L.index(c[0])   # row 0 = top (row 9)
def libs(board, i):
    col=board[i]; seen={i}; st=[i]; lib=set()
    while st:
        j=st.pop(); y,x=divmod(j,N)
        for yy,xx in ((y-1,x),(y+1,x),(y,x-1),(y,x+1)):
            if 0<=yy<N and 0<=xx<N:
                k=yy*N+xx
                if board[k]==0: lib.add(k)
                elif board[k]==col and k not in seen: seen.add(k); st.append(k)
    return len(lib)
def features(moves, komi):
    board=np.zeros(N*N,int); hist=[]
    for k,m in enumerate(moves): c=1 if k%2==0 else 2; board[idx(m)]=c; hist.append((c,idx(m)))
    pla=1 if len(moves)%2==0 else 2; opp=3-pla
    sp=np.zeros((22,N,N),np.float32); gl=np.zeros(19,np.float32)
    sp[0]=1
    for i in range(N*N):
        y,x=divmod(i,N)
        if board[i]==pla: sp[1,y,x]=1
        elif board[i]==opp: sp[2,y,x]=1
        if board[i]:
            l=libs(board,i)
            if l in (1,2,3): sp[2+l,y,x]=1
            assert l>=3, 'test position has a stone with fewer than 3 liberties'
    # features 18,19: KataGo's calculateArea with all stones and every empty region bordered by one colour only
    seen=set()
    for i in range(N*N):
        y,x=divmod(i,N)
        if board[i]==pla: sp[18,y,x]=1
        elif board[i]==opp: sp[19,y,x]=1
        if board[i]==0 and i not in seen:
            reg=[i]; seen.add(i); st=[i]; cols=set()
            while st:
                j=st.pop(); yy,xx=divmod(j,N)
                for a,b in ((yy-1,xx),(yy+1,xx),(yy,xx-1),(yy,xx+1)):
                    if 0<=a<N and 0<=b<N:
                        k=a*N+b
                        if board[k]==0 and k not in seen: seen.add(k); st.append(k); reg.append(k)
                        elif board[k]: cols.add(board[k])
            if len(cols)==1:
                c=cols.pop()
                for j in reg: sp[18 if c==pla else 19, j//N, j%N]=1
    want=opp
    for h in range(5):
        if len(hist)<h+1 or hist[-1-h][0]!=want: break
        y,x=divmod(hist[-1-h][1],N); sp[9+h,y,x]=1; want=3-want
    self_komi = komi if pla==2 else -komi
    gl[5]=self_komi/20
    # area rules, even 81 points? 81 is odd: drawable komis are odd
    delta=self_komi-(np.floor((self_komi-1)/2)*2+1); delta=min(max(delta,0),2)
    gl[18]= delta if delta<0.5 else (1-delta if delta<1.5 else delta-2)
    return sp, gl, pla
def katago(moves, komi):
    cmds=['boardsize 9','komi %s'%komi,'kata-set-rules chinese']+['play %s %s'%('B' if k%2==0 else 'W',m) for k,m in enumerate(moves)]+['kata-raw-nn 0','quit']
    r=subprocess.run(['katago','gtp','-config','/opt/katago/default_gtp.cfg','-model',model_bin],input='\n'.join(cmds)+'\n',capture_output=True,text=True,timeout=300)
    t=r.stdout.split('symmetry 0')[1].split()
    ww=float(t[t.index('whiteWin')+1]); pi=t.index('policy')
    pol=[float(x) if x!='NAN' else -1 for x in t[pi+1:pi+1+N*N]]; pas=float(t[t.index('policyPass')+1])
    white_to_move=len(moves)%2==1
    return {'policy':pol+[pas],'rootInfo':{'rawWinrate': ww if white_to_move else 1-ww-float(t[t.index('noResult')+1])}}
sess=ort.InferenceSession(onnx_file)
tests=[([],7.5),(['E5'],7.5),(['E5','C3','G7','C7','G3'],7.5),(['D4','F6','C6','F3','E7','G5'],6.5)]
for moves,komi in tests:
    sp,gl,pla=features(moves,komi)
    pol,pas,val,sc,own=sess.run(None,{'spatial':sp[None],'global':gl[None]})
    logits=np.concatenate([pol[0],pas[0]])
    legal=np.array([1 if k==N*N else 0 for k in range(N*N+1)]); 
    kg=katago(moves,komi); kp=np.array(kg['policy'])
    mask=kp>=0
    p=np.exp(logits-logits[mask].max())*mask; p/=p.sum()
    v=np.exp(val[0]-val[0].max()); v/=v.sum()
    kw=kg['rootInfo']['rawWinrate'] if 'rawWinrate' in kg['rootInfo'] else kg['rootInfo']['winrate']
    top=lambda a: [ (L[i%N]+str(N-i//N)) if i<N*N else 'pass' for i in np.argsort(-a)[:3]]
    print(len(moves),'moves | policy max diff %.4f | winrate onnx %.3f katago %.3f | top onnx %s katago %s'%(np.abs(p-np.where(mask,kp,0)).max(), v[0], kw, top(p), top(np.where(mask,kp,0))))
