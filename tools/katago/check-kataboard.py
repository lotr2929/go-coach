# Go Coach — checks kataboard.js (the network's inputs, worked out in the app) against KataGo itself: random 9x9 games from
# dump-features.js, the converted network run on kataboard.js's inputs, compared with `katago gtp ... kata-raw-nn 0`.
# Run: python3 tools/katago/check-kataboard.py <network.bin.gz> <network.onnx> [count]   (needs katago, node, numpy, onnxruntime)
import json, subprocess, sys, numpy as np, onnxruntime as ort
model_bin, onnx_file = sys.argv[1], sys.argv[2]
count = sys.argv[3] if len(sys.argv) > 3 else '30'
N = 9
games = json.loads(subprocess.run(['node', 'tools/katago/dump-features.js', count], capture_output=True, text=True, check=True).stdout)
cmds = ['boardsize 9', 'kata-set-rules chinese']
for gm in games:
    cmds += ['clear_board', 'komi %s' % gm['komi']] + ['play %s %s' % ('B' if k % 2 == 0 else 'W', m) for k, m in enumerate(gm['moves'])] + ['kata-raw-nn 0']
cmds.append('quit')
r = subprocess.run(['katago', 'gtp', '-config', '/opt/katago/default_gtp.cfg', '-model', model_bin], input='\n'.join(cmds) + '\n', capture_output=True, text=True, timeout=900)
blocks = r.stdout.split('symmetry 0')[1:]
sess = ort.InferenceSession(onnx_file)
worst = 0
for gm, blk in zip(games, blocks):
    t = blk.split()
    pi = t.index('policy')
    kp = np.array([float(x) if x != 'NAN' else -1 for x in t[pi + 1:pi + 1 + N * N]] + [float(t[t.index('policyPass') + 1])])
    ww = float(t[t.index('whiteWin') + 1]); nr = float(t[t.index('noResult') + 1])
    sp = np.array(gm['spatial'], np.float32).reshape(1, 22, N, N); gl = np.array(gm['global'], np.float32).reshape(1, 19)
    pol, pas, val, sc, own = sess.run(None, {'spatial': sp, 'global': gl})
    logits = np.concatenate([pol[0], pas[0]]); mask = kp >= 0
    p = np.exp(logits - logits[mask].max()) * mask; p /= p.sum()
    v = np.exp(val[0] - val[0].max()); v /= v.sum()
    white = len(gm['moves']) % 2 == 1
    kw = ww if white else 1 - ww - nr
    d = np.abs(p - np.where(mask, kp, 0)).max(); worst = max(worst, d)
    print('k%s %2d moves%s | ladder marks %2d | policy diff %.4f | win onnx %.3f katago %.3f %s' % (gm['komi'], len(gm['moves']), ' (pass)' if gm['moves'][-1] == 'pass' else '', gm['ladders'], d, v[0], kw, '' if d < 0.01 and abs(v[0] - kw) < 0.01 else '  <-- differs'))
print('worst policy difference %.4f over %d positions' % (worst, len(games)))
