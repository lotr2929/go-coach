# Go Coach — converts a KataGo network (model.txt.gz, the text form in the .zip from katagoarchive.org / katagotraining.org)
# into an ONNX file that ONNX Runtime Web can run in the browser. A developer tool: never loaded by the app.
# Follows KataGo's own reader (cpp/neuralnet/desc.cpp, v1.15.3) for model versions 8 to 10 (the g170 networks): ReLU only,
# ordinary and global-pooling blocks, one policy channel. Newer formats are refused rather than guessed.
# Run: python3 tools/katago/to-onnx.py <model.txt.gz> <out.onnx> [--fp16]
# Inputs: spatial [N,22,H,W] and global [N,19], built as KataGo's NNInputs::fillRowV7 does, with H x W the board itself
# (so the on-board mask is all ones). Outputs: policy [N,H*W] and pass [N,1] (logits), value [N,3] (win, loss, no result
# logits), score [N,4] (KataGo's raw score outputs) and ownership [N,H*W] (before tanh), all for the player to move.
import gzip, sys
import numpy as np
import onnx
from onnx import helper, TensorProto, numpy_helper

class Reader:
    def __init__(self, path):
        with gzip.open(path, 'rt') as f:
            self.tok = f.read().split()
        self.i = 0
    def word(self):
        self.i += 1
        return self.tok[self.i - 1]
    def int(self):
        return int(self.word())
    def floats(self, n):
        a = np.array(self.tok[self.i:self.i + n], dtype=np.float32)
        self.i += n
        if a.size != n:
            raise ValueError('file ended early')
        return a

nodes, inits = [], []
count = [0]
def nm(base):
    count[0] += 1
    return '%s_%d' % (base.replace('/', '_'), count[0])
def const(arr, base):
    n = nm(base)
    inits.append(numpy_helper.from_array(np.asarray(arr, dtype=np.float32), n))
    return n
def op(kind, ins, base, **attrs):
    out = nm(base)
    nodes.append(helper.make_node(kind, ins, [out], **attrs))
    return out

