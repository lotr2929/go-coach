# The KataGo files in this folder

Used by katago.js (Go Coach plays with KataGo on the player's own device; Boon, 16 Dec 2026).

- **b10c128.onnx.txt** (the ONNX file as base64 text, since the claude.ai board cannot serve .onnx files): KataGo's network g170e-b10c128-s1141046784-d204142634 (from https://katagoarchive.org/g170/neuralnets/),
  converted by tools/katago/to-onnx.py --fp16, then `base64 -w0 b10c128.onnx > b10c128.onnx.txt`. KataGo's g170 networks are released into the public domain (CC0).
- **b6c96.onnx.txt**: KataGo's network g170-b6c96-s175395328-d26788732 (same source and licence), converted the same way;
  used on slower phones (katago.js measures the device once and keeps the choice).
- **ort.wasm.min.js, ort-wasm-simd-threaded.mjs, ort-wasm-simd-threaded.wasm**: ONNX Runtime Web 1.22.0
  (npm package onnxruntime-web), under the MIT licence:

> MIT License
>
> Copyright (c) Microsoft Corporation
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
> files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy,
> modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
> Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
> Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
> WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
> COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
> ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

The service worker (sw.js) keeps these files in their own cache, so an app update does not download them again. When any of
them changes, change KATA in sw.js.
