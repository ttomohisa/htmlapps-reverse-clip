# Real embedded-WASM browser regression

[Build and verify both variants](../../VERIFY_OFFLINE.md) first. Install Python Playwright, a Chromium build with H.264 support, and native FFmpeg/ffprobe on the system path. FFmpeg needs libx264 and the `-display_rotation` option for the rotation fixtures. Set `CHROMIUM_EXE` to the full path of your Chrome or Chromium executable.

```powershell
python -m pip install playwright
python tests/feasibility/file-standalone-browser-smoke.py
python tests/feasibility/browser-video-smoke.py
python tests/feasibility/editor-browser-smoke.py
python tests/feasibility/audio-browser-smoke.py
```

- `file-standalone-browser-smoke.py` opens both ST files via **file://**. It checks actual MP4 downloads and rejects HTTP(S) requests.
- `browser-video-smoke.py` serves the **readable** ST and MT files over localhost, applying COOP/COEP only to MT. It generates a **15-second, 150-frame H.264 source at 10fps** with frame-color markers. At 15fps, the 0–10s reverse output has 150 frames, 0.1–9.87s has 146, and 0–5s has 75. It checks order across chunks, repeated export, cancellation, saved files and network requests. Additional ST runs simulate Android file providers.
- `editor-browser-smoke.py` covers the timeline, locked controls, cancelling, draft and 30fps output, and restoring a finished MP4. `audio-browser-smoke.py` verifies AAC order, silent output and video reuse.

These are desktop browser regressions, not physical phone, native sharing, media-provider permission or HDR quality tests. The standard validation workflow includes these scripts; the high-resolution endurance tests below are opt-in.

## v0.6.0 opt-in HD load / repeated export test

`v060-stress-browser-smoke.py` is a **desktop-only endurance harness**, deliberately
excluded from default CI to avoid consuming substantial Actions minutes and
crashing shared runners with 1080p loads. It is not an Android/iPhone test,
and it is not evidence of product Gate G2 by itself.

After building both standalone ST and MT variants, and installing Python
Playwright/Chromium plus system `ffmpeg` and `ffprobe`:

```powershell
python -m pip install playwright psutil
python -m playwright install chromium
python tests/feasibility/v060-stress-browser-smoke.py --profile standard --runtime ST --mode both --runs 3 --cancel-retry --report v060-standard-st.json
python tests/feasibility/v060-stress-browser-smoke.py --profile standard --runtime MT --mode both --runs 3 --audio --cancel-retry --report v060-standard-mt-aac.json
python tests/feasibility/v060-stress-browser-smoke.py --profile high --runtime ST --mode reverse --runs 3 --report v060-high-st.json
```

Every run creates a real 1280x720/10s or 1920x1080/5s fixture, generates
and downloads actual H.264 (and optionally AAC) MP4, validates exact frames,
geometry, duration and decodes the output with native FFmpeg. With
`--cancel-retry`, an immediately aborted conversion must be followed by
another real, valid MP4. `--runtime both --profile both` expands coverage,
but may be expensive; run one profile/runtime at a time first.

The JSON records wall-clock duration, approximate **Playwright/Chrome child
process tree aggregate RSS sampled every 250ms**, and on supported Linux
systems **proportional/unique set size (PSS/USS) sampled about every second**
with optional `psutil`, plus Chromium JS heap after each job. RSS can
heavily double-count shared pages across MT browser processes; PSS apportions
shared pages but still is not a per-tab peak.
These figures are **not accurate per-tab peak RAM, WASM peak memory, or a physical
Android/iPhone memory measurement**. The fixture is synthetic H.264,
not representative camera VFR/HEVC/HDR footage. Results from this script
must be explicitly copied into `docs/feasibility/G2.md` and distinguished
from physical-phone acceptance.

### v0.6 full-resolution frame identity checks and measured desktop evidence

The opt-in harness now decodes every generated output at 96×54 grayscale,
compares its source-frame identity against both adjacent input frames,
and rejects duplicated/shifted/reordered output even if the total H.264
frame count and MP4 duration happen to match. This checks both Reverse and
Ping-pong's return and segment boundaries. It also compares AAC stream
duration with the expected video duration if the stream reports it.

When `--cancel-retry` is selected, it clicks Create twice, waits until
**actual segment processing has reported progress**, cancels, verifies
that there is no stale downloadable MP4, and demands a new real decoded
MP4 after retry. This is an opt-in, CPU/RAM-intensive suite and remains
excluded from default PR Actions.

