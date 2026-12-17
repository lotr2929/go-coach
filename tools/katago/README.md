# KataGo measuring tools

**Never part of the app.** These programs run only on a developer's or cloud computer, to measure Go Coach's computer and (later) to build and grade problems. Go Coach itself stays free of neural networks; only results (measurements, problems, difficulty levels) go into the app. The folder is listed in `.vercelignore`, so it is never published.

## KataGo
In cloud sessions on the **go-coach** environment, its setup script installs KataGo 1.15.3 (CPU version), the human-style model `b18c384nbt-humanv0.bin.gz` and two older libraries it needs into `/opt/katago`. Elsewhere, set `KATAGO_DIR` to a folder holding the same files (and a `lib` folder with `libzip.so.5` and `libssl.so.1.1`/`libcrypto.so.1.1` on Linux).

## match.js
Plays one game: Go Coach's computer (engine.js) against KataGo imitating a human rank (its human-style model, `rank_20k` to `rank_1k`).

    node tools/katago/match.js <easy|medium|hard> <rank e.g. 15k> <b|w: Go Coach's colour> <handicap> <size>

Prints one line of JSON. Settings: area scoring, simple ko, no extra handicap points, komi as Go Coach uses it (6.5 even, 0.5 with handicap). KataGo runs with light search (8 visits, one symmetry) to be fast enough without a graphics card; its moves still come from the human-style model. About 1 to 4 minutes per 9×9 game.

To run many games, three at a time (a four-core computer), from a list with one game per line:

    xargs -P3 -L1 sh -c 'node tools/katago/match.js "$0" "$1" "$2" "$3" "$4" >> results.jsonl' < jobs.txt

## summarise.js
    node tools/katago/summarise.js tools/katago/results/<file>.jsonl

## results/
Raw results, one game per line. What they mean is written up in `docs/overview.md` (Engine).

## On the laptop (27 Nov 2026)
KataGo v1.18.1 (OpenCL build, runs on the Intel Arc graphics), the b11c768 transformer net and the human-style model are in tools/katago/bin (ignored by git, never published). On this laptop KataGo needs -override-config homeDataDir=<tools/katago/bin/data> or it cannot create its tuning folder. The first run tunes the graphics for several minutes.

## to-onnx.py, check-onnx.py and trial/ (16 Dec 2026)
Go Coach is moving to KataGo in the browser (Boon, 16 Dec 2026). `to-onnx.py` turns a KataGo network's text form (`model.txt.gz`
inside the .zip from katagoarchive.org/g170/neuralnets) into an ONNX file; `--fp16` stores the weights as 16-bit numbers (half the
size; answers differ by under 0.001). It reads model versions 8 to 10 (the g170 networks) and refuses newer ones.
`check-onnx.py` compares a converted file with KataGo's own raw output (`kata-raw-nn 0`) on four 9x9 positions: on 16 Dec 2026
b6c96 and b10c128 matched exactly (policy within 0.0001, win rate to three places). Its positions avoid ladders and pass-alive
groups, whose inputs (features 14 to 17, and the Benson part of 18 and 19) are still to be written in JavaScript.

    pip install numpy onnx onnxruntime
    python3 tools/katago/to-onnx.py g170e-b10c128-s1141046784-d204142634/model.txt.gz b10c128.onnx --fp16
    python3 tools/katago/check-onnx.py g170e-b10c128-s1141046784-d204142634.bin.gz b10c128.onnx

`trial/` is a speed test for phones (open /tools/katago/trial/ on the site): b6c96 (2 MB) and b10c128 (6 MB) with ONNX Runtime
Web 1.22.0 (MIT licence, WebAssembly build). `_headers` makes the folder cross-origin isolated, so several cores can be used.
Headless Chromium in a cloud session: b6 about 10 ms and b10 about 24 ms per look at a 9x9 position.

`check-kataboard.py` checks the app's own inputs (`kataboard.js`, ladders and pass-alive areas included) against KataGo: random
9x9 games from `dump-features.js`, the network run on kataboard.js's inputs, compared with `kata-raw-nn 0`. On 16 Dec 2026, 198 of
200 positions matched exactly; two with komi 0.5 differed by about 1% (cause not found). At the position being decided KataGo hides
the history when a pass would end the game (its conservative pass), so kataboard.js does too.

    python3 tools/katago/check-kataboard.py g170e-b10c128-s1141046784-d204142634.bin.gz b10c128.onnx 200

The app's copy of the network and ONNX Runtime Web is in `katago/` at the top of the repository (used by katago.js).

Licences: the g170 networks are CC0 (public domain); newer kata1 networks are under KataGo's MIT-style network licence (keep its
copyright notice with them; commercial use allowed). Read on katagotraining.org/network_license, 16 Dec 2026.