def conv(r, x):
    name = r.word(); ky, kx, ic, oc, dy, dx = (r.int() for _ in range(6))
    w = r.floats(ky * kx * ic * oc).reshape(ky, kx, ic, oc).transpose(3, 2, 0, 1)  # file order y,x,ic,oc -> oc,ic,y,x
    py, px = dy * (ky // 2), dx * (kx // 2)
    return op('Conv', [x, const(w, name)], name, pads=[py, px, py, px], dilations=[dy, dx], kernel_shape=[ky, kx]), oc
def bn(r, x):
    name = r.word(); c = r.int(); eps = float(r.word()); has_scale = r.int(); has_bias = r.int()
    mean, var = r.floats(c), r.floats(c)
    scale = r.floats(c) if has_scale else np.ones(c, np.float32)
    bias = r.floats(c) if has_bias else np.zeros(c, np.float32)
    s = scale / np.sqrt(var + eps)
    y = op('Mul', [x, const(s.reshape(1, c, 1, 1), name + '_s')], name)
    return op('Add', [y, const((bias - mean * s).reshape(1, c, 1, 1), name + '_b')], name)
def act(r, x, version):
    name = r.word()
    if version >= 11:
        raise ValueError('model version 11+ (named activations) is not supported here')
    return op('Relu', [x], name)
def matmul(r, x):
    name = r.word(); ic, oc = r.int(), r.int()
    return op('MatMul', [x, const(r.floats(ic * oc).reshape(ic, oc), name)], name), oc
def matbias(r, x):
    name = r.word(); c = r.int()
    return op('Add', [x, const(r.floats(c), name)], name)

def board_terms(x):
    """(sqrt(area) - 14) / 10 as a [1] tensor, from the spatial size of x."""
    shape = op('Shape', [x], 'shape')
    hw = op('Slice', [shape, const_i([2], 'st'), const_i([4], 'en')], 'hw')
    area = op('Cast', [op('ReduceProd', [hw], 'area', keepdims=1)], 'areaf', to=TensorProto.FLOAT)
    return op('Div', [op('Sub', [op('Sqrt', [area], 'sq'), const([14.0], 'k14')], 'sub'), const([10.0], 'k10')], 'b')
def const_i(arr, base):
    n = nm(base)
    inits.append(numpy_helper.from_array(np.asarray(arr, dtype=np.int64), n))
    return n
def gpool(x, b):  # KataGo's global pooling: mean, mean * (sqrt(area) - 14) / 10, max
    mean = op('ReduceMean', [x, const_i([2, 3], 'ax')], 'mean', keepdims=0)
    mx = op('ReduceMax', [x, const_i([2, 3], 'ax')], 'max', keepdims=0)
    return op('Concat', [mean, op('Mul', [mean, b], 'meanb'), mx], 'gpool', axis=1)
def vpool(x, b):  # the value head's: mean, mean * b, mean * (b * b - 0.1)
    mean = op('ReduceMean', [x, const_i([2, 3], 'ax')], 'mean', keepdims=0)
    b2 = op('Sub', [op('Mul', [b, b], 'bb'), const([0.1], 'k01')], 'b2')
    return op('Concat', [mean, op('Mul', [mean, b], 'meanb'), op('Mul', [mean, b2], 'meanb2')], 'vpool', axis=1)
def as_bias(v):  # [N,C] -> [N,C,1,1]
    return op('Unsqueeze', [v, const_i([2, 3], 'ax')], 'bias')

def convert(src, dst, fp16):
    r = Reader(src)
    name, version = r.word(), r.int()
    if not 3 <= version <= 10:
        raise ValueError('model version %d is not supported by this converter' % version)
    n_in, n_glob = r.int(), r.int()
    spatial = helper.make_tensor_value_info('spatial', TensorProto.FLOAT, ['N', n_in, 'H', 'W'])
    glob = helper.make_tensor_value_info('global', TensorProto.FLOAT, ['N', n_glob])
    b = board_terms('spatial')

    r.word(); blocks = r.int(); [r.int() for _ in range(5)]  # trunk: name, blocks, trunk/mid/regular/dilated/gpool channels
    x, _ = conv(r, 'spatial')
    g, _ = matmul(r, 'global')
    x = op('Add', [x, as_bias(g)], 'trunk_in')
    for _ in range(blocks):
        kind = r.word(); r.word()
        if kind not in ('ordinary_block', 'gpool_block'):
            raise ValueError('unsupported block kind ' + kind)
        a = act(r, bn(r, x), version)
        y, _ = conv(r, a)
        if kind == 'gpool_block':
            gp, _ = conv(r, a)
            gp = act(r, bn(r, gp), version)
            bias, _ = matmul(r, gpool(gp, b))
            y = op('Add', [y, as_bias(bias)], 'gbias')
        y = act(r, bn(r, y), version)
        y, _ = conv(r, y)
        x = op('Add', [x, y], 'res')
    t = act(r, bn(r, x), version)  # trunk tip

    r.word()  # policy head
    p1, _ = conv(r, t)
    g1, _ = conv(r, t)
    g1 = act(r, bn(r, g1), version)
    pooled = gpool(g1, b)
    pb, _ = matmul(r, pooled)
    p1 = act(r, bn(r, op('Add', [p1, as_bias(pb)], 'pbias')), version)
    p2, _ = conv(r, p1)
    pas, _ = matmul(r, pooled)

    r.word()  # value head
    v1, _ = conv(r, t)
    v1 = act(r, bn(r, v1), version)
    v2, _ = matmul(r, vpool(v1, b))
    v2 = act(r, matbias(r, v2), version)
    v3, _ = matmul(r, v2)
    v3 = matbias(r, v3)
    sv, _ = matmul(r, v2)
    sv = matbias(r, sv)
    own, _ = conv(r, v1)
    if r.i != len(r.tok):
        raise ValueError('%d values left over: the layout was not read correctly' % (len(r.tok) - r.i))

    flat = lambda x, out: nodes.append(helper.make_node('Flatten', [x], [out], axis=1))
    flat(p2, 'policy'); flat(own, 'ownership')
    nodes.append(helper.make_node('Identity', [pas], ['pass']))
    nodes.append(helper.make_node('Identity', [v3], ['value']))
    nodes.append(helper.make_node('Identity', [sv], ['score']))
    shapes = {'policy': ['N', 'HW'], 'pass': ['N', 1], 'value': ['N', 3], 'score': ['N', 4], 'ownership': ['N', 'HW']}
    outs = [helper.make_tensor_value_info(o, TensorProto.FLOAT, sh) for o, sh in shapes.items()]
    graph = helper.make_graph(nodes, name, [spatial, glob], outs, inits)
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid('', 18)], producer_name='go-coach to-onnx.py')
    model.ir_version = 8
    if fp16:  # weights stored as 16-bit numbers (half the download), turned back to 32-bit when loaded
        for t_ in model.graph.initializer:
            if t_.data_type == TensorProto.FLOAT and t_.name not in ('k14', 'k10', 'k01'):
                a = numpy_helper.to_array(t_)
                if a.size > 64:
                    h = t_.name + '_h'
                    t_.CopyFrom(numpy_helper.from_array(a.astype(np.float16), h))
                    model.graph.node.insert(0, helper.make_node('Cast', [h], [h[:-2]], to=TensorProto.FLOAT))
    onnx.checker.check_model(model)
    onnx.save(model, dst)
    print('%s (version %d): %d blocks -> %s' % (name, version, blocks, dst))

if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit('Usage: python3 tools/katago/to-onnx.py <model.txt.gz> <out.onnx> [--fp16]')
    convert(sys.argv[1], sys.argv[2], '--fp16' in sys.argv)