One separately measured Linux desktop ST run set with **11/11 PASS**
(including 720p10s, 1080p5s, three repeated silent Ping-pong exports
per quality and high-resolution AAC) is documented with all limitations
in [`docs/feasibility/V060_DESKTOP_ST_MEASUREMENTS.md`](../../docs/feasibility/V060_DESKTOP_ST_MEASUREMENTS.md).
A Playwright/Chromium test is not a physical-phone memory or audio
quality acceptance test; the local execution container had restricted
file/http navigation, so the measurement used an in-memory HTML document.

### Running the expensive isolated MT proof on demand

The full-size MT proof successfully ran on [CI #38464029860](https://github.com/ttomohisa/htmlapps-reverse-clip/actions/runs/38464029860)
(one 720p10s AAC Ping-pong and one 1080p5s silent Reverse), with
numerical results and limitations in
[`V060_DESKTOP_MT_MEASUREMENTS.md`](../../docs/feasibility/V060_DESKTOP_MT_MEASUREMENTS.md).

To avoid unnecessary GitHub Actions costs, subsequent PR pushes do **not**
automatically execute the high-resolution MT job. When the current workflow
revision is available to the GitHub Actions workflow-dispatch UI (the
workflow must exist on the default branch), explicitly launch
`Validate standalone HTML` with **`run_hd_mt: true`** to run it.
The default is `false`. Normal ST/MT real browser regressions continue to
run on PRs. For broader 3-repeat, audio or cancel/retry cases run this
script against a sufficiently provisioned locally hosted, isolated browser,
and record machine/OS/browser, timings and proper memory methodology.

## v0.6 Android WorkerFS probe / photo-provider memory fallback

`node --test tests/feasibility/mobile-worker-probe.test.mjs`
executes the app's actual tiny Worker probe in a controlled harness,
checking successful zero-eager-copy decision, abort/timeout safety,
failure cleanup, and the decision to keep the existing <=64MiB fallback.

`browser-video-smoke.py` also runs with an Android-like user agent
under **desktop Chrome**. It now makes real MP4s for both a normal
local File (WorkerFS selected after two 32-byte reads) and a
synthetically failed Worker provider probe (the bounded old MEMFS
fallback), checking the downloaded diagnostic JSON transport.

Neither is a physical Android/Google Photos/Files provider test.
In particular, success in the initial Worker read check does **not**
guarantee that the File remains accessible after media preview. The
full-copy prohibition required by Gate G2 remains OPEN for the fallback.

## Real MT segment frame deficit (2026-10-14, investigation)

A user-visible experimental Pages MT conversion failed in
`video-segments` with `Reverse frame count mismatch: expected=30
actual=24` for a 37.89s source, while ST succeeded. The exact video
codec, FPS/VFR timeline and failed chunk have not been established.

`mt-real-source-regression.py` creates 37.89-second 29.97fps H.264
with B-frames and a separate video with dropped input frame timestamps,
then verifies the *real* ST and cross-origin-isolated MT output frame
counts, durations, full decode and MP4 download under Chrome.

On errors the app now automatically opens the Error details expander,
includes the failing chunk number/source start/duration and ST/MT
runtime, and populates opt-in JSON diagnostics with exact
expected/actual frame counts if FFmpeg logged the standard mismatch.
Do **not** disable the frame-count check or silently reroute MT to ST.
This is an investigation, not yet a reproduction of the exact owner file.

## Sparse presentation-video regression: isolated / repeat / extended

`tests/feasibility/mt-real-source-regression.py` synthesizes a
39-sample, 37.806089-second H.264 High presentation MP4 with long
explicit ISO-BMFF STTS display durations. It reproduces the old
28/9 return chunk regression, even though typical 15/30fps footage
passes. Current exact Builder 1.10.6 ST/MT candidate normalizes
original VFR to target FPS before bounding the reverse sample window.

- `--phase isolated` (default, regular CI): short/10s ST+MT
  correctness, one fresh Chrome process per case to avoid unrelated
  experimental fixture buildup.
- `--phase repeat` (manual, demonstrated PASS in app CI #38618083612):
  one isolated Chrome MT page, 3 consecutive 10s Ping-pong exports;
  saves/decodes and checks **298 frames per export**.
- `--phase extended` (manual only, resource-intensive): previous
  mixed-format ST/MT source matrix in one Chrome process. It previously
  exhausted WebAssembly memory after dozens of conversions; this
  remains a separate endurance investigation.

CI no longer automatically runs `--phase repeat` on every PR push
to avoid unnecessary Actions usage. None of these desktop cases alone
constitutes real Android G2 performance/heap acceptance.
